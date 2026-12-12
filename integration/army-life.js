/* ARMY culture adapter. Shared KRPG characters, clock, input and card UI. */
(()=>{"use strict";const K=window.KRPG,L=I18N.L,$=id=>document.getElementById(id);
// R04: short deterministic walks; sample the entire swept path rather than only its endpoint.
function routeClear(a,b,pass,height){
 const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(d/.2));
 let last=height(a.x,a.z);if(!Number.isFinite(last))return false;
 for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,h=height(x,z);
  if(!Number.isFinite(h)||Math.abs(h-last)>.16||![[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].every(([dx,dz])=>pass(x+dx,z+dz)))return false;last=h;}
 return true;
}
function walkStep(a,b,dt){const d=Math.hypot(b.x-a.x,b.z-a.z),m=Math.min(d,1.15*Math.max(0,Math.min(.1,dt)));return d>0?{x:a.x+(b.x-a.x)*m/d,z:a.z+(b.z-a.z)*m/d}:{x:a.x,z:a.z}}
// The pinned WORLD frame loop caps simulation time to .1s per rendered frame.
 // Recover part of elapsed time for long scheduled trips only, using the same swept
 // collision checks in short steps. Limit catch-up to 5x the engine budget (.5s/frame).
function scheduledSteps(dt,wallDt){
 const step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
 if(!step)return [];
 const total=Math.max(step,Math.min(step*5,Number.isFinite(wallDt)?wallDt:step));
 const count=Math.ceil(total/.05);
 return Array(count).fill(total/count);
}
// Nearby role actors also need bounded elapsed-time recovery during local loops.
function localRoleSteps(dt,wallDt,active){
 const step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
 if(!active||!Number.isFinite(wallDt)||wallDt<=step)return step?[step]:[];
 return scheduledSteps(step,wallDt);
}
// Conversation distance hysteresis avoids rapid walk/idle switching near the boundary.
function approachHold(held,d){return d<=(held?7:6)}
// Visual greeting only. Keep the approach latch and cooldown out of saved relationships.
function greeting(a,d,dt,canGreet){
 a.greetCooldown=Math.max(0,(a.greetCooldown||0)-dt);
 if(!a.nearPlayer){a.greeted=false;a.greetTime=0;return false}
 if(!a.greeted&&d>.2&&d<=4.5&&!a.greetCooldown&&canGreet()){
  a.greeted=true;a.greetTime=1.6;a.greetCooldown=12;
 }
 a.greetTime=Math.max(0,(a.greetTime||0)-dt);
 return a.greetTime>0;
}
function turnTowards(yaw,target,dt){
 const delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw)),limit=3*Math.max(0,Math.min(.1,dt));
 return yaw+Math.max(-limit,Math.min(limit,delta));
}
// Bounded two-corner route pilot; failure never moves the actor.
function scheduleRoute(a,b,pass,height){
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d)||d>180)return null;
 const clear=(p,q)=>routeClear(p,q,pass,height);
 if(clear(a,b))return [{x:b.x,z:b.z}];
 if(d<.1)return null;
 for(const off of [8,-8,16,-16,32,-32,48,-48]){
  const p={x:a.x+dx*.25-dz/d*off,z:a.z+dz*.25+dx/d*off};
  const q={x:a.x+dx*.75-dz/d*off,z:a.z+dz*.75+dx/d*off};
  if(clear(a,p)&&clear(p,q)&&clear(q,b))return [p,q,{x:b.x,z:b.z}];
 }
 return null;
}
// Only retry after sustained blockage; keep the current destination and never warp.
function retryScheduleRoute(trip,position,dt,pass,height){
 trip.blockedFor=(trip.blockedFor||0)+Math.max(0,Math.min(.1,dt));
 if(trip.blockedFor<(trip.retryAfter||3))return false;
 trip.blockedFor=0;trip.retryAfter=10;
 const points=scheduleRoute(position,trip.destination,pass,height);
 if(!points)return false;
 trip.points=points;return true;
}
// R04: role-specific breaks after reaching the afternoon destination.
const roleActivities={
 coach:{zone:"field",pause:3.6,gesture:1.9,rate:1.1,ko:"연병장 한 바퀴 돌았어. 오늘은 바람도 운동 중인가 봐.",en:"One lap of the field done. Even the wind is getting a workout today."},
 clerk:{zone:"library",pause:4.4,gesture:2.3,rate:.85,ko:"도서관까지 왔는데 목록만 한 장 더 늘었네. 잠깐 정리하고 갈게.",en:"I made it to the library and the list grew by one page. Time to sort things out."}
};
// Weather changes only the coach's afternoon plan. Falling snow, not residual cover,
// uses hysteresis so a slowly changing weather intensity cannot flap the schedule.
function wetSchedule(kind,falling,held){return kind==="rain"||kind==="snow"||(Number.isFinite(falling)&&falling>=(held?.1:.25))}
function routineZone(id,activities,now,wet){return id==="coach"&&now==="afternoon"&&wet&&activities[now]==="field"?"sports":activities[now]}
const cookActivities={
 canteen:{zone:"canteen",pause:4.2,gesture:2.1,rate:.9,ko:"식판 수를 세었는데 국자가 하나 더 있네. 잠깐 정리할게.",en:"I counted the trays, but there is an extra ladle. Let me tidy up."},
 garden:{zone:"garden",pause:4.8,gesture:2.4,rate:.75,ko:"상추가 오늘도 메뉴 회의에 출석했네. 잘 자라고 있어!",en:"The lettuce made it to the menu meeting again. Growing nicely!"}
};
// Original shopkeeper gestures at the two existing routine locations; no new trips or save fields.
const shopActivities={
 px:{zone:"px",pause:4.5,gesture:2.2,rate:.8,ko:"과자 진열을 끝냈는데 제일 먼저 팔린 건 빈 상자였으면 좋겠네. 또 정리해야지!",en:"Shelves stocked. If only the empty box sold first! Time to tidy up again."},
 canteen:{zone:"canteen",pause:4.3,gesture:2.0,rate:.95,ko:"오늘 식당 메뉴랑 간식 궁합을 연구 중이야. 맛있는 건 논문이 필요 없겠지?",en:"Researching snack pairings for today's lunch. Good food probably doesn't need a thesis!"}
};
const wetCoachActivity={zone:"sports",pause:4.1,gesture:2.0,rate:.85,ko:"비나 눈이 오면 연병장 대신 체육관 옆에서 쉬어 가자. 운동화도 쉬는 날이 있어야지.",en:"Rain or snow? Let's rest by the gym instead of the field. Even trainers deserve a day off."};
function roleActivity(id,zone,wetAfternoon=false){if(id==="cook")return Object.hasOwn(cookActivities,zone)?cookActivities[zone]:null;if(id==="shop")return Object.hasOwn(shopActivities,zone)?shopActivities[zone]:null;if(id==="coach"&&zone==="sports"&&wetAfternoon)return wetCoachActivity;const a=roleActivities[id];return a?.zone===zone?a:null}
function roleGesture(id,zone,pause,atAnchor,wetAfternoon=false){const a=roleActivity(id,zone,wetAfternoon);return a&&atAnchor&&pause>0&&pause>a.pause-a.gesture&&pause<=a.pause?a.rate:0}
const socialScripts=[
 [{ko:"오늘 양말 찾았어요!",en:"Found my socks!"},{ko:"달력도 찾아 줘.",en:"Find my calendar too."}],
 [{ko:"산책 같이 가요?",en:"Fancy a walk?"},{ko:"좋지, 잠깐만.",en:"Sure, in a minute."}],
 [{ko:"간식 하나 남았어요.",en:"One snack left."},{ko:"반씩 나누자.",en:"Let's split it."}]
];
function socialEligible(a,b,player,now,clear){
 if(!a?.mesh?.visible||!b?.mesh?.visible||!a.anchor||!b.anchor||a.trip||b.trip||a.zone!==b.zone||a.period!==now||b.period!==now||a.routine.activities[now]!==a.zone||b.routine.activities[now]!==b.zone)return false;
 const p=a.mesh.position,q=b.mesh.position,d=(u,v)=>Math.hypot(u.x-v.x,u.z-v.z),pair=d(p,q);
 return pair>=1.1&&pair<=5.5&&[p,q].every(v=>d(v,player)>8&&d(v,player)<=26)&&clear(p,q);
}
function socialPhase(elapsed){return elapsed<0||elapsed>=5600?-1:elapsed<2800?0:1}
 // Choose a clear HUD rectangle for readable overhead dialogue captions. No input targets.
