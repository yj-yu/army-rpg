import assert from "node:assert/strict";
import {createCat} from "./cat-motion.mjs";
const h={x:0,z:0},p={x:12,z:0},flat=()=>0,open=()=>true,c=createCat(h);let prev=c.snapshot(),walk=false,rest=false;
for(let i=0;i<2000;i++){const v=c.step(.05,p,open,flat);assert(Math.hypot(v.x-prev.x,v.z-prev.z)<=.03400001);assert(Math.hypot(v.x,v.z)<=4.13);walk||=v.mode==="walk";rest||=v.mode==="rest";prev=v}assert(walk&&rest&&prev.restCount>2);
const before=c.snapshot();for(let i=0;i<100;i++){const v=c.step(.05,{x:before.x+1,z:before.z},open,flat);assert(v.mode==="greet"&&v.x===before.x&&v.z===before.z)}for(let i=0;i<100;i++)assert.equal(c.step(.05,p,open,flat,true).walked,before.walked);
for(const [pass,height] of [[()=>false,flat],[open,(x,z)=>Math.hypot(x,z)>.3?3:0]]){const a=createCat(h);for(let i=0;i<300;i++)assert.equal(a.step(.05,p,pass,height).walked,0)}assert.equal(c.step(NaN,p,open,flat).walked,before.walked);console.log("Cat pilot: bounded movement, rest, approach, modal, blocked routes and cliff checks passed");
