'use strict';
const T=THREE,{PI,sin,cos,hypot,random:rnd,floor,abs,min,max}=Math,TAU=2*PI;
const $=id=>document.getElementById(id),clamp=(x,a,b)=>max(a,min(x,b)),pick=a=>a[floor(rnd()*a.length)],range=(a,b)=>a+(b-a)*rnd();
const group=(p,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);p.add(a);return a};
const place=(p,o,x,y,z)=>{p.add(o);o.position.set(x,y,z);return o};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const rgb=new Map(),mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),lit=new T.MeshBasicMaterial({vertexColors:true});
const unit=new T.BoxGeometry().toNonIndexed().attributes.position;
const q=new T.Quaternion(),tmp=V(),axis=V(0,1,0),rot=new T.Euler();
function color(c){if(!rgb.has(c))rgb.set(c,new T.Color(c));return rgb.get(c)}

class Batch{
 constructor(){this.pts=[];this.rgb=[]}
 box(x,y,z,w,h,d,c,rz=0,ry=0,rx=0){
  if(rz?.isQuaternion)q.copy(rz);else q.setFromEuler(rot.set(rx,ry,rz,'YXZ'));
  const col=color(c);
  for(let i=0;i<36;i++){
   tmp.fromBufferAttribute(unit,i);tmp.x*=w;tmp.y*=h;tmp.z*=d;tmp.applyQuaternion(q);
   this.pts.push(x+tmp.x,y+tmp.y,z+tmp.z);this.rgb.push(col.r,col.g,col.b)
  }
  return this
 }
 beam(x,y,z,x1,y1,z1,w,c,d=w){
  const v=V(x1-x,y1-y,z1-z),len=v.length();
  return this.box((x+x1)/2,(y+y1)/2,(z+z1)/2,w,len,d,c,q.setFromUnitVectors(axis,v.normalize()))
 }
 make(p,x=0,y=0,z=0,m=mat){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(this.pts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));geo.computeVertexNormals();
  return place(p,new T.Mesh(geo,m),x,y,z)
 }
}
function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function tex(ctx){const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.LinearMipmapLinearFilter;return t}
const plane=new T.PlaneGeometry(1,1),flatMats=new Map();
function basic(t,c=0xffffff,alpha=1,add=false){
 return new T.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:alpha,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide})
}
function sheet(p,m,x,y,z,w,h,flat=false){
 const a=place(p,new T.Mesh(plane,m),x,y,z);a.scale.set(w,h,1);if(flat)a.rotation.x=-PI/2;return a
}
function radial(power){
 const t=canvas(64),g=t.createRadialGradient(32,32,0,32,32,32);
 for(let i=0;i<=10;i++)g.addColorStop(i/10,'rgba(255,255,255,'+Math.pow(1-i/10,power)+')');
 t.fillStyle=g;t.fillRect(0,0,64,64);return tex(t)
}
const soft=radial(1.9),shade=basic(radial(.72),0x041527,.72),warm=basic(soft,0xff7221,.82,true);
function shadow(p,x,z,w,h){return sheet(p,shade,x,.018,z,w,h,true)}
function glow(p,x,y,z,s,c=0xff7a25,opacity=.7){
 const key=c+':'+opacity;
 if(!flatMats.has(key))flatMats.set(key,new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,transparent:true,color:c,opacity,depthWrite:false}));
 const a=place(p,new T.Sprite(flatMats.get(key)),x,y,z);a.scale.set(s,s,1);return a
}

