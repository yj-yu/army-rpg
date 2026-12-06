/* ARMY 캐릭터 옷차림: 템플릿 공용 캐릭터(campus-avatar.js, campus-style.js)에 병영 생활 옷을 입힌다.
   - 공용: 부품식 몸, 얼굴, 머리 모양, 동작, 꾸미기 창, 소품 틀은 그대로 쓴다.
   - 여기서 바꾸는 것: 고를 수 있는 옷(전투복, 체육복, 취사복, 일과 뒤 사복), 창작 얼룩무늬 천, 전투모, 방탄모, 깔깔이, 앞치마, 인식표,
     NPC(army-npc-<id>) 역할별 모습. 실제 부대 표지, 계급장, 공식 무늬를 본뜨지 않은 가상 팔레트다.
   - school.js 다음, campus-style.js 앞에 읽혀야 한다(SCHOOL.style, SCHOOL.avatar를 그때 읽는다). */
(()=>{"use strict";
const S=window.SCHOOL;if(!S)return;
const OLIVE="#5d6847",DARK="#3f4733",KHAKI="#8a8660";
// 창작 얼룩무늬: 부품에 UV가 없어서 묶인 자세의 위치(position)로 조각 무늬를 셰이더에서 칠한다. 천이 움직여도 무늬가 따라간다.
// 네 가지 짙기는 가상의 팔레트(실제 부대 무늬를 본뜨지 않음). 휴대폰도 같은 셰이더(텍스처 없음, 그리기 호출 같음).
function camoShader(mat){mat.customProgramCacheKey=()=>"army-camo-1";
 mat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vCamo;").replace("#include <begin_vertex>","#include <begin_vertex>\nvCamo=position;");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vCamo;").replace("#include <color_fragment>",`#include <color_fragment>
   vec3 q=floor(vCamo*CAMO_SCALE)/CAMO_SCALE*6.2831853;
   float k=sin(q.x*2.0+q.y*3.0+1.7*sin(q.y*2.0+q.z))+.8*cos(q.x*4.0-q.y*2.0+q.z*3.0+.6)+.45*sin(q.x*7.0+q.y*5.0-q.z*4.0);
   vec3 c=vec3(.11,.137,.063);if(k>1.05)c=vec3(.029,.034,.021);else if(k>.35)c=vec3(.05,.063,.033);else if(k<-.75)c=vec3(.216,.2,.106);
   diffuseColor.rgb*=c;`).replace("#include <common>","#include <common>\n#define CAMO_SCALE "+CAMO_SCALE.toFixed(2));};}
const CAMO_SCALE=14.0;const mats=new Map();let capCamo=null;
const camoMat=T=>{if(!capCamo){capCamo=new T.MeshStandardMaterial({color:"#ffffff",roughness:.85});camoShader(capCamo);}return capCamo;};
const UNIFORM=new Set(["swat","soldier"]);
S.avatar={
 key:"army.avatar.v1",varsity:false,replacePresets:true,start:"army-combat",
 // Everyday fictional uniforms are available from level one, including after changing clothes.
 unlocks:{swat:0,soldier:0},
 outfits:["swat","soldier","casual2","casualhoodie","casual","suit","formal"],
 everyday:["swat","soldier"],
 presets:[
  {id:"army-combat",body:"m",head:"m-suit-head",top:"m-swat-top",legs:"m-swat-legs",feet:"m-swat-feet",label:["전투복","Combat uniform"],style:["patrolcap","dogtag"]},
  {id:"army-combat-f",body:"f",head:"f-soldier-head",top:"f-soldier-top",legs:"f-soldier-legs",feet:"f-soldier-feet",label:["전투복 B","Combat uniform B"],style:["patrolcap","dogtag"]},
  {id:"army-pt",body:"m",head:"m-suit-head",top:"m-casual2-top",legs:"m-suit-legs",feet:"m-casual2-feet",label:["체육복","PT kit"],colors:{top:"#9aa0a6",bottom:"#25282c",shoes:"#2a2d31"},style:[]},
  {id:"army-pt-f",body:"f",head:"f-casual-head",top:"f-casual-top",legs:"f-soldier-legs",feet:"f-casual-feet",label:["체육복 B","PT kit B"],colors:{top:"#9aa0a6",bottom:"#25282c",shoes:"#2a2d31"},style:[]},
  {id:"army-liner",body:"m",head:"m-suit-head",top:"m-swat-top",legs:"m-swat-legs",feet:"m-swat-feet",label:["깔깔이 차림","Quilted liner"],style:["liner"]},
  {id:"army-cook",body:"m",head:"m-suit-head",top:"m-casual2-top",legs:"m-suit-legs",feet:"m-suit-feet",label:["취사복","Kitchen duty"],colors:{top:"#f2f0e8",bottom:"#d9d6cb",shoes:"#2b2b2b"},style:["cookcap","apron"]},
  {id:"army-leave",body:"m",head:"m-casualhoodie-head",top:"m-casualhoodie-top",legs:"m-casualhoodie-legs",feet:"m-casualhoodie-feet",label:["휴가 사복","Leave clothes"],style:[]},
  {id:"army-leave-f",body:"f",head:"f-casual-head",top:"f-casual-top",legs:"f-casual-legs",feet:"f-casual-feet",label:["휴가 사복 B","Leave clothes B"],style:[]}
 ],
 swatch:{top:["#5d6847","#3f4733","#8a8660","#9aa0a6","#f2f0e8","#2b2f36","#1a5fb4","#c0392b"],bottom:["#5d6847","#3f4733","#25282c","#8a8660","#d9d6cb","#1f2430","#344b5e","#5d5a52"],shoes:["#1d1d1d","#3a3226","#2a2d31","#f2f2f2","#6b4426"]},
 crowd:{hats:["patrolcap","patrolcap","patrolcap","armyhelmet"],hatRate:200,back:[],outer:["liner"],outerRate:40,glassRate:12,faces:[1,1,2,3,4,9,10,11,12],hair:["#1d1b1a","#1d1b1a","#1d1b1a","#2b211c"]},
 // 병영 사람들은 전투복이 기본, 가끔 깔깔이
 // 먼 사람(한 자세로 구운 캐릭터)은 무늬 셰이더를 못 쓰니 전투복을 국방색 단색으로
 far(look){const u=id=>UNIFORM.has(String(id||"").split("-")[1]);return {top:u(look.top)&&!look.colors?.top?"#5b6545":undefined,legs:u(look.legs)&&!look.colors?.bottom?"#535c3f":undefined,feet:u(look.feet)?"#24221f":undefined};},
 seed(raw){raw.top=raw.body==="f"?"f-soldier-top":"m-swat-top";raw.legs=raw.body==="f"?"f-soldier-legs":"m-swat-legs";raw.feet=raw.body==="f"?"f-soldier-feet":"m-swat-feet";raw.head=raw.body==="f"?"f-soldier-head":"m-suit-head";raw.hair=null;raw.tie=0;},
 // 이야기 NPC: 역할마다 모습
 lookFor(rig){const id=/^army-npc-(\w+)/.exec(rig?.name||"")?.[1];if(!id)return null;
  const base={body:"m",head:"m-suit-head",top:"m-swat-top",legs:"m-swat-legs",feet:"m-swat-feet",face:1,colors:{hair:"#1d1b1a",skin:"#f1c9a5"},style:["patrolcap"]};
  const L={rookie:{face:9,mouth:3,style:["patrolcap","dogtag"]},senior:{face:3,brow:4,style:["liner"],colors:{hair:"#1d1b1a",skin:"#e0b48d"}},
   shop:{top:"m-casual2-top",legs:"m-suit-legs",feet:"m-casual2-feet",colors:{top:"#8a8660",bottom:"#3f4733",hair:"#1d1b1a",skin:"#f1c9a5"},face:4,mouth:1,style:["patrolcap"]},
   cook:{top:"m-casual2-top",legs:"m-suit-legs",feet:"m-suit-feet",colors:{top:"#f2f0e8",bottom:"#d9d6cb",hair:"#1d1b1a",skin:"#cead87"},face:11,mouth:1,style:["cookcap","apron"]},
   clerk:{body:"f",head:"f-soldier-head",top:"f-soldier-top",legs:"f-soldier-legs",feet:"f-soldier-feet",face:2,style:["patrolcap"],colors:{hair:"#2b211c",skin:"#f6d7bd"}},
   coach:{top:"m-casual2-top",legs:"m-suit-legs",feet:"m-casual2-feet",colors:{top:"#9aa0a6",bottom:"#25282c",shoes:"#2a2d31",hair:"#1d1b1a",skin:"#b98d66"},face:12,brow:1,style:["whistle"]},
   caretaker:{face:10,mouth:2,style:["armyhelmet"],colors:{hair:"#8a8a8a",skin:"#e0b48d"}},
   haengbogwan:{face:12,brow:3,style:["patrolcap","whistle"],colors:{hair:"#2c2b28",skin:"#dba87f"}},
   sentry:{face:1,brow:2,style:["armyhelmet","dogtag"],colors:{hair:"#1d1b1a",skin:"#eac09a"}},
   supply:{face:4,mouth:1,style:["liner","patrolcap"],colors:{hair:"#1d1b1a",skin:"#e5ba92"}},
   merchant:{body:"f",head:"f-casual-head",top:"f-casual-top",legs:"f-casual-legs",feet:"f-casual-feet",face:4,mouth:1,style:["apron"],colors:{top:"#9e5a49",bottom:"#3a3f47",shoes:"#2c2824",hair:"#3d2f2a",skin:"#f0c8a4"}},
   chief:{top:"m-suit-top",legs:"m-suit-legs",feet:"m-suit-feet",face:11,mouth:1,style:[],colors:{top:"#5a5e4f",bottom:"#383b36",shoes:"#2a2520",hair:"#8a8a8a",skin:"#dfb38b"}}};
  const x=Object.hasOwn(L,id)?L[id]:{};return {...base,...x,colors:{...base.colors,...(x.colors||{})}};},
 // 전투복 몸통과 바지 천은 창작 얼룩무늬, 덧댄 조각은 짙은 올리브
 material(m,info){if(!UNIFORM.has(info.outfit)||info.skin||info.slot==="head"||!m?.color)return null;const T=window.THREE;
  const k=info.slot+(info.main?"m":"o")+(info.slot==="feet"?"b":"");let r=mats.get(k);
  if(!r){r=m.clone();if(info.slot==="feet"){r.color.set("#26241f");r.map=null;}else if(info.main||info.slot==="legs"){r.map=null;r.color.set("#ffffff");camoShader(r);}else{r.map=null;r.color.set(DARK);}r.needsUpdate=true;mats.set(k,r);}return r;}
};
S.style={start:["patrolcap","dogtag"],items:[
 {id:"patrolcap",slot:"hat",icon:"🪖",t:["전투모","Patrol cap"],cover:true,build(add,T){add(new T.CylinderGeometry(.108,.12,.1,20),OLIVE,0,1.775,-.004).material=camoMat(T);add(new T.CylinderGeometry(.109,.109,.006,20),DARK,0,1.826,-.004);const v=add(new T.CylinderGeometry(.095,.095,.012,16,1,false,-Math.PI/2,Math.PI),DARK,0,1.735,.09);v.scale.set(1,1,.9);v.rotation.x=.18;}},
 {id:"armyhelmet",slot:"hat",icon:"⛑️",t:["방탄모","Helmet"],cover:true,build(add,T){const h=add(new T.SphereGeometry(.158,18,12,0,Math.PI*2,0,Math.PI*.52),OLIVE,0,1.715,-.005);h.material=camoMat(T);h.scale.set(1,.95,1.08);add(new T.TorusGeometry(.152,.012,6,24),DARK,0,1.725,-.005).rotation.x=Math.PI/2;for(const x of [-1,1])add(new T.BoxGeometry(.012,.12,.012),"#2b2b25",x*.13,1.64,.02);}},
 {id:"cookcap",slot:"hat",icon:"👨‍🍳",t:["취사 모자","Kitchen cap"],cover:true,build(add,T){add(new T.CylinderGeometry(.115,.122,.11,20),"#f4f2ea",0,1.78,-.004);add(new T.CylinderGeometry(.124,.124,.018,20),"#dcd8cc",0,1.735,-.004);}},
 {id:"dogtag",slot:"neck",icon:"🏷️",t:["인식표","Dog tags"],build(add,T){add(new T.TorusGeometry(.115,.003,4,20,Math.PI),"#9aa0a6",0,1.45,.02).rotation.x=Math.PI*.6;add(new T.BoxGeometry(.03,.045,.004),"#c8ccd0",0,1.33,.155,{metalness:.7,roughness:.35});}},
 {id:"whistle",slot:"neck",icon:"📯",t:["호루라기","Whistle"],build(add,T){add(new T.TorusGeometry(.115,.004,4,20,Math.PI),"#c0392b",0,1.45,.02).rotation.x=Math.PI*.6;const w=add(new T.CylinderGeometry(.012,.012,.05,10),"#d7d9dc",0,1.33,.16,{metalness:.7,roughness:.3});w.rotation.z=Math.PI/2;}},
 {id:"liner",slot:"outer",icon:"🧥",t:["깔깔이","Quilted liner"],outer:{c:"#6f7552",t:.022}},
 {id:"apron",slot:"outer",icon:"🧑‍🍳",t:["앞치마","Apron"],build(add,T){const a=add(new T.BoxGeometry(.3,.62,.012),"#f6f4ee",0,1.02,.145);a.rotation.x=-.06;add(new T.BoxGeometry(.3,.025,.014),"#c9c5b8",0,1.12,.15);add(new T.TorusGeometry(.09,.005,4,16,Math.PI),"#f6f4ee",0,1.38,.1).rotation.x=Math.PI*.55;}}
]};
})();
