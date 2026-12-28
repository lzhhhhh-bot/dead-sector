'use strict';
const bossNames=['封锁者','炉心屠夫','回声母体'];
const stageNames=['焚城大道','六号熔炉','回声天塔'];
const weapons=[
 {name:'裂齿 · 自动步枪',price:0,damage:32,period:.104,mag:36,load:1.25,pellets:1,ability:'钨芯穿甲',desc:'弹头贯穿尸群，每级多穿一只'},
 {name:'丧钟 · 泵动霰弹',price:85,damage:30,period:.64,mag:8,load:1.71,pellets:9,ability:'碎骨铅弹',desc:'每级多出两枚弹丸，扇面清场'},
 {name:'雷铳 · 电弧机炮',price:210,damage:65,period:.245,mag:24,load:1.48,pellets:1,ability:'连锁放电',desc:'每级多跳一只，越密集越有效'}
];
const modNames=['膛压强化','高速枪机','扩容供弹','核心'],costs=[14,18,12,35],maxMods=[8,6,6,4],key='deadsector-v1';
let save={presets:[null,null,null],perks:[0,0,0,0],talents:Array(8).fill(false),rig:[false,false,false],kit:weapons.map(()=>Array(6).fill(0)),frags:4,med:0,scrap:0,sentry:0,trips:[0,0,0],attacks:0,stock:0,wall:600,mount:0,belt:0,fort:0,defended:0,timer:nextRaid(),alert:0,underAttack:false,cash:0,equip:0,unlocked:[true,false,false],mods:weapons.map(()=>[0,0,0,0]),total:0,mute:false};
try{Object.assign(save,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
if(save.underAttack){save.alert=15;save.underAttack=false}
const svg=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>',scrap=svg('M3 8 12 3l9 5v9l-9 5-9-5zM8 10h8v5H8z'),images=[
 svg('M4 4v16l12-8zM15 5l6 7-6 7'),svg('M3 19 13 9a6 6 0 0 1 7-7l-4 5 2 2 4-4a6 6 0 0 1-7 7L6 22zM3 3l4 1 3 4-2 2-4-3zM13 16l6 6 3-3-6-6'),svg('M3 4h6l2 3h10v14H3zM7 12h10M7 16h7')
];
const menu=$('menu'),content=$('content'),fx=$('fx'),ctx=fx.getContext('2d'),grit=canvas(620,200);
grit.fillRect(0,0,620,200);for(let i=0;i<640;i++)grit.clearRect(rnd()*620,rnd()*200,rnd()**4*12+1,rnd()*3+.6);
document.body.style.setProperty('--grit','url('+grit.canvas.toDataURL()+')');
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}$('funds').innerHTML=scrap+save.cash}
let ac,noise,mix;
function audio(){
 if(!window.AudioContext)return;
 if(!ac){
  ac=new AudioContext();mix=ac.createGain();const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=6;limiter.attack.value=.003;limiter.release.value=.135;mix.connect(limiter);limiter.connect(ac.destination);mix.gain.value=save.mute?0:.34;
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let arr=noise.getChannelData(0);
  for(let i=0;i<arr.length;i++)arr[i]=rnd()*2-1
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
function tone(a,b,t,vol=.2,type='sine',lag=0,pan=0){
 if(!ac||save.mute)return;
 let at=ac.currentTime+lag,g=ac.createGain(),o;
 if(type==='noise'){
  o=ac.createBufferSource();o.buffer=noise;let f=ac.createBiquadFilter();f.type='lowpass';o.connect(f);f.connect(g);
  f.frequency.setValueAtTime(a,at);f.frequency.exponentialRampToValueAtTime(b,at+t)
 }else{
  o=ac.createOscillator();o.type=type;o.connect(g);o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+t)
 }
 if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(mix)}else g.connect(mix);
 g.gain.setValueAtTime(vol,at);
 if(a===b&&type!=='noise'){
  g.gain.setValueAtTime(vol*.82,at+t*(type==='triangle'?.44:.31))
 }
 g.gain.exponentialRampToValueAtTime(.0001,at+t);o.start(at);o.stop(at+t)
}
function click(){audio();tone(660,210,.07,.18,'square')}
function soundIcon(){$('sound').innerHTML=svg('M3 9h4l5-5v16l-5-5H3z'+(save.mute?'M16 9l6 6m0-6-6 6':'M15 8q5 4 0 8m3-11q8 7 0 14'));$('sound').ariaLabel=save.mute?'打开音效':'关闭音效'}
$('sound').onclick=()=>{audio();save.mute=!save.mute;if(mix)mix.gain.value=save.mute?0:.34;soundIcon();persist();click()};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};
let mode='home',level=0,round=0,earned=0,kills=0,clock=0;
let danger=[],mobs=[],particles=[],numbers=[],incoming=[],links=[],pools=[],wep,ammo,cd,loading,runCycle,hurt,lockout,mark,headHit,kick,burst,dash,boost;
let goal,left,delay,alarmed,bossPending,comm,commTime,shake;
let yaw,pitch,px,pz,health,pointing=false,firing=false,aim=false,drag=false,keys={},joy={x:0,z:0};
let renderer,width,height,unitPx,last=performance.now(),touch=matchMedia('(pointer:coarse)').matches;
const btn=(text,fn,cls='',off=false)=>'<button class="'+cls+'" onclick="'+fn+'" '+(off?'disabled':'')+'>'+text+'</button>';
const nav=(a,b,c)=>'<nav>'+a+b+c+'</nav>';
function show(m,body,small=false){
 const scroll=mode===m?content.scrollTop:0;content.dataset.screen=m;
 mode=m;menu.hidden=false;menu.className=m==='home'?'':(m==='paused'||m==='lost'||m==='won'?'inner overlay':'inner');content.className=m==='home'?'home':'';
 content.innerHTML=m==='home'?body:'<div class="panel '+(small?'small':'')+'">'+body+'</div>';
 content.scrollTop=scroll;$('touch').hidden=$('play').hidden=true;
 ctx.clearRect(0,0,width,height);resetControls();if(document.pointerLockElement){pointing=false;document.exitPointerLock()}persist()
}

const HUB=4,WALL=3;
let heat=0,hot=false,grenades=0,bombs=[],grenadeCD=0,haul=0,closest=1;
const durability=()=>600+save.fort*210;

