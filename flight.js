'use strict';
// Ballistic rounds live in the world, independently of camera and viewmodel motion.
const flying=[],wake=[],flightSparks=[];
const [shellBatch,sawBatch]=[false,true].map(disc=>{
 const b=new Sculpt();
 if(disc){
  b.form('#182c38',[[-.038,.276,.276],[.038,.276,.276]],24);
  b.form('#98c8bb',[[-.044,.224,.224],[.044,.224,.224]],24);
  b.form('#173544',[[-.05,.173,.173],[.05,.173,.173]],16);
  b.form('#bfffee',[[-.057,.066,.066],[.057,.066,.066]],8);
  for(let i=0;i<13;i++){
   const a=TAU*i/13;
   const point=(u,r,y)=>[sin(u)*r,y,cos(u)*r];
   const tri=y=>[point(a,.23,y),point(a+.43,.23,y),point(a+.48,.36,y)];
   b.skin([tri(-.025),tri(.025)],i%4?'#cdfff1':'#44f6b4',3)
  }
  for(let i=0;i<3;i++){
   const a=i*TAU/3;
   b.box(.161*sin(a),0,.161*cos(a),.053,.107,.176,i?'#2efeb3':'#fff8b3',0,a)
  }
 }else{
  b.form('#35272b',[[-.21,.105,.105],[.085,.105,.105],[.17,.073,.073]],10);
  b.form('#ff6d20',[[-.14,.118,.118],[.066,.118,.118]],10);
  b.form('#fff3a0',[[-.23,.081,.081],[-.206,.081,.081]],10);
  b.form('#ffc051',[[.075,.112,.112],[.133,.094,.094]],10)
 }
 return instances(b.make(new T.Group()).geometry,lit,32)
});
const trailBatch=instances(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}),680);
function resetFlight(){
 flying.length=wake.length=flightSparks.length=0;
 shellBatch.count=sawBatch.count=trailBatch.count=0
}
function launchRound(w,origin,dir){
 const disc=wep===9;
 const vel=dir.clone().multiplyScalar(disc?27:25);
 if(!disc)vel.y+=4.25;
 // Start on the sight line for close-range cover, blend out muzzle parallax over 3 m.
 const bias=origin.clone().sub(cam.position);
 bias.addScaledVector(dir,-bias.dot(dir)).clampLength(0,.29);
 flying.push({w,disc,vel,bias,pos:cam.position.clone(),age:0,dist:0,spin:0,banks:1,
  left:disc?2+w.special+Number(!!run.cards.bore):0,seen:new Set(),target:null,
  serial:shots[wep],seq:volley,loaded:overdrive,firstRound:run.first,charged:primed>0});
 primed=0
}
function viewPoint(p){
 return p.pos.clone().addScaledVector(p.bias,max(0,1-p.dist/3))
}
function impactBits(at,disc,volume){
 const dx=at.x-px,dz=at.z-pz,d=hypot(dx,dz);
 weaponSound(disc?11:10,volume/(1+d*.044),1,(cos(yaw)*dx-sin(yaw)*dz)/max(d,1));
 for(let i=0;i<(disc?8:17);i++){
  const a=rnd()*TAU,s=range(2,8);
  flightSparks.push({p:at.clone(),v:V(cos(a)*s,range(.7,6.2),sin(a)*s),t:range(.1,.29),disc})
 }
 if(flightSparks.length>115)flightSparks.splice(0,flightSparks.length-115)
}
// Swept intersection with an upright cylinder, including the top and bottom caps.
function roundHit(p,dir,limit){
 const pos=p.pos,flat=max(1e-10,dir.x*dir.x+dir.z*dir.z);
 let victim,head=false;
 for(const e of mobs){
  if(e.dead||e.rise>0||p.seen.has(e)&&!(p.returning&&p.target===e))continue;
  const boss=e.type===4,x=e.x-pos.x,z=e.z-pos.z,r=e.s*(boss?.51:.334)+(p.disc?.208:.094);
  const dot=x*dir.x+z*dir.z,delta=dot*dot-flat*(x*x+z*z-r*r);
  if(delta<0)continue;
  const edge=Math.sqrt(delta),lo=e.ground+(e.hop||0)-pos.y,hi=lo+e.s*(boss?1.92:1.84);
  const invY=1/(dir.y||1e-9),a=lo*invY,b=hi*invY;
  const start=max(0,(dot-edge)/flat,min(a,b));
  if(start>=limit||start>min((dot+edge)/flat,max(a,b)))continue;
  limit=start;victim=e;
  if(boss){
   const front=e.variant===3?1.075:.72;
   const core=V(e.x+sin(e.angle)*front,e.ground+coreY(e),e.z+cos(e.angle)*front).sub(pos);
   head=core.lengthSq()-core.dot(dir)**2<(e.open>0?.76:.58)**2
  }else head=dir.y*start-lo>1.425*e.s
 }
 return {victim,head,limit}
}
function redirectDisc(p){
 let dst,best=has(9,3)?10:6;
 if(p.left>0)nearby(p.pos,best,m=>{
  const d=p.pos.distanceTo(centerOf(m));
  if(!p.seen.has(m)&&d<best){best=d;dst=m}
 });
 if(dst)p.left--;
 else if(has(9,0)&&p.seen.size>1&&!p.first.dead&&!p.returning){
  dst=p.first;p.returning=true
 }
 if(!dst)return false;
 p.target=dst;
 return true
}
function roundImpact(p,e,head){
 const at=p.pos.clone(),first=!p.seen.size;
 impactBits(at,p.disc,p.disc?.93:2.2);
 if(p.charged){p.charged=false;radialHit(at.x,at.z,4.6,120);combo('尾焰 · 爆燃')}
 if(e){
  p.seen.add(e);
  if(first){
   p.first=e;
   p.power=Math.round(p.w.damage*shotBonus(e,head,0)*directBonus(e,p.dist,0,head)*runBonus(e,p.dist,head,p.firstRound)*(head?2.25:1));
   hit(e,p.power,head,at);
   runProc(e,at,p.power,true,p.seq,p.loaded)
  }else{
   if(has(9,1))slow(e);
   hit(e,Math.round(p.power*(p.returning?.5:has(9,4)?.9:.62)),false,at);
   if(p.returning&&linked(18))ignite(e);
   if(!p.returning&&p.seen.size===3&&has(9,2))shield(4);
   if(!p.returning&&p.seen.size===4){if(has(9,5))addAmmo(1);if(linked(19))cooldown(1)}
  }
 }
 if(!p.disc){gren(at,p.w,e,p.serial);return false}
 if(!e||p.returning)return false;
 return redirectDisc(p)
}
function wallNormal(pos,dir,pad){
 if(pos.y<=altitude(pos.x,pos.z)+pad+.022)return V(0,1,0);
 for(const b of solids){
  const a=pos.x-b.x,c=pos.z-b.z;
  if(abs(a)>b.w+pad+.03||abs(c)>b.d+pad+.03||pos.y>b.h+.03||pos.y<b.low-.03)continue;
  if(pos.y>b.h-.02&&dir.y<0)return V(0,1,0);
  if(pos.y<b.low+.02&&dir.y>0)return V(0,-1,0);
  return abs(a)-b.w>abs(c)-b.d?V(Math.sign(a),0,0):V(0,0,Math.sign(c))
 }
 return dir.clone().negate()
}
function advanceRound(p,dt){
 p.age+=dt;p.spin+=dt*20;
 if(p.age>(p.disc?4.8:5)||p.dist>132)return false;
 if(p.target){
  if(p.target.dead){
   p.target=null;
   if(p.returning||!redirectDisc(p))return false
  }
  const goal=centerOf(p.target).sub(p.pos);
  if(goal.lengthSq()<.0001)return roundImpact(p,p.target,false);
  p.vel.copy(goal).setLength(clamp(goal.length()*6,12,24))
 }
 if(!p.disc)p.vel.y-=9*dt;
 const dir=p.vel.clone().normalize(),len=p.vel.length()*dt,pad=p.disc?.1:.08;
 let wall=barrier(p.pos.x,p.pos.y,p.pos.z,dir.x,dir.y,dir.z,len,pad);
 const end=p.pos.clone().addScaledVector(dir,wall);
 if(end.y<=altitude(end.x,end.z)+pad){
  let lo=0,hi=wall;
  for(let j=0;j<6;j++){
   const d=(lo+hi)*.5;
   if(p.pos.y+dir.y*d>altitude(p.pos.x+d*dir.x,p.pos.z+d*dir.z)+pad)lo=d;else hi=d
  }
  wall=lo
 }
 const {victim,head,limit}=roundHit(p,dir,wall);
 const old=viewPoint(p);
 p.pos.addScaledVector(dir,max(0,limit-(wall<len&&!victim ? .006:0)));p.dist+=limit;
 if(!p.disc)p.vel.y-=9*dt;
 if(p.dist>.76)wake.push({a:old,b:viewPoint(p),disc:p.disc,t:p.disc?.17:.135});
 if(victim)return roundImpact(p,victim,head);
 if(wall<len){
  if(!p.disc||p.banks===0)return roundImpact(p,null,false);
  const normal=wallNormal(p.pos,dir,pad);
  impactBits(p.pos,true,.86);p.banks--;p.target=null;p.returning=false;
  p.pos.addScaledVector(normal,.024);p.vel.reflect(normal).multiplyScalar(.91);
  return true
 }
 return true
}
function stepFlight(dt){
 for(const l of wake)l.t-=dt;
 for(const s of flightSparks){s.t-=dt;s.p.addScaledVector(s.v,dt);s.v.y-=13*dt}
 for(let i=wake.length-1;i>=0;i--)if(wake[i].t<=0)wake.splice(i,1);
 for(let i=flightSparks.length-1;i>=0;i--)if(flightSparks[i].t<=0)flightSparks.splice(i,1);
 const steps=Math.ceil(dt*75);
 for(let i=flying.length-1;i>=0;i--){
  for(let j=0;j<steps;j++)if(!advanceRound(flying[i],dt/steps)){flying.splice(i,1);break}
 }
}
function drawFlight(){
 shellBatch.count=sawBatch.count=trailBatch.count=0;
 for(const p of flying){
  if(p.dist<.75)continue;
  obj.position.copy(viewPoint(p));obj.scale.setScalar(clamp(p.dist*.52,.38,1));
  if(p.disc){
   obj.rotation.set(.66+.17*sin(p.age*6),p.spin,-.25,'ZXY')
  }else obj.quaternion.setFromUnitVectors(axis,p.vel.clone().normalize());
  obj.updateMatrix();put(p.disc?sawBatch:shellBatch,obj.matrix,white)
 }
 function line(a,b,w,c){
  if(trailBatch.count>=680)return;
  const v=b.clone().sub(a),n=v.length();if(n<.0001)return;
  obj.position.lerpVectors(a,b,.5);obj.scale.set(w,w,n+.008);
  obj.quaternion.setFromUnitVectors(V(0,0,1),v.normalize());
  obj.updateMatrix();put(trailBatch,obj.matrix,color(c))
 }
 for(const l of wake)line(l.a,l.b,l.t*(l.disc?.34:.46),l.disc?'#36ffd7':'#ff932a');
 for(const s of flightSparks)line(s.p,s.p.clone().addScaledVector(s.v,min(.042,s.t)),.031,s.disc?'#b9fff8':'#ffbf3e');
 for(const m of [shellBatch,sawBatch,trailBatch])updateBatch(m)
}
