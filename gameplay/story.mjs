// Pure story state transition logic. UI must verify actions before submitting; not multiplayer authority.
export function createStoryEngine(pack, initial=null){
 const ids=new Map(pack.arcs.map(a=>[a.id,a]));
 const state=initial?JSON.parse(JSON.stringify(initial)):{version:1,progress:{},completed:[],xp:0,badges:[],unlocks:[],stats:{}};
 if(state.version!==1||!Array.isArray(state.completed)||!state.progress||!state.stats||!Array.isArray(state.badges)||!Array.isArray(state.unlocks)||!Number.isFinite(state.xp))throw Error("Invalid save");
 const ready=a=>!state.completed.includes(a.id)&&a.requires.every(id=>state.completed.includes(id));
 function snapshot(){return JSON.parse(JSON.stringify(state))}
 function active(id){const a=ids.get(id);return a&&ready(a)?a.stages[state.progress[id]??0]??null:null}
 function submit(id,event){const a=ids.get(id),stage=active(id);if(!stage||!event||event.stageId!==stage.id||event.action!==stage.action||event.success!==true)return false;
 if(stage.action==="choice"){const choice=stage.choices.find(c=>c.id===event.choiceId);if(!choice)return false;for(const [k,v] of Object.entries(choice.reward??{}))state.stats[k]=(state.stats[k]??0)+v;}
 const next=(state.progress[id]??0)+1;state.progress[id]=next;if(next===a.stages.length){state.completed.push(id);state.xp+=a.reward.xp??0;if(a.reward.badge)state.badges.push(a.reward.badge);if(a.reward.unlock)state.unlocks.push(a.reward.unlock);}return true;}
 return {active,submit,snapshot,available:()=>pack.arcs.filter(ready).map(a=>a.id)};
}
