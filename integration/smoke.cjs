const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");const root=path.resolve(process.argv[2]),out=process.argv[3],profile=process.argv[4]??"all";if(!["all","desktop","mobile"].includes(profile))throw Error("Usage: node integration/smoke.cjs SITE OUTPUT [all|desktop|mobile]");fs.mkdirSync(out,{recursive:true});const mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".glb":"model/gltf-binary"};const server=http.createServer((req,res)=>{const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);if(!p.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(p,(e,data)=>{if(e)return res.writeHead(404).end();res.setHeader("Content-Type",mime[path.extname(p)]||"application/octet-stream");res.end(data)})});(async()=>{let browser;try{await new Promise(r=>server.listen(0,"127.0.0.1",r));browser=await chromium.launch({args:["--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"]});for(const [name,opts] of [["desktop",{viewport:{width:1280,height:800}}],["mobile",{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]].filter(([name])=>profile==="all"||profile===name)){const p=await browser.newPage(opts),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});try{await p.goto("http://127.0.0.1:"+server.address().port+"/index.html?gfx=low&weather=off");await p.waitForFunction(()=>window.__g?.armyInterior?.ready&&window.__g?.armyPX?.ready&&window.__g?.armyCanteen?.ready&&window.__g?.armyGym?.ready&&window.__g?.armyProps?.ready&&window.__g?.armyLife?.ready&&window.__g?.armyQuest?.ready&&window.__g?.cityPlacesReady&&window.__g?.renderer.info.render.calls>0,{},{timeout:90000});const v=await p.evaluate(()=>{const k=window.__g;return {pos:k.player.pos.toArray(),fictional:k.D.fictional,buildings:k.D.b.length,assets:k.armyProps.loaded,original:k.armyProps.originalLoaded,containerBlocked:k.player.blocked(-190,25),fitness:k.armyProps.fitnessLoaded,fitnessBlocked:[124,133,142].every(z=>k.player.blocked(153,z)),fitnessWalkway:!k.player.blocked(157,133),clock:!!k.clock,sky:!!k.skyDome,nature:!!k.nature,blocked:k.player.blocked(k.player.pos.x,k.player.pos.z)}});assert(v.fictional&&v.buildings===27&&v.assets===2&&v.original===2&&v.containerBlocked&&v.fitness===3&&v.fitnessBlocked&&v.fitnessWalkway&&v.clock&&v.sky&&v.nature&&!v.blocked,JSON.stringify(v));const grove=await p.evaluate(()=>{const k=window.__g,f=window.ArmyFlora;return {ready:f?.ready,count:f?.extraTrees,budget:f?.extraTrees<=180,dry:f?.extraSites?.every(p=>k.waterAt(p.x,p.z)==null)}});assert(grove.ready&&grove.count>0&&grove.budget&&grove.dry,JSON.stringify(grove));const uniform=await p.evaluate(()=>{const k=window.__g,p=k.player.mesh,actors=k.armyLife.actors.filter(a=>a.mesh);return {player:p.userData.armyUniform?.profile,bag:p.userData.bag.visible,details:p.userData.armyUniform?.details,cloth:p.userData.body.material.map?.isDataTexture,profiles:actors.map(a=>a.mesh.userData.armyUniform?.profile),rig:!!p.userData.knees&&!!p.userData.hips}});assert(uniform.player==="player"&&!uniform.bag&&uniform.details>=14&&uniform.cloth&&new Set(uniform.profiles).size===7&&uniform.rig,JSON.stringify(uniform));// P0: exercise the real collapsed Ops drawer, not hidden DOM buttons or forced clicks.
const clickFeature=async selector=>{
 const target=p.locator(selector);
 await target.waitFor({state:"attached"});
 const inDrawer=await target.evaluate(el=>Boolean(el.closest("#menu")));
 if(inDrawer){
  const drawer=p.locator("#menu"),toggle=p.locator("#army-btn-menu");
  if(!await drawer.isVisible())await toggle.click();
  await drawer.waitFor({state:"visible"});
  assert.equal(await toggle.getAttribute("aria-expanded"),"true","Ops drawer must be open before "+selector);
  await target.click();
  await drawer.waitFor({state:"hidden"});
  assert.equal(await toggle.getAttribute("aria-expanded"),"false","Ops drawer must close after "+selector);
 }else await target.click();
};
// P0 HUD regression: the progression summary must live inside the title panel, not over it or the map.
await p.waitForFunction(()=>{const header=document.querySelector("#hud header"),badge=document.getElementById("army-journey-hud"),mini=document.getElementById("mini"),toasts=document.getElementById("toasts");if(!header||!badge||!mini||!toasts||!badge.textContent)return false;const h=header.getBoundingClientRect(),b=badge.getBoundingClientRect(),m=mini.getBoundingClientRect();return header.contains(badge)&&b.width>0&&b.left>=h.left&&b.right<=h.right&&b.top>=h.top&&b.bottom<=h.bottom&&h.right<=m.left&&badge.scrollWidth<=badge.clientWidth&&toasts.getBoundingClientRect().top>=h.bottom+7},{},{timeout:10000});
console.log(name+" HUD: progress inside header, map and toast separation verified");
// R03: assert actual live player and NPC identity meshes, and capture a portrait contact sheet.
const identitiesQA=await p.evaluate(()=>{
 const K=window.__g,T=K.T,live=[K.player.mesh,...K.armyLife.actors.filter(a=>a.mesh).map(a=>a.mesh)];
 const ids=live.map(r=>r.userData.armyUniform.profile),styles=new Set(),scales=new Set(),geometries=new Set();
 if(live.length!==8)throw Error("Expected eight live character meshes");
 for(const r of live){
  const {head,hair,face,style}=r.userData.armyIdentity;
  if(head.parent!==face||hair.parent!==face||face.parent!==r.userData.torso||face.children.length!==12||!head.visible||!hair.visible||![...hair.geometry.attributes.normal.array].every(Number.isFinite))throw Error("Identity geometry "+r.userData.armyUniform.profile);
  styles.add(style);scales.add(face.scale.toArray().join(","));geometries.add(hair.geometry.uuid);
 }
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 try{
  renderer.setSize(800,400);renderer.setClearColor(0xc3c7b9);renderer.setScissorTest(true);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.05,8);
  camera.position.set(.48,1.56,1.3);camera.lookAt(0,1.43,0);
  scene.add(new T.HemisphereLight(0xffffff,0x8b8a75,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(3,4,4);scene.add(light);
  for(let i=0;i<ids.length;i++){
   const model=K.makeStudent("#5e6b43",ids[i]);if(model.userData.armyIdentity.hair.geometry!==live[i].userData.armyIdentity.hair.geometry)throw Error("Uncached hair geometry");
   scene.add(model);renderer.setViewport(i%4*200,(1-Math.floor(i/4))*200,200,200);renderer.setScissor(i%4*200,(1-Math.floor(i/4))*200,200,200);renderer.render(scene,camera);scene.remove(model);
  }
  return {ids,styles:styles.size,scales:scales.size,geometries:geometries.size,image:renderer.domElement.toDataURL("image/png")};
 }finally{renderer.dispose()}
});
assert.equal(identitiesQA.styles,8);assert.equal(identitiesQA.scales,8);assert.equal(identitiesQA.geometries,8);
fs.writeFileSync(path.join(out,name+"-identity-portraits.png"),Buffer.from(identitiesQA.image.split(",")[1],"base64"));
console.log(name+" identity: eight actual live meshes, cached hair geometries and portrait render");
// RIG-004: sample actual mesh geometry, not just joint coordinates.
const hipQA=await p.evaluate(()=>{
 const K=window.__g,T=K.T,v=new T.Vector3(),inv=new T.Matrix4();
 function overlap(mesh,pelvis){
  const a=mesh.geometry.attributes.position;let n=0;
  inv.copy(pelvis.matrixWorld).invert();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);if(v.lengthSq()<.96)n++;}
  return n;
 }
 const live=[K.player.mesh,...K.armyLife.actors.filter(a=>a.mesh).map(a=>a.mesh)];
 if(live.length!==8||live.some(r=>!r.userData.armyPelvis?.isMesh||!r.userData.armyPelvis.visible))throw Error("Live rig missing pelvis");
 let poses=0,min=[Infinity,Infinity,Infinity],drift=0;
 for(const id of ["player","rookie","senior","shop","cook","clerk","coach","caretaker"]){
  const r=K.makeStudent("#5e6b43",id),u=r.userData;
  r.updateMatrixWorld(true);
  const rest=u.hips.map(h=>h.getWorldPosition(new T.Vector3()));
  for(const [run,air,amount] of [[false,false,0],[false,false,.5],[false,false,1],[true,false,1],[false,true,1]])for(let j=0;j<16;j++){
   K.humanGait(r,j*Math.PI/8,run,air,amount);r.updateMatrixWorld(true);
   const counts=[overlap(u.body,u.armyPelvis),...u.hips.map(h=>overlap(h.children[0],u.armyPelvis))];
   min=min.map((n,i)=>Math.min(n,counts[i]));
   for(let i=0;i<2;i++)drift=Math.max(drift,u.hips[i].getWorldPosition(new T.Vector3()).distanceTo(rest[i]));
   poses++;
  }
 }
 return {poses,min,drift};
});
assert(hipQA.poses===640&&hipQA.min.every(n=>n>=12)&&hipQA.drift<1e-6,JSON.stringify(hipQA));
console.log(name+" rig geometry: "+JSON.stringify(hipQA));
const villageCheck=await p.evaluate(()=>{const k=window.__g;return {ready:k.armyVillage?.ready,buildings:k.armyVillage?.buildings,triangles:k.armyVillage?.triangles}});assert(villageCheck.ready&&villageCheck.buildings===7&&villageCheck.triangles===126,JSON.stringify(villageCheck));const materialCheck=await p.evaluate(()=>{const k=window.__g,s=window.ArmyMaterials.stats;let mapped=0;k.scene.traverse(o=>{if(o.isMesh&&o.material?.map?.isDataTexture&&o.geometry?.attributes?.uv)mapped++});return {ready:s.ready,surfaces:s.surfaces,materials:s.materials,roof:s.roof,mapped}});assert(materialCheck.ready&&materialCheck.surfaces===7&&materialCheck.materials>=20&&materialCheck.roof&&materialCheck.mapped>=20,JSON.stringify(materialCheck));const room=await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.ROOM;return {beds:k.armyInterior.bedCount,lockers:k.armyInterior.lockerCount,door:!k.player.blocked(r.x,r.z+7.3),aisle:!k.player.blocked(r.x,r.z),walls:[[3,7.3],[-11.7,0],[0,-7.3]].every(([x,z])=>k.player.blocked(r.x+x,r.z+z)),furniture:[...r.beds,...r.lockers].every(f=>k.player.blocked(r.x+f.x,r.z+f.z)),level:Math.abs(k.hAt(r.x-10,r.z-6)-k.hAt(r.x+10,r.z+6))<.04}});assert(room.beds===8&&room.lockers===6&&room.door&&room.aisle&&room.walls&&room.furniture&&room.level,JSON.stringify(room));await p.evaluate(()=>{window.__g.player.cam.dist=5.5});
const move=()=>p.waitForFunction(pos=>Math.hypot(window.__g.player.pos.x-pos[0],window.__g.player.pos.z-pos[2])>.25,v.pos,{timeout:45000});if(name==="desktop"){await p.keyboard.down("w");try{await move();await p.screenshot({path:path.join(out,name+"-rig-walk.png")})}finally{await p.keyboard.up("w")}}else{const box=await p.locator("#stick").boundingBox();assert(box);const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height*.17),id:1}]});try{await move();await p.screenshot({path:path.join(out,name+"-rig-walk.png")})}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}await p.evaluate(()=>{window.__g.player.cam.dist=14});await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.ROOM;k.player.clearInput();k.player.pos.set(r.x,k.hAt(r.x,r.z+10),r.z+10);k.player.cam.yaw=0;});
const enter=()=>p.waitForFunction(()=>window.__g.armyInterior.active&&window.__g.player.pos.z<window.ArmyRoom.ROOM.z+5.7,{},{timeout:45000});
if(name==="desktop"){await p.keyboard.down("w");try{await enter()}finally{await p.keyboard.up("w")}}else{const box=await p.locator("#stick").boundingBox();const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height*.17),id:1}]});try{await enter()}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}
assert(await p.evaluate(()=>!window.__g.armyInterior.roof.visible));await p.screenshot({path:path.join(out,name+"-barracks.png")});
await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.cam.yaw=0});
const exitRoom=()=>p.waitForFunction(()=>{const k=window.__g,r=window.ArmyRoom.ROOM;return !k.armyInterior.active&&k.armyInterior.roof.visible&&k.player.pos.z>r.z+r.depth/2+.4},{},{timeout:45000});
if(name==="desktop"){await p.keyboard.down("s");try{await exitRoom()}finally{await p.keyboard.up("s")}}else{const box=await p.locator("#stick").boundingBox();assert(box);const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height*.83),id:1}]});try{await exitRoom()}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}
assert(await p.evaluate(()=>!window.__g.player.blocked(window.__g.player.pos.x,window.__g.player.pos.z)));await p.screenshot({path:path.join(out,name+"-barracks-exit.png")});
await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(0,k.hAt(0,0),0)});
const px=await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.PX;return {fixtures:k.armyPX.fixtures,goods:k.armyPX.goods,door:!k.player.blocked(r.x,r.z+4.8),aisle:!k.player.blocked(r.x,r.z),wall:k.player.blocked(r.x+3,r.z+4.8),furniture:r.fixtures.every(f=>k.player.blocked(r.x+f.x,r.z+f.z)),level:Math.abs(k.hAt(r.x-6,r.z-4)-k.hAt(r.x+6,r.z+4))<.04}});assert(px.fixtures===6&&px.goods>50&&px.door&&px.aisle&&px.wall&&px.furniture&&px.level,JSON.stringify(px));await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.PX;k.player.clearInput();k.player.pos.set(r.x,k.hAt(r.x,r.z+7),r.z+7);k.player.cam.yaw=0;});const enterPX=()=>p.waitForFunction(()=>window.__g.armyPX.active&&window.__g.player.pos.z<window.ArmyRoom.PX.z+3.2,{},{timeout:45000});
if(name==="desktop"){await p.keyboard.down("w");try{await enterPX()}finally{await p.keyboard.up("w")}}else{const box=await p.locator("#stick").boundingBox();const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height*.17),id:1}]});try{await enterPX()}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}
assert(await p.evaluate(()=>!window.__g.armyPX.roof.visible&&window.__g.armyInterior.roof.visible));await p.screenshot({path:path.join(out,name+"-px.png")});await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(0,k.hAt(0,0),0)});await p.waitForFunction(()=>window.__g.armyPX.roof.visible);
const dining=await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.CANTEEN;return {tables:k.armyCanteen.tables,trays:k.armyCanteen.trays,door:!k.player.blocked(r.x,r.z+6.8),aisle:!k.player.blocked(r.x,r.z),wall:k.player.blocked(r.x+3,r.z+6.8),furniture:r.fixtures.every(f=>k.player.blocked(r.x+f.x,r.z+f.z)),level:Math.abs(k.hAt(r.x-9,r.z-5)-k.hAt(r.x+9,r.z+5))<.04}});assert(dining.tables===4&&dining.trays===32&&dining.door&&dining.aisle&&dining.wall&&dining.furniture&&dining.level,JSON.stringify(dining));await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.CANTEEN;k.player.clearInput();k.player.pos.set(r.x,k.hAt(r.x,r.z+9),r.z+9);k.player.cam.yaw=0});const enterDining=()=>p.waitForFunction(()=>window.__g.armyCanteen.active&&window.__g.player.pos.z<window.ArmyRoom.CANTEEN.z+5.2,{},{timeout:45000});
if(name==="desktop"){await p.keyboard.down("w");try{await enterDining()}finally{await p.keyboard.up("w")}}else{const box=await p.locator("#stick").boundingBox();const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height*.17),id:1}]});try{await enterDining()}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}
assert(await p.evaluate(()=>!window.__g.armyCanteen.roof.visible&&window.__g.armyPX.roof.visible&&window.__g.armyInterior.roof.visible));await p.screenshot({path:path.join(out,name+"-canteen.png")});await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(0,k.hAt(0,0),0)});await p.waitForFunction(()=>window.__g.armyCanteen.roof.visible);

