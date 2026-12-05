/* Original fictional uniform styling. Existing articulated character rig, collisions and gait preserved. */
(()=>{"use strict";const K=window.KRPG,profiles={"player":{"base":"#65734e","shade":"#414b35","light":"#899477","accent":"#b6b29b","hat":true},"rookie":{"base":"#74805a","shade":"#4e593e","light":"#929b77","accent":"#b9b39a","hat":true},"senior":{"base":"#526447","shade":"#384536","light":"#798768","accent":"#a9ab8f","hat":true},"shop":{"base":"#797d62","shade":"#555b45","light":"#a1a48a","accent":"#c7bb99","hat":false},"cook":{"base":"#d3cfba","shade":"#b4b2a4","light":"#e4e0cd","accent":"#60704f","hat":false,"apron":true},"clerk":{"base":"#637052","shade":"#414d3c","light":"#899478","accent":"#b4b6a0","hat":true},"coach":{"base":"#465b53","shade":"#34483e","light":"#758d79","accent":"#c1c3ae","hat":false},"caretaker":{"base":"#7c795e","shade":"#585943","light":"#a49f7e","accent":"#c0ad83","hat":true}};
function fabricPixels(p,n=128){const a=new Uint8Array(n*n*4),hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),cs=[hex(p.base),hex(p.shade),hex(p.light)];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,i=(y*n+x)*4;const k=Math.sin(6.2831853*(u*3+v*2)+.9*Math.sin(v*6.2831853*5))+0.66*Math.cos(6.2831853*(u*5-v*3))+.34*Math.sin(6.2831853*(u*9+v*7));const c=cs[k>.68?1:k<-.76?2:0],grain=((x*17+y*31)%9)-4,thread=(x%2?1:-1)+(y%2?1:-1);for(let j=0;j<3;j++)a[i+j]=Math.max(0,Math.min(255,c[j]+grain+thread));a[i+3]=255}return a}
const cache=new Map(),uvCache=new WeakMap();
function uvGeometry(g){if(uvCache.has(g))return uvCache.get(g);const T=K.T,o=g.clone(),p=o.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv[2*i]=Math.atan2(x,z)/(2*Math.PI)+.5;uv[2*i+1]=y*2.6+.5}o.setAttribute("uv",new T.BufferAttribute(uv,2));uvCache.set(g,o);return o}
function wardrobe(id){if(cache.has(id))return cache.get(id);const T=K.T,p=profiles[id]||profiles.player,n=K.tier==="low"?64:128,t=new T.DataTexture(fabricPixels(p,n),n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
const cloth=new T.MeshStandardMaterial({map:t,color:"#ffffff",vertexColors:true,roughness:.93}),solid=new T.MeshStandardMaterial({color:p.shade,roughness:.86}),trim=new T.MeshStandardMaterial({color:p.accent,roughness:.85}),boot=new T.MeshStandardMaterial({color:"#333a31",roughness:.76});const w={p,cloth,solid,trim,boot};cache.set(id,w);return w}
// Keep the WORLD gait and collision root; rotate each leg at its actual hip.
let pelvisGeometry;
function connectHips(root,w){
 const T=K.T,u=root.userData;
 for(const [i,leg] of [u.legL,u.legR].entries()){
  const hip=u.hips[i];
  if(hip.parent!==leg||Math.abs(leg.position.y+hip.position.y-.75)>1e-6)throw Error("Army pinned hip adapter mismatch");
  leg.position.y+=hip.position.y;hip.position.y=0;
 }
 u.hipRestY=0;u.legRestY=.75; // 공용 캐릭터가 다리 높이로 앉음을 판단한다(기본 .36이면 늘 앉은 자세)
 if(!pelvisGeometry){pelvisGeometry=new T.SphereGeometry(1,24,16);const n=pelvisGeometry.attributes.position.count;pelvisGeometry.setAttribute("color",new T.BufferAttribute(new Float32Array(n*3).fill(1),3));}
 const pelvis=new T.Mesh(pelvisGeometry,w.cloth);pelvis.name="army-pelvis-cloth";pelvis.position.y=.785;pelvis.scale.set(.218,.17,.155);u.figure.add(pelvis);u.armyPelvis=pelvis;
}
// R03: modest original face silhouettes; preserve the pinned rig and shared mesh caches.
const identities={player:[1,1,1,0,"#242328"],rookie:[.96,1.025,.98,1,"#342820"],senior:[1.035,.98,1.015,2,"#202228"],shop:[1.07,.97,1.02,3,"#392b25"],cook:[1.05,.99,1.025,4,"#55514c"],clerk:[.97,1.01,.99,5,"#262522"],coach:[.99,1.015,1.01,6,"#272b30"],caretaker:[1.025,.98,1.005,7,"#57534d"]};
const identityHair=new Map();
function shapeIdentity(root,id){
 const T=K.T,u=root.userData,variant=identities[id]||identities.player,[width,height,depth,style,color]=variant;
 const head=u.torso.children.find(o=>o.isMesh&&Math.abs(o.position.y-1.65)<1e-6&&o.position.x===0&&o.scale.x===1);
 const hair=u.torso.children.find(o=>o.isMesh&&Math.abs(o.position.y-1.69)<1e-6&&o.position.x===0&&o.scale.x===1);
 if(!head||!hair)throw Error("Army pinned identity adapter mismatch");
 const face=new T.Group();face.name="army-face";face.position.y=1.65;
 const features=u.torso.children.filter(o=>o.isMesh&&o!==head&&o!==hair&&o.position.y>=1.58&&o.position.y<1.70);
 for(const o of [head,hair,...features]){o.position.y-=1.65;face.add(o)}
 face.scale.set(width,height,depth);u.torso.add(face);
 if(!identityHair.has(id)){
  const g=hair.geometry.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=Math.max(0,Math.min(1,(y+.035)/.17));
   const wave=Math.sin(x*18+style*.72)*Math.max(0,z+.09)*.055;
   const lift=(style%3-1)*.009+((style===3||style===6)?x*.10:0)+wave;
   p.setXYZ(i,x*(1+t*((style%4)-1.5)*.025),y+t*lift,z*(1+t*((style%3)-1)*.035));
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();identityHair.set(id,{g,m:new T.MeshStandardMaterial({color,roughness:.88,vertexColors:true})});
 }
 const h=identityHair.get(id);hair.geometry=h.g;hair.material=h.m;
 u.armyIdentity={head,hair,face,style};
}
function dress(root,id="player"){const T=K.T,u=root.userData,w=wardrobe(id),jacket=u.body.material;u.bag.visible=false;
for(const limb of [u.legL,u.legR])limb.traverse(o=>{if(o.isMesh){if(o.geometry.boundingSphere===null)o.geometry.computeBoundingSphere();const size=o.geometry.boundingSphere.radius;if(size>.19){o.geometry=uvGeometry(o.geometry);o.material=w.cloth}else{o.material=w.boot}}});
root.traverse(o=>{if(o.isMesh&&o.material===jacket){o.geometry=uvGeometry(o.geometry);o.material=w.cloth}});
connectHips(root,w);
shapeIdentity(root,id);
const group=new T.Group();group.name="army-uniform-details";u.torso.add(group);
function detail(g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);return o}
const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8);
for(const side of [-1,1]){
 const x=side*.105;detail(box,w.solid,x,1.12,.153,.15,.13,.021);detail(box,w.trim,x,1.187,.164,.15,.025,.018);detail(sphere,w.trim,x,1.14,.168,.010,.010,.006);
 const collar=detail(box,w.solid,side*.063,1.43,.086,.086,.098,.032);collar.rotation.z=side*.38;
 detail(box,w.solid,side*.215,1.367,0,.075,.025,.15);
}
detail(box,w.solid,0,1.12,.148,.022,.42,.018);detail(box,w.trim,-.10,1.285,.136,.13,.029,.018);
if(w.p.hat){const pts=[[0,0],[.137,0],[.141,.026],[.133,.083],[.109,.105],[0,.108]].map(p=>new T.Vector2(...p));const cap=new T.LatheGeometry(pts,24);detail(cap,w.solid,0,1.755,-.012,1,1,.95);const visor=new T.Shape();visor.moveTo(-.115,0);visor.quadraticCurveTo(0,-.12,.115,0);visor.quadraticCurveTo(0,.036,-.115,0);const vg=new T.ExtrudeGeometry(visor,{depth:.015,bevelEnabled:true,bevelSize:.006,bevelThickness:.004,bevelSegments:1,curveSegments:10});vg.rotateX(-Math.PI/2);detail(vg,w.solid,0,1.768,.095);detail(box,w.trim,0,1.807,.119,.048,.027,.012)}
if(w.p.apron){detail(box,w.solid,0,1.05,.161,.32,.43,.021);detail(box,w.trim,0,.94,.176,.17,.12,.014)}
root.userData.armyUniform={profile:id,details:group.children.length,textured:true};return root}
window.ArmyCharacter={dress};
})();