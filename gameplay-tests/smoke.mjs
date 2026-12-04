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
