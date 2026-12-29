'use strict';
const traits=[
 ['掠食','每 6 杀恢复 3 生命，冷却 1.4 秒'],['落雷','落地震伤并麻痹近敌'],['绝境','每趟首次致命伤恢复 30% 生命，免伤 2 秒'],['回路','每击杀 5 只，所有主动技能冷却缩短 1 秒'],
 ['尾焰','喷射后 2 秒内首击引爆'],['续航','每次超载中爆头击杀延时 0.5 秒，上限延长 4 秒'],
 ['追风','近身击杀恢复 16 体力'],['复仇','受伤反震，3 秒内增伤 40%'],
 ['压膛','满弹匣首发增伤 30%'],['偏转','动力喷射获得 8 护盾'],['快拔','切枪后 3 秒内首发增伤 40%'],['碎伤','硬直或减速目标增伤 25%'],
 ['瞭望','12 米外增伤 20%'],['穿钉','对带钉目标增伤 25%'],['困兽','生命不超过 40% 时增伤 28%'],['拾荒','开箱获得 12 护盾，技能冷却缩短 3 秒']
];
const kits=[
 [['折射弹','首个命中向另一敌人弹射 65% 伤害'],['追猎标记','连中同一敌人伤害递增'],['收割机','爆头击杀返还 3 发'],['猎首','连爆头每枪增伤 25%，至两倍'],['斩杀','贯穿后秒杀半血以下杂兵'],['脉冲弹','第 6、12…发命中时麻痹周围敌人']],
 [['震荡筒','推开近身尸群'],['焚爆弹','每枪首次击杀引发范围爆炸'],['收束喉','瞄准时弹丸集中'],['碎冰','击中麻痹或硬直目标伤害翻倍'],['短管','贴身击杀立刻补弹并重置枪机'],['雷霆','每 3 枪首击麻痹周围敌人']],
 [['锁脉','电击短暂麻痹普通敌人'],['裂变','首个目标额外分出两道电弧'],['电容器','每第 4 发命中引发电爆'],['导体','链中有麻痹目标时多跳 3 次'],['汲能','传导 3 次回复 2 生命，冷却 0.75 秒'],['电灼','命中附加 3 秒持续灼伤']]
];
let explodedPulse=false,primed=0,comboTime=0,comboText='',extraTime=0,focus=0,precision=0;
const shots=Array(10).fill(0),has=(k,i)=>save.kit[k][i]===2;
function combo(s){comboText=s;comboTime=1.15}
function respec(){save.perks.fill(0);save.talents.fill(false);academy()}
const fullTraits=()=>save.talents.filter(Boolean).length>=4;
let gas=[],shock=[],savedOnce=false,exploded=false,warning='',warningTime=0;
function buyTrait(i){
 if(!save.talents[i]&&(fullTraits()||credits()<1))return;
 save.talents[i]=!save.talents[i];forgeSound();academy()
}
function talentButtons(){
 return '<div class="traits">'+traits.map(([name,desc],i)=>btn('<span>'+name+(combos.some(([k,id,t])=>k===save.equip&&t===i)?' <strong>◆</strong>':'')+'<small>'+desc+'</small></span><b>'+(save.talents[i]?'撤回':'＋')+'</b>','buyTrait('+i+')',save.talents[i]?'installed':'',!save.talents[i]&&(fullTraits()||!credits()))).join('')+'</div>'
}
const slots=k=>save.kit[k].filter(x=>x===2).length;
function kitButtons(k){
 const full=slots(k)===2;
 return '<div class="row"><h3>枪械插件　'+slots(k)+'/2</h3><small>点击已装插件卸下，换装免费</small></div><div class="kits">'+kits[k].map(([name,desc],i)=>{
  const state=save.kit[k][i];
  return btn('<span>'+name+'<small>'+desc+'</small></span><b>'+(state===2?'卸下':full?'槽满':state?'装上':scrap+60)+'</b>','buyKit('+k+','+i+')',state===2?'installed':'',!save.unlocked[k]||state!==2&&(full||!state&&save.cash<60))
 }).join('')+'</div>'
}
function buyKit(k,i){
 const state=save.kit[k][i];
 if(!save.unlocked[k]||state!==2&&(slots(k)>=2||!state&&save.cash<60))return;
 if(!state)save.cash-=60;
 save.kit[k][i]=state===2?1:2;forgeSound();shop(k)
}
const centerOf=e=>V(e.x,e.ground+e.s*1.14,e.z);
function radialHit(x,z,radius,power,blue=false){
 const y=altitude(x,z)+.84;
 shock.push({x,z,radius,t:.36,blue});
 for(const m of mobs){
  if(m.dead||hypot(m.x-x,m.z-z)>radius||barrier(x,y,z,m.x-x,0,m.z-z,1)<1)continue;
  hit(m,power,false,centerOf(m))
 }
 tone(157,31,.29,.67,'triangle');spray(x,y,z,18,true)
}
function arc(source,target,damage){
 const next=centerOf(target);
 links.push({a:source,b:next,t:.094});hit(target,damage,false,next)
}
function weaponProc(e,head,damage,at,first){
 const [a,b,c,d,f,g]=save.kit[wep].map(v=>v===2);
 if(primed>0){
  primed=0;radialHit(e.x,e.z,4.6,120);combo('尾焰 · 爆燃');
  if(wep===1&&linked(2)){fires.push({x:e.x,z:e.z,t:3,tick:.45});combo('火线 · 持续灼烧')}
 }
 if(wep===0&&g&&first&&shots[0]%6===0||wep===1&&g&&!explodedPulse&&shots[1]%3===0){
  explodedPulse=true;
  radialHit(e.x,e.z,4.6,38,true);
  let count=0;
  for(const m of mobs)if(m.type!==4&&hypot(m.x-e.x,m.z-e.z)<4.6&&barrier(e.x,at.y,e.z,m.x-e.x,0,m.z-e.z,1)>=1){m.stun=1.1;count++}
  if(wep===0&&linked(1)){
   const delta=min(3,count*.5);timers=timers.map(t=>max(0,t-delta));combo('电磁脉冲 · 冷却 −'+delta+' 秒')
  }else combo('脉冲 · 麻痹')
 }
 if(wep===0){
  if(c&&head&&e.dead)ammo[0]=min(stats(0).mag,ammo[0]+3);
  if(a&&first){
   let near=6,dst;
   for(const m of mobs)if(!m.dead&&m!==e){
    const d=hypot(e.x-m.x,e.z-m.z);
    if(d<near&&barrier(e.x,at.y,e.z,m.x-e.x,0,m.z-e.z,1)>=1){near=d;dst=m}
   }
   if(dst)arc(at,dst,Math.ceil(damage*.65))
  }
 }else if(wep===1){
  if(f&&e.dead&&hypot(e.x-px,e.z-pz)<4){ammo[1]=min(stats(1).mag,ammo[1]+1);cd=.12;combo('短管 · 连发');if(linked(3)&&!dashRefund){timers[0]=0;dashRefund=true;combo('游骑 · 喷射刷新')}}
  if(a&&!e.dead&&e.type!==4&&e.push!==volley){
   e.push=volley;const d=max(.1,hypot(px-e.x,pz-e.z));
   for(let i=0;i<6;i++){e.x+=(e.x-px)/d*.27;e.z+=(e.z-pz)/d*.27;slide(e,.31*e.s)}
   e.ground=altitude(e.x,e.z);e.stun=.22
  }
  if(b&&e.dead&&!exploded){exploded=true;radialHit(e.x,e.z,3.85,82)}
 }else if(wep===2&&c&&shots[2]%4===0)radialHit(e.x,e.z,4.25,98,true)
}
function alertAttack(text){warning=text;warningTime=.74}
function specialMove(e,d,dx,dz,sees,dt){
 if(e.stun>0){e.stun-=dt;return true}
 if(e.rush>0){
  e.rush-=dt;
  const step=min(e.stride,dt*e.rate);e.stride-=step;e.x+=e.ax*step;e.z+=e.az*step;slide(e,.31*e.s);
  if(e.type===1)e.hop=.82*sin(PI*clamp(e.rush/.37,0,1));
  e.t+=dt*12;
  if(jumpY<1.22&&hypot(px-e.x,pz-e.z)<1.28){wound(e.type===2?18:10,e.x,e.z);e.rush=0}
  if(e.rush<=0){e.hop=0;e.stun=.72}
  return true
 }
 if(e.tell>0){
  e.tell-=dt;
  if(e.tell<=0){
   if(e.volatile){
    if(d<3.24&&jumpY<2&&sees)wound(19,e.x,e.z);
    e.dead=true;radialHit(e.x,e.z,3.24,77);return true
   }
   e.rush=e.type===1?.37:.61;e.rate=e.stride/e.rush
  }
  return true
 }
 if(!sees||e.cd>0||e.type>2)return false;
 const heavy=e.type===2;
 if(e.volatile?d<2.95:e.type>0&&d>2.6&&d<(heavy?10:6.4)){
  e.ax=dx/d;e.az=dz/d;e.stride=d+1;e.cd=6;
  e.tell=e.volatile?1.14:heavy?.99:.68;
  if(e.volatile||!mobs.some(m=>m!==e&&m.tell>0)){
   alertAttack(e.volatile?'自爆 · 离开橙圈':heavy?'重甲冲锋 · 横移':'飞扑 · 侧闪');vocal(e,true)
  }
  return true
 }
 return false
}
function hazards(dt){
 warningTime-=dt;comboTime-=dt;focus=max(0,focus-dt);primed=max(0,primed-dt);
 for(const m of mobs)if(!m.dead&&m.burn>0){
  m.burn-=dt;m.tick-=dt;if(m.tick<=0){m.tick=.5;hit(m,16,false,centerOf(m))}
 }
 for(const a of fires){
  a.t-=dt;a.tick-=dt;
  if(a.tick<=0){a.tick=.5;radialHit(a.x,a.z,3.6,42)}
 }
 fires=fires.filter(a=>a.t>0);
 for(const a of gas){
  a.t-=dt;if(abs(altitude(px,pz)+jumpY-a.y)<.6&&hypot(a.x-px,a.z-pz)<2.2){wound(4,a.x,a.z);alertAttack('毒池 · 离开绿圈')}
 }
 gas=gas.filter(a=>a.t>0);shock=shock.filter(a=>(a.t-=dt)>0)
}
function warnings(part){
 const dot=(x,z,w,t,y)=>{if(cubes.count<1180)part(cubes,x,(y??altitude(x,z))+.095,z,w,.135,w,color(t))};
 const ring=(a,r,t)=>{for(let i=0;i<24;i++){const u=i*TAU/24;dot(a.x+r*cos(u),a.z+r*sin(u),.12+.14*r,t,a.y)}};
 for(const a of fires){ring(a,3.6,'#ffb035');ring(a,1.8,'#ff8023')}
 for(const a of gas){ring(a,2.2,'#85e429');ring(a,1.07,'#679913')}
 for(const a of shock)ring(a,(1-a.t/.36)*a.radius,a.blue?'#4adcff':'#ff9e29');
 for(const e of mobs){
  if(e.tell>0){
   if(e.volatile)ring(e,3.24,'#ff6d16');
   else for(let j=0;j<e.stride;j+=.49)dot(e.x+j*e.ax,e.z+j*e.az,.26,e.type===2?'#ff4421':'#ffc84c')
  }
  if(e.stun>0&&cubes.count<1180)part(cubes,e.x,e.ground+1.9*e.s,e.z,.27,.054,.15,color('#63eafe'))
 }
}

