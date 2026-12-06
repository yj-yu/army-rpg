/* Local-only pilot. Reuses the actual CC0 cat mesh; no skeletal animation claimed. */
(()=>{"use strict";const K=window.KRPG;if(!K)return;const createCat=function createCat(home){
 if(!Number.isFinite(home.x)||!Number.isFinite(home.z))throw Error("Invalid home");
 const points=[[3,1],[1,4],[-3,2],[-4,-1],[-1,-4],[3,-2]].map(([x,z])=>({x:home.x+x,z:home.z+z}));
 let p={...home},yaw=0,mode="rest",pause=2.8,target=null,index=0,walked=0,held=false,restCount=0;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const rotate=(a,dt)=>{const d=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw));yaw+=Math.max(-dt*3,Math.min(dt*3,d))};
 function snapshot(){return {x:p.x,z:p.z,yaw,mode,walked,restCount}}
 function route(a,b,pass,height){const n=Math.max(1,Math.ceil(dist(a,b)/.15));let h=height(a.x,a.z);if(!Number.isFinite(h))return false;
 for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,v=height(x,z);if(!Number.isFinite(v)||Math.abs(v-h)>.12||![[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].every(([dx,dz])=>pass(x+dx,z+dz)))return false;h=v}return true}
 function step(dt,player,pass,height,modal=false){
  if(!Number.isFinite(dt)||dt<=0||!player||!Number.isFinite(player.x)||!Number.isFinite(player.z))return snapshot();
  dt=Math.min(dt,.1);const d=dist(p,player);if(modal)return snapshot();
  held=d<=(held?3.5:2.8);
  if(held){mode="greet";if(d>.15)rotate(Math.atan2(player.x-p.x,player.z-p.z),dt);return snapshot()}
  if(d>45){mode="rest";return snapshot()}
  if(pause>0){mode="rest";pause=Math.max(0,pause-dt);return snapshot()}
  const safe=(x,z)=>dist({x,z},player)>1.35&&pass(x,z);
  if(!target){
   for(let i=0;i<points.length;i++){const q=points[index++%points.length];if(dist(p,q)>.15&&route(p,q,safe,height)){target=q;break}}
   if(!target){mode="rest";pause=2;return snapshot()}
  }
  const len=dist(p,target),v=Math.min(.68*dt,len),q={x:p.x+(target.x-p.x)*v/len,z:p.z+(target.z-p.z)*v/len};
  if(!route(p,q,safe,height)){target=null;pause=1.5;mode="rest";return snapshot()}
  rotate(Math.atan2(q.x-p.x,q.z-p.z),dt);p=q;walked+=v;mode="walk";
  if(dist(p,target)<.001){target=null;pause=3+(restCount%3)*1.4;restCount++;mode="rest"}
  return snapshot()
 }
 return {step,snapshot};
};
K.onBuilt(()=>{let cat,controller;const S=K.armyCatLab={ready:false,snapshot:()=>controller?.snapshot()};K.onFrame(dt=>{
 if(!controller){if(!K.armyProps?.ready||!K.armyProps.cat)return;cat=K.armyProps.cat;controller=createCat({x:cat.position.x,z:cat.position.z});S.ready=true}
 const P=K.player;if(!P?.pos)return;const modal=!!document.querySelector("dialog[open]")||document.getElementById("card")?.hidden===false;
 const v=controller.step(dt,P.pos,(x,z)=>!P.blocked(x,z)&&K.waterAt(x,z)==null,K.hAt,modal);
 cat.position.set(v.x,K.hAt(v.x,v.z),v.z);cat.rotation.y=v.yaw;
 });});})();
