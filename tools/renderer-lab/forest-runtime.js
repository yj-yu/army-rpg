/* Optional experiment; does not change world placement or saves. */
(()=>{"use strict";
const forestChunks=function forestChunks(trees,cellSize=128){
 if(!Number.isFinite(cellSize)||cellSize<32||cellSize>512)throw Error("cellSize");
 const buckets=new Map();
 for(const t of trees){if(!Number.isFinite(t.x)||!Number.isFinite(t.z))throw Error("tree coordinates");const i=Math.floor(t.x/cellSize),j=Math.floor(t.z/cellSize),key=i+":"+j;if(!buckets.has(key))buckets.set(key,{i,j,trees:[]});buckets.get(key).trees.push(t)}
 return [...buckets.values()].sort((a,b)=>a.i-b.i||a.j-b.j);
};
function mount(K,mk,pine,decid,pl,dl){
 const chunks=[],size=128,SH=K.renderer.shadowMap.enabled&&K.tier==="high";
 for(const [g,arr,name] of [[pine,pl,"army-pines"],[decid,dl,"army-trees"]]){
  for(const c of forestChunks(arr,size)){
   const m=mk(g,c.trees,name);
   // World-space instance transforms are unchanged. Explicit per-batch bounding
   // sphere lets Three.js frustum-cull independent regions, including shadow views.
   m.computeBoundingSphere();m.computeBoundingBox();m.frustumCulled=true;
   chunks.push({mesh:m,i:c.i,j:c.j,count:c.trees.length});
  }
 }
 let elapsed=1,shadowTrees=0;
 const stats={mode:"chunked-forest-experiment",cellSize:size,trees:pl.length+dl.length,chunks:chunks.length,shadowTrees:0};
 K.onFrame(dt=>{
  elapsed+=Number.isFinite(dt)?dt:0;
  if(elapsed<.3)return;elapsed=0;shadowTrees=0;
  const p=K.player?.pos;
  if(!p)return;
  for(const c of chunks){
   const dx=Math.max(c.i*size-p.x,0,p.x-(c.i+1)*size),dz=Math.max(c.j*size-p.z,0,p.z-(c.j+1)*size);
   // High-tier shadow region with hysteresis, not a visibility or collision cutoff.
   c.mesh.castShadow=SH&&Math.hypot(dx,dz)<(c.mesh.castShadow?230:180);
   if(c.mesh.castShadow)shadowTrees+=c.count;
  }
  stats.shadowTrees=shadowTrees;
 });
 return stats;
}
window.ArmyForestLab={mount};
})();