function onKill(e,head){
 if(level>=HUB||health<=0)return;
 const p=save.talents;
 runKill(e,head);
 if(wep===1&&hypot(px-e.x,pz-e.z)<5&&ready('shell',.6))shield(4);
 if(p[0]&&kills%6===0&&ready('leech',1.4))heal(3);
 if(p[3]&&kills%5===0)timers=timers.map(t=>max(0,t-1));
 if(p[6]&&hypot(px-e.x,pz-e.z)<=4)stamina=min(maxStamina(),stamina+16);
 if(head&&wep===0&&overdrive>0&&linked(0)){ricochet(centerOf(e),e,3,stats(0).damage);combo("贯日 · 三重弹射")}
 if(p[5]&&head&&overdrive>0&&extraTime<4){extraTime+=.5;overdrive+=.5;combo(wep===0&&linked(0)?'贯日 · 弹射 +0.5 秒':'续航 · 超载 +0.5 秒')}
}
function shotBonus(e,head,j){
 let scale=focus>0?1.4:1;
 if(wep===0){
  if(has(0,1)){
   e.stack=clock-e.last<1?min(5,e.stack+1):0;e.last=clock;scale*=1+e.stack*.2
  }
  if(has(0,3)&&!j){
   if(head&&precision)combo('猎首 ×'+(1+precision*.25).toFixed(2));
   if(head)scale*=1+precision*.25;
   precision=head?min(4,precision+1):0
  }
  if(j&&has(0,4)&&e.type!==4&&e.hp<=e.max*.5)return Infinity
 }
 if(wep===1&&has(1,3)&&e.stun>0){scale*=2;combo('碎冰 · 双倍伤害')}
 if(e.type===4&&scale>1)return 1+(scale-1)*(e.open>0?.5:.23);
 return scale
}
function electrify(m){
 if(has(2,0)&&m.type!==4)m.stun=.27;
 if(has(2,5)){if(!m.burn||m.burn<=0)m.tick=.5;m.burn=3}
}
function discharge(e,at,origin,power){
 let source=at,used=[e],jumps=stats(2).special+1+(has(2,3)&&e.stun>0?3:0);
 links.push({a:origin,b:source,t:.09});electrify(e);
 for(let n=has(2,1)?-2:0;n<jumps;n++){
  let best=4.8,dst;
  for(const m of mobs)if(!m.dead&&!used.includes(m)){
   const dist=hypot(m.x-source.x,m.z-source.z);
   if(dist<best&&shotDistance(source.x,source.y,source.z,m.x-source.x,m.ground+m.s*1.2-source.y,m.z-source.z,1)>=1){best=dist;dst=m}
  }
  if(!dst)break;
  used.push(dst);electrify(dst);arc(source,dst,Math.ceil(power*(n<1?.63:max(.31,.63-.075*n))));
  if(n>=0)source=centerOf(dst);
  if(has(2,3)&&dst.stun>0)jumps=stats(2).special+4;
  if(has(2,4)&&(used.length-1)%3===0&&ready("arcHeal",.75))heal(2)
 }
}
// Each pair changes an action rather than adding a permanent stat.
const combos=[
 [0,3,5,2,'贯日','超载中爆头击杀，向三敌弹射'],
 [0,5,3,-1,'电磁脉冲','脉冲弹每命中一敌，改装冷却减 0.5 秒，上限 3 秒'],
 [1,1,4,0,'火线','喷射爆燃留下 3 秒火场'],
 [1,4,6,0,'游骑','近身击杀刷新喷射，每枪限一次'],
 [2,3,1,1,'雷暴','落雷同时向六敌放电'],
 [2,5,7,-1,'过载反击','受伤时引爆 12 米内所有灼烧目标']
];
function linked(i){
 const [k,id,t,r]=combos[i];
 return has(k,id)&&save.talents[t]&&(r<0||save.rig[r])
}
function recipes(k){
 return '<div class="recipes">'+combos.map(([w,id,t,r,name,desc],i)=>w!==k?'':'<div class="'+(linked(i)?'lit':'')+'"><strong>'+name+'</strong>　'+kits[k][id][0]+' × '+traits[t][0]+(r<0?'':' × '+devices[r][0])+'<small>'+desc+'</small></div>').join('')+'</div>'
}
let fires=[],dashRefund=false;
function ricochet(source,exclude,n,power){
 const list=mobs.filter(m=>m!==exclude&&!m.dead&&hypot(m.x-source.x,m.z-source.z)<9&&barrier(source.x,source.y,source.z,m.x-source.x,centerOf(m).y-source.y,m.z-source.z,1)>=1);
 for(const m of list.slice(0,n))arc(source,m,power)
}
function backlash(){
 if(wep!==2||!linked(5))return;
 const targets=mobs.filter(m=>!m.dead&&m.burn>0&&hypot(px-m.x,pz-m.z)<12&&barrier(px,cam.position.y,pz,m.x-px,centerOf(m).y-cam.position.y,m.z-pz,1)>=1);
 if(!targets.length)return;
 for(const m of targets){
  m.burn=0;arc(cam.position.clone(),m,160);
  shock.push({x:m.x,z:m.z,t:.36,radius:1.9,blue:true})
 }
 combo('过载反击 ×'+targets.length)
}
function buildSlots(){
 return '<div class="slots">'+save.presets.map((p,i)=>'<div>'+btn(p?weapons[p.wep].name.split(' ')[0]+' '+(i+1):'配装 '+(i+1),'useBuild('+i+')','',!p)+btn(p?'覆盖':'保存','rememberBuild('+i+')')+'</div>').join('')+'</div>'
}
function rememberBuild(i){
 save.presets[i]={wep:save.equip,perks:save.perks.slice(),talents:save.talents.slice(),kit:save.kit.map(row=>row.map(x=>x===2))};
 campMenu()
}
function useBuild(i){
 const p=save.presets[i];if(!p)return;
 save.equip=p.wep;save.perks=p.perks.slice();save.talents=p.talents.slice();
 save.kit=save.kit.map((row,k)=>row.map((x,j)=>x?p.kit[k][j]?2:1:0));
 forgeSound();campMenu()
}
