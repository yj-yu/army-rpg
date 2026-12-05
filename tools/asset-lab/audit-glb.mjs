import fs from "node:fs";
import {pathToFileURL} from "node:url";
export function auditGLB(bytes,decode=b=>new TextDecoder("utf-8",{fatal:true}).decode(b)){
 const fail=m=>{throw Error(m)};
 if(bytes.length<20||bytes.length>8*1024*1024)fail("GLB size");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length)fail("header");
 let offset=12,j=null,bin=0;
 while(offset<bytes.length){if(offset+8>bytes.length)fail("chunk header");const n=v.getUint32(offset,true),kind=v.getUint32(offset+4,true);offset+=8;if(n%4||offset+n>bytes.length)fail("chunk length");if(kind===0x4e4f534a){if(j!==null||offset!==20)fail("JSON chunk");j=JSON.parse(decode(bytes.subarray(offset,offset+n)).trim())}else if(kind===0x004e4942){if(bin||j===null)fail("BIN chunk");bin=n}else fail("unknown chunk");offset+=n}
 if(!j||j.asset?.version!=="2.0"||!j.meshes?.length||!j.scenes?.length)fail("scene");
 if(j.extensionsRequired?.length)fail("required extension review");
 if(j.buffers?.length!==1||j.buffers[0].uri||!Number.isInteger(j.buffers[0].byteLength)||j.buffers[0].byteLength>bin||j.buffers[0].byteLength<=0)fail("buffer");
 for(const b of j.bufferViews||[]){if(b.buffer!==0||!Number.isInteger(b.byteLength)||b.byteLength<=0||!Number.isInteger(b.byteOffset||0)||(b.byteOffset||0)<0||(b.byteOffset||0)+b.byteLength>j.buffers[0].byteLength)fail("buffer view")}
 const images=j.images||[];if(images.length>12)fail("texture budget");for(const im of images)if(im.uri||!Number.isInteger(im.bufferView)||!j.bufferViews?.[im.bufferView]||!["image/png","image/jpeg"].includes(im.mimeType))fail("texture format");
 let triangles=0;for(const m of j.meshes)for(const p of m.primitives||[]){if((p.mode??4)!==4)fail("primitive");const pos=j.accessors?.[p.attributes?.POSITION];if(!pos||pos.type!=="VEC3"||pos.componentType!==5126||!Number.isInteger(pos.count)||pos.count<3||!j.bufferViews?.[pos.bufferView])fail("positions");const a=p.indices===undefined?pos:j.accessors?.[p.indices];if(!a||!Number.isInteger(a.count)||a.count%3||a.count<3)fail("triangle count");if(p.indices!==undefined&&(a.type!=="SCALAR"||![5121,5123,5125].includes(a.componentType)||!j.bufferViews?.[a.bufferView]))fail("indices");triangles+=a.count/3}
 if(!triangles||triangles>50000)fail("triangle budget");return {status:"structural-candidate-only",bytes:bytes.length,triangles,images:images.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{console.log(JSON.stringify(auditGLB(fs.readFileSync(process.argv[2])),null,2))}catch(e){console.error("REJECT:",e.message);process.exitCode=1}}
