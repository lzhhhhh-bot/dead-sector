'use strict';
const bossNames=['撞门尸','焦肺屠夫','合声者','溺胀水手','白衣病母'];
const bossTips=[
 '两条骨臂护住胸口。侧移让开黄线，等它撞停后打胸骨裂口。半血后，冲锋结束还会震地。',
 '先吐出一滩滩灼液，再向前喷射。绕开红圈，喷射前射击肺囊能打断。半血后追加震波。',
 '尖啸会预判跑位，突变方向躲开紫圈。沿紫线喷射骨刺前，瞄准喉囊打断。半血后，三道骨刺变五道，紫圈还会扩散出能跳过的回声。',
 '污水会沿青圈逐段涌来，向侧面跑。腹囊鼓起时射击可打断震波。半血后有两道波，注意间隔。',
 '血池会困住退路。它从绿圈内的感染体吸血时，射击心脏打断，或先清除圈里的感染体。半血后吸血范围扩大，无供体时改为震波。'
];
const bossHues=['#ffcb31','#ff6828','#e780ff','#57fff1','#c9ff63'];
let bossArrived=false,entries=[],charged=[],bossMeshes=[];
function initIngress(){
 entries=[];charged=[];
 // Fixed road mouths and emergence points. Occupied entrances temporarily close.
 for(let z=-131;z<20;z+=7)for(let x=-50;x<54;x+=7){
  if(!freeSpot(x,z,1.5))continue;
  entries.push({x,z,next:0})
 }
}
function ingress(boss){
 const sx=-sin(yaw),sz=-cos(yaw),start=floor(rnd()*entries.length);
 let node,best=Infinity;
 for(let i=0;i<entries.length;i++){
  const n=entries[(start+i)%entries.length],x=n.x-px,z=n.z-pz,r=hypot(x,z);
  if(n.next>clock||r<(boss?14:18)||r>54||sx*x+sz*z<1)continue;
  const cost=r+rnd()*12+(boss&&barrier(px,cam.position.y,pz,x,altitude(n.x,n.z)+3-cam.position.y,z,1)<1?38:0);
  if(cost<best&&!mobs.some(m=>(m.x-n.x)**2+(m.z-n.z)**2<(boss?5:1.5))){best=cost;node=n}
 }
 if(node)node.next=clock+(boss?3:1.6);
 return node
}
function bossStats(e){
 // Base scaling on the equipped weapon. Stashed guns do not make the encounter harder.
 const tier=difficulty(),w=stats(run.primary);
 const sustained=w.damage*(run.primary===1?w.pellets*.55:1)/(w.period+w.load/w.mag);
 const baseline=[1480,2350,2800,3550,4400][tier];
 const hp=Math.round((baseline+min(2450,sustained)*[7,9.85,10.5,11.75,13.5][tier]*clamp(.82+sustained/1700,1,1.48))*(1+.05*min(cyclePower,5)));
 Object.assign(e,{hp,max:hp,lifesteal:Math.ceil(hp*.12),s:[2.42,2.55,2.75,2.37,2.52][level],cd:1.45,move:0,phase2:false,open:0,cast:0,rush:0,blink:0,rate:0});
 bossArrived=true;bossPending=false;
 say(bossNames[level]+' · 首领出现',2.5);
 for(let i=0;i<3;i++)tone(190-i*30,46,.56,.39,'sawtooth',i*.21)
}
function groundAt(x,z,ceiling){
 let h=altitude(x,z);
 for(const b of solids)if(abs(b.x-x)<=b.w&&abs(b.z-z)<=b.d&&b.h<=ceiling+.1)h=max(h,b.h);
 return h
}
function bossCast(e,d,dx,dz){
 const k=e.variant,stage=e.phase2;
 e.kind=e.move++%2;e.breakMeter=0;
 if(k===4&&e.kind)e.drain=e.lifesteal>0&&donors(e).length>0;
 e.cast=e.kind?1.38:1.14;
 e.ax=dx/d;e.az=dz/d;e.reach=min(27,d+4);
 const y=altitude(px,pz)+jumpY;
 if(k===2&&stage&&e.kind)e.echo={x:px,z:pz};
 if(k===4&&!e.kind){
  for(let j=-2;j<=2;j++){
   const x=px+cos(e.angle)*j*3.3,z=pz-sin(e.angle)*j*3.3;
   danger.push({owner:e,x,z,y:groundAt(x,z,y),r:1.84,t:e.cast+.16*abs(j),linger:stage?3:1.9})
  }
 }else if(k===3&&!e.kind){
  for(let j=-2;j<=(stage?3:1);j++){
   const x=px+e.ax*j*2.9,z=pz+e.az*j*2.9;
   danger.push({owner:e,x,z,y:groundAt(x,z,y),r:2.18,t:e.cast+(j+2)*.26,linger:.82})
  }
 }else if((k===1||k===2)&&!e.kind){
  for(let j=0;j<(stage?5:3);j++){
   const a=TAU*j/(stage?4:2)+e.angle,r=j?4.1:0;
   const x=px+sin(a)*r,z=pz+cos(a)*r;
   danger.push({owner:e,x,z,y:groundAt(x,z,y),r:k===1?2.65:2.3,t:e.cast+j*.17,linger:k===1?3.5:.4})
  }
  if(k===2){
   // Predict a committed strafe once. The marked location never follows
   // the player, leaving a full second to reverse or dodge at an angle.
   for(let i=0;i<(stage?2:1);i++){
    const speed=hypot(e.vx||0,e.vz||0),lead=min(1.08+i*.59,10/max(1,speed));
    const x=px+(e.vx||0)*lead,z=pz+(e.vz||0)*lead;
    danger.push({owner:e,x,z,y:groundAt(x,z,y),r:2.68,t:e.cast+i*.66,linger:.48})
   }
  }
 }
 tone(110,520,e.cast,.18,'square')
}
function angles(e){
 return e.variant===2?(e.phase2?[-.48,-.24,0,.24,.48]:[-.32,0,.32]):[0]
}
function donors(e){
 const r=e.phase2?11:8;
 return mobs.filter(m=>m!==e&&!m.dead&&!m.rise&&hypot(e.x-m.x,e.z-m.z)<r&&barrier(e.x,e.ground+2,e.z,m.x-e.x,m.ground-e.ground,m.z-e.z,1)>=1).slice(0,e.phase2?6:4)
}
function bossStep(e,dt,d,dx,dz){
 const k=e.variant,y=altitude(px,pz)+jumpY,seen=barrier(e.x,e.ground+3,e.z,dx,y-e.ground-1.75,dz,1)>=1;
 e.blink=max(0,e.blink-dt);e.t+=dt*5;
 if(k===2&&dt>0){
  const blend=1-Math.exp(-dt*8);
  e.vx=(e.vx||0)*(1-blend)+(px-(e.priorX??px))*blend/dt;
  e.vz=(e.vz||0)*(1-blend)+(pz-(e.priorZ??pz))*blend/dt;
  e.priorX=px;e.priorZ=pz
 }
 if(!e.phase2&&e.hp<=e.max*.5){
  e.phase2=true;e.cd=0;e.open=0;
  if(!k)charged.push({owner:e,x:e.x,z:e.z,r:0});
  else if(!e.cast)e.move=1
  shock.push({x:e.x,z:e.z,radius:6,t:.36,blue:k===2});
  tone(322,48,.68,.51,'sawtooth');say(bossNames[k]+' · 狂暴',1.6)
 }
 if(e.rush>0){
  e.angle=Math.atan2(e.ax,e.az);
  const v=min(e.rush,dt*19);
  e.x+=e.ax*v;e.z+=e.az*v;e.rush-=v;slide(e,.82);
  if(hypot(e.x-px,e.z-pz)<1.84&&y-e.ground<2.5)wound(27,e.x,e.z);
  if(e.rush<=0||abs(e.x-e.ox)+abs(e.z-e.oz)<v*.25){
   e.rush=0;e.open=2.4;e.cd=e.open+.4;
   if(e.phase2)charged.push({owner:e,x:e.x,z:e.z,r:0})
  }
  e.ox=e.x;e.oz=e.z;return
 }
 if(e.cast>0){
  e.angle=Math.atan2(e.ax,e.az);e.cast-=dt;
  if(e.cast>0)return;
  tone(120,24,.46,.68,'triangle');tone(2400,80,.34,.32,'noise');
  if(!k&&!e.kind){e.rush=e.reach;e.ox=e.x;e.oz=e.z;return}
  if(!k)charged.push({owner:e,x:e.x,z:e.z,r:0});
  if(k===3&&e.kind){
   charged.push({owner:e,x:e.x,z:e.z,r:0});
   if(e.phase2)charged.push({owner:e,x:e.x,z:e.z,r:-7})
  }
  if(k===4&&e.kind){
   const hosts=e.drain?donors(e):[];
   if(!e.drain)charged.push({owner:e,x:e.x,z:e.z,r:0});
   for(const m of hosts){
    m.dead=true;spray(m.x,m.ground+1,m.z,13)
   }
   // A fixed, finite healing budget prevents a soft lock on lower-level guns.
   const heal=min(e.max-e.hp,e.lifesteal,Math.ceil(hosts.length*e.max*.009));
   e.hp+=heal;e.lifesteal-=heal;
   if(heal)combo('病母吸血 +'+heal)
  }
  if(k===1&&e.kind){
   for(let j=-5;j<=5;j++){
    const a=e.angle+j*.165;
    incoming.push({x:e.x,y:e.ground+2.8,z:e.z,vx:sin(a)*11,vz:cos(a)*11,vy:(y-e.ground-1.65)*11/max(1,d),t:3,hot:true});
   }
   if(e.phase2)charged.push({owner:e,x:e.x,z:e.z,r:0})
  }
  if(k===2&&e.kind&&e.echo){
   charged.push({owner:e,...e.echo,r:0,echo:true});e.echo=null
  }
  if(k===2&&e.kind)for(const a of angles(e)){
   const dir=e.angle+a,along=dx*sin(dir)+dz*cos(dir);
   if(seen&&along>0&&along<30&&abs(dx*cos(dir)-dz*sin(dir))<.96)wound(25,e.x,e.z)
  }
  e.blink=.24;e.open=e.kind?2.05:1.25;e.cd=e.open+(e.phase2?.35:1.05);
  return
 }
 if(e.open>0){if(e.blink>0)e.angle=Math.atan2(e.ax,e.az);e.open=max(0,e.open-dt);return}
 if(e.cd<=0&&seen&&d<((k===0&&e.move%2||k===3&&e.move%2)?13:24)){bossCast(e,d,dx,dz);return}
 if(!seen||d>(k&&e.move%2===0?7:2)){
  follow(e,dx,dz,d,dt*(e.phase2?4.5:3.45));
 }else if(d<2&&seen)wound(16,e.x,e.z)
}
function updateZones(dt){
 const y=altitude(px,pz)+jumpY;
 for(const a of danger){
  a.t-=dt;
  if(a.owner.dead||a.t>0)continue;
  if(a.t>-dt)spray(a.x,a.y+.2,a.z,25,true);
  if(abs(y-a.y)<1.7&&hypot(px-a.x,pz-a.z)<a.r)wound(a.t>-.4?19:7,a.x,a.z)
 }
 danger=danger.filter(a=>!a.owner.dead&&a.t> -a.linger);
 for(const a of charged){
  a.r+=dt*7;
  if(a.r>=0&&!a.owner.dead&&abs(hypot(px-a.x,pz-a.z)-a.r)<.48&&jumpY<.68)wound(a.echo?10:16,a.x,a.z)
 }
 charged=charged.filter(a=>!a.owner.dead&&a.r<15)
}
function bossVfx(part){
 const tile=(x,y,z,w,h,d,c,a=0)=>{if(cubes.count<1170)part(cubes,x,y,z,w,h,d,color(c),a)};
 function ring(x,z,r,c,h,y){
  for(let j=0;j<40;j++){
   const a=j*TAU/40,u=x+sin(a)*r,v=z+cos(a)*r;
   tile(u,(y??altitude(u,v))+.12,v,r*.137,h,.16,c,a)
  }
 }
 for(const a of danger){
  ring(a.x,a.z,a.r,a.t>0?(level<2?'#ff3f34':level===4?'#ff4156':bossHues[level]):level===4?'#e6374c':bossHues[level],a.t>0?.16:.5,a.y);
  if(a.t>0)ring(a.x,a.z,a.r*min(1,a.t/1.14),'#ffbf32',.09,a.y)
 }
 for(const a of charged)if(a.r>=0)ring(a.x,a.z,a.r,bossHues[a.owner.variant],.3);
 for(const e of mobs){
  if(e.dead)continue;
  if(e.rise>0){tile(e.x,e.ground+.08,e.z,1.65,.14,1.65,'#a43520');continue}
  if(e.type!==4||!(e.cast>0||e.blink>0))continue;
  if(level===4&&e.kind&&!e.drain)ring(e.x,e.z,1.8,'#ffba32',.28);
  if(level===4&&e.kind&&e.drain){
   ring(e.x,e.z,e.phase2?11:8,'#a6ff46',.22);
   for(const ally of donors(e)){
    for(let i=0;i<12;i++){
     const f=(clock*1.4+i/12)%1;
     tile(ally.x+(e.x-ally.x)*f,ally.ground+1+(e.ground+2-ally.ground)*f,ally.z+(e.z-ally.z)*f,.13,.13,.13,'#c6ff64')
    }
   }
  }
  if(level===3&&e.kind)ring(e.x,e.z,1.8,'#57fff1',.22);
  if(level>2)continue;
  if(level===0&&e.kind){ring(e.x,e.z,2,'#ffb321',.3);continue}
  if(level===1||level===2&&!e.kind)continue;
  if(level===2&&e.echo&&e.cast>0){
   ring(e.echo.x,e.echo.z,2.6,'#f18bff',.14);
   ring(e.echo.x,e.echo.z,2.6*e.cast/1.38,'#ffd47f',.17)
  }
  for(const off of angles(e)){
   const a=Math.atan2(e.ax,e.az)+off;
   for(let r=.5;r<(level?30:e.reach);r+=.65){
    const x=e.x+sin(a)*r,z=e.z+cos(a)*r;
    const y=groundAt(x,z,altitude(px,pz)+jumpY)+.1;
    const half=level?.96:1.8;
    for(const edge of [-half,half])tile(x+cos(a)*edge,y,z-sin(a)*edge,.10,.08,.55,level?'#ed69ff':'#ff9c29',a);
    tile(x,y,z,e.blink>0?.31:.11,e.blink>0?1.2:.07,.39,level?'#ffbaff':'#ffcd47',a)
   }
  }
 }
}