function socialCaptionRect(w,h,width,height,blocks){
 if(![w,h,width,height].every(Number.isFinite)||width<=0||height<=0||width>w-24||height>h-24)return null;
 const gap=8,edge=12,clamp=(v,max)=>Math.max(edge,Math.min(max,v));
 const maxX=w-width-edge,maxY=h-height-edge;
 const xs=[(w-width)/2,edge,maxX],ys=[maxY];
 for(const b of blocks){xs.push(b.left-width-gap,b.right+gap);ys.push(b.top-height-gap,b.bottom+gap)}
 const candidates=[];
 for(const x0 of xs)for(const y0 of ys){const x=clamp(x0,maxX),y=clamp(y0,maxY);
  if(blocks.some(b=>x<b.right+gap&&x+width>b.left-gap&&y<b.bottom+gap&&y+height>b.top-gap))continue;
  candidates.push({x,y,score:(maxY-y)+Math.abs(x-(w-width)/2)*.65});
 }
 candidates.sort((a,b)=>a.score-b.score);const best=candidates[0];return best?{x:best.x,y:best.y}:null;
}
window.ArmyNpcWalk={routeClear,walkStep,approachHold,greeting,turnTowards,scheduleRoute,retryScheduleRoute,scheduledSteps,localRoleSteps,roleActivity,roleGesture,wetSchedule,routineZone,socialEligible,socialPhase,socialScripts,socialCaptionRect};
K.onBuilt(()=>{const T=K.T,P=K.player,S=K.armyLife={ready:false,actors:[],period:null};
const colors={rookie:"#697952",senior:"#46543b",shop:"#777955",cook:"#d8d6c7",clerk:"#53634a",coach:"#535f48",caretaker:"#79734d"};
const json=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+" "+r.status);return r.json()};
const local=v=>L(v.ko,v.en),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dialogue=window.ArmyNpcDialogue?.create(window.ArmyNpcDialogue.lines);
function period(){const h=K.clock?.hour??8;return h<6||h>=22?"night":h<12?"morning":h<18?"afternoon":"evening"}
function locate(zone,occupied){const [x,z]=zone.local,B=K.D.b.find(b=>b.id===zone.id),depth=B?Math.max(...B.p.map(p=>p[1]))-z:0;
for(let row=0;row<6;row++)for(const off of [0,2.5,-2.5,5,-5,7.5,-7.5]){const p={x:x+off,z:z+depth+2.5+row*2.5};if(!P.blocked(p.x,p.z)&&K.waterAt(p.x,p.z)==null&&occupied.every(o=>distance(o,p)>1.6)&&Number.isFinite(K.hAt(p.x,p.z)))return p}return null}
function tag(name){const c=document.createElement("canvas");c.width=256;c.height=64;const ctx=c.getContext("2d");ctx.fillStyle="#1b2d24e8";ctx.fillRect(0,0,256,64);ctx.fillStyle="#eef4d9";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 25px system-ui";ctx.fillText(name,128,32,244);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));s.scale.set(2.8,.7,1);s.position.y=2.3;return s}
// One nearby exchange, only for the naturally co-located barracks pair.
let socialSerial=0,socialCooldown=0,socialPoll=0;
 // A short, speaker-labelled subtitle remains readable when world sprites overlap.
const caption=document.createElement("div");caption.id="army-social-caption";caption.setAttribute("role","status");caption.setAttribute("aria-live","polite");caption.setAttribute("aria-atomic","true");
caption.style.cssText="position:absolute;z-index:3;pointer-events:none;padding:8px 12px;border:1px solid #c6d4b3;border-radius:9px;background:#182b20f5;color:#fff;font:600 14px/1.35 system-ui;text-align:center;overflow-wrap:anywhere;visibility:hidden";
caption.hidden=true;$("hud").append(caption);
let captionAt=0;
function clearCaption(){caption.hidden=true;caption.textContent="";captionAt=0;}
function placeCaption(now){
 if(now<captionAt)return;captionAt=now+500;
 const hud=$("hud"),w=hud.clientWidth,h=hud.clientHeight;
 const blocks=[...hud.querySelectorAll("header,#mini,#menu,#gk-time,#hint,#toasts,#card,#stick,#b-act,#b-jump"),$("army-futsal-hud"),$("attr")].filter(Boolean).map(el=>el.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0);
 for(const width of [...new Set([Math.min(340,w-24),Math.min(230,w-24),Math.min(155,w-24)])]){
  if(width<120)continue;caption.style.width=width+"px";const height=caption.offsetHeight;
  const pos=socialCaptionRect(w,h,width,height,blocks);if(!pos)continue;
  caption.style.left=pos.x+"px";caption.style.top=pos.y+"px";caption.style.visibility="visible";return;
 }
 caption.style.visibility="hidden";
}
function showCaption(actor,line,now){caption.hidden=false;caption.textContent=local(actor.name)+": "+local(line);captionAt=0;placeCaption(now);}

function removeSocialBubble(s){if(s.bubble){s.bubble.parent?.remove(s.bubble);s.bubble.material.map.dispose();s.bubble.material.dispose();s.bubble=null}}
function endSocial(){
 const s=S.social;if(!s)return;removeSocialBubble(s);clearCaption();
 for(const a of s.actors){a.mesh.userData.armyNpcGesture=0;a.moving=false}
 S.social=null;socialCooldown=performance.now()+24000;
}
function updateSocial(dt){
 const now=performance.now(),phase=period(),modal=!!document.querySelector("dialog[open]")||!$("card")?.hidden;
 const eligible=(a,b)=>!modal&&socialEligible(a,b,P.pos,phase,(p,q)=>routeClear(p,q,(x,z)=>!P.blocked(x,z)&&K.waterAt(x,z)==null,K.hAt));
 if(!S.social){
  if(now<socialCooldown||now<socialPoll)return;
  socialPoll=now+750;
  const a=S.actors.find(o=>o.id==="rookie"),b=S.actors.find(o=>o.id==="senior");
  if(!eligible(a,b))return;
  S.social={actors:[a,b],script:socialScripts[socialSerial++%socialScripts.length],started:now,phase:-1,bubble:null};
 }
 const s=S.social,[a,b]=s.actors,turn=socialPhase(now-s.started);
 if(turn<0||!eligible(a,b)){endSocial();return}
 if(s.phase!==turn){
  removeSocialBubble(s);s.phase=turn;s.bubble=tag(local(s.script[turn]));s.bubble.name="army-social-line";
  s.bubble.position.y=3.05;s.bubble.scale.set(2.5,.625,1);s.actors[turn].mesh.add(s.bubble);showCaption(s.actors[turn],s.script[turn],now);
 }
 placeCaption(now);
 for(let i=0;i<2;i++){const actor=s.actors[i],m=actor.mesh,q=s.actors[1-i].mesh.position;
  m.userData.npcHello=false;actor.moving=false;m.rotation.y=turnTowards(m.rotation.y,Math.atan2(q.x-m.position.x,q.z-m.position.z),dt);
  m.userData.armyNpcGesture=i===turn?.85:0;K.humanGait?.(m,actor.phase||0,false,false,0);
 }
}
function relocate(){
 const now=period();S.period=now;
 S.wetSchedule=wetSchedule(K.weather?.kind,window.ArmySnow?.falling,S.wetSchedule);
 for(const a of S.actors){if(!a.mesh)continue;
  const zone=S.zones.get(routineZone(a.id,a.routine.activities,now,S.wetSchedule));if(!zone)continue;
  // Two bounded pilots: coach sports/field and clerk office/library. Other schedules unchanged.
  if((a.id==="coach"||a.id==="clerk")&&a.anchor){
   if(a.trip&&a.trip.zone===zone.id){a.trip.period=now;continue}
   if(a.trip){a.trip=null;a.target=null;a.retryAt=0}
   if(a.zone===zone.id&&distance(a.mesh.position,a.anchor)<=2.3){a.period=now;continue}
   if(performance.now()<(a.retryAt||0))continue;
   a.retryAt=performance.now()+10000;
   const occupied=S.actors.filter(o=>o!==a&&o.anchor&&o.mesh.visible).flatMap(o=>[o.anchor,o.mesh.position]);
   const p=a.zone===zone.id?a.anchor:locate(zone,occupied);if(!p)continue;
   const points=scheduleRoute(a.mesh.position,p,(x,z)=>!P.blocked(x,z)&&K.waterAt(x,z)==null,K.hAt);
   if(points){a.trip={zone:zone.id,period:now,destination:{...p},points};a.target=null;a.pause=0}
   continue;
  }
  if(a.period===now)continue;
  if(a.anchor&&a.zone===zone.id){a.period=now;continue}
  const occupied=S.actors.filter(o=>o!==a&&o.anchor&&o.mesh.visible).flatMap(o=>[o.anchor,o.mesh.position]);
  const p=locate(zone,occupied);if(!p)continue;
  // Keep a nearby actor available for dialogue; defer schedule changes at either end.
  if(a.anchor&&(distance(a.mesh.position,P.pos)<65||distance(p,P.pos)<65))continue;
  a.anchor={...p};a.target=null;a.pause=.8;a.phase=0;a.walked=a.walked||0;a.moving=false;a.nearPlayer=false;a.greetTime=0;a.greeted=false;
  a.mesh.position.set(p.x,K.hAt(p.x,p.z),p.z);a.mesh.visible=true;a.zone=zone.id;a.period=now;
 }
}
function pass(a,x,z){
 return !P.blocked(x,z)&&K.waterAt(x,z)==null&&Math.hypot(x-P.pos.x,z-P.pos.z)>4.5&&
 S.actors.every(o=>o===a||!o.anchor||!o.mesh.visible||Math.hypot(x-o.mesh.position.x,z-o.mesh.position.z)>1.05);
}
const wetAfternoon=()=>S.period==="afternoon"&&!!S.wetSchedule;
function walk(a,dt){
 const m=a.mesh,pos=m.position,d=distance(pos,P.pos);a.moving=false;
 // Reset every actor before walking or pausing; a previous role gesture must not persist.
 m.userData.armyNpcGesture=0;
 a.nearPlayer=approachHold(a.nearPlayer,d);
 const modal=!!document.querySelector("dialog[open]");
 const busy=modal||!$("card")?.hidden||m.userData.armySlapstickClip;
 m.userData.npcHello=greeting(a,d,dt,()=>!busy&&a.id!=="cat"&&
  routeClear(pos,P.pos,(x,z)=>!P.blocked(x,z)&&K.waterAt(x,z)==null,K.hAt))&&!busy;
 if(a.nearPlayer||(!a.trip&&d>32)||modal){
  // Do not snap to an arbitrary angle when the player and NPC share a position.
  if(a.nearPlayer&&d>.2)m.rotation.y=turnTowards(m.rotation.y,Math.atan2(P.pos.x-pos.x,P.pos.z-pos.z),dt);
  if(d<=32)K.humanGait?.(m,a.phase||0,false,false,0);return;
 }
 const safe=(x,z)=>pass(a,x,z),clear=(from,to)=>routeClear(from,to,safe,K.hAt);
 // Walk every scheduled step through the existing swept collision gate.
 if(a.trip){
  const goal=a.trip.points[0],next=walkStep(pos,goal,dt);
  if(clear(pos,next)){
   const moved=distance(pos,next);
   if(moved>0){a.trip.blockedFor=0;a.trip.retryAfter=3;m.rotation.y=turnTowards(m.rotation.y,Math.atan2(next.x-pos.x,next.z-pos.z),dt);
    pos.set(next.x,K.hAt(next.x,next.z),next.z);a.phase=(a.phase||0)+moved*5;a.walked+=moved;a.moving=true;}
   if(distance(pos,goal)<.015){
    a.trip.points.shift();
    if(!a.trip.points.length){a.anchor=a.trip.destination;a.zone=a.trip.zone;a.period=a.trip.period;a.trip=null;a.pause=roleActivity(a.id,a.zone,wetAfternoon())?.pause??1.4}
   }
  }else retryScheduleRoute(a.trip,pos,dt,safe,K.hAt);
  if(d<=32)K.humanGait?.(m,a.phase||0,false,false,a.moving?.55:0);
  return;
 }
 a.pause=Math.max(0,(a.pause||0)-dt);
 if(!a.target&&a.pause>0&&distance(pos,a.anchor)<=.2){
  const rate=roleGesture(a.id,a.zone,a.pause,true,wetAfternoon());
  if(rate)m.userData.armyNpcGesture=rate;
 }
 if(!a.target&&a.pause===0){
  if(distance(pos,a.anchor)>.2){if(clear(pos,a.anchor))a.target={...a.anchor}}
  else{
   const offset=S.actors.indexOf(a)*3+(a.routeIndex||0);
   for(let i=0;i<8;i++){const angle=(i+offset)*Math.PI/4,p={x:a.anchor.x+2.2*Math.cos(angle),z:a.anchor.z+2.2*Math.sin(angle)};
    if(clear(pos,p)){a.target=p;a.routeIndex=(a.routeIndex||0)+1;break;}}
  }
  if(!a.target)a.pause=1;
 }
 if(a.target){
  const next=walkStep(pos,a.target,dt);
  if(!clear(pos,next)){a.target=null;a.pause=1;}
  else{
   const moved=distance(pos,next);
   if(moved>0){const yaw=Math.atan2(next.x-pos.x,next.z-pos.z),turn=Math.atan2(Math.sin(yaw-m.rotation.y),Math.cos(yaw-m.rotation.y));
    m.rotation.y+=turn*Math.min(1,dt*8);pos.set(next.x,K.hAt(next.x,next.z),next.z);
    a.phase=(a.phase||0)+moved*5;a.walked+=moved;a.moving=true;}
   if(distance(pos,a.target)<.015){a.target=null;a.pause=distance(pos,a.anchor)<=.2?(roleActivity(a.id,a.zone,wetAfternoon())?.pause??1.4):1.4;}
  }
 }
 K.humanGait?.(m,a.phase||0,false,false,a.moving?.55:0);
}
S.interact=()=>{if(!S.ready)return false;const nearest=S.actors.map(a=>({a,pos:a.id==="cat"?K.armyProps?.cat?.position:a.mesh.position})).filter(v=>v.pos&&(v.a.id==="cat"||v.a.mesh.visible)).map(v=>({...v,d:distance(v.pos,P.pos)})).sort((a,b)=>a.d-b.d)[0];if(!nearest||nearest.d>4.5)return false;P.clearInput();const a=nearest.a,c=$("card"),h=document.createElement("strong"),p=document.createElement("p"),close=document.createElement("button");h.textContent=local(a.name);p.textContent=local((!a.trip&&roleActivity(a.id,a.zone,wetAfternoon()))||a.routine.dialogue);const fresh=dialogue?.next(a.id,period());if(fresh){const line=document.createElement("p");line.id="army-npc-context";line.textContent=local(fresh);line.dataset.lineId=fresh.id;line.style.cssText="margin:6px 0;color:inherit";p.after(line);a.contextLine=line;}close.textContent=L("닫기","Close");close.onclick=()=>c.hidden=true;c.replaceChildren(h,p,close);if(fresh)c.insertBefore(a.contextLine,close);K.armyMemes?.talk(a.id,c);c.hidden=false;S.lastTalk=a.id;return true};
function journal(data,source){const d=document.createElement("dialog"),title=document.createElement("h2");d.id="army-journal";title.id="army-journal-title";d.setAttribute("aria-labelledby",title.id);title.textContent=L("군대 문화 도감","Military-life journal");d.append(title);
function refLink(ref){if(!ref||!/^https:\/\//.test(ref.url))return;const row=document.createElement("p"),a=document.createElement("a");a.href=ref.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=ref.title;row.append(a);d.append(row)}
for(const g of data.glossary){const h=document.createElement("h3"),p=document.createElement("p");h.textContent=L(g.ko,g.en);p.textContent=L(g.definitionKo,g.definitionEn);d.append(h,p);refLink(source.sources.find(s=>s.id===g.source))}
const refs=document.createElement("h3");refs.textContent=L("참고 작품","Cultural references");d.append(refs);for(const ref of source.sources.filter(s=>s.kind==="official-work"||s.kind==="official-episode-list"))refLink(ref);
K.armyMemes?.attach(d);const close=document.createElement("button");close.id="army-journal-close";close.textContent=L("닫기","Close");close.onclick=()=>d.close();d.append(close);d.addEventListener("close",()=>P.clearInput());document.body.append(d);const btn=K.addButton("army-journal",L("도감","Journal"),L("군대 문화 도감","Military-life journal"),()=>{P.clearInput();d.showModal()});btn.id="b-army-journal"}
Promise.all([json("content/culture.json"),json("content.json"),json("places.json")]).then(([data,source,places])=>{S.zones=new Map(places.places.map(z=>[z.id,z]));for(const r of data.npcs){const n=source.npcs.find(n=>n.id===r.id);if(!n)throw Error("Missing NPC "+r.id);const a={id:r.id,routine:r,name:{ko:n.ko,en:n.en}};if(r.id!=="cat"){a.mesh=K.makeStudent(colors[r.id]||"#5e6b43",r.id);a.mesh.name="army-npc-"+r.id;if(a.mesh.userData.bag)a.mesh.userData.bag.visible=false;a.mesh.add(tag(local(a.name)));K.scene.add(a.mesh)}S.actors.push(a)}relocate();journal(data,source);S.ready=true}).catch(e=>{S.error=String(e);console.error("Army culture",e)});
let tick=0;K.onFrame((dt,_end,wallDt)=>{
 if(!S.ready)return;
 const step=Math.max(0,Math.min(.1,dt));
 if((tick+=dt)>=.5){tick=0;relocate()}
 updateSocial(step);
 for(const a of S.actors)if(a.anchor&&a.mesh?.visible){
  if(S.social?.actors.includes(a))continue;
  if(!a.trip){
   const active=distance(a.mesh.position,P.pos)<=32&&!!roleActivity(a.id,a.zone,wetAfternoon());
   for(const sub of localRoleSteps(step,wallDt,active)){
    walk(a,sub);
    if(a.nearPlayer||document.querySelector("dialog[open]"))break;
   }
   continue;
  }
  for(const sub of scheduledSteps(step,wallDt)){
   walk(a,sub);
   if(!a.trip||a.nearPlayer)break;
  }
 }
});
});})();