const risk=['低危','高危','极危'];
const works=[
 ['med','医务站','阿棠','外出生命上限 +20，每箱多恢复 5 点','咬伤先给我瞧瞧，别拿袖子一裹就出门。'],
 ['scrap','回收站','孟叔','每箱额外物资 +1，每 25 杀回收 1 物资','看见铜线捎两卷回来，我有用。'],
 ['sentry','自动哨塔','小严','新增一座哨塔，攻城时自动射击近墙感染体','东边的探照灯亮了。让我替你盯一边。']
];
let pressure=0,cyclePower=0,turretTime=0,wallSound=0;
function buildOffice(j=0){
 const [name,label,npc,description,line]=works[j],lv=save[name],price=5+lv*7;
 show('works','<div class="row"><h2>基地建设</h2>'+btn('返回基地','resume()')+'</div>'+statusLine()+
 '<div class="tabs">'+works.map(([k,n],i)=>btn(n+' '+save[k],'buildOffice('+i+')',j===i?'sel':'')).join('')+'</div><div class="strip"><h3>'+npc+'　/　'+label+' '+lv+'/4</h3><p>“'+line+'”</p><strong>'+description+'</strong></div>'+
 btn(lv===4?'已建满':(lv?'扩建':'建造')+'　'+price+' 物资','upgradeWork('+j+')','go',lv>=4||save.stock<price)+'<p>建筑长期保留。升级后返回院内查看。</p>',true)
}
function upgradeWork(j){
 const k=works[j][0],lv=save[k],price=5+lv*7;if(lv>=4||save.stock<price)return;
 save.stock-=price;save[k]++;forgeSound();buildOffice(j)
}
function forgeSound(){
 for(let i=0;i<3;i++){tone(2200,470,.13,.22,'noise',i*.105);tone(510+i*220,380+i*230,.23,.15,'triangle',i*.105)}
}
function maxHP(){return 100+20*save.med+10*save.perks[0]}
// Use the best owned weapon's sustained DPS. Only a fraction of the upgrade feeds back into threat.
function firepower(){
 let best=0;
 for(let i=0;i<3;i++)if(save.unlocked[i]){
  const w=stats(i),rate=w.mag/(w.period*w.mag+w.load);
  const efficiency=[1+.15*w.special,w.pellets*.68,1+.34*(w.special+1)][i];
  best=max(best,w.damage*rate*efficiency)
 }
 return Math.log2(max(1,best/230))
}
function threat(siege){
 const history=siege?save.attacks:save.trips[level];
 pressure=firepower()+(siege?save.mount*.29:0);
 cyclePower=Math.log2(1+history*.28);
 return Math.round((siege?420:[150,202,254][level])*(1+.105*pressure+.13*cyclePower)+history*(siege?22:6))
}
function watchFire(dt){
 turretTime-=dt;wallSound-=dt;
 if(turretTime>0||!save.sentry)return;
 turretTime=.58;
 for(let j=0;j<save.sentry;j++){
  const x=[-12,12,-5,5][j];
  let dst,d=42;
  for(const e of mobs)if(!e.dead){
   const dist=hypot(x-e.x,e.z);if(dist<d){d=dist;dst=e}
  }
  if(!dst)continue;
  const to=V(dst.x,1.2,dst.z);links.push({a:V(x,6,-2),b:to,t:.09});
  hit(dst,65+10*save.mount,false,to);tone(720,90,.12,.12,'square')
 }
}
function home(){
 show('home','<div class="title"><h1>尸潮<span>禁区</span></h1><div class="en">DEAD SECTOR<i class="stripes"></i></div>'+nav(
 btn(images[0]+'进入基地','start(4)','go'),btn(images[1]+'基地管理','start(4,true)'),btn(images[2]+'生存手册','records()'))+'</div>')
}
function records(){
 show('records','<div class="row"><h2>生存手册</h2>'+btn('返回','home()')+'</div><p>累计清剿 <strong>'+save.total+'</strong>　守城成功 <strong>'+save.defended+' 次</strong></p><div class="strip">基地</div><p>走近设施按 E，或按 B 打开基地管理。人物训练可免费重置，首个改装免费。Q 喷射，空格跳跃，F 超载。橙圈自爆、绿圈毒池、直线冲锋，侧移脱身。搜集物资箱，击杀感染体回收零件。每趟限时 3–5 分钟，箱子仅开一次。最后一分钟返回出发地蓝圈，按 E 呼叫撤离并留在圈内 4 秒。成功带回全部战利品。阵亡只保留两成回收零件，不计撤离奖励，超时或放弃全部丢失。</p><div class="strip">尸潮攻城</div><p>外出时收到预警会延后到返回基地再倒计时。左右移动机枪阵地，按住开火，松手散热。手雷在老梁处补充。按 G 向准星方向投弹。保护围墙，战后用物资维修。</p><p>'+(touch?'左侧移动，右侧滑动瞄准，按住开火拖动跟枪。':'WASD 移动，Shift 奔跑，左键开火，右键瞄准，R 装弹，1–3 换枪，Esc 暂停。未锁定鼠标时可拖动或用方向键瞄准。')+'</p>')
}
function statusLine(){
 return '<p>物资 <strong>'+save.stock+'</strong>　围墙 <strong>'+save.wall+' / '+durability()+'</strong>　守城 '+save.defended+' 次</p>'
}
function campMenu(){
 show('command','<div class="row"><h2>七号幸存者基地</h2>'+btn('返回基地','resume()')+'</div>'+statusLine()+
 '<div class="campgrid">'+gearPanel()+'<div class="stack">'+btn('外出搜集　/　阿隼','expedition()','go')+btn('武器工坊　/　老罗','shop(save.equip)')+btn('城防工事　/　老梁','fortify()')+btn('基地建设　/　医务 · 回收 · 哨塔','buildOffice()')+btn(save.alert>0?'警报已响 · 立即上墙':'启动诱饵 · 主动迎击尸潮','start(3)')+'</div></div>')
}
function expedition(){
 show('sortie','<div class="row"><h2>外出搜集</h2>'+btn('返回基地','resume()')+'</div>'+statusLine()+'<div class="stack">'+
 stageNames.map((n,i)=>btn(risk[i]+'　'+n+'　/　'+['街区','炉场','山地'][i]+'　'+(3+i)+' 分钟 · 最多 '+caps[i]+' 零件','start('+i+')',i===0?'go':'')).join('')+'</div><p>阿隼　“直奔绿箱子。炉场有重甲，山上小心毒液。”<br>最后 60 秒回出发地蓝圈，按 E 呼叫撤离，守住 4 秒。超时全丢。清剿、开箱赚零件，撤离奖励已计入右上角预估。</p>',true)
}
function fortify(){
 const lv=[save.fort,save.mount,save.belt],prices=lv.map(n=>6+6*n);
 show('fort','<div class="row"><h2>城防工事</h2>'+btn('返回基地','resume()')+'</div>'+statusLine()+
 '<div class="stack">'+btn('维修围墙 +250　/　3 物资','construct(3)','',save.wall>=durability()||save.stock<3)+
 ['围墙上限 +210','机枪伤害 +22%','手雷容量 +1'].map((n,i)=>btn(n+'　'+lv[i]+'/6　·　'+(lv[i]===6?'已满':prices[i]+' 物资'),'construct('+i+')','',lv[i]>=6||save.stock<prices[i])).join('')+
 btn('补充手雷 +1　/　2 物资','restock()','',save.stock<2||save.frags>=grenadeCap())+
 btn('登上围墙　/　'+(save.alert>0?'紧急回防':'发射引尸信号'),'start(3)','go')+'</div><p>老梁　“先修墙，再谈火力。”<br>手雷库存 '+save.frags+' / '+grenadeCap()+'，跨场保留。机枪每 8 发有一发爆裂弹。</p>',true)
}
function construct(i){
 const name=['fort','mount','belt'][i],cost=i===3?3:6+6*save[name];
 if(save.stock<cost||i!==3&&save[name]>=6)return;
 save.stock-=cost;if(i!==3)save[name]++;if(i===0||i===3)save.wall=min(durability(),save.wall+(i?250:210));forgeSound();fortify()
}
function interact(){
 if(level!==HUB||mode!=='playing')return;
 if(closest===0)shop(save.equip);else if(closest===1)expedition();else if(closest===2)fortify();else if(closest>2)buildOffice(closest-3);else campMenu()
}
function back(){
 if(level===HUB)campMenu();
 else extract()
}
const caps=[360,500,680,220];
let remaining=0,boarding=0,evac=false,salvage=0;
const timeLabel=()=>floor(Math.ceil(remaining)/60)+':'+String(Math.ceil(remaining)%60).padStart(2,'0');
const atEvac=()=>hypot(px,pz-4.5)<=3.8&&jumpY<.5;
// Keep fractions until settlement. Reserve the last share for successful extraction.
function bank(value){
 salvage+=value;
 earned=min(caps[level]-60-level*20,floor(salvage+1e-6))
}
function bounty(e){
 if(level===WALL){earned=min(caps[3],floor(kills*.36));return}
 const rate=kills<=100?1.2:kills<=250?.7:.27;
 const weight=[1,1,1.5,1.5,0][e.type];
 bank(e.type===4?12:weight*rate*(1+level*.15)*(alarmed?1.5:1))
}
function exitBonus(){
 return level<WALL?min(60+20*level,kills+10*supply.filter(a=>!a.m.visible).length):0
}
function extract(){
 if(mode!=='playing'||level>=WALL||!evac||!atEvac()||boarding)return;
 boarding=4;tone(330,780,.29,.23,'triangle')
}
function sortieTick(dt){
 remaining=max(0,remaining-dt);
 if(!remaining){end(false,'timeout');return true}
 if(!evac&&remaining<=60){
  evac=true;say('撤离点已开放 · 返回出发地蓝圈',4);tone(320,800,.56,.3,'triangle')
 }
 if(!evac)return false;
 const near=atEvac();
 if(boarding){
  if(!near){boarding=0;say('撤离中断 · 回到蓝圈重新呼叫',2)}
  else if((boarding-=dt)<=0){end(true);return true}
 }
 $('return').hidden=!near;
 $('return').textContent=boarding?'撤离中 '+boarding.toFixed(1)+'s':(touch?'':'E · ')+'呼叫撤离';
 return false
}
function exitBeacon(part){
 const y=altitude(0,4.5),tint=color(boarding?'#54ffb1':'#53cfff');
 for(let i=0;i<32;i++){
  const a=TAU*i/32,x=3.8*cos(a),z=4.5+3.8*sin(a);
  part(cubes,x,altitude(x,z)+.06,z,.67,.12,.16,tint,-a-PI/2);
  if(i%8===4)part(cubes,x,y+.46,z,.05,.92,.05,tint)
 }
}
function nextRaid(){return floor(range(145,270))}
function tickRaid(dt){
 if(level===WALL)return;
 if(save.alert>0){
  if(level!==HUB)return;
  save.alert-=dt;
  if(save.alert<=0){start(WALL);return true}
 }else if((save.timer-=dt)<=0){
  save.alert=30;tone(240,710,1,.32,'sawtooth');tone(710,250,1,.28,'sawtooth',.8);persist()
 }
}
function baseUpdate(dt,v){
 animateCrew(dt);closest=-1;let nearest=Infinity;
 for(let j=0;j<depots.length;j++){
  const dx=depots[j][0]-px,dz=depots[j][1]-pz,d=hypot(dx,dz);
  const dot=(-sin(yaw)*dx-cos(yaw)*dz)/max(.01,d),cost=d+(1-dot)*3.5;
  if(d<4.25&&dot>.22&&cost<nearest){closest=j;nearest=cost}
 }
 const label=closest<0?'基地管理':depots[closest][2];
 $('alarm').textContent=(touch?'':'E · ')+label;
 playerSlide();px=clamp(px,-14.15,14.15);pz=clamp(pz,1.85,22.8);
 cam.position.set(px,1.63+sin(runCycle*2)*min(1,v)*.03,pz);
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();cam.fov=72;cam.updateProjectionMatrix();skybox.position.copy(cam.position);
 effects(dt);bodies()
}
function pause(){
 if(mode!=='playing')return;
 show('paused','<h2>行动暂停</h2>'+statusLine()+'<div class="stack">'+btn('继续','resume()','go')+
 (level===HUB?btn('基地管理','campMenu()')+btn('返回主菜单','home()'):level===WALL?btn('放弃防守 · 紧急抢修','end(false)'):btn('放弃本趟 · 丢弃战利品','end(false,&quot;abandon&quot;)'))+'</div>',true)
}
function end(win,reason=''){
 if(mode!=='playing'&&mode!=='paused')return;
 const siege=level===WALL;
 const prize=win?(siege?10+min(save.defended,12):haul):0;
 const parts=win?earned+exitBonus():!siege&&!reason?floor(earned*.2):0;
 save.stock+=prize;save.cash+=parts;haul=0;
 if(siege){
  if(win)save.defended++;else save.wall=Math.ceil(durability()*.5);
  save.timer=nextRaid();save.alert=0;save.underAttack=false
 }
 const title=siege?(win?'城墙守住了':'防线失守'):win?'撤离成功':reason==='timeout'?'错过撤离':reason?'放弃行动':'救援队已接回你';
 const note=siege?(win?'哨兵已接班。回基地检修城墙。':'工程队已恢复一半围墙耐久。'):win?'战利品已入库，含撤离奖励 '+exitBonus()+' 零件。':reason?'本趟零件和物资全部遗失。':'只保住两成零件，物资遗失。';
 tone(win?220:130,win?880:24,1,.42,'sawtooth');
 show(win?'won':'lost','<h2>'+title+'</h2><p>'+note+'</p><div class="strip">清剿 '+kills+'　零件 +'+parts+'　物资 +'+prize+'</div>'+btn('返回幸存者基地','start(4)','go'),true)
}
function price(k,i){return Math.round(costs[i]*1.63**save.mods[k][i])}
function stats(k){
 if(k===3)return {name:'哨卫 · 重机枪',damage:Math.round(82*(1+.22*save.mount)),period:.057,mag:999,pellets:1,special:2};
 const w=weapons[k],m=save.mods[k];
 return {...w,damage:Math.round(w.damage*1.22**m[0]),period:w.period/(1+m[1]*.16),mag:Math.round(w.mag*(1+m[2]*.25)),special:m[3],pellets:w.pellets+(k===1?m[3]*2:0)}
}
function purchase(k,i){
 const cost=i<0?weapons[k].price:price(k,i);
 if(save.cash<cost||i<0&&save.unlocked[k]||i>=0&&(!save.unlocked[k]||save.mods[k][i]>=maxMods[i]))return;
 save.cash-=cost;if(i<0){save.unlocked[k]=true;save.equip=k}else save.mods[k][i]++;
 tone(160,620,.27,.2,'square');shop(k)
}
function shop(k){
 const w=stats(k),u=save.unlocked[k];
 show('shop','<div class="row"><h2>武器工坊</h2>'+btn('返回基地','resume()')+'</div><div class="tabs">'+weapons.map((v,i)=>btn(v.name.split(' ')[0]+(i===save.equip?' · 已装备':''),'shop('+i+')',i===k?'sel':'')).join('')+'</div>'+
 '<div class="strip"><div class="row"><h3>'+w.name+'</h3>'+(!u?btn('解锁 '+w.price+' 零件','purchase('+k+',-1)','go',save.cash<w.price):btn(k===save.equip?'出击武器':'设为主武器','save.equip='+k+';shop('+k+')','go',save.equip===k))+'</div>'+
 '<p>伤害 <strong>'+w.damage+(w.pellets>1?' × '+w.pellets:'')+'</strong>　射速 <strong>'+(1/w.period).toFixed(1)+'/秒</strong>　弹匣 <strong>'+w.mag+'</strong></p><small>'+w.ability+'　/　'+w.desc+'</small></div><div class="mods">'+
 modNames.map((n,i)=>{let cost=price(k,i),lv=save.mods[k][i],full=lv>=maxMods[i];return btn('<div>'+(i===3?w.ability:n)+'　'+lv+'/'+maxMods[i]+'<small>'+['单发伤害 +22%','基础射速 +16%','基础载弹 +25%',['穿透 +1','弹丸 +2','电弧跳跃 +1'][k]][i]+'</small></div><b>'+(full?'已满':scrap+cost)+'</b>','purchase('+k+','+i+')','',!u||full||save.cash<cost)}).join('')+'</div>'+kitButtons(k)+recipes(k))
}
function say(msg,time=4){comm=msg;commTime=time}
function start(i,manage=false){
 audio();
 if(!renderer){
  try{renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.autoClear=false;$('world').appendChild(renderer.domElement)}catch{show('error','<h2>无法启用 WebGL</h2><p>请开启浏览器硬件加速后重试。</p>'+btn('返回','home()'));return}
 }
 resetControls();level=i;resetRig();salvage=boarding=0;evac=false;remaining=i<WALL?180+i*60:0;round=0;earned=kills=0;clock=0;px=0;pz=4.5;health=maxHP();resetMusic();resetFoley();yaw=0;pitch=-.149;
 wep=save.equip;ammo=weapons.map((_,j)=>stats(j).mag);cd=loading=runCycle=hurt=lockout=mark=kick=burst=dash=boost=shake=0;
 danger=[];mobs=[];particles=[];numbers=[];incoming=[];links=[];pools=[];
 bombs=[];haul=0;hot=false;alarmed=false;
 if(i>=WALL){if(biome!==3||built!==campState())buildCamp()}else if(!region||biome!==i)buildMap(i);
 for(let a of supply)a.m.visible=true;

 navTarget=-1;
 if(i===HUB){pz=18;pitch=-.054;closest=-1;say('欢迎回到七号基地 · B 打开管理',4)}
 else if(i===WALL){pz=.03;pitch=-.238;wep=3}
 gun.visible=i!==HUB;
 if(i!==HUB)beginWave();
 if(i===WALL){save.attacks++;turretTime=0};
 persist();
 if(manage)campMenu();else resume()
}
function resume(){
 if(level===HUB&&built!==campState())buildCamp();
 mode='playing';menu.hidden=true;$('touch').hidden=!touch;$('play').hidden=false;
 resize();last=performance.now();audio();$('return').hidden=level!==HUB;$('return').textContent=touch?'基地管理':'B · 管理';
 $('alarm').hidden=level<WALL&&alarmed;
 $('swap').hidden=$('reload').hidden=level>=WALL;$('fire').hidden=level===HUB;
 if(!touch&&!document.pointerLockElement)capture()
}