const gym=await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.GYM;return {equipment:k.armyGym.equipment,door:!k.player.blocked(r.x,r.z+9.3),aisle:!k.player.blocked(r.x,r.z),wall:k.player.blocked(r.x+3,r.z+9.3),furniture:r.fixtures.every(f=>k.player.blocked(r.x+f.x,r.z+f.z)),level:Math.abs(k.hAt(r.x-12,r.z-7)-k.hAt(r.x+12,r.z+7))<.04}});assert(gym.equipment===8&&gym.door&&gym.aisle&&gym.wall&&gym.furniture&&gym.level,JSON.stringify(gym));await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.GYM;k.player.clearInput();k.player.pos.set(r.x,k.hAt(r.x,r.z+12),r.z+12);k.player.cam.yaw=0});const enterGym=()=>p.waitForFunction(()=>window.__g.armyGym.active&&window.__g.player.pos.z<window.ArmyRoom.GYM.z+7.7,{},{timeout:45000});
if(name==="desktop"){await p.keyboard.down("w");try{await enterGym()}finally{await p.keyboard.up("w")}}else{const box=await p.locator("#stick").boundingBox();const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height*.17),id:1}]});try{await enterGym()}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}
assert(await p.evaluate(()=>!window.__g.armyGym.roof.visible&&window.__g.armyCanteen.roof.visible));await p.screenshot({path:path.join(out,name+"-gym.png")});await p.evaluate(()=>{const k=window.__g,r=window.ArmyRoom.GYM,f=r.fixtures[0];k.player.clearInput();k.player.pos.set(r.x+f.x+1.8,k.hAt(r.x+f.x+1.8,r.z+f.z),r.z+f.z)});assert(await p.evaluate(()=>window.__g.armyGym.floorGraphic));await clickFeature("#b-army-fitness");assert(await p.locator("#army-fitness").isVisible());await p.locator("#army-fitness-choice-1").click();for(const i of [0,1,0,2,1,2])await p.locator("#army-fitness-choice-"+i).click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("army.fitness.v1")).treadmill),90);await p.locator("#army-fitness-close").click();await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(0,k.hAt(0,0),0)});await p.waitForFunction(()=>window.__g.armyGym.roof.visible);
await clickFeature("#b-places");assert(await p.locator("#place-list button:not(:disabled)").count()>0);await p.locator("#place-list button:not(:disabled)").first().click();await clickFeature("#b-clear");const life=await p.evaluate(()=>{const k=window.__g;return {actors:k.armyLife.actors.length,humans:k.armyLife.actors.filter(a=>a.mesh?.visible&&!k.player.blocked(a.mesh.position.x,a.mesh.position.z)).length}});assert.equal(life.actors,8);assert.equal(life.humans,7);
// Actual local NPC walk: stage only player position on a dry site, not NPC movement or clock.
const walker=await p.evaluate(()=>{
 const k=window.__g,S=k.armyLife,P=k.player;
 for(const a of S.actors){if(!a.anchor||!a.mesh.visible)continue;
  const o=a.mesh.position;
  for(let i=0;i<8;i++){const t=i*Math.PI/4,x=o.x+11*Math.cos(t),z=o.z+11*Math.sin(t);
   if(P.blocked(x,z)||k.waterAt(x,z)!=null)continue;
   const safe=(x,z)=>!P.blocked(x,z)&&k.waterAt(x,z)==null&&Math.hypot(x-P.pos.x,z-P.pos.z)>4.5&&S.actors.every(n=>n===a||!n.anchor||!n.mesh.visible||Math.hypot(x-n.mesh.position.x,z-n.mesh.position.z)>1.05);
   P.clearInput();P.pos.set(x,k.hAt(x,z),z);
   if(!Array.from({length:8},(_,j)=>({x:a.anchor.x+2.2*Math.cos(j*Math.PI/4),z:a.anchor.z+2.2*Math.sin(j*Math.PI/4)})).some(q=>window.ArmyNpcWalk.routeClear(o,q,safe,k.hAt)))continue;
   return {id:a.id,start:a.walked||0,view:[x,z]};
  }
 }return null;
});
assert(walker,"no dry NPC walk test position");
await p.waitForFunction(w=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===w.id),v=a.mesh.position;return a.walked>w.start+.25&&a.moving&&!k.player.blocked(v.x,v.z)&&k.waterAt(v.x,v.z)==null&&Math.hypot(v.x-a.anchor.x,v.z-a.anchor.z)<=2.21},walker,{timeout:45000});
await p.screenshot({path:path.join(out,name+"-npc-local-walk.png")});
// The movement flag can become false at a waypoint before the next game frame
// observes the staged player. Wait for the actual proximity hold AND idle together.
const localStop=await p.evaluate(w=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===w.id);k.player.clearInput();k.player.pos.copy(a.mesh.position);return {id:w.id,x:a.mesh.position.x,z:a.mesh.position.z,walked:a.walked}},walker);
await p.waitForFunction(w=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===w.id);return a.nearPlayer&&!a.moving&&Math.hypot(k.player.pos.x-a.mesh.position.x,k.player.pos.z-a.mesh.position.z)<=6},localStop,{timeout:15000});
const hold=await p.evaluate(w=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===w.id);return {near:a.nearPlayer,moving:a.moving,d:Math.hypot(k.player.pos.x-a.mesh.position.x,k.player.pos.z-a.mesh.position.z),drift:Math.hypot(a.mesh.position.x-w.x,a.mesh.position.z-w.z),walked:a.walked-w.walked}},localStop);
assert(hold.near&&!hold.moving&&hold.d<=6&&hold.drift<.4&&hold.walked<.4,JSON.stringify(hold));
console.log(name+" NPC local walk and approach stop passed");
// Return to the already checked dry observation point, not a manipulated NPC state.
const resumed=await p.evaluate(w=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===w.id),[x,z]=w.view;k.player.clearInput();k.player.pos.set(x,k.hAt(x,z),z);return {id:w.id,start:a.walked}},walker);
await p.waitForFunction(w=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===w.id),v=a.mesh.position;return !a.nearPlayer&&a.moving&&a.walked>w.start+.2&&!k.player.blocked(v.x,v.z)&&k.waterAt(v.x,v.z)==null},resumed,{timeout:45000});
console.log(name+" NPC resumed local routine after player left");
await clickFeature("#b-army-journal");assert(await p.locator("#army-journal").isVisible());assert(await p.locator("#army-journal h3").count()>=4);await p.locator("#army-journal-close").click();await p.evaluate(()=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="rookie");k.player.pos.copy(a.mesh.position);});if(name==="desktop")await p.keyboard.press("e");else await p.locator("#b-act").click();await p.waitForFunction(()=>window.__g.armyLife.lastTalk==="rookie");await p.waitForFunction(()=>{const c=document.getElementById("card"),h=document.querySelector("#hud header");return !c.hidden&&c.getBoundingClientRect().top>=h.getBoundingClientRect().bottom+7},{},{timeout:10000});console.log(name+" HUD: actual NPC dialogue below header");assert(await p.locator("#army-meme-line").isVisible());assert.equal(await p.evaluate(()=>window.__g.armyMemes.snapshot().seen.length),1);const firstContext=await p.locator("#army-npc-context").getAttribute("data-line-id");assert(firstContext?.startsWith("rookie-"));await p.locator("#card button").click();if(name==="desktop")await p.keyboard.press("e");else await p.locator("#b-act").click();await p.waitForFunction(()=>!document.getElementById("card").hidden&&!!document.getElementById("army-npc-context"));const repeatId=await p.locator("#army-npc-context").getAttribute("data-line-id");assert(repeatId?.startsWith("rookie-")&&repeatId!==firstContext);await p.locator("#card button").click();await clickFeature("#b-army-journal");await p.locator("#army-meme-start-blanket").click();await p.locator("#army-meme-step-align").click();assert.equal(await p.evaluate(()=>window.__g.armyMemes.snapshot().done.length),0);for(const id of ["spread","align","fold"])await p.locator("#army-meme-step-"+id).click();assert.deepEqual(await p.evaluate(()=>window.__g.armyMemes.snapshot().done),["blanket"]);await p.locator("#army-journal-close").click();await clickFeature("#b-army-quest");assert(await p.locator("#army-quest").isVisible());await p.locator("#army-quest-close").click();const approach=async id=>{await p.evaluate(id=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===id);k.player.pos.copy(id==="cat"?k.armyProps.cat.position:a.mesh.position)},id);await clickFeature("#b-army-quest")};await approach("rookie");await p.locator("#army-quest-talk").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"sock-search");await p.locator("#army-quest-close").click();await approach("senior");await p.locator("#army-quest-talk").click();await p.locator("#army-quest-close").click();await approach("caretaker");await p.locator("#army-sort-sock-recycling").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"laundry");await p.locator("#army-sort-sock-laundry").click();await p.locator("#army-sort-bottle-recycling").click();await p.locator("#army-sort-keyring-lost-found").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"choice");await p.locator("#army-quest-close").click();await approach("rookie");await p.locator("#army-choice-return").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.snapshot().xp),30);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("army.story.v1")).xp),30);await p.locator("#army-arc-px-festival").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"menu");await p.locator("#army-quest-close").click();await approach("shop");await p.locator("#army-choice-sweet").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"chef");await p.locator("#army-quest-close").click();await approach("cook");await p.locator("#army-order-label").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"chef");await p.locator("#army-order-base").click();await p.locator("#army-order-topping").click();await p.locator("#army-order-label").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"festival");await p.locator("#army-quest-close").click();await approach("coach");await p.locator("#army-quest-talk").click();await p.locator("#army-quest-close").click();await approach("shop");await p.locator("#army-quest-collect").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.snapshot().xp),80);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("army.story.v1")).xp),80);await p.locator("#army-arc-paperwork-picnic").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"request");await p.locator("#army-quest-close").click();await approach("clerk");await p.locator("#army-quest-talk").click();await p.locator("#army-sort-sun-nature").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"sort");await p.locator("#army-sort-sun-weather").click();await p.locator("#army-sort-leaf-nature").click();await p.locator("#army-sort-drop-water").click();await p.locator("#army-quest-close").click();await approach("caretaker");await p.locator("#army-quest-collect").click();await p.locator("#army-quest-close").click();await approach("cat");await p.locator("#army-quest-photo").click();assert(await p.locator("#army-picnic-photo").isVisible());assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("army.story.v1")).xp),130);await p.locator("#army-arc-farewell").click();await p.locator("#army-quest-close").click();await approach("rookie");await p.locator("#army-quest-talk").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"river");await p.locator("#army-quest-close").click();const approachZone=async id=>{await p.evaluate(id=>{const k=window.__g,z=k.armyLife.zones.get(id),[x,y]=z.local;if(k.player.blocked(x,y))throw Error("Blocked quest viewpoint "+id);k.player.pos.set(x,k.hAt(x,y),y)},id);await clickFeature("#b-army-quest")};await approach("rookie");assert.equal(await p.locator("#army-quest-photo").count(),0);await p.locator("#army-quest-close").click();await approachZone("river");await p.locator("#army-quest-photo").click();assert(await p.locator("#army-picnic-photo").isVisible());assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"peak");await p.locator("#army-quest-close").click();await approachZone("peak");await p.locator("#army-quest-visit").click();assert.equal(await p.evaluate(()=>window.__g.armyQuest.stage().id),"ending");await p.locator("#army-quest-close").click();await approach("rookie");await p.locator("#army-choice-letter").click();const finale=await p.evaluate(()=>JSON.parse(localStorage.getItem("army.story.v1")));assert.equal(finale.xp,230);assert.equal(finale.completed.length,4);assert(finale.unlocks.includes("veteran-mode"));await p.locator("#army-quest-close").click();await p.evaluate(()=>{const k=window.__g,a=k.armyJourney.markers.find(a=>a.id==="sock");if(!a)throw Error("Missing world relic");k.player.clearInput();k.player.pos.set(a.mesh.position.x,k.hAt(a.mesh.position.x,a.mesh.position.z),a.mesh.position.z)});await p.waitForFunction(()=>window.__g.armyJourney.snapshot().known.includes("sock"));assert(await p.evaluate(()=>{const k=window.__g;return k.armyJourney.ready&&k.armyJourney.markers.length===12&&!k.armyJourney.markers.find(a=>a.id==="sock").mesh.visible&&JSON.parse(localStorage.getItem("army.journey.v1")).known.includes("sock")}));await clickFeature("#b-army-journey");assert(await p.locator("#army-journey").isVisible());assert(await p.locator("#army-claim-lost-and-found").isDisabled());await p.locator("#army-journey-close").click();await clickFeature("#b-army-incidents");await p.locator("#army-incident-start-laundry").click();assert(await p.evaluate(()=>window.__g.armyIncidents.objects.length===4));for(let i=0;i<4;i++){await p.evaluate(i=>{const k=window.__g,o=k.armyIncidents.objects[i].mesh;k.player.pos.set(o.position.x,k.hAt(o.position.x,o.position.z),o.position.z)},i);await p.waitForFunction(i=>window.__g.armyIncidents.snapshot().found.includes(i),i)}await p.evaluate(()=>{const k=window.__g,[x,z]=k.armyIncidents.home;k.player.pos.set(x,k.hAt(x,z),z)});await clickFeature("#b-army-incidents");await p.locator("#army-incident-finish").click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("army.incidents.v1")).xp),45);await p.locator("#army-incidents-close").click();
// R06: actual player input must move the visible ball before a real shot.
await p.waitForFunction(()=>window.__g.armyFutsal?.ready);
await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(119,k.hAt(119,135),135);k.player.cam.yaw=0});
await p.locator("#army-futsal-start").click();await p.waitForFunction(()=>window.__g.armyFutsal.snapshot().phase==="dribble");
const dribbleStart=await p.evaluate(()=>{const k=window.__g;return {px:k.player.pos.x,x:k.armyFutsal.snapshot().x}});
const dribble=()=>p.waitForFunction(start=>{const k=window.__g,s=k.armyFutsal.snapshot(),b=k.scene.getObjectByName("army-futsal-ball");return k.player.pos.x>start.px+.3&&s.x>start.x+.2&&b?.visible&&Math.abs(b.position.x-s.x)<.02},dribbleStart,{timeout:45000});
if(name==="desktop"){await p.keyboard.down("d");try{await dribble()}finally{await p.keyboard.up("d")}}else{const box=await p.locator("#stick").boundingBox();assert(box);const x=Math.round(box.x+box.width*.83),y=Math.round(box.y+box.height/2);const hit=await p.evaluate(({x,y})=>{const stick=document.getElementById("stick"),target=document.elementFromPoint(x,y),hud=document.getElementById("army-futsal-hud").getBoundingClientRect();return {ok:stick.contains(target),target:target?.id||target?.tagName,hudBottom:hud.bottom,stickTop:stick.getBoundingClientRect().top,jumpTop:document.getElementById("b-jump").getBoundingClientRect().top}}, {x,y});assert(hit.ok&&hit.hudBottom<hit.stickTop&&hit.hudBottom<hit.jumpTop,"Futsal HUD must not cover mobile movement controls: "+JSON.stringify(hit));const cdp=await p.context().newCDPSession(p);await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]});try{await dribble()}catch(e){console.error("Mobile futsal dribble state",await p.evaluate(()=>({player:window.__g.player.pos.toArray(),ball:window.__g.armyFutsal.snapshot(),knob:document.querySelector("#stick i").style.transform})));throw e}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}}
await p.screenshot({path:path.join(out,name+"-futsal-dribble.png")});
// Stage the player behind the ball for an aimed shot; do not mutate ball, score or storage.
// Target the opposite side of the moving goalkeeper's predicted crossing position.
let scored=false;
for(let attempt=1;attempt<=5;attempt++){
 await p.evaluate(()=>{const k=window.__g,s=k.armyFutsal.snapshot();k.player.clearInput();const travel=Math.max(0,137.4-s.x),t=-Math.log(Math.max(.1,1-travel*.38/16))/.38,side=Math.sin((s.time+t)*1.25)>0?-1:1,target=135+side*2.5,x=s.x-1,z=s.z-(target-s.z)/(139-s.x);if(k.player.blocked(x,z))throw Error("Blocked futsal aiming point");k.player.pos.set(x,k.hAt(x,z),z);k.player.cam.yaw=0});
 await p.waitForFunction(()=>{const b=document.getElementById("army-futsal-kick");return b&&!b.disabled&&!b.hidden});
 if(name==="desktop"){await p.keyboard.press("e")}else{await p.locator("#army-futsal-kick").click()}
 await p.waitForFunction(n=>window.__g.armyFutsal.snapshot().attempts===n,attempt);
 await p.waitForFunction(()=>{const s=window.__g.armyFutsal.snapshot();return s.phase!=="shot"&&s.result!==null},{},{timeout:15000});
 const outcome=await p.evaluate(()=>window.__g.armyFutsal.snapshot());assert(["goal","wide","saved"].includes(outcome.result));if(outcome.goals>0){scored=true;break}
}
assert(scored,"A real aimed shot must score at least once in five attempts");
const futsalBest=await p.evaluate(()=>{const s=window.__g.armyFutsal.snapshot();return {best:s.best,stored:JSON.parse(localStorage.getItem("army.futsal.v1")||"0"),goals:s.goals}});
assert(futsalBest.best>=1&&futsalBest.best===futsalBest.goals&&futsalBest.stored===futsalBest.best,JSON.stringify(futsalBest));
await p.screenshot({path:path.join(out,name+"-futsal.png")});
if(await p.locator("#army-futsal-stop").isVisible())await p.locator("#army-futsal-stop").click();
await p.locator("#army-futsal-start").click();
assert(await p.evaluate(best=>{const s=window.__g.armyFutsal.snapshot();return s.phase==="dribble"&&s.attempts===0&&s.goals===0&&s.best===best},futsalBest.best),"Restart must reset the round but retain the personal record");
await p.locator("#army-futsal-stop").click();
console.log(name+" futsal: physical dribble, input shot, positive record and restart passed");


 // RIG-004: test the visible shared skeletal character, not only its hidden fallback.
 const readyAvatar=()=>p.waitForFunction(()=>{const k=window.__g,a=k?.avatar;return a?.status==="ready"&&a.skinCount>0&&a.model&&k.player.mesh.getObjectByName("etaverse-avatar")&&!k.player.mesh.userData.figure.visible;},{},{timeout:30000});
 await readyAvatar();
 const liveSkin=await p.evaluate(()=>{const a=window.__g.avatar;let n=0;a.model.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton?.bones.length&&o.geometry?.attributes?.skinWeight)n++});return {n,preset:a.profile.preset}});
 assert(liveSkin.n>0&&liveSkin.preset==="army-combat",JSON.stringify(liveSkin));
 // RIG-004: drive the visible shared skin through idle -> locomotion -> idle.
 // Reuse the already-proven dry pitch path; do not inject speed or animation clips.
 await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(119,k.hAt(119,135),135);k.player.cam.yaw=0;k.player.cam.dist=5.5;});
 await p.waitForFunction(()=>window.__g.avatar.clip==="Idle",{},{timeout:15000});
 await p.screenshot({path:path.join(out,name+"-shared-idle.png")});
 const movingSkin=()=>p.waitForFunction(()=>{const k=window.__g,a=k.avatar;return k.player.pos.x>119.25&&["Walk","Run"].includes(a.clip)&&a.model&&a.skinCount>0&&!k.player.mesh.userData.figure.visible},{},{timeout:30000});
 if(name==="desktop"){
  await p.keyboard.down("d");try{await movingSkin();await p.screenshot({path:path.join(out,name+"-shared-motion.png")})}finally{await p.keyboard.up("d")}
 }else{
  const box=await p.locator("#stick").boundingBox();assert(box);
  const cdp=await p.context().newCDPSession(p);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:Math.round(box.x+box.width*.83),y:Math.round(box.y+box.height/2),id:1}]});
  try{await movingSkin();await p.screenshot({path:path.join(out,name+"-shared-motion.png")})}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach()}
 }
 await p.waitForFunction(()=>window.__g.avatar.clip==="Idle",{},{timeout:15000});
 console.log(name+" shared avatar: real input idle/motion/idle passed");
 // NPCs are approached by staging the player only, leaving their normal schedule,
 // distance budget, skin loading and material selection intact.
 for(const id of ["rookie","cook"]){
  await p.evaluate(id=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===id),m=a.mesh;
   if(!m.visible||k.player.blocked(m.position.x,m.position.z)||k.waterAt(m.position.x,m.position.z)!=null)throw Error("Invalid NPC approach "+id);
   k.player.clearInput();k.player.pos.copy(m.position);k.player.cam.dist=5.5;
  },id);
  await p.waitForFunction(id=>{const m=window.__g.armyLife.actors.find(a=>a.id===id).mesh,w=m.getObjectByName("etaverse-avatar");return m.visible&&w?.visible&&!m.userData.figure.visible&&w.children.length>0},id,{timeout:30000});
  const info=await p.evaluate(id=>{
   const m=window.__g.armyLife.actors.find(a=>a.id===id).mesh,w=m.getObjectByName("etaverse-avatar");
   let skins=0,camo=0;w.traverse(o=>{if(o.isSkinnedMesh&&o.visible&&o.skeleton?.bones.length&&o.geometry?.attributes?.skinWeight){skins++;for(const mat of [].concat(o.material||[]))if(mat.customProgramCacheKey?.()==="army-camo-1")camo++;}});
   return {skins,camo};
  },id);
  assert(info.skins>0&&(id==="rookie"?info.camo>0:info.camo===0),id+" actual role skin "+JSON.stringify(info));
  await p.screenshot({path:path.join(out,name+"-shared-npc-"+id+".png")});
  console.log(name+" shared NPC "+id+": "+JSON.stringify(info));
 }
 await p.evaluate(()=>{const k=window.__g;k.player.cam.dist=14;});

 const wardrobe=async(label,preset)=>{
  await p.evaluate(()=>window.__g.avatar.open());
  const dialog=p.locator("#avatar-wardrobe");await dialog.waitFor({state:"visible"});
  const option=dialog.locator(".aw-chip").filter({hasText:label});
  assert.equal(await option.count(),1,"Unique outfit "+preset);
  assert(await option.isEnabled(),"Ordinary outfit must not require level six: "+preset);
  await option.click();
  await dialog.locator(".aw-ok").click();
  await dialog.waitFor({state:"hidden",timeout:30000});
  await readyAvatar();
  assert.equal(await p.evaluate(()=>window.__g.avatar.profile.preset),preset);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("army.avatar.v1")).preset),preset);
 };
 await wardrobe(/^(체육복|PT kit)$/,"army-pt");
 await p.screenshot({path:path.join(out,name+"-wardrobe-pt.png")});
 console.log(name+" shared avatar: visible skeletal model and PT wardrobe saved");

