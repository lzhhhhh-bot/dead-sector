'use strict';
const palettes=[
 {haze:0xbd6854,roof:'#240f26',sun:'#ff7143',sky:'#ffd682',light:0xff6a36,wall:'#625864',side:'#2b2c38',lamp:'#ffda89',id:'EAST   //   BLOCK'},
 {haze:0x963c22,roof:'#0d1019',sun:'#502425',sky:'#ff953a',light:0xff441c,wall:'#514446',side:'#331d24',lamp:'#ff7517',id:'KILN   //   CORE'},
 {haze:0x416881,roof:'#0a0b26',sun:'#334570',sky:'#79e5ec',light:0x00cdff,wall:'#3c475f',side:'#18203a',lamp:'#46efff',id:'RELAY   //   LAB'}
];
let region,lamps=[],biome=0,skybox;
const hemi=new T.HemisphereLight(0xffecd8,0x9e7b81,1.65),sun=place(scene,new T.DirectionalLight(0xffc78c,2.08),7,9,-4);
scene.add(hemi);

const fields=[
 {points:[[-23,-33,'救援车站'],[27,-72,'广播分局'],[-13,-117,'下行井口']],
 roads:[[[0,24],[0,-32],[-27,-32],[-30,-76],[-13,-102],[-13,-140]], [[-58,-32],[58,-32]], [[-58,-76],[58,-76]],[[27,24],[27,-106],[-58,-106]],[[0,-32],[4,-57],[-2,-76]], [[-29,24],[-27,-32]]],
 blocks:[[-21,5,14,13,12],[16,-7,10,13,8],[-38,-17,13,15,17],[43,-19,16,14,13],[-13,-52,18,19,9],[17,-54,10,23,16],[-45,-56,10,18,7],[41,-55,12,9,10],[-40,-91,14,16,18],[9,-92,17,14,6],[42,-99,12,19,13],[-31,-122,14,12,9],[21,-120,21,14,15]],
 crates:[[-13,-14,0],[12,-28,1],[-36,-37,2],[-21,-68,0],[10,-66,1],[35,-87,0],[-14,-88,2],[-2,-110,1]],
 cars:[[-8,-8,1],[8,-17,0],[-4,-30,0],[-31,-27,1],[30,-46,1],[0,-52,0],[-33,-83,0],[19,-78,0],[8,-108,1]],
 caches:[[-28,-11],[36,-40],[-39,-68],[30,-109]]},
 {points:[[24,-29,'冷却泵房'],[-31,-69,'燃料栈桥'],[17,-115,'炉心平台']],
 roads:[[[0,25],[0,-9],[23,-26],[23,-63],[-30,-69],[-31,-98],[16,-114],[16,-140]],[[-57,-40],[58,-40]],[[-23,22],[-23,-71]],[[43,24],[43,-127]],[[-57,-90],[56,-90]],[[4,-41],[4,-87]]],
 blocks:[[-36,-16,12,21,7],[36,-20,8,12,7],[-12,-52,12,14,8],[36,-73,10,20,12],[-43,-113,13,14,9],[30,-119,10,9,4]],
 tanks:[[-12,-12,6,18],[18,-5,5,10],[6,-26,6,9],[-39,-52,7,21],[15,-53,5,14],[-16,-79,7,17],[14,-77,8,12],[-3,-103,7,19],[37,-104,5,15]],
 crates:[[-8,2,2],[12,-15,1],[28,-34,0],[-28,-28,0],[-13,-35,2],[35,-48,1],[-37,-83,2],[2,-76,0],[32,-95,2],[0,-122,1]],
 cars:[[-18,-23,0],[28,-58,1],[-4,-90,1]],caches:[[-34,-31],[41,-51],[-42,-90],[24,-107]]},
 {points:[[-31,-28,'山脊哨所'],[22,-62,'阵列控制台'],[2,-119,'塔顶发射台']],
 roads:[[[0,25],[0,0],[-31,-26],[-31,-51],[21,-64],[31,-81],[6,-109],[2,-140]], [[-31,-51],[-24,-96],[6,-109]],[[0,0],[23,-20],[21,-64]],[[0,-58],[0,-92],[6,-109]]],
 blocks:[[-18,-8,8,11,5],[31,-38,11,15,5],[-19,-72,10,12,6],[16,-83,8,13,7],[-24,-119,13,10,6],[28,-111,10,11,4]],
 towers:[[3,-25,17],[-42,-42,16],[12,-49,23],[-37,-83,24],[40,-72,14],[3,-131,44]],
 crates:[[-10,-18,1],[8,-10,0],[-26,-31,2],[-9,-52,2],[32,-57,0],[-8,-88,1],[11,-106,0]],
 cars:[[-27,-44,0],[25,-73,1]],caches:[[29,-14],[-44,-67],[39,-89],[-35,-114]]}
];
let solids=[],supply=[],field;
const ramp=(t,a,b)=>{let q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q)};
function altitude(x,z){
 if(biome===3)return 0;
 const t=-z;
 const ridge=5.5*(1-ramp(t,0,22));
 if(biome===0)return ridge+4.1*ramp(x,1,23)*ramp(t,35,58)+3.4*ramp(t,83,105);
 if(biome===1)return ridge+5.7*ramp(-x,4,29)*ramp(t,26,63)+3.8*ramp(t,86,111)-2.9*ramp(x,7,30)*ramp(t,37,64)*(1-ramp(t,81,98));
 return ridge+6*ramp(-x,3,28)+6.5*ramp(t,32,58)+9*ramp(t,78,112)+1.3*sin(x*.12+t*.065)+.75*cos(t*.21)
}
const limits={west:-54,east:54,north:-135,south:21};
function solid(x,z,w,d,h,low=-20){solids.push({x,z,w:w/2,d:d/2,h,low})}
function freeSpot(x,z,r=.48){
 if(x<limits.west||x>limits.east||z<limits.north||z>limits.south)return false;
 for(let b of solids)if(abs(b.x-x)<b.w+r&&abs(b.z-z)<b.d+r)return false;
 return true
}
function slide(o,r){
 o.x=clamp(o.x,limits.west,limits.east);o.z=clamp(o.z,limits.north,limits.south);
 for(const b of solids){
  const dx=o.x-b.x,dz=o.z-b.z,wx=b.w+r-abs(dx),wz=b.d+r-abs(dz);
  if(wx<=0||wz<=0)continue;
  if(wx<wz)o.x+=dx<0?-wx:wx;else o.z+=dz<0?-wz:wz
 }
}
// Slab intersections allow firing over low cover and prevent penetration through buildings.
function barrier(x,y,z,dx,dy,dz,len,pad=0){
 const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9);
 for(const b of solids){
  const a=(b.x-b.w-pad-x)*ix,c=(b.x+b.w+pad-x)*ix,e=(b.z-b.d-pad-z)*iz,f=(b.z+b.d+pad-z)*iz;
  let near=max(0,min(a,c),min(e,f)),far=min(len,max(a,c),max(e,f));
  if(near>=far)continue;
  const j=(b.low-y)*iy,k=(b.h-y)*iy;
  near=max(near,min(j,k));if(near<min(far,max(j,k)))len=near
 }
 return len
}
function shotDistance(x,y,z,dx,dy,dz,len){
 len=barrier(x,y,z,dx,dy,dz,len);
 for(let i=.28;i<len;i+=.55)if(y+dy*i<=altitude(x+dx*i,z+dz*i))return i;
 return len
}
// Reverse flood from the player. The crowd shares a field, with line-of-sight shortcuts.
const NW=109,NH=157,navCost=new Int32Array(NW*NH),navWalls=new Uint8Array(NW*NH),fifo=new Int32Array(NW*NH);
let navTarget=-1;
const cell=(x,z)=>Math.round(x)+54+(Math.round(z)+135)*NW;
function initField(){
 navTarget=-1;
 for(let z=-135;z<=21;z++)for(let x=-54;x<=54;x++)navWalls[cell(x,z)]=+!freeSpot(x,z,.79)
}
function flood(){
 const t=cell(px,pz);if(t===navTarget)return;
 navTarget=t;navCost.fill(1e6);
 let count=0;
 for(let z=max(-135,Math.round(pz)-2);z<=min(21,Math.round(pz)+2);z++)for(let x=max(-54,Math.round(px)-2);x<=min(54,Math.round(px)+2);x++){
  const j=cell(x,z);
  if(!navWalls[j]&&barrier(px,-10,pz,x-px,0,z-pz,1,.21)>=1){navCost[j]=0;fifo[count++]=j}
 }
 function visit(j,v){if(!navWalls[j]&&navCost[j]>v){navCost[j]=v;fifo[count++]=j}}
 for(let i=0;i<count;i++){
  const j=fifo[i],n=navCost[j]+1;
  if(j%NW)visit(j-1,n);if(j%NW<NW-1)visit(j+1,n);
  if(j>=NW)visit(j-NW,n);if(j<NW*(NH-1))visit(j+NW,n)
 }
}
function follow(e,dx,dz,d,v){
 let x=dx,z=dz;
 if(barrier(e.x,-10,e.z,dx,0,dz,1,.34*e.s)<1){
  let best=Infinity;
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){
   const xx=Math.round(e.x)+a,zz=Math.round(e.z)+b;
   if(xx<-54||xx>54||zz<-135||zz>21)continue;
   const w=xx-e.x,h=zz-e.z,n=navCost[cell(xx,zz)]+.12*(w*w+h*h)+.002*((xx-px)**2+(zz-pz)**2);
   if(n>=best||n>=1e6||barrier(e.x,-10,e.z,w,0,h,1,.26*e.s)<1)continue;
   best=n;x=w;z=h
  }
  d=hypot(x,z)||1;e.angle=Math.atan2(x,z)
 }
 e.x+=x/d*v;e.z+=z/d*v
}