function beginWave(){
 const siege=level===WALL;
 goal=threat(siege);
 if(!siege)save.trips[level]++;
 left=goal;delay=.15;alarmed=false;bossPending=!siege&&round>0;
 $('alarm').hidden=false;
 if(siege){
  save.underAttack=true;save.alert=0;heat=0;hot=false;grenades=save.frags;grenadeCD=0;
  say('守住围墙！左右移动重机枪，G 投弹',5);tone(210,650,1,.27,'sawtooth')
 }else{$('alarm').textContent='G · 拉响警报';say((round?'尸群增援':'♫ '+score[level].title)+' · '+goal+' 只',4)}
 const count=siege?min(MAX,236+save.attacks*12):min(72+level*24+round*13+floor(pressure*5),185);
 for(let i=0;i<count;i++)spawn(true,i)
}
function alarm(){
 if(mode!=='playing')return;
 if(level===HUB){interact();return}
 if(level===WALL){throwBomb();return}
 if(alarmed)return;
 alarmed=true;const extra=Math.ceil(goal*.67);goal+=extra;left+=extra;$('alarm').hidden=true;say('警报已启动！增援 +'+extra+'　回收效率 +50%',2.8);
 for(let i=0;i<3;i++)tone(250,720,.82,.29,'sawtooth',i*.48)
}
function siegeSpawn(){
 const x=range(-22.5,22.5),z=clock<.1?range(-53,-15):range(-61,-46),type=rnd()<.12?2:rnd()<.22?1:0;
 const hp=Math.ceil([61,43,175][type]*(1+.075*pressure+.13*cyclePower));
 mobs.push({x,z,type,hp,max:hp,ground:0,s:[1,.91,1.28][type]*range(.91,1.08),t:rnd()*TAU,phase:range(-1,1),angle:0,speed:range(1.18,2.03)*min(1.6,1+.042*cyclePower)*(type===1?1.39:1),hit:0,swing:0,cd:rnd(),tint:type===0?pick(clothes):white,goalX:x*.67,stop:range(-4.1,-2.25)});
 left--
}
function throwBomb(){
 if(!grenades||grenadeCD>0)return;
 grenadeCD=2.2;save.frags=--grenades;persist();
 const d=clamp(5.75/Math.tan(-pitch),5.7,52),x=clamp(px-sin(yaw)*d,-28,28),z=min(-2.8,pz-cos(yaw)*d);
 bombs.push({x,z,start:px,t:0,duration:.44+d*.012});tone(650,113,.28,.25,'noise')
}
function wallUpdate(dt){
 watchFire(dt);
 heat=clamp(heat-dt*(hot?72:firing||keys.Space?4:63),0,100);
 if(heat<18)hot=false;
 grenadeCD-=dt;
 for(const a of bombs){
  a.t+=dt;
  if(a.t<a.duration)continue;
  for(const e of mobs){
   const d=hypot(a.x-e.x,a.z-e.z);
   if(d<6.3)hit(e,Math.round(330-d*32),false,V(e.x,.94,e.z))
  }
  shake=.094;tone(150,22,.75,1.28,'triangle');tone(6800,115,.76,1.1,'noise');
  for(let j=0;j<16;j++)spray(a.x+2*cos(j*.393),.53,a.z+2*sin(j*.393),11,true)
 }
 bombs=bombs.filter(a=>a.t<a.duration);
 mobs=mobs.filter(m=>!m.dead);
 for(let i=0;i<mobs.length;i++){
  const e=mobs[i];
  e.cd-=dt;e.hit=max(0,e.hit-dt);e.swing=max(0,e.swing-dt*3);
  if(e.z<e.stop){
   e.z+=dt*e.speed;e.t+=dt*e.speed*5;e.x+=(e.goalX-e.x)*dt*.074
  }else if(e.cd<=0){
   e.cd=1.65;e.swing=1;if(wallSound<=0){wallSound=.26;impactWall(e.x-px)}save.wall=max(0,save.wall-(e.type===2?6:2));hurt=.105
  }
  for(let j=0;j<i;j++){
   let m=mobs[j],dz=e.z-m.z;if(abs(dz)>.62)continue;
   let dx=e.x-m.x,d=dx*dx+dz*dz;if(d>.38||!d)continue;
   let f=(.62/Math.sqrt(d)-1)*.32;e.x+=dx*f;e.z+=dz*f;m.x-=dx*f;m.z-=dz*f
  }
  e.z=min(-2,e.z)
 }
 if(save.wall<=0){end(false);return}
 if(!left&&!mobs.length){end(true);return}
 $('alarm').textContent='G · 手榴弹 '+grenades+(grenadeCD>0?' · '+grenadeCD.toFixed(1)+'s':'')
}
function waveProgress(dt){
 if(left>0){
  delay-=dt;
  if(delay<=0){
   const count=level===WALL?10:alarmed?15:6;
   for(let j=0;j<count;j++)spawn();
   delay=level===WALL?.56:alarmed?.67:1.22
  }
 }
 if(level===WALL)return;
 if(!left&&mobs.length<32&&!bossPending&&!mobs.some(m=>m.type===4)){round++;beginWave()}
 for(const item of supply){
  if(!item.m.visible||hypot(px-item.x,pz-item.z)>2.65)continue;
  item.m.visible=false;bank(10+level*2);
  const n=(level+1)*(item.major?2+floor(4*min(1,kills/(8+4*level))):3)+save.scrap;haul+=n;health=min(maxHP(),health+24+5*save.med);
  ammo=weapons.map((_,j)=>stats(j).mag);loading=0;tone(440,930,.38);
  say('物资 +'+n+' · 已补充生命和弹药',2)
 }
}
function spawn(first=false,i=0){
 if(left<=0||mobs.length>=MAX)return;
 if(level===WALL){siegeSpawn();return}
 const tier=level*2+cyclePower*.91;
 const isBoss=bossPending,type=isBoss?4:rnd()<[.13,.16,.24][level]?1:level>=1&&rnd()<[0,.21,.17][level]?2:level>=1&&rnd()<(level===2?.19:.055)?3:0;
 const variant=level;
 const bearing=yaw;
 let x,z;
 for(let n=0;n<110;n++){
  const front=first&&round===0&&i<21;
  const a=bearing+(front?range(-.87,.87):n>30||!first&&rnd()<.46?rnd()*TAU:range(-1.62,1.62));
  const dist=front?range(8,22):range(16,37);
  x=px-sin(a)*dist;z=pz-cos(a)*dist;
  if(front&&i===0&&n===0){x=0;z=-4}

  if(freeSpot(x,z,1.05)&&!mobs.some(m=>(x-m.x)**2+(z-m.z)**2<1.1))break;
  if(n===109)return
 }
 if(isBoss){bossPending=false;say(bossNames[variant]+'出现！'+['当心近身震地。','横向移动，躲开熔浆。','小心连环轰击。'][variant],2.7)}
 const s=[1,.9,1.29,1.04,1.92][type]*range(.94,1.07),hp=Math.ceil([50,37,148,59,1070][type]*(1+.136*tier+.085*pressure));
 const volatile=type===0&&rnd()<.13;
 mobs.push({variant,volatile,ground:altitude(x,z),burstCD:1.4,tint:volatile?color('#ff7622'):type===0?pick(clothes):type===4?[white,color("#ff9336"),color("#64e4ff")][variant]:white,x,z,hp,max:hp,s,type,t:rnd()*TAU,phase:range(-1,1),angle:0,speed:[1.87,4.53,1.32,1.41,1.32][type]*range(.86,1.17)*min(1.8,1+.04*tier),hit:0,swing:0,cd:range(1.4,3.3),wind:0,dead:false});left--
}