const snapshots=()=>p.evaluate(()=>{const k=window.__g;return {story:k.armyQuest.snapshot(),journey:k.armyJourney.snapshot(),incidents:k.armyIncidents.snapshot(),fitness:{...k.armyFitness.records},futsalBest:k.armyFutsal.snapshot().best}});
const beforeReload=await snapshots();assert.equal(beforeReload.story.xp,230);assert.equal(beforeReload.incidents.xp,45);assert.equal(beforeReload.fitness.treadmill,90);
await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(0,k.hAt(0,0),0)});
await p.reload();await p.waitForFunction(()=>{const k=window.__g;return k?.armyQuest?.ready&&k?.armyJourney?.ready&&k?.armyIncidents?.ready&&k?.armyFitness?.ready&&k?.armyFutsal?.ready&&k?.armyLife?.ready&&k?.armyProps?.ready&&k?.renderer.info.render.calls>0},{},{timeout:90000});
await readyAvatar();assert.equal(await p.evaluate(()=>window.__g.avatar.profile.preset),"army-pt","PT outfit restored on actual reload");
await wardrobe(/^(전투복|Combat uniform)$/,"army-combat");
await p.screenshot({path:path.join(out,name+"-wardrobe-combat.png")});
console.log(name+" shared avatar: PT reload and return to combat uniform passed");
const restored=await snapshots();assert.deepEqual(restored,beforeReload,"Saved RPG progress including futsal record must survive actual browser reload");assert.equal(restored.futsalBest,futsalBest.best);console.log(name+" futsal: record restored after reload");
await clickFeature("#b-army-quest");assert.equal(await p.locator("#army-quest-talk").count(),0);await p.locator("#army-quest-close").click();
await clickFeature("#b-army-incidents");await p.locator("#army-incident-start-laundry").click();for(let i=0;i<4;i++){await p.evaluate(i=>{const k=window.__g,o=k.armyIncidents.objects[i].mesh;k.player.pos.set(o.position.x,k.hAt(o.position.x,o.position.z),o.position.z)},i);await p.waitForFunction(i=>window.__g.armyIncidents.snapshot().found.includes(i),i)}await p.evaluate(()=>{const k=window.__g,[x,z]=k.armyIncidents.home;k.player.pos.set(x,k.hAt(x,z),z)});await clickFeature("#b-army-incidents");await p.locator("#army-incident-finish").click();assert.equal(await p.evaluate(()=>window.__g.armyIncidents.snapshot().xp),45,"Replay must not grant additional XP");await p.locator("#army-incidents-close").click();
await p.evaluate(()=>{const k=window.__g,a=k.armyJourney.markers.find(a=>a.id==="sock");k.player.pos.set(a.mesh.position.x,k.hAt(a.mesh.position.x,a.mesh.position.z),a.mesh.position.z)});await p.waitForFunction(()=>!window.__g.armyJourney.markers.find(a=>a.id==="sock").mesh.visible);assert.equal(await p.evaluate(()=>window.__g.armyJourney.snapshot().xp),beforeReload.journey.xp,"Already collected relic must not award XP after reload");

