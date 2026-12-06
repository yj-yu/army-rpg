import assert from "node:assert/strict";
import fs from "node:fs";
import {createStoryEngine} from "../gameplay/story.mjs";
import {terrainHeight} from "../map/terrain.mjs";
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),"utf8"));
const pack=read("../stories.json"), seed=read("../content.json"), map=read("../map/world.json"), culture=read("../content/culture.json");
const z=new Set(seed.zones.map(x=>x.id));assert.equal(map.zones.length,z.size);assert.equal(new Set(map.zones.map(x=>x.id)).size,z.size);assert(map.zones.every(p=>z.has(p.id)&&Math.abs(p.x)<=1200&&Math.abs(p.z)<=1050&&Number.isFinite(terrainHeight(p.x,p.z))));assert(terrainHeight(-760,-680)>terrainHeight(0,0)+100);
assert(culture.npcs.every(p=>seed.npcs.some(n=>n.id===p.id)&&Object.values(p.activities).every(id=>z.has(id))));assert(culture.glossary.every(g=>seed.sources.some(s=>s.id===g.source)));
const e=createStoryEngine(pack);assert.deepEqual(e.available(),["first-day"]);assert(!e.submit("first-day",{stageId:"laundry",action:"sort",success:true}));
for(const a of pack.arcs)for(const s of a.stages){const v={stageId:s.id,action:s.action,success:true};if(s.action==="choice"){assert(!e.submit(a.id,{...v,choiceId:"invalid"}));v.choiceId=s.choices[0].id}assert(e.submit(a.id,v));assert(!e.submit(a.id,v));}
assert.equal(e.snapshot().xp,230);assert(e.snapshot().unlocks.includes("veteran-mode"));assert.deepEqual(createStoryEngine(pack,e.snapshot()).snapshot(),e.snapshot());console.log("Army content, terrain, story progression and save tests passed");

const first=read("../content/first-day-play.json");const firstArc=pack.arcs.find(a=>a.id===first.arc);assert(firstArc.stages.every(s=>first.dialogue[s.id]?.ko&&first.dialogue[s.id]?.en));assert(first.items.every(i=>first.categories.some(c=>c.id===i.category)));assert.equal(new Set(first.items.map(i=>i.id)).size,3);

const px=read("../content/px-festival-play.json"),pxArc=pack.arcs.find(a=>a.id===px.arc);assert(pxArc.stages.every(s=>px.dialogue[s.id]?.ko&&px.dialogue[s.id]?.en));assert.deepEqual([...px.order.display].sort(),[...px.order.solution].sort());assert.equal(new Set(px.order.solution).size,px.order.items.length);assert(px.order.items.every(i=>px.order.solution.includes(i.id)&&i.ko&&i.en));assert(pxArc.stages.some(s=>s.id===px.order.stage&&s.action==="sort"));assert(pxArc.stages.some(s=>s.id===px.collect.stage&&s.action==="collect"));const partial=createStoryEngine(pack);for(const s of firstArc.stages)assert(partial.submit(firstArc.id,{stageId:s.id,action:s.action,success:true,choiceId:s.choices?.[0]?.id}));const restored=createStoryEngine(pack,partial.snapshot());assert(restored.available().includes(px.arc));assert.equal(restored.active(px.arc).id,"menu");assert.equal(restored.snapshot().xp,30);

const picnic=read("../content/picnic-play.json"),picnicArc=pack.arcs.find(a=>a.id===picnic.arc);assert(picnicArc.stages.every(s=>picnic.dialogue[s.id]?.ko&&picnic.dialogue[s.id]?.en));assert(picnic.items.every(i=>picnic.categories.some(c=>c.id===i.category)));assert.equal(new Set(picnic.items.map(i=>i.id)).size,3);assert(picnicArc.stages.some(s=>s.id===picnic.photo.stage&&s.action==="photo"&&s.npc==="cat"));assert(picnicArc.stages.some(s=>s.id===picnic.collect.stage&&s.action==="collect"));assert(restored.available().includes(picnic.arc));