// Hitscan against the moving head and thorax, in camera space.
const fxMaterial=new T.MeshBasicMaterial();
const cubes=instances(new T.BoxGeometry(1,1,1),fxMaterial,1200),blood=instances(new T.BoxGeometry(1,1,1),fxMaterial,140),bolts=instances(new T.BoxGeometry(1,1,1),fxMaterial,110);
function spray(x,y,z,count,hot=false){
 for(let i=0;i<count;i++){
  const a=rnd()*TAU,s=range(1.1,5.2);
  particles.push({x,y,z,vx:cos(a)*s,vy:range(.65,4.4),vz:sin(a)*s-1,c:color(hot?pick(['#fbe684','#ff9c12','#ff5315']):pick(['#980715','#ee1816','#ac0611','#fc3623'])),size:range(.039,.151),life:range(.26,.69)})
 }
 if(particles.length>390)particles.splice(0,particles.length-390)
}
function hit(e,damage,head,at){
 if(e.dead)return;
 e.hp-=damage;e.hit=.107;mark=.112;headHit=head;
 const prev=numbers.find(a=>a.e===e&&a.time>.59);
 if(prev){prev.d+=damage;prev.head||=head}else{
  numbers.push({x:e.x,y:e.ground+e.s*1.75,z:e.z,time:.67,d:damage,head,e,dx:pick([-1,1])*range(.7,1.15)});
  if(numbers.length>13)numbers.shift()
 }
 spray(at.x,at.y,at.z,e.hp<=0?42:10);
 if(e.hp>0)return;
 e.dead=true;kills++;onKill(e,head);bounty(e);save.total++;
 if(level<WALL&&save.scrap&&kills%25===0)haul+=save.scrap;
 if(kills%5===0)persist();
 if(kills%12===0){health=min(maxHP(),health+7);boost=3.3;tone(320,700,.24,.11)}
 pools.push({x:e.x,z:e.z,s:e.s,rot:rnd()*PI});if(pools.length>68)pools.shift();
 splat()
}
function shoot(){
 if(loading||cd>0||hot)return;
 if(wep===3){heat+=1.05;if(heat>=100){hot=true;tone(4110,440,.89,.24,'noise');tone(462,316,.36,.133,'square')}}else if(!overdrive&&ammo[wep]===0){reload();return}
 const w=stats(wep);volley++;shots[wep]++;dashRefund=exploded=explodedPulse=false;if(wep!==3&&!overdrive)ammo[wep]--;cd=max(-.014,cd)+w.period*(boost>0?.76:1);
 kick=1;burst=.045;shake=wep===1?.034:.013;
 gunshot(wep);
 const hits=[],origin=flares[wep].getWorldPosition(V()),scale=Math.tan(cam.fov*PI/360)/Math.tan(eye.fov*PI/360);
 origin.x*=scale;origin.y*=scale;origin.applyMatrix4(cam.matrixWorld);
 for(let i=0;i<w.pellets;i++){
  let spread=i?(aim&&has(1,2)?.053:.117):(aim?.002:.008),a=rnd()*TAU,rad=rnd()**.6*spread;
  let dir=V(cos(a)*rad,sin(a)*rad,-1).normalize().applyQuaternion(cam.quaternion);
  const limit=shotDistance(px,cam.position.y,pz,dir.x,dir.y,dir.z,100),horizontal=1-dir.y*dir.y;
  hits.length=0;
  for(const e of mobs){
   if(e.dead)continue;
   const ax=e.x-px,az=e.z-pz,d=(ax*dir.x+az*dir.z)/horizontal;
   if(d<.1||d>limit)continue;
   const off=abs(ax*dir.z-az*dir.x)/Math.sqrt(horizontal),y=cam.position.y+dir.y*d-e.ground-(e.hop||0);
   const assist=min(touch?.44:.205,d*(touch?.042:.009));
   if(off>e.s*.334+assist||y<-.045||y>1.839*e.s+assist)continue;
   const head=y>1.425*e.s&&off<e.s*.209+assist;
   if(y>1.48*e.s&&!head)continue;
   hits.push({e,head,d})
  }
  hits.sort((a,b)=>a.d-b.d);
  if(i<5)tracer(origin,dir,hits.length?hits[min(hits.length-1,wep===0||wep===3?1+w.special:0)].d:min(70,limit));
  if(!hits.length&&wep===0)precision=0;
  for(let j=0;j<min(hits.length,wep===0||wep===3?2+w.special:1);j++){
   const {e,head,d}=hits[j],at=cam.position.clone().addScaledVector(dir,d);
   at.y=clamp(at.y,e.ground+.25,e.ground+1.65*e.s);
   if(e.dead)continue;
   const scale=shotBonus(e,head,j),power=scale===Infinity?e.hp:Math.round(w.damage*scale*(head?2.25:1)*(wep===1?clamp(1.35-d*.048,.44,1):1)*.87**j);
   hit(e,power,head,at);
   if(wep===2)discharge(e,at,origin,power);
   weaponProc(e,head,power,at,j===0)
  }
  if(!hits.length&&i===0){
   if(limit<99){
    let at=cam.position.clone().addScaledVector(dir,max(.1,limit-.12));spray(at.x,at.y,at.z,5,true)
   }
  }
 }
 if(mark>0)tone(headHit?1490:680,260,.075,.14,'triangle')
}
function reload(){
 if(level>=WALL)return;
 if(overdrive||loading||ammo[wep]===stats(wep).mag||mode!=='playing')return;
 loading=reloadDelay();reloadSound(wep)
}
function swap(k){
 if(level>=WALL)return;
 if(mode!=='playing'||k===wep)return;
 if(!save.unlocked[k]){say('在武器工坊解锁'+weapons[k].name,1.4);return}
 wep=k;loading=0;cd=max(cd,.21);kick=.36;tone(1900,400,.19,.3,'noise')
}
function cycle(){
 if(level>=WALL)return;
 for(let i=1;i<=3;i++){const j=(wep+i)%3;if(save.unlocked[j]){swap(j);return}}
 say('回到工坊可解锁更多武器',1.4)
}
function wound(n,x,z){
 if(lockout>0)return;
 health-=max(1,Math.round(n*(1+level*.12)*(1-.04*save.perks[2])));lockout=.52;
 if(health<=0&&save.talents[2]&&!savedOnce){savedOnce=true;health=Math.ceil(maxHP()*.3);lockout=2;say('绝境 · 保命已触发',2)}
 if(save.talents[7]){focus=3;radialHit(px,pz,3.4,38);combo('复仇 · 增伤 40%');backlash()}
 hurt=.42;shake=.047;dash=Math.atan2(x-px,pz-z)+yaw;
 tone(104,30,.32,.52,'sawtooth');tone(580,60,.23,.52,'noise')
}
function playerSlide(){const a={x:px,z:pz};slide(a,.44,level<WALL?altitude(px,pz)+jumpY:-Infinity);px=a.x;pz=a.z}
function animateEnemies(dt){
 flood();const py=altitude(px,pz)+jumpY;
 mobs=mobs.filter(e=>!e.dead);
 for(let i=0;i<mobs.length;i++){
  const e=mobs[i],dx=px-e.x,dz=pz-e.z,d=hypot(dx,dz)||.01;
  e.angle=Math.atan2(dx,dz);e.cd-=dt;e.hit=max(0,e.hit-dt);e.swing=max(0,e.swing-dt*3);
  const sees=d<25&&barrier(e.x,e.ground+1.38,e.z,dx,py-e.ground,dz,1)>=1;
  if(e.dead||specialMove(e,d,dx,dz,sees,dt))continue;
  if(e.type===4&&e.variant&&sees){
   e.burstCD-=dt;
   if(e.burstCD<=0){
    e.burstCD=e.variant===1?3.2:4.3;
    if(e.variant===1){
     for(let f=-2;f<=2;f++){
      const a=e.angle+f*.23;
      incoming.push({x:e.x,y:e.ground+1.33,vy:(py-e.ground)*8/d,z:e.z,vx:sin(a)*8,vz:cos(a)*8,t:3.7,hot:true})
     }
    }else{
     for(let j=-1;j<=1;j++)danger.push({x:px+j*3,z:pz+j*.6,t:1.22+.23*j})
    }
    tone(165,540,.66,.19,'square')
   }
  }
  const reach=.7+e.s*.53;
  if(d>reach*.82&&!(e.type===3&&sees&&d<9)&&e.wind<=0){
   let v=dt*e.speed*(e.hit>0?.48:1);
   follow(e,dx,dz,d,v);e.t+=v*5.3
  }else e.t+=dt*1.65;
  if(e.wind>0){
   e.wind-=dt;if(e.wind<=0){
    if(e.type===4){
     if(jumpY<1.2&&sees&&d<4.7)wound(24,e.x,e.z);
     tone(143,25,.52,.6,'sawtooth');for(let j=0;j<16;j++)spray(e.x+4.7*cos(j*.393),e.ground+.03,e.z+4.7*sin(j*.393),4,true)
    }else incoming.push({x:e.x,y:e.ground+1.48,vy:(py-e.ground)*7/d,z:e.z,vx:dx/d*7,vz:dz/d*7,t:d/7})
    e.swing=1
   }
  }else if(e.cd<=0){
   if(e.type===4&&d<5.8){e.cd=3.7;e.wind=1.15;tone(90,320,1,.33,'sawtooth')}
   else if(e.type===3&&sees&&d<17){e.cd=3;e.wind=.51;tone(390,134,.35,.15,'square')}
   else if(jumpY<1.24&&sees&&d<reach){if(lockout<=0)vocal(e,true);wound([9,6,17,7,20][e.type],e.x,e.z);e.swing=1;e.cd=1.21}
  }
  for(let j=0;j<i;j++){
   let b=mobs[j],a=e.x-b.x,c=e.z-b.z,k=.335*(e.s+b.s),r=a*a+c*c;
   if(r>=k*k||r<.00001)continue;let f=(k/Math.sqrt(r)-1)*.44;
   e.x+=a*f;e.z+=c*f;b.x-=a*f;b.z-=c*f
  }

  if(jumpY<1.24&&d<.48*e.s){px+=dx/d*dt*2.3;pz+=dz/d*dt*2.3}
 }
 for(let e of mobs){slide(e,.31*e.s);e.ground=altitude(e.x,e.z)}
 for(const a of danger){
  a.t-=dt;if(a.t<=0){
   if(hypot(px-a.x,pz-a.z)<1.85)wound(20,a.x,a.z);
   tone(150,29,.37,.6,'triangle');spray(a.x,altitude(a.x,a.z)+.25,a.z,35,true)
  }
 }
 danger=danger.filter(a=>a.t>0);
 for(const a of incoming){
  if(shotDistance(a.x,a.y,a.z,a.vx,a.vy,a.vz,dt)<dt){a.t=0;continue}
  a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.t-=dt;
  if(abs(a.y-py-1)<1&&hypot(a.x-px,a.z-pz)<.53){wound(12,a.x,a.z);a.t=0}
 }
 for(const a of incoming)if(!a.hot&&a.t<=0)gas.push({x:a.x,z:a.z,t:3.5});
 incoming=incoming.filter(a=>a.t>0)
}

