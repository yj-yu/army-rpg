/* Pure deterministic recreational football challenge. No engine or DOM dependencies. */
export function createFutsal(best=0){
 const F={minX:109,maxX:141,minZ:125,maxZ:145,goalX:139,goalZ:135,half:3.1,keeperX:137.4,startX:120,startZ:135};
 const s={phase:"idle",x:F.startX,z:F.startZ,vx:0,vz:0,attempts:0,goals:0,best:Number.isInteger(best)?Math.max(0,Math.min(5,best)):0,keeperZ:135,time:0,shotTime:0,result:null};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function reset(){s.x=F.startX;s.z=F.startZ;s.vx=s.vz=0;s.shotTime=0}
 function start(){s.phase="dribble";s.attempts=0;s.goals=0;s.result=null;s.time=0;s.keeperZ=135;reset()}
 function kick(px,pz){if(s.phase!=="dribble")return false;const dx=s.x-px,dz=s.z-pz,d=Math.hypot(dx,dz);if(d<.12||d>1.85)return false;s.vx=dx/d*16;s.vz=dz/d*16;s.phase="shot";s.attempts++;s.shotTime=0;s.result=null;return true}
 function dribble(px,pz,dx,dz){if(s.phase!=="dribble"||Math.hypot(s.x-px,s.z-pz)>1.45||Math.hypot(dx,dz)>1.1)return false;s.x=clamp(s.x+dx*.9,F.minX+.4,F.goalX-2.6);s.z=clamp(s.z+dz*.9,F.minZ+.4,F.maxZ-.4);return true}
 function finish(result){s.result=result;if(result==="goal")s.goals++;s.best=Math.max(s.best,s.goals);s.phase=s.attempts>=5?"complete":"dribble";reset()}
 function update(dt){if(!Number.isFinite(dt)||dt<=0)return;let remaining=Math.min(dt,.25);while(remaining>1e-8){const t=Math.min(remaining,1/120);remaining-=t;if(s.phase==="idle"||s.phase==="complete")return;s.time+=t;s.keeperZ=F.goalZ+2.35*Math.sin(s.time*1.25);if(s.phase!=="shot")continue;
  const old=s.x;s.x+=s.vx*t;s.z+=s.vz*t;s.shotTime+=t;const drag=Math.exp(-.38*t);s.vx*=drag;s.vz*=drag;
  if(Math.abs(s.x-F.keeperX)<.55&&Math.abs(s.z-s.keeperZ)<.64){finish("saved");return}
  if(old<F.goalX&&s.x>=F.goalX){finish(Math.abs(s.z-F.goalZ)<F.half-.23?"goal":"wide");return}
  if(s.x<F.minX||s.z<F.minZ||s.z>F.maxZ||s.x>F.maxX||s.shotTime>5||Math.hypot(s.vx,s.vz)<.4){finish("wide");return}
 }}
 return {F,state:()=>({...s}),start,kick,dribble,update,stop(){s.phase="idle";reset()}};
}
