'use strict';
// The 7 additional guns keep the first three save indices stable.
const arsenal=[
 ['锚链 · 轻机枪',130,26,.114,72,2.1,'飞轮','按住射击逐步加速，1.4 秒后达到峰值'],
 ['巡夜 · 杠杆步枪',155,152,.53,9,1.65,'长钉','初始贯穿 3 个目标，越远伤害越高，25 米达到 +65%'],
 ['焚风 · 凝胶喷火器',180,24,.121,45,1.82,'增压','灼烧前方 10 米扇面，命中持续燃烧 3 秒'],
 ['霜线 · 冷冻枪',190,49,.205,22,1.58,'深冻','同一目标 1.8 秒内命中两次冻结 1.2 秒，击碎冰尸伤及周围'],
 ['雷公 · 榴弹发射器',235,139,.69,6,2.08,'破片','命中目标或地面时爆炸，爆心半径 3.5 米'],
 ['蜂刺 · 射钉枪',145,22,.081,48,1.26,'引信','同一目标累积 7 枚钢钉时引爆，击杀也会引爆残钉'],
 ['断潮 · 锯盘发射器',255,99,.46,12,1.72,'回旋','锯盘在附近敌人间弹射两次，每次造成首击 62% 伤害']
].map(([name,price,damage,period,mag,load,ability,desc])=>({name,price,damage,period,mag,load,ability,desc,pellets:1}));
kits.push(
 [['供弹链','每 4 杀补入 8 发'],['穿甲带','多贯穿 2 只'],['曳光','每 9 发命中炸开弹片'],['制动架','瞄准时立即达到满速'],['重锤','每 5 发首击打断杂兵动作'],['蓄势','满速时爆头伤害 +40%']],
 [['独眼','瞄准时首击伤害 +35%'],['追魂','爆头击杀立即恢复枪机'],['碎颅','爆头击杀产生破片'],['串烧','贯穿伤害不递减'],['伏击','满弹匣首发伤害翻倍'],['狩猎','对首领额外增伤 30%']],
 [['余烬','燃烧击杀向周围传火'],['背罐','火焰扇面加宽 60%'],['焦油','命中杂兵减速 35%'],['复燃','对燃烧目标额外增伤 40%'],['焊枪','瞄准时缩窄扇面，射程 +7 米'],['火墙','每 12 次喷射在命中处留下火场']],
 [['冰棱','弹体贯穿 3 只'],['暴雪','冻结时周围杂兵也会减速'],['冰甲','每次冻结获得 3 点护盾'],['脆裂','攻击已冻结目标伤害翻倍'],['寒潮','冰尸碎裂范围 +2 米'],['极寒','每 4 发命中立即冻结']],
 [['震爆','爆炸使杂兵硬直 0.6 秒'],['集束','爆炸后再迸出 3 道破片'],['燃剂','每 3 发落地留下火场'],['弹鼓','装填时产生近身冲击波'],['爆心','直接命中增伤 55%'],['余震','0.5 秒后原地再次爆炸']],
 [['磁吸','每次首击给周围两只敌人挂钉'],['双钉','每发额外嵌入 1 枚'],['碎钉','引爆向三名敌人散射'],['短接','钉爆时回复 3 发弹药'],['锈蚀','每枚钢钉增加后续直击伤害 12%'],['急袭','奔跑时命中附带减速']],
 [['齿轮','最后弹回首个存活目标'],['断筋','弹射命中使杂兵减速'],['虹吸','一次弹射命中 3 敌获得 4 护盾'],['飞轮','弹射搜索半径 +4 米'],['开刃','弹射伤害提高到首击 90%'],['回收','每次击中 4 名敌人返还一发']]
);
combos.push(
 [3,0,3,-1,'永动','供弹触发时所有技能冷却缩短 1 秒'],[3,4,7,-1,'铁幕','复仇期间重锤额外产生爆炸'],
 [4,1,5,2,'连环索命','超载中爆头击杀会再射出两道破片'],[4,4,10,-1,'拔枪术','切枪后第一发视为满匣'],
 [5,0,4,0,'燎原','喷射后一击向 7 米内敌人传火'],[5,5,9,-1,'熔盾','每次生成火墙获得 8 护盾'],
 [6,2,1,1,'冰河','重落地使周围杂兵冻结'],[6,4,11,-1,'雪崩','冰尸碎裂额外震晕周围杂兵'],
 [7,3,8,-1,'清膛','装填时的冲击波半径翻倍'],[7,5,4,0,'爆燃弹','余震在爆心留下火场'],
 [8,1,6,-1,'逐风','奔跑中每发再加一枚钉'],[8,2,13,-1,'雷网','爆钉时麻痹周围杂兵'],
 [9,0,12,-1,'归巢','返程命中使目标灼烧'],[9,3,3,-1,'钟摆','每次弹射命中 4 敌时全技能冷却缩短 1 秒']
);
const weaponColors=['#ffdf76','#ff9f48','#48ddff','#ffbc49','#a5ffa9','#ff712a','#79edff','#ff7145','#ee91ff','#76ffcc'];
function weaponRate(w){
 if(wep!==3)return w.period;
 const spin=aim&&has(3,3)?1:run.spin;
 return w.period/(1+spin*(.62+w.special*.06))
}
function penetration(w){
 return [2+w.special,1,1,has(3,1)?3:1,3+w.special,1,has(6,0)?4:1,1,1,1][wep]+(run.cards.bore&&wep!==7?1:0)
}
function directBonus(e,d,j,head){
 const a=wep;
 if(a===3&&head&&has(3,5)&&run.spin>=.99)return 1.4;
 if(a===4)return (1+min(1,d/25)*.65)*(has(4,0)&&aim&&!j?1.35:1)*(has(4,4)&&(run.first||linked(9)&&run.draw)?2:1)*(has(4,5)&&e.type===4?1.3:1);
 if(a===5&&has(5,3)&&e.burn>0||a===8&&has(8,4))return a===5?1.4:1+.12*(e.nails||0);
 if(a===6&&has(6,3)&&e.frozen>0)return 2;
 if(a===7&&has(7,4))return 1.55;
 return 1
}
function addAmmo(n){ammo[wep]=min(stats(wep).mag,ammo[wep]+n)}
function cooldown(n){timers=timers.map(t=>max(0,t-n))}
function slow(e){if(e.type!==4)e.slow=2}
function ignite(e){if(!(e.burn>0))e.tick=.35;e.burn=3}
function nearby(at,r,fn){
 for(const m of mobs)if(!m.dead&&!m.rise&&hypot(m.x-at.x,m.z-at.z)<r&&barrier(at.x,at.y,at.z,m.x-at.x,m.ground+1-at.y,m.z-at.z,1)>=1)fn(m)
}
function freeze(e){
 if(e.type===4||e.frozen>0)return;
 e.frozen=1.2+.2*save.mods[6][3];e.stun=e.frozen;
 if(wep===6&&has(6,1))nearby(centerOf(e),4,slow);
 if(wep===6&&has(6,2))shield(3);
 if(run.cards.snow)ricochet(centerOf(e),e,2,38)
}
function blast(at,r,p,skip){
 if(run.cards.wide)r*=1.3;
 shock.push({x:at.x,z:at.z,radius:r,t:.36,blue:false});
 nearby(at,r,m=>{if(m!==skip)hit(m,p,false,centerOf(m))});
 spray(at.x,at.y,at.z,14,true);tone(113,33,.27,.44,'triangle')
}
function gren(at,w,e){
 const r=3.5+w.special*.45;
 blast(at,r,w.damage*(run.cards.bore?1.18:1)*(run.cards.glass?1.38:1),e);
 if(has(7,0))nearby(at,r,m=>{if(m.type!==4)m.stun=.6});
 if(has(7,1))ricochet(at,e,3,Math.round(w.damage*.4));
 if(has(7,2)&&shots[7]%3===0)layFire(at);

 if(has(7,5))run.fuses.push({at,r,t:.5,fire:linked(15),p:Math.round(w.damage*.5)})
}
function layFire(p){
 if(fires.length>=7)fires.shift();
 fires.push({x:p.x,z:p.z,t:3,tick:.25})
}
function flame(w,origin,dir){
 const narrow=aim&&has(5,4),reach=10+w.special*2+(narrow?7:0);
 let closest,dist=reach,litCount=0;
 for(const e of mobs){
  if(e.dead||e.rise)continue;
  const point=centerOf(e),v=point.clone().sub(cam.position),d=v.length();
  const angle=(has(5,1)?.39:.245)*(narrow?.42:1);
  if(d>reach||v.dot(dir)/d<cos(angle+min(.38,.67/d))||shotDistance(px,cam.position.y,pz,v.x,v.y,v.z,1)<1)continue;
  const core=e.type===4&&bossCoreHit(e,dir,.62);
  const power=Math.ceil(w.damage*directBonus(e,d,0,core)*runBonus(e,d,core)*(core?2.25:1)*(focus>0?1.4:1));
  ignite(e);if(has(5,2))slow(e);
  if(d<dist){closest=point;dist=d}
  hit(e,power,core,point);runProc(e,point,power,litCount===0);litCount++;
  if(litCount>=16)break
 }
 for(let i=-2;i<=2;i++){
  const v=dir.clone().addScaledVector(V(cos(yaw),0,-sin(yaw)),i*(narrow?.04:.11));tracer(origin,v,min(dist,shotDistance(px,cam.position.y,pz,v.x,v.y,v.z,reach)))
 }
 if(!closest)return;
 if(has(5,5)&&shots[5]%12===0){layFire(closest);if(linked(11))shield(8)}
 if(primed>0){primed=0;blast(closest,4.6,120);if(linked(10))nearby(closest,7,ignite)}

}
function extraImpact(e,head,p,at,first,w){
 const n=shots[wep];
 switch(wep){
 case 3:
  if(has(3,2)&&first&&n%9===0)blast(at,3.6,w.damage*2);
  if(has(3,4)&&first&&n%5===0){if(e.type!==4)e.stun=.4;if(linked(7)&&focus>0)blast(at,3.6,100)}
  break;
 case 4:
  if(e.dead&&head){
   if(has(4,1))cd=min(.1,cd);
   if(linked(8)&&overdrive>0)ricochet(at,e,2,w.damage);
   if(has(4,2))blast(at,4.2,Math.ceil(p*.32))
  }break;
 case 6:
  e.frost=clock-e.frostAt<1.8?e.frost+1:1;e.frostAt=clock;
  if(e.frost>=2||has(6,5)&&n%4===0){e.frost=0;freeze(e)}
  break;
 case 7:gren(at,w,e);break;
 case 8:{
  if(has(8,5)&&running)slow(e);
  if(has(8,0)){let left=2;nearby(at,5,m=>{if(m!==e&&left-->0)m.nails=min(6,(m.nails||0)+1)})}
  if(!e.dead){
   e.nails=(e.nails||0)+1+(has(8,1)?1:0)+(linked(16)&&running?1:0);
   if(e.nails>=7-w.special)burstNails(e,w.damage)
  }break
 }
 case 9:{
  let source=at,used=new Set([e]);
  for(let i=0;i<2+w.special;i++){
   let dst,best=has(9,3)?10:6;
   nearby(source,best,m=>{const d=hypot(m.x-source.x,m.z-source.z);if(!used.has(m)&&d<best){best=d;dst=m}});
   if(!dst)break;
   used.add(dst);if(has(9,1))slow(dst);arc(source,dst,Math.round(p*(has(9,4)?.9:.62)));source=centerOf(dst)
  }
  if(has(9,0)&&used.size>1&&!e.dead){arc(source,e,Math.ceil(p*.5));if(linked(18))ignite(e)}
  if(used.size>=3&&has(9,2))shield(4);
  if(used.size>=4){if(has(9,5))addAmmo(1);if(linked(19))cooldown(1)}break
 }
 }
}
function burstNails(e,p){
 const at=centerOf(e);e.nails=0;
 blast(at,3.15,p*3);
 if(has(8,2))ricochet(at,e,3,p);
 if(has(8,3))addAmmo(3);
 if(linked(17))nearby(at,3.15,m=>{if(m.type!==4)m.stun=.6})
}