function update(dt){
 clock+=dt;music();
 if(tickRaid(dt))return;
 if(floor(clock)!==floor(clock-dt)&&floor(clock)%5===0)persist();
 hurt-=dt;mark-=dt;commTime-=dt;boost-=dt;lockout-=dt;cd=max(-.05,cd-dt);kick*=Math.exp(-16*dt);burst-=dt;shake*=Math.exp(-22*dt);
 if(loading>0){loading=max(0,loading-dt);if(!loading){ammo[wep]=stats(wep).mag;tone(1280,360,.118,.22,'square')}}
 yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2.25;
 pitch=clamp(pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.42,-1.19,1.05);
 const {x,z,v}=moveInput();
 if(level<WALL)moveField(dt,x,z,v);
 else{
  running=keys.ShiftLeft||keys.ShiftRight||touch;
  const speed=(aim?3.65:running?7.9:5.65)*dt/max(1,v);
  runCycle+=min(v,1)*speed*2.12;
  px+=(level===WALL?x:cos(yaw)*x+sin(yaw)*z)*speed;pz+=(cos(yaw)*z-sin(yaw)*x)*speed
 }
 foley(dt,v);undeadSound(dt);hazards(dt);
 if(level===HUB){baseUpdate(dt,v);return}
 if(level===WALL){
  px=clamp(px,-12.8,12.8);pz=.03;yaw=clamp(yaw,-1.47,1.47);pitch=clamp(pitch,-1.25,-.062);
  wallUpdate(dt);if(mode!=='playing')return
 }else{
  playerSlide();animateEnemies(dt);if(health<=0){end(false);return}playerSlide();if(sortieTick(dt))return
 }
 waveProgress(dt);if(mode!=='playing')return;
 cam.position.set(px,(level===WALL?5.98:altitude(px,pz)+jumpY+1.54)+sin(runCycle*2)*min(1,v)*.031,pz);
 cam.rotation.set(pitch+kick*.009,yaw,shake*range(-.3,.3),'YXZ');cam.updateMatrixWorld();
 cam.fov+=( (aim?49:71)-cam.fov)*min(1,dt*14);cam.updateProjectionMatrix();skybox.position.copy(cam.position);
 if(firing||level===WALL&&keys.Space)shoot();
 if(!overdrive&&ammo[wep]===0&&cd<=0)reload();
 const down=loading?sin(PI*loading/reloadDelay()):0;
 gun.position.set((aim?.018:.277)+sin(runCycle)*.012,-(aim?.237:.275)+.008*sin(clock*2)+kick*.016-down*.07+cos(runCycle*2)*.008, (aim?-.15:-.146)+kick*.097);
 gun.rotation.set(-.021+kick*.048-down*.085,aim?.018:.155,-.048+down*-.58+shake);
 for(let j=0;j<4;j++){guns[j].visible=j===wep;flares[j].visible=burst>0}
 flares[wep].rotation.z=rnd()*TAU;muzzle.intensity=burst>0?.72:0;
 for(const a of lamps)a.material.opacity=.63+sin(clock*25)*.14;
 effects(dt);bodies()
}