// R02: real game objects, proximity gates, and saved incident state for all six routes.
// Position staging is deliberate here; existing physical movement/joystick tests remain intact.
const incidentIds=["laundry","snacks","paper","football","cleanup","cat"];
const incidentRewards=[45,45,50,50,40,60];
let incidentXP=45;
const incidentSnapshot=()=>p.evaluate(()=>window.__g.armyIncidents.snapshot());
const stageIncident=async target=>p.evaluate(target=>{
 const k=window.__g,s=k.armyIncidents;let pos;
 if(target==="home")pos=s.home;
 else if(target==="far"){pos=s.objects.map(a=>[a.mesh.position.x,a.mesh.position.z]).find(a=>Math.hypot(a[0]-s.home[0],a[1]-s.home[1])>5.5);}
 else {const m=s.objects[target].mesh;pos=[m.position.x,m.position.z];}
 if(!pos||k.player.blocked(...pos)||k.waterAt(...pos)!=null)throw Error("Invalid incident staging point "+target);
 k.player.clearInput();k.player.pos.set(pos[0],k.hAt(...pos),pos[1]);
},target);
for(let r=0;r<incidentIds.length;r++){
 const id=incidentIds[r];
 // Move away before starting so a previous route cannot cause an instant pickup.
 await p.evaluate(()=>{const k=window.__g;k.player.clearInput();k.player.pos.set(0,k.hAt(0,0),0)});
 await clickFeature("#b-army-incidents");
 await p.locator("#army-incident-start-"+id).click();
 const placement=await p.evaluate(()=>{
  const k=window.__g,s=k.armyIncidents;
  const points=[s.home,...s.objects.map(a=>[a.mesh.position.x,a.mesh.position.z])];
  return {count:s.objects.length,visible:s.objects.every(a=>a.mesh.visible),valid:points.every(a=>a&&a.every(Number.isFinite)&&!k.player.blocked(...a)&&k.waterAt(...a)==null),separated:points.every((a,i)=>points.slice(0,i).every(b=>Math.hypot(a[0]-b[0],a[1]-b[1])>3))};
 });
 assert(placement.count===4&&placement.visible&&placement.valid&&placement.separated,id+" invalid route placement "+JSON.stringify(placement));
 await stageIncident("home");
 await p.waitForTimeout(500);
 assert.deepEqual((await incidentSnapshot()).found,[],id+" remote pickup at home");
 await clickFeature("#b-army-incidents");
 assert(await p.locator("#army-incident-finish").isDisabled(),id+" premature return");
 await p.locator("#army-incidents-close").click();
 for(let i=0;i<4;i++){
  await stageIncident(i);
  await p.waitForFunction(i=>window.__g.armyIncidents.snapshot().found.includes(i)&&!window.__g.armyIncidents.objects[i].mesh.visible,i,{timeout:30000});
  if(id==="cat"&&i===1){
   const partial=await incidentSnapshot();
   assert.deepEqual(partial.found,[0,1]);
   await p.reload();
   await p.waitForFunction(()=>{const k=window.__g;return k?.armyIncidents?.ready&&k?.armyQuest?.ready&&k?.armyJourney?.ready&&k?.armyLife?.ready&&k?.renderer.info.render.calls>0},{},{timeout:90000});
   assert.deepEqual(await incidentSnapshot(),partial,"partial incident reload");
   assert.deepEqual(await p.evaluate(()=>window.__g.armyIncidents.objects.map(a=>a.mesh.visible)),[false,false,true,true],"partial mesh visibility restored");
  }
 }
 assert.equal((await incidentSnapshot()).found.length,4);
 await stageIncident("far");
 await clickFeature("#b-army-incidents");
 assert(await p.locator("#army-incident-finish").isDisabled(),id+" distant return allowed");
 await p.locator("#army-incidents-close").click();
 await stageIncident("home");
 await clickFeature("#b-army-incidents");
 await p.locator("#army-incident-finish").click();
 if(r!==0)incidentXP+=incidentRewards[r];
 const finished=await incidentSnapshot();
 assert.equal(finished.active,null);assert(finished.done.includes(id));assert.equal(finished.xp,incidentXP,id+" incorrect XP");
 assert.equal(await p.evaluate(()=>window.__g.armyIncidents.objects.length),0);
 await p.locator("#army-incidents-close").click();
 console.log(name+" incident "+id+": placement, proximity, return and XP passed");
}
assert.equal(incidentXP,290);assert.equal((await incidentSnapshot()).done.length,6);
console.log(name+" incidents: all six routes, partial cat reload, 290 XP passed");