import {ROOM,roomInside,roomBlocked} from "../map/room.mjs";
assert(roomInside(ROOM.x,ROOM.z));for(let z=ROOM.z+9;z>ROOM.z-5.5;z-=.1)assert(!roomBlocked(ROOM.x,z));for(const f of [...ROOM.beds,...ROOM.lockers])assert(roomBlocked(ROOM.x+f.x,ROOM.z+f.z));for(const [x,z] of [[-11.7,0],[11.7,0],[0,-7.3],[3,7.3]])assert(roomBlocked(ROOM.x+x,ROOM.z+z));assert(!roomBlocked(ROOM.x,ROOM.z+7.3));assert.equal(ROOM.beds.length,8);assert.equal(ROOM.lockers.length,6);console.log("Fictional room aisle, entrance, furniture and wall collision passed");

import {PX,roomAt} from "../map/room.mjs";assert.equal(roomAt(PX.x,PX.z).id,"px");for(let z=PX.z+7;z>PX.z-3.4;z-=.1)assert(!roomBlocked(PX.x,z));for(const fixture of PX.fixtures)assert(roomBlocked(PX.x+fixture.x,PX.z+fixture.z));assert(roomBlocked(PX.x+3,PX.z+4.8));assert(!roomBlocked(PX.x,PX.z+4.8));console.log("PX entry, aisle and six fixtures passed");

import {CANTEEN} from "../map/room.mjs";assert.equal(roomAt(CANTEEN.x,CANTEEN.z).id,"canteen");for(let z=CANTEEN.z+9;z>=CANTEEN.z-5.5;z-=.1)for(const dx of [-.7,0,.7])assert(!roomBlocked(CANTEEN.x+dx,z));for(const f of CANTEEN.fixtures)assert(roomBlocked(CANTEEN.x+f.x,CANTEEN.z+f.z));for(const [x,z] of [[3,6.8],[-10.8,0],[10.8,0],[0,-6.8]])assert(roomBlocked(CANTEEN.x+x,CANTEEN.z+z));for(let x=-9;x<=9;x+=.1)assert(!roomBlocked(CANTEEN.x+x,CANTEEN.z));console.log("Canteen entrance, aisles and six fixtures passed");

import {GYM} from "../map/room.mjs";assert.equal(roomAt(GYM.x,GYM.z).id,"gym");for(let z=GYM.z+12;z>=GYM.z-7.5;z-=.1)for(const dx of [-.65,0,.65])assert(!roomBlocked(GYM.x+dx,z));for(const f of GYM.fixtures){assert(roomBlocked(GYM.x+f.x,GYM.z+f.z));for(const g of GYM.fixtures.filter(g=>g!==f))assert(Math.abs(f.x-g.x)>=f.rx+g.rx||Math.abs(f.z-g.z)>=f.rz+g.rz)}assert.equal(GYM.fixtures.length,8);console.log("Gym entrance, aisle and eight fixtures passed");

import {createFutsal} from "../gameplay/futsal.mjs";
const fut=createFutsal();assert(!fut.kick(119,135));fut.start();assert(!fut.kick(110,135));assert(fut.dribble(119,135,.4,0));assert(fut.state().x>120);fut.start();for(let i=0;i<5;i++){assert(fut.kick(119,135+(i%2?.12:-.12)));for(let j=0;j<720&&fut.state().phase==="shot";j++)fut.update(1/120);assert.equal(fut.state().attempts,i+1);assert(["goal","wide","saved"].includes(fut.state().result));}assert.equal(fut.state().phase,"complete");assert(!fut.kick(119,135));assert.equal(fut.state().best,fut.state().goals);fut.start();assert.equal(fut.state().attempts,0);assert.equal(createFutsal(4).state().best,4);console.log("Futsal physics, range, score, reset and record checks passed");

