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
const {approachHold,greeting,turnTowards}=motionContext.window.ArmyNpcWalk;
{
 const actor={nearPlayer:true};
 assert(!greeting(actor,5,.1,()=>true));
 assert(!greeting(actor,3,.1,()=>false),"do not greet through obstacles");
 assert(greeting(actor,3,.1,()=>true));
 for(let i=0;i<160;i++)greeting(actor,3,.1,()=>true);
 assert(!greeting(actor,3,.1,()=>true),"one wave per encounter");
 actor.nearPlayer=false;assert(!greeting(actor,8,.1,()=>true));
 actor.nearPlayer=true;assert(greeting(actor,3,.1,()=>true));
 actor.nearPlayer=false;greeting(actor,8,.1,()=>true);
 actor.nearPlayer=true;assert(!greeting(actor,3,.1,()=>true),"debounce rapid return");
}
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

// M2: Verify all 12 canonical enterable buildings & spaces, directional doorways, non-overlapping fixtures, and 5-tier rank persistence/recovery.
import {ROOMS,roomDoorPos} from "../map/room.mjs";
{
 const expectedIds=["barracks","px","canteen","gym","hq","guard_post","supply_shed","washroom","ammo_depot","parade_podium","village_shop","village_hall"];
 assert.deepEqual(ROOMS.map(r=>r.id),expectedIds,"All 12 canonical enterable rooms must be present in order");
 assert.equal(new Set(ROOMS.map(r=>r.id)).size,12,"Zero duplicate enterable room IDs");
 for(const r of ROOMS){
  assert.equal(roomAt(r.x,r.z)?.id,r.id,`Center of ${r.id} resolves to itself`);
  assert(!roomBlocked(r.x,r.z),`Center of ${r.id} must be unobstructed`);
  const side=r.doorSide||"south";
  const span=side==="east"||side==="west"?r.width:r.depth;
  const inset=Math.min(3.5,Math.max(1.75,span*.3));
  const entry=roomDoorPos(r,-inset);
  assert.equal(roomAt(entry.x,entry.z)?.id,r.id,`Entry point of ${r.id} lies inside room`);
  assert(!roomBlocked(entry.x,entry.z),`Entry point of ${r.id} must be unobstructed`);
  const threshold=roomDoorPos(r,-0.25);
  assert(!roomBlocked(threshold.x,threshold.z),`Door threshold of ${r.id} must be unobstructed`);
  const exitPt=roomDoorPos(r,2.8);
  assert.equal(roomAt(exitPt.x,exitPt.z),null,`Exit point of ${r.id} lies outdoors`);
  const fixtures=r.fixtures||[...r.beds,...r.lockers];
  for(const f of fixtures){
   assert(roomBlocked(r.x+f.x,r.z+f.z),`Fixture ${f.kind||"item"} in ${r.id} blocks collision`);
   for(const g of fixtures){
    if(g===f)continue;
    assert(Math.abs(f.x-g.x)>=f.rx+g.rx-1e-6||Math.abs(f.z-g.z)>=f.rz+g.rz-1e-6,`Fixtures overlap in ${r.id}`);
   }
  }
 }
 console.log("M2 12 enterable interiors: doorways, entry points, exits and non-overlapping fixtures passed");
}
{
 const rankSrc=fs.readFileSync(new URL("../integration/army-rank.js",import.meta.url),"utf8");
 const store=new Map([["army.comedy.v1","{corrupted_json!!!"]]);
 const ctx={
  window:{addEventListener:()=>{}},
  document:{getElementById:()=>null,createElement:()=>({querySelector:()=>({addEventListener:()=>{}})}),body:{appendChild:()=>{}}},
  localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))},
  requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},setTimeout:()=>0,console
 };
 ctx.window.window=ctx.window;
 vm.runInNewContext(rankSrc,ctx);
 const AR=ctx.window.ArmyRank;
 assert(AR,"ArmyRank exported cleanly after corrupt-JSON recovery");
 assert.equal(AR.getRank(),"신병");
 assert.deepEqual(Array.from(AR.RANKS,r=>r.id),["신병","이등병","일병","상병","말년병장"]);
 for(const bad of ["__proto__","constructor","toString","","__invalid__"]){
  assert.equal(AR.grantProgress({rank:bad,xp:500}),false,`Prototype/invalid rank ${bad} rejected`);
 }
 assert.equal(AR.grantProgress({rank:"일병",xp:450}),true);
 assert.equal(AR.getRank(),"일병");
 assert.equal(AR.getXp(),450);
 const saved=JSON.parse(store.get("army.comedy.v1"));
 assert.equal(saved.rank,"일병");
 assert.equal(saved.xp,450);
 assert.equal(AR.grantProgress({rank:"말년병장",xp:1800}),true);
 assert.equal(AR.isInvincible(),true);
 // Reject prototype-inherited rank/xp via Object.hasOwn
 const protoPayload=Object.create({rank:"상병",xp:999});
 assert.equal(AR.grantProgress(protoPayload),false,"Prototype-inherited rank/xp rejected");
 assert.equal(AR.grantProgress(["일병"]),false,"Array payload rejected");
 // SecurityError on window.localStorage getter recovers cleanly without throwing
 const secWin={addEventListener:()=>{}};
 Object.defineProperty(secWin,"localStorage",{get(){throw new Error("SecurityError: blocked");}});
 secWin.window=secWin;
 const secCtx={window:secWin,document:ctx.document,requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},setTimeout:()=>0,console};
 vm.runInNewContext(rankSrc,secCtx);
 assert.equal(secCtx.window.ArmyRank.getRank(),"신병","SecurityError localStorage falls back cleanly");
 assert.equal(secCtx.window.ArmyRank.grantProgress({rank:"이등병",xp:220}),true,"In-memory progression still works under SecurityError");
 console.log("M2 5-tier rank progression, corrupt-JSON/SecurityError recovery and prototype-key rejection passed");
}
{
 const slapSrc=fs.readFileSync(new URL("../integration/army-slapstick.js",import.meta.url),"utf8");
 const sCtx={window:{},console};
 sCtx.window.window=sCtx.window;
 vm.runInNewContext(slapSrc,sCtx);
 const SP=sCtx.window.ArmySlapstickPhysics;
 assert(SP,"ArmySlapstickPhysics exported cleanly");
 // NaN / Infinity / null inputs never poison launch vectors or spinZ
 for(const [dx,dz,pw] of [[NaN,Infinity,Infinity],[null,undefined,NaN],[0,0,-500],[1e9,-1e9,1e9]]){
  const l=SP.sanitizeLaunch(dx,dz,pw,0.8);
  assert(Number.isFinite(l.vx)&&Number.isFinite(l.vz)&&Number.isFinite(l.vy),"Finite launch velocity");
  assert(Math.abs(l.vx)<=SP.MAX_POWER&&Math.abs(l.vz)<=SP.MAX_POWER,"Clamped launch velocity");
  assert(Math.abs(l.spinZ)<=SP.MAX_SPIN_Z,"Clamped launch spinZ");
 }
 // Wall bounce cap strictly bounds wallBounces <= MAX_WALL_BOUNCES and halts oscillation
 const st={x:0,z:0,vx:12,vz:8,vy:6,arcY:1,spinSpeed:7,spinZ:0.7,wallBounces:0,groundBounces:0,age:0,phase:"air"};
 for(let i=0;i<10;i++)SP.stepAirborne(st,0.03,()=>true);
 assert(st.wallBounces<=SP.MAX_WALL_BOUNCES,`Wall bounces capped (${st.wallBounces} <= ${SP.MAX_WALL_BOUNCES})`);
 assert.equal(st.vx,0,"Horizontal vx zeroed after wall bounce cap");
 assert.equal(st.vz,0,"Horizontal vz zeroed after wall bounce cap");
 assert(Math.abs(st.spinZ)<=SP.MAX_SPIN_Z,"spinZ remains clamped");
 // Ground bounce cap transitions cleanly to 'down' phase
 const st2={x:0,z:0,vx:8,vz:0,vy:7,arcY:0.1,spinSpeed:6,spinZ:0.6,wallBounces:0,groundBounces:0,age:0,phase:"air"};
 for(let i=0;i<150&&st2.phase==="air";i++)SP.stepAirborne(st2,0.03,()=>false);
 assert.equal(st2.phase,"down","Airborne body settles cleanly to down phase");
 assert(st2.groundBounces<=SP.MAX_GROUND_BOUNCES,"Ground bounces capped");
 assert(Number.isFinite(st2.x)&&Number.isFinite(st2.z)&&st2.arcY===0,"Settled coordinates finite and grounded");
 console.log("M2 slapstick physics: finite guards, bounce caps and spinZ clamp passed");
}
{
 const sysSrc=fs.readFileSync(new URL("../integration/army-system-menu.js",import.meta.url),"utf8");
 const store=new Map([["army.comedy.v1","{corrupt_system_json!!!"]]);
 const ctx={
  window:{},
  localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))},
  console
 };
 ctx.window.window=ctx.window;
 vm.runInNewContext(sysSrc,ctx);
 const AS=ctx.window.ArmySystemState;
 assert(AS,"ArmySystemState exported cleanly");
 const eng=AS.createSystemEngine();
 eng.loadFromStorage();
 const init=eng.getSnapshot();
 assert.deepEqual(Array.from(init.quickSlots),["px_mandu","matstar","geonppang","combat_ration"],"Default 4 quick slots");
 assert.equal(init.inventory.px_mandu,3,"Default PX mandu quantity");
 assert.equal(init.needs.hunger,24,"Default Private hunger");
 // Consume PX 냉동만두 -> decrements qty, activates microwave buff, reduces hunger & tension, persists
 const u1=eng.useItem("px_mandu");
 assert.equal(u1.ok,true);
 assert.equal(u1.consumed,true);
 assert.equal(u1.remainingQty,2);
 assert(eng.getSnapshot().needs.hunger<24,"PX mandu lowers Private hunger");
 assert(eng.getComputedStats().staminaRegen>1.2,"Microwave buff boosts stamina regen");
 // Equip 황금 제설삽 & 말년 슬리퍼 -> boosts slapstickPower & speedMul
 const eq1=eng.equipItem("golden_shovel");
 assert.equal(eq1.ok,true);
 assert.equal(eq1.equipped,true);
 const eq2=eng.equipItem("malnyeon_slipper");
 assert.equal(eq2.ok,true);
 assert(eng.getComputedStats().slapstickPower>=1.35,"Golden shovel boosts slapstickPower");
 assert(eng.getComputedStats().speedMul>=1.15,"Malnyeon slipper boosts speedMul");
 // Quick-slot reassignment + settings + title + outfit
 assert.equal(eng.setQuickSlot(2,"golden_shovel"),true);
 assert.equal(eng.setQuickSlot(9,"px_mandu"),false);
 assert.equal(eng.setTitle("malnyeon_invincible"),true);
 assert.equal(eng.setOutfit("army-liner"),true);
 assert.equal(eng.updateSettings({graphicsQuality:"ultra",shadowsEnabled:false,exposure:1.25,atmosphereGlow:0.8,cameraSensitivity:1.4}),true);
 // Prototype-key / invalid-ID rejection via Object.hasOwn
 for(const bad of ["__proto__","constructor","toString","","invalid_item"]){
  assert.equal(eng.useItem(bad).ok,false,`Invalid item ${bad} rejected`);
  assert.equal(eng.equipItem(bad).ok,false,`Invalid equip ${bad} rejected`);
  assert.equal(eng.setQuickSlot(0,bad),false,`Invalid quick-slot ${bad} rejected`);
  assert.equal(eng.setTitle(bad),false,`Invalid title ${bad} rejected`);
  assert.equal(eng.setOutfit(bad),false,`Invalid outfit ${bad} rejected`);
 }
 const protoPatch=Object.create({graphicsQuality:"balanced",exposure:0.9});
 assert.equal(eng.updateSettings(protoPatch),false,"Prototype-inherited settings rejected");
 const protoNeeds=Object.create({standing:99});
 assert.equal(eng.adjustNeeds(protoNeeds),false,"Prototype-inherited needs rejected");
 // Persistence round-trip in army.comedy.v1
 const reloaded=AS.createSystemEngine();
 reloaded.loadFromStorage();
 const snap2=reloaded.getSnapshot();
 assert.equal(snap2.inventory.px_mandu,2,"Consumed quantity persisted");
 assert.equal(snap2.equipped.tool,"golden_shovel","Equipped gear persisted");
 assert.equal(snap2.title,"malnyeon_invincible","Title persisted");
 assert.equal(snap2.outfit,"army-liner","Outfit persisted");
 assert.equal(snap2.quickSlots[2],"golden_shovel","Quick slot persisted");
 assert.equal(snap2.settings.graphicsQuality,"ultra","Graphics preset persisted");
 assert.equal(snap2.settings.exposure,1.25,"Exposure persisted");
 // 24-hour military routine phase resolver
 assert(AS.resolveRoutinePhase(6*60).phase.includes("기상"),"06:00 routine phase");
 assert(AS.resolveRoutinePhase(12*60).phase.includes("PX"),"12:00 routine phase");
 assert(AS.resolveRoutinePhase(2*60).phase.includes("불침번"),"02:00 routine phase");
 // SecurityError on window.localStorage recovers cleanly without throwing
 const secWin={};
 Object.defineProperty(secWin,"localStorage",{get(){throw new Error("SecurityError: blocked");}});
 secWin.window=secWin;
 const secCtx={window:secWin,console};
 vm.runInNewContext(sysSrc,secCtx);
 const secEng=secCtx.window.ArmySystemState.createSystemEngine();
 secEng.loadFromStorage();
 assert.equal(secEng.useItem("matstar").ok,true,"In-memory item use works under SecurityError");
 console.log("M2 Online-Game System Menu, inventory/quick-slots, Private life sim, settings & SecurityError recovery passed");
}