function surface(k){
 const c=canvas(1536,2048);
 const bg=['#534449','#493636','#8899ac'][k],sand=['#594c4c','#734737','#bfcbce'][k];
 c.fillStyle=bg;c.fillRect(0,0,1536,2048);
 c.save();c.scale(9.6,9.6);c.translate(80,162.6667);
 for(let i=0;i<10000;i++){
  c.globalAlpha=rnd()*.32;c.fillStyle=pick([sand,'#0b101f','#635f61']);c.fillRect(range(-80,80),range(-163,52),range(.5,6),range(.5,4))
 }
 c.globalAlpha=1;
 function stripe(points,w,t,dash=[]){
  c.strokeStyle=t;c.lineJoin='round';c.lineWidth=w;c.setLineDash(dash);
  c.beginPath();for(const [x,z] of points)c.lineTo(x,z);c.stroke()
 }
 for(const road of field.roads)stripe(road,15.5,'#1c182186');
 for(const road of field.roads){
  stripe(road,14.3,k===2?'#495468':'#49434a');stripe(road,12.4,k===2?'#9397a1':'#76686b');
  stripe(road,12,k===2?'#3c475a':'#3c3941');stripe(road,.28,k===2?'#a0c9cd':'#b98c4f',[3.2,2.3])
 }
 c.setLineDash([]);
 for(let q of solids){
  const {x,z,w,d,h}=q,hx=min(h-altitude(x,z),12)*.68;
  c.fillStyle='#0a081863';c.beginPath();
  for(let [a,b] of [[w,-d],[-w,-d],[-w-hx,-d+hx],[-w-hx,d+hx],[w-hx,d+hx],[w,d]])c.lineTo(x+a,z+b);
  c.fill();c.fillStyle='#100e1770';c.fillRect(x-w-.23,z-d-.23,2*w+.46,2*d+.46)
 }
 for(let [x,z] of field.cars){
  const g=c.createRadialGradient(x,z,0,x,z,5);
  g.addColorStop(0,'#ff8d3988');g.addColorStop(1,'#fe531800');c.fillStyle=g;c.fillRect(x-5,z-5,10,10)
 }
 for(let z=-135;z<=21;z+=4)for(let x=-54;x<54;x+=4){
  c.fillStyle='#16142727';c.fillRect(x,z,4,.08);c.fillRect(x,z,.08,4)
 }
 c.restore();
 for(let i=0;i<250000;i++){
  c.fillStyle=pick(['#25263825','#ffeed822','#02061733','#22223625']);
  c.fillRect(floor(rnd()*1536),floor(rnd()*2048),1+floor(rnd()*6),1+floor(rnd()*3))
 }
 for(let i=0;i<1500;i++){
  let x=rnd()*1536,y=rnd()*2048;const u=range(-1,1);
  for(let j=0;j<29;j++){c.fillStyle='#17121f61';c.fillRect(floor(x),floor(y),2,2);x+=range(-2,2)+u;y+=range(-1,2)}
 }
 const g=new T.PlaneGeometry(160,2048/9.6,160,214);g.rotateX(-PI/2);
 const a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),z=a.getZ(i)-56;a.setZ(i,z);a.setY(i,altitude(x,z))
 }
 g.computeVertexNormals();const map=tex(c);map.anisotropy=4;
 place(region,new T.Mesh(g,new T.MeshBasicMaterial({map})),0,0,0)
}
function sky(k){
 const c=canvas(1536,384),pal=palettes[k],g=c.createLinearGradient(0,0,0,213);
 g.addColorStop(0,pal.roof);g.addColorStop(.61,pal.sun);g.addColorStop(.95,pal.sky);g.addColorStop(1,pal.sun);c.fillStyle=g;c.fillRect(0,0,1536,384);
 for(let i=0;i<1700;i++){c.fillStyle=pick(['#221c351b','#ffca8815']);c.fillRect(rnd()*1536,rnd()*185,range(2,78),range(1,6))}
 for(let i=0;i<4;i++){
  c.fillStyle=pal.sky;c.beginPath();c.arc(60+i*384,136,24,0,TAU);c.fill()
 }
 for(let i=0;i<380;i++){
  const x=floor(rnd()*1536),y=floor(range(125,193)),w=floor(range(4,22));
  c.fillStyle=pick(['#171225aa','#25172a77','#391f3188']);c.fillRect(x,y,w,260-y);
  if(i%4===1){c.fillRect(x+2,y-19,1,22);c.fillStyle='#ff4020';c.fillRect(x+2,y-19,1,2)}
  c.fillStyle='#ffccb599';for(let j=0;j<10;j++)c.fillRect(x+floor(rnd()*w),floor(y+rnd()*41),2,1)
 }
 const sphere=new T.SphereGeometry(120,48,24);
 skybox=place(region,new T.Mesh(sphere,new T.MeshBasicMaterial({map:tex(c),side:T.BackSide,fog:false})),0,0,0)
}
function sign(label,sub,w,h,x,y,z,ry=0){
 const c=canvas(512,128);
 c.fillStyle='#181922';c.fillRect(0,0,512,128);c.strokeStyle='#b37546';c.lineWidth=6;c.strokeRect(4,4,504,120);
 c.fillStyle=palettes[biome%3].lamp;c.font='900 69px Arial';c.textAlign='center';c.fillText(label,256,74,464);
 c.fillStyle='#c7ad96';c.font='bold 26px monospace';c.fillText(sub,256,110);
 const a=sheet(region,new T.MeshBasicMaterial({map:tex(c)}),x,y,z,w,h);a.rotation.y=ry;return a
}