/* Exercise the actual incident state implementation, without starting Three or a DOM. */
import vm from "node:vm";
const incidentSource=fs.readFileSync(new URL("../integration/army-incidents.js",import.meta.url),"utf8");
const incidentAnchor="K.onBuilt(()=>";
assert.equal(incidentSource.split(incidentAnchor).length,2,"incident test hook changed");
const incidentSandbox={window:{KRPG:{onBuilt(){}}},I18N:{L:x=>x},console};
vm.runInNewContext(incidentSource.replace(incidentAnchor,"globalThis.__armyIncidentTest=()=>{\nlet count=0;const check=(ok,label)=>{if(!ok)throw Error(label);count++;};\nconst eq=(a,b,label)=>check(JSON.stringify(a)===JSON.stringify(b),label);\ncheck(events.length===6,\"six incident specs\");\nconst all=eventState(events);\nlet xp=0;\nfor(const e of events){\n  const id=e.id, fresh=eventState(events);\n  check(e.spots.length===4,id+\" four objects\");\n  check(!fresh.pick(0)&&!fresh.finish(),id+\" inactive guard\");\n  check(fresh.start(id)&&!fresh.start(id),id+\" no concurrent start\");\n  check(!fresh.pick(-1)&&!fresh.pick(4)&&!fresh.pick(1.5),id+\" invalid index\");\n  check(fresh.pick(0)&&!fresh.pick(0)&&fresh.pick(2),id+\" unique partial pickup\");\n  check(!fresh.finish(),id+\" partial cannot finish\");\n  const mid=fresh.snapshot(), restored=eventState(events,mid);\n  eq(restored.snapshot(),mid,id+\" partial restoration\");\n  check(!restored.pick(0)&&restored.pick(1)&&restored.pick(3),id+\" restored remaining\");\n  check(restored.finish()&&!restored.finish(),id+\" finish once\");\n  check(restored.snapshot().xp===e.reward,id+\" correct reward\");\n  check(!restored.start(id)&&restored.replay(id),id+\" replay gate\");\n  for(let i=0;i<4;i++)check(restored.pick(i),id+\" replay pickup\");\n  check(restored.finish()&&restored.snapshot().xp===e.reward,id+\" no repeated XP\");\n  check(all.start(id),id+\" global sequence start\");\n  for(let i=0;i<4;i++)check(all.pick(i),id+\" global pickup\");\n  xp+=e.reward;check(all.finish()&&all.snapshot().xp===xp,id+\" cumulative XP\");\n}\ncheck(xp===290&&all.snapshot().done.length===6,\"all six completed, 290 XP\");\neq(eventState(events,all.snapshot()).snapshot(),all.snapshot(),\"completed restoration\");\nconsole.log(\"Incident state: \"+count+\" assertions across all six routes passed\");\n};"+incidentAnchor),incidentSandbox,{timeout:2000});
incidentSandbox.__armyIncidentTest();

import {scenicGroves} from "../map/scenic-groves.mjs";
const sceneTest={"bounds":[-1200,-1050,1200,1050],"a":[{"t":"water","p":[[230,100],[650,100],[650,400],[230,400]]}],"b":[{"p":[[530,-320],[650,-320],[650,-230],[530,-230]]}],"r":[{"t":"path","p":[[0,0],[440,75]]}]};
for(const tier of ["low","mid","high"]){const a=scenicGroves(sceneTest,[],tier);assert.deepEqual(a,scenicGroves(sceneTest,[],tier));assert(a.length>0&&a.length<=({low:180,mid:320,high:480}[tier]));for(let i=0;i<a.length;i++){const p=a[i];assert(Number.isFinite(p.x+p.z+p.s));assert(a.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=(tier==="low"?7:5.8)-1e-8));assert(!(p.x>=230&&p.x<=650&&p.z>=100&&p.z<=400));}}
console.log("Scenic woodland deterministic placement and tier budgets passed");

