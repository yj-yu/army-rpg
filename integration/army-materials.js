/* Original deterministic surface textures, shared by Army architecture. No downloaded photos. */
(()=>{"use strict";const K=window.KRPG;
function makeSurface(kind,N){
 const color=new Uint8Array(N*N*4),height=new Uint8Array(color.length),roughness=new Uint8Array(color.length);
 const clamp=v=>Math.max(0,Math.min(255,Math.round(v))),tau=2*Math.PI;
 const hash=(x,y)=>{let k=Math.imul(x+29,374761393)^Math.imul(y+71,668265263);k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967295};
 function noise(u,v,f){let a=u*f,b=v*f,x=Math.floor(a),y=Math.floor(b),s=a-x,t=b-y;s=s*s*(3-2*s);t=t*t*(3-2*t);const get=(i,j)=>hash((i%f+f)%f,(j%f+f)%f);return (get(x,y)*(1-s)+get(x+1,y)*s)*(1-t)+(get(x,y+1)*(1-s)+get(x+1,y+1)*s)*t}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.25)/N,v=(y+.25)/N,i=(y*N+x)*4;const a=noise(u,v,4)-.5,b=noise(u,v,16)-.5,f=noise(u,v,31)-.5;let c=239,h=128,r=214;
 switch(kind){
 case "concrete":c=235+20*a+16*b+8*f;h=128+22*b+45*f;r=218+16*b;break;
 case "plaster":c=245+13*a+7*b+3*f;h=128+14*b+28*f;r=220+11*a;break;
 case "wood":{const g=Math.sin(tau*(v*18+.8*noise(u,v,4)+.22*Math.sin(u*tau*2)));c=235+15*g+10*a;h=128+23*g+14*f;r=175+18*g;break}
 case "fabric":{const g=Math.sin(tau*u*23)*Math.sin(tau*v*23);c=240+9*g+12*a+5*f;h=128+34*g+15*f;r=232+9*g+5*b;break}
 case "metal":{const g=Math.sin(tau*(u*27+.12*Math.sin(v*tau*3)));c=245+5*g+8*a;h=128+11*g+10*f;r=142+24*a+9*g;break}
 case "rubber":{const g=Math.pow(Math.max(0,Math.sin(u*tau*13)*Math.sin(v*tau*13)),5);c=239-13*g+9*b;h=128+38*g+15*f;r=236+8*b;break}
 case "roof":{const g=Math.pow(Math.max(0,Math.cos(tau*u*8)),14);c=237-22*g+14*a;h=128+42*g+17*f;r=197+13*b;break}
 default:throw Error("Unknown surface "+kind);
 }for(let k=0;k<3;k++){color[i+k]=clamp(c);height[i+k]=clamp(h);roughness[i+k]=clamp(r)}color[i+3]=height[i+3]=roughness[i+3]=255;
 }return {color,height,roughness}
}
const cache=new Map(),stats={surfaces:0,materials:0,ground:false,roof:false,ready:false};
function family(key){if(/^(wall|plaster|base|skirt|trim|notice)$/.test(key))return "plaster";if(key==="floor")return "concrete";if(key==="wood")return "wood";if(/^(mattress|blanket|pillow|seat)$/.test(key))return "fabric";if(/^(metal|steel|frame|tray)$/.test(key))return "metal";if(key==="rubber")return "rubber";if(key==="roof")return "roof";return null}
const span={concrete:1.2,plaster:1.6,wood:.85,fabric:.16,metal:.5,rubber:.32,roof:2};
function textures(kind){if(cache.has(kind))return cache.get(kind);const T=K.T,N=K.tier==="low"?64:128,data=makeSurface(kind,N);
function tex(a,color){const t=new T.DataTexture(a,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=Math.min(K.tier==="low"?2:8,K.renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t}
const item={map:tex(data.color,true),bumpMap:tex(data.height,false),roughnessMap:tex(data.roughness,false)};cache.set(kind,item);stats.surfaces=cache.size;return item}
function planar(g,metres){const p=g.attributes.position,n=g.attributes.normal;if(!p||!n)throw Error("Surface geometry requires normals");const uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));if(y>=x&&y>=z){uv[i*2]=p.getX(i)/metres;uv[i*2+1]=p.getZ(i)/metres}else if(x>=z){uv[i*2]=p.getZ(i)/metres;uv[i*2+1]=p.getY(i)/metres}else{uv[i*2]=p.getX(i)/metres;uv[i*2+1]=p.getY(i)/metres}}g.setAttribute("uv",new K.T.BufferAttribute(uv,2))}
function apply(g,m,key){const kind=family(key);if(!kind)return;const t=textures(kind);planar(g,span[kind]);m.map=t.map;m.roughnessMap=t.roughnessMap;m.roughness=kind==="metal"?.92:1;if(K.tier!=="low"){m.bumpMap=t.bumpMap;m.bumpScale=kind==="concrete"?.045:kind==="roof"?.035:kind==="fabric"?.008:.014}m.needsUpdate=true;stats.materials++}
window.ArmyMaterials={apply,stats};
K.onBuilt(()=>{const roof=K.buildingMeshes?.roofs;if(roof){apply(roof.geometry,roof.material,"roof");stats.roof=true}
const ground=K.ground;if(ground&&K.tier!=="low"){const t=textures("concrete").bumpMap.clone();t.repeat.set((K.bounds[2]-K.bounds[0])/2,(K.bounds[3]-K.bounds[1])/2);t.needsUpdate=true;ground.material.bumpMap=t;ground.material.bumpScale=.045;ground.material.needsUpdate=true;stats.ground=true}
stats.ready=true});
})();