class Sculpt extends Batch{
 tri(a,b,c,t){
   this.pts.push(...a,...b,...c);const col=color(t);
   for(let i=0;i<3;i++)this.rgb.push(col.r,col.g,col.b)
 }
 skin(rows,c,n=12){
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,a=rows[j-1],b=rows[j];
    const t=typeof c==='function'?c(i,j):c;
    this.tri(a[i],a[k],b[i],t);this.tri(b[i],a[k],b[k],t)
   }
   const a=rows[0],b=rows.at(-1),t=typeof c==='function'?c(0,1):c;
   for(let i=1;i<n-1;i++){this.tri(a[0],a[i+1],a[i],t);this.tri(b[0],b[i],b[i+1],t)}
   return this
 }
 form(c,rows,n=12,pleat=0){
   return this.skin(rows.map(([y,w,d,x=0,z=0],j)=>Array.from({length:n},(_,i)=>{
    const t=i*TAU/n,s=1+pleat*(i%2);
    return [x+w*s*sin(t),y+(j===0?pleat*.61*(cos(3*t)+sin(t*5)):0),z+d*s*cos(t)]
   })),c,n)
 }
 orb(x,y,z,w,h,d,c,n=10){
  return this.form(c,Array.from({length:8},(_,i)=>{let a=i*PI/7;return [y-h*cos(a),w*sin(a),d*sin(a),x,z]}),n)
 }
 path(c,points,n=6){
  let up=V(0,0,1);
  return this.skin(points.map(([x,y,z,r,h=r],i)=>{
   const prev=points[Math.max(i-1,0)],next=points[Math.min(points.length-1,i+1)],dir=V(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
   if(Math.abs(dir.dot(up))>.996)up=V(1,0,0);
   const u=V().crossVectors(dir,up).normalize();up=V().crossVectors(u,dir).normalize();
   return Array.from({length:n},(_,j)=>V(x,y,z).addScaledVector(u,r*sin(TAU*j/n)).addScaledVector(up,h*cos(TAU*j/n)).toArray())
  }),c,n)
 }
}

