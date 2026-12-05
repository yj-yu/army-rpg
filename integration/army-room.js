/* Original detailed walk-in barracks model, existing WORLD renderer. */
(()=>{"use strict";
const K=window.KRPG,{ROOM:R,roomInside,roomBlocked}=window.ArmyRoom,L=I18N.L;
K.onBuilt(()=>{
 const T=K.T,P=K.player,S=K.armyInterior={ready:false,inside:roomInside,blocked:roomBlocked,lockerCount:0,bedCount:R.beds.length};
 const group=new T.Group();group.name="army-original-walkable-barracks";group.position.set(R.x,K.hAt(R.x,R.z),R.z);K.scene.add(group);
 const roof=new T.Group();roof.name="army-barracks-roof";group.add(roof);S.roof=roof;
 const colors={plaster:"#b9c0ad",base:"#777d66",trim:"#596448",roof:"#505b4d",floor:"#acaaa0",seam:"#85877d",frame:"#637069",glass:"#8eafba",metal:"#526052",mattress:"#d6d1bd",blanket:"#526444",pillow:"#e3dfd1",wood:"#9b7755",light:"#fff4d8",notice:"#d5c8a4"};
 const batches=new Map();
 function add(geometry,key,x,y,z,target=group){const g=geometry.index?geometry.toNonIndexed():geometry;g.translate(x,y,z);const id=(target===roof?"roof:":"room:")+key;let b=batches.get(id);if(!b){b={p:[],n:[],key,target};batches.set(id,b)}for(const v of g.attributes.position.array)b.p.push(v);for(const v of g.attributes.normal.array)b.n.push(v);g.dispose();if(g!==geometry)geometry.dispose()}
 const box=(key,x,y,z,w,h,d,target)=>add(new T.BoxGeometry(w,h,d),key,x,y,z,target);
 function cushion(key,x,y,z,w,h,d,r){const s=new T.Shape();const a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);const g=new T.ExtrudeGeometry(s,{depth:Math.max(.01,h-.04),bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:4,steps:1});g.rotateX(-Math.PI/2);add(g,key,x,y,z)}
 // Continuous floor, tiled seams and skirting, actual opening and modeled window frames.
 box("floor",0,-.045,0,24,.12,15);
 for(let x=-11;x<=11;x+=1)box("seam",x,.017,0,.012,.005,14.35);
 for(let z=-7;z<=7;z+=1)box("seam",0,.017,z,23.35,.005,.012);
 for(const side of [-1,1]){box("plaster",side*11.83,1.95,0,.34,3.9,15);box("base",side*11.62,.2,0,.10,.4,14.35)}
 box("plaster",0,1.95,-7.33,23.32,3.9,.34);box("base",0,.2,-7.12,23.32,.4,.10);
 // South facade: real 2.7m-wide open doorway and four recessed windows.
 const windows=[-9,-5,5,9];const intervals=[[-11.66,-10.15],[-7.85,-6.15],[-3.85,-1.35],[1.35,3.85],[6.15,7.85],[10.15,11.66]];
 for(const [a,b] of intervals)box("plaster",(a+b)/2,1.95,7.33,b-a,3.9,.34);
 for(const x of windows){box("plaster",x,.50,7.33,2.3,1,.34);box("plaster",x,3.25,7.33,2.3,1.3,.34);box("glass",x,1.95,7.35,2.17,1.82,.05);for(const q of [-1,1]){box("frame",x+q*1.11,1.95,7.55,.09,1.95,.15);box("frame",x,1.95+q*.93,7.55,2.3,.08,.15)}box("frame",x,1.95,7.55,.055,1.8,.15);box("trim",x,.94,7.62,2.42,.08,.34)}
 box("plaster",0,3.35,7.33,2.7,1.1,.34);for(const x of [-1.35,1.35])box("trim",x,1.40,7.33,.12,2.8,.46);box("trim",0,2.77,7.33,2.8,.12,.46);
 box("trim",0,3.8,7.64,24,.22,.25);
 box("roof",0,4.02,0,24.65,.22,15.65,roof);
 for(const x of [-12.15,12.15])box("trim",x,3.92,0,.18,.38,15.65,roof);
 for(const z of [-7.7,7.7])box("trim",0,3.92,z,24.65,.38,.18,roof);
 // Original steel bed frame, rounded mattress and folded bedding meshes.
 for(const f of R.beds){const {x,z}=f;for(const dx of [-1.08,1.08])for(const dz of [-.43,.43]){box("metal",x+dx,.31,z+dz,.09,.62,.09);box("base",x+dx,.035,z+dz,.13,.07,.13)}for(const dz of [-.48,.48])box("metal",x,.50,z+dz,2.35,.10,.07);for(let j=0;j<12;j++)box("wood",x-1.1+j*.20,.54,z,.11,.045,.93);cushion("mattress",x,.58,z,2.22,.18,.94,.13);const head=x<0?-1:1;cushion("pillow",x+head*.73,.76,z,.52,.13,.66,.10);cushion("blanket",x-head*.39,.77,z,1.04,.09,.91,.07);for(let i=0;i<3;i++)box("blanket",x-head*.8+i*.085,.86,z,.018,.025,.88);for(const side of [-1,1]){box("metal",x+side*1.13,.82,z,.07,.61,.07);box("metal",x+side*1.13,1.08,z,.07,.06,1.02)}}
 // Dayroom furnishings kept against wall, no untracked obstacles in central aisle.
 box("notice",0,2.1,-7.105,2.5,1.05,.04);
 for(let i=0;i<5;i++){box("pillow",-1+i*.42,2.14,-7.075,.31,.65,.025);for(let j=0;j<4;j++)box("base",-1+i*.42,2.30-j*.09,-7.057,.21,.012,.008)}
 for(const x of [-7,0,7])for(const z of [-3,3])box("light",x,3.73,z,2.0,.10,.22,roof);
 // Material-batched meshes, not a draw call per component.
 for(const b of batches.values()){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));g.computeBoundingSphere();const m=new T.MeshStandardMaterial({color:colors[b.key],roughness:b.key==="glass"?.26:.78,metalness:["metal","frame"].includes(b.key)?.55:.05,emissive:b.key==="light"?colors.light:"#000000",emissiveIntensity:b.key==="light"?.8:0});window.ArmyMaterials.apply(g,m,b.key);const obj=new T.Mesh(g,m);obj.castShadow=K.renderer.shadowMap.enabled;obj.receiveShadow=K.renderer.shadowMap.enabled;b.target.add(obj)}
 const light=new T.PointLight("#fff1d6",1.6,18,1.4);light.position.set(0,3.45,0);light.visible=false;group.add(light);
 const sync=()=>{const inside=roomInside(P.pos.x,P.pos.z);roof.visible=!inside;light.visible=inside;S.active=inside};K.onFrame(sync);sync();
 const loader=new T.GLTFLoader();loader.loadAsync("models/original/olive_locker.glb").then(gl=>{for(const f of R.lockers){const obj=gl.scene.clone(true);obj.position.set(f.x,.02,f.z);obj.name="army-room-locker";group.add(obj);S.lockerCount++}S.ready=true}).catch(e=>{S.error=String(e);console.error("Army interior",e)});
});
})();