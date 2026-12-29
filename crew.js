'use strict';
// Each survivor has a fixed lower body, a breathing jacket and independently turning head.
const crew=[];
function survivor(j,x,z){
 const root=group(region,x,0,z),coat=group(root),face=group(coat,0,1.57,.015);
 const lower=new Sculpt(),b=new Sculpt(),h=new Sculpt(),light=new Sculpt();
 const medic=j===3,smith=j===0,scout=j===1,guard=j===2,salvage=j===4,operator=j===5;
 const uniform=['#c25a29','#35647a','#777647','#e1ddd1','#ab752d','#434767','#1d6254'][j];
 const accent=['#ffb644','#55ddd4','#edbb50','#e8462b','#fcbe4c','#84cbff','#bcf289'][j];
 const skin=['#d28b5f','#e5ad83','#b47455','#f2c39b','#ce9164','#e6ad80','#a66443'][j];
 const hair=['#392b2c','#251e24','#8d8375','#512d25','#584239','#24222d','#332729'][j];
 const leather='#50322a',dark='#241f27',metal='#70727e',silver='#aeb0ac',boot='#382d2c',cloth=medic?'#485359':'#343541';
 const build=[1.08,.9,1.16,.88,1.03,.93,1.17][j],height=[1.06,1.02,1.09,1,1.01,1.04,1.085][j];
 root.scale.set(build,height,1);root.rotation.y=clamp(-x*.045,-.74,.74);
 crew.push({root,face,coat,x,z,height});shadow(region,x,z,1.56,1.08);
 // Boots, knees, cargo webbing.
 for(const s of [-1,1]){
  const ankle=.143*s,foot=s*.046;
  lower.path(cloth,[[ankle,.19,foot,.091],[ankle,.36,foot,.103],[.13*s,.46,.035+foot,.096],[.129*s,.55,.02,.113],[.096*s,.77,0,.127],[.1*s,.9,0,.105]],8)
   .form(boot,[[.012,.109,.179,ankle,foot+.041],[.09,.108,.184,ankle,foot+.041],[.16,.099,.117,ankle,foot],[.31,.102,.105,ankle,foot]],9)
   .box(ankle,.058,foot+.06,.208,.052,.326,dark)
   .box(.134*s,.452,foot+.127,.143,.142,.039,guard?metal:leather,-.07*s)
   .box(.134*s,.466,foot+.153,.094,.07,.025,guard?silver:boot)
   .box(.219*s,.662,.015,.089,.176,.195,leather).box(.243*s,.709,.017,.066,.06,.2,boot);
  for(let k=0;k<3;k++)lower.box(ankle,.154+.045*k,foot+.105,.15,.021,.018,metal)
 }
 b.form(uniform,[[.752,.247,.153],[.894,.223,.148],[1.033,.195,.147],[1.28,.251,.169],[1.394,.288,.152],[1.465,.164,.118]],12)
 .form(dark,[[.855,.249,.166],[.918,.241,.166]],12)
 .box(0,.888,.166,.12,.074,.022,silver).box(0,.887,.18,.07,.044,.012,boot)
 .form(skin,[[1.397,.101,.086],[1.573,.094,.09]],9)
 .form(scout?'#a53724':dark,[[1.36,.183,.169],[1.454,.154,.153],[1.517,.146,.129]],10)
 .box(0,1.156,.16,.023,.454,.026,dark)
 .box(0,1.235,-.183,.378,.472,.183,leather)
 .box(0,1.308,-.293,.341,.169,.062,boot);
 for(let s of [-1,1]){
  b.beam(.176*s,1.43,.093,.152*s,.942,.144,.055,leather,.049)
   .box(s*.177,1.286,.153,.059,.078,.041,metal)
   .box(.174*s,1.286,.178,.046,.038,.016,dark)
   .box(.176*s,.864,.151,.115,.132,.072,boot)
   .box(.176*s,.894,.186,.122,.054,.022,leather).box(.176*s,.878,.203,.018,.017,.012,silver);
  const raised=smith?s===-1:guard?s===1:salvage?s===-1:false;
  const hx=raised?.363*s:.141*s,hy=raised?1.202:1.025+.036*s,hz=raised?.298:.332;
  b.path(uniform,[[s*.229,1.363,0,.098],[s*.287,1.313,0,.115],[s*.326,1.135,.031,.09],[s*.326,1.063,.065,.092]],9)
   .path(dark,[[s*.31,1.182,.041,.103],[s*.327,1.114,.054,.102]],8)
   .path(smith||salvage?skin:uniform,[[s*.329,1.102,.057,.082],[s*.332,1.021,.128,.091],[hx,hy,hz,.066]],8)
   .orb(hx,hy,hz,.081,.084,.085,boot,7)
   .box(.337*s,1.275,.089,.121,.08,.024,accent,.036*s);
  for(let k=-1;k<=1;k++)b.box(hx,hy+.038*k,hz+.076,.089,.029,.032,leather);
  if(guard||operator)b.orb(.294*s,1.362,.01,.134,.098,.178,metal,8)
 }
 if(smith||salvage){
  b.box(0,1.054,.188,.31,.426,.042,leather).box(0,1.083,.216,.23,.127,.013,boot)
   .box(0,.834,.192,.347,.366,.035,leather);
  for(let i=-1;i<=1;i++)b.box(i*.062,1.126,.235,.028,.129,.022,i===0?silver:accent);
  if(smith){
   b.beam(-.32,1.04,.31,-.448,1.53,.31,.044,silver)
    .box(-.438,1.498,.316,.14,.062,.057,metal,.25)
    .box(-.515,1.555,.316,.052,.132,.061,silver,.24)
    .box(-.393,1.594,.316,.052,.119,.061,silver,.26)
  }else{
   b.box(-.36,1.38,.268,.033,.44,.041,metal).box(-.36,1.58,.268,.244,.093,.113,boot);
   for(let k=0;k<3;k++)b.path(metal,[[-.122+k*.102,1.32,-.21,.043],[-.122+k*.102,1.7+k*.068,-.21,.045]])
  }
 }else if(guard){
  b.box(0,1.185,.214,.367,.33,.088,cloth).box(0,1.274,.263,.232,.047,.017,accent);
  for(let a=-1;a<2;a++)b.box(.112*a,1.117,.279,.09,.138,.063,leather).box(.112*a,1.138,.319,.079,.014,.011,silver);
  b.box(.363,1.17,.289,.091,.74,.123,dark).box(.363,1.46,.289,.12,.258,.153,metal)
   .box(.363,1.724,.289,.049,.32,.055,dark).box(.363,1.875,.289,.064,.084,.064,metal)
 }else{
  b.box(0,1.044,.33,.338,.244,.077,medic?'#a5b1a0':dark);
  if(medic){
   b.box(0,1.04,.375,.14,.039,.016,accent).box(0,1.04,.375,.038,.14,.016,accent)
    .box(0,1.242,.19,.081,.11,.031,metal);
   for(const s of [-1,1])b.path(dark,[[s*.092,1.442,.125,.014],[s*.12,1.308,.18,.014],[0,1.218,.195,.012]])
  }else{
   light.box(0,1.058,.372,.22,.104,.011,accent);
   for(let i=0;i<4;i++)b.box(-.086+i*.05,.978,.372,.032,.023,.018,metal)
   b.box(-.205,1.526,-.236,.025,.711,.025,dark).box(-.205,1.896,-.236,.051,.083,.048,metal)
  }
 }

 // Faceted face, cheeks, hairline and individual headgear.
 h.form(skin,[[-.103,.065,.078,0,.048],[-.066,.12,.117,0,.033],[.025,.151,.142,0,.016],[.137,.16,.147],[.226,.103,.097]],12)
  .form(hair,[[.117,.163,.159,0,-.009],[.204,.169,.163,0,-.014],[.267,.092,.121,0,-.018]],11)
  .box(0,-.041,.153,.068,.012,.016,'#703e34')
  .form(skin,[[-.012,.028,.028,0,.166],[.023,.021,.032,0,.156],[.071,.017,.015,0,.143]],6);
 for(let s of [-1,1]){
  h.orb(.149*s,.025,-.009,.03,.052,.026,skin,6)
   .box(.137*s,.086,.034,.031,.091,.085,hair)
   .box(.061*s,.061,.152,.073,.027,.015,'#ebd2a7',s*.08)
   .box(.057*s,.063,.16,.026,.029,.012,dark)
   .box(.063*s,.088,.154,.094,.021,.024,hair,s*.139)
   .box(.083*s,.012,.141,.06,.014,.011,'#b86a4d',s*.08)
 }
 if(smith||guard||salvage){
  h.form(hair,[[-.145,.057,.056,0,.074],[-.092,.111,.108,0,.061],[-.064,.121,.115,0,.045]],9);
  for(let s of [-1,1]){
   h.box(s*.053,-.032,.163,.101,.038,.028,hair,-s*.23)
    .beam(.133*s,.034,.04,s*.094,-.087,.121,.039,hair)
   for(let k=0;k<3;k++)h.box(s*(.027+.016*k),-.102,.166-.013*k,.008,.042,.008,guard?silver:leather,.21*s)
  }
 }
 if(smith||guard||medic){
  const hc=smith?'#db7922':medic?'#ebe5d3':'#576145';
  h.form(hc,[[.143,.193,.192],[.212,.186,.187],[.298,.119,.129],[.305,.063,.086]],11)
   .form(hc,[[.132,.201,.217,0,.026],[.156,.203,.213,0,.026]],11)
   .box(0,.212,.184,.057,.123,.027,medic?accent:'#f6bc54');
  if(medic)h.box(0,.211,.19,.127,.039,.029,accent);
  else if(smith){
   for(let s of [-1,1]){
    h.orb(.081*s,.195,.178,.085,.072,.049,dark,9)
     .orb(.081*s,.195,.205,.063,.055,.037,metal,9)
     .orb(.081*s,.195,.218,.053,.046,.033,'#285c68',9)
     .box(.079*s,.211,.252,.049,.011,.01,'#a5f1ee',.17)
   }
  }else h.box(0,.197,.215,.153,.067,.036,dark).box(0,.203,.236,.114,.029,.019,accent)
 }else if(salvage){
  h.form('#902f24',[[.12,.174,.182],[.195,.174,.178],[.286,.091,.114]],10)
   .box(0,.239,.15,.082,.068,.022,accent);
  for(let s of [-1,1])h.box(.066*s,.068,.159,.108,.057,.028,dark).box(.066*s,.071,.18,.087,.034,.013,metal)
 }else{
  for(let i=-3;i<=3;i++)h.path(hair,[[.028*i,.235,.079,.051],[.044*i,.178,.13,.043],[i*.04-.041,.1+.025*sin(i*6),.155,.011]],5)
  h.orb(0,.155,-.153,.103,.122,.098,hair);
  if(scout)h.path(hair,[[0,.168,-.172,.075],[.083,.039,-.22,.071],[.112,-.183,-.2,.033]],7)
 }
 if(j===6){
  h.form('#972e27',[[.128,.181,.185],[.18,.207,.197,-.016],[.255,.175,.17,-.055],[.287,.124,.11,-.072]],12)
   .box(.05,.206,.186,.07,.072,.015,gold);
  for(const s of [-1,1]){
   h.box(.067*s,.065,.17,.124,.063,.016,dark,s*.09);
   b.box(.228*s,1.399,.101,.155,.051,.164,'#162f2e');
   for(let i=0;i<3;i++)b.box(.228*s,1.405,.114-i*.043,.099,.051,.014,gold);
   b.path('#eee2bc',[[.09*s,1.431,.16,.009],[.067*s,1.29,.21,.011],[0,1.21,.218,.01]])
  }
  b.box(0,1.19,.23,.059,.084,.047,silver);
  h.box(0,.069,.166,.05,.018,.018,metal)
 }
 if(operator||scout){
  for(let s of [-1,1])h.orb(s*.16,.047,0,.046,.078,.072,dark).box(.202*s,.047,0,.013,.065,.061,accent);
  h.path(metal,[[.18,.032,.01,.009],[.16,-.054,.128,.009],[.061,-.054,.184,.009]],6).box(.056,-.054,.193,.047,.026,.022,dark)
 }
 lower.make(root);b.make(coat);h.make(face);
 if(light.pts.length)light.make(coat,0,0,0,lit);
 solid(x,z,.73,.69,2.13)
}
function animateCrew(dt){
 for(let j=0;j<crew.length;j++){
  const a=crew[j],dx=px-a.x,dz=pz-a.z,t=clock*1.96+j*2.2;
  const watch=hypot(dx,dz)<5;
  const dir=Math.atan2(dx,dz)-a.root.rotation.y;
  const target=watch?clamp(Math.atan2(sin(dir),cos(dir)),-.77,.77):sin(t*.35)*.16;
  a.face.rotation.y+=(target-a.face.rotation.y)*min(1,dt*6);
  a.face.rotation.x=.032*sin(t)+(watch?.03:.084);
  a.coat.position.y=.011*sin(t);
  a.coat.rotation.y=.045*sin(t*.63)
 }
}
