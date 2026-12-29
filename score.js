'use strict';
// Each location has its own drum grid, bass pattern, harmonic rhythm and lead.
const score=[
 {title:'逆行车道',bpm:158,root:40,bass:[0,-12,0,7,0,0,10,7],chords:[0,0,3,-2,0,5,3,7],
 lead:[12,0,12,15,19,0,17,15,12,0,10,12,15,0,7,10,12,12,19,0,22,19,17,15,14,0,10,14,7,0,10,0],
 kick:'1001001010100010',snare:'0000100000001000',hat:'1010101110101011',wave:'square'},
 {title:'炽铁脉冲',bpm:172,root:36,bass:[0,0,1,0,6,1,0,7],chords:[0,0,0,1,-2,-2,1,3],
 lead:[7,7,0,13,0,12,7,0,6,0,7,12,13,12,6,0,7,7,0,13,0,12,19,0,18,13,12,0,7,6,1,0],
 kick:'1100101011010010',snare:'0000100000101001',hat:'1001101010011010',wave:'sawtooth'},
 {title:'高压回声',bpm:184,root:42,bass:[0,7,12,7,0,10,12,15],chords:[0,5,3,-2,0,8,5,7],
 lead:[12,15,19,24,0,19,15,19,22,0,19,17,15,14,12,0,7,12,15,19,24,0,22,19,17,15,14,12,10,0,14,0],
 kick:'1000100010001010',snare:'0000100000001100',hat:'1110111011101111',wave:'square'},
 {title:'逆流信标',bpm:164,root:38,bass:[0,12,0,5,7,12,10,7],chords:[0,3,0,5,7,10,5,3],
 lead:[12,0,19,15,0,12,0,24,22,0,19,15,0,17,19,0,12,0,19,15,0,12,0,7,10,12,0,17,15,14,0,10],
 kick:'1001001000101000',snare:'0000100100001000',hat:'1010111010111011',wave:'triangle'},
 {title:'心电急救',bpm:179,root:35,bass:[0,1,0,12,0,7,0,10],chords:[0,0,1,1,3,1,0,-2],
 lead:[24,24,0,0,12,0,13,0,19,19,0,0,15,0,12,0,24,24,0,0,12,0,13,0,19,0,18,0,15,13,12,0],
 kick:'1100001011000010',snare:'0000100000001010',hat:'1110101011101010',wave:'square'},
 {title:'灯火未灭',bpm:94,root:40,bass:[0,7,12,7,3,7,10,7],chords:[0,3,5,0,0,3,-2,0],
 lead:[12,0,0,0,7,0,0,0,15,0,0,0,14,0,0,0,12,0,0,0,19,0,0,0,17,0,15,0,7,0,0,0],
 kick:'1000000000000000',snare:'0000000010000000',hat:'0000100000001000',wave:'triangle'}
];
let nextNote=0,step=0,nextCry=0;
const hz=n=>440*2**((n-69)/12);
function resetMusic(){nextNote=step=0;nextCry=2}
function music(){
 if(!ac||save.mute)return;
 const now=ac.currentTime,p=score[level],tick=15/p.bpm;
 if(nextNote<now-.08)nextNote=now;
 while(nextNote<now+.104){
  const n=step%16,bar=floor(step/16)%32,at=max(0,nextNote-now),tonic=p.root+p.chords[bar%8],base=level===HUB;
  const fill=bar%8===7&&n>=12;
  if(p.kick[n]==='1'||fill)tone(164,32,.19,base?.09:.38,'triangle',at);
  if(p.snare[n]==='1'||fill){tone(5800,270,.136,base?.035:.146,'noise',at);tone(191,85,.08,.085,'triangle',at)}
  if(p.hat[n]==='1')tone(10500,3200,tick*.55,n%4===2?.051:.027,'noise',at);
  if(n%(base?4:2)===0){
   const f=hz(tonic+p.bass[n>>1]);
   tone(f,f,tick*(base?5:2.2),base?.1:.165,'triangle',at);
   if(!base)tone(f/2,f/2,tick*1.62,.044,'square',at)
  }
  const nn=p.lead[step%32],up=bar>=16&&bar<24?12:0;
  if(nn&&(bar%8!==6||n%2===0)){
   const f=hz(tonic+nn+12+up);
   tone(f,f,tick*(base?5.6:1.88),p.wave==='triangle'?.075:.042,p.wave,at);
   if(n%2===0)tone(f,f,tick*2.3,.016,'square',at+tick*3);
   if(bar>=8&&!base&&n%4===0)tone(f*1.5,f*1.5,tick*3,.052,'triangle',at)
  }
  step++;nextNote+=tick
 }
}