/* RIG-004: Army's ordinary outfits must not inherit campus level-six SWAT/soldier locks. */
const uniformConfig={window:{SCHOOL:{}}};
vm.runInNewContext(fs.readFileSync(new URL("../integration/army-avatar.js",import.meta.url),"utf8"),uniformConfig,{timeout:2000});
const armyAvatarConfig=uniformConfig.window.SCHOOL.avatar;
const avatarManifest=read("../integration/avatar/avatar-assets/manifest.json");
const avatarParts=new Map(avatarManifest.parts.map(p=>[p.id,p]));
const outfitUnlocks={...avatarManifest.unlocks,...armyAvatarConfig.unlocks};
assert.equal(armyAvatarConfig.presets.length,8);
for(const preset of armyAvatarConfig.presets)for(const slot of ["head","top","legs","feet"]){
 const part=avatarParts.get(preset[slot]);
 assert(part&&part.body===preset.body&&part.slot===slot,preset.id+" missing compatible "+slot);
 assert.equal(outfitUnlocks[part.outfit]||0,0,preset.id+" must be selectable at level one: "+slot);
}
console.log("Army wardrobe: all eight everyday presets available from level one (32 part checks)");

import {quotes as memeQuotes,puzzles as memePuzzles,createMemes} from "../gameplay/memes.mjs";
const memes=createMemes(memeQuotes,memePuzzles);assert.equal(new Set(memeQuotes.map(q=>q.id)).size,16);for(const id of new Set(memeQuotes.map(q=>q.npc))){assert.notEqual(memes.talk(id).id,memes.talk(id).id);assert.equal(memes.talk(id).npc,id)}assert.equal(memes.snapshot().seen.length,16);memes.setEnabled(false);assert.equal(memes.talk("rookie"),null);for(const p of memePuzzles){assert(memes.start(p.id));assert.equal(memes.pick(p.steps[1][0]),"retry");assert.equal(memes.progress().index,0);for(let i=0;i<p.steps.length;i++)assert.equal(memes.pick(p.steps[i][0]),i===p.steps.length-1?"complete":"next");assert.equal(memes.pick("bad"),"inactive");assert(memes.start(p.id));for(const s of p.steps)memes.pick(s[0]);assert.equal(memes.snapshot().done.filter(id=>id===p.id).length,1)}assert.equal(memes.snapshot().done.length,3);assert.deepEqual(createMemes(memeQuotes,memePuzzles,memes.snapshot()).snapshot(),memes.snapshot());assert.deepEqual(createMemes(memeQuotes,memePuzzles,{seen:["bad","boot"],done:["bad","blanket"]}).snapshot().seen,["boot"]);console.log("Barracks meme collection and three optional puzzles passed");

/* R04: actual runtime helper, tested without browser globals. */
const motionContext={window:{KRPG:{onBuilt(){}}},I18N:{L(a){return a}},document:{}};
vm.runInNewContext(fs.readFileSync(new URL("../integration/army-life.js",import.meta.url),"utf8"),motionContext,{timeout:2000});
const {routeClear,walkStep}=motionContext.window.ArmyNpcWalk,A={x:0,z:0},B={x:2.2,z:0},flat=()=>0;
assert(routeClear(A,B,()=>true,flat));
assert(!routeClear(A,B,(x)=>Math.abs(x-1.1)>.11,flat),"thin wall");
assert(!routeClear(A,B,(x,z)=>z<.29,flat),"body clearance");
assert(!routeClear(A,B,()=>true,x=>x<1?0:2),"height discontinuity");
assert(!routeClear(A,B,()=>true,()=>NaN),"invalid terrain");
assert(routeClear(A,B,()=>true,x=>x*.3),"gentle slope");
let pos=A;for(let i=0;i<40;i++){const next=walkStep(pos,B,1);assert(Math.hypot(next.x-pos.x,next.z-pos.z)<=.11500001);pos=next;}
assert(Math.hypot(pos.x-B.x,pos.z-B.z)<1e-8);
assert.equal(walkStep(A,B,0).x,0);assert.equal(walkStep(A,B,-1).x,0);
assert.equal(walkStep(B,B,.1).x,B.x);
console.log("NPC short walk: swept wall/water predicate, clearance, height and bounded step checks passed");
const {approachHold,turnTowards}=motionContext.window.ArmyNpcWalk;
assert(approachHold(false,6));assert(!approachHold(false,6.5));assert(approachHold(true,6.5));assert(approachHold(true,7));assert(!approachHold(true,7.01));
assert.equal(turnTowards(0,Math.PI/2,0),0);assert(Math.abs(turnTowards(0,Math.PI/2,1)-.3)<1e-9);
assert(Math.abs(turnTowards(0,-Math.PI/2,.05)+.15)<1e-9);
assert(Math.abs(turnTowards(Math.PI-.1,-Math.PI+.1,.1)-(Math.PI+.1))<1e-9);
let heading=0;for(let i=0;i<20;i++)heading=turnTowards(heading,Math.PI/2,.05);assert(Math.abs(heading-Math.PI/2)<1e-9);
console.log("NPC interaction: hysteresis and bounded shortest-arc facing passed");

