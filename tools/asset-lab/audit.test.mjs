import assert from "node:assert/strict";
import {auditGLB} from "./audit-glb.mjs";
function fixture(j){let s=JSON.stringify(j);s+=" ".repeat((4-s.length%4)%4);const a=new Uint8Array(28+s.length+36),d=new DataView(a.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,a.length,true);d.setUint32(12,s.length,true);d.setUint32(16,0x4e4f534a,true);for(let i=0;i<s.length;i++)a[20+i]=s.charCodeAt(i);d.setUint32(20+s.length,36,true);d.setUint32(24+s.length,0x004e4942,true);return a}
const base={"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0}],"meshes":[{"primitives":[{"attributes":{"POSITION":0}}]}],"buffers":[{"byteLength":36}],"bufferViews":[{"buffer":0,"byteLength":36}],"accessors":[{"bufferView":0,"type":"VEC3","componentType":5126,"count":3}]};
assert.equal(auditGLB(fixture(base)).triangles,1);
for(const mod of [j=>j.buffers[0].uri="https://example.com/x",j=>j.extensionsRequired=["EXT_meshopt_compression"],j=>j.accessors[0].count=150003,j=>j.bufferViews[0].byteLength=99,j=>j.images=[{uri:"x.png"}],j=>j.meshes[0].primitives[0].mode=1]){const j=JSON.parse(JSON.stringify(base));mod(j);assert.throws(()=>auditGLB(fixture(j)))}
console.log("7 synthetic structural checks passed; no neural asset generated.");