// Short transients and pitch sweeps are scheduled against the audio clock.
let breath=0,roar=0,crunch=0,sideFoot=1,stepDelay=0;
function resetFoley(){breath=.36;roar=1.2;crunch=stepDelay=0;sideFoot=1}
function gunshot(k){
 const t=tone;
 t(1280,180,k===1?.77:.37,k===1?.31:.23,'noise',.058,-.32);t(650,80,.25,.168,'noise',.113,.33);
 switch(k){
 case 4:t(183,31,.29,.91,'sine');t(8600,306,.38,.98,'noise');t(1180,170,.08,.26,'square',.27);break;
 case 5:t(890,128,.24,.53,'noise');t(89,56,.15,.25,'triangle');break;
 case 6:t(2450,970,.19,.16,'square');t(185,1190,.16,.26,'triangle');break;
 case 7:t(188,44,.29,.97,'sine');t(600,87,.23,.89,'noise');break;
 case 8:t(1260,125,.054,.26,'square');t(4350,190,.062,.56,'noise');break;
 case 9:t(97,670,.23,.28,'sawtooth');t(6600,1210,.32,.52,'noise');break;
 case 0: // short, dry crack, the bolt cycles after the report
  t(9500,730,.092,.87,'noise');t(167,41,.149,.83,'triangle');t(690,117,.042,.18,'square');
  t(2650,970,.048,.2,'noise',.061,.22);t(960,862,.057,.06,'square',.075,.32);break;
 case 1: // long bass tail, buckshot scatter and a two-part pump
  t(112,24,.53,1.32,'sine');t(6100,128,.52,1.06,'noise');
  t(1750,112,.32,.58,'noise',.033,-.29);t(2400,198,.28,.55,'noise',.051,.28);
  t(740,1940,.16,.26,'noise',.26);t(310,101,.088,.26,'square',.34);
  t(2800,688,.16,.47,'noise',.386);t(194,68,.09,.29,'triangle',.421);break;
 case 2: // capacitor and short arcs
  t(138,36,.199,.68,'triangle');t(1620,131,.148,.244,'sawtooth');t(980,2670,.066,.128,'square');
  t(6700,920,.136,.53,'noise');t(2400,405,.09,.14,'triangle',.072,-.28);t(1810,280,.12,.12,'triangle',.095,.31);break;
 case 3: // alternating belt clacks
  t(115,28,.185,.95,'triangle');t(4100,208,.169,.78,'noise');t(302,71,.066,.18,'sawtooth');
  t(2200,560,.049,.23,'noise',.037,.39);t(516,250,.038,.103,'square',.041,-.15);break
 }
}
function reloadSound(k){
 tone(690,107,.11,.3,'triangle');tone(3400,510,.14,.3,'noise',.085,.17);
 if(k===1)for(let i=0;i<4;i++)tone(1260,380,.114,.27,'noise',.27+i*.265,-.2);
 if(k===2)tone(149,925,.87,.156,'sawtooth',.18);
 if(!k){tone(350,80,.18,.31,'square',.37);tone(1170,461,.14,.38,'noise',.93)}
}
function foley(dt,v){
 stepDelay-=dt;
 if(v>.08&&stepDelay<=0){
  sideFoot=-sideFoot;
  const pan=sideFoot*.18,f=sideFoot*.045+1;
  stepDelay=(aim?.425:running?.25:.348)/min(1,v);
  tone(126*f,41,.173,.37,'triangle',0,pan);
  if(level===1){
   tone(4600,380,.21,.28,'noise',0,pan);tone(753*f,638,.198,.093,'sine',.011,pan);tone(494*f,380,.158,.085,'square',.03,pan)
  }else if(level===2){
   for(let j=0;j<4;j++)tone(4100*f,600,.116,.139,'noise',j*.031,pan);
   tone(690,220,.26,.16,'noise',.04,pan)
  }else{
   tone(level===HUB?1200:1860,214,.177,.35,'noise',0,pan);tone(2270,261,.098,.16,'noise',.082,pan)
  }
 }else if(v<=.08)stepDelay=min(.05,stepDelay);
 if(clock<nextCry)return;
 nextCry=clock+range(3.5,6.8);
 if(level===HUB){tone(310,277,.65,.032,'sine');tone(900,285,.56,.059,'noise');return}
 if(level===1)tone(2300,252,.83,.09,'noise');
 if(level===2)tone(720,701,.39,.057,'triangle');

}