/* R04: test the production schedule route search and bounded movement. */
const {scheduleRoute}=motionContext.window.ArmyNpcWalk;
const home={x:0,z:0},field={x:100,z:0};
let planned=scheduleRoute(home,field,()=>true,flat);
assert.equal(planned.length,1);
assert.equal(planned[0].x,100);
const detourPass=(x,z)=>!(x>=45&&x<=55&&Math.abs(z)<5);
planned=scheduleRoute(home,field,detourPass,flat);
assert.equal(planned.length,3);
let point=home;
for(const goal of planned){
 assert(routeClear(point,goal,detourPass,flat));
 let n=0;
 while(Math.hypot(goal.x-point.x,goal.z-point.z)>.015&&n++<3000){
  const next=walkStep(point,goal,.1);
  assert(Math.hypot(next.x-point.x,next.z-point.z)<=.11500001);
  assert(routeClear(point,next,detourPass,flat));point=next;
 }
 assert(Math.hypot(goal.x-point.x,goal.z-point.z)<.015);
}
assert.equal(scheduleRoute(home,field,x=>x<45||x>55,flat),null);
assert.equal(scheduleRoute(home,{x:181,z:0},()=>true,flat),null);
assert.equal(scheduleRoute(home,field,()=>true,x=>x<45?0:2),null);
console.log("NPC schedule pilot: direct route, detour, swept steps and unreachable rejection passed");

// A dynamic obstruction must not leave the active commute stuck forever or warp its actor.
const {retryScheduleRoute}=motionContext.window.ArmyNpcWalk;
const pausedAt={x:40,z:0},destination={x:100,z:0};
const trip={zone:"field",period:"afternoon",destination,points:[destination]};
const initialPoints=trip.points;
let checks=0;
const blockedPass=(x,z)=>{checks++;return x<45||x>55};
assert.equal(retryScheduleRoute(trip,pausedAt,1,blockedPass,flat),false);
for(let i=0;i<28;i++)assert.equal(retryScheduleRoute(trip,pausedAt,.1,blockedPass,flat),false);
assert.equal(checks,0,"no early route-search cost");
for(let i=0;i<2;i++)retryScheduleRoute(trip,pausedAt,.1,blockedPass,flat);
assert(checks>0,"retry after sustained blockage");
assert.equal(trip.points,initialPoints,"retain current route on failed search");
assert.equal(trip.destination,destination);
assert.equal(trip.zone,"field");
assert.equal(pausedAt.x,40,"no position mutation");
const failedChecks=checks;
for(let i=0;i<90;i++)assert.equal(retryScheduleRoute(trip,pausedAt,.1,blockedPass,flat),false);
assert.equal(checks,failedChecks,"back off after failed search");
let recovered=false;
for(let i=0;i<12;i++)if(retryScheduleRoute(trip,pausedAt,.1,detourPass,flat)){recovered=true;break}
assert(recovered,"recover by finding a safe detour");
assert.equal(trip.points.length,3);
let retryPoint=pausedAt;
for(const goal of trip.points){assert(routeClear(retryPoint,goal,detourPass,flat));retryPoint=goal}
assert.equal(retryPoint.x,destination.x);assert.equal(retryPoint.z,destination.z);
assert.equal(trip.period,"afternoon");
console.log("NPC commute retry: bounded search, failed-route retention, safe detour and backoff passed");

