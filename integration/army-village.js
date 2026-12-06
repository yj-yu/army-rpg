/* Original modeled rooflines for fictional civilian village buildings. */
(()=>{"use strict";const K=window.KRPG;
function gable(x,z,w,d,base,rise){
 const e=.34,lo=x-w/2-e,hi=x+w/2+e,a=z-d/2-e,c=z+d/2+e,innerA=z-d/2,innerC=z+d/2;
 const P=[],G=[];
 const quad=(out,a,b,c,d)=>out.push(...a,...b,...c,...a,...c,...d);
 const tri=(out,a,b,c)=>out.push(...a,...b,...c);
 const l=[lo,base,a],r=[hi,base,a],lf=[lo,base,c],rf=[hi,base,c],ra=[lo,base+rise,z],rb=[hi,base+rise,z];
 quad(P,l,ra,rb,r);quad(P,ra,lf,rf,rb);
 // Thickness, fascia and ridge all modeled; no collision-changing ground geometry.
 for(const [a,b] of [[l,r],[rf,lf],[l,ra],[ra,lf],[r,rb],[rb,rf]])quad(P,a,b,[b[0],b[1]-.14,b[2]],[a[0],a[1]-.14,a[2]]);
 for(const side of [-1,1]){const xx=x+side*w/2;const aa=[xx,base-.16,innerA],bb=[xx,base-.16,innerC],cc=[xx,base+rise,z];if(side<0)tri(G,aa,bb,cc);else tri(G,bb,aa,cc);}
 return {roof:P,gables:G,ridge:base+rise};
}
K.onBuilt(()=>{const T=K.T,S=K.armyVillage={ready:false,buildings:0,triangles:0},batches=new Map();
function append(key,p){if(!batches.has(key))batches.set(key,[]);batches.get(key).push(...p);S.triangles+=p.length/9}
const colors=["#735e4e","#6d7770","#59624c","#946d56","#6c6860"];
for(const b of K.D.b.filter(b=>b.id.startsWith("village-")&&!b.armyInterior)){const x=b.c[0],z=b.c[1],w=Math.max(...b.p.map(p=>p[0]))-Math.min(...b.p.map(p=>p[0])),d=Math.max(...b.p.map(p=>p[1]))-Math.min(...b.p.map(p=>p[1]));const top=Math.max(...b.p.map(p=>K.hAt(...p)))+b.h;const rise=Math.min(3.4,1.3+d*.11),g=gable(x,z,w,d,top+.08,rise);const roofKey=colors[S.buildings%colors.length];append("r"+roofKey,g.roof);append("g"+b.col,g.gables);S.buildings++}
for(const [key,positions] of batches){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();g.computeBoundingSphere();const m=new T.MeshStandardMaterial({color:key.slice(1),roughness:.88,side:T.DoubleSide});window.ArmyMaterials.apply(g,m,key[0]==="r"?"roof":"plaster");const mesh=new T.Mesh(g,m);mesh.name="army-village-"+key;mesh.castShadow=K.renderer.shadowMap.enabled;mesh.receiveShadow=K.renderer.shadowMap.enabled;K.scene.add(mesh)}
S.ready=true;
});})();