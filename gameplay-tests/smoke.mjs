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