// Observe the normal morning pair; only stage the player, not NPC coordinates.
const socialView=await p.evaluate(()=>{
 const k=window.__g,S=k.armyLife,P=k.player,[a,b]=["rookie","senior"].map(id=>S.actors.find(o=>o.id===id));
 if(a.zone!=="barracks"||b.zone!=="barracks")throw Error("social pilot requires morning barracks pair");
 const v=a.anchor,q=b.anchor,mx=(v.x+q.x)/2,mz=(v.z+q.z)/2;
 for(let i=0;i<24;i++){const angle=i*Math.PI/12,x=mx+14*Math.cos(angle),z=mz+14*Math.sin(angle);
  if(P.blocked(x,z)||k.waterAt(x,z)!=null)continue;
  P.clearInput();P.pos.set(x,k.hAt(x,z),z);P.cam.yaw=Math.atan2(x-mx,z-mz);P.cam.pitch=.12;P.cam.dist=7;return {x,z};
 }throw Error("No dry social observation site");
});
await p.waitForFunction(()=>{const s=window.__g.armyLife.social;return s?.phase===0&&s.bubble?.parent===s.actors[0].mesh&&s.bubble.visible},{},{timeout:45000});
await p.evaluate(()=>{window.__armySocialCaptionOk=()=>{const s=window.__g.armyLife.social,c=document.getElementById("army-social-caption");if(!s||!c||c.hidden||getComputedStyle(c).visibility!=="visible"||getComputedStyle(c).pointerEvents!=="none")return false;const line=s.script[s.phase],actor=s.actors[s.phase];if(!line||!actor||![actor.name.ko+": "+line.ko,actor.name.en+": "+line.en].includes(c.textContent))return false;const r=c.getBoundingClientRect(),hud=document.getElementById("hud");if(r.left<11||r.top<11||r.right>hud.clientWidth-11||r.bottom>hud.clientHeight-11||r.height<=0)return false;return [...hud.querySelectorAll("header,#mini,#menu,#gk-time,#hint,#toasts,#card,#stick,#b-act,#b-jump"),document.getElementById("army-futsal-hud"),document.getElementById("attr")].filter(Boolean).map(el=>el.getBoundingClientRect()).filter(v=>v.width>0&&v.height>0).every(v=>!(r.left<v.right+7&&r.right>v.left-7&&r.top<v.bottom+7&&r.bottom>v.top-7));}});
assert(await p.evaluate(()=>window.__armySocialCaptionOk()),"first speaker caption must be readable, non-interactive and clear of controls");
const socialStart=await p.evaluate(()=>{const s=window.__g.armyLife.social;return {started:s.started,positions:s.actors.map(a=>[a.mesh.position.x,a.mesh.position.z]),walked:s.actors.map(a=>a.walked)}});
await p.waitForFunction(t=>{const s=window.__g.armyLife.social;return s?.started===t&&s.phase===1&&s.bubble?.parent===s.actors[1].mesh&&s.bubble.visible},socialStart.started,{timeout:10000});
assert(await p.evaluate(q=>{const s=window.__g.armyLife.social;return !!s&&s.actors.every((a,i)=>!a.moving&&Math.hypot(a.mesh.position.x-q.positions[i][0],a.mesh.position.z-q.positions[i][1])<.02&&a.walked===q.walked[i])},socialStart),"NPCs must stop rather than warp during social exchange");
assert(await p.evaluate(()=>window.__armySocialCaptionOk()),"second speaker caption must match the current line and avoid controls");
await p.screenshot({path:path.join(out,name+"-npc-social-exchange.png")});
await p.evaluate(()=>{const k=window.__g,a=k.armyLife.actors.find(o=>o.id==="rookie");k.player.clearInput();k.player.pos.copy(a.mesh.position)});
await p.waitForFunction(()=>{const k=window.__g,a=k.armyLife.actors.find(o=>o.id==="rookie");return !k.armyLife.social&&a.nearPlayer&&!a.moving&&a.mesh.userData.armyNpcGesture===0&&!a.mesh.getObjectByName("army-social-line")&&document.getElementById("army-social-caption")?.hidden},{},{timeout:15000});
await p.evaluate(v=>{const k=window.__g;k.player.pos.set(v.x,k.hAt(v.x,v.z),v.z)},socialView);
await p.waitForFunction(q=>{const a=window.__g.armyLife.actors.find(o=>o.id==="rookie");return !a.nearPlayer&&a.moving&&a.walked>q.walked[0]+.2},socialStart,{timeout:45000});
console.log(name+" NPC social exchange: two speakers, stationary positions, player interruption and routine resume passed");

 // Clock-driven commute, after all existing regression checks. Stage the player only.
 const commute=await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player;
  if(a.zone!=="sports"||a.trip)throw Error("coach not at morning sports site");
  const start={x:a.mesh.position.x,z:a.mesh.position.z};
  const field=k.armyLife.zones.get("field").local;
  let view=null;
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,x=start.x+12*Math.cos(angle),z=start.z+12*Math.sin(angle);
   if((x-start.x)*(field[0]-start.x)+(z-start.z)*(field[1]-start.z)>0||P.blocked(x,z)||k.waterAt(x,z)!=null)continue;
   view={x,z};break;
  }
  if(!view)throw Error("no dry commute observation point");
  P.clearInput();P.pos.set(view.x,k.hAt(view.x,view.z),view.z);
  // Aim the real chase camera toward the coach, not the unrelated futsal goal.
  P.cam.yaw=Math.atan2(view.x-start.x,view.z-start.z)+.15;P.cam.pitch=.12;P.cam.dist=7;
  const clerk=k.armyLife.actors.find(a=>a.id==="clerk"),v=clerk.mesh.position;
  if(clerk.zone!=="office"||clerk.trip)throw Error("clerk not at morning office");
  const qa=window.__armyClerkQA={start:{x:v.x,z:v.z},x:v.x,z:v.z,initialWalked:clerk.walked,walked:clerk.walked,samples:0,departed:false,goal:null};
  window.__sampleArmyClerk=()=>{
   const c=k.armyLife.actors.find(a=>a.id==="clerk"),p=c.mesh.position,delta=c.walked-qa.walked;
   const moved=Math.hypot(p.x-qa.x,p.z-qa.z);
   if(!Number.isFinite(delta)||delta<-.001||moved>delta+.05||P.blocked(p.x,p.z)||k.waterAt(p.x,p.z)!=null)
    throw Error("invalid clerk commute sample "+JSON.stringify({x:p.x,z:p.z,moved,delta}));
   qa.x=p.x;qa.z=p.z;qa.walked=c.walked;qa.samples++;
   if(c.trip?.zone==="library"&&c.zone==="office"&&Math.hypot(p.x-qa.start.x,p.z-qa.start.z)>.3){
    qa.departed=true;qa.goal={...c.trip.destination};
   }
   return qa.departed&&qa.goal&&!c.trip&&c.zone==="library"&&c.period==="afternoon"&&
    Math.hypot(c.anchor.x-qa.goal.x,c.anchor.z-qa.goal.z)<.02&&Math.hypot(p.x-c.anchor.x,p.z-c.anchor.z)<=2.21;
  };
  k.clock.pause();k.clock.setTime(12,0);
  return {start,view,walked:a.walked||0};
 });
 await p.waitForFunction(c=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position;
  window.__sampleArmyClerk();
  const d=Math.hypot(v.x-c.start.x,v.z-c.start.z);
  return a.trip?.zone==="field"&&a.zone==="sports"&&a.walked>c.walked+.3&&d>.3&&d<15&&!k.player.blocked(v.x,v.z)&&k.waterAt(v.x,v.z)==null;
 },commute,{timeout:45000});
 await p.waitForFunction(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach");
  const v=new k.T.Vector3(a.mesh.position.x,a.mesh.position.y+1.1,a.mesh.position.z).project(k.camera);
  return a.mesh.visible&&v.z>-1&&v.z<1&&Math.abs(v.x)<.9&&Math.abs(v.y)<.9;
 },{},{timeout:15000});
 await p.screenshot({path:path.join(out,name+"-npc-scheduled-commute.png")});
 const stopped=await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player;
  P.clearInput();P.pos.copy(a.mesh.position);
  return {x:a.mesh.position.x,z:a.mesh.position.z};
 });
 await p.waitForFunction(()=>{const a=window.__g.armyLife.actors.find(a=>a.id==="coach");return a.nearPlayer&&!a.moving&&a.trip?.zone==="field"},{},{timeout:15000});
 assert(await p.evaluate(s=>{const a=window.__g.armyLife.actors.find(a=>a.id==="coach");return Math.hypot(a.mesh.position.x-s.x,a.mesh.position.z-s.z)<.4},stopped));
 await p.evaluate(c=>{const k=window.__g;k.player.pos.set(c.view.x,k.hAt(c.view.x,c.view.z),c.view.z)},commute);
 await p.waitForFunction(s=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach");return !a.nearPlayer&&a.trip?.zone==="field"&&Math.hypot(a.mesh.position.x-s.x,a.mesh.position.z-s.z)>.25},stopped,{timeout:45000});
 console.log(name+" NPC schedule pilot: clock-triggered physical commute, approach pause and resume passed");
 // Finish the actual trip at normal NPC speed; do not set actor coordinates, route,
 // gait or clock speed. Move the player off the remaining path to observe arrival.
 const arrival=await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player;
  if(!a.trip||a.trip.zone!=="field")throw Error("expected active coach commute");
  const goal={...a.trip.destination},start={x:a.mesh.position.x,z:a.mesh.position.z};
  const route=[start,...a.trip.points];
  const segmentDistance=(p,u,v)=>{
   const dx=v.x-u.x,dz=v.z-u.z,t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.z-u.z)*dz)/(dx*dx+dz*dz||1)));
   return Math.hypot(p.x-u.x-t*dx,p.z-u.z-t*dz);
  };
  const dry=(x,z)=>!P.blocked(x,z)&&k.waterAt(x,z)==null&&Number.isFinite(k.hAt(x,z));
  let view=null;
  for(const radius of [10,12,15]){for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,q={x:goal.x+radius*Math.cos(angle),z:goal.z+radius*Math.sin(angle)};
   if(!dry(q.x,q.z)||route.slice(1).some((v,j)=>segmentDistance(q,route[j],v)<8.5))continue;
   if(!window.ArmyNpcWalk.routeClear(q,goal,dry,k.hAt))continue;
   if(k.armyLife.actors.some(o=>o!==a&&o.mesh?.visible&&Math.hypot(q.x-o.mesh.position.x,q.z-o.mesh.position.z)<2))continue;
   view=q;break;
  }if(view)break}
  if(!view)throw Error("no safe off-route arrival viewpoint");
  P.clearInput();P.pos.set(view.x,k.hAt(view.x,view.z),view.z);
  P.cam.yaw=Math.atan2(view.x-goal.x,view.z-goal.z)-.13;P.cam.pitch=.1;P.cam.dist=5;
  window.__armyArrivalQA={x:start.x,z:start.z,walked:a.walked,samples:0};
  return {goal,start,walked:a.walked,view};
 });
 console.log(name+" NPC arrival start "+JSON.stringify(await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach");
  return {fps:k.fps,position:a.mesh.position.toArray(),route:a.trip?.points,destination:a.trip?.destination};
 })));
 try{await p.waitForFunction(c=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position,s=window.__armyArrivalQA;
  window.__sampleArmyClerk();
  const displacement=Math.hypot(v.x-s.x,v.z-s.z),walkDelta=a.walked-s.walked;
  if(!Number.isFinite(walkDelta)||walkDelta<-.001||displacement>walkDelta+.05||k.player.blocked(v.x,v.z)||k.waterAt(v.x,v.z)!=null)
   throw Error("invalid commute sample "+JSON.stringify({x:v.x,z:v.z,displacement,walkDelta}));
  s.x=v.x;s.z=v.z;s.walked=a.walked;s.samples++;
  return !a.trip&&a.zone==="field"&&a.period==="afternoon"&&Math.hypot(v.x-c.goal.x,v.z-c.goal.z)<.2;
 },arrival,{polling:250,timeout:480000});}catch(e){
  const diagnostic=await p.evaluate(c=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position,t=a.trip,s=window.__armyArrivalQA;
   const next=t?.points?.[0]?window.ArmyNpcWalk.walkStep(v,t.points[0],.05):null;
   return {fps:k.fps,hour:k.clock.hour,zone:a.zone,period:a.period,position:v.toArray(),walked:a.walked-c.walked,samples:s?.samples,
    remaining:Math.hypot(v.x-c.goal.x,v.z-c.goal.z),nearPlayer:a.nearPlayer,moving:a.moving,playerDistance:Math.hypot(v.x-k.player.pos.x,v.z-k.player.pos.z),
    openDialog:document.querySelector("dialog[open]")?.id||null,route:t?.points,blockedFor:t?.blockedFor,retryAfter:t?.retryAfter,
    next:next&&{...next,blocked:k.player.blocked(next.x,next.z),water:k.waterAt(next.x,next.z)},
    nearbyActors:k.armyLife.actors.filter(o=>o!==a&&o.anchor&&o.mesh?.visible&&Math.hypot(v.x-o.mesh.position.x,v.z-o.mesh.position.z)<10).map(o=>({id:o.id,distance:Math.hypot(v.x-o.mesh.position.x,v.z-o.mesh.position.z)}))};
  },arrival).catch(err=>({diagnosticError:String(err)}));
  console.error(name+" NPC arrival failure state "+JSON.stringify(diagnostic));
  throw e;
 }
 const arrived=await p.evaluate(c=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position;
  const result={zone:a.zone,period:a.period,trip:!!a.trip,distance:Math.hypot(v.x-c.goal.x,v.z-c.goal.z),walked:a.walked-c.walked,minimum:Math.hypot(c.start.x-c.goal.x,c.start.z-c.goal.z),samples:window.__armyArrivalQA.samples};
  delete window.__armyArrivalQA;return result;
 },arrival);
 assert(arrived.zone==="field"&&arrived.period==="afternoon"&&!arrived.trip&&arrived.distance<.2&&arrived.walked>=arrived.minimum-.1&&arrived.samples>10,JSON.stringify(arrived));
 await p.screenshot({path:path.join(out,name+"-npc-scheduled-arrival.png")});
 // Prove the moved quest NPC is still reachable using the usual input.
 await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player,v=a.mesh.position;
  let q=null;
  for(let i=0;i<16;i++){
   const t=i*Math.PI/8,x=v.x+2.5*Math.cos(t),z=v.z+2.5*Math.sin(t);
   if(P.blocked(x,z)||k.waterAt(x,z)!=null||!Number.isFinite(k.hAt(x,z)))continue;
   if(k.armyLife.actors.some(o=>o!==a&&o.mesh?.visible&&Math.hypot(x-o.mesh.position.x,z-o.mesh.position.z)<=3))continue;
   q={x,z};break;
  }
  if(!q)throw Error("no safe coach dialogue approach after arrival");
  P.clearInput();P.pos.set(q.x,k.hAt(q.x,q.z),q.z);
 });
 await p.waitForFunction(()=>{const a=window.__g.armyLife.actors.find(a=>a.id==="coach");return a.zone==="field"&&a.nearPlayer&&!a.moving},{},{timeout:15000});
 if(name==="desktop")await p.keyboard.press("e");else await p.locator("#b-act").click();
 await p.waitForFunction(()=>window.__g.armyLife.lastTalk==="coach"&&!document.getElementById("card").hidden,{},{timeout:15000});
 assert(await p.evaluate(({id,zone})=>{const a=window.ArmyNpcWalk.roleActivity(id,zone),p=document.querySelector("#card > p");return p&&(p.textContent===a.ko||p.textContent===a.en)},{id:"coach",zone:"field"}),"role dialogue");
 await p.screenshot({path:path.join(out,name+"-npc-arrival-dialogue.png")});
 await p.locator("#card button").click();
 console.log(name+" NPC arrival and normal-input dialogue passed "+JSON.stringify(arrived));

 // The clerk travelled concurrently with the coach. Allow only the remaining normal-speed trip.
 try{await p.waitForFunction(()=>window.__sampleArmyClerk(),{},{polling:250,timeout:180000});}
 catch(e){
  console.error(name+" clerk commute failure "+JSON.stringify(await p.evaluate(()=>{
   const a=window.__g.armyLife.actors.find(a=>a.id==="clerk");
   return {qa:window.__armyClerkQA,zone:a.zone,period:a.period,position:a.mesh.position.toArray(),trip:a.trip,nearPlayer:a.nearPlayer,fps:window.__g.fps};
  }).catch(err=>({error:String(err)}))));
  throw e;
 }
 const clerkArrival=await p.evaluate(()=>{
  const k=window.__g,c=k.armyLife.actors.find(a=>a.id==="clerk"),qa=window.__armyClerkQA;
  return {zone:c.zone,period:c.period,departed:qa.departed,samples:qa.samples,walked:c.walked-qa.initialWalked,minimum:Math.hypot(qa.goal.x-qa.start.x,qa.goal.z-qa.start.z)};
 });
 assert(clerkArrival.departed&&clerkArrival.zone==="library"&&clerkArrival.period==="afternoon"&&clerkArrival.samples>10&&clerkArrival.walked>=clerkArrival.minimum-.1,JSON.stringify(clerkArrival));
 await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="clerk"),P=k.player,v=a.mesh.position;
  let q=null;
  for(let i=0;i<16;i++){
   const t=i*Math.PI/8,x=v.x+2.5*Math.cos(t),z=v.z+2.5*Math.sin(t);
   if(P.blocked(x,z)||k.waterAt(x,z)!=null||!Number.isFinite(k.hAt(x,z)))continue;
   if(k.armyLife.actors.some(o=>o!==a&&o.mesh?.visible&&Math.hypot(x-o.mesh.position.x,z-o.mesh.position.z)<=3))continue;
   q={x,z};break;
  }
  if(!q)throw Error("no dry clerk dialogue approach");
  P.clearInput();P.pos.set(q.x,k.hAt(q.x,q.z),q.z);
  P.cam.yaw=Math.atan2(q.x-v.x,q.z-v.z)+.4;P.cam.pitch=.12;P.cam.dist=4;
 });
 await p.waitForFunction(()=>{const a=window.__g.armyLife.actors.find(a=>a.id==="clerk");return a.zone==="library"&&a.nearPlayer&&!a.moving},{},{timeout:15000});
 if(name==="desktop")await p.keyboard.press("e");else await p.locator("#b-act").click();
 await p.waitForFunction(()=>window.__g.armyLife.lastTalk==="clerk"&&!document.getElementById("card").hidden,{},{timeout:15000});
 assert(await p.evaluate(({id,zone})=>{const a=window.ArmyNpcWalk.roleActivity(id,zone),p=document.querySelector("#card > p");return p&&(p.textContent===a.ko||p.textContent===a.en)},{id:"clerk",zone:"library"}),"role dialogue");
 await p.screenshot({path:path.join(out,name+"-clerk-library-dialogue.png")});
 await p.locator("#card button").click();
 console.log(name+" clerk office-to-library physical commute and normal-input dialogue passed "+JSON.stringify(clerkArrival));
 await p.evaluate(()=>{delete window.__armyClerkQA;delete window.__sampleArmyClerk;});
 // Observe role-specific arrival actions using real avatar animation actions, not NPC staging.
 const cookZone=await p.evaluate(()=>window.__g.armyLife.actors.find(a=>a.id==="cook").zone);
 assert(["canteen","garden"].includes(cookZone),"cook must remain in a scheduled location");
 const shopZone=await p.evaluate(()=>window.__g.armyLife.actors.find(a=>a.id==="shop").zone);
 assert(["px","canteen"].includes(shopZone),"shopkeeper must remain in a scheduled location");
 for(const [id,zone] of [["coach","field"],["clerk","library"],["cook",cookZone],["shop",shopZone]]){
  const observe=await p.evaluate(id=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id===id),P=k.player,v=a.anchor;
   let q=null;
   for(let i=0;i<16;i++){
    const t=i*Math.PI/8,x=v.x+10*Math.cos(t),z=v.z+10*Math.sin(t);
    if(P.blocked(x,z)||k.waterAt(x,z)!=null||!Number.isFinite(k.hAt(x,z)))continue;
    if(!window.ArmyNpcWalk.routeClear({x,z},v,(x,z)=>!P.blocked(x,z)&&k.waterAt(x,z)==null,k.hAt))continue;
    q={x,z};break;
   }
   if(!q)throw Error("no dry role activity observation point "+id);
   P.clearInput();P.pos.set(q.x,k.hAt(q.x,q.z),q.z);P.cam.yaw=Math.atan2(q.x-v.x,q.z-v.z)+.1;P.cam.pitch=.15;P.cam.dist=5;
   return q;
  },id);
  const role={id,zone};
  try{
  await p.waitForFunction(({id,zone})=>{
   const a=window.__g.armyLife.actors.find(a=>a.id===id),u=a.mesh.userData;
   return a.zone===zone&&!a.trip&&!a.moving&&!a.nearPlayer&&Math.hypot(a.mesh.position.x-a.anchor.x,a.mesh.position.z-a.anchor.z)<=.2&&u.armyNpcGesture>0&&u.armyNpcRenderedClip==="interact"&&u.armyNpcClipRunning;
  },role,{timeout:45000});
  }catch(error){
   const state=await p.evaluate(id=>{
    const k=window.__g,a=k.armyLife.actors.find(a=>a.id===id),u=a.mesh.userData;
    return {fps:k.fps,hour:k.clock.hour,zone:a.zone,period:a.period,position:a.mesh.position.toArray(),anchor:a.anchor,target:a.target,pause:a.pause,moving:a.moving,nearPlayer:a.nearPlayer,trip:!!a.trip,walked:a.walked,player:k.player.pos.toArray(),gesture:u.armyNpcGesture,clip:u.armyNpcRenderedClip,running:u.armyNpcClipRunning};
   },id);
   console.error(name+" role activity timeout "+id+" "+JSON.stringify(state));
   await p.screenshot({path:path.join(out,name+"-"+id+"-role-timeout.png")});
   throw error;
  }
  const first=await p.evaluate(id=>window.__g.armyLife.actors.find(a=>a.id===id).mesh.userData.armyNpcClipTime,id);
  await p.waitForFunction(({id,first})=>{const u=window.__g.armyLife.actors.find(a=>a.id===id).mesh.userData;return u.armyNpcRenderedClip==="interact"&&u.armyNpcClipRunning&&Math.abs(u.armyNpcClipTime-first)>.04},{id,first},{timeout:45000});
  await p.screenshot({path:path.join(out,name+"-"+id+"-role-activity.png")});
  await p.evaluate(id=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id===id),P=k.player,v=a.mesh.position;
   P.clearInput();P.pos.copy(v);
  },id);
  await p.waitForFunction(id=>{const a=window.__g.armyLife.actors.find(a=>a.id===id),u=a.mesh.userData;return a.nearPlayer&&!a.moving&&u.armyNpcGesture===0&&u.armyNpcRenderedClip==="idle"},id,{timeout:15000});
  const start=await p.evaluate(({id,q})=>{const k=window.__g,a=k.armyLife.actors.find(a=>a.id===id);k.player.pos.set(q.x,k.hAt(q.x,q.z),q.z);return a.walked},{id,q:observe});
  await p.waitForFunction(({id,start})=>{const a=window.__g.armyLife.actors.find(a=>a.id===id);return !a.nearPlayer&&a.walked>start+.2&&a.moving&&a.mesh.userData.armyNpcGesture===0},{id,start},{timeout:45000});
  console.log(name+" "+id+" actual role animation, approach interruption and routine resume passed");
 }




