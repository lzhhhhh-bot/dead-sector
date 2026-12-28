'use strict';
const stepLength=32, half=10, palettes=[
 {haze:0xbd6854,roof:'#240f26',sun:'#ff7143',sky:'#ffd682',light:0xff6a36,wall:'#625864',side:'#2b2c38',lamp:'#ffda89',id:'EAST   //   BLOCK'},
 {haze:0x963c22,roof:'#0d1019',sun:'#502425',sky:'#ff953a',light:0xff441c,wall:'#514446',side:'#331d24',lamp:'#ff7517',id:'KILN   //   CORE'},
 {haze:0x416881,roof:'#0a0b26',sun:'#334570',sky:'#79e5ec',light:0x00cdff,wall:'#3c475f',side:'#18203a',lamp:'#46efff',id:'RELAY   //   LAB'}
];
let region,gates=[],lamps=[],beacons=[],biome=0,skybox;
const hemi=new T.HemisphereLight(0xffecd8,0x9e7b81,1.65),sun=place(scene,new T.DirectionalLight(0xffc78c,2.08),7,9,-4);
scene.add(hemi);
function paintGround(k){
 const c=canvas(512,1024);
 const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(floor(x),floor(y),floor(w),floor(h))};
 rect(0,0,512,1024,['#48414b','#40363c','#293044'][k]);
 for(let y=0;y<1024;y+=128)for(let x=0;x<512;x+=128){
  rect(x,y,128,128,pick(['#a7b4be13','#16101d15','#05090e0f']));
  rect(x,y,128,2,'#13131c88');rect(x,y+2,128,1,'#e4d7b329');rect(x,y,1,128,'#15121b88')
  for(let i=0;i<4;i++)rect(x+5+i%2*116,y+6+floor(i/2)*115,3,2,'#15131fa6')
 }
 for(let s of [1,-1]){
  const x=256+s*177;
  rect(x-2,0,4,1024,k===2?'#71989d':'#c2873a')
  rect(x+s*10,0,16,1024,'#18171d')
  for(let y=0;y<1024;y+=7)rect(x+s*10,y,16,4,'#41424b')
  for(let i=0;i<95;i++)rect(x-range(-20,20),rnd()*1024,rnd()*4,rnd()*48,'#16152269')
 }
 for(let i=0;i<1024;i+=102){
  if(!k){rect(249,i,4,64,'#da9548');rect(258,i,4,64,'#da9548')}
  else {rect(172,i,168,2,'#17141faa');rect(172,i+2,168,1,'#938b8f66')}
 }
 for(let y=900;y<973;y+=24)for(let i=-4;i<5;i++)rect(248+i*24,y,15,12,'#c9b99b83');
 for(let i=0;i<130;i++){
  let x=rnd()*512,y=rnd()*1024,d=range(-2,2);
  for(let j=0;j<36;j++){rect(x,y,range(1,4),2,'#080c1566');x+=d+range(-2,2);y+=range(-1,3)}
 }
 for(let i=0;i<82000;i++)rect(rnd()*512,rnd()*1024,range(1,5),range(1,3),pick(['#f9ebe511','#0000031f','#11101d2d']))
 for(let i=0;i<12;i++){
  const x=rnd()*512,y=rnd()*1024;
  for(let j=0;j<140;j++){const a=rnd()*TAU,s=rnd()**3*30;rect(x+cos(a)*s,y+sin(a)*s,range(2,6),range(1,6),'#500716bb')}
 }
 const grad=c.createLinearGradient(0,0,512,0);for(let [n,a] of [[0,.95],[.22,.12],[.62,0],[.81,.22],[1,.95]])grad.addColorStop(n,'rgba(5,6,17,'+a+')')
 rect(0,0,512,1024,grad);return tex(c)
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
 c.fillStyle=palettes[biome].lamp;c.font='900 69px Arial';c.textAlign='center';c.fillText(label,256,74,464);
 c.fillStyle='#c7ad96';c.font='bold 26px monospace';c.fillText(sub,256,110);
 const a=sheet(region,new T.MeshBasicMaterial({map:tex(c)}),x,y,z,w,h);a.rotation.y=ry;return a
}
function buildMap(k){
 if(region){
  region.traverse(a=>{if(a.geometry&&a.geometry!==plane)a.geometry.dispose();
   if(a.isMesh&&![mat,lit,shade,warm].includes(a.material)){a.material.map?.dispose();a.material.dispose()}
  });scene.remove(region)
 }
 region=group(scene);gates=[];lamps=[];beacons=[];biome=k;
 const b=new Sculpt(),l=new Batch(),p=palettes[k],iron='#242630',trim='#625d61',line='#ada092',rust='#903820';
 scene.fog=new T.FogExp2(p.haze,k===1?.043:.032);
 sun.color.set(k===2?0xa3daff:0xffbc86);hemi.color.set(k===2?0xacdbff:0xffebdc);hemi.intensity=k===1?1.29:1.6;
 sky(k);
 const floorMap=paintGround(k);floorMap.wrapT=T.RepeatWrapping;floorMap.repeat.y=4;
 sheet(region,new T.MeshBasicMaterial({map:floorMap}),0,0,-38,20,128,true);
 b.box(0,3,8.1,21,7,.8,p.side);
 for(let i=-9;i<=9;i++)b.box(i,2,7.63,.93,4,.1,iron)
 for(let side of [-1,1]){
  const x=n=>side*n;
  b.box(x(10.6),2.35,-46,1.35,5.1,111,p.wall).box(x(9.73),.17,-46,.53,.34,111,iron)
  for(let j=0;j<14;j++){
   const z=4-j*8,H=range(5.5,15);
   b.box(x(11.7),H*.5,z,3,H,7.93,p.wall).box(x(10.7),H,z,1.6,.3,8.2,iron)
   for(let r=0;r<floor((H-4)/2);r++){
    b.box(x(10),5+r*2,z,.25,1.53,7.8,p.side);
    for(let i=0;i<6;i++){
     let t=rnd();
     (t<.19?l:b).box(x(9.84),5+r*2,z-3.25+i*1.29,.095,1.14,1.08,t<.19?p.lamp:'#161822');
     b.box(x(9.76),5+r*2,z-3.25+i*1.29,.07,.088,1.11,iron)
    }
   }
   b.box(x(9.86),2,z,.24,3.6,6.21,p.side).box(x(9.68),1.63,z,.14,2.96,5.6,iron)
   for(let h=.25;h<3.19;h+=.29)b.box(x(9.58),h,z,.17,.052,5.49,'#44404b')
   for(let a of [-1,1]){
    b.box(x(9.39),2.2,z+a*3.14,.76,4.46,.46,trim).box(x(9.27),.86,z+a*3.14,.91,1.7,.66,iron);
    for(let f=0;f<3;f++)b.box(x(8.8),.34+f*.5,z+a*3.14,.06,.22,.68,'#de8c34',0,0,.4)
   }
   b.box(x(9.16),3.42,z,1.7,.23,6.46,iron)
   l.box(x(8.55),3.27,z,.24,.082,2.22,p.lamp);glow(region,x(8.41),3.17,z,2.8,p.light,.48);
   if(j%2===1)sign('0'+(j+1),'SECTOR',2.54,1.18,x(9.4),2,z,-side*PI*.5)
   if(k!==2){
    const a=x(8.9);
    for(let f=0;f<2;f++){
     b.path(f?iron:rust,[[a,4+f*.61,z+4,.27],[a,4+f*.61,z-4,.27]],9);
     b.path(trim,[[a,4+f*.61,z+1,.324],[a,4+f*.61,z+1.24,.324]],9)
    }
   }
   if(k===1){
    b.path('#4d4751',[[x(9.5),0,z,1.45],[x(9.5),.7,z,1.64],[x(9.5),4,z,1.54],[x(9.5),6.6,z,1.28]],12)
    for(let f=0;f<4;f++)l.box(x(7.91),1.4+f*.53,z,.12,.14,1.12,p.lamp)
    b.box(0,7,z,23,.5,8.2,iron).box(0,6.51,z,21,.71,.58,trim)
    l.box(x(4),6.08,z,3.3,.09,.28,p.lamp);glow(region,x(4),5.9,z,4,p.light)
   }else if(k===2){
    b.beam(x(8.62),0,z,x(7.13),7,z,.75,trim,1.37).beam(x(7.13),7,z,x(3.15),10,z,.75,iron,1.37)
    l.beam(x(8.18),.4,z,x(6.79),7,z,.09,p.lamp,.34)
    b.box(0,10,z,7,.6,1.25,iron);l.box(0,9.68,z,6,.05,.42,p.lamp)
   }else{
    b.path(iron,[[x(10.28),H-2,z,.52],[x(10.28),H+5,z,.38]],9);
    for(let f=0;f<3;f++)b.path(rust,[[x(10.28),H+f*2,z,.51],[x(10.28),H+f*2+.4,z,.48]],8)
    l.box(x(10.28),H+5.17,z,.19,.27,.19,'#ff3414');
    if(side===1&&j%2===0)for(let f=0;f<3;f++)for(let i=-6;i<6;i++){
     const a=t=>5.7+f*.48+t*t*.083;
     b.beam(i*1.65,a(i),z+f*.34,(i+1)*1.65,a(i+1),z+f*.34,.064,'#161422')
    }
   }
   if(j%2===0&&k!==1){
    for(let f=0;f<3;f++){
     let X=x(8.57),Z=z+f*.97-1;
     b.path(f?rust:iron,[[X,0,Z,.43],[X,1.23,Z,.43]],10)
     for(let y of [.13,.85,1.18])b.path(iron,[[X,y,Z,.46],[X,y+.055,Z,.46]],10)
     if(!f){
      lamps.push(glow(region,X,1.57,Z,3.6,p.light,.8));
      for(let h=0;h<12;h++)l.box(X+range(-.35,.35),1.34,Z+range(-.31,.31),.14,range(.3,1.23),.19,h%2?'#ff5d16':'#ffcc43',range(-.32,.32))
     }
    }
   }
  }
 }
 for(let i=0;i<900;i++){
  let x=range(-9,9),z=range(-98,7),s=range(.015,.17);
  b.box(x,.012,z,s,.03,s*.53,pick([iron,trim,line,rust]),0,rnd()*PI)
 }
 for(let j=1;j<=3;j++){
  const z=-j*stepLength,door=new Batch();
  for(let s of [-1,1]){
   b.box(s*6.24,2.15,z,7.48,4.3,1.12,p.side).box(s*3,2.1,z,.93,4.2,1.88,trim)
   for(let f=0;f<7;f++)b.box(s*(3.8+f*.9),2.11,z+.58,.17,4.2,.17,iron);
   for(let h=.4;h<4;h+=.63)b.box(s*3,h,z+.96,.76,.28,.072,'#efa033',s*.43);
   l.box(s*3.7,3.78,z+.77,.18,.24,.16,p.lamp);glow(region,s*3.7,3.78,z+.9,2,p.light)
   b.beam(s*2.64,3.05,z,s*1.58,4.09,z,.53,iron,1.87)
  }
  b.box(0,4.35,z,20.3,.93,1.82,iron).box(0,4.91,z,20,.22,1.03,trim);
  for(let h=0;h<2;h++)b.box(0,5.21+h*.41,z,20,.064,.13,iron);
  for(let a=-10;a<=10;a+=2)b.box(a,5.27,z,.079,.87,.079,iron)
  sign(p.id+'  0'+j,'////   QUARANTINE    +    DS-07   ////',6.4,1.31,0,4.54,z+1)
  door.box(0,1.96,0,5.12,4,.58,iron)
  for(let a=0;a<11;a++)door.box(0,.18+a*.356,.3,5.08,.31,.13,'#54505a')
  for(let a=-2;a<=2;a+=.5)door.box(a,1.46,.406,.24,.72,.09,'#ee992c',-.45);
  gates.push(door.make(region,0,0,z));
  const light=place(region,new T.Mesh(new T.BoxGeometry(3.44,.12,.1),new T.MeshBasicMaterial({color:0xff1e0e})),0,3.46,z+.47);beacons.push(light)
 }
 b.make(region);l.make(region,0,0,0,lit)
}
