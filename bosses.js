'use strict';
const bossTips=[
 '封锁者举盾时正面减伤。侧移避开黄线冲撞，跳过扩散震波，趁它停下时射击胸口。',
 '炉心屠夫会封锁地面，再喷出扇形火球。绕开火圈，喷火前集火炉芯能打断，随后猛攻。',
 '回声母体先锁定脚下，再沿紫线放电。离开锁定圈，横移避开射线，蓄力时射击眼睛可打断。'
];
const bossHues=['#ffcb31','#ff6828','#e780ff'];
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
 const power=max(...weapons.map((_,i)=>{
  if(!save.unlocked[i])return 0;
  const w=stats(i);
  return w.damage*(i===1?w.pellets*.55:1)/(w.period+w.load/w.mag)
 }));
 const hp=Math.round(([1750,2600,3900][level]+power*[7,10,12][level]*(1+min(.55,pressure*.13)))*(1+.06*cyclePower));
 Object.assign(e,{hp,max:hp,s:[2.45,2.65,2.5][level],cd:1.45,move:0,phase2:false,open:0,cast:0,rush:0,blink:0,rate:0});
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
 e.cast=e.kind?1.38:1.14;
 e.ax=dx/d;e.az=dz/d;e.reach=min(27,d+4);
 const y=altitude(px,pz)+jumpY;
 if(k===1&&!e.kind||k===2&&!e.kind){
  for(let j=0;j<(stage?5:3);j++){
   const a=TAU*j/(stage?4:2)+e.angle,r=j?4.1:0;
   const x=px+sin(a)*r,z=pz+cos(a)*r;
   danger.push({owner:e,x,z,y:groundAt(x,z,y),r:k===1?2.65:2.3,t:e.cast+j*.17,linger:k===1?3.5:.4})
  }
 }
 tone(110,520,e.cast,.18,'square')
}
function angles(e){
 return e.variant===2?(e.phase2?[-.48,-.24,0,.24,.48]:[-.32,0,.32]):[0]
}
function bossStep(e,dt,d,dx,dz){
 const k=e.variant,y=altitude(px,pz)+jumpY,seen=barrier(e.x,e.ground+3,e.z,dx,y-e.ground-1.75,dz,1)>=1;
 e.blink=max(0,e.blink-dt);e.t+=dt*5;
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
  if(k===1&&e.kind){
   for(let j=-5;j<=5;j++){
    const a=e.angle+j*.165;
    incoming.push({x:e.x,y:e.ground+2.8,z:e.z,vx:sin(a)*11,vz:cos(a)*11,vy:(y-e.ground-1.65)*11/max(1,d),t:3,hot:true});
   }
   if(e.phase2)charged.push({owner:e,x:e.x,z:e.z,r:0})
  }
  if(k===2&&e.kind)for(const a of angles(e)){
   const dir=e.angle+a,along=dx*sin(dir)+dz*cos(dir);
   if(seen&&along>0&&along<30&&abs(dx*cos(dir)-dz*sin(dir))<.96)wound(25,e.x,e.z)
  }
  e.blink=.24;e.open=e.kind?2.05:1.25;e.cd=e.open+(e.phase2?.35:1.05);
  return
 }
 if(e.open>0){if(e.blink>0)e.angle=Math.atan2(e.ax,e.az);e.open=max(0,e.open-dt);return}
 if(e.cd<=0&&seen&&d<(k===0&&e.move%2?11:24)){bossCast(e,d,dx,dz);return}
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
  if(!a.owner.dead&&abs(hypot(px-a.x,pz-a.z)-a.r)<.48&&jumpY<.68)wound(16,a.x,a.z)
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
  ring(a.x,a.z,a.r,a.t>0?level===2?'#f27aff':'#ff3f34':bossHues[level],a.t>0?.16:.5,a.y);
  if(a.t>0)ring(a.x,a.z,a.r*min(1,a.t/1.14),'#ffbf32',.09,a.y)
 }
 for(const a of charged)ring(a.x,a.z,a.r,'#ffbe27',.3);
 for(const e of mobs){
  if(e.dead)continue;
  if(e.rise>0){tile(e.x,e.ground+.08,e.z,1.65,.14,1.65,'#a43520');continue}
  if(e.type!==4||!(e.cast>0||e.blink>0))continue;
  if(level===0&&e.kind){ring(e.x,e.z,2,'#ffb321',.3);continue}
  if(level===1||level===2&&!e.kind)continue;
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

const coreY=e=>[2.92,2.61,3.41][e.variant]+(e.variant===2?.22*sin(e.t):0);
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
   e.open=2.7;e.cd=3.2;e.cast=0;combo('攻势打断 · 弱点暴露');tone(950,120,.4,.38,'square')
  }
 }
 const facing=sin(e.angle)*(px-e.x)+cos(e.angle)*(pz-e.z);
 const armor=e.open>0?1:e.variant===0&&facing>0?.18:.44;
 return max(1,Math.round(hitPower*armor*(core?(e.open>0?1.95:1.2):1)))
}
function bossHud(e,txt,rect,cx,cy,u,compact){
 const y=u*(compact?131:87),k=e.variant,hue=bossHues[k];
 const phase=e.phase2?'狂暴':'首领',width=min(cx*.58,260*u);
 const name=phase+' · '+bossNames[k]+'  '+Math.ceil(hypot(px-e.x,pz-e.z))+'m  '+Math.ceil(100*e.hp/e.max)+'%';
 txt(name,cx,y,15,hue,'center');
 rect(cx-width/2,y+5*u,width,u*8,'#140f1e');
 rect(cx-width/2,y+6*u,width*e.hp/e.max,6*u,hue);
 const call=[['撞击 · 横移避开黄线','震波 · 远离或跳过'],['熔池 · 离开红圈','喷火 · 集火炉芯打断'],['轰击 · 躲开紫圈','射线 · 横移或攻击眼睛']];
 const hint=e.rise>0?'破土中':e.cast>0?call[k][e.kind]+' '+e.cast.toFixed(1)+'s':e.open>0?'破绽 · 攻击核心 '+e.open.toFixed(1)+'s':e.rush>0?'冲锋中':k===0?'正面举盾':'护甲开启';
 txt(hint,cx,y+30*u,14,e.open>0?'#66ffdd':'#ffdeac','center');
 if(breakable(e))rect(cx-width/2,y+34*u,width*min(1,e.breakMeter/(e.max*.032)),3*u,'#7efffb');
 const v=V(e.x,e.ground+5.9,e.z).project(cam),a=Math.atan2(e.x-px,pz-e.z)+yaw;
 const visible=v.z<1&&abs(v.x)<.91,dist=Math.ceil(hypot(px-e.x,pz-e.z));
 const tx=visible?clamp(cx+v.x*cx,32*u,cx*2-32*u):sin(a)>0?cx*2-53*u:53*u;
 const ty=visible?clamp(cy-v.y*cy-10*u,min(cy*.87,y+50*u),cy*1.35):cy*.84;
 if(visible&&abs(tx-cx)<128*u&&ty<y+63*u){txt('◆',cx-width/2-10*u,y+12*u,13,'#ffdf68','center');return}
 txt((visible?'◆ ':sin(a)>0?'首领 ▶ ':'◀ 首领 ')+dist+'m',tx,ty,14,'#ffdf68','center')
}
// One articulated mesh set per boss. Local coordinates are in metres, facing +Z.
function makeBoss(k){
 const root=group(scene),body=group(root),plates=[],b=new Sculpt(),l=new Sculpt(),iron='#262434',rim='#686574',bone='#e6cd9f',rot='#843042',burn='#b54822',hue=bossHues[k];
 function mount(p,s,x,y,z){const a=group(p,x,y,z);plates.push(a);return a}
 const legs=[],arms=[];
 if(k!==2){
  b.form(k?burn:iron,[[1.45,.53,.46],[1.85,.68,.48],[2.42,1.01,.78],[3.42,1.11,.69],[3.8,.78,.56]],12);
  b.orb(0,4,.16,.5,.58,.52,k?'#661f20':'#474145').box(0,3.92,.59,.77,.27,.23,iron);
  for(let i=-3;i<=3;i++)b.box(i*.094,3.79,.72,.064,.22,.08,bone,.09*i);
  l.box(0,4.11,.69,.78,.094,.11,hue);
  for(let s of [-1,1]){
   const leg=group(root,s*.42,1.74,0),v=new Sculpt();
   legs.push(leg);
   v.path('#393340',[[0,0,0,.39],[s*.15,-.82,.23,.34],[s*.25,-1.47,-.04,.28]],9)
    .orb(s*.15,-.86,.34,.315,.35,.2,rim).box(s*.25,-1.5,.14,.68,.43,1,iron)
    .box(s*.25,-1.68,.14,.71,.16,1.05,'#16141b');
   for(let i=0;i<3;i++)v.box(s*.21,-1.05-i*.155,.29,.54,.096,.12,k?burn:'#a08b45');
   v.make(leg);
   const arm=group(body,s*1.02,3.26,0),m=new Sculpt(),gl=new Sculpt();arms.push(arm);
   m.path(rot,[[0,0,0,.52],[s*.54,-.75,.18,.37],[s*.55,-1.17,.66,.31]],10)
    .orb(0,.04,0,.67,.58,.66,k?'#652327':rim);
   if(!k){
    // Paired blast doors slide apart during recovery.
    const plate=mount(arm,s,-s*.41,-1.02,.96);
    const shield=new Sculpt(),stripes=new Batch();
    shield.form('#474354',[[-1.53,.54,.18],[-1.3,.68,.22],[1.19,.68,.22],[1.47,.47,.19]],8)
     .box(0,0,.2,1.16,2.32,.13,iron);
    for(let i=-2;i<=2;i++){
     shield.box(0,i*.43,.28,1.08,.36,.13,'#564e40');
     stripes.box(0,i*.43,.36,.73,.081,.036,i===0?'#fff1a9':'#ec9d28',-s*.43);
     shield.box(s*.46,i*.43,.34,.07,.38,.04,rim);
     for(let j of [-1,1])shield.orb(j*.53,i*.48,.33,.06,.06,.06,rim,5)
    }
    shield.make(plate);stripes.make(plate,0,0,0,lit);
    for(let i=0;i<3;i++)m.path(bone,[[s*i*.22,.33,-.13,.17],[s*(.23+i*.24),1.2-i*.17,-.24,.015]]);
    b.path('#c4a363',[[s*.29,4.18,0,.23],[s*.8,4.64,.1,.15],[s*1.02,5.39,.3,.01]],7)
   }else{
    m.form(iron,[[-1.87,.55,.53,s*.54,.61],[-1.3,.61,.59,s*.54,.51],[-.72,.46,.44,s*.54,.28]],9);
    for(let j=0;j<3;j++){
     gl.box(s*.55,-1.07-j*.23,1.08,.69,.088,.09,hue);
     m.path(bone,[[s*(.27+j*.28),-1.7,.84,.14],[s*(.28+j*.31),-2.23,1.1,.033]])
    }
    for(let j=0;j<2;j++){
     const x=s*(.85+j*.54),h=5.5-j*.6;
     b.path(iron,[[s*.65,2.7,-.4,.39],[x,4,-.5,.29],[x,h,-.54,.32]],9);
     for(let i=0;i<3;i++)l.path(hue,[[x,h-i*.3,-.54,.33],[x,h-i*.3+.095,-.54,.33]],9);
     l.path('#ff9d17',[[x,h,-.54,.27],[x+s*.15,h+.69,-.62,.025]],7)
    }
   }
   m.make(arm);if(gl.pts.length)gl.make(arm,0,0,0,lit)
  }
  if(!k){
   b.form('#4a3b36',[[4.23,.59,.66,0,.15],[4.55,.53,.54,0,.14],[4.76,.21,.28,0,.08]],10);
   b.box(0,4.24,.73,1.22,.09,.17,iron).box(0,4.36,.73,.19,.34,.14,'#aa7532');
   for(let s of [-1,1]){
    l.box(.24*s,4.08,.753,.32,.072,.046,'#ff3d19',s*.22);
    b.path(bone,[[.32*s,3.78,.56,.1],[.45*s,4,.86,.077],[.52*s,4.14,.9,.012]]);
    for(let j=0;j<3;j++)b.box(s*(.77+j*.28),3.53-j*.12,.47,.32,.21,.5,'#43393a',-.2*s)
   }
  }
  if(k)for(let j=-2;j<=2;j++)b.box(j*.31,2.6,1.16,.046,1.55-abs(j)*.23,.075,iron);
  for(let i=0;i<12;i++){
   const a=TAU*i/12;
   b.box(.68*sin(a),[2.92,2.61][k]+.68*cos(a),.78,.365,.17,.28,k?iron:'#b09761',-a)
  }
 }else{
  // Open rib cage, split crown, a suspended eye and six hooked tendrils.
  b.form('#352548',[[1.16,.2,.2],[2.47,.73,.65],[3.4,1.24,.79],[4.15,.87,.61],[4.86,.18,.19]],11);
  for(let s of [-1,1]){
   for(let i=0;i<5;i++){
    const h=1.89+i*.45;
    b.path('#bea7d2',[[0,h,-.47,.17],[s*(.71+i*.15),h+.25,-.24,.18],[s*(1.06+i*.21),h+.35,.27,.1],[s*(1.32+i*.23),h+.98,.42,.008]],7);
    l.orb(s*(.74+i*.16),h+.35,.21,.16,.15,.15,hue,7)
   }
   for(let i=0;i<3;i++){
    const arm=group(body,s*(.27+i*.38),2.19+i*.26,-.13),m=new Sculpt();arms.push(arm);
    m.path(i===1?'#845078':'#553065',[[0,0,0,.22],[s*.41,-.61,.28,.19],[s*(.29+i*.34),-1.46,.29,.115],[s*(.63+i*.37),-1.85,.67,.084],[s*(.92+i*.28),-1.44,.97,.012]],9);
    m.make(arm)
   }
   b.path(bone,[[s*.24,4.1,.2,.23],[s*.7,4.89,.3,.18],[s*.56,5.77,.14,.012]],8)
  }
  for(let j=0;j<28;j++){
   const a=TAU*j/28;
   l.box(1.79*sin(a),3.49+1.79*cos(a),-.71,.29,.083,.1,hue,-a)
  }
  b.orb(0,3.41,.49,1,1,.54,'#bcb1cd');
  l.orb(0,3.41,.91,.74,.77,.32,hue)
 }
 b.make(body);l.make(body,0,0,0,lit);
 const core=group(body,0,[2.92,2.61,3.41][k],k===2?1.23:.95);
 new Sculpt().orb(0,0,0,.61,.61,.24,hue).orb(0,0,.21,k===2?.17:.32,.4,.12,k===2?'#190f28':'#fff3b1').make(core,0,0,0,lit);
 const bloom=glow(core,0,0,.33,2.4,hue);
 shadow(root,0,0,4.8,3.3);
 return {root,body,legs,arms,plates,core,bloom}
}
function displayBoss(){
 for(const rig of bossMeshes)if(rig)rig.root.visible=false;
 const e=mobs.find(m=>m.type===4&&!m.dead);if(!e)return;
 const k=e.variant,{root,body,arms,legs,plates,core,bloom}=bossMeshes[k]??=makeBoss(k);
 root.visible=true;root.position.set(e.x,e.ground-6*e.rise,e.z);root.rotation.y=e.angle;
 const open=e.open>0,charging=e.cast>0;
 body.position.y=k===2?.22*sin(e.t):0;
 legs.forEach((leg,i)=>leg.rotation.x=(charging||open?.07:.41)*sin(e.t+i*PI));
 arms.forEach((arm,i)=>arm.rotation.x=k===2?.31*sin(e.t+i)+(charging?.62:0):charging?.26:open?-.24:sin(e.t+i*PI)*.1);
 plates.forEach((p,i)=>{p.position.x=(i?1:-1)*(open?.47:-.41);p.rotation.y=(i?1:-1)*(open?.9:.09)});
 core.scale.setScalar((open?1.24:1)+(charging?.14*sin(clock*21):0));
 bloom.scale.setScalar(open?4:charging?3.1:1.8);
 body.rotation.z=e.hit*.27*sin(clock*41)
}
