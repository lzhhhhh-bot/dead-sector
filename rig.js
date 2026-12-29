'use strict';
const upgrades=[
 ['强健','生命上限 +10'],['耐力','体力上限 +10'],['防护','外出减伤 +4%'],['快手','换弹耗时 −6%'],
 ['调息','体力恢复速度 +10%'],['整备','主动技能冷却 −4%'],['精准','爆头伤害 +4%'],['护甲','开局护盾 +3，受击后 8 秒无伤补回同等护盾']
];
const devices=[
 ['动力喷射','Q','沿移动方向突进 7 米',7],
 ['超强跳跃','X','跃起约 3.8 米，可落在箱顶',5],
 ['超载弹匣','F','立即中断装填，5 秒内不耗弹',32]
];
const maxStamina=()=>100+save.perks[1]*10;
const rank=()=>min(36,1+floor(save.total/75));
const credits=()=>rank()-save.perks.reduce((n,x)=>n+x,0)-save.talents.filter(Boolean).length;
const reloadDelay=()=>stats(wep).load*(1-.06*save.perks[3]);
const rigCost=()=>save.rig.some(Boolean)?40:0;
let stamina=100,winded=false,running=false,rest=0,jumpY=0,lift=0,grounded=true,jet=0,jetX=0,jetZ=0,overdrive=0;
let dodgeTime=0,dodgeCD=0,sideX=0,sideZ=0,bankAngle=0;
const dodgeDuration=.2;
function basicMove(evade){
 if(mode!=='playing'||!grounded||jet>0||dodgeTime>0||evade&&dodgeCD>0)return;
 const cost=evade?20:12;
 if(level!==HUB){
  if(stamina<cost){combo('体力不足 · 需要 '+cost);return}
  stamina-=cost;rest=.85;if(!stamina)winded=true
 }
 if(evade){
  const {x,z,v}=moveInput(),dx=v>.08?x/v:0,dz=v>.08?z/v:1;
  sideX=cos(yaw)*dx+sin(yaw)*dz;sideZ=cos(yaw)*dz-sin(yaw)*dx;
  bankAngle=-dx*.041;dodgeTime=dodgeDuration;dodgeCD=1.25;
  lockout=max(lockout,.17);
  tone(2200,170,.23,.39,'noise',0,dx*.6);tone(109,42,.17,.24,'triangle')
 }else{
  lift=6.9;grounded=false;
  tone(420,1320,.14,.22,'noise');tone(94,152,.12,.18,'triangle')
 }
}
function dodgeStep(dt,feet){
 const t=min(dt,dodgeTime),fraction=(dodgeTime/dodgeDuration)**2;
 dodgeTime=max(0,dodgeTime-t);
 const distance=3.25*(fraction-(dodgeTime/dodgeDuration)**2);
 const n=Math.ceil(distance/.2);
 for(let j=0;j<n;j++){px+=sideX*distance/n;pz+=sideZ*distance/n;playerSlide(feet)}
}
function moveFeedback(dt){
 dodgeCD=max(0,dodgeCD-dt);
 const waiting=dodgeCD>0,low=level!==HUB;
 const tag=waiting?dodgeCD.toFixed(1):'闪避';
 if($('evade').textContent!==tag)$('evade').textContent=tag;
 $('evade').classList.toggle('cool',waiting||!grounded||low&&stamina<20);
 $('hop').classList.toggle('cool',!grounded||low&&stamina<12)
}
const leanStep=()=>sin(PI*dodgeTime/dodgeDuration);
let timers=[0,0,0],traces=[],volley=0;
function academy(){
 const rows=upgrades.map(([name,effect],i)=>{
  const n=save.perks[i];return btn('<span>'+name+'　'+n+'/5<small>'+effect+'</small></span><b>'+(n===5?'满':'＋')+'</b>','train('+i+')','',n>=5||!credits())
 }).join('');
 show('academy','<div class="row"><h2>秦教官 · 人物训练</h2>'+btn('返回基地','resume()')+'</div><div class="avatar"><div class="row"><h3>基础属性　'+credits()+' 点可用</h3>'+btn('免费重置','respec()','',rank()===credits())+'</div><small>每次训练消耗 1 点　·　'+(rank()===36?'已达 36 点上限':'再清剿 '+(75-save.total%75)+' 只获得 1 点')+'</small><div class="traits">'+rows+'</div><h3>作战专长　'+save.talents.filter(Boolean).length+'/4</h3><small>◆ 可与'+weapons[save.equip].name.split(' ')[0]+'联动　·　再次点选专长退还 1 点</small>'+talentButtons()+recipes(save.equip)+'</div>')
}
function gearPanel(){
 const rig=devices.map(([name,key,desc,sec],i)=>{
  const active=save.rig[i];
  return btn('<span>'+name+'　<strong>'+key+'</strong><small>'+desc+' · '+Number((sec*(1-.04*save.perks[5])).toFixed(2))+' 秒冷却</small></span><b>'+(active?'已安装':rigCost()?'40 零件':'免费安装')+'</b>','installRig('+i+')',active?'installed':'',active||save.cash<rigCost())
 }).join('');
 return '<div class="loadout"><small>'+weapons[save.equip].name+'　/　'+(traits.filter((_,i)=>save.talents[i]).map(t=>t[0]).join(' · ')||'暂无专长')+'</small><h3>外出改装</h3><div class="rig">'+rig+'</div>'+buildSlots()+'</div>'
}
function train(i){
 if(!credits()||save.perks[i]>=5)return;
 save.perks[i]++;tone(480,970,.26,.16,'triangle');academy()
}
function installRig(i){
 const cost=rigCost();if(save.rig[i]||save.cash<cost)return;
 save.cash-=cost;save.rig[i]=true;forgeSound();campMenu()
}
function resetRig(){
 dodgeCD=dodgeTime=bankAngle=0;stamina=maxStamina();winded=running=false;rest=jumpY=lift=jet=overdrive=volley=0;
 grounded=true;fires=[];gas=[];shock=[];savedOnce=false;warningTime=0;shots.fill(0);precision=primed=comboTime=extraTime=focus=0;timers.fill(0);traces=[];
 for(let i=0;i<3;i++)$('device'+i).hidden=level>=HUB||!save.rig[i]
}
function moveInput(){
 const x=joy.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),z=joy.z+(keys.KeyS?1:0)-(keys.KeyW?1:0);
 return {x,z,v:hypot(x,z)}
}
function activate(i){
 if(mode!=='playing'||level>=HUB||!save.rig[i]||timers[i]>0)return;
 if(i<2&&dodgeTime>0)return;
 if(i===0){
  const {x,z,v}=moveInput(),dx=v?x/v:0,dz=v?z/v:-1;
  jetX=cos(yaw)*dx+sin(yaw)*dz;jetZ=cos(yaw)*dz-sin(yaw)*dx;
  jet=.28;if(run.cards.dash)run.dash=true;if(save.talents[9])shield(run.cards.reloadJet?16:8);if(save.talents[4]){primed=2;combo('喷射点火 · 下一击燃爆')}lockout=max(lockout,.25);tone(3400,130,.47,.57,'noise');tone(65,330,.25,.37,'triangle')
 }else if(i===1){
  if(!grounded)return;
  run.jump=true;lift=12.8;grounded=false;tone(105,480,.28,.35,'triangle');tone(2500,340,.21,.28,'noise')
 }else{
  loading=0;overdrive=5;extraTime=0;tone(290,920,.32,.25,'square');tone(620,1550,.19,.12,'square',.11)
 }
 timers[i]=devices[i][3]*(1-.04*save.perks[5])*(run.contract===3?.9:1)
}
function moveField(dt,x,z,v){
 for(let i=0;i<3;i++)timers[i]=max(0,timers[i]-dt);
 overdrive=max(0,overdrive-dt);
 const want=v>.08&&!aim&&(keys.ShiftLeft||keys.ShiftRight||hypot(joy.x,joy.z)>.84);
 running=!!want&&!winded&&grounded&&jet<=0&&dodgeTime<=0;
 if(running){
  rest=1;const spent=boost>0&&run.cards.boost?0:min(stamina,dt*33);stamina-=spent;
  if(run.cards.ghost&&(run.drain+=spent)>=30){run.drain-=30;shield(6)}
  if(!stamina){winded=true;tone(480,90,.52,.21,'noise')}
 }else{
  rest=max(0,rest-dt);
  if(rest===0&&grounded)stamina=min(maxStamina(),stamina+dt*(v>.08?17:29)*(1+.10*save.perks[4]));
  if(stamina>=.38*maxStamina()&&(!want||stamina>=.82*maxStamina()))winded=false
 }
 const speed=(aim?2.86:running?7:winded?3.12:3.88)*dt/max(1,v);
 const was=grounded,oldY=altitude(px,pz)+jumpY;
 if(dodgeTime>0)dodgeStep(dt,oldY);
 else if(jet>0){
  const travel=min(jet,dt)*25;
  jet=max(0,jet-dt);
  const count=Math.ceil(travel/.28);
  for(let j=0;j<count;j++){px+=jetX*travel/count;pz+=jetZ*travel/count;playerSlide(oldY)}
 }else{
  px+=(cos(yaw)*x+sin(yaw)*z)*speed;pz+=(cos(yaw)*z-sin(yaw)*x)*speed;
  playerSlide(oldY)
 }
 const ground=altitude(px,pz);
 if(!grounded||jumpY>0){
  let next=oldY+lift*dt-10.5*dt*dt;
  lift-=dt*21;
  let floorY=ground;
  for(const b of solids)if(abs(b.x-px)<b.w+.44&&abs(b.z-pz)<b.d+.44&&b.h<=oldY+.06)floorY=max(floorY,b.h);
  grounded=next<=floorY;
  if(grounded){
   if(!was&&run.jump&&lift< -7&&save.talents[1]){
    radialHit(px,pz,5.5,80,true);
    for(const m of mobs)if(!m.dead&&m.type!==4&&hypot(m.x-px,m.z-pz)<5.5&&barrier(px,floorY+.2,pz,m.x-px,0,m.z-pz,1)>=1)m.stun=1.35;
    if(wep===2&&linked(4)){ricochet(V(px,floorY+1,pz),null,6,stats(2).damage);combo('雷暴 · 六重放电')}
    else combo('落雷 · 群体麻痹')
   }
   if(!was&&lift< -3){tone(93,32,.18,.46,'triangle');tone(1350,230,.18,.3,'noise');shake=.029}
   lift=0;next=floorY
  }
  jumpY=next-ground
 }
 runCycle+=min(v,1)*speed*2.12;
 for(let i=0;i<3;i++)if(save.rig[i]){
  const active=i===2&&overdrive>0;
  const tag=(touch?'':devices[i][1]+' · ')+['喷射','强跳','超载'][i];
  const text=tag+(active?' '+Math.ceil(overdrive)+'s':timers[i]?' '+Math.ceil(timers[i]):'');
  const el=$('device'+i);if(el.textContent!==text)el.textContent=text;
  el.className=active?'on':timers[i]?'cool':''
 }
}
function tracer(origin,dir,distance){
 traces.push({a:origin,b:cam.position.clone().addScaledVector(dir,distance),t:0,k:wep})
}
const streak=instances(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}),80);
function renderTraces(dt){
 streak.count=0;
 for(let a of traces){
  const f=min(1,.29+a.t*8.2),p=a.a.clone().lerp(a.b,max(0,f-.45+a.t*.85)),b=a.a.clone().lerp(a.b,f);
  const v=b.clone().sub(p),size=(a.k===1?.009:a.k===7||a.k===9?.065:a.k===5?.052:.016)*min(1,1.26-a.t*6);
  obj.position.lerpVectors(p,b,.5);obj.scale.set(size,size,v.length());obj.quaternion.setFromUnitVectors(V(0,0,1),v.normalize());obj.updateMatrix();
  put(streak,obj.matrix,color(weaponColors[a.k]));a.t+=dt
 }
 traces=traces.filter(a=>a.t<.118);updateBatch(streak)
}