// Shared avatar lifecycle regression, copied from WILD RPG cc591fa2.
async function verifyAvatarLifecycle(source, assert) {
 const from=source.indexOf("  // A candidate may disappear");
 const start=from>=0?from:source.indexOf("  function dress(c){");
 const end=source.indexOf("  function undress(key){",start);
 assert(start>=0&&end>start,"dress function exists");
 let now=0,requests=0,releases=0,attached=0,complete=null,fail=null;
 const K={combat:{pedestrians:[]},net:{peers:new Map()},scene:{add(){attached++}}};
 const dressed=new Map(),loading=new Set(),wanted=new Set();
 const make=()=>{requests++;return new Promise((ok,no)=>{complete=ok;fail=no;});};
 const setup=new Function("K","T","performance","dressed","loading","wanted","make","lookOf","release","paint","play","wearProps","fit","setAnchor","shown","sameParts","low","console",source.slice(start,end)+"\nreturn dress;");
 const dress=setup(K,{Vector3:class{}},{now:()=>now},dressed,loading,wanted,make,()=>({style:[]}),()=>{releases++},()=>{},()=>{},()=>{},()=>{},()=>{},h=>!!h?.visible,()=>true,false,{warn(){}});
 const p={driver:false},c={kind:"crowd",key:p,obj:p,host:null};
 K.combat.pedestrians.push(p);wanted.add(p);
 const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
 dress(c);dress(c);assert(requests===1,"one pending request");fail(Error("GLB missing"));await flush();
 for(let i=1;i<25;i++){now=i*400;dress(c);}
 assert(requests===1,"failed GLB must not retry during cooldown");
 now=10000;dress(c);assert(requests===2,"retry at 10 seconds");
 p.driver=true;complete({pieces:[],wrapper:{}});await flush();
 assert(attached===0&&releases===1&&!dressed.has(p)&&!p.avatarDressed,"driver cannot attach late");
 p.driver=false;dress(c);assert(requests===3,"valid candidate can retry immediately");
 K.combat.pedestrians=[];complete({pieces:[],wrapper:{}});await flush();
 assert(attached===0&&releases===2,"removed crowd cannot attach late");
 K.combat.pedestrians=[p];dress(c);complete({pieces:[],wrapper:{}});await flush();
 assert(attached===1&&dressed.has(p)&&p.avatarDressed,"normal crowd attaches");
 const frame=source.slice(source.indexOf("   for(const [key,r] of dressed){"),source.indexOf("   if(!farBaking&&status"));
 assert(frame.includes("if(!validCandidate(r)){undress(key);continue;}"),"per-frame invalid crowd guard");
}

