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
 ['quake','落星','超强跳跃落地引爆冲击波，震晕近敌','机动',1],
 ['surge','热插拔','超载时射速提高 25%，每 4 发弹射一次','电弧',2],
 ['reload','空仓雷','打空弹匣自动换弹时引爆震荡弹','爆破'],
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
 run={primary:save.equip,contract,density:c[2],pace:c[3],cards:{},picked:[],offer:[],links:[],prev:[],next:12,rolls:2,barrier:save.perks[7]*3,spin:0,fuses:[],cd:{},jump:false,travel:0,first:false,drain:0,protect:0};
}
function shield(n){if(health>0)run.barrier=min(50,run.barrier+n)}
function heal(n){if(health>0)health=min(maxHP(),health+n)}
function ready(id,sec){
 if(run.cd[id]>clock)return false;
 run.cd[id]=clock+sec;return true
}
function fee(c){
 const req=c[4];
 if(wep===5&&(c[0]==='hunt'||c[0]==='acid'||c[0]==='range'&&!has(5,4)&&stats(5).special<2))return false;
 if(c[0]==='guard'&&(run.cards.ghost||run.cards.crate))return true;
 if(req===undefined)return true;
 if(c[0]==='coldFire')return (run.cards.snow||wep===6||run.cards.nova)&&(run.cards.acid||wep===5||has(2,5)&&wep===2);
 if(c[0]==='polar'&&run.cards.nova)return true;
 if(typeof req==='string')return run.cards[req]||({acid:wep===5,snow:wep===6,spark:wep===2,armor:save.perks[7]>0||save.talents[9]&&save.rig[0]||wep===1})[req];
 if(req===4)return !bossArrived||mobs.some(m=>m.type===4&&!m.dead);
 if(req===5)return supply.some(m=>m.m.visible);
 return save.rig[req]
}
// Direct evolutions outrank combinations. Each row also describes why the two cards work together.
const draftPairs=[
 ['凑齐冰火','acid fuel','snow nova polar'],
 ['增加冻结','polar','nova snow'],
 ['叠加冻结','nova','snow'],
 ['留在火场','fuel','melee storm quake'],
 ['扩大爆区','wide','reload storm mine dash quake coldFire snow polar nova'],
 ['连锁麻痹','tesla','quake snow nova'],
 ['叠加放电','spark surge guard','spark surge guard storm tesla'],
 ['补盾放电','guard','armor ghost crate'],
 ['持续补盾','armor','ghost crate'],
 ['护盾保命','berserk glass','armor ghost crate'],
 ['近身续航','siphon','melee nova reload dash quake berserk'],
 ['贴身控场','melee','nova snow quake dash'],
 ['挨打反击','nova','berserk medic armor'],
 ['背水近战','berserk','melee'],
 ['受伤续航','glass','medic siphon'],
 ['近身换弹','reload','reloadJet melee'],
 ['技能回转','crate hunt','dash quake surge reloadJet'],
 ['弹匣循环','reloadJet','boost'],
 ['连射触发','boost surge hunt','spark snow storm shred'],
 ['冻住追打','polar snow nova','shred hunt'],
 ['贯穿爆头','bore','hunt range'],
 ['远程狙杀','range','hunt glass mark pay'],
 ['集火追击','shred','pay mark'],
 ['压血斩杀','mark','hunt pay acid fuel'],
 ['首领爆发','pay','glass boost surge berserk'],
],draftRoutes=[
 ['击杀连锁','mine wide fuel','boost hunt mark siphon bore spark guard'],
 ['远程压制','range bore hunt','shred snow polar storm spark boost mark'],
 ['火力覆盖','bore boost','acid fuel coldFire wide mine spark storm guard tesla'],
 ['控场引爆','coldFire mine fuel','wide snow nova polar storm melee quake'],
 ['贴身清场','dash quake reload reloadJet','nova berserk siphon armor melee wide ghost medic'],
 ['持续作战','medic armor ghost crate','siphon melee nova guard glass reload berserk'],
 ['游走拉距','ghost dash reloadJet','range storm snow acid'],
 ['持续输出','shred boost surge','glass mark bore pay melee berserk spark acid'],
 ['集火收割','pay mark glass berserk','bore range shred boost melee acid'],
 ['群体压制','spark storm tesla guard','snow nova wide bore boost acid'],
 ['补给续航','crate medic','armor ghost glass melee siphon nova'],
 ['控场追击','polar tesla coldFire','melee boost shred mark spark nova snow'],
 ['控场补伤','storm spark guard','melee shred mark'],
 ['压血爆发','mark pay','glass berserk'],
 ['近身收割','mark','siphon reload'],
 ['首领周旋','pay','ghost armor medic'],
 ['近身爆发','glass','reload melee'],
 ['超载扫射','surge','wide fuel'],
 ['续航游击','medic','boost']
];
const synergy=new Map(cards.map(([id])=>[id,new Map()]));
for(const [rank,rows] of [[2,draftPairs],[1,draftRoutes]])for(const [label,left,right] of rows){
 for(const a of left.split(' '))for(const b of right.split(' ')){
  if(a===b||synergy.get(a).has(b))continue;
  const link={label,rank};
  synergy.get(a).set(b,link);synergy.get(b).set(a,link)
 }
}
function draftLink(from,to){
 const a=from[0],b=to[0];
 if(b==='coldFire'?['acid','snow','nova','polar','fuel'].includes(a):
    to[4]===a||b==='polar'&&a==='nova'||b==='guard'&&['ghost','crate'].includes(a)){
  return {label:'进阶',rank:3}
 }
 return synergy.get(a).get(b)
}
const openingPicks=['bore hunt shred','melee armor siphon','spark storm surge','boost bore shred','range hunt bore','fuel melee wide','snow polar acid','wide reload bore','shred boost wide','spark boost mark'];
function draftPool(){
 const available=cards.filter(c=>!run.cards[c[0]]&&fee(c));
 // Every route has at least nine compatible picks even without devices. At most
 // five earlier picks and three cards from a redraw can remove eight of them.
 const fresh=available.filter(c=>!run.prev.includes(c[0]));
 const pool=fresh.length>=3?fresh:available;
 const result=[],last=run.picked[run.picked.length-1];
 run.links=[];
 function take(card,link){
  result.push(card);run.links.push(link);
  pool.splice(pool.indexOf(card),1)
 }
 function follow(sources){
  const options=[];
  for(const card of pool){
   for(const from of sources){
    const link=draftLink(from,card);
    if(link)options.push({card,from,...link})
   }
  }
  if(!options.length)return false;
  const best=Math.max(...options.map(o=>o.rank));
  const choice=pick(options.filter(o=>o.rank===best));
  take(choice.card,choice);return true
 }
 if(last){
  follow([last]);
  // Give a previously chosen branch its own slot where possible.
  const older=run.picked.slice(0,-1);
  if(!follow(older))follow([last])
 }else{
  const ids=openingPicks[wep].split(' '),fits=pool.filter(c=>ids.includes(c[0]));
  if(fits.length)take(pick(fits))
 }
 while(result.length<3){
  const other=pool.filter(c=>!result.some(o=>o[3]===c[3]));
  const free=other.filter(c=>!run.picked.some(from=>draftLink(from,c)));
  take(pick(free.length?free:other.length?other:pool))
 }
 return result
}
function openDraft(){
 run.offer=draftPool();run.prev=run.offer.map(c=>c[0]);
 const buttons=run.offer.map(([id,title,desc,tag,req],i)=>{
  const link=run.links[i],advanced=typeof req==='string';
  const hint=link?link.from[1]+' → '+link.label:(advanced?'进阶 · ':'')+tag;
  const style=link?link.rank===3?'evolved':'paired':advanced?'evolved':'';
  return btn('<div><b>0'+(i+1)+'　'+hint+'</b><h3>'+title+'</h3><span>'+desc+'</span></div>','pickDraft('+i+')',style)
 }).join('');
 show('draft','<div class="row"><h2>战地强化　'+(run.picked.length+1)+'/7</h2><strong>'+weapons[wep].name+'</strong></div><p>'+conditions[run.contract].slice(0,2).join('　·　')+'</p><div class="choices">'+buttons+'</div><div class="row"><small>本趟有效 · 战斗暂停'+(run.picked.length<6?' · 下轮必有联动':'')+'</small>'+btn('全部重抽　× '+run.rolls,'rerollDraft()','',!run.rolls)+'</div>'+pickedLine())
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
 if(save.talents[14]){shield(12);cooldown(3)}
}
function runBonus(e,d,head,firstRound=run.first){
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
 if(a.bore&&(wep===5||wep===7))n*=1.18;
 if(save.talents[10]&&(e.stun>0||e.slow>0))n*=1.25;
 if(save.talents[11]&&d>12)n*=1.2;
 if(save.talents[12]&&e.nails)n*=1.25;
 if(save.talents[13]&&health<=maxHP()*.4)n*=1.28;
 if(save.talents[8]&&firstRound)n*=1.3;
 n*=1+save.perks[6]*.04*(head?1:0);
 if(e.type===4)n=1+(n-1)*.65;
 return min(3.2,n)
}
function stunGroup(at,r,t){nearby(at,r,m=>{if(m.type!==4)m.stun=max(m.stun||0,t)})}
function runProc(e,at,p,first,seq=volley,loaded=overdrive){
 const a=run.cards;
 if(e&&!e.dead){
  if(a.acid&&first)ignite(e);
  if(a.snow&&seq%6===0&&first)freeze(e);
  if(e.frozen>0&&a.coldFire&&e.burn>0){e.burn=e.frozen=0;blast(at,4.8,128)}
  if(e.stun>0&&a.tesla&&ready('tesla',.45))ricochet(at,e,3,54)
 }
 if(!first)return;
 if(a.spark&&seq%5===0||a.surge&&loaded>0&&seq%4===0)ricochet(at,e,2,Math.ceil(p*.45));
 if(a.guard&&run.barrier>=2){run.barrier-=2;ricochet(at,e,2,52)}
 if(a.storm&&seq%5===0){stunGroup(at,3,.55);blast(at,3,48)}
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