// The pinned WORLD loop provides elapsed wallDt separately from its capped dt.
// Reproduce the long-trip slowdown at two rendered frames per second.
const {scheduledSteps}=motionContext.window.ArmyNpcWalk;
assert.deepEqual(Array.from(scheduledSteps(.025,.025)),[.025]);
assert.deepEqual(Array.from(scheduledSteps(.05,undefined)),[.05]);
assert.equal(scheduledSteps(0,5).length,0);
assert.equal(scheduledSteps(NaN,5).length,0);
assert(Math.abs(scheduledSteps(.05,100).reduce((s,v)=>s+v,0)-.25)<1e-9);
assert(scheduledSteps(.05,.25).every(v=>v<=.05));
const longGoal={x:125,z:0};let slow={x:0,z:0},recoveredPos={x:0,z:0};
for(let i=0;i<500;i++){ // 125s of elapsed time, two .05s hooks per .5s frame
 slow=walkStep(slow,longGoal,.05);
 for(const sub of scheduledSteps(.05,.25)){
  const next=walkStep(recoveredPos,longGoal,sub);
  assert(Math.hypot(next.x-recoveredPos.x,next.z-recoveredPos.z)<=.05750001);
  assert(routeClear(recoveredPos,next,()=>true,flat));
  recoveredPos=next;
 }
}
assert(slow.x<30&&Math.abs(recoveredPos.x-125)<1e-8);
let blockedPos={x:0,z:0};
for(let i=0;i<20;i++)for(const sub of scheduledSteps(.05,.25)){
 const next=walkStep(blockedPos,{x:10,z:0},sub);
 if(routeClear(blockedPos,next,x=>x<1,flat))blockedPos=next;
}
assert(blockedPos.x>0&&blockedPos.x<.71,"catch-up cannot cross blocked clearance");
console.log("NPC commute time: 2fps reproduction, bounded recovery, normal-speed compatibility and swept barrier passed");

/* R04: real role activity policy, including no gestures while away from the anchor. */
const {roleActivity,roleGesture}=motionContext.window.ArmyNpcWalk;
for(const [id,zone] of [["coach","field"],["clerk","library"],["cook","canteen"],["cook","garden"],["shop","px"],["shop","canteen"]]){
 const a=roleActivity(id,zone);assert(a&&a.ko&&a.en&&a.pause>a.gesture&&a.rate>0);
 assert.equal(roleGesture(id,zone,a.pause,true),a.rate);
 assert.equal(roleGesture(id,zone,a.pause-a.gesture/2,true),a.rate);
 assert.equal(roleGesture(id,zone,a.pause-a.gesture-.01,true),0);
 assert.equal(roleGesture(id,zone,a.pause,false),0);
 assert.equal(roleGesture(id,zone,0,true),0);
 assert.equal(roleGesture(id,zone,a.pause+.01,true),0);
 assert.equal(roleGesture(id,id==="shop"?"garden":"px",a.pause,true),0);
}
assert.equal(roleActivity("rookie","field"),null);
assert.equal(roleActivity("cook","px"),null);assert.equal(roleActivity("cook","__proto__"),null);assert.notEqual(roleActivity("cook","canteen").ko,roleActivity("cook","garden").ko);
assert.notEqual(roleActivity("coach","field").rate,roleActivity("clerk","library").rate);
assert.equal(roleActivity("shop","garden"),null);assert.equal(roleActivity("shop","__proto__"),null);assert.notEqual(roleActivity("shop","px").ko,roleActivity("shop","canteen").ko);
console.log("NPC role activity: bilingual location-specific policy, bounded gesture window and stationary gate passed");