function effects(dt){
 cubes.count=bolts.count=blood.count=0;
 const part=(m,x,y,z,w,h,d,c,ry=0,rz=0)=>{
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz);obj.updateMatrix();put(m,obj.matrix,c)
 };
 for(const a of bombs){
  const t=a.t/a.duration;
  part(cubes,a.start+(a.x-a.start)*t,5.72*(1-t)+6*t*(1-t),a.z*t,.32,.4,.32,color('#ffad21'),t*12,t*15)
 }
 for(const a of particles){
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=12*dt;a.life-=dt;
  if(cubes.count>=395||hypot(a.x-px,a.z-pz)<1.13)continue;
  const rel=tmp.set(a.x,a.y,a.z).applyMatrix4(cam.matrixWorldInverse);
  const gap=hypot(rel.x,rel.y)+rel.z*.034;
  if(gap<=0)continue;
  if(rel.z>=0)continue;
  const size=min(a.size,gap*.68,-rel.z*.029);
  part(cubes,a.x,a.y,a.z,size,size*1.35,size,a.c,a.life*9,a.life*12)
 }
 particles=particles.filter(a=>a.y>altitude(a.x,a.z)+.015&&a.life>0);
 for(const a of pools){
  part(blood,a.x,altitude(a.x,a.z)+.025,a.z,a.s,.013,a.s*.54,color('#580f20'),a.rot);
  part(blood,a.x+.31,altitude(a.x+.31,a.z-.2)+.03,a.z-.2,a.s*.37,.013,a.s*.64,color('#77101c'),-a.rot)
 }
 for(const a of danger)for(let i=0;i<20;i++){
  const t=TAU*i/20;part(cubes,a.x+cos(t)*1.85,altitude(a.x+cos(t)*1.85,a.z+sin(t)*1.85)+.08,a.z+sin(t)*1.85,.54,.104,.16,color('#ff3416'),-t-PI/2)
 }
 for(const a of incoming)part(cubes,a.x,a.y,a.z,.24,.24,.24,color(a.hot?'#ff5810':'#bcff00'),clock*8,clock*5);
 for(const e of mobs)if(e.wind>0&&e.type===4){
  for(let i=0;i<34;i++){
   const t=TAU*i/34;part(cubes,e.x+4.7*cos(t),altitude(e.x+4.7*cos(t),e.z+4.7*sin(t))+.09,e.z+4.7*sin(t),.78,.066,.133,color('#ff3314'),-t-PI/2)
  }
 }
 for(const l of links.slice(-15)){
  l.t-=dt;let a=l.a;
  for(let i=1;i<=7;i++){
   const b=l.a.clone().lerp(l.b,i/7);if(i<7)b.y+=range(-.21,.21);
   const vec=b.clone().sub(a);obj.position.lerpVectors(a,b,.5);obj.scale.set(.042,.042,vec.length()+.027);obj.quaternion.setFromUnitVectors(V(0,0,1),vec.normalize());obj.updateMatrix();
   put(bolts,obj.matrix,color(i%2?'#bcffff':'#4eeeef'));a=b
  }
 }
 renderTraces(dt);if(evac)exitBeacon(part);warnings(part);
 links=links.slice(-15).filter(a=>a.t>0);
 for(const a of [cubes,blood,bolts])updateBatch(a);
 for(const n of numbers)n.time-=dt;numbers=numbers.filter(n=>n.time>0)
}
window.addEventListener("pagehide",persist);
function resize(){
 width=innerWidth;height=innerHeight;fx.width=width;fx.height=height;
 unitPx=clamp(min(width/1080,height/650),.72,1.7);
 const aspect=width/height;
 if(renderer){let h=min(height,540,Math.round(1060/aspect));renderer.setSize(Math.round(h*aspect),h,false)}
 cam.aspect=eye.aspect=aspect;eye.fov=aspect<1?77:63;cam.updateProjectionMatrix();eye.updateProjectionMatrix()
}
function hud(){
 const w=width,h=height,u=unitPx,c=ctx,cx=w/2,cy=h/2,port=w<641*u,cream='#fff3d5',orange='#ffb632',panel='#090b13d9';
 c.clearRect(0,0,w,h);
 function rect(x,y,a,b,t){c.fillStyle=t;c.fillRect(floor(x),floor(y),Math.ceil(a),Math.ceil(b))}
 function txt(str,x,y,size,t=cream,align='left',bold=true){
  c.textAlign=align;c.font=(bold?'900 ':'600 ')+Math.round(size*u)+'px "Microsoft Yahei",Arial,sans-serif';c.fillStyle=t;c.lineWidth=3*u;c.strokeStyle='#100e17d6';c.strokeText(str,x,y);c.fillText(str,x,y)
 }
 if(hurt>0){
  const g=c.createRadialGradient(cx,cy,h*.21,cx,cy,h*.88);g.addColorStop(0,'#ff030000');g.addColorStop(1,'rgba(227,21,3,'+hurt*1.85+')');rect(0,0,w,h,g);
  c.save();c.translate(cx,cy);c.rotate(dash);c.fillStyle='#ff3520';c.beginPath();c.moveTo(0,-106*u);c.lineTo(-13*u,-86*u);c.lineTo(13*u,-86*u);c.fill();c.restore()
 }
 const printed=[];
 for(const n of numbers){
  const a=V(n.x,n.y,n.z).project(cam);if(a.z>1||a.z<0)continue;
  const age=.67-n.time,dx=(a.x*cx)+u*(21+age*48)*n.dx,dy=min(a.y*-cy,-22*u)-(age*102)*u;
  c.globalAlpha=min(1,n.time*3.8);
  let tx=cx+dx,ty=cy+min(dy,-34*u);
  while(printed.some(([x,y])=>abs(x-tx)<41*u&&abs(y-ty)<21*u))ty-=22*u;
  if(ty<79*u)continue;printed.push([tx,ty]);
  txt(n.d,tx,ty,n.head?23:17,n.head?orange:cream,'center');c.globalAlpha=1
 }
 c.globalAlpha=1;
 const leftX=18*u;
 rect(leftX,18*u,port?190*u:248*u,56*u,panel);rect(leftX,18*u,4*u,56*u,'#ff502a');
 txt(level===HUB?'七号幸存者基地':level===WALL?'围墙保卫战':stageNames[level]+'   '+timeLabel(),32*u,41*u,17);
 txt(level===HUB?'围墙 '+save.wall+'/'+durability()+'  物资 '+save.stock:level===WALL?'剩余 '+(left+mobs.length)+' / '+goal:'携带物资 '+haul+'   追兵 '+mobs.length+(alarmed?' ↑':''),32*u,63*u,14,orange);
  txt(level===HUB?'⬡  '+save.cash:'⬡ '+(earned+exitBonus())+'/'+caps[level],w-79*u,42*u,18,orange,'right');
 if(!port)txt(level===HUB?'幸存者  6':'击杀  '+kills,w-79*u,65*u,14,cream,'right');

 if(save.alert>0&&level===HUB)txt('基地遇袭 · '+Math.ceil(save.alert)+' 秒后自动回防',cx,port?101*u:44*u,16,'#ff8f54','center');
 else if(commTime>0)txt(comm,cx,port||w<900*u?100*u:44*u,port?13:15,cream,'center');
 if(level===HUB){
  for(const [i,[x,z,name]] of depots.entries()){
   const a=V(x,2.45,z).project(cam);
   if(a.z<0||a.z>=1||abs(a.x)>.96||i>2&&closest!==i&&hypot(x-px,z-pz)>6.5)continue;
   const tx=clamp((1+a.x)*cx,76*u,w-76*u),ty=clamp((1-a.y)*cy+17*u,115*u,h-135*u);
   rect(tx-69*u,ty-24*u,138*u,35*u,panel);txt((!touch&&closest===i?'E  ':'')+name,tx,ty,16,i===1?'#70ffda':orange,'center')
  }
  txt(touch?'左侧移动　右侧转向　点击管理选择设施':'WASD 移动　 E 与设施互动　 B 管理基地　 Esc 暂停',cx,h-87*u,15,cream,'center');
  rect(cx-2,cy-2,4,4,cream);return
 }
 if(save.alert>0&&level<WALL&&commTime<=0)txt('基地待援 · 返程后回防',cx,port?101*u:44*u,14,orange,'center');
 if(clock<7&&!touch&&level===0&&!kills&&w>=570)txt('Shift  奔跑    左键  射击    右键  瞄准    R  装填    最后 60 秒撤离',cx,h-129*u,14,cream,'center');
 const boss=mobs.find(e=>e.type===4);
 if(boss){
  const y=(port||w<900*u?139:90)*u;
  txt(bossNames[boss.variant],cx,y,14,'#ffbf94','center');rect(cx-114*u,y+6*u,228*u,8*u,panel);
  rect(cx-113*u,y+7*u,max(0,226*u*boss.hp/boss.max),6*u,'#ff422d');
  if(boss.wind>0||danger.length)txt('撤出红圈！',cx,cy-min(104*u,cy*.31),16,'#ff8641','center')
 }


 if(level===WALL){
  const y=h-80*u,ratio=save.wall/durability();
  rect(15*u,y,180*u,58*u,panel);txt('围墙 '+save.wall+' / '+durability(),25*u,y+25*u,16,cream);
  rect(25*u,y+35*u,158*u,9*u,'#552435');rect(25*u,y+35*u,158*u*ratio,9*u,ratio>.3?'#62ffcb':'#ff5333');
  rect(w-198*u,y,182*u,58*u,panel);txt(hot?'过热 · 冷却中':'机枪热量 '+floor(heat)+'%',w-185*u,y+25*u,17,hot?'#ff704d':orange);
  rect(w-185*u,y+35*u,155*u,9*u,'#412e26');rect(w-185*u,y+35*u,min(1,heat/100)*155*u,9*u,hot?'#ff4712':orange);
  if(!touch&&clock<12)txt('A / D  沿墙移动　 左键  扫射　 G  投掷手榴弹',cx,h-91*u,14,cream,'center')
 }else{
  let target,dist=Infinity;
  if(evac){target={x:0,z:4.5};dist=hypot(px,pz-4.5)}
  else for(let a of supply)if(a.m.visible){const d=hypot(a.x-px,a.z-pz);if(d<dist){dist=d;target=a}}
  if(target&&(!evac||!atEvac())){
   const angle=Math.atan2(target.x-px,pz-target.z)+yaw;
   const a=V(target.x,altitude(target.x,target.z)+2.5,target.z).project(cam);
   const visible=cos(angle)>.05&&a.z<1&&abs(a.x)<.84,tx=visible?clamp(cx+a.x*cx,78*u,w-78*u):cx+Math.sign(sin(angle))*(cx-73*u);
   const ty=visible?clamp(cy-a.y*cy,117*u,cy-59*u):cy;
   txt((visible?'▼ ':sin(angle)<0?'◀ ':'▶ ')+(evac?'撤离 ':'物资 ')+Math.ceil(dist)+'m',tx,ty,15,evac?'#78daff':'#7dffdb','center')
  }
 }
 if(!port&&h>500&&level!==WALL){
  const R=62*u,scale=R/31;
  c.save();c.translate(w-86*u,148*u);
  c.beginPath();c.arc(0,0,R,0,TAU);c.fillStyle='#090d18ba';c.fill();c.strokeStyle='#c5b29199';c.lineWidth=u;c.stroke();c.clip();
  c.rotate(yaw);c.scale(scale,scale);c.translate(-px,-pz);
  c.strokeStyle='#605863aa';c.lineWidth=11;
  for(let road of field.roads){c.beginPath();for(let a of road)c.lineTo(...a);c.stroke()}
  c.fillStyle='#948b86';for(let b of solids)c.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2);
  for(let a of supply)if(a.m.visible)rect(a.x-1,a.z-1,2,2,'#70cfff');
  if(evac)rect(-1.8,2.7,3.6,3.6,'#59efff');
  for(let e of mobs)rect(e.x-.55,e.z-.55,e.type===4?3:1.1,e.type===4?3:1.1,e.type===4?orange:'#ff4d3c');

  c.restore();c.save();c.translate(w-86*u,148*u);c.fillStyle=cream;c.beginPath();c.moveTo(0,-7*u);c.lineTo(5*u,6*u);c.lineTo(0,3*u);c.lineTo(-5*u,6*u);c.fill();c.restore()
 }
 if(mobs.length){
  // Small peripheral bearings only for threats behind the player.
  for(const e of mobs){
   const d=hypot(e.x-px,e.z-pz),a=Math.atan2(e.x-px,pz-e.z)+yaw;
   if(cos(a)>.72||d>5&&mobs.length>5)continue;
   c.save();c.translate(cx,cy);c.rotate(a);rect(-5*u,-min(h,w)*.246,10*u,4*u,d>4?orange:'#ff4a28');c.restore()
  }
 }
 c.save();c.translate(cx,cy);
 for(let j=0;j<4;j++){
  c.rotate(PI/2);let d=(aim?5:8)*u+kick*6*u;
  rect(-2*u,d-1,4*u,9*u,'#090b13');rect(-u,d,2*u,7*u,'#fffeed');
  if(mark>0){c.save();c.rotate(.785);rect(-1.25*u,d+2*u,2.5*u,8*u,headHit?'#ff4a1d':'#fff5c4');c.restore()}
 }
 rect(-u,-u,3*u,3*u,cream);c.restore();
 if(level===WALL)return;
 if(loading){
  txt('装填中',cx,cy+58*u,14,orange,'center');rect(cx-39*u,cy+66*u,78*u,4*u,panel);rect(cx-39*u,cy+66*u,78*u*(1-loading/reloadDelay()),4*u,orange)
 }
 const y=h-82*u;
 rect(17*u,y,port?141*u:214*u,63*u,panel);
 rect(29*u,y+18*u,22*u,8*u,'#ff4229');rect(36*u,y+11*u,8*u,22*u,'#ff4229');
 txt(health,60*u,y+34*u,31,health<31?'#ff4626':cream);
 const ww=port?11:18;
 for(let i=0;i<10;i++)rect((29+i*(ww+1))*u,y+44*u,ww*u,8*u,health>i*maxHP()/10?'#ff4628':'#583439');
 const len=(port?141:214)*u;
 rect(17*u,y-23*u,len,21*u,panel);
 txt(winded?'力竭':'体力',24*u,y-8*u,13,winded?orange:'#73ecde');
 rect(59*u,y-16*u,len-52*u,7*u,'#2b4649');rect(59*u,y-16*u,(len-52*u)*stamina/maxStamina(),7*u,winded?orange:'#69e6ca');
 if(boost>0)txt('狂热  +32% 射速',24*u,y-30*u,15,orange);
 if(comboTime>0)txt(comboText,w-25*u,y-9*u,14,'#75ebf6','right');
 if(warningTime>0)txt(warning,cx,cy-62*u,16,'#ffcc64','center');
 const start=w-(port?162:215)*u;rect(start,y,w-start-17*u,63*u,panel);
 txt(stats(wep).name,start+13*u,y+22*u,14,orange);
 txt(overdrive?'∞  '+overdrive.toFixed(1)+'s':ammo[wep]+' / '+stats(wep).mag,start+12*u,y+53*u,27,ammo[wep]<4?'#ff7944':cream);
 if(!port)txt('[ '+(wep+1)+' ]',w-30*u,y+48*u,14,'#ccc8bf','right')
}
function frame(now){
 requestAnimationFrame(frame);const dt=min(.065,max(.0001,(now-last)/1000));last=now;
 if(mode!=='playing')return;
 update(dt);if(mode!=='playing')return;
 renderer.clear();renderer.render(scene,cam);renderer.clearDepth();renderer.render(view,eye);hud()
}
function capture(){
 if(!document.pointerLockElement&&fx.requestPointerLock){
  try{fx.requestPointerLock()?.catch(()=>{})}catch{}
 }
}
function resetControls(){
 keys={};joy.x=joy.z=0;firing=aim=drag=false;fingers.clear();$('pad').firstChild.style.transform=''
}
const fingers=new Map();
function look(x,y){
 yaw-=x*(aim?.0016:.00265);pitch=clamp(pitch-y*(aim?.00165:.00256),-1.19,1.05)
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement&&mode!=='playing'){document.exitPointerLock();return}
 if(pointing&&!document.pointerLockElement)pause();pointing=!!document.pointerLockElement
});
window.addEventListener('resize',resize);
window.addEventListener('blur',()=>{resetControls();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){
  if(mode==='playing')pause();else if(mode==='paused')return;else if(['shop','command','sortie','fort','works'].includes(mode))resume();else if(mode!=='home')home();return
 }
 if(mode!=='playing')return;
 e.preventDefault();keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyB'&&level===HUB)campMenu();if(e.code==='KeyE'){if(level===HUB)interact();else extract()}if(e.code==='KeyR')reload();if(e.code==='KeyG')alarm();
 if(e.code==='KeyQ')activate(0);if(e.code==='Space')activate(1);if(e.code==='KeyF')activate(2);
 if(/^Digit[123]$/.test(e.code))swap(+e.code.at(-1)-1)
});
window.addEventListener('keyup',e=>keys[e.code]=false);
window.addEventListener('pointerdown',e=>{
 if(mode!=='playing'||e.target.closest('button')&&e.target.id!=='fire')return;
 if(e.pointerType==='mouse'){
  if(e.button===0){drag=firing=true;if(!touch)capture()}if(e.button===2)aim=true;return
 }
 touch=true;$('touch').hidden=false;
 const role=e.target.id==='fire'?'fire':e.clientX<width*.43?'move':'look';
 if(role==='fire')firing=true;
 fingers.set(e.pointerId,{role,x:e.clientX,y:e.clientY});
 if(role==='move'){$('pad').style.left=e.clientX-46+'px';$('pad').style.top=e.clientY-46+'px'}
});
window.addEventListener('pointermove',e=>{
 if(mode!=='playing')return;
 if(e.pointerType==='mouse'){if(drag||document.pointerLockElement)look(e.movementX,e.movementY);return}
 const f=fingers.get(e.pointerId);if(!f)return;
 const dx=e.clientX-f.x,dy=e.clientY-f.y;
 if(f.role==='move'){
  let d=max(42,hypot(dx,dy));joy.x=dx/d;joy.z=dy/d;$('pad').firstChild.style.transform='translate('+joy.x*40+'px,'+joy.z*40+'px)'
 }else{look(dx*2,dy*2);f.x=e.clientX;f.y=e.clientY}
});
function release(e){
 if(e.pointerType==='mouse'){if(e.button===2)aim=false;else drag=firing=false;return}
 const f=fingers.get(e.pointerId);if(!f)return;
 if(f.role==='move'){joy.x=joy.z=0;$('pad').firstChild.style.transform=''}
 if(f.role==='fire')firing=false;fingers.delete(e.pointerId)
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
window.addEventListener('wheel',()=>{if(mode==='playing')cycle()});
$('return').onclick=back;$('pause').onclick=pause;$('alarm').onclick=alarm;$('swap').onclick=cycle;$('reload').onclick=reload;
content.addEventListener('click',e=>{if(e.target.closest('button'))click()},true);
resize();soundIcon();home();requestAnimationFrame(frame);
for(let i=0;i<3;i++)$('device'+i).onclick=()=>activate(i)
