// Copy-first ARMY adapter. No new renderer, no fabricated real-map evidence.
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {terrainHeight} from "../map/terrain.mjs";
import {shoreline,riverBank,inside} from "../map/shoreline.mjs";
import {scenicGroves} from "../map/scenic-groves.mjs";
import {quotes,puzzles,createMemes} from "../gameplay/memes.mjs";
import {npcLines,createDialogue} from "../gameplay/npc-dialogue.mjs";
import {ROOM,PX,CANTEEN,GYM,HQ,GUARD_POST,SUPPLY_SHED,WASHROOM,AMMO_DEPOT,PARADE_PODIUM,VILLAGE_SHOP,VILLAGE_HALL,ROOMS,roomDoorPos,roomAt,roomInside,roomBlocked} from "../map/room.mjs";
function makeMap(w,content,height,layout){
 const names=new Map(content.zones.map(z=>[z.id,z]));
 const rect=(x,z,a,d)=>[[x-a/2,z-d/2],[x+a/2,z-d/2],[x+a/2,z+d/2],[x-a/2,z+d/2]];
 const bounds=[-w.extent[0]/2,-w.extent[1]/2,w.extent[0]/2,w.extent[1]/2],n=161,v=[];
 const lake=w.water.lake,river=w.water.river;
 const ellipse=shoreline(lake),banks=riverBank(river);
 const distance=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
 const edge=(x,z,p)=>inside(x,z,p)?0:Math.min(...p.map((q,i)=>distance(x,z,q,p[(i+1)%p.length])));
 // Realism: carve a shallow bed under the lake and river so the water sits below the banks instead of on a flat plain.
 const depthIn=(x,z,p)=>inside(x,z,p)?Math.min(...p.map((q,i)=>distance(x,z,q,p[(i+1)%p.length]))):-1;
 // Closest-room rectangular-pad heightmap flattening across all 12 rooms so village_hall & village_shop sit dead-flat.
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=bounds[0]+i*(bounds[2]-bounds[0])/(n-1),z=bounds[1]+j*(bounds[3]-bounds[1])/(n-1);const t=Math.max(0,Math.min(1,Math.min(edge(x,z,ellipse)/24,edge(x,z,banks.polygon)/25)));let h=height(x,z);let bestFlat=1,bestH=h;for(const r of ROOMS){const dx=Math.max(0,Math.abs(x-r.x)-(r.width/2+15.5)),dz=Math.max(0,Math.abs(z-r.z)-(r.depth/2+13.5)),flat=Math.max(0,Math.min(1,Math.max(dx,dz)/16));if(flat<bestFlat){bestFlat=flat;bestH=height(r.x,r.z)}}if(bestFlat<1)h=bestH*(1-bestFlat)+h*bestFlat;let y=9+(h-9)*t;const dl=depthIn(x,z,ellipse),dr=depthIn(x,z,banks.polygon),dd=Math.max(dl,dr);if(dd>=0)y=9-Math.min(dl>=0?3.2:1.8,.5+dd*.09);v.push(Math.round(y*100)/100)}
 const types={barracks:"dorm",px:"other",canteen:"food",office:"admin",garage:"other",library:"library",booth:"other"},colors={barracks:"#81896f",px:"#a4a58b",canteen:"#c2c2ad",office:"#87917b",garage:"#67734e",library:"#a2a992",booth:"#687650"};
 const buildings=w.zones.filter(z=>types[z.id]).map(z=>({id:z.id,n:names.get(z.id).ko,en:names.get(z.id).en,c:[z.x,z.z],p:rect(z.x,z.z,z.width,z.depth),h:z.id==="barracks"?ROOM.height:z.id==="booth"?3:4.5,armyInterior:ROOMS.some(r=>r.id===z.id||r.worldId===z.id),k:types[z.id],col:colors[z.id],rcol:"#47533f",in:1}));
 buildings.push(...layout.extra.map(z=>({id:z.id,n:z.ko,en:z.en,c:[z.x,z.z],p:rect(z.x,z.z,z.width,z.depth),h:z.id==="gym"?GYM.height:z.h,armyInterior:ROOMS.some(r=>r.id===z.id||r.worldId===z.id),k:z.k,col:z.col,rcol:"#47533f",in:1})));
 const roads=[{t:"residential",p:[[-220,0],[0,0],[210,0],[360,-90],[580,-280]]},{t:"service",p:[[0,-155],[0,0],[0,96]]},{t:"footway",p:[[0,-80],[-70,-80]]},{t:"footway",p:[[0,-48],[50,-48]]},{t:"footway",p:[[0,40],[-60,40]]},{t:"footway",p:[[0,65],[65,65]]},{t:"path",p:[[210,0],[310,40],[440,75]]},{t:"path",p:[[0,125],[0,300],[0,535]]},{t:"path",p:[[-220,0],[-420,-260],[-760,-680]]},{t:"waterway",p:banks.points},...layout.paths];
 const areas=[{t:"water",p:ellipse},{t:"water",p:banks.polygon},{t:"forest",p:rect(-480,-430,660,520)},{t:"forest",p:rect(750,-650,550,430)},{t:"park",p:rect(380,30,210,80)},...layout.areas,{t:"garden",p:rect(-140,-120,12,10)}];
 return {worldType:"fictional",fictional:true,bounds,hm:{n,v},b:buildings,r:roads,a:areas,poi:[],campus:[]};
}
const [template,output]=process.argv.slice(2);if(!template||!output||fs.existsSync(output))throw Error("Usage: node integration/build.mjs PINNED_TEMPLATE NEW_OUTPUT");
const read=p=>JSON.parse(fs.readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const w=read("map/world.json"),content=read("content.json"),layout=read("map/leisure-expansion.json"),map=makeMap(w,content,terrainHeight,layout);
if(!w.fictional||map.hm.v.length!==161**2||!map.hm.v.every(Number.isFinite)||map.b.length!==7+layout.extra.length)throw Error("Invalid fictional world");
fs.mkdirSync(output,{recursive:true});
const copy=(from,to)=>fs.copyFileSync(path.join(template,from),path.join(output,to));
const write=(f,s)=>fs.writeFileSync(path.join(output,f),s);
const json=(f,v)=>write(f,JSON.stringify(v)+"\n");
for(const f of ["three.min.js","i18n.js","world.js","player.js","school-routes.js","campus-perf.js","campus-clock.js","campus-weather.js","campus-sky.js","campus-nature.js","campus-wind.js","campus-lamps.js"])copy("upstream/"+f,f);
for(const f of ["city-compat.js","city-runtime.js","city-main.js","city.css","index.html","gltf-loader.js","THREE-LICENSE.txt"])copy("city/"+f,f);
function patch(f,replacements){let s=fs.readFileSync(path.join(output,f),"utf8");for(const [a,b] of replacements){if(!s.includes(a))throw Error("Pinned adapter mismatch: "+f+" "+a);s=s.replace(a,b)}write(f,s)}
patch("index.html",[
["<title>WORLD RPG</title>","<title>ARMY RPG</title>"],
["<strong>WORLD RPG</strong>","<strong>ARMY RPG</strong>"],
['<link rel="stylesheet" href="city.css">','<link rel="stylesheet" href="city.css"><link rel="stylesheet" href="army-aaa-hud.css"><link rel="stylesheet" href="army-system-menu.css">'],
['<a id="attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors (ODbL)</a>','<span id="attr">Fictional world / 가상 세계</span>'],
...["city-roads.js","city-surroundings.js","city-facades.js","city-storefronts.js","city-street-assets.js"].map(f=>['<script src="'+f+'"></script>',""]),
['<script src="city-main.js"></script>','<script src="army-room-data.js"></script><script src="army-materials.js"></script><script src="army-real.js"></script><script src="army-grove-data.js"></script><script src="army-flora.js"></script><script src="army-base.js"></script><script src="army-character.js"></script><script src="army-village.js"></script><script src="army-room.js"></script><script src="army-barracks-life.js"></script><script src="army-px.js"></script><script src="army-canteen.js"></script><script src="army-gym.js"></script><script src="army-interiors.js"></script><script src="army-fitness.js"></script><script src="army-props.js"></script><script src="army-meme-data.js"></script><script src="army-memes.js"></script><script src="army-npc-dialogue.js"></script><script src="army-life.js"></script><script src="army-quest.js"></script><script src="army-journey.js"></script><script src="army-routine.js"></script><script src="army-snow.js"></script><script src="army-rollcall.js"></script><script src="army-incidents.js"></script><script src="army-futsal.js"></script><script src="army-avatar.js"></script><script src="campus-style.js"></script><script src="campus-avatar.js"></script><script src="etaverse-photo.js"></script><script src="world-photo.js"></script><script src="army-pbr.js"></script><script src="army-rank.js"></script><script src="army-slapstick.js"></script><script src="army-cutscene.js"></script><script src="army-aaa-hud.js"></script><script src="army-system-menu.js"></script><script src="city-main.js"></script>']]);
patch("world.js",[
 ['const TIER = (QS.get("gfx") || (MOBILE ? "low" : "mid")).toLowerCase(); // low | mid | high', 'const SW=(()=>{try{const c=document.createElement("canvas"),gl=c.getContext("webgl2")||c.getContext("webgl");if(!gl)return false;const e=gl.getExtension("WEBGL_debug_renderer_info"),r=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||"");gl.getExtension("WEBGL_lose_context")?.loseContext();return /SwiftShader|llvmpipe|Software/i.test(r);}catch(_){return false;}})();\n  const TIER = (QS.get("gfx") || (MOBILE || SW ? "low" : "mid")).toLowerCase(); // low | mid | high'],
 ['const TEXM = MOBILE ? 2048 : 4096, ASP = (Z1 - Z0) / (X1 - X0);', 'const TEXM = (MOBILE || TIER === "low") ? 2048 : 4096, ASP = (Z1 - Z0) / (X1 - X0);'],
 ['const pal = PAL[b.k] || PAL.other;', 'if (!b.armyInterior) {\n      const pal = PAL[b.k] || PAL.other;'],
 ['let cx = 0, cz = 0; for (const q of p)', '}\n      let cx = 0, cz = 0; for (const q of p)'],
 ['if (pip(x, z, B.p)) return B;', 'if (pip(x, z, B.p) && (!B.b.armyInterior || window.ArmyRoom.roomBlocked(x,z))) return B;']
]);
patch("player.js",[
 ['const dist = wide + (doorDistance - wide) * blend;', 'const room=window.ArmyRoom, indoor=room.roomAt(P.pos.x,P.pos.z);const dist = indoor?Math.min(indoor.camDist||4.5,wide):wide + (doorDistance - wide) * blend;'],
 ['const cx = focusX + Math.sin(cp.yaw) * hd, cz = focusZ + Math.cos(cp.yaw) * hd;', 'let cx = focusX + Math.sin(cp.yaw) * hd, cz = focusZ + Math.cos(cp.yaw) * hd;if(indoor){const r=indoor;cx=Math.max(r.x-r.width/2+.7,Math.min(r.x+r.width/2-.7,cx));cz=Math.max(r.z-r.depth/2+.7,Math.min(r.z+r.depth/2-.7,cz));}'],
 ['camera.position.set(cx, cyy, cz); camera.lookAt(focusX, focusY, focusZ);','if(indoor)cyy=Math.min(cyy,K.hAt(P.pos.x,P.pos.z)+3.35);camera.position.set(cx, cyy, cz); camera.lookAt(focusX, focusY, focusZ);'],
 ['P.cam.yaw -= dx * .005; P.cam.pitch = Math.max(.05, Math.min(1.35, P.cam.pitch + dy * .004));', 'const _cs = Number.isFinite(K.camSensitivity) ? K.camSensitivity : 1; P.cam.yaw -= dx * .005 * _cs; P.cam.pitch = Math.max(.05, Math.min(1.35, P.cam.pitch + dy * .004 * _cs));']
]);
write("army-room-data.js","(()=>{const ROOM="+JSON.stringify(ROOM)+",PX="+JSON.stringify(PX)+",CANTEEN="+JSON.stringify(CANTEEN)+",GYM="+JSON.stringify(GYM)+",HQ="+JSON.stringify(HQ)+",GUARD_POST="+JSON.stringify(GUARD_POST)+",SUPPLY_SHED="+JSON.stringify(SUPPLY_SHED)+",WASHROOM="+JSON.stringify(WASHROOM)+",AMMO_DEPOT="+JSON.stringify(AMMO_DEPOT)+",PARADE_PODIUM="+JSON.stringify(PARADE_PODIUM)+",VILLAGE_SHOP="+JSON.stringify(VILLAGE_SHOP)+",VILLAGE_HALL="+JSON.stringify(VILLAGE_HALL)+",ROOMS=[ROOM,PX,CANTEEN,GYM,HQ,GUARD_POST,SUPPLY_SHED,WASHROOM,AMMO_DEPOT,PARADE_PODIUM,VILLAGE_SHOP,VILLAGE_HALL];"+roomDoorPos.toString()+";"+roomAt.toString()+";"+roomInside.toString()+";"+roomBlocked.toString()+";window.ArmyRoom={ROOM,PX,CANTEEN,GYM,HQ,GUARD_POST,SUPPLY_SHED,WASHROOM,AMMO_DEPOT,PARADE_PODIUM,VILLAGE_SHOP,VILLAGE_HALL,ROOMS,roomDoorPos,roomAt,roomInside,roomBlocked};})();");
write("army-grove-data.js","window.ArmyScenicGroves="+scenicGroves.toString()+";\n");
fs.copyFileSync(new URL("./army-materials.js",import.meta.url),path.join(output,"army-materials.js"));
for(const f of ["army-real.js","army-flora.js","army-base.js","army-routine.js","army-barracks-life.js","army-snow.js","army-rollcall.js","army-interiors.js","army-pbr.js","army-rank.js","army-slapstick.js","army-cutscene.js","army-aaa-hud.js","army-aaa-hud.css","army-system-menu.js","army-system-menu.css"])fs.copyFileSync(new URL("./"+f,import.meta.url),path.join(output,f));
fs.copyFileSync(new URL("./army-character.js",import.meta.url),path.join(output,"army-character.js"));
fs.copyFileSync(new URL("./army-village.js",import.meta.url),path.join(output,"army-village.js"));
fs.copyFileSync(new URL("./army-room.js",import.meta.url),path.join(output,"army-room.js"));
fs.copyFileSync(new URL("./army-px.js",import.meta.url),path.join(output,"army-px.js"));
fs.copyFileSync(new URL("./army-canteen.js",import.meta.url),path.join(output,"army-canteen.js"));
fs.copyFileSync(new URL("./army-gym.js",import.meta.url),path.join(output,"army-gym.js"));
fs.copyFileSync(new URL("./army-fitness.js",import.meta.url),path.join(output,"army-fitness.js"));
patch("city-main.js",[['실제 지형을 불러오는 중','가상 병영을 불러오는 중'],['Loading real terrain','Loading fictional camp'],['data.worldType!=="neighborhood"&&data.worldType!=="city"','data.worldType!=="fictional"||data.fictional!==true']]);
patch("player.js",[['function makeStudent(jacket = "#1a5fb4")','function makeStudent(jacket = "#5e6b43", profile = "player")'],['const resetJump = () => { jumpHeight = 0; jumpVelocity = 0; };','const resetJump = () => { jumpHeight = 0; jumpVelocity = 0; };\n    P.cityJump=()=>{if(!P.jumping)jumpVelocity=5.2;};']]);
patch("city-runtime.js",[['실제 지도 및 고도 / 건물 높이 대부분 추정','가상의 병영 / 창작 지형과 건물'],['Real map and terrain / mostly estimated building heights','Fictional camp / original scenery'],['p.coordinates?L','p.local?L'],['b.disabled=!p.coordinates','b.disabled=!p.local'],['b.hs==="default"','K.D.fictional||b.hs==="default"'],['txt("b-shops",L("상가","Shops"));','txt("b-shops",L("상가","Shops"));$("b-shops").hidden=true;']]);
{const rtPath=path.join(output,"city-runtime.js");let rt=fs.readFileSync(rtPath,"utf8");const collisionNeedle='if(b&&(b.tagName!=="BUTTON"||b.parentElement!==menu))throw Error("Menu ID collision: "+id);';if(rt.includes(collisionNeedle)){rt=rt.replace('const menu=$("menu");let b=$(id);','const menu=$("menu");let b=$("b-"+id)||$(id);').replace(collisionNeedle,'if(b&&(b.tagName!=="BUTTON"||b.parentElement!==menu))b=null;');fs.writeFileSync(rtPath,rt);}}
fs.appendFileSync(path.join(output,"city.css"),'\n#loading,#places-close{background:#3f5035}#hint{background:#26382aee}header{border:1px solid #9aa68b}#stick{background:#394b3580}#menu button,#menu a{color:#293b28}#stick i{pointer-events:none}\n');
write("school.js","window.SCHOOL="+JSON.stringify({id:"army",short:["군대","Army"],full:["제404 생활대대","404th Life Battalion"],campus:["가상 병영","Fictional camp"],start:w.spawn,yaw:0,colors:{main:"#5e6b43"},worldType:"fictional"})+";\n");
json("campus.json",map);json("places.json",{places:w.zones.map(z=>({id:z.id,name:{ko:content.zones.find(a=>a.id===z.id).ko,en:content.zones.find(a=>a.id===z.id).en},local:[z.x,z.z]})).concat(layout.extra.map(z=>({id:z.id,name:{ko:z.ko,en:z.en},local:[z.x,z.z]})))});
for(const p of ["models","content","gameplay","scenery"])fs.cpSync(new URL("../"+p,import.meta.url),path.join(output,p),{recursive:true});
for(const f of ["content.json","stories.json"])fs.copyFileSync(new URL("../"+f,import.meta.url),path.join(output,f));
fs.copyFileSync(new URL("./army-props.js",import.meta.url),path.join(output,"army-props.js"));
write("army-meme-data.js","window.ArmyMemeData={quotes:"+JSON.stringify(quotes)+",puzzles:"+JSON.stringify(puzzles)+",createMemes:"+createMemes.toString()+"};\n");
fs.copyFileSync(new URL("./army-memes.js",import.meta.url),path.join(output,"army-memes.js"));
write("army-npc-dialogue.js","window.ArmyNpcDialogue={lines:"+JSON.stringify(npcLines)+",create:"+createDialogue.toString()+"};\n");
fs.copyFileSync(new URL("./army-life.js",import.meta.url),path.join(output,"army-life.js"));
for(const f of ["etaverse-photo.js","world-photo.js"])fs.copyFileSync(new URL("./"+f,import.meta.url),path.join(output,f));
fs.copyFileSync(new URL("./army-quest.js",import.meta.url),path.join(output,"army-quest.js"));
fs.copyFileSync(new URL("./army-journey.js",import.meta.url),path.join(output,"army-journey.js"));
fs.copyFileSync(new URL("./army-incidents.js",import.meta.url),path.join(output,"army-incidents.js"));
fs.copyFileSync(new URL("./army-futsal.js",import.meta.url),path.join(output,"army-futsal.js"));
// Shared character kit copied verbatim from yj-yu/univ-rpg-template (see integration/avatar/SOURCE.md); Army outfits live in army-avatar.js.
fs.copyFileSync(new URL("./army-avatar.js",import.meta.url),path.join(output,"army-avatar.js"));
for(const f of ["campus-style.js","campus-avatar.js"])fs.copyFileSync(new URL("./avatar/"+f,import.meta.url),path.join(output,f));
// Keep the pinned source unchanged; allow Army story NPC gestures & M2 slapstick skeletal clips in the generated copy.
patch("campus-avatar.js",[
 ["if(r.kind===\"peer\"&&r.obj.hp<=0)clip=\"death\";","if(r.kind===\"peer\"&&r.obj.hp<=0)clip=\"death\";\n   else if(r.kind===\"other\"&&host.userData.armySlapstickClip){if(host.userData.armyClipSeq!==r.inst._seq){r.inst.clip=null;r.inst._seq=host.userData.armyClipSeq;}clip=host.userData.armySlapstickClip;rate=host.userData.armySlapstickRate||1;}"],
 ["else if(r.speed>.35){clip=\"walk\";rate=Math.min(1.5,Math.max(.7,r.speed/4));}","else if(r.speed>.35){clip=\"walk\";rate=Math.min(1.5,Math.max(.7,r.speed/4));}\n   else if(r.kind===\"other\"&&host.userData.npcHello)clip=\"wave\";\n   else if(r.kind===\"other\"&&host.userData.armyNpcGesture>0){clip=\"interact\";rate=host.userData.armyNpcGesture;}"],
 ["play(r.inst,clip,rate);tick(r.inst,dt);sit(r.inst,seat);","r.inst.walkPace=host.userData.armySlapstickClip?null:r.speed;play(r.inst,clip,rate);tick(r.inst,dt);sit(r.inst,seat);\n   if(host.userData.armyNpcGesture!==undefined){const action=r.inst.actions[r.inst.clip];host.userData.armyNpcRenderedClip=r.inst.clip;host.userData.armyNpcClipTime=action?.time??0;host.userData.armyNpcClipRunning=!!action?.isRunning();}"],
 ["if(r.host?.userData?.figure){r.host.userData.figure.visible=!farReady;setAnchor(r.host,null);}","if(r.host?.userData?.figure){r.host.userData.figure.visible=!farReady;setAnchor(r.host,null);}\n   if(r.host?.userData?.armyNpcGesture!==undefined){delete r.host.userData.armyNpcRenderedClip;delete r.host.userData.armyNpcClipTime;delete r.host.userData.armyNpcClipRunning;}"],
 ["const name=wavePending>0?\"wave\":playerClip(),speed=name===\"run\"?Math.min(1.5,Math.max(.9,Math.abs(P.speed)/9)):name===\"walk\"?Math.min(1.5,Math.max(.85,Math.abs(P.speed)/5)):1;\n     wavePending=Math.max(0,wavePending-dt);\n     play(player,name,P.jumping?.75:speed);","const customClip=playerHost.userData.armyPlayerClip;if(customClip&&playerHost.userData.armyClipSeq!==player._seq){player.clip=null;player._seq=playerHost.userData.armyClipSeq;}const name=customClip||(wavePending>0?\"wave\":playerClip()),speed=name===\"run\"?Math.min(1.5,Math.max(.9,Math.abs(P.speed)/9)):name===\"walk\"?Math.min(1.5,Math.max(.85,Math.abs(P.speed)/5)):1;\n     wavePending=Math.max(0,wavePending-dt);\n     play(player,name,customClip?(playerHost.userData.armyPlayerRate||1):(P.jumping?.75:speed));"]
]);
fs.cpSync(new URL("./avatar/avatar-assets",import.meta.url),path.join(output,"avatar-assets"),{recursive:true});
// Stamp the generated avatar and bundled manifest/GLB requests together.
const avatarVersion=createHash("sha256").update(fs.readFileSync(path.join(output,"campus-avatar.js"))).update(fs.readFileSync(path.join(output,"avatar-assets","manifest.json"))).digest("hex").slice(0,16);
patch("index.html",[['<script src="campus-avatar.js"></script>','<script src="campus-avatar.js?v='+avatarVersion+'"></script>']]);
patch("city-runtime.js",[['if(!$("card").hidden){$("card").hidden=true;return;}','if(!$("card").hidden){$("card").hidden=true;return;}if(K.armyFutsal?.interact()||K.armyFitness?.interact()||K.armyInteriors?.interactNpc()||K.armyLife?.interact()||K.armyInteriors?.interactDoor())return;']]);
json("build-evidence.json",{status:"unverified-preview",fictional:true,templateRevision:"0aebf794102e2a358e3320d9f48f64188c7e3ca5",buildings:map.b.length,terrainSamples:map.hm.v.length,features:{combat:false,vehicles:false,multiplayer:false,interiors:true,walkableInteriors:ROOMS.map(r=>r.id),pbrRealistic:true,aaaHud:true,antiFlickerRadar:true,systemMenu6Tab:true,quickSlotHotbar:true,privateLifeSim:true,cutscenes:true,slapstick:true,rankProgression:true,firstDayStory:true,pxFestivalStory:true,picnicStory:true,farewellStory:true}});
console.log("Army staged: "+map.b.length+" buildings, "+map.hm.v.length+" terrain samples; existing WORLD engine.");

fs.appendFileSync(path.join(output,"city.css"),'\n#army-fitness{background:#f4f4e9;color:#26382a}#army-fitness progress{width:100%;accent-color:#687b4c}#army-fitness h2{font-size:24px;margin:0 0 10px}.army-fitness-sequence,.army-fitness-buttons{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}.army-fitness-sequence span{width:38px;height:38px;display:grid;place-items:center;border-radius:8px;color:#1a2b23;font-size:20px}.army-fitness-sequence .current{outline:3px solid #26382a;outline-offset:2px}.army-fitness-sequence .finished{opacity:.4}.army-fitness-buttons button,#army-fitness-close{min-height:44px}#army-fitness-close{margin-top:12px}\n');

// Higher near-field foliage geometry only on high, preserving far LOD and low-tier budget.
patch("campus-nature.js",[['lv = Math.min(lv, hAt(ccx, ccz)) + .15;','lv = K.D.fictional ? lv - .35 : Math.min(lv, hAt(ccx, ccz)) + .15;'],['LOW ? 0 : 1, -2.4, 2.4, LOW ? .06 : .1','LOW ? 0 : HIGH ? 2 : 1, -2.4, 2.4, LOW ? .06 : .12'],['LOW ? 5 : 7, 1, true','LOW ? 5 : 10, 1, true'],['LOW ? 6 : 8);','LOW ? 6 : HIGH ? 12 : 10);']]);

patch("player.js",[['const strap=detail(torso,"#353b40",side*.155,1.13,.116,.026,.265,.018);','const strap=detail(torso,"#353b40",side*.155,1.13,.116,.026,.265,.018);strap.visible=false;'],['g.traverse(o => { if (o.isMesh) o.castShadow = true; });\n      return g;','window.ArmyCharacter.dress(g,profile);g.traverse(o => { if (o.isMesh) o.castShadow = true; });\n      return g;']]);

// Keep dialogue in the left HUD lane, with a scrollable close action on short screens.
fs.appendFileSync(path.join(output,"city.css"),"\n#card{pointer-events:auto;overflow-y:auto;overscroll-behavior:contain;overflow-wrap:anywhere;max-height:max(0px,calc(100dvh - var(--army-card-top,118px) - 180px))}@media(max-width:760px){#card{left:12px;max-width:min(330px,calc(100vw - 173px))}}\n");