function buildMap(k){
 if(region){
  region.traverse(a=>{if(a.geometry&&a.geometry!==plane)a.geometry.dispose();
   if(a.isMesh&&![mat,lit,shade,warm].includes(a.material)){a.material.map?.dispose();a.material.dispose()}
  });scene.remove(region)
 }
 region=group(scene);lamps=[];solids=[];supply=[];biome=k;field=fields[k];
 const b=new Sculpt(),l=new Batch(),p=palettes[k],iron='#242630',trim='#65636b',line='#ada092',rust='#a44227',hazard='#ffa63a',black='#14121d';
 scene.fog=new T.FogExp2(p.haze,[.016,.018,.014][k]);
 sun.color.set(k===2?0xbce0ff:0xffd59d);hemi.color.set(k===2?0xbadaff:0xffebdc);hemi.intensity=1.6;
 sky(k);
 function building(x,z,w,d,h){
  const base=altitude(x,z),y=base+h,m=pick([p.wall,p.side,'#594b4d','#484554']),front=z+d/2;
  solid(x,z,w,d,y);
  b.box(x,y/2-10,z,w,y+20,d,m).box(x,y,z,w+.58,.44,d+.48,iron)
   .box(x,base+2.6,z,w+.21,.41,d+.21,iron).box(x,y+1.1,z,4.1,2.2,3.4,p.side)
   .box(x+2,y+3.7,z,.11,7.4,.11,iron);
  l.box(x+2,y+7.45,z,.17,.28,.17,'#fc472a');
  for(let s of [-1,1]){
   for(let y1=base+4;y1<y-.95;y1+=2.42){
    b.box(x,y1,z+s*d*.5,w-.7,1.63,.11,iron).box(x+s*w*.5,y1,z,.11,1.63,d-.62,iron);
    for(let a=-w/2+1.2;a<w/2-.8;a+=1.64){
     const on=rnd()<.28;(on?l:b).box(x+a,y1,z+s*(d/2+.066),1.15,1.15,.04,on?p.lamp:black);
     b.box(x+a,y1,z+s*(d/2+.104),1.16,.083,.058,iron)
    }
    for(let a=-d/2+1.18;a<d/2-.8;a+=1.65){
     const on=rnd()<.25;(on?l:b).box(x+s*(w/2+.08),y1,z+a,.045,1.09,1.13,on?p.lamp:black)
    }
   }
   b.box(x+s*(w/2-.5),y/2,z,.43,y+10,d+.31,iron)
  }
  b.box(x,base+.77,front,4.2,3.32,.27,iron);
  for(let j=0;j<10;j++)b.box(x,base+j*.232,front+.18,3.84,.17,.12,trim);
  l.box(x,base+2.54,front+.17,3.03,.07,.11,p.lamp);
  if(h>=8)sign(p.id,'D S   /   0'+(k+1),min(w*.62,6),1.53,x,base+4,front+.29)
 }
 for(let a of field.blocks)building(...a);
 function flare(x,y,z){
  lamps.push(glow(region,x,y+.68,z,5,0xff6418,.78));
  for(let i=0;i<15;i++){
   const h=range(.28,1.61);
   l.box(x+range(-.59,.59),y+h*.48,z+range(-.41,.41),range(.14,.38),h,.21,pick(['#ff5320','#ffb226','#ffda69']),range(-.3,.3))
  }
  for(let j=0;j<6;j++)b.orb(x+j*.38,y+1.7+j*.94,z+j*.12,.57+j*.19,.69+j*.15,.66+j*.18,j%2?'#352430':'#241f2b',6)
 }
 function vehicle(x,z,turn){
  const y=altitude(x,z),w=turn?2.1:4.9,d=turn?4.9:2.1;
  solid(x,z,w,d,y+1.76);
  const panel=(a,h,c,u,v,t,col,litUp=false)=>(litUp?l:b).box(x+(turn?c:a),y+h,z+(turn?a:c),turn?t:u,v,turn?u:t,col);
  panel(0,.67,0,4.9,.9,2.05,maroon);
  panel(0,.41,0,5,.29,2.11,iron);panel(-.3,1.34,0,2.82,.72,1.95,black);
  panel(-.32,1.76,0,2.96,.18,2.08,trim);
  for(let s of [-1,1]){
   for(let a of [-1.5,-.35,1])panel(a,1.36,s,.12,.78,.11,trim);
   panel(0,.87,s*1.034,4.6,.17,.08,hazard);
   for(let a of [-1.58,1.58]){
    panel(a,.36,s*1.04,.75,.81,.2,black);panel(a,.37,s*1.16,.39,.43,.04,trim)
   }
   panel(2.45,.91,s*.66,.061,.21,.49,'#ffd97b',true)
  }
  flare(x+(turn?0:1.78),y+1.08,z+(turn?1.78:0))
 }
 for(const a of field.cars)vehicle(...a);
 function container(x,z,index){
  const y=altitude(x,z),c=['#965039','#36536a','#958356'][index],h=index===2?1.08:2.7,w=index===2?4:6.5;
  solid(x,z,w,2.68,y+h);
  b.box(x,y+h*.5-.42,z,w,h+.84,2.68,c).box(x,y+h,z,w+.08,.17,2.77,iron)
  for(let j=-w/2+.2;j<w/2;j+=.48)b.box(x+j,y+h*.5-.29,z,.13,h+.61,2.77,iron);
  for(let s of [-1,1])for(let a of [-1,1])b.box(x+s*w*.5,y+h*.5,z+.98*a,.092,h,.093,line)
 }
 for(let a of field.crates)container(...a);
 function mast(x,z,h){
  const y=altitude(x,z);
  solid(x,z,4,4,y+h);
  b.box(x,y,z,4,3.2,4,trim);
  for(let s of [-1,1])for(let a of [-1,1]){
   b.beam(x+1.8*a,y,z+1.8*s,x+.31*a,y+h,z+.31*s,.21,iron);
   for(let n=0;n<8;n++){
    const r=1.8-n*.185,t=r-.185;
    b.beam(x+a*r,y+h*n/8,z+s*r,x-a*t,y+h*(n+1)/8,z+s*t,.117,n%2?line:rust)
     .beam(x+a*r,y+h*n/8,z+s*r,x+a*t,y+h*(n+1)/8,z-s*t,.117,n%2?line:rust)
   }
  }
  for(let j=0;j<3;j++)l.box(x,y+h*(.6+j*.19),z,3.5-j,.16,3.5-j,p.lamp);
  b.box(x,y+h,z,.32,9,.32,iron);glow(region,x,y+h+4.5,z,3,0xff4220);
  l.box(x,y+h+4.5,z,.38,.51,.38,'#ff3110')
 }
 for(const a of field.towers||[])mast(...a);
 if(k===0){
  // The broken elevated freeway crosses the plaza. Clear space underneath remains playable.
  for(const [x,w] of [[-35,56],[41,45]]){
   b.box(x,10.4,-40,w,1.26,7.4,trim).box(x,9.63,-40,w,.46,6,iron)
   for(const s of [-1,1]){
    b.box(x,11.56,-40+s*3.52,w,.41,.28,iron);
    for(let a=x-w/2;a<=x+w/2;a+=3)b.box(a,11.23,-40+s*3.52,.15,1.07,.21,iron)
   }
  }
  for(const x of [-43,-18,31,51]){
   solid(x,-40,2.4,4,10);
   b.box(x,4,-40,2.4,11,4,trim).box(x,8.9,-40,5.4,1.25,5.6,iron)
  }
  for(let i=0;i<11;i++)b.beam(-7,10.5,-43+i*.62,range(-6,-3),range(8.4,10.45),-43+i*.62,.11,iron)
  sign('EAST   07','EXIT    <<    STATION',8,2.16,-16,11.32,-36.02);
  mast(-44,-9,20)
 }
 if(k===1){
  for(const [x,z,r,h] of field.tanks){
   const y=altitude(x,z);solid(x,z,1.82*r,1.82*r,y+h);
   b.form('#6a5250',[[y-3,r,r,x,z],[y+h-.8,r,r,x,z],[y+h,r*.8,r*.8,x,z]],16)
   for(let j=0;j<5;j++){
    const a=y+h*j*.218;
    b.form(j%2?rust:iron,[[a,r+.08,r+.08,x,z],[a+.4,r+.08,r+.08,x,z]],16)
   }
   for(let j=0;j<18;j++){
    const a=j*TAU/18;l.box(x+cos(a)*r,y+h*.74,z+sin(a)*r,.42,.46,.42,p.lamp)
   }
   b.path(iron,[[x,y+h,z,1.64],[x,y+h+6,z,1.2]],10);flare(x,y+h+6,z)
  }
  for(let z of [-17,-66,-101]){
   for(let x of [-48,-7,34]){b.box(x,5,z,1.13,15,1.42,trim);solid(x,z,1.13,1.42,13)}
   for(let j=0;j<3;j++){
    b.path(j?rust:iron,[[-60,12,z+j*1.45,.64],[60,12,z+j*1.45,.64]],10);
    for(let x=-57;x<60;x+=7)b.path(iron,[[x,12,z+j*1.45,.76],[x+.31,12,z+j*1.45,.76]],10)
   }
  }
 }

 // Outlying silhouettes and a low, visible edge overlooking the surrounding district.
 for(let j=0;j<115;j++){
  const s=j%2?1:-1,x=j<80?s*range(62,88):range(-66,66),z=j<80?range(-142,34):s<0?-range(146,168):range(32,47);
  const y=altitude(x,z),h=range(7,34);
  if(k===2){
   b.form(pick(['#394562','#485577','#697c8a']),[[y-6,18,16,x,z],[y+h*.53,10,9,x+3,z],[y+h,1,1,x-1,z]],6)
  }else{
   b.box(x,y+h*.5-4,z,9,h+8,10,p.side).box(x,y+h,z,.18,12,.18,iron);
   for(let i=0;i<8;i++)l.box(x,y+h*.11*i,z,9.04,.27,10.08,i%4===0?p.lamp:rust)
  }
 }
 function railing(x,z,X,Z,n){
  for(let j=0;j<n;j++){
   const dx=(X-x)/n,dz=(Z-z)/n,a=x+dx*j,c=z+dz*j,y=altitude(a,c);
   b.beam(a,y+.86,c,a+dx,altitude(a+dx,c+dz)+.86,c+dz,.17,iron)
    .box(a,y+.39,c,.22,1.17,.22,trim);
   if(j%3===0)l.box(a,y+1,c,.24,.14,.24,p.lamp)
  }
 }
 for(let x of [-54.6,54.6])railing(x,-135.6,x,21.6,53);
 for(let z of [-135.6,21.6])railing(-54.6,z,54.6,z,37);
 for(let i=0;i<(k===2?98:24);i++){
  const x=range(-52,52),z=range(-133,19),y=altitude(x,z);
  if(!freeSpot(x,z,2)||field.points.some(([a,c])=>hypot(a-x,c-z)<6)||field.caches.some(([a,c])=>hypot(a-x,c-z)<4)||field.roads.some(road=>road.some(([a,c],j)=>{
   if(!j)return false;const dx=road[j-1][0]-a,dz=road[j-1][1]-c,t=clamp(((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz),0,1);
   return hypot(x-a-t*dx,z-c-t*dz)<7
  })))continue;
  if(k===2&&i%3){
   let h=range(3,9);b.path(iron,[[x,y-.5,z,.28],[x,y+h,z,.07]],6);
   for(let j=0;j<4;j++){
    const w=h*(.25-.04*j),Y=y+h*(.22+j*.18);
    b.form(j%2?'#203347':'#243f50',[[Y,w,w,x,z],[Y+.29*h,.02,.02,x,z]],8,.15)
   }
   solid(x,z,.44,.44,y+h)
  }else{
   const r=range(.65,2);solid(x,z,1.8*r,r*1.54,y+r);
   b.form(trim,[[y-.51,r,r,x,z],[y+r*.69,.86*r,.63*r,x,z],[y+r,.47*r,.53*r,x+.21,z]],7)
  }
 }
 for(const [x,z] of field.caches.concat(field.points)){
  const y=altitude(x,z),m=group(region,x,y,z),box=new Batch();
  box.box(0,.42,0,1.57,.83,1.12,iron).box(0,.79,0,1.67,.18,1.16,'#16826c');
  for(let s of [-1,1])box.box(0,.43,.575*s,.22,.52,.05,'#97ffe4').box(0,.43,.575*s,.63,.18,.05,'#97ffe4');
  box.make(m,0,0,0,lit);glow(m,0,1,0,3,0x21ffe3);supply.push({x,z,m,major:field.points.some(p=>p[0]===x&&p[1]===z)})
 }
 for(const [i,[x,z,name]] of field.points.entries()){
  const y=altitude(x,z);
  sign('DEPOT  0'+(i+1),'SUPPLIES',4.4,1.12,x,y+3,z-.6);
  for(let s of [-1,1]){
   b.box(x+s*2,y+1.22,z-.6,.17,3.85,.17,iron);solid(x+s*2,z-.6,.17,.17,y+3)
  }
 }
 // Roadside signals, steel brackets and hanging cables.
 for(let s of [-1,1]){
  const x=s*7.8;
  for(let z of [3,-23]){
   if(!freeSpot(x,z,1))continue;
   const y=altitude(x,z);
   b.box(x,y+3,z,.19,7,.19,iron).beam(x,y+6,z,x-s*2.25,y+6.9,z,.17,trim).box(x-s*2.48,y+6.87,z,1.72,.17,.46,iron);
   l.box(x-s*2.48,y+6.77,z,1.43,.05,.42,p.lamp);glow(region,x-s*2.48,y+6.72,z,2.3,p.light);
   solid(x,z,.21,.21,y+6.5)
  }
 }
 for(let i=0;i<1900;i++){
  const x=range(-54,54),z=range(-134,19),s=range(.037,.29);
  b.box(x,altitude(x,z)+.021,z,s,.069,s*.58,pick([iron,trim,line,rust]),0,rnd()*PI)
 }
 b.make(region);l.make(region,0,0,0,lit);
 surface(k);initField()
}
const depots=[[-6.3,8.94,'罗工 · 改枪'],[2.52,4.2,'阿隼 · 外出'],[9.8,9,'老梁 · 城防'],[-10,13.2,'阿棠 · 医务'],[10,13.2,'孟叔 · 回收'],[-2.74,4.1,'小严 · 哨塔']];
let built='';
const campState=()=>[save.fort,save.med,save.scrap,save.sentry,save.mount].join(',');

function buildCamp(){
 built=campState();
 if(region){
  region.traverse(a=>{if(a.geometry&&a.geometry!==plane)a.geometry.dispose();
   if(a.isMesh&&![mat,lit,shade,warm].includes(a.material)){a.material.map?.dispose();a.material.dispose()}
  });scene.remove(region)
 }
 biome=3;region=group(scene);lamps=[];solids=[];supply=[];
 scene.fog=new T.FogExp2(0xb85341,.015);
 hemi.color.set(0xffebdc);hemi.intensity=1.58;sun.color.set(0xffd599);sky(0);
 field={roads:[[[0,28],[0,-154]],[[-70,-39],[70,-39]]],cars:[]};
 const b=new Sculpt(),l=new Batch(),metal='#33343c',steel='#5e575b',dark='#181924',tan='#c78841',red='#973927',litUp='#ffc76b';
 for(let j=-9;j<=9;j++){
  const x=j*4;
  b.box(x,2,-.08,3.98,4.55,2.16,steel).box(x,4.26,0,4,.26,2.79,metal);
  for(let s of [-1,1]){
   b.box(x+1.82,2,s*1.12,.42,4.7,.34,metal)
    .box(x,4.46,s*1.25,3.99,.19,.31,tan);
   for(let i=0;i<5;i++)b.box(x-1.59+i*.78,3.11,s*1.09,.42,.68,.12,dark,.35);
   if(j%2===0){l.box(x,3.67,s*1.16,1.43,.11,.14,litUp);glow(region,x,3.5,s*1.41,2.3)}
  }
 }
 for(let s of [-1,1]){
  const x=s*17;
  b.box(x,4,1,5,9,5,metal).box(x,8,1,6,1.23,6,steel).box(x,9.79,1,6.44,.31,6.44,dark);
  l.box(x,9.1,1,5.54,1.14,5.54,litUp);
  for(let j=-2;j<=2;j++)for(let r of [-1,1])b.box(x+j,9,1+2.85*r,.17,1.51,.16,metal)
  b.box(x,12,1,.12,7,.12,dark).box(x+.81,14,1,1.62,1.26,.11,red)
  l.box(x,15.6,1,.24,.24,.24,'#ff4432');glow(region,x,15.6,1,2,0xff2918);
  for(let j=0;j<4;j++){
   const z=9+j*6;
   b.box(s*17,2.25,z,4,5.33,5.94,steel).box(s*17,5,z,5,.6,6,metal);
   for(let a=0;a<4;a++)l.box(s*14.97,3,z+a*1.21-2.1,.08,1.58,.87,litUp)
  }
  for(let j=0;j<5;j++){
   let x=s*(32+range(0,5)),z=-6-j*14,h=range(5,18);
   b.box(x,h/2,z,7,h,9,steel).box(x,h,z,8,.73,10,metal);
   for(let a=0;a<h-2;a+=2.6)l.box(x,a+1.31,z,7.07,.36,9.09,litUp)
  }
 }
 b.box(0,3.6,25,34,7.5,3,metal);
 sign('REFUGE  07','SURVIVOR    COMMAND',6.8,1.55,0,4.64,1.36);
 for(let i of [0,2]){
  const x=depots[i][0],z=5.5;
  solid(x,z,6,4,4);
  b.box(x,1.89,z,6,3.88,4,i?metal:red).box(x,3.72,z,6.72,.34,5.4,dark)
   .box(x,1.46,z+2.02,5.32,2.73,.24,dark).box(x,.51,z+2.42,5.65,1,1,steel)
   .box(x,1.03,z+2.4,5.76,.14,1.12,tan);
  for(let a=-2;a<=2;a++){
   b.box(x+a,1.39,z+2.27,.84,.62,.57,i?red:metal);
   l.box(x+a,1.44,z+2.57,.39,.12,.05,i?litUp:'#88efdc')
  }
  sign(i?'ARMORY':'WORKSHOP','07     //     SUPPLY',4.71,1.14,x,3.22,z+2.78);
  l.box(x,2.68,z+2.64,4.87,.14,.21,litUp);glow(region,x,2.5,z+2.79,2.7)
 }
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){
   const x=s*(11.8+i*.66),z=14+i*.91;
   b.box(x,.7,z,1.42,1.4,1.4,steel).box(x,.77,z,1.45,.24,1.43,metal);
   solid(x,z,1.42,1.4,1.4)
  }
  for(let j=-10;j<10;j++){
   let y=a=>8.6-3.3*(1-a*a/100);
   b.beam(j*1.7,y(j),9+s*4,(j+1)*1.7,y(j+1),9+s*4,.044,dark);
   if(j%2===0){l.box(j*1.7,y(j)-.11,9+s*4,.19,.25,.19,litUp);glow(region,j*1.7,y(j)-.1,9+s*4,1.4)}
  }
 }
 // Relief crew at the counter and by the radio.
 for(let [j,[x,z]] of depots.entries()){
  const uniform=['#986046','#345465','#636b34','#d9d4c4','#905033','#394056'][j];

  b.form(uniform,[[.74,.24,.18,x,z],[1.26,.32,.2,x,z],[1.49,.22,.17,x,z]],9)
   .orb(x,1.61,z,.167,.204,.178,'#ac7856').orb(x,1.743,z,.219,.133,.224,j===3?'#f1e5da':j===0?'#c87a20':metal)
   .box(x,1.62,z+.158,.3,.087,.076,dark).box(x,1.17,z+.212,.4,.062,.052,tan)
   .box(x,1.30,z+.23,.22,.19,.059,uniform).box(x,1.35,z+.266,.17,.025,.015,j===3?red:tan);
  if(j===3)l.box(x,1.78,z+.225,.067,.135,.023,red).box(x,1.78,z+.23,.129,.042,.02,red);
  for(let s of [-1,1]){
   b.path(metal,[[x+s*.124,.02,z,.105],[x+s*.095,.84,z,.121]],7)
    .path(steel,[[x+s*.27,1.34,z,.108],[x+s*.34,1.01,z,.097],[x+s*.114,1.09,z+.31,.084]],7)
  }
  solid(x,z,.6,.56,1.83)
 }

 for(let j=0;j<2;j++){
  const x=j?10:-10,z=11.54,n=j?save.scrap:save.med;
  b.box(x,.39,z,3.19,.82,1.2,metal).box(x,.87,z,3.43,.19,1.23,tan);
  for(let i=0;i<4;i++)b.box(x-1.21+i*.77,1.11,z,.62,.42,.71,i%2?steel:j?tan:'#9b4a41');
  solid(x,z,3.4,1.3,1.4);
  for(let i=0;i<n;i++){
   const h=1.64+i*.47;
   b.box(x,h,z-.29,3.32,.47,.47,j?steel:'#d6d8ba');
   for(let a of [-1,0,1])l.box(x+a,h,z-.04,.5,.12,.03,j?litUp:'#55efb4')
  }
  if(n>0){
   b.box(x,3.36,z,3.91,.21,2.23,j?tan:maroon);
   for(let s of [-1,1])b.box(x+s*1.54,1.68,z,.11,3.31,.14,metal)
  }
 }
 for(let i=0;i<save.fort;i++){
  for(let j=-7;j<=7;j++)b.box(j*2,.22+i*.55,1.25,1.91,.52,.13,i%2?metal:steel);
 }
 for(let i=0;i<save.sentry;i++){
  const x=[-12,12,-5,5][i];
  b.box(x,5,0,1.1,1.52,1.43,metal).box(x,5.94,0,1.67,.74,1.53,steel)
   .box(x,6,-1.3,.33,.33,2.6,metal);
  l.box(x,6.42,0,.36,.26,.36,'#63ffb8')
 }
 for(let i=0;i<save.mount;i++)l.box(-1.3+i*.52,3.54,1.21,.31,.23,.21,litUp);
 b.box(0,.64,3,3.7,1.28,1.53,steel).box(0,1.44,3,1.52,1.13,.64,dark);
 l.box(0,1.56,3.35,1.33,.72,.04,'#4dffd6');solid(0,3,3.72,1.54,1.89);
 for(let s of [-1,1])for(let a=0;a<4;a++){
  const x=s*(25+a*.8),z=-10-a*12;
  b.box(x,.94,z,4.67,1.92,7.63,metal);
  for(let j=0;j<7;j++)b.box(x,1,z-3.3+j*1.1,4.89,2.12,.19,steel);
  lamps.push(glow(region,x,2.48,z,5,0xff7220,.8));
  for(let i=0;i<17;i++)l.box(x+range(-1,1),2.34,z+range(-2,2),.34,range(.61,2.71),.39,i%2?litUp:'#ff6826',range(-.37,.34))
 }
 for(let i=0;i<30;i++){
  const x=range(-43,43),z=-range(59,88),h=range(7,30);
  b.box(x,h/2,z,7,h,7,pick([steel,dark,metal])).box(x,h,z,.27,9,.24,metal)
 }
 b.make(region);l.make(region,0,0,0,lit);surface(0)
}
