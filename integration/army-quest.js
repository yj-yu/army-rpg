/* Playable first-day arc only. Existing story engine, no new renderer or combat. */
(()=>{"use strict";const K=window.KRPG,L=I18N.L,$=id=>document.getElementById(id),SAVE="army.story.v1";
K.onBuilt(()=>{const S=K.armyQuest={ready:false},P=K.player;const json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+" "+r.status);return r.json()};
Promise.all([import("./gameplay/story.mjs"),json("stories.json"),json("content/first-day-play.json")]).then(([{createStoryEngine},pack,data])=>{
const arc=pack.arcs.find(a=>a.id===data.arc),local=v=>L(v.ko,v.en);
let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE)||"null")}catch{}
let engine;try{engine=createStoryEngine(pack,saved)}catch{engine=createStoryEngine(pack)}
const d=document.createElement("dialog");d.id="army-quest";d.setAttribute("aria-label",local(arc));d.style.cssText="max-width:min(92vw,420px);max-height:80vh;overflow:auto;border:1px solid #89947b;border-radius:12px;padding:18px;background:#f5f4eb;color:#293b28";document.body.append(d);
S.snapshot=()=>engine.snapshot();S.stage=()=>engine.active(arc.id);
const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n};
const button=(t,f,id)=>{const n=el("button",t);n.type="button";if(id)n.id=id;n.style.cssText="display:block;margin:8px 0;padding:10px;min-height:40px;max-width:100%";n.onclick=f;return n};
function target(stage){return K.armyLife?.actors.find(a=>a.id===stage.npc)}
function near(stage){const a=target(stage);return !!(a?.mesh?.visible&&Math.hypot(a.mesh.position.x-P.pos.x,a.mesh.position.z-P.pos.z)<=4.5)}
function save(){try{localStorage.setItem(SAVE,JSON.stringify(engine.snapshot()));S.saveFailed=false}catch{S.saveFailed=true}}
function render(message=""){d.replaceChildren(el("h2",local(arc)));const stage=S.stage(),state=S.snapshot();d.append(el("p",L("진행","Progress")+" "+(state.progress[arc.id]||0)+"/"+arc.stages.length+"  · XP "+state.xp));
if(message)d.append(el("p",message));if(S.saveFailed)d.append(el("p",L("저장 공간을 사용할 수 없습니다.","Storage unavailable.")));
const close=button(L("닫기","Close"),()=>d.close(),"army-quest-close");
if(!stage){d.append(el("p",L("양말 수사 완료! 다음 이야기는 개발 중입니다.","Sock case solved! More stories are in development.")),close);return}
d.append(el("p",local(stage)));const a=target(stage);d.append(el("p",L("대상: ","Find: ")+(a?local(a.name):stage.npc)+(a?.zone?" / "+(K.armyLife.zones.get(a.zone)?local(K.armyLife.zones.get(a.zone).name):a.zone):"")));
function advance(choiceId){if(!near(stage))return render(L("NPC에게 가까이 가세요.","Move closer to the NPC."));if(engine.submit(arc.id,{stageId:stage.id,action:stage.action,success:true,choiceId})){save();render(S.saveFailed?L("진행 완료 (저장 실패)","Progress made (save failed)"):L("진행 저장됨","Progress saved"))}}
if(!near(stage)){d.append(el("p",L("NPC에게 가까이 가서 다시 열어 주세요.","Approach the NPC and reopen this journal.")));d.append(close);return}
d.append(el("p",local(data.dialogue[stage.id])));
if(stage.action==="talk")d.append(button(L("대화하기","Talk"),()=>advance(),"army-quest-talk"));
else if(stage.action==="choice")for(const c of stage.choices)d.append(button(local(c),()=>advance(c.id),"army-choice-"+c.id));
else if(stage.action==="sort"){
const correct=new Set(),status=el("p","0 / "+data.items.length);d.append(status);
for(const item of data.items){const group=document.createElement("fieldset"),legend=el("legend",local(item));group.append(legend);for(const cat of data.categories)group.append(button(local(cat),()=>{if(item.category!==cat.id){status.textContent=L("다른 곳에 넣어 보세요.","Try another category.")+" "+correct.size+"/"+data.items.length;return}correct.add(item.id);group.disabled=true;status.textContent=correct.size+"/"+data.items.length;if(correct.size===data.items.length)advance()},"army-sort-"+item.id+"-"+cat.id));d.append(group)}
}d.append(close)}
const open=()=>{P.clearInput();render();if(!d.open)d.showModal()};S.open=open;d.addEventListener("close",()=>P.clearInput());const btn=K.addButton("army-quest",L("이야기","Story"),L("첫날: 양말의 행방","First day: missing sock"),open);btn.id="b-army-quest";S.ready=true;
}).catch(e=>{S.error=String(e);console.error("Army quest",e)});
});})();