// Local role loops must not starve on a slow renderer; non-role and normal-speed
// actors keep the original one-step behavior. No change to the browser timeout.
const {localRoleSteps}=motionContext.window.ArmyNpcWalk;
assert.deepEqual(Array.from(localRoleSteps(.05,.05,true)),[.05]);
assert.deepEqual(Array.from(localRoleSteps(.1,1,false)),[.1]);
assert.deepEqual(Array.from(localRoleSteps(.1,undefined,true)),[.1]);
assert.equal(localRoleSteps(0,1,true).length,0);
assert(localRoleSteps(.1,1,true).every(v=>v<=.05));
assert(Math.abs(localRoleSteps(.1,1,true).reduce((sum,v)=>sum+v,0)-.5)<1e-9);
function localRoleRoundTrip(recover){
 let p={x:0,z:0},target={x:2.2,z:0},pause=0,returning=false,gesture=false;
 const a=roleActivity("cook","garden");
 for(let frame=0;frame<45;frame++){
  for(const dt of recover?localRoleSteps(.1,1,true):[.1]){
   if(target){
    const next=walkStep(p,target,dt);
    assert(routeClear(p,next,()=>true,flat));p=next;
    if(Math.hypot(p.x-target.x,p.z-target.z)<.015){target=null;pause=returning?a.pause:1.4;}
   }else{
    pause=Math.max(0,pause-dt);
    if(returning&&roleGesture("cook","garden",pause,true)>0)gesture=true;
    if(!returning&&pause===0){returning=true;target={x:0,z:0};}
   }
  }
 }
 return gesture;
}
assert.equal(localRoleRoundTrip(false),false,"capped local loop reproduces role-window starvation at 1fps");
assert.equal(localRoleRoundTrip(true),true,"bounded recovery reaches the role window at 1fps");
console.log("NPC local role time: slow-renderer round-trip reproduction and bounded recovery passed");


import {npcLines,createDialogue} from "../gameplay/npc-dialogue.mjs";
const npcDialog=createDialogue(npcLines);
for(const id of Object.keys(npcLines))for(const period of ["morning","afternoon","evening","night"]){let a=npcDialog.next(id,period);assert.equal(a.kind,period);for(let i=0;i<20;i++){const b=npcDialog.next(id,period);assert.notEqual(b.id,a.id);assert(b.kind===period||b.kind==="repeat");a=b}}
assert.equal(npcDialog.next("missing","morning"),null);assert.equal(new Set(Object.values(npcLines).flat().map(l=>l.id)).size,48);
console.log("NPC context dialogue: 48 bilingual lines, time selection and non-repetition passed");

// R04: production social gate and bounded alternating turns.
const {socialEligible,socialPhase,socialScripts}=motionContext.window.ArmyNpcWalk;
const socialActor=(x,z)=>({mesh:{visible:true,position:{x,z}},anchor:{x,z},trip:null,zone:"barracks",period:"morning",routine:{activities:{morning:"barracks"}}});
const socialA=socialActor(0,0),socialB=socialActor(2.5,0),observer={x:0,z:12},clearSocial=()=>true;
assert(socialEligible(socialA,socialB,observer,"morning",clearSocial));
assert(!socialEligible(socialA,socialB,{x:0,z:7},"morning",clearSocial));
assert(!socialEligible(socialA,socialB,{x:0,z:27},"morning",clearSocial));
assert(!socialEligible(socialA,socialB,observer,"afternoon",clearSocial));
assert(!socialEligible(socialA,socialB,observer,"morning",()=>false));
assert(!socialEligible(socialA,{...socialB,trip:{}},observer,"morning",clearSocial));
assert(!socialEligible(socialA,{...socialB,zone:"px"},observer,"morning",clearSocial));
assert(!socialEligible(socialA,socialActor(.8,0),observer,"morning",clearSocial));
assert(!socialEligible(socialA,socialActor(5.6,0),observer,"morning",clearSocial));
assert(!socialEligible(socialA,{...socialB,mesh:{...socialB.mesh,visible:false}},observer,"morning",clearSocial));
for(const [t,phase] of [[-1,-1],[0,0],[2799,0],[2800,1],[5599,1],[5600,-1]])assert.equal(socialPhase(t),phase);
assert.equal(socialScripts.length,3);for(const pair of socialScripts){assert.equal(pair.length,2);for(const line of pair)assert(line.ko&&line.en)}
console.log("NPC social pilot: same routine, dry sightline, player interruption, range and bilingual turns passed");

 // The in-world sprite can be partially occluded; captions must not steal touch targets.
