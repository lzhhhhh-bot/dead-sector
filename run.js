'use strict';
// All expedition state is disposable. No random picks are written into the campaign save.
const conditions=[
 ['逆风夜行','尸群慢 9%，生命提高 10%',1.10,.91],
 ['狂奔者','尸群快 7%，生命降低 9%',.91,1.07],
 ['空投支援','每开一个箱子获得 10 点护盾',1,1],
 ['轻质电池','冷却缩短 10%，尸群生命提高 5%',1.05,1],
 ['战地补给','每次选择强化恢复 10 生命',1,1],
 ['猎杀令','爆头增伤 18%，身体命中减伤 6%',1,1]
];
const cards=[
 ['spark','弹射触点','每第 5 发命中时向两只邻敌放电','电弧'],
 ['wide','高爆药','爆炸半径扩大 30%，每 7 杀引发爆炸','爆破'],
 ['acid','燃烧弹','射击首个目标使其灼烧 3 秒','燃烧'],
 ['snow','冰裂','每 6 枪首击冻结杂兵，冻结时迸射冰片','冰霜'],
 ['bore','穿甲芯','直射弹多穿一人，溅射和火焰增伤 18%','穿透'],
 ['siphon','饮血','5 米内击杀恢复 4 生命，冷却 2 秒','近战'],
 ['dash','破阵','喷射结束震伤身边敌人并补半匣','机动',0],
 ['quake','落星','跳跃落地引爆冲击波，震晕近敌','机动',1],
 ['surge','热插拔','超载时射速提高 25%，每 4 发弹射一次','电弧',2],
 ['reload','空仓雷','打空弹匣自动换弹时引爆震荡弹','爆破'],
 ['switch','双枪接力','切枪后 3 秒首击伤害翻倍并麻痹周围敌人','换枪',3],
 ['armor','镜面甲','每 12 秒获得 12 护盾，盾破时放电','防护'],
 ['nova','回光','受伤后冻住身边杂兵，冷却 6 秒','冰霜'],
 ['hunt','斩首','爆头击杀装入 2 发并缩短技能冷却 0.4 秒','精准'],
 ['pay','赏金猎人','击杀首领恢复 50 生命，攻击首领增伤 30%','精准',4],
 ['berserk','背水','生命低于一半时增伤 45%，减伤 15%','近战'],
 ['range','远距校准','12 米外增伤 35%，爆头再加 10%','精准'],
 ['melee','刺刀','5 米内增伤 40%，命中近身杂兵使其减速','近战'],
 ['boost','加速器','狂热期间射速额外提高 15%，疾跑不耗体力','机动'],
 ['crate','应急电源','开箱重置所有技能冷却，并获得 15 护盾','补给',5],
 ['glass','孤注一掷','伤害提高 38%，受到的伤害也提高 20%','风险'],
 ['mark','追杀令','对生命低于 40% 的目标增伤 55%','精准'],
 ['fuel','应急引信','击杀燃烧目标留下火场，冷却 2 秒','燃烧','acid'],
 ['polar','绝对零度','冻结目标受到双倍直击伤害，碎冰冷却缩短','冰霜','snow'],
 ['guard','电容装甲','有护盾时直击放电，每次消耗 2 护盾','防护','armor'],
 ['storm','球状闪电','每 5 枪在首击处引爆电场并麻痹杂兵','电弧','spark'],
 ['mine','延时殉爆','每 7 杀引发的爆炸会在 0.6 秒后再爆一次','爆破','wide'],
 ['ghost','幽灵步','疾跑每消耗 30 体力获得 6 护盾','机动'],
 ['medic','绷带','立刻恢复 40 生命，以后每 15 秒恢复 6 生命','补给'],
 ['shred','追击','1.3 秒内连击同一目标，每次增伤 8%，上限 40%','穿透'],
 ['coldFire','冰火相激','命中燃烧中的冰冻目标会引爆并消耗两种状态','融合','polar'],
 ['tesla','避雷针','射击被麻痹的目标扩散电弧，冷却 0.45 秒','融合','storm'],
 ['reloadJet','破风','换弹完成后喷射立刻就绪，「偏转」护盾翻倍','机动','dash']
];
let run;
function resetRun(){
 const last=run?.contract;
 const opts=conditions.map((o,i)=>i).filter(i=>i!==last);
 const contract=level===HUB?last:pick(opts),c=conditions[contract]||conditions[0];
 run={primary:save.equip,contract,density:c[2],pace:c[3],cards:{},picked:[],offer:[],prev:[],next:12,rolls:2,barrier:save.perks[7]*3,spin:0,fuses:[],draw:0,cd:{},jump:false,travel:0,first:false,drain:0,protect:0};
}
function shield(n){if(health>0)run.barrier=min(50,run.barrier+n)}
function heal(n){if(health>0)health=min(maxHP(),health+n)}
function ready(id,sec){
 if(run.cd[id]>clock)return false;
 run.cd[id]=clock+sec;return true
}
function fee(c){
 const req=c[4];
 if(req===undefined)return true;
 if(c[0]==='coldFire')return (run.cards.snow||wep===6||run.cards.nova)&&(run.cards.acid||wep===5||has(2,5)&&wep===2);
 if(c[0]==='polar'&&run.cards.nova)return true;
 if(typeof req==='string')return run.cards[req]||({acid:wep===5,snow:wep===6,spark:wep===2,armor:save.perks[7]>0||save.talents[9]&&save.rig[0]||wep===1})[req];
 if(req===3)return save.unlocked.filter(Boolean).length>1;
 if(req===4)return !bossArrived||mobs.some(m=>m.type===4&&!m.dead);
 if(req===5)return supply.some(m=>m.m.visible);
 return save.rig[req]
}
function draftPool(){
 const available=cards.filter(c=>!run.cards[c[0]]&&fee(c)&&!(c[0]==='hunt'&&wep===5));
 const fresh=available.filter(c=>!run.prev.includes(c[0]));
 const source=fresh.length>=3?fresh:available;
 const group=source.filter(c=>typeof c[4]==='string');
 const related=['穿透','近战','电弧','精准','精准','燃烧','冰霜','爆破','穿透','电弧'][wep];
 const fav=source.filter(c=>c[3]===related||run.picked.some(x=>x[3]===c[3]));
 const result=[];
 for(let j=0;j<3;j++){
  const base=source.filter(c=>!result.includes(c));
  let list=j===0&&group.length&&rnd()<(run.picked.length<2?.21:.57)?group:j===1&&rnd()<.55?fav:base;
  list=list.filter(c=>!result.includes(c)&&!result.some(x=>x[3]===c[3]));
  if(!list.length)list=base.filter(c=>!result.some(x=>x[3]===c[3]));
  result.push(pick(list.length?list:base))
 }
 for(let i=2;i>0;i--){const j=floor(rnd()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
 return result
}
function openDraft(){
 run.offer=draftPool();run.prev=run.offer.map(c=>c[0]);
 const buttons=run.offer.map(([id,title,desc,tag,req],i)=>btn('<div><b>0'+(i+1)+'　'+(typeof req==='string'?'进阶 · ':'')+tag+'</b><h3>'+title+'</h3><span>'+desc+'</span></div>','pickDraft('+i+')',typeof req==='string'?'evolved':'')).join('');
 show('draft','<div class="row"><h2>战地强化　'+(run.picked.length+1)+'/7</h2><strong>'+weapons[wep].name+'</strong></div><p>'+conditions[run.contract].slice(0,2).join('　·　')+'</p><div class="choices">'+buttons+'</div><div class="row"><small>本趟有效 · 选择时战斗暂停</small>'+btn('全部重抽　× '+run.rolls,'rerollDraft()','',!run.rolls)+'</div>'+pickedLine())
}
function pickedLine(){return run.picked.length?'<p>已选　'+run.picked.map(c=>c[1]).join(' / ')+'</p>':''}
function rerollDraft(){if(mode==='draft'&&run.rolls>0){run.rolls--;openDraft()}}
function pickDraft(i){
 if(mode!=='draft'||!run.offer[i])return;
 const c=run.offer[i];run.cards[c[0]]=true;run.picked.push(c);
 if(c[0]==='medic'){heal(40);run.cd.heal=clock+15}
 if(run.contract===4)heal(10);
 run.next=run.picked.length===7?Infinity:clock+Math.round((durations[level]-48)/6);
 run.offer=[];say('获得 · '+c[1],2);resume()
}
function runStatus(){
 return '<div class="strip"><strong>'+conditions[run.contract].slice(0,2).join('　·　')+'</strong>'+run.picked.map(c=>'<small>'+c[1]+'　'+c[2]+'</small>').join('')+'</div>'
}
function lootBonus(){
 if(run.contract===2)shield(10);
 if(run.cards.crate){timers.fill(0);shield(15)}
 if(save.talents[15]){shield(12);cooldown(3)}
}
function runBonus(e,d,head){
 const a=run.cards;
 let n=run.contract===5?head?1.18:.94:1;
 if(a.shred){e.chain=clock-e.chainAt<1.3?min(5,e.chain+1):0;e.chainAt=clock;n*=1+e.chain*.08}
 if(a.polar&&e.frozen>0)n*=2;
 if(a.glass)n*=1.38;
 if(a.pay&&e.type===4)n*=1.3;
 if(a.melee&&d<=5){n*=1.4;slow(e)}
 if(a.range&&d>12)n*=head?1.45:1.35;
 if(a.mark&&e.hp<e.max*.4)n*=1.55;
 if(a.berserk&&health<maxHP()/2)n*=1.45;
 if(a.switch&&run.draw)n*=2;
 if(a.bore&&(wep===5||wep===7))n*=1.18;
 if(save.talents[10]&&run.draw)n*=1.4;
 if(save.talents[11]&&(e.stun>0||e.slow>0))n*=1.25;
 if(save.talents[12]&&d>12)n*=1.2;
 if(save.talents[13]&&e.nails)n*=1.25;
 if(save.talents[14]&&health<=maxHP()*.4)n*=1.28;
 if(save.talents[8]&&run.first)n*=1.3;
 n*=1+save.perks[6]*.04*(head?1:0);
 if(e.type===4)n=1+(n-1)*.65;
 return min(3.2,n)
}
function stunGroup(at,r,t){nearby(at,r,m=>{if(m.type!==4)m.stun=max(m.stun||0,t)})}
function runProc(e,at,p,first){
 const a=run.cards;
 if(e&&!e.dead){
  if(a.acid&&first)ignite(e);
  if(a.snow&&volley%6===0&&first)freeze(e);
  if(e.frozen>0&&a.coldFire&&e.burn>0){e.burn=e.frozen=0;blast(at,4.8,128)}
  if(e.stun>0&&a.tesla&&ready('tesla',.45))ricochet(at,e,3,54)
 }
 if(!first)return;
 if(a.switch&&run.draw)stunGroup(at,4,.7);
 if(a.spark&&volley%5===0||a.surge&&overdrive>0&&volley%4===0)ricochet(at,e,2,Math.ceil(p*.45));
 if(a.guard&&run.barrier>=2){run.barrier-=2;ricochet(at,e,2,52)}
 if(a.storm&&volley%5===0){stunGroup(at,3,.55);blast(at,3,48)}
}
function runKill(e,head){
 const a=run.cards,at=centerOf(e);
 if(wep===3&&has(3,0)&&kills%4===0){addAmmo(8);if(linked(6))cooldown(1)}
 if(e.burn>0){
  if(wep===5&&has(5,0))nearby(at,3.8,ignite);
  if(a.fuel&&ready('fuel',2))layFire(at)
 }
 if(a.siphon&&hypot(e.x-px,e.z-pz)<5&&ready('sip',2))heal(4);
 if(a.hunt&&head){addAmmo(2);cooldown(.4)}
 if(a.pay&&e.type===4)heal(50);
 // Resolve death chains on subsequent frames, never recursively.
 if(e.nails||e.frozen>0||a.wide&&kills%7===0){
  run.fuses.push({t:.04,at,nail:e.nails?e:null,ice:e.frozen>0,mine:a.wide&&kills%7===0})
 }
}
function runTick(dt){
 const a=run.cards;
 if(run.draw&&clock>run.draw)run.draw=0;
 if(a.medic&&ready('heal',15))heal(6);
 if(a.armor&&ready('armor',12))shield(12);
 if(run.shieldDelay&&clock>=run.shieldDelay){run.shieldDelay=0;shield(save.perks[7]*3)}
 if(run.jump&&grounded){
  run.jump=false;
  if(a.quake){blast(cam.position.clone(),5,95);stunGroup(cam.position,5,.8)}
  if(wep===6&&linked(12))nearby(cam.position,5,freeze)
 }
 if(run.dash&&jet<=0){run.dash=false;blast(cam.position.clone(),4,85);addAmmo(Math.ceil(stats(wep).mag*.5))}
 run.spin=wep===3&&firing?min(1,run.spin+dt/1.4):max(0,run.spin-dt*3);
 for(const m of mobs){if(m.frozen>0)m.frozen-=dt;if(m.slow>0)m.slow-=dt}
 const due=run.fuses;run.fuses=[];
 for(const f of due){
  f.t-=dt;if(f.t>0){run.fuses.push(f);continue}
  if(f.nail)burstNails(f.nail,stats(8).damage);
  if(f.ice&&ready('ice',a.polar?.06:.22)){
   const r=wep===6&&has(6,4)?5.8:3.8;
   if(wep===6&&linked(13))stunGroup(f.at,r,.8);
   blast(f.at,r,76)
  }
  if(f.mine){blast(f.at,4,80);if(a.mine)run.fuses.push({at:f.at,r:4,p:80,t:.6})}
  if(f.fire)layFire(f.at);
  if(f.p)blast(f.at,f.r,f.p)
 }
}