const coreY=e=>[2.9,2.8,3.38,2.25,3.04][e.variant];
// The organ protrudes up to a metre in front of the spine. Aim at the
// rendered weak spot even while the infected turns to hold its attack.
function bossCoreHit(e,dir,radius){
 const front=e.variant===3?1.075:.72;
 const x=e.x+sin(e.angle)*front-cam.position.x;
 const y=e.ground+coreY(e)+.042*sin(e.t*2)-cam.position.y;
 const z=e.z+cos(e.angle)*front-cam.position.z;
 const along=dir.x*x+dir.y*y+dir.z*z;
 return along>0&&x*x+y*y+z*z-along*along<radius*radius
}
function breakable(e){return e.cast>0&&e.variant>0&&e.kind===1}
function bossDamage(e,raw,core){
 let hitPower=core?raw/2.25:raw;
 if(wep===1&&e.open<=0){
  if(e.lastVolley===volley)hitPower*=.45;
  e.lastVolley=volley
 }
 if(breakable(e)&&core){
  e.breakMeter+=hitPower;
  if(e.breakMeter>=e.max*.032){
   e.echo=null;
   e.open=2.21;e.cd=2.65;e.cast=0;combo('攻势打断 · 弱点暴露');tone(950,120,.4,.38,'square')
  }
 }
 const facing=sin(e.angle)*(px-e.x)+cos(e.angle)*(pz-e.z);
 const armor=e.open>0?1:e.variant===0&&facing>0?.18:.44;
 return max(1,Math.round(hitPower*armor*(core?(e.open>0?1.65:1.15):1)))
}
function bossHud(e,txt,rect,cx,cy,u,compact){
 const k=e.variant,hue=bossHues[k];
 const distance=hypot(px-e.x,pz-e.z),offset=clamp((17-distance)/6,0,1);
 const y=u*(compact?131:87),center=cy>210*u&&cx>460*u?cx-min(.33*cx,185*u)*offset:cx;
 const phase=e.phase2?'狂暴':'首领',width=min(cx*.58,260*u);
 const name=phase+' · '+bossNames[k]+'  '+Math.ceil(hypot(px-e.x,pz-e.z))+'m  '+Math.ceil(100*e.hp/e.max)+'%';
 txt(name,center,y,15,hue,'center');
 rect(center-width/2,y+5*u,width,u*8,'#140f1e');
 rect(center-width/2,y+6*u,width*e.hp/e.max,6*u,hue);
 const call=[['冲撞 · 侧移避开黄线','震地 · 跳起或拉开距离'],['灼液 · 离开红圈','喷吐 · 击破肺囊'],['尖啸 · 变向躲紫圈',e.echo?'骨刺＋回声 · 击破喉囊':'骨刺 · 击破喉囊'],['污潮 · 侧移离开青圈','震波 · 击破腹囊'],['血池 · 离开红圈',e.drain?'吸血 · 攻击心脏':'震波 · 跳起或攻击心脏']];
 const hint=e.rise>0?'破土中':e.cast>0?call[k][e.kind]+' '+e.cast.toFixed(1)+'s':e.open>0?(k===2&&charged.some(a=>a.echo)?'跳过回声 · 破绽 ':'破绽 · 攻击弱点 ')+e.open.toFixed(1)+'s':e.rush>0?'冲锋中':k===0?'骨臂挡在身前':'瞄准发光弱点';
 txt(hint,center,y+30*u,14,e.open>0?'#66ffdd':'#ffdeac','center');
 if(breakable(e))rect(center-width/2,y+34*u,width*min(1,e.breakMeter/(e.max*.032)),3*u,'#7efffb');
 const v=V(e.x,e.ground+(k===2?6.36:5.68),e.z).project(cam),a=Math.atan2(e.x-px,pz-e.z)+yaw;
 const visible=v.z<1&&abs(v.x)<.91,dist=Math.ceil(hypot(px-e.x,pz-e.z));
 if(visible&&distance<=11)return;
 const tx=visible?clamp(cx+v.x*cx,32*u,cx*2-32*u):sin(a)>0?cx*2-53*u:53*u;
 const ty=visible?clamp(cy-v.y*cy-10*u,min(cy*.87,y+50*u),cy*1.35):cy*.84;
 if(visible&&abs(tx-center)<128*u&&ty<y+63*u){txt('◆',center-width/2-10*u,y+12*u,13,'#ffdf68','center');return}
 txt((visible?'◆ ':sin(a)>0?'首领 ▶ ':'◀ 首领 ')+dist+'m',tx,ty,14,'#ffdf68','center')
}
// One articulated mesh set per boss. Local coordinates are in metres, facing +Z.
function makeBoss(k){
 const root=group(scene),body=group(root),b=new Sculpt(),l=new Sculpt(),legs=[],arms=[],heads=[];
 const skin=['#8b9e77','#532e2b','#917787','#5c8984','#a9b193'][k],wound='#6c1722',red='#b4362a',bone='#e4c690',dark='#281622',ink='#171621';
 const pants=['#303641','#392624','#3e3040','#233444','#a29482'][k],cloth=['#555837','#943524','#533348','#be6c20','#c3bca9'][k],hue=bossHues[k];
 const shoulder=[1.07,1.05,.88,.92,.81][k],hip=[.64,.62,.56,.76,.5][k],belly=[.52,.58,.39,.97,.43][k],height=[3.91,4.11,4.38,3.74,4.11][k];
 const neck=height-.46;
 function head(x,y,z,size,roll,alt){
  const pivot=group(body,x,y,z),skull=group(pivot),h=new Sculpt(),light=new Sculpt();
  heads.push({pivot,roll});skull.scale.setScalar(size);
  h.form(skin,[[-.16,.29,.36,0,.16],[.03,.46,.46],[.39,.5,.51],[.62,.43,.45],[.8,.25,.27],[.83,.05,.07]],10);
  // Asymmetric jaw, sunken sockets, exposed teeth and broken cartilage.
  h.orb(0,-.09,.51,.33,.31,.22,dark).orb(.05,-.33,.64,.24,.09,.13,wound)
   .path(skin,[[-.39,.14,.32,.09],[-.31,-.32,.44,.105],[-.14,-.5,.57,.12],[.16,-.46,.59,.13],[.36,-.12,.42,.08]],7)
   .box(0,.21,.52,.14,.19,.12,wound,-.25);
  for(const s of [-1,1]){
   h.orb(s*.46,.23,-.07,.094,.146,.077,wound)
    .orb(s*.213,.32,.453,.203,.146,.079,ink,8)
    .box(s*.22,.471,.469,.44,.108,.135,s===1?wound:skin,s*.27)
    .path(s===1?red:bone,[[s*.39,.24,.37,.073],[s*.29,.08,.54,.082],[s*.25,-.1,.57,.031]],5);
   light.box(s*.195,.32,.532,s<0?.133:.092,.067,.051,alt?'#ff7035':hue,s*.15);
  }
  for(let j=-3;j<=3;j++){
   if(j!==-1)h.box(j*.076,.034+.012*abs(j),.699,.065,j%2?.143:.096,.072,bone,j*.1);
   if(j!==2)h.box(j*.075,-.341+.016*j,.723,.063,j%2?.085:.115,.056,bone,-j*.075)
  }
  if(k===0||k===3){
   h.form(k===3?'#cec9a4':'#565a42',[[.53,.544,.565],[.71,.557,.551],[.94,.442,.46],[1.03,.23,.26]],12)
    .box(0,.544,.41,1.09,.088,.59,k===3?'#313441':'#353929')
    .box(.04,.75,.55,.215,.146,.03,k===3?'#e9d8ac':'#958250');
   if(k===3){
    h.box(0,.65,0,1.091,.084,.83,'#222938');
    for(let j=-4;j<=4;j++){
     const x=j*.083,v=.681-.02*abs(j);
     h.path(j%2?'#1b3434':'#364d40',[[x,-.28+.032*abs(j),v,.103],[x+.021,-.54,v+.087,.099],[x-.08,-.68-.057*cos(j),v+.13,.012]],5)
    }
    h.path('#6a9258',[[.48,.61,.38,.098],[.37,.29,.565,.067],[.42,-.29,.578,.051],[.36,-.74,.61,.018]])
   }
  }else if(k===4){
   h.form('#322131',[[.43,.52,.52,0,-.08],[.89,.44,.41],[1,.22,.25]])
    .box(0,.86,.25,.98,.45,.44,'#ded9c2',.12).box(0,.89,.49,.14,.216,.03,'#476850',.4)
    .path('#8ab6a1',[[-.43,.05,.42,.04],[.02,-.32,.78,.04],[.44,.08,.39,.032]])
    .box(.068,-.377,.78,.581,.268,.082,'#72a897',.3)
    .box(.151,-.34,.82,.156,.132,.04,wound,-.04)
    .path('#322131',[[-.11,.64,.48,.128],[-.208,.32,.582,.098],[-.353,-.16,.64,.014]],6);
   for(const s of [-1,1])for(let j=0;j<4;j++)h.path('#322131',[[.37*s,.62,.24-j*.14,.137],[s*.51,.018,.19-j*.17,.12],[s*(.56+.06*j),-.75-j*.17,.28-j*.18,.045]],6);
  }else{
   if(k===1){
    // One side of his jaw has burned through to the mandible.
    h.orb(-.214,.321,.558,.183,.17,.074,wound,7)
     .path(bone,[[-.36,.144,.58,.142],[-.34,-.217,.65,.136],[-.24,-.386,.76,.087],[-.162,-.14,.82,.016]],6)
     .path('#241b22',[[.43,-.09,.44,.124],[.553,.32,.26,.194],[.4,.74,.08,.262],[.12,.94,.047,.23],[-.37,.74,.142,.232],[-.49,.28,.27,.11]]);
    for(let j=0;j<4;j++)light.box(-.322+j*.071,.302,.625,.039,.172,.025,hue,.45)
   }else if(!alt){
    for(let j=-2;j<=2;j++){
     const x=.168*j;
     h.path('#bc6066',[[x,.648,.41,.111],[x,.831,.284,.129],[x,.971-.09*abs(j),.02,.135],[x,.65,-.28,.105]],7)
    }
    for(const s of [-1,1])h.path(bone,[[s*.28,.094,.476,.114],[s*.502,-.052,.52,.09],[s*.553,-.321,.68,.062],[s*.398,-.568,.824,.014]])
   }
   h.orb(.12,.68,.24,.29,.164,.227,wound);
   for(let j=0;j<6;j++)h.orb(-.18+j*.089,.71+sin(j)*.06,.368,.09,.078,.09,k===1?red:'#bb6b77',7)
  }
  h.make(skull);light.make(skull,0,0,0,lit)
 }
 b.form(pants,[[1.18,hip*.78,.43],[1.59,hip,.53],[1.89,hip*.94,.41]],10)
  .form(k===4?cloth:skin,[[1.62,hip*.94,.44],[2.11,hip+.23,belly],[2.54,hip+.2,belly],[neck-.3,shoulder,.59],[neck,.78,.48],[neck+.16,.33,.38,0,.17]],12)
  .path(skin,[[0,neck-.25,0,.41],[0,height-.07,.31,.37],[0,height,.56,.34]],9)
  .form(k===4?wound:ink,[[1.59,hip+.03,.49],[1.78,hip+.033,.515]],10);
 for(let i=0;i<6;i++)b.orb(.14*sin(i),1.98+i*.31,-.54,.135,.15,.16,bone,6);
 for(const s of [-1,1]){
  const leg=group(root,s*.36,1.57,0),m=new Sculpt();legs.push(leg);
  m.path(pants,[[0,.08,0,.33],[s*.08,-.49,.13,.28],[s*.21,-.74,.18,.222]],10)
   .path(skin,[[s*.21,-.67,.18,.247],[s*.26,-.9,.1,.267],[s*.25,-1.38,-.07,.16]],9)
   .orb(s*.19,-.71,.36,.17,.227,.105,s>0?red:bone)
   .form(k===4?skin:ink,[[-1.57,.288,.499,s*.25,.116],[-1.32,.275,.444,s*.25,.104],[-1.17,.202,.22,s*.25,-.013]],9);
  for(let j=0;j<4;j++)m.box(s*.17+j*.087-.11,-.54,.356,.08,.18+.02*j,.057,j===1?wound:pants,.24*j);
  m.make(leg);
  if(k===4)b.form(cloth,[[.87,.27,.39,s*.49,-.13],[1.56,.35,.5,s*.38],[2.01,.273,.465,s*.46]],8);
  b.path(cloth,[[s*.76,neck-.04,0,.47],[s*.72,neck-.32,.14,.36],[s*.56,2.42,.36,.185],[s*.66,1.7,.29,.097]],8)
   .path(wound,[[s*.42,neck-.19,.44,.136],[s*.37,2.6,belly,.125],[s*.21,2.12,belly,.04]]);
  if(k!==3)for(let j=0;j<4;j++){
   const y=neck-.29-j*.2;
   b.path(bone,[[s*.71,y,.29,.08],[s*.53,y-.08,.52,.071],[s*(.24+.04*j),y-.112,.597,.05]],6)
  }
  if(k===3)b.path('#df882b',[[s*.56,3.62,0,.23],[s*.71,3.25,.42,.248],[s*.78,2.67,.64,.23],[s*.91,2.15,.47,.18]],8)
   .box(s*.762,2.96,.813,.38,.16,.14,'#e7ddbb');
  if(k===0)for(let i=0;i<3;i++)b.box(s*(.39+.24*i),1.86,.405,.197,.39,.173,'#514337',s*.16);
  if(k===1||k===2)for(let i=0;i<3;i++){
   const y=neck-.44+i*.33;
   b.path(k===2?bone:'#623931',[[s*.42,y,-.28,.25],[s*(1.1-i*.12),y+.3,-.67,.16],[s*(1.65-i*.2),y+.81,-.81,.024]],6)
  }
 }
 head(0,height,.58,k===2?1.19:1.05,k===4?-.17:.088,false);
 if(k===2)for(const s of [-1,1])head(s*1.014,3.63,.26,.82,-s*.41,true);
 function arm(s,lower){
  const pivot=group(body,s*shoulder*(lower?.74:1),neck-(lower?.87:.19),lower?-.25:0),m=new Sculpt();
  const thick=k===0?1.45:k===1&&s===1?1.4:k===4?.79:1,blade=k===4;
  arms.push({pivot,s,lower});
  if(lower)pivot.scale.setScalar(.79);
  m.path(cloth,[[0,0,0,.4*thick],[s*.28,-.37,0,.34*thick],[s*.36,-.57,.06,.28*thick]],8)
   .path(skin,[[s*.32,-.46,.04,.28*thick],[s*.48,-.862,.183,.246*thick],[s*.52,-1.223,.45,.282*thick],[s*.42,-1.64,.69,.167*thick]],9)
   .orb(s*.38,-1.79,.75,.26*thick,.31*thick,.23*thick,skin);
  for(let j=0;j<4;j++){
   const x=s*(.16+j*.145);
   m.path(skin,[[x,-1.84,.88,.079],[x-s*.046,-2.18,.963,.069],[x-s*.135,-2.29,1.012,.044]],5)
    .path(j%2?bone:'#bb9380',[[x-s*.122,-2.27,1.014,.053],[x-s*.22,blade?-2.8:-2.407,1.18,.008]],5)
  }
  m.path(skin,[[s*.168,-1.766,.783,.123],[-s*.027,-1.84,.961,.086],[s*.012,-2,.993,.06]]);
  if(!k){
   for(let j=0;j<4;j++){
    const y=-.72-j*.267;
    m.orb(s*.5,y,.43+.166*j,.41,.335,.25,'#c8b17e',7)
     .path(bone,[[s*.75,y,.46+j*.16,.127],[s*1.14,y+.248,.48+j*.16,.02]],5)
   }
  }
  if(k===4)m.box(s*.45,-1.51,.64,.37,.19,.36,wound);
  if(k===1||k===3)for(let j=0;j<5;j++)m.orb(s*(.27+j*.048),-.127-j*.211,.318+j*.045,.135,.124,.116,j%2?wound:skin,7);
  m.make(pivot)
 }
 for(let s of [-1,1]){arm(s,false);if(k===2||k===4)arm(s,true)}
 const weak=coreY({variant:k}),front=k===3?1:.63;
 b.orb(0,weak,front-.11,.51,.57,.23,wound);
 for(let j=0;j<7;j++){
  const a=TAU*j/7;
  b.orb(.382*sin(a),weak+.42*cos(a),front,.129,.135,.12,j%3?red:wound,7)
 }
 if(k===3)for(let j=0;j<5;j++)b.orb(.62,2.27+sin(j)*.31,.716+.046*j,.15,.143,.139,'#6e9f77',7);
 if(k===4)b.box(.76,neck-.15,.46,.244,.057,.076,'#425d58').box(.76,neck-.15,.46,.064,.24,.076,'#425d58');
 if(k===1)for(let j=0;j<6;j++){
  const s=j%2?-1:1,y=neck+.21+floor(j/2)*.232;
  b.orb(s*(.68+.12*floor(j/2)),y,-.33,.27,.266,.316,wound,9);
  l.orb(s*(.68+.12*floor(j/2)),y+.09,-.085,.106,.152,.088,hue,8)
 }
 b.make(body);if(l.pts.length)l.make(body,0,0,0,lit);
 const core=group(body,0,weak,front+.04);
 const organ=new Sculpt();
 if(k===1||k===4){
  for(const s of [-1,1])organ.orb(s*.143,.068,.068,.163,.263,.149,hue,8);
  organ.path('#992524',[[0,.29,.19,.057],[0,-.04,.18,.049],[-.09,-.32,.08,.067]])
 }else{
  organ.orb(0,0,.04,.291,.317,.152,hue,8)
   .orb(-.13,.16,.148,.098,.093,.062,'#fff3c1',6);
  for(const s of [-1,1])organ.path('#932034',[[s*.32,.03,.092,.057],[s*.18,-.041,.158,.04],[s*.083,-.132,.19,.012]],6)
 }
 organ.make(core,0,0,0,lit);
 const bloom=glow(core,0,0,.36,1.94,hue);
 shadow(root,0,0,4.1,2.85);
 return {root,body,legs,arms,heads,core,bloom}
}
function displayBoss(){
 for(const rig of bossMeshes)if(rig)rig.root.visible=false;
 const e=mobs.find(m=>m.type===4&&!m.dead);if(!e)return;
 const k=e.variant,{root,body,legs,arms,heads,core,bloom}=bossMeshes[k]??=makeBoss(k);
 root.visible=true;root.position.set(e.x,e.ground-6*e.rise,e.z);root.rotation.y=e.angle;
 const open=e.open>0,charging=e.cast>0,pulse=charging?.5+.5*sin(clock*21):.5+.5*sin(e.t);
 body.position.y=.042*sin(e.t*2);
 legs.forEach((leg,i)=>leg.rotation.x=(charging||open?.05:.39)*sin(e.t+i*PI));
 heads.forEach(({pivot,roll},i)=>{
  pivot.rotation.set(open?.24:charging?-.27:.063*sin(e.t+i),.094*sin(e.t+i),roll+.058*cos(e.t+i));
 });
 for(const {pivot,s,lower} of arms){
  const walk=.29*s*sin(e.t)*(lower?-1:1);
  if(!k&&!open&&!charging)pivot.rotation.set(-.39,0,-s*.69,'XYZ');
  else pivot.rotation.set(open?.14:charging?-(lower?.61:1.56):-.44+walk,s*.05,s*(open?.19:lower?.21:charging?.84:.2),'ZXY')
 }
 core.scale.setScalar((open?1.32:1)+pulse*.14);
 bloom.scale.setScalar((open?1.69:charging?1.43:.81)+pulse*.33);
 body.rotation.z=e.hit*.23*sin(clock*41)
}