const {socialCaptionRect}=motionContext.window.ArmyNpcWalk;
for(const [w,h] of [[390,844],[320,568],[844,390],[1280,800]])for(const hh of [35,55,75]){
 const blocks=[{left:0,right:Math.min(200,w-150),top:0,bottom:145},{left:w-145,right:w,top:0,bottom:Math.min(420,h-175)},{left:20,right:132,top:h-164,bottom:h-52},{left:w-84,right:w-20,top:h-174,bottom:h-58},{left:w*.225,right:w*.775,top:h-31,bottom:h-8}];
 const found=[340,230,155].map(ww=>({ww:Math.min(ww,w-24),p:socialCaptionRect(w,h,Math.min(ww,w-24),hh,blocks)})).find(o=>o.p);
 assert(found);const {p,ww}=found;
 assert(p.x>=12&&p.y>=12&&p.x+ww<=w-12&&p.y+hh<=h-12);
 assert(!blocks.some(b=>p.x<b.right+8&&p.x+ww>b.left-8&&p.y<b.bottom+8&&p.y+hh>b.top-8));
}
assert.equal(socialCaptionRect(320,568,300,30,[]),null);
assert.equal(socialCaptionRect(320,568,200,60,[{left:0,right:320,top:0,bottom:568}]),null);
console.log("NPC captions: 38 production layout assertions, no control overlap and crowded-screen fallback passed");


// R04 weather policy: exercise the actual runtime helpers, including all four
// periods, missing/invalid weather and the snowfall hysteresis boundaries.
{
 const {wetSchedule,routineZone,roleActivity,roleGesture}=motionContext.window.ArmyNpcWalk;
 const activities={morning:"sports",afternoon:"field",evening:"sports",night:"sports"};
 for(const kind of ["rain","snow","clear","none",undefined])for(const falling of [undefined,NaN,0,.09,.1,.24,.25,1])for(const held of [false,true]){
  const expected=kind==="rain"||kind==="snow"||(Number.isFinite(falling)&&falling>=(held?.1:.25));
  assert.equal(wetSchedule(kind,falling,held),expected);
 }
 for(const id of ["coach","clerk","rookie","cook","cat"])for(const now of Object.keys(activities))for(const wet of [false,true]){
  assert.equal(routineZone(id,activities,now,wet),id==="coach"&&now==="afternoon"&&wet?"sports":activities[now]);
 }
 const a=roleActivity("coach","sports",true);
 assert(a&&a.ko&&a.en&&a.pause>a.gesture&&a.rate>0);
 assert.equal(roleActivity("coach","sports",false),null);
 assert.equal(roleActivity("clerk","sports",true),null);
 assert.equal(roleGesture("coach","sports",a.pause,true,true),a.rate);
 assert.equal(roleGesture("coach","sports",a.pause,false,true),0);
 assert.equal(roleGesture("coach","sports",a.pause,true,false),0);
 assert.equal(roleGesture("coach","sports",0,true,true),0);
 assert.equal(routineZone("coach",{afternoon:"gym"},"afternoon",true),"gym");
 console.log("NPC weather schedule: rain/snow, hysteresis, unaffected routines and rest gesture passed");
}
