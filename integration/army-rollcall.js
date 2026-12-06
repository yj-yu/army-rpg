/* 극사실 7단계: 점호. 생활관 안에서 하는 짧은 놀이 세 마디.
   1) 번호: 침대 끝에 선 동기들이 "하나, 둘, 셋" 하고 세다가 내 차례에 정확히 외쳐야 한다. 빠르거나 늦으면 "번호 다시"로 처음부터.
   2) 관물대 점검: 당직사관이 둘러보는 동안 흐트러진 것(모포 각, 군화 끈, 관물대 문 등)을 시간 안에 바로잡는다.
   3) 결과: 이상 무면 소등, 지적이 남으면 "내일 아침에 다시 본다".
   실제 시각 06:30(아침), 22:00(저녁)에 방송과 함께 열리고, 생활관 안에서는 🫡 단추로 언제든 연습할 수 있다.
   웃음은 제도와 상황을 향한다. 벌이나 괴롭힘은 없다. 저장 army.rollcall.v1 {done, clean, streak, best}. ?real=off 로 끈다. */
(()=>{"use strict";const K=window.KRPG;if(!K||new URLSearchParams(location.search).get("real")==="off")return;
const L=(a,b)=>window.I18N&&I18N.L?I18N.L(a,b):a;
const KEY="army.rollcall.v1";let st={done:0,clean:0,streak:0,best:0,last:-1};try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const NUM_KO=["하나","둘","셋","넷","다섯","여섯","일곱","여덟","아홉","열","열하나","열둘"],NUM_EN=["One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve"];
const ITEMS=[
 ["blanket","🟩","모포 각이 무너졌다","Blanket corners have gone soft","모포 각 잡음","Blanket squared"],
 ["boots","🥾","군화 끈이 삐져나왔다","A bootlace is sticking out","군화 끈 넣음","Laces tucked"],
 ["locker","🗄️","관물대 문이 살짝 열렸다","Locker door is ajar","관물대 문 닫음","Locker shut"],
 ["towel","🧺","수건이 거꾸로 걸렸다","Towel hung the wrong way","수건 바로 걸음","Towel fixed"],
 ["slippers","🩴","슬리퍼 줄이 안 맞는다","Slippers are out of line","슬리퍼 줄 맞춤","Slippers lined up"],
 ["cap","🧢","전투모가 고리에서 떨어졌다","Cap fell off its hook","전투모 걸음","Cap back on hook"],
 ["pillow","🛏️","베개가 삐뚤다","Pillow is crooked","베개 바로 놓음","Pillow straightened"],
 ["dust","🧹","창틀에 먼지가 보인다","Dust on the window frame","먼지 닦음","Dust wiped"]
];
const R=window.ArmyRollcall={ready:false,state:st,active:false};
K.onBuilt(()=>{const P=K.player,A=window.ArmyRoom;if(!A||!P)return;
 const inside=()=>A.roomInside(P.pos.x,P.pos.z);
 const say=(ko,en,snd)=>{const B=window.ArmyRoutine;if(B&&B.broadcast)B.broadcast(ko,en,snd||"chime");else K.toast&&K.toast("📢 "+L(ko,en))};
 /* ---------- 소리: 짧은 호루라기와 "번호" 외침 대신 낮은 박 ---------- */
 let ac=null;function audio(){if(ac)return ac;try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}return ac}
 function beep(f,d,v){const B=window.ArmyRoutine,on=!(B&&B.sound===false);if(!on)return;try{const st2=JSON.parse(localStorage.getItem("army.routine.v1")||"{}");if(st2.sound===false)return}catch(e){}
  const a=audio();if(!a)return;if(a.state==="suspended")Promise.resolve(a.resume()).catch(()=>{});const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type="square";o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v||.05,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02)}
 /* ---------- 화면 ---------- */
 const css=document.createElement("style");css.textContent=`
#army-rc{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#0000 30%,#000b 100%);font-family:system-ui,sans-serif}
#army-rc[hidden]{display:none}
#army-rc .box{width:min(440px,92vw);background:#22261ef2;color:#ece6d2;border:1px solid #6d7556;border-radius:10px;padding:16px 18px;box-shadow:0 8px 40px #000a}
#army-rc h3{margin:0 0 4px;font-size:17px;letter-spacing:.02em}#army-rc .sub{font-size:13px;color:#b9b49c;margin-bottom:10px;min-height:1.3em}
#army-rc .big{font:800 46px/1.1 system-ui;text-align:center;margin:10px 0 6px;min-height:52px;color:#fff3c8}
#army-rc .row{display:flex;gap:6px;justify-content:center;margin:8px 0}
#army-rc .row i{display:inline-block;width:22px;height:22px;border-radius:50%;background:#3b4132;border:1px solid #6d7556;font:600 11px/22px system-ui;text-align:center;font-style:normal;color:#cfc9b0}
#army-rc .row i.me{border-color:#e9c46a;color:#e9c46a}#army-rc .row i.on{background:#6d7556;color:#fff}
#army-rc .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
#army-rc .grid button{font:500 12px system-ui;padding:8px 2px;border-radius:7px;border:1px solid #545a45;background:#2f3428;color:#ddd6bd;min-height:62px;cursor:pointer}
#army-rc .grid button.bad{border-color:#c9763f;background:#3d2f22}#army-rc .grid button.ok{border-color:#6f9a5a;background:#2c3a26;color:#cfe5bf}
#army-rc .grid b{display:block;font-size:22px;margin-bottom:2px}
#army-rc .bar{height:5px;background:#3b4132;border-radius:3px;overflow:hidden;margin-top:6px}#army-rc .bar i{display:block;height:100%;background:#e9c46a;width:100%}
#army-rc .act{display:block;width:100%;margin-top:10px;padding:12px;font:700 17px system-ui;border-radius:8px;border:0;background:#e9c46a;color:#2a2410;cursor:pointer}
#army-rc .act.ghost{background:#3b4132;color:#ddd6bd;font-weight:500;font-size:14px;padding:9px}`;
 document.head.appendChild(css);
 const ov=document.createElement("div");ov.id="army-rc";ov.hidden=true;ov.innerHTML='<div class="box"><h3></h3><div class="sub"></div><div class="stage"></div></div>';document.body.appendChild(ov);
 const H=ov.querySelector("h3"),SUB=ov.querySelector(".sub"),STG=ov.querySelector(".stage");
 let timers=[],keyFn=null;const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
 function clear(){for(const t of timers)clearTimeout(t);timers=[];keyFn=null}
 addEventListener("keydown",e=>{if(!R.active||!keyFn)return;if(e.code==="Space"||e.code==="Enter"||e.code==="KeyE"){e.preventDefault();e.stopPropagation();keyFn()}},true);
 function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
 /* ---------- 1. 번호 ---------- */
 let kind="practice",retries=0,faults=[];
 function start(k){if(R.active)return;R.active=true;kind=k;retries=0;faults=[];P.clearInput&&P.clearInput();ov.hidden=false;
  H.textContent=k==="evening"?L("저녁 점호","Evening roll call"):k==="morning"?L("아침 점호","Morning roll call"):L("점호 연습","Roll call practice");
  count()}
 function count(){clear();const n=8,me=2+Math.floor(Math.random()*(n-3));let i=-1,armed=false,said=false;
  SUB.textContent=L(`침대 끝 정렬. 당직사관: "번호!" 내 자리는 ${NUM_KO[me]}번째. 차례가 오면 외친다.`,`Line up at the bed ends. Duty sergeant: "Count off!" You are number ${me+1}. Shout when it is your turn.`);
  STG.replaceChildren();const big=el("div","big",""),row=el("div","row"),dots=[];for(let j=0;j<n;j++){const d=el("i",j===me?"me":"",String(j+1));dots.push(d);row.append(d)}
  const btn=el("button","act",L("번호! (스페이스, E)","Sound off! (Space, E)"));STG.append(big,row,btn);
  const fail=(why)=>{if(said)return;said=true;clear();beep(220,.35,.06);retries++;
   big.textContent=L("번호 다시!","Count again!");SUB.textContent=why;
   if(retries>=3){faults.push(L("번호 세 번 다시","Count-off restarted three times"));later(inspect,1600)}else later(count,1500)};
  const shout=()=>{if(said)return;if(!armed){fail(L("내 차례 전에 외쳤다. 생활관 전체가 처음부터 다시 센다.","You shouted too early. The whole room starts over."));return}
   said=true;clear();beep(660,.12,.06);dots[me].classList.add("on");big.textContent=L(NUM_KO[me]+"!",NUM_EN[me]+"!");
   let k=me+1;const go=()=>{if(k>=n){big.textContent=L("번호 끝!","Count complete!");SUB.textContent=L("총원 "+n+"명, 현재원 "+n+"명. 이상 무.","Total "+n+", present "+n+". All accounted for.");later(inspect,1300);return}
    dots[k].classList.add("on");big.textContent=L(NUM_KO[k]+"!",NUM_EN[k]+"!");beep(440,.08,.035);k++;later(go,480)};later(go,520)};
  btn.onclick=shout;keyFn=shout;
  const step=()=>{i++;if(i===me){armed=true;big.textContent="…";later(()=>fail(L("내 차례에 침묵. 다들 고개만 돌린다. 번호 다시.","Silence on your turn. Heads turn. Count again.")),1100);return}
   dots[i].classList.add("on");big.textContent=L(NUM_KO[i]+"!",NUM_EN[i]+"!");beep(440,.08,.035);later(step,560+Math.random()*120)};
  later(step,900)}
 /* ---------- 2. 관물대 점검 ---------- */
 function inspect(){clear();const pick=ITEMS.slice().sort(()=>Math.random()-.5),bad=new Set(pick.slice(0,3+Math.floor(Math.random()*2)).map(x=>x[0]));
  H.textContent=L("관물대 점검","Locker inspection");SUB.textContent=L("당직사관이 손전등을 들고 천천히 걸어온다. 흐트러진 것을 먼저 고친다.","The duty sergeant walks in slowly with a flashlight. Fix what is out of place first.");
  STG.replaceChildren();const grid=el("div","grid"),bar=el("div","bar"),fill=el("i");bar.append(fill);
  let left=bad.size;const total=kind==="practice"?9:7;let t0=performance.now();
  for(const it of ITEMS){const b=el("button",bad.has(it[0])?"bad":"");b.innerHTML="";const ic=el("b",null,it[1]);b.append(ic,document.createTextNode(bad.has(it[0])?L(it[2],it[3]):L("이상 없음","In order")));
   b.onclick=()=>{if(!bad.has(it[0])){beep(300,.1,.03);return}bad.delete(it[0]);left--;b.className="ok";b.lastChild.textContent=L(it[4],it[5]);beep(880,.06,.04);if(left===0)finish()};grid.append(b)}
  STG.append(grid,bar);
  const tick=()=>{const f=1-(performance.now()-t0)/1000/total;fill.style.width=Math.max(0,f*100)+"%";if(f<=0){for(const id of bad){const it=ITEMS.find(x=>x[0]===id);faults.push(L(it[2],it[3]))}finish();return}later(tick,100)};tick();
  let done=false;function finish(){if(done)return;done=true;clear();result()}}
 /* ---------- 3. 결과 ---------- */
 function result(){clear();const ok=faults.length===0;H.textContent=ok?L("점호 이상 무","Roll call: all clear"):L("지적 사항 "+faults.length+"건","Remarks: "+faults.length);
  STG.replaceChildren();
  if(ok){SUB.textContent=kind==="morning"?L("당직사관: \"좋아. 아침 식사 이동.\"","Duty sergeant: \"Good. Move out for breakfast.\""):L("당직사관: \"좋아. 소등. 불침번은 시간 지켜서 교대.\"","Duty sergeant: \"Good. Lights out. Night watch, change on time.\"");
   const big=el("div","big","🫡");STG.append(big)}
  else{SUB.textContent=L("당직사관: \"내일 아침 점호 때 다시 본다.\" 아무도 대답하지 않는다.","Duty sergeant: \"I will check again at morning roll call.\" Nobody answers.");
   const ul=el("div","sub");ul.style.cssText="margin:6px 0 0;color:#e3c7a2";ul.textContent="• "+faults.join("\n• ");ul.style.whiteSpace="pre-line";STG.append(ul)}
  if(kind!=="practice"){st.done++;if(ok){st.clean++;st.streak++;st.best=Math.max(st.best,st.streak)}else st.streak=0;save()}
  const tail=el("div","sub",kind==="practice"?L("연습은 기록에 남지 않는다.","Practice is not recorded."):L(`점호 ${st.done}번, 이상 무 ${st.clean}번, 연속 ${st.streak}번 (최고 ${st.best})`,`Roll calls ${st.done}, all clear ${st.clean}, streak ${st.streak} (best ${st.best})`));tail.style.marginTop="8px";
  const close=el("button","act",kind==="evening"&&ok?L("취침","Sleep"):L("확인","OK"));close.onclick=end;keyFn=end;STG.append(tail,close)}
 function end(){clear();ov.hidden=true;R.active=false;P.clearInput&&P.clearInput();
  if(kind==="evening")K.toast&&K.toast(L("💤 소등. 생활관 불이 꺼졌다.","💤 Lights out."));}
 R.start=start;
 /* ---------- 시각에 맞춰 열기 ---------- */
 const SLOTS=[[6*60+30,"morning"],[22*60,"evening"]];let lastMin=K.clock?Math.floor(K.clock.minutes):0,waiting=null,acc=0,practiceBtn=null;
 K.onFrame(()=>{const now=performance.now();if(now-acc<400)return;acc=now;
  const inn=inside();if(practiceBtn)practiceBtn.style.display=inn&&!R.active?"":"none";
  if(!K.clock)return;const m=Math.floor(K.clock.minutes);
  if(m>lastMin){for(let x=Math.max(lastMin+1,m-30);x<=m;x++){const mm=((x%1440)+1440)%1440;for(const s of SLOTS)if(s[0]===mm&&st.last!==x){st.last=x;save();waiting={kind:s[1],until:x+15,warned:false}}}}
  lastMin=m;
  if(waiting&&!R.active){
   if(inn){const k=waiting.kind;waiting=null;setTimeout(()=>start(k),1200)}
   else if(!waiting.warned){waiting.warned=true;say("인원 보고. 총원 여덟 명, 현재원 일곱 명. 한 명은 지금 생활관으로 오기 바랍니다.","Headcount: eight assigned, seven present. The missing one, report to the squad room now.","chime")}
   else if(m>waiting.until){waiting=null;say("점호는 끝났습니다. 늦은 인원은 행정반에 이름 남기고 가세요.","Roll call is over. Latecomers, leave your name at the admin office.","soft");st.streak=0;save()}}
 });
 if(K.addButton){practiceBtn=K.addButton("army-rollcall","🫡",L("점호 연습(생활관 안)","Roll call practice (in the squad room)"),()=>{if(inside())start("practice")});practiceBtn.id="b-army-rollcall";practiceBtn.style.display="none"}
 R.ready=true;
});})();
