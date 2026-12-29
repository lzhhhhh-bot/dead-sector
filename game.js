'use strict';
const stageNames=['焚城大道','六号熔炉','回声天塔','洪水港区','隔离医院'];
const routes=[0,3,1,4,2],difficulty=(k=level)=>routes.indexOf(k);
const durations=[180,240,300,210,270];
const weapons=[
 {name:'裂齿 · 自动步枪',price:0,damage:32,period:.104,mag:36,load:1.25,pellets:1,ability:'钨芯穿甲',desc:'弹头贯穿尸群，每级多穿一只'},
 {name:'丧钟 · 泵动霰弹',price:85,damage:30,period:.64,mag:8,load:1.71,pellets:9,ability:'碎骨铅弹',desc:'每级多两枚弹丸，5 米内击杀加 4 护盾，冷却 0.6 秒'},
 {name:'雷铳 · 电弧机炮',price:210,damage:65,period:.245,mag:24,load:1.48,pellets:1,ability:'连锁放电',desc:'每级多跳一只，越密集越有效'},
 ...arsenal
];
const modNames=['膛压强化','高速枪机','扩容供弹','核心'],costs=[14,18,12,35],maxMods=[8,6,6,4],key='deadsector-v1';
let save={presets:[null,null,null],perks:[0,0,0,0],talents:Array(8).fill(false),rig:[false,false,false],kit:weapons.map(()=>Array(6).fill(0)),med:0,scrap:0,radio:0,trips:[0,0,0],stock:0,cash:0,equip:0,unlocked:[true,false,false],mods:weapons.map(()=>[0,0,0,0]),total:0,mute:false};
try{Object.assign(save,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
// Refund the recorded build costs once. Removed ranks are the migration marker.
const invested=n=>3*n*(n+1);
const towers=save.sentry||0,refund=invested(save.fort||0)+invested(save.mount||0)+invested(save.belt||0)+5*towers+7*towers*(towers-1)/2;
save.stock+=refund;
let refundNotice=refund>0;
for(const k of ['sentry','fort','mount','belt','wall','timer','alert','underAttack','attacks','frags','defended'])delete save[k];
// Grow the existing save and each preset without losing ownership or socket choices.
function expandBuild(p,owned=false){
 p.perks=upgrades.map((_,i)=>p.perks?.[i]||0);
 // Retire the old draw perk in both the live build and saved presets.
 const old=p.talents||[];
 p.talents=traits.map((_,i)=>!!old[i+(old.length===16&&i>=10?1:0)]);
 p.kit=weapons.map((_,k)=>kits[k].map((v,j)=>p.kit?.[k]?.[j]??(owned?0:false)))
}
expandBuild(save,true);for(const p of save.presets)if(p)expandBuild(p);
save.trips=stageNames.map((_,k)=>save.trips[k]||0);
save.mods=weapons.map((_,k)=>save.mods[k]||[0,0,0,0]);
save.unlocked=weapons.map((_,k)=>k===0||!!save.unlocked[k]);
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
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(touch)orientGame();else document.documentElement.requestFullscreen?.().catch(()=>{})};
let mode='home',level=0,round=0,earned=0,kills=0,clock=0;
let danger=[],mobs=[],particles=[],numbers=[],incoming=[],links=[],pools=[],wep,ammo,cd,loading,runCycle,hurt,lockout,mark,headHit,kick,burst,dash,boost;
let goal,left,delay,alarmed,bossPending,comm,commTime,shake;
let yaw,pitch,px,pz,health,pointing=false,firing=false,aim=false,drag=false,keys={},joy={x:0,z:0};
let renderer,width,height,unitPx,last=performance.now(),touch=matchMedia('(pointer:coarse)').matches;
const btn=(text,fn,cls='',off=false)=>'<button class="'+cls+'" onclick="'+fn+'" '+(off?'disabled':'')+'>'+text+'</button>';
const nav=(a,b,c)=>'<nav>'+a+b+c+'</nav>';
function show(m,body,small=false){
 const scroll=mode===m?content.scrollTop:0;content.dataset.screen=m;
 mode=m;menu.hidden=false;menu.className=m==='home'?'':(m==='paused'||m==='draft'||m==='lost'||m==='won'?'inner overlay':'inner');content.className=m==='home'?'home':'';
 content.innerHTML=m==='home'?body:'<div class="panel '+(small?'small':'')+'">'+body+'</div>';
 content.scrollTop=scroll;$('touch').hidden=$('play').hidden=true;
 ctx.clearRect(0,0,width,height);resetControls();if(document.pointerLockElement){pointing=false;document.exitPointerLock()}persist()
}

const HUB=5;
let haul=0,closest=-1;
const evacTime=()=>4-save.radio*.5;
const risk=['低危','高危','极危','警戒','险境'];
const works=[
 ['med','医务站','阿棠','每级生命上限 +20，每箱额外恢复 5 点生命','咬伤先给我瞧瞧，别拿袖子一裹就出门。'],
 ['scrap','回收站','孟叔','每级每箱多得 1 物资，每击杀 25 只再得 1 物资','看见铜线捎两卷回来，我有用。'],
 ['radio','通讯站','小严','每级缩短撤离等待 0.5 秒，最低 2 秒','我给你留一条专线。到蓝圈再呼叫。']
];
let pressure=0,cyclePower=0;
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
// Tune to the equipped weapon. The history bonus saturates, including migrated saves.
function firepower(k){
 const w=stats(k);
 return Math.log2(max(1,w.damage*w.mag/(w.period*w.mag+w.load)*[1+.15*w.special,w.pellets*.56,1+.31*(w.special+1),1.25,1.35,1.38,1.17,1.8,1.08,1.84][k]/248))
}
function threat(){
 pressure=firepower(run.primary);
 cyclePower=min(3.5,Math.log2(1+save.trips[level]*.21));
 return Math.round([120,158,197,234,272][difficulty()]*(1+.083*pressure+.077*cyclePower+.048*min(8,round)))
}
function home(){
 show('home','<div class="title"><h1>尸潮<span>禁区</span></h1><div class="en">DEAD SECTOR<i class="stripes"></i></div>'+nav(
 btn(images[0]+'进入基地','start(HUB)','go'),btn(images[1]+'基地管理','start(HUB,true)'),btn(images[2]+'生存手册','records()'))+'</div>')
}
function records(){
 show('records','<div class="row"><h2>生存手册</h2>'+btn('返回','home()')+'</div><div class="strip">外出与撤离</div><p>每趟限时 3 至 5 分钟。临时强化只在本趟生效，按 Tab 或暂停查看。每箱只能开一次。最后 60 秒，回出发地蓝圈按 E 或点「呼叫撤离」，留在圈内 '+evacTime()+' 秒。离圈要重新呼叫。击杀首领不是撤离条件。</p><div class="strip">零件与物资</div><p>右上角显示成功撤离能带回的零件和上限。击杀、开箱积累回收零件，成功撤离另有奖励。阵亡只带回回收零件的 20%，向下取整。主动放弃或超时，本趟收入全部丢失。已入库的物资和零件不受影响。</p><p>G 引尸只影响当前一波，增加敌人数，每只非首领敌人提供的回收进度提高 50%。每波限用一次，不能提高单趟上限。橙圈会自爆，绿圈有毒，直线冲锋要侧移。</p><div class="strip">操作</div><p>'+(touch?'左手摇杆推到底疾跑，右手滑动瞄准。按住开火键并拖动可边射击边转向，推得越远转得越快，回中保持方向，松开停火。点击屏幕按钮使用已安装的改装。':'WASD 移动，Shift 疾跑，左键开火，右键瞄准，R 换弹，Esc 暂停。空格跳跃，C 或左 Ctrl 闪避。安装后 Q 喷射、X 强跳、F 超载。')+' 外出时跳跃消耗 12 体力。闪避消耗 20 体力，沿移动方向闪开 3.25 米，短暂无敌，原地按则后撤。冷却 1.25 秒。 在基地按 B 管理，走近并面向幸存者按 E 互动。每趟只能带一把枪。找老罗选定出击武器，找秦教官分配训练点，首件外出改装免费，重置加点和更换已购插件免费。</p>')
}
function intel(){
 show('intel','<div class="row"><h2>老梁 · 首领档案</h2>'+btn('返回基地','resume()')+'</div>'+routes.map(i=>'<div class="strip"><h3>'+stageNames[i]+'　/　'+bossNames[i]+'</h3><p>'+bossTips[i]+'</p></div>').join('')+'<small>首领半血后会改变攻势。护甲会削弱连击加成和重复命中的弹丸。金色菱形标出位置，破绽期间瞄准发光核心。每趟最多一只，击杀额外携带 5 / 7 / 10 / 12 / 15 物资，撤离后入库。</small>')
}
function statusLine(){
 return '<p>库存物资 <strong>'+save.stock+'</strong>　累计清剿 '+save.total+' 只　撤离等待 '+evacTime()+' 秒</p>'
}
function campMenu(){
 show('command','<div class="row"><h2>七号幸存者基地</h2>'+btn('返回基地','resume()')+'</div>'+statusLine()+
 '<div class="campgrid">'+gearPanel()+'<div class="stack">'+btn('外出搜集　/　阿隼','expedition()','go')+btn('人物训练　/　秦教官　·　'+credits()+' 点','academy()')+btn('武器工坊　/　老罗','shop(save.equip)')+btn('基地建设　/　医务 · 回收 · 通讯','buildOffice()')+btn('首领档案　/　老梁','intel()')+'</div></div>')
}
function expedition(choose=false){
 const locker=choose?'<div class="locker">'+weapons.map((w,k)=>save.unlocked[k]?btn(w.name,'save.equip='+k+';expedition()',k===save.equip?'installed':''):'').join('')+'<small>可选已解锁的枪械，找老罗可购买新枪。</small></div>':'';
 show('sortie','<div class="row"><h2>外出搜集</h2>'+btn('返回基地','resume()')+'</div>'+statusLine()+
 '<div class="row sortie-gun"><span>本趟仅带　<strong>'+weapons[save.equip].name+'</strong></span>'+btn(choose?'收起':'去选枪','expedition('+!choose+')')+'</div>'+locker+'<div class="stack routes">'+routes.map((i,d)=>btn('<b>0'+(d+1)+'</b><span>'+stageNames[i]+'<small>'+risk[i]+'　'+durations[i]/60+' 分钟</small></span><strong>上限 '+caps[i]+' 零件</strong>','start('+i+')',d===0?'go':'')).join('')+'</div><p>每趟随机战况，临时强化在结算后清空。最后 60 秒回起点蓝圈，按 E 呼叫撤离并停留 '+evacTime()+' 秒。超时丢失本趟全部收益。</p>',true)
}
function interact(){
 if(level!==HUB||mode!=='playing')return;
 if(closest===0)shop(save.equip);else if(closest===1)expedition();else if(closest===2)intel();else if(closest===6)academy();else if(closest>2)buildOffice(closest-3);else campMenu()
}
function back(){
 if(level===HUB)campMenu();
 else extract()
}
const caps=[360,500,680,430,585];
let remaining=0,boarding=0,evac=false,salvage=0;
const timeLabel=()=>floor(Math.ceil(remaining)/60)+':'+String(Math.ceil(remaining)%60).padStart(2,'0');
const atEvac=()=>hypot(px,pz-4.5)<=3.8&&jumpY<.5;
// Keep fractions until settlement. Reserve the last share for successful extraction.
function bank(value){
 salvage+=value;
 earned=min(caps[level]-60-difficulty()*16,floor(salvage+1e-6))
}
function bounty(e){
 const rate=kills<=100?1.2:kills<=250?.7:.27-.027*difficulty();
 const weight=[1,1,1.5,1.5,0][e.type];
 bank(e.type===4?22+2*difficulty():weight*rate*(1+difficulty()*.075)*(alarmed?1.5:1))
}
function exitBonus(){
 return level<HUB?min(60+16*difficulty(),kills+10*supply.filter(a=>!a.m.visible).length):0
}
function extract(){
 if(mode!=='playing'||level>=HUB||!evac||!atEvac()||boarding)return;
 boarding=evacTime();tone(330,780,.29,.23,'triangle')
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
 cam.position.set(px,1.63+jumpY-.15*leanStep()+sin(runCycle*2)*min(1,v)*.03,pz);
 cam.rotation.set(pitch,yaw,bankAngle*leanStep(),'YXZ');cam.updateMatrixWorld();cam.fov=72;cam.updateProjectionMatrix();skybox.position.copy(cam.position);
 effects(dt);bodies()
}
function pause(){
 if(mode!=='playing')return;
 show('paused','<h2>行动暂停</h2>'+(level===HUB?statusLine():runStatus())+'<div class="stack">'+btn('继续','resume()','go')+
 (level===HUB?btn('基地管理','campMenu()')+btn('返回主菜单','home()'):btn('放弃本趟 · 丢弃战利品','end(false,&quot;abandon&quot;)'))+'</div>',true)
}
function end(win,reason=''){
 if(mode!=='playing'&&mode!=='paused')return;
 const prize=win?haul:0,bonus=win?exitBonus():0;
 const parts=win?earned+bonus:reason?0:floor(earned*.2);
 save.stock+=prize;save.cash+=parts;haul=0;
 const title=win?'撤离成功':reason==='timeout'?'错过撤离':reason?'放弃行动':'救援队已接回你';
 const note=win?'回收 '+earned+' 零件，撤离奖励 '+bonus+' 零件。':reason?'本趟零件和物资全部遗失。':'带回回收零件的 20%，不含撤离奖励。物资遗失。';
 tone(win?220:130,win?880:24,1,.42,'sawtooth');
 show(win?'won':'lost','<h2>'+title+'</h2><p>'+note+'</p><div class="strip">清剿 '+kills+'　零件 +'+parts+'　物资 +'+prize+'</div>'+pickedLine()+btn('返回幸存者基地','start(HUB)','go'),true)
}
function price(k,i){return Math.round(costs[i]*1.63**save.mods[k][i])}
function stats(k){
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
 show('shop','<div class="row"><h2>武器工坊</h2>'+btn('返回基地','resume()')+'</div><div class="tabs guns">'+weapons.map((v,i)=>btn(v.name.split(' ')[0]+(i===save.equip?' ◆':''),'shop('+i+')',i===k?'sel':'')).join('')+'</div>'+
 '<div class="strip"><div class="row"><h3>'+w.name+'</h3>'+(!u?btn('解锁 '+w.price+' 零件','purchase('+k+',-1)','go',save.cash<w.price):btn(k===save.equip?'出击武器':'选作出击武器','save.equip='+k+';shop('+k+')','go',save.equip===k))+'</div>'+
 '<p>伤害 <strong>'+w.damage+(w.pellets>1?' × '+w.pellets:'')+'</strong>　射速 <strong>'+(1/w.period).toFixed(1)+'/秒</strong>　弹匣 <strong>'+w.mag+'</strong></p><small>'+w.ability+'　/　'+w.desc+'</small></div><div class="mods">'+
 modNames.map((n,i)=>{let cost=price(k,i),lv=save.mods[k][i],full=lv>=maxMods[i];return btn('<div>'+(i===3?w.ability:n)+'　'+lv+'/'+maxMods[i]+'<small>'+['单发伤害 +22%','基础射速 +16%','基础载弹 +25%',['穿透 +1','弹丸 +2','电弧跳跃 +1','满速射速 +6%','穿透 +1','火焰射程 +2 米','冻结时间 +0.2 秒','爆炸半径 +0.45 米','引爆所需钉数 −1','弹射次数 +1'][k]][i]+'</small></div><b>'+(full?'已满':scrap+cost)+'</b>','purchase('+k+','+i+')','',!u||full||save.cash<cost)}).join('')+'</div>'+kitButtons(k)+recipes(k))
}
function say(msg,time=4){comm=msg;commTime=time}
function start(i,manage=false){
 if(i!==HUB&&!fields[i])return;
 audio();if(touch&&!orientationActive)orientGame();
 if(!renderer){
  try{renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.autoClear=false;$('world').appendChild(renderer.domElement)}catch{show('error','<h2>无法启用 WebGL</h2><p>请开启浏览器硬件加速后重试。</p>'+btn('返回','home()'));return}
 }
 resetControls();level=i;resetRig();resetRun();resetFlight();salvage=boarding=0;evac=false;remaining=durations[i]||0;round=0;earned=kills=0;clock=0;px=0;pz=4.5;health=maxHP();resetMusic();resetFoley();yaw=0;pitch=-.149;
 wep=save.equip;ammo=weapons.map((_,j)=>stats(j).mag);cd=loading=runCycle=hurt=lockout=mark=kick=burst=dash=boost=shake=0;
 charged=[];danger=[];mobs=[];particles=[];numbers=[];incoming=[];links=[];pools=[];
 haul=0;alarmed=false;bossPending=false;bossArrived=false;
 if(i>=HUB){if(biome!==HUB||built!==campState())buildCamp()}else if(!region||biome!==i)buildMap(i);
 for(let a of supply)a.m.visible=true;

 navTarget=-1;
 if(i===HUB){pz=18;pitch=-.054;closest=-1;say(refundNotice?'旧版设施已折回 '+refund+' 物资':touch?'点击「基地管理」选择设施':'七号基地 · B 打开管理',4);refundNotice=false}
 else initIngress()
 gun.visible=i!==HUB;
 if(i!==HUB)beginWave();

 persist();
 if(manage)campMenu();else resume()
}
function resume(){
 if(level===HUB&&built!==campState())buildCamp();
 mode='playing';menu.hidden=true;$('touch').hidden=!touch;$('play').hidden=false;
 resize();last=performance.now();audio();$('return').hidden=level!==HUB;$('return').textContent=touch?'基地管理':'B · 管理';
 $('alarm').hidden=level<HUB&&alarmed;
 $('reload').hidden=level>=HUB;$('fire').hidden=level===HUB;
 if(!touch&&!document.pointerLockElement)capture()
}

// Let the tower build up to full density before the extraction window.
function towerRamp(){
 return level===2?clamp((170-clock)/140,0,1)*clamp(1.34-pressure*.38,0,1):0
}
function beginWave(){
 goal=threat();if(!round)save.trips[level]++;
 left=goal;delay=.25;alarmed=false;
 $('alarm').hidden=false;
 $('alarm').textContent=(touch?'':'G · ')+'引尸 · 本波回收 +50%';say(round?'尸群增援 · '+goal+' 只':conditions[run.contract].slice(0,2).join(' · '),5);
 const count=min([34,53,72,95,103][difficulty()]-floor(towerRamp()*7)+round*10+floor(pressure*4),174);
 for(let i=0;i<count;i++)spawn(true,i)
}
function alarm(){
 if(mode!=='playing')return;
 if(level===HUB){interact();return}
 if(alarmed)return;
 alarmed=true;const extra=Math.ceil(goal*.67);goal+=extra;left+=extra;$('alarm').hidden=true;say('本波额外增援 '+extra+'　回收效率 +50%',2.8);
 for(let i=0;i<3;i++)tone(250,720,.82,.29,'sawtooth',i*.48)
}
function waveProgress(dt){
 if(left>0){
  delay-=dt;
  if(delay<=0){
   const relief=run.bossAt!==undefined&&clock-run.bossAt<16;
   const count=alarmed?13:max(2,3+difficulty()+min(3,round)-(towerRamp()>.56?1:0)-(relief?2:0));
   for(let j=0;j<count;j++)spawn();
   delay=alarmed?.7:1.52+.13*towerRamp()+(relief?.36:0)-.156*difficulty()-min(.2,round*.04)
  }
 }
 if(!bossArrived&&(clock>=55||clock>=45&&!left&&mobs.length<32))bossPending=true;
 if(bossPending)spawn(false,0,true);
 if(!left&&mobs.length<32&&!(run.bossAt!==undefined&&clock-run.bossAt<12)){round++;beginWave()}
 for(const item of supply){
  if(!item.m.visible||hypot(px-item.x,pz-item.z)>2.65)continue;
  item.m.visible=false;bank(10+difficulty());lootBonus();
  const n=Math.round((1+difficulty()/2)*(item.major?2+floor(4*min(1,kills/(8+2*difficulty()))):3))+save.scrap;haul+=n;health=min(maxHP(),health+24+5*save.med);
  ammo=weapons.map((_,j)=>stats(j).mag);loading=0;tone(440,930,.38);
  say('物资 +'+n+' · 已补充生命和弹药',2)
 }
}
function spawn(first=false,i=0,isBoss=false){
 if((!isBoss&&left<=0)||mobs.length>=MAX-(isBoss?0:1))return;
 const d=difficulty(),late=clamp((clock-45)/(durations[level]-105),0,1);
 const tier=d-towerRamp()*.72+cyclePower*.61+late*(.14*d+.11*min(pressure,4)),opening=first&&!round;
 // Ease mid-builds into the tower. Fully geared runs keep the same opening.
 const early=d===4?1-.12*clamp(1-clock/34,0,1)-.17*towerRamp():1;
 const draw=rnd(),fast=(.105+.026*d+(d===1?.032:d===3?.024*clamp((clock-25)/25,0,1):0))*early,heavy=.038*d*early,acid=[0,.027,.053,.08,.106][d]*early;
 const type=isBoss?4:draw<fast?1:draw<fast+heavy?2:draw<fast+heavy+acid?3:0;
 let x,z;
 if(opening){
  for(let n=0;n<90;n++){
   const a=yaw+range(-1.46,1.46),dist=range(15-d,42);
   x=px-sin(a)*dist;z=pz-cos(a)*dist;
   if(freeSpot(x,z,1.05)&&!mobs.some(m=>(x-m.x)**2+(z-m.z)**2<1.1))break;
   if(n===89)return
  }
 }else{
  const gate=ingress(isBoss);
  if(!gate)return;
  x=gate.x;z=gate.z
 }
 const s=[1,.9,1.29,1.04,2][type]*range(.94,1.07),hp=Math.ceil([50,37,148,59,1][type]*(.89+.15*tier+.032*d*d+(.064+.048*d)*pressure)*run.density);
 const volatile=type===0&&rnd()<.055+.018*d;
 const e={variant:level,volatile,ground:altitude(x,z),rise:opening?0:1,tint:volatile?color('#ff7622'):type===0?pick(clothes):white,x,z,hp,max:hp,s,type,t:rnd()*TAU,phase:range(-1,1),angle:0,speed:[1.87,4.53,1.32,1.41,1.32][type]*range(.86,1.17)*(.94+.061*tier)*run.pace,hit:0,swing:0,cd:range(1.4,3.3),wind:0,dead:false};
 if(isBoss){bossStats(e);run.bossAt=clock}else left--;
 mobs.push(e)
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
 if(e.rise>0)return;
 if(e.type===4)damage=bossDamage(e,damage,head);
 e.hp-=damage;e.hit=.107;mark=.112;headHit=head;
 const prev=numbers.find(a=>a.e===e&&a.time>.59);
 if(prev){prev.d+=damage;prev.head||=head}else{
  numbers.push({x:e.x,y:e.ground+e.s*1.75,z:e.z,time:.67,d:damage,head,e,dx:pick([-1,1])*range(.7,1.15)});
  if(numbers.length>13)numbers.shift()
 }
 spray(at.x,at.y,at.z,e.hp<=0?42:10);
 if(e.hp>0)return;
 e.dead=true;kills++;onKill(e,head);bounty(e);save.total++;
 if(e.type===4){const crates=[5,7,10,12,15][difficulty()];haul+=crates;say(bossNames[level]+' 已击杀 · 携带物资 +'+crates,3);tone(260,960,.39,.23,'square')}
 if(level<HUB&&save.scrap&&kills%25===0)haul+=save.scrap;
 if(kills%5===0)persist();
 if(health>0&&kills%12===0){
  if(ready('frenzy',difficulty()*.64))heal([6,5,4,3,2][difficulty()]);
  boost=3.3;tone(320,700,.24,.11)
 }
 pools.push({x:e.x,z:e.z,s:e.s,rot:rnd()*PI});if(pools.length>68)pools.shift();
 splat()
}
function shoot(){
 if(loading||cd>0)return;
 if(!overdrive&&ammo[wep]===0){reload();return}
 const w=stats(wep);
 volley++;shots[wep]++;dashRefund=exploded=explodedPulse=false;run.first=ammo[wep]===w.mag&&!overdrive;
 if(!overdrive)ammo[wep]--;
 cd=max(-.014,cd)+weaponRate(w)*(boost>0?(run.cards.boost?.65:.76):1)*(run.cards.surge&&overdrive?.8:1);
 kick=1;burst=.045;shake=wep===1?.034:.013;
 gunshot(wep);
 const hits=[],origin=flares[wep].getWorldPosition(V()),scale=Math.tan(cam.fov*PI/360)/Math.tan(eye.fov*PI/360);
 origin.x*=scale;origin.y*=scale;origin.applyMatrix4(cam.matrixWorld);
 if(wep===7||wep===9){
  launchRound(w,origin,V(0,0,-1).applyQuaternion(cam.quaternion));
  return
 }
 if(wep===5)flame(w,origin,V(0,0,-1).applyQuaternion(cam.quaternion));
 else for(let i=0;i<w.pellets;i++){
  let spread=i?(aim&&has(1,2)?.053:.117):(wep===4?.001:aim?.002:wep===3?.016:.008),a=rnd()*TAU,rad=rnd()**.6*spread;
  let dir=V(cos(a)*rad,sin(a)*rad,-1).normalize().applyQuaternion(cam.quaternion);
  const limit=shotDistance(px,cam.position.y,pz,dir.x,dir.y,dir.z,100),horizontal=1-dir.y*dir.y;
  hits.length=0;
  for(const e of mobs){
   if(e.dead||e.rise>0)continue;
   const ax=e.x-px,az=e.z-pz,d=(ax*dir.x+az*dir.z)/horizontal;
   if(d<.1||d>limit)continue;
   const off=abs(ax*dir.z-az*dir.x)/Math.sqrt(horizontal),y=cam.position.y+dir.y*d-e.ground-(e.hop||0);
   const assist=min(touch?.44:.205,d*(touch?.042:.009));
   if(e.type===4){
    const radius=e.open>0?.66:breakable(e)?.52:.41,core=bossCoreHit(e,dir,radius);
    if(core||(off<e.s*.51&&y>.05&&y<e.s*1.92))
     hits.push({e,d,head:core});
    continue
   }
   if(off>e.s*.334+assist||y<-.045||y>1.839*e.s+assist)continue;
   const head=y>1.425*e.s&&off<e.s*.209+assist;
   if(y>1.48*e.s&&!head)continue;
   hits.push({e,head,d})
  }
  hits.sort((a,b)=>a.d-b.d);
  if(i<5)tracer(origin,dir,hits.length?hits[min(hits.length-1,penetration(w)-1)].d:min(70,limit));
  if(!hits.length&&wep===0)precision=0;
  for(let j=0;j<min(hits.length,penetration(w));j++){
   const {e,head,d}=hits[j],at=cam.position.clone().addScaledVector(dir,d);
   at.y=clamp(at.y,e.ground+.25,e.ground+1.65*e.s);
   if(e.dead)continue;
   const scale=shotBonus(e,head,j),power=scale===Infinity?e.hp:Math.round(w.damage*scale*directBonus(e,d,j,head)*runBonus(e,d,head)*(head?2.25:1)*(wep===1?clamp(1.35-d*.048,.44,1):1)*(wep===4&&has(4,3)?1:.87**j));
   hit(e,power,head,at);
   if(wep===2)discharge(e,at,origin,power);
   weaponProc(e,head,power,at,j===0);
   if(wep>=3&&(j===0||wep===6))extraImpact(e,head,power,at,j===0,w);
   runProc(e,at,power,i===0&&j===0)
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
 if(level>=HUB)return;
 if(overdrive||loading||ammo[wep]===stats(wep).mag||mode!=='playing')return;
 if(!ammo[wep]&&run.cards.reload)blast(cam.position.clone(),5,95);
 if(wep===7&&has(7,3))blast(cam.position.clone(),linked(14)?8:4,115);
 loading=reloadDelay();reloadSound(wep)
}
function wound(n,x,z){
 if(lockout>0||health<=0)return;
 const a=run.cards,dmg=max(1,Math.round(n*(.91+.111*difficulty())*(1-.04*save.perks[2])*(a.glass?1.2:1)*(a.berserk&&health<maxHP()/2?.85:1)));
 const blocked=min(run.barrier,dmg);
 run.barrier-=blocked;run.shieldDelay=clock+8;
 health=max(0,health-(dmg-blocked));lockout=level===2?.48:.52;
 if(health&&blocked&&!run.barrier&&a.armor)ricochet(cam.position.clone(),null,4,78);
 if(health&&a.nova&&ready('nova',6))nearby(cam.position,5,freeze);
 if(health<=0&&save.talents[2]&&!savedOnce){savedOnce=true;health=Math.ceil(maxHP()*.3);lockout=2;say('绝境 · 保命已触发',2)}
 if(health>0&&save.talents[7]){focus=3;radialHit(px,pz,3.4,38);combo('复仇 · 增伤 40%');backlash()}
 hurt=.42;shake=.047;dash=Math.atan2(x-px,pz-z)+yaw;
 tone(104,30,.32,.52,'sawtooth');tone(580,60,.23,.52,'noise')
}
function playerSlide(feet=level<HUB?altitude(px,pz)+jumpY:-Infinity){const a={x:px,z:pz};slide(a,.44,feet);px=a.x;pz=a.z}
function animateEnemies(dt){
 flood();const py=altitude(px,pz)+jumpY;
 mobs=mobs.filter(e=>!e.dead);
 for(let i=0;i<mobs.length;i++){
  const e=mobs[i],dx=px-e.x,dz=pz-e.z,d=hypot(dx,dz)||.01;
  e.angle=Math.atan2(dx,dz);e.cd-=dt;e.hit=max(0,e.hit-dt);e.swing=max(0,e.swing-dt*3);
  const sees=d<25&&barrier(e.x,e.ground+1.38,e.z,dx,py-e.ground,dz,1)>=1;
  if(e.dead)continue;
  if(e.rise>0){e.rise=max(0,e.rise-dt/(e.type===4?1.6:.94));continue}
  if(e.type===4){bossStep(e,dt,d,dx,dz);continue}
  if(specialMove(e,d,dx,dz,sees,dt))continue;
  const reach=.7+e.s*.53;
  if(d>reach*.82&&!(e.type===3&&sees&&d<9)&&e.wind<=0){
   let v=dt*e.speed*(e.slow>0?.65:1)*(e.hit>0?.48:1);
   follow(e,dx,dz,d,v);e.t+=v*5.3
  }else e.t+=dt*1.65;
  if(e.wind>0){
   e.wind-=dt;if(e.wind<=0){
    incoming.push({x:e.x,y:e.ground+1.48,vy:(py-e.ground)*7/d,z:e.z,vx:dx/d*7,vz:dz/d*7,t:d/7})
    e.swing=1
   }
  }else if(e.cd<=0){
   if(e.type===3&&sees&&d<(16+1.5*difficulty())){e.cd=3.55-.235*difficulty();e.wind=.51;tone(390,134,.35,.15,'square')}
   else if(jumpY<1.24&&sees&&d<reach){if(lockout<=0)vocal(e,true);wound([9,6,17,7,20][e.type],e.x,e.z);e.swing=1;e.cd=1.21}
  }
  for(let j=0;j<i;j++){
   let b=mobs[j],a=e.x-b.x,c=e.z-b.z,k=.335*(e.s+b.s),r=a*a+c*c;
   if(r>=k*k||r<.00001)continue;let f=(k/Math.sqrt(r)-1)*.44;
   e.x+=a*f;e.z+=c*f;if(b.type!==4&&!b.rise){b.x-=a*f;b.z-=c*f}
  }

  if(!jumpY&&d<.48*e.s){px+=dx/d*dt*2.3;pz+=dz/d*dt*2.3}
 }
 for(let e of mobs){slide(e,.31*e.s);e.ground=altitude(e.x,e.z)}
 updateZones(dt);
 for(const a of incoming){
  if(shotDistance(a.x,a.y,a.z,a.vx,a.vy,a.vz,dt)<dt){a.t=0;continue}
  a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.t-=dt;
  if(abs(a.y-py-1)<1&&hypot(a.x-px,a.z-pz)<.53){wound(12,a.x,a.z);a.t=0}
 }
 for(const a of incoming)if(!a.hot&&a.t<=0)gas.push({x:a.x,z:a.z,y:groundAt(a.x,a.z,a.y),t:3.5});
 incoming=incoming.filter(a=>a.t>0)
}

function update(dt){
 clock+=dt;music();
 if(floor(clock)!==floor(clock-dt)&&floor(clock)%5===0)persist();
 hurt-=dt;mark-=dt;commTime-=dt;boost-=dt;lockout-=dt;cd=max(-.05,cd-dt);kick*=Math.exp(-16*dt);burst-=dt;shake*=Math.exp(-22*dt);
 if(loading>0){loading=max(0,loading-dt);if(!loading){if(run.cards.reloadJet)timers[0]=0;ammo[wep]=stats(wep).mag;tone(1280,360,.118,.22,'square')}}
 if(firing&&fireStick.id!==null){
  yaw-=fireStick.x*3.25*dt;
  pitch=clamp(pitch-fireStick.y*1.88*dt,-1.19,1.05)
 }
 yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2.25;
 pitch=clamp(pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.42,-1.19,1.05);
 const {x,z,v}=moveInput();moveFeedback(dt);
 if(level<HUB)moveField(dt,x,z,v);
 else{
  running=keys.ShiftLeft||keys.ShiftRight||touch;
  const speed=(aim?3.65:running?7.9:5.65)*dt/max(1,v);
  runCycle+=min(v,1)*speed*2.12;
  if(dodgeTime>0)dodgeStep(dt,-Infinity);
  else {px+=(cos(yaw)*x+sin(yaw)*z)*speed;pz+=(cos(yaw)*z-sin(yaw)*x)*speed}
  if(!grounded){jumpY=max(0,jumpY+lift*dt-10.5*dt*dt);lift-=21*dt;if(!jumpY){grounded=true;lift=0}}
 }
 foley(dt,v);undeadSound(dt);hazards(dt);
 if(level===HUB){baseUpdate(dt,v);return}
 runTick(dt);playerSlide();animateEnemies(dt);if(health<=0){end(false);return}playerSlide();if(sortieTick(dt))return
 waveProgress(dt);if(mode!=='playing')return;
 if(clock>=run.next&&remaining>8&&!boarding){openDraft();return}
 cam.position.set(px,(altitude(px,pz)+jumpY+1.54)-.15*leanStep()+sin(runCycle*2)*min(1,v)*.031,pz);
 cam.rotation.set(pitch+kick*.009,yaw,bankAngle*leanStep()+shake*range(-.3,.3),'YXZ');cam.updateMatrixWorld();
 cam.fov+=( (aim?49:71)-cam.fov)*min(1,dt*14);cam.updateProjectionMatrix();skybox.position.copy(cam.position);
 stepFlight(dt);
 if(firing)shoot();
 drawFlight();
 if(!overdrive&&ammo[wep]===0&&cd<=0)reload();
 const down=loading?sin(PI*loading/reloadDelay()):0;
 gun.position.set((aim?.018:.277)+sin(runCycle)*.012,-(aim?.237:.275)+.008*sin(clock*2)+kick*.016-down*.07+cos(runCycle*2)*.008, (aim?-.15:-.146)+kick*.097);
 gun.rotation.set(-.021+kick*.048-down*.085,aim?.018:.155,-.048+down*-.58+shake);
 for(let j=0;j<guns.length;j++){guns[j].visible=j===wep;flares[j].visible=burst>0}
 flares[wep].rotation.z=rnd()*TAU;muzzle.intensity=burst>0?.72:0;
 for(const a of lamps)a.material.opacity=.63+sin(clock*25)*.14;
 effects(dt);bodies()
}


function effects(dt){
 cubes.count=bolts.count=blood.count=0;
 const part=(m,x,y,z,w,h,d,c,ry=0,rz=0)=>{
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz);obj.updateMatrix();put(m,obj.matrix,c)
 };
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
 bossVfx(part);
 for(const a of incoming)part(cubes,a.x,a.y,a.z,.24,.24,.24,color(a.hot?'#ff5810':'#bcff00'),clock*8,clock*5);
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
// Use native rotation when available, otherwise turn the entire UI and invert touch coordinates.
let orientationActive=false,quarter=0;
const wantsWide=()=>save.orientation!=='portrait';
async function orientGame(){
 if(!touch)return;
 orientationActive=true;resize();
 try{
  if(!document.fullscreenElement)await document.documentElement.requestFullscreen?.({navigationUI:'hide'});
  await screen.orientation?.lock?.(wantsWide()?'landscape':'portrait')
 }catch{/* Safari and windowed browsers can still rotate the stage. */}
 resize()
}
$('rotate').onclick=()=>{
 save.orientation=wantsWide()?'portrait':'landscape';persist();orientGame()
};
function gamePoint(e){
 if(quarter===1)return {x:e.clientY,y:innerWidth-e.clientX};
 if(quarter===-1)return {x:innerHeight-e.clientY,y:e.clientX};
 return {x:e.clientX,y:e.clientY}
}
function resize(){
 const prior=quarter,portrait=innerHeight>innerWidth;
 quarter=touch&&orientationActive&&portrait===wantsWide()?(portrait?1:-1):0;
 width=quarter?innerHeight:innerWidth;height=quarter?innerWidth:innerHeight;
 const stage=$('stage');
 stage.style.width=width+'px';stage.style.height=height+'px';
 stage.style.transform=quarter===1?'translateX('+innerWidth+'px) rotate(90deg)':quarter===-1?'translateY('+innerHeight+'px) rotate(-90deg)':'none';
 $('rotate').hidden=!touch;
 if(touch){
  const label=orientationActive?(wantsWide()?'切竖屏':'切横屏'):(wantsWide()?'默认横屏':'默认竖屏');
  $('rotate').innerHTML=svg('M3 11a9 9 0 0 1 15-6l3 3m0-5v5h-5M21 13a9 9 0 0 1-15 6l-3-3m0 5v-5h5')+label;
  $('rotate').title=wantsWide()?'切换到竖屏':'切换到横屏'
 }
 if(prior!==quarter||fingers.size){
  resetControls();$('pad').style.left=$('pad').style.top=''
 }
 fx.width=width;fx.height=height;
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
 txt(level===HUB?'七号幸存者基地':stageNames[level]+'   '+timeLabel(),32*u,41*u,17);
 txt(level===HUB?'物资 '+save.stock+'   清剿 '+save.total:'携带物资 '+haul+'   追兵 '+mobs.length+(alarmed?' ↑':''),32*u,63*u,14,orange);
  txt(level===HUB?'⬡  '+save.cash:'⬡ '+(earned+exitBonus())+'/'+caps[level],w-79*u,42*u,18,orange,'right');
 if(!port)txt(level===HUB?'幸存者  7':'击杀  '+kills,w-79*u,65*u,14,cream,'right');

 if(commTime>0)txt(comm,cx,port||w<900*u?100*u:44*u,port?13:15,cream,'center');
 if(level===HUB){
  for(const [i,[x,z,name]] of depots.entries()){
   const a=V(x,2.45,z).project(cam);
   if(a.z<0||a.z>=1||abs(a.x)>.96||i>2&&i!==6&&closest!==i&&hypot(x-px,z-pz)>6.5)continue;
   const tx=clamp((1+a.x)*cx,76*u,w-76*u),ty=clamp((1-a.y)*cy+17*u,115*u,h-135*u);
   rect(tx-69*u,ty-24*u,138*u,35*u,panel);txt((!touch&&closest===i?'E  ':'')+name,tx,ty,16,i===1?'#70ffda':orange,'center')
  }
  txt(touch?'左侧移动　右侧转向　点击管理选择设施':'WASD 移动　 空格 跳跃　 C 闪避　 E 互动　 B 管理基地',cx,h-87*u,15,cream,'center');
  rect(cx-2,cy-2,4,4,cream);return
 }
 if(clock<7&&!touch&&level===0&&!kills&&w>=570)txt('Shift  奔跑    左键  射击    右键  瞄准    R  装填    最后 60 秒撤离',cx,h-129*u,14,cream,'center');
 const boss=mobs.find(e=>e.type===4&&!e.dead);
 if(boss)bossHud(boss,txt,rect,cx,cy,u,port||w<900*u);
 {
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
 if(!port&&h>500){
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
 if(loading){
  txt('装填中',cx,cy+58*u,14,orange,'center');rect(cx-39*u,cy+66*u,78*u,4*u,panel);rect(cx-39*u,cy+66*u,78*u*(1-loading/reloadDelay()),4*u,orange)
 }
 const y=h-82*u;
 rect(17*u,y,port?141*u:214*u,63*u,panel);
 rect(29*u,y+18*u,22*u,8*u,'#ff4229');rect(36*u,y+11*u,8*u,22*u,'#ff4229');
 txt(health,60*u,y+34*u,port?23:31,health<31?'#ff4626':cream);
 const ww=port?11:18;
 for(let i=0;i<10;i++)rect((29+i*(ww+1))*u,y+44*u,ww*u,8*u,health>i*maxHP()/10?'#ff4628':'#583439');
 const len=(port?141:214)*u;
 rect(17*u,y-23*u,len,21*u,panel);
 txt(winded?'力竭':'体力',24*u,y-8*u,13,winded?orange:'#73ecde');
 rect(59*u,y-16*u,len-52*u,7*u,'#2b4649');rect(59*u,y-16*u,(len-52*u)*stamina/maxStamina(),7*u,winded?orange:'#69e6ca');
 if(!touch&&!port){
  const readyJump=grounded&&stamina>=12,readyDodge=grounded&&stamina>=20&&!dodgeCD;
  txt('空格 跳跃',24*u,y-32*u,13,readyJump?cream:'#a2aab1');
  txt('C '+(dodgeCD?dodgeCD.toFixed(1)+'s':'闪避'),126*u,y-32*u,13,readyDodge?'#73ecde':'#a2aab1')
 }
 if(run.barrier)txt('盾 '+run.barrier,(port?151:216)*u,y+32*u,port?11:14,'#73ecde','right');
 if(!port&&w>=850*u)txt('强化 '+run.picked.length+'/7'+(run.next<Infinity?'　'+max(0,Math.ceil(run.next-clock))+' 秒':''),32*u,92*u,13,'#73ecde');
 if(boost>0)txt(run.cards.boost?'狂热 +54% 射速':'狂热  +32% 射速',24*u,y-52*u,15,orange);
 if(comboTime>0)txt(comboText,w-25*u,y-9*u,14,'#75ebf6','right');
 if(warningTime>0&&!(boss?.cast>0))txt(warning,cx,cy-62*u,16,'#ffcc64','center');
 const start=w-(port?162:215)*u;rect(start,y,w-start-17*u,63*u,panel);
 txt(stats(wep).name,start+13*u,y+22*u,14,orange);
 txt(overdrive?'∞  '+overdrive.toFixed(1)+'s':ammo[wep]+' / '+stats(wep).mag,start+12*u,y+53*u,27,ammo[wep]<4?'#ff7944':cream);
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
const fireStick={id:null,x:0,y:0};
function steerFire(dx,dy){
 const d=hypot(dx,dy),radius=44,dead=5;
 const force=clamp((d-dead)/(radius-dead),0,1)**1.48;
 const ux=dx/max(d,1),uy=dy/max(d,1);
 fireStick.x=ux*force;fireStick.y=uy*force;
 const knob=min(radius,d)*.65;
 $('fire').style.setProperty('--sx',(ux*knob)+'px');
 $('fire').style.setProperty('--sy',(uy*knob)+'px')
}
function stopFire(){
 firing=false;fireStick.id=null;fireStick.x=fireStick.y=0;
 $('fire').classList.remove('held')
}
function resetControls(){
 stopFire();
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
document.addEventListener('fullscreenchange',resize);
window.addEventListener('blur',()=>{resetControls();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(mode==='draft'){e.preventDefault();if(!e.repeat&&/^Digit[123]$/.test(e.code))pickDraft(+e.code.at(-1)-1);return}
 if(e.code==='Escape'){
  if(mode==='playing')pause();else if(mode==='draft'||mode==='paused')return;else if(['shop','command','sortie','intel','works','academy'].includes(mode))resume();else if(mode!=='home')home();return
 }
 if(mode!=='playing')return;
 e.preventDefault();keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyB'&&level===HUB)campMenu();if(e.code==='KeyE'){if(level===HUB)interact();else extract()}if(e.code==='KeyR')reload();if(e.code==='KeyG')alarm();
 if(e.code==='KeyQ')activate(0);if(e.code==='KeyX')activate(1);if(e.code==='KeyF')activate(2);
 if(e.code==='Space')basicMove(false);
 if(e.code==='KeyC'||e.code==='ControlLeft')basicMove(true);
 if(e.code==='Tab')pause()
});
window.addEventListener('keyup',e=>keys[e.code]=false);
window.addEventListener('pointerdown',e=>{
 if(mode!=='playing'||e.target.closest('button')&&e.target.id!=='fire')return;
 if(e.pointerType==='mouse'){
  if(e.button===0){drag=firing=true;if(!touch)capture()}if(e.button===2)aim=true;return
 }
 if(!touch){touch=true;orientGame()}$('touch').hidden=false;
 const pos=gamePoint(e);
 const role=e.target.id==='fire'?'fire':pos.x<width*.43?'move':'look';
 if(role==='fire'){
  if(fireStick.id!==null)return;
  if(e.cancelable)e.preventDefault();
  firing=true;fireStick.id=e.pointerId;
  $('fire').classList.add('held');steerFire(0,0);
  if(e.target.hasPointerCapture?.(e.pointerId)===false&&e.isTrusted)e.target.setPointerCapture(e.pointerId)
 }
 fingers.set(e.pointerId,{role,x:pos.x,y:pos.y});
 if(role==='move'){$('pad').style.left=pos.x-46+'px';$('pad').style.top=pos.y-46+'px'}
});
window.addEventListener('pointermove',e=>{
 if(mode!=='playing')return;
 if(e.pointerType==='mouse'){if(drag||document.pointerLockElement)look(e.movementX,e.movementY);return}
 const f=fingers.get(e.pointerId);if(!f)return;
 const pos=gamePoint(e),dx=pos.x-f.x,dy=pos.y-f.y;
 if(f.role==='fire'){steerFire(dx,dy);return}
 if(f.role==='move'){
  let d=max(42,hypot(dx,dy));joy.x=dx/d;joy.z=dy/d;$('pad').firstChild.style.transform='translate('+joy.x*40+'px,'+joy.z*40+'px)'
 }else{look(dx*2,dy*2);f.x=pos.x;f.y=pos.y}
});
function release(e){
 if(e.pointerType==='mouse'){if(e.button===2)aim=false;else drag=firing=false;return}
 const f=fingers.get(e.pointerId);if(!f)return;
 if(f.role==='move'){joy.x=joy.z=0;$('pad').firstChild.style.transform=''}
 if(f.role==='fire')stopFire();fingers.delete(e.pointerId)
}
$('fire').addEventListener('lostpointercapture',e=>{if(e.pointerId===fireStick.id)release(e)});
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
$('hop').onpointerdown=()=>basicMove(false);$('evade').onpointerdown=()=>basicMove(true);
$('return').onclick=back;$('pause').onclick=pause;$('alarm').onclick=alarm;$('reload').onclick=reload;
content.addEventListener('click',e=>{if(e.target.closest('button'))click()},true);
resize();soundIcon();home();requestAnimationFrame(frame);
for(let i=0;i<3;i++)$('device'+i).onclick=()=>activate(i)