await verifyAvatarLifecycle(fs.readFileSync(new URL('../integration/avatar/campus-avatar.js', import.meta.url),'utf8'), assert);


function verifyAvatarRecovery(src, assert) {
 const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,"shared source anchors");return src.slice(i,j);};
 new Function(src);
 const restore=new Function(cut(" function restoreSeat(inst){"," function sit(inst,s){")+"return restoreSeat;")();
 let restored=0;const pose={active:true,bones:[[{quaternion:{copy(q){assert.equal(q,7);restored++;}}},7]]};
 restore({seatPose:pose});restore({seatPose:pose});assert.equal(restored,1);assert.equal(pose.active,false);
 const save=new Function("localStorage","KEY","INTRO","profile",cut("  function persist(){","  const playerClip=")+"return persist;");
 assert.equal(save({setItem(k){if(k==="intro")throw Error("quota");}},"look","intro",{})(),true);
 assert.equal(save({setItem(){throw Error("quota");}},"look","intro",{})(),false);
 const retry=new Function("K","L","player","parts","bodies","status","initialProfile","initialModelRetry","loadInitialAvatar",cut("  function initialWardrobeReady(first){","  function loadInitialAvatar(){")+"return initialWardrobeReady;");
 let requests=0;const load=()=>requests++;
 const k={toast(){}},L=(a,b)=>a,parts=new Map([["p",{}]]),bodies=new Map([["m",{}]]);
 assert.equal(retry(k,L,{},parts,bodies,"ready",null,false,load)(false),true);
 assert.equal(retry(k,L,null,parts,bodies,"loading",null,false,load)(false),false);assert.equal(requests,0);
 assert.equal(retry(k,L,null,parts,bodies,"failed",null,false,load)(true),false);assert.equal(requests,0);
 assert.equal(retry(k,L,null,parts,bodies,"failed",null,false,load)(false),false);assert.equal(requests,1);
 assert.equal(retry(k,L,null,parts,bodies,"failed",{},true,load)(false),true);assert.equal(requests,1);
}

await verifyAvatarRecovery(fs.readFileSync(new URL('../integration/avatar/campus-avatar.js', import.meta.url),'utf8'), assert);