// Player gallery contract: intercept every write, never publish QA images to production.
{
 const endpoint="https://univ-world.youngjae4yu.workers.dev/photos",posted=[];
 await p.route(endpoint,async route=>{if(route.request().method()!=="POST"){await route.abort();return}posted.push(route.request().postDataJSON());await route.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify({id:987654321,del:"0123456789abcdef0123456789abcdef"})})});
 try {
  await p.evaluate(()=>{document.activeElement?.blur();const c=document.getElementById("card");if(c)c.hidden=true;});
  if(name==="desktop")await p.keyboard.press("p");else await clickFeature("#etav-photo-btn");
  const d=p.locator("#etav-photo-dialog");await d.waitFor({state:"visible",timeout:30000});
  assert.equal(posted.length,0,"capturing must not publish automatically");
  assert(await d.locator("img").evaluate(im=>im.src.startsWith("data:image/jpeg;base64,")&&im.complete&&im.naturalWidth>0));
  await d.locator(".etav-photo-fields input").nth(1).fill("QA capture");
  await d.locator(".etav-photo-controls .etav-photo-row button").click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem("univ.myphotos")||"{}")["987654321"]==="0123456789abcdef0123456789abcdef",{},{timeout:15000});
  assert.equal(posted.length,1);assert.equal(posted[0].school,"army-rpg");assert.equal(posted[0].caption,"QA capture");assert(posted[0].w>0&&posted[0].h>0&&posted[0].w<=1280&&posted[0].h<=1280&&posted[0].img.startsWith("data:image/jpeg;base64,"));
  await p.screenshot({path:path.join(out,name+"-photo-preview.png")});
  await d.locator(":scope > .etav-photo-row button").click();
  await p.evaluate(()=>{const k="univ.myphotos",v=JSON.parse(localStorage.getItem(k)||"{}");delete v["987654321"];localStorage.setItem(k,JSON.stringify(v))});
  console.log(name+" real canvas capture and mocked explicit gallery upload passed");
 } finally {await p.unroute(endpoint)}
}

