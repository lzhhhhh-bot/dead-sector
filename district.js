'use strict';
const palettes=[
 {haze:0xbd6854,roof:'#240f26',sun:'#ff7143',sky:'#ffd682',light:0xff6a36,wall:'#625864',side:'#2b2c38',lamp:'#ffda89',id:'EAST   //   BLOCK'},
 {haze:0x963c22,roof:'#0d1019',sun:'#502425',sky:'#ff953a',light:0xff441c,wall:'#514446',side:'#331d24',lamp:'#ff7517',id:'KILN   //   CORE'},
 {haze:0x416881,roof:'#0a0b26',sun:'#334570',sky:'#79e5ec',light:0x00cdff,wall:'#3c475f',side:'#18203a',lamp:'#46efff',id:'RELAY   //   LAB'},
 {haze:0x437e83,roof:'#0e2335',sun:'#356470',sky:'#ffdaa2',light:0xffae45,wall:'#405562',side:'#223449',lamp:'#ffd06a',id:'PIER   //   12'},
 {haze:0x70586a,roof:'#130f23',sun:'#683f5a',sky:'#f6c9b2',light:0x97f5ff,wall:'#686070',side:'#372e44',lamp:'#b0f0ee',id:'TRIAGE'}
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
 cars:[[-27,-44,0],[25,-73,1]],caches:[[29,-14],[-44,-67],[39,-89],[-35,-114]]},
 // Twin quays. The wide centre line can be crossed at all three crane gantries.
 {points:[[33,-30,'货运吊桥'],[-34,-76,'集装箱站'],[23,-118,'十二号泊位']],
 roads:[[[0,23],[0,-34],[7,-58],[7,-91],[-5,-114],[-5,-137]],[[36,20],[36,-126]],[[-33,21],[-33,-126]],[[-50,-29],[50,-29]],[[-50,-74],[50,-74]],[[-50,-118],[50,-118]]],
 blocks:[[-20,-6,11,19,7],[-46,-48,9,21,10],[-16,-94,16,17,8],[18,-130,11,8,5]],
 crates:[[12,-9,1],[19,-9,0],[21,-21,2],[-18,-23,2],[-43,-15,1],[-11,-42,0],[-18,-42,1],[-20,-54,2],[-9,-62,1],[24,-45,2],[26,-63,0],[19,-63,1],[45,-51,0],[-19,-81,0],[-39,-89,1],[19,-86,1],[26,-86,0],[22,-101,2],[-43,-104,2],[10,-112,0],[-33,-128,1]],
 cars:[[-9,-18,1],[14,-35,0],[34,-84,1],[-29,-98,0]],caches:[[-33,-15],[7,-53],[42,-107],[-29,-115]]},
 // Two tent courts split by a central emergency ward, with perimeter escape lanes.
 {points:[[-22,-36,'临时分诊'],[20,-75,'负压急救站'],[-4,-115,'撤离停机坪']],
 roads:[[[0,22],[0,-8],[-21,-23],[-21,-78],[-40,-101],[-40,-133]],[[0,-8],[20,-23],[20,-81],[-4,-115],[-4,-139]],[[-53,-36],[54,-36]],[[-53,-76],[54,-76]],[[40,-10],[40,-115],[-44,-115]],[[-41,17],[-41,-70]]],
 blocks:[[-21,6,16,15,11],[23,7,14,14,8],[-48,-21,8,14,14],[48,-50,8,14,13],[0,-55,22,23,18],[-48,-83,8,22,13],[-20,-128,17,8,12],[26,-128,19,8,15]],
 tents:[[-29,-20,10,11],[0,-21,14,13],[30,-21,11,13],[-32,-49,10,11],[-32,-64,10,11],[30,-51,11,14],[31,-66,10,8],[-7,-87,11,10],[10,-88,10,11],[26,-101,11,13],[-20,-105,10,9]],
 crates:[[11,-12,2],[-11,-30,1],[-14,-40,2],[31,-35,2],[15,-59,0],[7,-71,2],[-25,-85,0],[32,-90,2],[13,-109,2]],
 cars:[[-9,-9,1],[14,-32,1],[-13,-70,0],[-46,-65,0],[-18,-92,1],[33,-110,0]],caches:[[39,-23],[-39,-58],[36,-85],[-40,-121]]}
];
let solids=[],supply=[],field;
const ramp=(t,a,b)=>{let q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q)};
function altitude(x,z){
 if(biome===5)return 0;
 const t=-z;
 const ridge=5.5*(1-ramp(t,0,22));
 if(biome===0)return ridge+4.1*ramp(x,1,23)*ramp(t,35,58)+3.4*ramp(t,83,105);
 if(biome===1)return ridge+5.7*ramp(-x,4,29)*ramp(t,26,63)+3.8*ramp(t,86,111)-2.9*ramp(x,7,30)*ramp(t,37,64)*(1-ramp(t,81,98));
 if(biome===3)return 1.25+3.15*(1-ramp(t,0,24))+2.8*ramp(-x,6,31)+2.4*ramp(t,80,109);
 if(biome===4)return 1.5+3.2*ramp(t,28,47)+3.4*ramp(t,79,103)+1.8*ramp(x,3,25)*(1-ramp(t,72,100));
 return ridge+6*ramp(-x,3,28)+6.5*ramp(t,32,58)+9*ramp(t,78,112)+1.3*sin(x*.12+t*.065)+.75*cos(t*.21)
}
const limits={west:-54,east:54,north:-135,south:21};
function solid(x,z,w,d,h,low=-20){solids.push({x,z,w:w/2,d:d/2,h,low})}
function freeSpot(x,z,r=.48){
 if(x<limits.west||x>limits.east||z<limits.north||z>limits.south)return false;
 for(let b of solids)if(abs(b.x-x)<b.w+r&&abs(b.z-z)<b.d+r)return false;
 return true
}
function slide(o,r,feet=-Infinity){
 o.x=clamp(o.x,limits.west,limits.east);o.z=clamp(o.z,limits.north,limits.south);
 for(const b of solids){
  if(b.h<=feet+.015)continue;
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
 // A player on a crate is inside its footprint at ground level. Route the
 // crowd to the first walkable perimeter instead of dropping the whole field.
 for(let r=1;!count&&r<=6;r++){
  for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   const x=Math.round(px)+dx,z=Math.round(pz)+dz;
   if(max(abs(dx),abs(dz))!==r||x< -54||x>54||z< -135||z>21)continue;
   const j=cell(x,z);
   if(!navWalls[j]){navCost[j]=0;fifo[count++]=j}
  }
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
 const bg=['#534449','#493636','#8899ac','#4e6567','#4b434b'][k],sand=['#594c4c','#734737','#bfcbce','#7c9694','#827878'][k];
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
 const lane=k===4?8.5:12;
 const asphalt=['#3c3941','#3c3941','#3c475a','#314957','#483f4c'][k];
 for(const road of field.roads)stripe(road,lane+3.5,'#1c182186');
 for(const road of field.roads){
  stripe(road,lane+2.3,k===2?'#495468':'#49434a');stripe(road,lane+.4,k===2?'#9397a1':'#76686b');
  stripe(road,lane,asphalt);stripe(road,.28,k===2?'#a0c9cd':k===4?'#cbccc2':'#b98c4f',[3.2,2.3])
 }
 c.setLineDash([]);
 if(k===3){
  // Shallow tidal water over the low basin. Leave markings visible beneath it.
  for(let j=0;j<195;j++){
   const z=-76+j*.24,x=-4+sin(z*.54)*2+sin(z*.15)*5,w=57-x;
   c.fillStyle='#20899585';c.fillRect(x,z,w,.27);
   for(let n=0;n<6;n++){
    c.fillStyle=n%3?'#9fefe844':'#10354277';
    c.fillRect(x+range(0,w-5),z,range(.35,4.6),.13)
   }
  }
  for(let x of [-35.8,-30.2,33.2,38.8]){
   stripe([[x,21],[x,-136]],.63,'#192c34');stripe([[x,21],[x,-136]],.22,'#a6b6b2')
  }
  for(let x of [-51,51])for(let z=-135;z<22;z+=2.3)stripe([[x,z],[x+2,z+.94]],1.2,'#e39939');
  for(let i=0;i<85;i++){
   const x=range(-50,50),z=range(-135,19);
   c.fillStyle='#73b8bb40';
   for(let r=0;r<8;r++)c.fillRect(x+range(-2,1),z+range(-1,1),range(1,5),range(.09,.8))
  }
 }
 if(k===4){
  c.fillStyle='#cbc4ab';
  for(let z of [-10,-36,-75])for(let x of [-20,20])for(let j=-3;j<=3;j++)c.fillRect(x+j-.25,z+4,.55,2);
  c.beginPath();c.arc(-4,-115,8.8,0,TAU);c.lineWidth=.48;c.strokeStyle='#df9d57';c.stroke();
  for(let x of [-7,-2])c.fillRect(x,-119,1.05,8);
  c.fillRect(-6,-115.5,4,1);
  for(let i=0;i<80;i++){
   const x=range(-45,45),z=range(-129,16);
   c.fillStyle='#501323aa';
   for(let r=0;r<18;r++)c.fillRect(x+range(-.4,.4),z+range(-.8,.8),range(.07,.48),range(.08,.54))
  }
 }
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
  const x=a.getX(i),z=a.getZ(i)-56;a.setZ(i,z);a.setY(i,k===3&&(x>55||z< -136)?-1.4:altitude(x,z))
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
 c.fillStyle=(palettes[biome]||palettes[0]).lamp;c.font='900 69px Arial';c.textAlign='center';c.fillText(label,256,74,464);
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
 scene.fog=new T.FogExp2(p.haze,[.016,.018,.014,.012,.017][k]);
 sun.color.set([0xffd59d,0xffd59d,0xbce0ff,0xffe8c2,0xffd1bc][k]);hemi.color.set([0xffebdc,0xffebdc,0xbadaff,0xbadfe7,0xe1ccf9][k]);hemi.intensity=1.6;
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
  const ambulance=k===4&&(x===-9||x===-13||x===-18);
  solid(x,z,w,d,y+(ambulance?2.4:1.76));
  const panel=(a,h,c,u,v,t,col,litUp=false)=>(litUp?l:b).box(x+(turn?c:a),y+h,z+(turn?a:c),turn?t:u,v,turn?u:t,col);
  panel(0,.67,0,4.9,.9,2.05,ambulance?'#cecbc0':maroon);
  panel(0,.41,0,5,.29,2.11,iron);panel(-.3,1.34,0,2.82,.72,1.95,black);
  panel(-.32,1.76,0,2.96,.18,2.08,trim);
  for(let s of [-1,1]){
   for(let a of [-1.5,-.35,1])panel(a,1.36,s,.12,.78,.11,trim);
   panel(0,.87,s*1.034,4.6,.17,.08,ambulance?'#c02837':hazard);
   for(let a of [-1.58,1.58]){
    panel(a,.36,s*1.04,.75,.81,.2,black);panel(a,.37,s*1.16,.39,.43,.04,trim)
   }
   panel(2.45,.91,s*.66,.061,.21,.49,'#ffd97b',true)
  }
  if(ambulance){
   panel(-1.02,1.73,0,2.89,1.35,2.1,'#d8d5c1');
   for(let s of [-1,1]){
    for(const [a,h] of [[.95,.3],[.3,.95]]){
     panel(-1.11,1.74,s*1.057,a,h,.05,'#f32941',true);
     panel(-2.49,1.74,s*.53,.06,h*.82,a*.82,'#e63747',true)
    }
    panel(.74,1.94,s*.51,.38,.23,.71,s<0?'#41cdff':'#fd2739',true);
    panel(-2.5,.78,s*.89,.05,.37,.18,'#f63239',true)
   }
  }else flare(x+(turn?0:1.78),y+1.08,z+(turn?1.78:0))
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

 if(k===3){
  const paint='#bf5426',night='#263a4b',sea='#164954';
  // Broken quayside. The sea, hulls and cargo stay outside the walkable pier.
  b.box(74,-.38,-65,38,.7,191,sea).box(0,-.38,-153,112,.7,33,sea);
  for(let i=0;i<430;i++){
   const x=range(56,87),z=range(-135,18);
   l.box(x,.015,z,range(.09,.29),.018,range(.45,3.4),pick(['#4a8a92','#327184','#7d9b96']))
  }
  for(let [x,z] of [[68,-21],[69,-104]]){
   const hull=(y,h,w,d,t)=>b.box(x,y,z,w,h,d,t);
   hull(.56,2.4,16,67,rust);hull(4.1,5.3,16.7,67,night);hull(6.9,.49,17,67,line);
   b.box(x,9,z+21,15,4.3,15,line).box(x,13,z+21,11,6,11,'#c6ad86')
    .box(x,15,z+21,15,1,13,iron).box(x,16,z+21,13,1.2,12,line);
   for(let j=-3;j<=3;j++)l.box(x-7.62,15,z+21+1.6*j,.08,.66,1.18,p.lamp);
   b.box(x,19,z+21,.35,7,.35,iron).box(x,20,z+21,4,.12,.2,iron);
   l.box(x,22.7,z+21,.42,.51,.42,'#ff301c');
   for(let j=-4;j<=4;j++){
    const tier=1+abs(j)%3;
    for(let i=0;i<tier;i++){
     const c=['#286477','#974036','#835933','#24344a'][(j+4+i)%4];
     b.box(x,8.7+3*i,z-8+j*5.2,14.6,2.96,5,c);
     for(let n=0;n<9;n++)b.box(x-7.34,8.7+3*i,z-10.11+j*5.2+n*.52,.17,2.92,.14,night)
    }
   }
   for(let j=-12;j<=12;j++)l.box(x-8.4,5.1,z+j*2.5,.08,.4,.8,p.lamp)
  }
  // Five-part lattice truss on two posts with a hanging hoist; clear underneath.
  function gantry(x,z,y){
   for(let s of [-1,1]){
    const a=x+s*13.5;
    solid(a,z,2.3,3.3,y+1.8);
    b.box(a,y*.5-1,z,1.76,y+2,2.66,paint);
    for(let d of [-1,1]){
     b.box(a+d*.95,y*.5,z, .21,y,3.28,iron);
     b.beam(a,y-6,z,a-d*4,y,z,.58,paint)
    }
    for(let i=0;i<4;i++)l.box(a,altitude(a,z)+.5+i*.48,z+1.39,1.46,.21,.11,hazard,s*.18);
    glow(region,a,y+2,z,2,0xff4220);
    l.box(a,y+2,z,.28,.41,.28,'#fa2b15')
   }
   for(let d of [-1,1]){
    b.box(x,y,z+d,33,.46,.46,paint).box(x,y+2,z+d,33,.45,.44,paint);
    for(let j=-8;j<8;j++)b.beam(x+j*2,y,z+d,x+j*2+2,y+2,z+d,.29,paint)
   }
   b.box(x+9,y-1.4,z,3.2,2.9,3.7,night);
   l.box(x+9,y-1,z+1.9,2.7,.78,.08,p.lamp);
   for(let j of [-1,1])b.box(x-5+j*.49,y-2.8,z,.08,5.5,.1,iron);
   b.box(x-5,y-5.5,z,1.64,.82,.87,hazard);
   b.path(iron,[[x-5,y-5.7,z,.13],[x-5,y-6.5,z,.17],[x-4.64,y-6.81,z,.14],[x-4.27,y-6.58,z,.11],[x-4.24,y-6.39,z,.07]]);
   sign('PIER  12','OVERHEAD    LOAD',6.1,1.54,x,y+1,z+1.38)
  }
  gantry(0,-24,14);gantry(26,-73,15);gantry(-23,-108,19);
  for(let z of [-12,-61,-93,-128]){
   const x=49;
   solid(x,z,3,3,21);
   b.box(x,9,z,3,25,3,iron).box(x,18,z,5,4,4,paint).box(x,26,z,.58,15,.76,paint);
   l.box(x,18,z+2.04,4.7,1.17,.12,p.lamp);
   b.beam(x,33,z,x+17,19,z,.14,iron).beam(x,33,z,x-6,19,z,.14,iron);
   for(let s of [-1,1]){
    b.box(x+6,19+s*.75,z,27,.32,.59,paint);
    for(let j=0;j<17;j++)b.beam(x-7+j*1.52,18.29,z,x-6+j*1.52,19.7,z,.19,paint)
   }
   b.beam(x+17,19,z,x+17,14,z,.08,black);
   l.box(x,33.55,z,.36,.41,.38,'#ff5524')
  }
  // Clearance at the central supply point takes precedence over random piles.
  for(let [center,z,h] of [[-18,-42,2],[19,-9,1],[19,-63,2],[26,-86,1],[-39,-89,2]]){
   const y=altitude(center,z)+2.7;
   for(let i=0;i<h;i++){
    b.box(center,y+1.37+i*2.75,z,6.44,2.71,2.65,i?night:paint);
    for(let j=-3;j<=3;j++)b.box(center+j*.92,y+1.37+i*2.75,z,.1,2.71,2.72,iron)
   }
   solids.find(q=>q.x===center&&q.z===z).h=y+h*2.75
  }
 }
 if(k===4){
  const tarp='#77867a',chalk='#cfcdad',signal='#ef3842',blue='#66f5ff';
  function clinic(x,y,z,r){
   l.box(x,y,z,r,r*.31,.08,signal).box(x,y,z,r*.31,r,.08,signal)
  }
  // Emergency parking canopies and the inpatient wing's illuminated cross.
  for(let [x,z,w,d,h] of field.blocks){
   const y=altitude(x,z),front=z+d/2;
   b.box(x,y+h+1.57,front-.6,3.14,3.14,.55,iron);
   clinic(x,y+h+1.57,front-.29,2.65);
   for(let s of [-1,1])b.box(x+s*1.07,y+h+.36,front-.6,.34,1.68,.34,iron);
   if(x===0){
    sign('EMERGENCY','WARD   04    //    LOCKDOWN',10,2.5,x,y+5,front+.45);
    for(let s of [-1,1]){
     b.box(x+s*8.8,y+8.6,front+.25,2.22,17.51,.52,iron);
     l.box(x+s*8.8,y+8.6,front+.56,.22,17.44,.11,blue);
     clinic(x+s*5.7,y+10.6,front+.44,2.9)
    }
    for(let i=-1;i<=1;i++)l.box(i*4.5,y+3,front+.42,3.71,.18,.12,blue);
    glow(region,x,y+h+1.65,front,7,0xff2244,.59)
   }
  }
  for(let [index,[x,z,w,d]] of field.tents.entries()){
   const y=altitude(x,z),eave=y+2.64,col=index%3===0?chalk:tarp;
   solid(x,z,w,d,y+4.73);
   b.box(x,y+.61,z,w,4,d,col).box(x,y+.3,z,w+.12,.52,d+.1,iron);
   const incline=Math.atan2(2.1,w*.5);
   for(let s of [-1,1]){
    const front=z+s*d*.5;
    b.box(x+s*w*.25,eave+1,z,hypot(w*.5,2.1)+.17,.19,d+.08,col,-s*incline);
    for(let n=0;n<=5;n++){
     const f=z+d*(n/5-.5);
     b.box(x+s*w*.5,y+.66,f,.15,4,.15,iron)
      .beam(x,eave+2.12,f,x+s*w*.5,eave,f,.15,iron)
    }
    b.box(x,y+1.21,front,3.34,2.55,.12,iron);
    for(let j of [-1,1]){
     l.box(x,y+1.17,front+s*.24,3.08,.12,.04,'#f9b144',j*.38);
     b.box(x+j*1.21,y+1.19,front+s*.11,.88,2.35,.12,'#9eab8d',j*.08)
      .box(x+j*2.3,y+1.57,front+s*.12,1.03,.88,.18,'#354753');
     l.box(x+j*2.3,y+1.57,front+s*.22,.83,.6,.05,index%2?p.lamp:'#fc9570');
     const a=[x,eave+2.03,front],c=[x+w*.5*j,eave-.05,front],v=[x,eave-.05,front];
     if(s*j===1)b.tri(a,v,c,col);else b.tri(a,c,v,col)
    }
    clinic(x,y+3.3,front+s*.15,1.22);
    l.box(x,y+2.61,front+s*.18,3.1,.14,.09,index%2?blue:hazard);
    for(let n=-1;n<=1;n++)b.box(x+s*w*.5,y+1.5,z+d*.24*n,.15,.88,1.63,iron);
   }
   b.box(x,eave+2.11,z,.17,.14,d+.31,iron)
  }
  // Blood-red canvas quarantine gates frame open routes into the two courts.
  for(let [x,z] of [[0,-6],[-21,-58],[20,-44],[-5,-99]]){
   const y=altitude(x,z)+5.75;
   for(let s of [-1,1]){
    const a=x+s*5.8;
    solid(a,z,.54,.86,y);
    b.box(a,y-4,z,.54,8,.86,iron);
    for(let i=0;i<5;i++)l.box(a,y-i*.75,z+.44,.48,.22,.065,hazard,.25*s);
    l.box(a,y+.92,z,.38,.53,.38,signal);glow(region,a,y+.92,z,3.51,0xff2642)
   }
   b.box(x,y,z,12.5,1.18,.86,'#922b36');
   sign('QUARANTINE','RESTRICTED    ACCESS',6.8,1.68,x,y,z+.55);
   clinic(x-4.48,y,z+.5,1);clinic(x+4.48,y,z+.5,1)
  }
  for(let j=0;j<12;j++){
   const a=j*TAU/12;
   const x=-4+cos(a)*8.75,z=-115+sin(a)*8.75;
   l.box(x,altitude(x,z)+.064,z,.34,.16,.34,blue)
  }
 }

 // Outlying silhouettes and a low, visible edge overlooking the surrounding district.
 for(let j=0;j<115;j++){
  const s=j%2?1:-1,x=j<80?s*range(62,88):range(-66,66),z=j<80?range(-142,34):s<0?-range(146,168):range(32,47);
  if(k===3&&(x>54||z< -135))continue;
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
const depots=[[-6.3,8.94,'老罗 · 改枪'],[2.52,4.2,'阿隼 · 外出'],[9.8,9,'老梁 · 首领档案'],[-10,13.2,'阿棠 · 医务'],[10,13.2,'孟叔 · 回收'],[-2.74,4.1,'小严 · 通讯'],[4.9,12.5,'秦教官 · 训练']];
let built='';
const campState=()=>[save.med,save.scrap,save.radio].join(',');

function buildCamp(){
 built=campState();
 if(region){
  region.traverse(a=>{if(a.geometry&&a.geometry!==plane)a.geometry.dispose();
   if(a.isMesh&&![mat,lit,shade,warm].includes(a.material)){a.material.map?.dispose();a.material.dispose()}
  });scene.remove(region)
 }
 biome=5;region=group(scene);lamps=[];solids=[];supply=[];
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
  sign(i?'INTEL':'WORKSHOP','07     //     SUPPLY',4.71,1.14,x,3.22,z+2.78);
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
 crew.length=0;
 for(const [i,[x,z]] of depots.entries())survivor(i,x,z);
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
 for(let i=0;i<save.radio;i++){
  const h=4.6+i*.9;
  b.beam(-2.5,h,0,-2.5,h+1,0,.12,steel).beam(-3.2,h+.68,0,-1.8,h+.68,0,.08,metal);
  l.box(-2.5,h+1,0,.19,.23,.19,'#63ffb8')
 }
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
