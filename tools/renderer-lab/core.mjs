export function forestChunks(trees,cellSize=128){
 if(!Number.isFinite(cellSize)||cellSize<32||cellSize>512)throw Error("cellSize");
 const buckets=new Map();
 for(const t of trees){if(!Number.isFinite(t.x)||!Number.isFinite(t.z))throw Error("tree coordinates");const i=Math.floor(t.x/cellSize),j=Math.floor(t.z/cellSize),key=i+":"+j;if(!buckets.has(key))buckets.set(key,{i,j,trees:[]});buckets.get(key).trees.push(t)}
 return [...buckets.values()].sort((a,b)=>a.i-b.i||a.j-b.j);
}
export function patchFlora(s){
 const changes=[
 ['const pineM=mk(pine,pl,"army-pines"),decM=mk(decid,dl,"army-trees");F.pines=pl.length;F.trees=dl.length;',`const forestLab=window.ArmyForestLab.mount(K,mk,pine,decid,pl,dl);F.lab=forestLab;F.pines=pl.length;F.trees=dl.length;`],
 ['const trunkMat=new T.MeshStandardMaterial({map:bark,roughness:1,vertexColors:true});','const trunkMat=new T.MeshStandardMaterial({map:bark,roughness:1,vertexColors:true,bumpMap:LOW?null:bark,bumpScale:HIGH?.085:.045});']
 ];
 for(const [a,b] of changes){if(s.split(a).length!==2)throw Error("Unsupported flora revision: "+a.slice(0,70));s=s.replace(a,b)}
 return s
}
export function patchHTML(s){const a='<script src="army-flora.js"></script>';if(s.split(a).length!==2)throw Error("Missing unique flora anchor");return s.replace(a,'<script src="army-forest-lab.js"></script><script src="army-flora-lab.js"></script>')}