// R04 weather reaction: synthetic engine weather input only. Observe the live
// actor, never stage NPC coordinates or alter save state. Keep the photo gate.
{
 const old=await p.evaluate(()=>{
  const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player;
  if(a.zone!=="field"||a.trip||a.period!=="afternoon")throw Error("coach not at afternoon field");
  const start=a.mesh.position,anchor=a.anchor,sports=k.armyLife.zones.get("sports").local;
  let view=null;
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,x=start.x+13*Math.cos(angle),z=start.z+13*Math.sin(angle);
   if((x-anchor.x)*(sports[0]-anchor.x)+(z-anchor.z)*(sports[1]-anchor.z)>0||P.blocked(x,z)||k.waterAt(x,z)!=null)continue;
   view={x,z};break;
  }
  if(!view)throw Error("no dry weather observation point");
  P.clearInput();P.pos.set(view.x,k.hAt(view.x,view.z),view.z);
  P.cam.yaw=Math.atan2(view.x-start.x,view.z-start.z)+.15;P.cam.pitch=.12;P.cam.dist=7;
  window.__armyWeatherQA={x:start.x,z:start.z,start:{x:start.x,z:start.z},view,walked:a.walked,initial:a.walked,samples:0,goal:null};
  const old=k.weather.kind;k.weather.kind="rain";return old;
 });
 try{
  await p.waitForFunction(()=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position,q=window.__armyWeatherQA;
   const moved=Math.hypot(v.x-q.x,v.z-q.z),delta=a.walked-q.walked;
   if(!Number.isFinite(delta)||delta<-.001||moved>delta+.05||k.player.blocked(v.x,v.z)||k.waterAt(v.x,v.z)!=null)throw Error("invalid weather trip sample");
   q.x=v.x;q.z=v.z;q.walked=a.walked;q.samples++;
   return k.armyLife.wetSchedule&&a.trip?.zone==="sports"&&a.zone==="field"&&a.moving&&a.walked>q.initial+3&&Math.hypot(v.x-a.anchor.x,v.z-a.anchor.z)>3;
  },{},{timeout:45000});
  await p.screenshot({path:path.join(out,name+"-npc-weather-departure.png")});
  // Observe the full wet trip at normal speed, without moving the NPC or changing its clock.
  await p.evaluate(()=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player,q=window.__armyWeatherQA;
   if(a.trip?.zone!=="sports")throw Error("expected active wet commute");
   const goal=q.goal={...a.trip.destination},route=[a.mesh.position,...a.trip.points];
   const dry=(x,z)=>!P.blocked(x,z)&&k.waterAt(x,z)==null&&Number.isFinite(k.hAt(x,z));
   const segmentDistance=(p,u,v)=>{
    const dx=v.x-u.x,dz=v.z-u.z,t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.z-u.z)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(p.x-u.x-t*dx,p.z-u.z-t*dz);
   };
   let view=null;
   for(const radius of [10,12,15]){
    for(let i=0;i<16;i++){
     const angle=i*Math.PI/8,c={x:goal.x+radius*Math.cos(angle),z:goal.z+radius*Math.sin(angle)};
     if(!dry(c.x,c.z)||route.slice(1).some((v,j)=>segmentDistance(c,route[j],v)<8.5))continue;
     if(!window.ArmyNpcWalk.routeClear(c,goal,dry,k.hAt))continue;
     if(k.armyLife.actors.some(o=>o!==a&&o.mesh?.visible&&Math.hypot(c.x-o.mesh.position.x,c.z-o.mesh.position.z)<3))continue;
     view=c;break;
    }
    if(view)break;
   }
   if(!view)throw Error("no safe wet arrival observation point");
   P.clearInput();P.pos.set(view.x,k.hAt(view.x,view.z),view.z);
   P.cam.yaw=Math.atan2(view.x-goal.x,view.z-goal.z)-.13;P.cam.pitch=.1;P.cam.dist=5;
  });
  try{
   await p.waitForFunction(()=>{
    const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position,q=window.__armyWeatherQA;
    const moved=Math.hypot(v.x-q.x,v.z-q.z),delta=a.walked-q.walked;
    if(!Number.isFinite(delta)||delta<-.001||moved>delta+.05||k.player.blocked(v.x,v.z)||k.waterAt(v.x,v.z)!=null)throw Error("invalid wet arrival sample");
    q.x=v.x;q.z=v.z;q.walked=a.walked;q.samples++;
    return k.armyLife.wetSchedule&&!a.trip&&a.zone==="sports"&&a.period==="afternoon"&&
     Math.hypot(v.x-q.goal.x,v.z-q.goal.z)<=.2&&Math.hypot(a.anchor.x-q.goal.x,a.anchor.z-q.goal.z)<=.02;
   },{},{polling:250,timeout:480000});
  }catch(e){
   console.error(name+" wet arrival failure "+JSON.stringify(await p.evaluate(()=>{
    const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach");
    return {qa:window.__armyWeatherQA,fps:k.fps,zone:a.zone,position:a.mesh.position.toArray(),trip:a.trip,nearPlayer:a.nearPlayer,wet:k.armyLife.wetSchedule};
   }).catch(err=>({error:String(err)}))));
   throw e;
  }
  const wetArrival=await p.evaluate(()=>{
   const a=window.__g.armyLife.actors.find(a=>a.id==="coach"),q=window.__armyWeatherQA;
   return {walked:a.walked-q.initial,minimum:Math.hypot(q.start.x-q.goal.x,q.start.z-q.goal.z),samples:q.samples};
  });
  assert(wetArrival.minimum>3&&wetArrival.walked>=wetArrival.minimum-.1&&wetArrival.samples>10,JSON.stringify(wetArrival));
  await p.screenshot({path:path.join(out,name+"-npc-wet-arrival.png")});
  await p.evaluate(()=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player,v=a.mesh.position;
   let q=null;
   for(let i=0;i<16;i++){
    const t=i*Math.PI/8,x=v.x+2.5*Math.cos(t),z=v.z+2.5*Math.sin(t);
    if(P.blocked(x,z)||k.waterAt(x,z)!=null||!Number.isFinite(k.hAt(x,z)))continue;
    if(k.armyLife.actors.some(o=>o!==a&&o.mesh?.visible&&Math.hypot(x-o.mesh.position.x,z-o.mesh.position.z)<=3))continue;
    q={x,z};break;
   }
   if(!q)throw Error("no dry coach dialogue approach at wet destination");
   P.clearInput();P.pos.set(q.x,k.hAt(q.x,q.z),q.z);
   P.cam.yaw=Math.atan2(q.x-v.x,q.z-v.z)+.4;P.cam.pitch=.12;P.cam.dist=4;
  });
  await p.waitForFunction(()=>{const a=window.__g.armyLife.actors.find(a=>a.id==="coach");return a.zone==="sports"&&a.nearPlayer&&!a.moving},{},{timeout:15000});
  if(name==="desktop")await p.keyboard.press("e");else await p.locator("#b-act").click();
  await p.waitForFunction(()=>window.__g.armyLife.lastTalk==="coach"&&!document.getElementById("card").hidden,{},{timeout:15000});
  assert(await p.evaluate(()=>{const a=window.ArmyNpcWalk.roleActivity("coach","sports",true),p=document.querySelector("#card > p");return p&&(p.textContent===a.ko||p.textContent===a.en)}),"wet role dialogue");
  const cardLayout=await p.evaluate(()=>{const c=document.getElementById("card"),r=c.getBoundingClientRect();const hits=["#hud header","#mini","#gk-time","#menu","#stick","#b-act","#b-jump"].filter(sel=>{const e=document.querySelector(sel);if(!e||!e.getClientRects().length)return false;const a=e.getBoundingClientRect();return r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top});return {hits,width:r.width,height:r.height,bottom:r.bottom,viewport:innerHeight}});
  assert(cardLayout.width>0&&cardLayout.height>0&&cardLayout.bottom<=cardLayout.viewport-179&&cardLayout.hits.length===0,"NPC dialogue/control overlap "+JSON.stringify(cardLayout));
  await p.screenshot({path:path.join(out,name+"-npc-wet-dialogue.png")});
  await p.locator("#card button").scrollIntoViewIfNeeded();
  assert(await p.locator("#card button").evaluate(b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&b.contains(hit)}),"NPC dialogue close target blocked");
  console.log(name+" NPC wet dialogue layout and close hit target passed "+JSON.stringify(cardLayout));
  await p.locator("#card button").click();
  console.log(name+" NPC wet arrival and normal-input shelter dialogue passed "+JSON.stringify(wetArrival));
  await p.evaluate(()=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),P=k.player,q=window.__armyWeatherQA,v=a.mesh.position;
   q.returnStart={x:v.x,z:v.z};q.returnInitial=a.walked;q.returnGoal=null;
   P.clearInput();P.pos.set(q.view.x,k.hAt(q.view.x,q.view.z),q.view.z);
   P.cam.yaw=Math.atan2(q.view.x-q.start.x,q.view.z-q.start.z)+.15;P.cam.pitch=.12;P.cam.dist=7;
   k.weather.kind="clear";
  });
  await p.waitForFunction(()=>{
   const k=window.__g,a=k.armyLife.actors.find(a=>a.id==="coach"),v=a.mesh.position,q=window.__armyWeatherQA;
   const moved=Math.hypot(v.x-q.x,v.z-q.z),delta=a.walked-q.walked;
   if(!Number.isFinite(delta)||delta<-.001||moved>delta+.05||k.player.blocked(v.x,v.z)||k.waterAt(v.x,v.z)!=null)throw Error("invalid clear-weather return sample");
   q.x=v.x;q.z=v.z;q.walked=a.walked;q.samples++;
   if(a.trip?.zone==="field"&&a.zone==="sports")q.returnGoal={...a.trip.destination};
   return q.returnGoal&&!k.armyLife.wetSchedule&&!a.trip&&a.zone==="field"&&a.period==="afternoon"&&
    Math.hypot(v.x-a.anchor.x,v.z-a.anchor.z)<=.2&&Math.hypot(a.anchor.x-q.returnGoal.x,a.anchor.z-q.returnGoal.z)<=.02;
  },{},{polling:250,timeout:480000});
  const returned=await p.evaluate(()=>{
   const a=window.__g.armyLife.actors.find(a=>a.id==="coach"),q=window.__armyWeatherQA;
   return {walked:a.walked-q.returnInitial,minimum:Math.hypot(q.returnStart.x-q.returnGoal.x,q.returnStart.z-q.returnGoal.z)};
  });
  assert(returned.minimum>3&&returned.walked>=returned.minimum-.1,JSON.stringify(returned));
  await p.screenshot({path:path.join(out,name+"-npc-weather-return.png")});
  console.log(name+" NPC synthetic rain: full physical shelter arrival, dialogue and clear-weather field return passed "+JSON.stringify(await p.evaluate(()=>window.__armyWeatherQA)));
 }finally{await p.evaluate(kind=>{window.__g.weather.kind=kind;delete window.__armyWeatherQA},old)}
}

await p.screenshot({path:path.join(out,name+".png")});assert.equal(errors.length,0,errors.join("\n"));console.log(name,v)}catch(e){fs.writeFileSync(path.join(out,name+"-failure.txt"),String(e)+"\n"+errors.join("\n"));await p.screenshot({path:path.join(out,name+"-failure.png"),timeout:10000}).catch(()=>{});throw e}finally{await p.close()}}}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});