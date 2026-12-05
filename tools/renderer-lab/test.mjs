import assert from "node:assert/strict";
import {forestChunks,patchFlora,patchHTML} from "./core.mjs";
import fs from "node:fs";
const sample=[];for(let x=-1000;x<1000;x+=13)for(let z=-800;z<800;z+=17)sample.push({x,z,id:sample.length});
for(const size of [64,128,256]){const c=forestChunks(sample,size);assert.equal(c.flatMap(x=>x.trees).length,sample.length);assert.equal(new Set(c.flatMap(x=>x.trees.map(t=>t.id))).size,sample.length);assert.deepEqual(c,forestChunks(sample,size));for(const b of c)for(const t of b.trees)assert(Math.floor(t.x/size)===b.i&&Math.floor(t.z/size)===b.j);}
assert.throws(()=>forestChunks([{x:NaN,z:0}]));assert.throws(()=>forestChunks([],0));assert.deepEqual(forestChunks([]),[]);assert.throws(()=>patchHTML("no script"));assert.throws(()=>patchFlora("no hooks"));
const src=fs.readFileSync(new URL("../../integration/army-flora.js",import.meta.url),"utf8");const patched=patchFlora(src);new Function(patched);assert(patched.includes("ArmyForestLab.mount"));assert(patched.includes("bumpMap:LOW?null:bark"));assert(patchHTML('<script src="army-flora.js"></script>').includes("army-flora-lab.js"));new Function(fs.readFileSync(new URL("./forest-runtime.js",import.meta.url),"utf8"));
console.log("Forest placement, patch anchors, and syntax passed; not a browser benchmark.");
