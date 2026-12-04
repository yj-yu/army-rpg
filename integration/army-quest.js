/* Two playable original story arcs; existing story engine and renderer. */
(()=>{"use strict";const K=window.KRPG,L=I18N.L,$=id=>document.getElementById(id),SAVE="army.story.v1";
K.onBuilt(()=>{const S=K.armyQuest={ready:false},P=K.player;const json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+" "+r.status);return r.json()};
Promise.all([import("./gameplay/story.mjs"),json("stories.json"),json("content/first-day-play.json"),json("content/px-festival-play.json")]).then(([{createStoryEngine},pack,first,px])=>{
const playable=new Map([[first.arc,first],[px.arc,px]]),local=v=>L(v.ko,v.en);let selected=first.arc;const getArc=()=>pack.arcs.find(a=>a.id===selected);
let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE)||"null")}catch{}
let engine;try{engine=createStoryEngine(pack,saved)}catch{engine=createStoryEngine(pack)}
selected=engine.available().find(id=>playable.has(id))||first.arc;const d=document.createElement("dialog");d.id="army-quest";d.setAttribute("aria-label",L("이야기 도감","Story journal"));d.style.cssText="max-width:min(92vw,420px);max-height:80vh;overflow:auto;border:1px solid #89947b;border-radius:12px;padding:18px;background:#f5f4eb;color:#293b28";document.body.append(d);
S.snapshot=()=>engine.snapshot();S.stage=()=>engine.active(selected);S.selected=()=>selected;
const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n};
const button=(t,f,id)=>{const n=el("button",t);n.type="button";if(id)n.id=id;n.style.cssText="display:block;margin:8px 0;padding:10px;min-height:40px;max-width:100%";n.onclick=f;return n};
function target(stage){return K.armyLife?.actors.find(a=>a.id===stage.npc)}
function near(stage){const a=target(stage);return !!(a?.mesh?.visible&&Math.hypot(a.mesh.position.x-P.pos.x,a.mesh.position.z-P.pos.z)<=4.5)}
function save(){try{localStorage.setItem(SAVE,JSON.stringify(engine.snapshot()));S.saveFailed=false}catch{S.saveFailed=true}}
function render(message=""){const arc=getArc(),data=playable.get(selected);d.replaceChildren(el("h2",L("이야기 도감","Story journal")));const stage=S.stage(),state=S.snapshot();const nav=document.createElement("nav");nav.setAttribute("aria-label",L("이야기 선택","Select story"));for(const a of pack.arcs.filter(a=>playable.has(a.id))){const done=state.completed.includes(a.id),locked=!done&&!engine.available().includes(a.id);const b=button(local(a)+(done?L(" (완료)"," (complete)"):locked?L(" (잠김)"," (locked)"):""),()=>{selected=a.id;render()},"army-arc-"+a.id);b.disabled=locked||a.id===selected;b.setAttribute("aria-pressed",String(a.id===selected));nav.append(b)}d.append(nav,el("h3",local(arc)));d.append(el("p",L("진행","Progress")+" "+(state.progress[arc.id]||0)+"/"+arc.stages.length+"  · XP "+state.xp));
if(message)d.append(el("p",message));if(S.saveFailed)d.append(el("p",L("저장 공간을 사용할 수 없습니다.","Storage unavailable.")));
const close=button(L("닫기","Close"),()=>d.close(),"army-quest-close");
if(!stage){d.append(el("p",state.completed.includes(arc.id)?L("이야기 완료! 다른 이야기를 선택해 보세요.","Story complete! Choose another story."):L("먼저 앞선 이야기를 완료하세요.","Complete the preceding story first.")),close);return}
d.append(el("p",local(stage)));const a=target(stage);d.append(el("p",L("대상: ","Find: ")+(a?local(a.name):stage.npc)+(a?.zone?" / "+(K.armyLife.zones.get(a.zone)?local(K.armyLife.zones.get(a.zone).name):a.zone):"")));
function advance(choiceId){if(!near(stage))return render(L("NPC에게 가까이 가세요.","Move closer to the NPC."));if(engine.submit(arc.id,{stageId:stage.id,action:stage.action,success:true,choiceId})){save();render(S.saveFailed?L("진행 완료 (저장 실패)","Progress made (save failed)"):L("진행 저장됨","Progress saved"))}}
if(!near(stage)){d.append(el("p",L("NPC에게 가까이 가서 다시 열어 주세요.","Approach the NPC and reopen this journal.")));d.append(close);return}
d.append(el("p",local(data.dialogue[stage.id])));
if(stage.action==="talk")d.append(button(L("대화하기","Talk"),()=>advance(),"army-quest-talk"));
else if(stage.action==="choice")for(const c of stage.choices)d.append(button(local(c),()=>advance(c.id),"army-choice-"+c.id));
else if(stage.action==="collect"&&data.collect?.stage===stage.id){d.append(button(local(data.collect),()=>advance(),"army-quest-collect"));}
else if(stage.action==="sort"&&data.order?.stage===stage.id){const order=data.order;let chosen=[];const status=el("p","0 / "+order.solution.length);d.append(status);const buttons=new Map();for(const id of order.display){const item=order.items.find(i=>i.id===id);const b=button(local(item),()=>{if(id!==order.solution[chosen.length]){chosen=[];for(const b of buttons.values())b.disabled=false;status.textContent=L("순서가 달라요. 처음부터 다시!","Wrong order. Try again from the start!")+" 0/"+order.solution.length;return}chosen.push(id);b.disabled=true;status.textContent=chosen.length+" / "+order.solution.length;if(chosen.length===order.solution.length)advance()},"army-order-"+id);buttons.set(id,b);d.append(b)}}
else if(stage.action==="sort"){
const correct=new Set(),status=el("p","0 / "+data.items.length);d.append(status);
for(const item of data.items){const group=document.createElement("fieldset"),legend=el("legend",local(item));group.append(legend);for(const cat of data.categories)group.append(button(local(cat),()=>{if(item.category!==cat.id){status.textContent=L("다른 곳에 넣어 보세요.","Try another category.")+" "+correct.size+"/"+data.items.length;return}correct.add(item.id);group.disabled=true;status.textContent=correct.size+"/"+data.items.length;if(correct.size===data.items.length)advance()},"army-sort-"+item.id+"-"+cat.id));d.append(group)}
}d.append(close)}
const open=()=>{P.clearInput();render();if(!d.open)d.showModal()};S.open=open;d.addEventListener("close",()=>P.clearInput());const btn=K.addButton("army-quest",L("이야기","Story"),L("생활 코미디 연쇄 퀘스트","Everyday comedy story arcs"),open);btn.id="b-army-quest";S.ready=true;
}).catch(e=>{S.error=String(e);console.error("Army quest",e)});
});})();