// Local +Z faces the target. Each rigid part shares one draw across the crowd.
const MAX=320, scene=new T.Scene(),view=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.035,155),eye=new T.PerspectiveCamera(63,1,.01,6);
function instances(geo,m,n=MAX){
 const a=new T.InstancedMesh(geo,m,n);a.count=0;a.frustumCulled=false;a.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(a);return a
}
function buildCorpse(type){
 const b=new Sculpt(),arm=new Sculpt(),leg=new Sculpt(),shine=new Sculpt();
 const suit=['#53626a','#a53129','#414044','#798338','#391d2d'][type],skin=['#a7aa90','#b1836a','#82797c','#92a561','#bf6659'][type],bone='#e4ce9b',hole='#1d1018',gut='#7c131b',red='#c3241b',plate='#343642',heavy=type===2||type===4;
 b.form(suit,[[.74,.23,.155],[.91,.18,.13,0,.04],[1.08,.16,.14],[1.28,.27,.18,0,.04],[1.39,.27,.14,0,.05],[1.45,.13,.12,0,.05]],9,.07)
 .form(skin,[[1.29,.12,.13],[1.51,.105,.11,0,.17]],7)
 .form('#24232c',[[.71,.19,.16],[.85,.22,.157]],8);
 b.box(.05,1.19,.21,.22,.31,.035,gut,-.36).box(.06,1.19,.23,.105,.21,.022,hole,.24);
 for(let i=0;i<4;i++)b.beam(-.083,1.31-i*.065,.242,.065,1.29-i*.065,.248,.023,i===2?red:bone);
 b.form(skin,[[1.39,.09,.077,.01,.21],[1.49,.149,.13,0,.21],[1.61,.164,.164,0,.2],[1.73,.126,.127,-.018,.193],[1.765,.065,.07,-.024,.191]],9);
 b.box(0,1.445,.34,.157,.124,.038,hole,.06).box(.004,1.381,.34,.125,.031,.056,skin,.07);
 for(let i=-2;i<3;i++)b.box(i*.026,1.485,.363,.019,i===0?.018:.031,.01,bone).box(i*.024,1.408,.367,.019,.019,.015,i===1?gut:bone);
 b.box(.011,1.524,.367,.038,.038,.02,hole).box(.037,1.705,.276,.071,.06,.032,gut,.32);
 for(const s of [-1,1]){
  b.box(s*.07,1.58,.35,.107,.064,.028,hole,.23*s).box(s*.086,1.616,.346,.124,.029,.04,skin,.22*s).box(s*.112,1.486,.31,.027,.105,.03,gut,.16*s);
  shine.box(s*.068,1.582,.37,.058,.026,.011,type===3?'#d4ff22':'#ff4b00',.23*s).box(s*.07,1.583,.377,.025,.017,.01,'#fff780')
  if(heavy)b.box(.28*s,1.37,.07,.27,.22,.42,plate,.24*s).box(.31*s,1.431,.281,.17,.027,.015,'#e67724',.24*s);
  if(type===4||type===1)for(let i=0;i<3;i++)b.path(bone,[[s*(.19+i*.05),1.36,-.06,.065],[s*(.38+i*.07),1.75-i*.1,-.18,.002]],4);
 }
 if(heavy)b.form(plate,[[1.625,.195,.2,0,.185],[1.72,.173,.18,0,.19],[1.79,.078,.07,0,.19]],8).box(0,1.655,.39,.19,.038,.029,'#fb8124');
 if(type===3)shine.box(0,1.455,.38,.11,.06,.014,'#baff21');
 arm.path(suit,[[0,.035,-.04,.108],[.02,-.07,.03,.105],[0,-.15,.17,.076]],7)
 .path(skin,[[0,-.14,.16,.08],[.02,-.165,.32,.07],[0,-.109,.524,.049],[0,-.096,.575,.074,.049]],7)
 .path(gut,[[0,-.117,.49,.055],[0,-.099,.535,.053]],6)
 for(let j=-2;j<=2;j++)arm.path(j===2?gut:skin,[[.025*j,-.1,.55,.019],[.036*j,-.12,.673-abs(j)*.017,.014],[.035*j,-.167,.68-abs(j)*.015,.007]],4)
 leg.form('#353440',[[-.73,.079,.084,0,-.025],[-.44,.095,.104,0,.05],[-.35,.104,.104,0,.054],[-.09,.115,.126],[.03,.09,.1]],6)
 .box(.01,-.412,.135,.125,.096,.036,gut,.15).form('#201e25',[[-.83,.098,.16,0,.037],[-.76,.102,.158,0,.045],[-.65,.082,.09,0,-.02]],6);
 if(type===0){
  b.box(-.17,1.28,.212,.068,.21,.024,'#453334',-.22).box(-.171,1.265,.236,.072,.05,.016,'#a98155');
  b.box(-.23,1.34,.175,.046,.08,.033,'#d88a31')
 }
 if(type===3){
  for(let x of [-.24,.24])b.form('#687536',[[1.33,.094,.084,x],[1.56,.125,.146,x],[1.74,.074,.064,x]],7)
 }
 const parts=[b,shine,arm,leg].map((batch,i)=>instances(batch.make(new T.Group()).geometry,i===1?lit:mat,MAX*2));
 return parts
}
const zombieParts=Array.from({length:4},(_,i)=>buildCorpse(i)),shadowCrowd=instances(plane,shade),obj=new T.Object3D(),limb=new T.Object3D(),white=color('#ffffff');
function put(a,m,c){
 if(c)a.setColorAt(a.count,c);
 a.setMatrixAt(a.count++,m)
}
function updateBatch(a){
 if(a.count){a.instanceMatrix.needsUpdate=true;if(a.instanceColor)a.instanceColor.needsUpdate=true}
}
// Reduced polygon sections for distant crowds, preserving the animated stride.
function distantBody(type){
 const b=new Sculpt(),arm=new Sculpt(),leg=new Sculpt(),eyes=new Batch();
 const cloth=['#53626a','#a53129','#414044','#798338','#391d2d'][type],skin='#a7aa90';
 b.form(cloth,[[.71,.21,.15],[1.32,.32,.18,0,.069],[1.42,.19,.11,0,.09]],6)
  .form(skin,[[1.36,.096,.1,0,.2],[1.56,.18,.16,0,.2],[1.75,.132,.12,0,.2]],6)
  .box(0,1.57,.343,.25,.08,.04,'#14141a').box(0,1.436,.34,.123,.094,.04,'#822122')
  .box(0,1.19,.24,.17,.26,.025,'#822122',.25)
 if(type===2)b.box(0,1.71,.2,.36,.14,.36,'#464450');
 for(let s of [-1,1])eyes.box(.071*s,1.58,.371,.069,.03,.02,'#ff7718');
 arm.path(cloth,[[0,.015,0,.12],[0,-.14,.28,.09]],5).path(skin,[[0,-.14,.28,.09],[0,-.08,.63,.05]],5);
 leg.form('#272635',[[-.83,.09,.11],[-.4,.087,.093,0,.06],[0,.13,.12]],5);
 return [b,eyes,arm,leg].map((a,i)=>instances(a.make(new T.Group()).geometry,i===1?lit:mat,MAX*2))
}
const farParts=[0,1,2,3].map(distantBody),allParts=zombieParts.concat(farParts);
function bodies(){
 displayBoss();
 shadowCrowd.count=0;for(const parts of allParts)for(const a of parts)a.count=0;
 for(const e of mobs){
  if(e.dead||e.type===4)continue;
  const [body,eyes,arms,legs]=((e.x-px)**2+(e.z-pz)**2>24*24&&e.type<4?farParts:zombieParts)[e.type],s=e.s,t=e.t,lean=e.hit*2.8,reach=e.swing,step=sin(t),c=e.hit>.06||e.tell>0&&sin(clock*26)>0?flashTint:e.frozen>0?color("#6aefff"):e.burn>0?color("#ff8d45"):e.tint;
  obj.position.set(e.x,e.ground+.058,e.z);obj.rotation.set(-PI/2,0,0);obj.scale.set(1.27*s,1.01*s,1);obj.updateMatrix();put(shadowCrowd,obj.matrix);
  obj.position.y=e.ground+(e.hop||0)-max(0,e.rise||0)*s*2.05+s*(.035+abs(step)*.044);obj.rotation.set(-lean,e.angle,.06*step,'YXZ');obj.scale.setScalar(s);obj.updateMatrix();
  put(body,obj.matrix,c);put(eyes,obj.matrix);
  for(const side of [-1,1]){
   limb.position.set(side*.286,1.345,.07);limb.rotation.set((.44+.36*side*step+e.phase*.16)-reach*.8,-.12*side,.13*side);
   limb.updateMatrix();put(arms,limb.matrix.premultiply(obj.matrix),c);
   limb.position.set(side*.117,.834,0);limb.rotation.set(side*step*.54,0,.06*side);limb.updateMatrix();
   put(legs,limb.matrix.premultiply(obj.matrix),c)
  }
 }
 for(const parts of allParts)for(const a of parts)updateBatch(a);updateBatch(shadowCrowd)
}
const clothes=['#ffffff','#edac9e','#8f9da9','#b6cecc','#887d87','#a88e67'].map(color);
const flashTint=new T.Color(4.5,1.5,.9),gun=group(view),gloves='#231f27',steel='#636674',black='#181921',edge='#9794a0',gold='#ffad32',maroon='#73231d';
const guns=[],flares=[];
// Worn brushed metal in local space, with nearest-neighbour scratches.
function finishGun(b,base){
 const ctx=canvas(128);
 ctx.fillStyle='#ededed';ctx.fillRect(0,0,128,128)
 for(let j=0;j<2800;j++){
  ctx.fillStyle=pick(['#50465933','#2d314333','#fff9','#caa8934f']);
  ctx.fillRect(floor(rnd()*128),floor(rnd()*128),floor(1+rnd()**4*10),1)
 }
 const map=tex(ctx);map.wrapS=map.wrapT=T.RepeatWrapping;
 const m=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true});
 const g=b.make(base,0,0,0,m).geometry,{position:a,normal:n}=g.attributes,uv=[];
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  uv.push((abs(n.getX(i))>.55?z:x)*3.4,(abs(n.getY(i))>.55?z:y)*3.4)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}
function firearm(k){
 const base=group(gun),b=new Sculpt(),l=new Batch(),paint=['#b53c1e','#97562e','#276070','#616537','#445849','#a63417','#32809a','#ac6722','#783b69','#247263'][k],w=k===1?.139:.116;
 const tube=(x,y,start,end,r,c)=>b.path(c,[[x,y,start,r],[x,y,end,r]],10)
 // forearm and articulated support hand
 b.path('#272933',[[-.42,-.33,-.31,.095],[-.315,-.242,-.55,.082],[-.159,-.11,-.72,.064]],10)
 .path(paint,[[-.407,-.311,-.345,.115],[-.31,-.232,-.55,.093],[-.262,-.2,-.59,.093]],9)
 .path(steel,[[-.263,-.204,-.592,.096],[-.244,-.189,-.612,.094]],9)
 .path(gloves,[[-.23,-.18,-.62,.079],[-.136,-.106,-.72,.08],[-.09,-.058,-.759,.077]],9)
 for(let i=0;i<4;i++){
  b.path(gloves,[[-.147,-.093,-.685-i*.039,.031],[-.135,.012,-.686-i*.039,.026],[-.08,.028,-.68-i*.039,.02]],7)
   .box(-.158,-.018,-.685-i*.039,.037,.048,.03,steel,-.21)
 }
 b.box(0,-.08,-.54,w*1.62,.18,.62,black).box(0,.018,-.63,w*2,.135,.51,steel)
 for(let i=0;i<7;i++)b.box(0,.021,-.67-i*.035,w*2+.012,.16,.019,black)
 for(let s of (k===1?[-1,1]:[0])){
  tube(s*.065,.022,-.81,-1.21,k===1?.062:.083,black)
  for(let i=0;i<4;i++)tube(s*.065,.022,-.962-i*.06,-.989-i*.06,k===1?.067:.089,i===2?paint:steel)
 }
 b.box(0,.013,-.493,2*w,.216,.39,black);
 for(let s of [-1,1]){
  b.box(w*s,.025,-.49,.018,.168,.37,paint).box(w*s,.103,-.5,.042,.042,.396,steel,-.76*s)
  for(let i=0;i<4;i++)b.box((w+.011)*s,.05,-.603+i*.04,.014,.06,.021,black,.0,.0,.35)
  for(let i=0;i<3;i++)b.box((w+.012)*s,-.023,-.39-i*.034,.016,.054,.018,gold,0,0,.52)
  for(const z of [-.66,-.33])for(const y of [.075,-.03])b.box((w+.013)*s,y,z,.02,.018,.018,edge)
  b.box(s*.068,.148,-.449,.024,.093,.098,black).box(s*.067,.185,-.45,.026,.02,.101,steel)
  l.box(s*.069,.171,-.397,.009,.02,.009,'#ff8738')
 }
 b.box(0,.116,-.7,.115,.031,.605,black);
 for(let i=0;i<16;i++)b.box(0,.136,-.49-i*.033,.119,.014,.018,i%4?steel:edge);
 b.box(0,.15,-.988,.018,.097,.029,black);l.box(0,.19,-.971,.012,.02,.006,'#ff5126');
 b.box(0,0,-.308,w*1.8,.2,.079,steel).box(0,.02,-.263,w*1.59,.134,.034,black)
 for(let i=0;i<6;i++)l.box(-.06+i*.024,.042,-.244,.015,.025,.003,k===2?'#66fbff':'#ff9c24')
 if(k===1)for(let i=0;i<4;i++){
  b.box(-.176,-.03,-.46+i*.046,.043,.138,.039,maroon).box(-.176,.042,-.46+i*.046,.044,.03,.04,gold)
 }
 if(k===2){tube(-.143,-.044,-.62,-.355,.068,steel);for(let i=0;i<6;i++)l.box(-.208,-.032,-.38-i*.04,.014,.056,.022,'#51ebff')}
 for(let i=0;i<44;i++)b.box(-w-.01,range(-.042,.087),range(-.67,-.325),.004,.005,range(.003,.022),pick([edge,maroon,black]))

 for(let s of [-1,1]){
  for(let i=0;i<5;i++)b.box((w+.012)*s,.118,-.608+i*.021,.043,.005,.011,i%2===0?black:gold,-s*.76)
  for(let z of [-.66,-.412,-.338]){
   b.box((w+.012)*s,.116,z,.024,.006,.024,black,-s*.76)
   b.box((w+.012)*s,.117,z,.011,.008,.01,edge,-s*.76)
  }
  b.box(s*.068,.145,-.39,.023,.032,.01,steel)
  b.box(s*.068,.145,-.383,.015,.016,.005,black)
  b.box(s*.068,.145,-.38,.013,.004,.002,edge,PI*.31)
  b.box(s*.102,.026,-.258,.019,.204,.018,black)
  for(let i=0;i<4;i++)b.box(s*.101,.089-i*.036,-.245,.015,.009,.015,steel)
  b.box(s*(w-.04),.127,-.546,.029,.008,.094,black)
 }
 b.box(0,.095,-.301,w*1.7,.014,.024,black)
 for(let i=0;i<6;i++)b.box(-.065+i*.026,.095,-.295,.013,.018,.026,i%2?gold:maroon)
 if(k===2){
  for(let s of [-1,1]){
   b.box(s*.143,.079,-.603,.064,.108,.382,black);
   for(let i=0;i<8;i++)l.box(s*.143,.135,-.753+i*.042,.043,.006,.015,'#47e5ff')
  }
 }else if(k===1){
  for(let s of [-1,1])b.box(s*.081,.112,-.762,.073,.056,.381,paint)
 }
 // Distinct receivers and muzzle assemblies, batched into the gun mesh.
 const light=['#ffba50','#ffac53','#41ebff','#ffc046','#aff885','#ff6923','#6defff','#ff9750','#e377f3','#62ffbc'][k];
 if(k===3){
  b.box(-.172,-.065,-.525,.186,.235,.36,paint).box(-.175,.045,-.525,.195,.037,.369,steel);
  for(let j=0;j<8;j++){
   const x=-.115-.025*j,y=.104-.003*j*j;
   tube(x,y,-.62,-.447,.016,gold);tube(x,y,-.65,-.62,.012,maroon);
   b.box(x,y,-.552,.038,.04,.033,black)
  }
  b.box(0,.199,-.604,.038,.041,.297,steel);
  for(let z of [-.726,-.487])b.box(0,.157,z,.038,.12,.033,steel)
 }else if(k===4){
  tube(0,.187,-.981,-.442,.055,black);
  for(let z of [-.95,-.854,-.65,-.515,-.446])tube(0,.187,z-.02,z,.066,z===-.515?gold:steel);
  l.box(0,.187,-.44,.069,.066,.008,light);
  tube(0,.022,-1.47,-1.2,.053,black);
  b.box(-.106,.012,-.469,.048,.145,.259,'#86422c');
  b.path(gold,[[-.133,.05,-.465,.017],[-.193,.045,-.435,.015],[-.222,.099,-.424,.027]],9)
 }else if(k===5||k===6){
  for(const s of [-1,1]){
   tube(.167*s,.02,-.748,-.366,.078,steel);
   for(let i=0;i<6;i++)tube(.167*s,.02,-.728+i*.059,-.684+i*.059,.087,i===2?edge:paint);
   tube(.167*s,.02,-.392,-.346,.059,black);
   l.box(.167*s,.02,-.342,.062,.065,.009,light);
   b.path(k===5?'#612514':'#203557',[[s*.169,-.015,-.335,.028],[s*.227,-.072,-.32,.025],[s*.236,-.19,-.492,.024]],8)
  }
  for(let i=0;i<6;i++){
   tube(0,.022,-1.201+i*.052,-1.178+i*.052,.118,paint);
   l.box(0,.119,-1.164+i*.052,.091,.018,.026,light)
  }
  if(k===5)b.path(gold,[[-.155,.061,-.701,.021],[-.144,.067,-1.174,.02],[-.091,.068,-1.231,.025]],9)
 }else if(k===7){
  tube(0,.018,-1.25,-.463,.147,black);
  for(let i=0;i<6;i++)tube(0,.018,-1.248+i*.115,-1.199+i*.115,.158,i%2?paint:steel);
  for(let j=0;j<6;j++){
   const a=j*TAU/6,x=cos(a)*.14,y=sin(a)*.14-.031;
   tube(x,y,-.684,-.378,.08,paint);tube(x,y,-.39,-.361,.068,gold);tube(x,y,-.362,-.347,.039,black)
  }
 }else if(k===8){
  b.box(-.164,.057,-.488,.102,.28,.158,steel);
  for(let j=0;j<7;j++){
   const x=-.194+j*.011;
   b.box(x,.094,-.408,.007,.198,.014,edge);
   l.box(x,.172,-.399,.007,.038,.007,light)
  }
  for(let s of [-1,1])b.box(s*.087,.061,-.98,.047,.124,.497,paint)
 }else if(k===9){
  for(let s of [-1,1]){
   b.box(s*.148,.042,-.79,.059,.132,.71,paint);
   l.box(s*.148,.114,-.79,.026,.01,.61,light)
  }
  for(let j=0;j<24;j++){
   const a=TAU*j/24;
   b.box(sin(a)*.244,.078,-.749+cos(a)*.244,.071,.022,.1,j%2?edge:steel,0,a+.35)
  }
  b.box(0,.151,-.626,.171,.056,.196,black);
  l.box(0,.183,-.626,.109,.009,.085,light)
 }
 finishGun(b,base);l.make(base,0,0,0,lit);
 const fire=group(base,0,.022,k===4?-1.49:-1.26),flame=new Sculpt();
 for(let i=0;i<10;i++){
  let a=i*TAU/10,s=range(.1,.235)
  flame.path(i%2?light:'#fff7ac',[[0,0,0,.05],[cos(a)*s,sin(a)*s,-.16,.002]],4)
 }
 flame.make(fire,0,0,0,lit);glow(fire,0,0,0,.75,parseInt(light.slice(1),16),.8);
 guns.push(base);flares.push(fire)
}
for(let i=0;i<10;i++)firearm(i)
view.add(new T.HemisphereLight(0xffefe4,0x8a88a4,1.59));place(view,new T.DirectionalLight(0xffe0b9,2.1),-3,6,1);
place(view,new T.DirectionalLight(0xff5228,2.4),-1,2,-4);
const muzzle=place(view,new T.PointLight(0xff700e,0,2),-.07,.13,-1.09);