// Pre-render irregular glottal pulses, turbulent breath and moving vocal resonances.
// Cached buffers keep a large pack from creating hundreds of Web Audio nodes.
const samples=new Map();
function growlBuffer(kind,rush){
 const id=kind+':'+rush;
 if(samples.has(id))return samples.get(id);
 const sr=ac.sampleRate,duration=rush?.43:kind===4?1.87:1.19;
 const buf=ac.createBuffer(1,Math.ceil(sr*duration),sr),data=buf.getChannelData(0);
 const f0=[65,107,49,91,39][kind],base=[465,728,368,612,287][kind];
 let phase=0,larynx=0,wobble=0,throat=0,peak=0;
 const bands=[[base,120,1],[base*1.94,180,.72],[1880,290,.41],[3020,460,.23]].map(([freq,bw,amp])=>({freq,amp,r:Math.exp(-PI*bw/sr),x:0,y:0,b:0}));
 for(let i=0;i<data.length;i++){
  const t=i/sr,u=t/duration,hiss=rnd()*2-1;
  wobble=.995*wobble+.005*hiss;
  const mouth=.53+.3*sin(u*PI)+.15*sin(7*t)+.05*cos(20*t);
  if(!(i%32))for(let b of bands)b.b=2*b.r*cos(TAU*b.freq*(.47+.71*mouth)/sr);
  phase+=f0*(.82+.26*sin(PI*u)+.083*sin(t*39)+wobble*.89+(rush?.52:0))/sr;
  if(phase>=1){phase--;larynx=range(.23,1)}
  const pulse=larynx*Math.exp(-phase*11)*(1+.24*sin(t*172));
  const raw=pulse+hiss*(.128+.08*sin(25*t))+(rnd()-.5)*.21;
  let signal=0;
  for(let b of bands){
   const v=raw+b.b*b.x-b.r*b.r*b.y;b.y=b.x;b.x=v;
   signal+=v*(1-b.r)*b.amp
  }
  throat+=.39*(signal-throat);
  const envelope=min(1,t/(rush?.017:.125))*min(1,(1-u)*2.8)*(.76+.19*sin(t*32)+.06*sin(125*t));
  data[i]=envelope*Math.tanh(throat*.78);peak=max(peak,abs(data[i]))
 }
 for(let i=0;i<data.length;i++)data[i]/=max(.01,peak);
 samples.set(id,buf);return buf
}
function vocal(e,attack=false){
 if(!ac||save.mute)return;
 const dx=e.x-px,dz=e.z-pz,d=hypot(dx,dz);
 const pan=.93*clamp((cos(yaw)*dx-sin(yaw)*dz)/max(.1,d),-1,1);
 const src=ac.createBufferSource(),gain=ac.createGain(),p=ac.createStereoPanner();
 src.buffer=growlBuffer(e.type,attack);src.playbackRate.value=range(.85,1.11);
 p.pan.value=pan;gain.gain.value=(attack?.91:.69)*clamp(1.21-d/24,.18,1);
 src.connect(gain);gain.connect(p);p.connect(mix);src.start();
 if(attack)tone(560,65,.22,.32,'noise',.134,pan)
}
function undeadSound(dt){
 breath-=dt;roar-=dt;crunch-=dt;
 if(!mobs.length||breath>0)return;
 let closest,dist=25;
 for(let e of mobs){
  const d=hypot(e.x-px,e.z-pz);
  if(d<dist){dist=d;closest=e}
 }
 if(closest)vocal(closest);
 breath=dist<5?.57:1.09;
 if(roar<=0&&mobs.length>38){
  roar=range(3.5,6);
  for(let j=-1;j<=1;j++)vocal({type:j+1,x:px+10*j,z:pz-15})
 }
}
function splat(){
 if(crunch>0)return;
 crunch=.092;
 tone(855,64,.206,.45,'noise');tone(121,27,.179,.28,'triangle');
 for(let j=1;j<=3;j++)tone(range(260,680),94,.067,.11,'sine',.035*j)
}
