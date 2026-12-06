/* 극사실 4단계: 부대의 하루. 게임 시계(campus-clock.js)에 맞춰 행정반 방송(띵동댕동 + 글, 가능하면 한국어 음성),
   기상, 취침 나팔(자연 배음만 쓰는 창작 나팔 가락), 까마귀, 바람, 먼 헬기 소리, 계급과 전역 날짜 표시.
   웃음은 제도와 상황을 향한다(사람을 깎아내리지 않는다). 방송 소리는 📢 단추로 끈다. ?real=off 로 끈다. */
(()=>{"use strict";const K=window.KRPG;if(!K||new URLSearchParams(location.search).get("real")==="off")return;
const L=(a,b)=>window.I18N&&I18N.L?I18N.L(a,b):a,EN=()=>L("ko","en")==="en";
const KEY="army.routine.v1";let st={sound:true,heard:{}};try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
// 방송표: 게임 시각(분) → [한국어, 영어, 소리]
const PA=[
 [6*60,"기상, 기상. 전원 기상하여 아침 점호 준비 바랍니다.","Reveille. Everyone up, get ready for morning roll call.","bugle"],
 [6*60+20,"아침 점호 5분 전. 각 생활관은 인원 확인 바랍니다.","Five minutes to morning roll call. Squad rooms, count your people.","chime"],
 [7*60,"아침 식사 시간입니다. 생활관 순서대로 식당으로 이동 바랍니다.","Breakfast. Move to the dining hall by squad room order.","chime"],
 [8*60+25,"08시 30분부로 오전 과업 정렬 있겠습니다. 연병장으로 집합 바랍니다.","Morning duty formation at 08:30. Assemble on the parade ground.","chime"],
 [9*60+30,"행정반에서 알립니다. 오늘 오후 외부 손님 방문 예정입니다. 부대 주변 낙엽과 쓰레기 정리 바랍니다.","Admin office notice. Visitors expected this afternoon. Clear leaves and litter around the unit.","chime"],
 [10*60+40,"PX 물품 들어왔습니다. 냉동식품은 일과 끝나고 이용 바랍니다.","New PX stock has arrived. Frozen food after duty hours, please.","chime"],
 [11*60+50,"점심 식사 시간입니다. 식당 앞 질서 유지 바랍니다.","Lunch time. Keep the line in front of the dining hall orderly.","chime"],
 [13*60,"오후 과업 시작합니다. 제초 인원은 행정반 앞으로 모여 주세요.","Afternoon duties begin. Grass-cutting detail, gather in front of the admin office.","chime"],
 [14*60+30,"각 생활관 관물대 정리 상태 점검 있겠습니다. 모포는 각 맞춰 개어 주세요.","Locker inspection for every squad room. Fold your blankets with sharp corners.","chime"],
 [15*60+40,"당직사관이 알립니다. 연병장 돌 고르기 인원 열 명 지원 바랍니다.","Duty officer notice. Ten volunteers needed to pick stones off the parade ground.","chime"],
 [17*60+30,"일과 종료. 오늘도 수고 많았습니다.","Duty hours over. Good work today.","chime"],
 [18*60,"저녁 식사 시간입니다.","Dinner time.","chime"],
 [19*60,"개인 정비 시간입니다. 사이버 지식 정보방 이용 시간 지켜 주세요.","Personal time. Please keep to your computer room time slot.","chime"],
 [21*60+30,"청소 시간입니다. 각자 맡은 구역 청소 바랍니다.","Cleaning time. Everyone to their assigned area.","chime"],
 [21*60+50,"저녁 점호 10분 전입니다. 생활관 정리 후 대기 바랍니다.","Ten minutes to evening roll call. Tidy your squad room and stand by.","chime"],
 [22*60,"소등. 내일 06시 기상입니다.","Lights out. Reveille at 06:00.","taps"],
 [2*60,"불침번 근무 교대 시간입니다. 다음 근무자 깨워 주세요. 조용히.","Night watch change. Wake the next person on watch. Quietly.","soft"]
];
const SNOW=["지금부터 제설 작업 있겠습니다. 넉가래와 빗자루 챙겨서 정문 앞으로 집합 바랍니다.","Snow clearing starts now. Grab shovels and brooms, assemble at the main gate."];
// 전역일: 게임 시작 날짜(2026년 3월 2일 입대)부터 18개월
const ENLIST=Date.UTC(2026,2,2),DISCHARGE=Date.UTC(2027,8,1);
const RANKS=[[0,"이병","Private"],[3,"일병","PFC"],[9,"상병","Corporal"],[15,"병장","Sergeant"]];
const R=window.ArmyRoutine={ready:false,PA,said:[],ranks:RANKS};
K.onBuilt(()=>{
 /* ---------- 소리(첫 손짓 뒤에 켠다) ---------- */
 let ac=null,master=null,windG=null;
 function audio(){if(ac||!st.sound)return ac;try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.55;master.connect(ac.destination);ambient()}catch(e){ac=null}return ac}
 for(const ev of ["pointerdown","keydown","touchstart"])addEventListener(ev,()=>{audio();if(ac&&ac.state==="suspended")Promise.resolve(ac.resume()).catch(()=>{})},{passive:true});
 // 확성기 느낌: 대역 통과 + 약한 찌그러짐
 function speaker(){const bp=ac.createBiquadFilter();bp.type="bandpass";bp.frequency.value=1500;bp.Q.value=.7;const ws=ac.createWaveShaper(),c=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;c[i]=Math.tanh(x*2.2)}ws.curve=c;bp.connect(ws);ws.connect(master);return bp}
 function tone(dest,f,t0,dur,type,vol,vib){const o=ac.createOscillator(),g=ac.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);if(vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5.5;lg.gain.value=f*.006;l.connect(lg);lg.connect(o.frequency);l.start(t0);l.stop(t0+dur+.1)}
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.03);g.gain.setValueAtTime(vol,t0+dur*.75);g.gain.linearRampToValueAtTime(0,t0+dur);o.connect(g);g.connect(dest);o.start(t0);o.stop(t0+dur+.05)}
 function chime(soft){if(!audio())return 0;const d=speaker(),t=ac.currentTime+.05,v=soft?.06:.16;[784,659,523,392].forEach((f,i)=>{tone(d,f,t+i*.42,.9,"sine",v);tone(d,f*2,t+i*.42,.5,"sine",v*.25)});return 1.9}
 // 나팔: 배음 C4 G4 C5 E5 G5 만 쓰는 창작 가락(실제 군 나팔 곡을 옮기지 않았다)
 function bugle(kind){if(!audio())return 0;const d=speaker(),t=ac.currentTime+.05,N={c:262,g:392,C:523,e:659,G:784};
  const seq=kind==="taps"?[["g",.5],["g",.25],["C",1.4],["g",.5],["C",.25],["e",1.4],["g",.5],["C",.25],["e",.6],["g",.25],["C",.25],["e",.6],["C",1.8]]
   :[["g",.18],["C",.18],["e",.18],["G",.5],["e",.18],["C",.18],["e",.18],["G",.5],["e",.18],["C",.18],["e",.36],["C",.18],["g",.18],["C",.9]];
  let k=0;for(const [n,dur] of seq){const f=N[n];tone(d,f,t+k,dur*.95,"sawtooth",.07,true);tone(d,f,t+k,dur*.95,"triangle",.09);k+=dur*(kind==="taps"?1.15:1)}return k}
 function say(text){try{if(!st.sound||!window.speechSynthesis)return;const want=EN()?"en":"ko",v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith(want));if(!v)return;const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.rate=EN()?1:1.05;u.pitch=.75;u.volume=.55;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
 // 바탕 소리: 겨울 바람(걸러낸 잡음, 천천히 오르내림)
 function ambient(){const n=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.985+(Math.random()*2-1)*.015;d[i]=b*3}
  const s=ac.createBufferSource();s.buffer=n;s.loop=true;const f=ac.createBiquadFilter();f.type="lowpass";f.frequency.value=500;windG=ac.createGain();windG.gain.value=.05;s.connect(f);f.connect(windG);windG.connect(master);s.start()}
 // 까마귀: 쉰 소리 "까악" 두세 번
 function crow(){if(!ac||!st.sound)return;const t=ac.currentTime,pan=ac.createStereoPanner?ac.createStereoPanner():null,dist=.25+Math.random()*.5;if(pan){pan.pan.value=Math.random()*1.6-.8;pan.connect(master)}
  const n=2+(Math.random()*2|0);for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type="sawtooth";const t0=t+i*.42;o.frequency.setValueAtTime(620,t0);o.frequency.exponentialRampToValueAtTime(380,t0+.28);
   f.type="bandpass";f.frequency.value=1100;f.Q.value=2.5;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.05*dist,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+.3);o.connect(f);f.connect(g);g.connect(pan||master);o.start(t0);o.stop(t0+.32)}}
 // 먼 헬기: 낮은 툭툭 소리가 다가왔다 멀어진다(약 14초)
 function heli(){if(!ac||!st.sound)return;const t=ac.currentTime,dur=14,o=ac.createOscillator(),am=ac.createGain(),g=ac.createGain(),f=ac.createBiquadFilter();
  const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=n;s.loop=true;
  f.type="lowpass";f.frequency.value=220;o.frequency.value=11;o.type="square";const og=ac.createGain();og.gain.value=.5;o.connect(og);og.connect(am.gain);am.gain.value=.5;
  s.connect(f);f.connect(am);am.connect(g);g.connect(master);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+dur*.45);g.gain.linearRampToValueAtTime(0,t+dur);s.start(t);o.start(t);s.stop(t+dur);o.stop(t+dur)}
 /* ---------- 방송 ---------- */
 function broadcast(ko,en,snd){const text=EN()?en:ko;let wait=0;if(st.sound&&ac){if(snd==="bugle"||snd==="taps")wait=bugle(snd);else wait=chime(snd==="soft")}
  K.toast&&K.toast("📢 "+L("행정반 방송: ","PA: ")+text);R.said.push(text);if(R.said.length>20)R.said.shift();setTimeout(()=>say(text),wait*1000+200)}
 R.broadcast=broadcast;
 /* ---------- 계급, 전역 D-day(머리말 안 진행 표시 아래 한 줄) ---------- */
 const chip=document.createElement("div");chip.id="army-dday";chip.style.cssText="margin-top:4px;background:#3b2a1ee8;color:#f6e7c4;border-radius:7px;padding:3px 6px;font:600 12px system-ui;pointer-events:none;overflow-wrap:anywhere;text-align:left";
 const header=document.querySelector("#hud header");if(header)header.appendChild(chip);
 function gameDate(){const day=K.clock?K.clock.day:0;return ENLIST+day*864e5}
 function rank(){const d=new Date(gameDate()),months=(d.getUTCFullYear()-2026)*12+d.getUTCMonth()-2+(d.getUTCDate()>=2?0:-1);let r=RANKS[0];for(const x of RANKS)if(months>=x[0])r=x;return r}
 let lastChip="";function drawChip(){const left=Math.max(0,Math.round((DISCHARGE-gameDate())/864e5)),r=rank();R.daysLeft=left;if(window.ArmyRank&&typeof window.ArmyRank.syncHudChip==="function"){R.rank=window.ArmyRank.getRank();window.ArmyRank.syncHudChip(left);return}const s=left>0?`${L(r[1],r[2])}  ${L("전역","Discharge")} D-${left}`:L("전역을 축하합니다","Discharged. Congratulations");if(s!==lastChip){chip.textContent=s;lastChip=s}R.rank=r[1]}
 drawChip();
 /* ---------- 시계 따라 ---------- */
 let lastMin=K.clock?Math.floor(K.clock.minutes):0,acc=0,crowT=20+Math.random()*30,heliT=240+Math.random()*300,snowDay=-1;
 // 처음 들어오면 짧은 안내 방송 하나
 setTimeout(()=>broadcast("행정반에서 알립니다. 신병은 생활관에 짐 풀고 행정반으로 오기 바랍니다.","Admin office here. New arrivals, drop your bags in the squad room and report to the admin office.","chime"),6000);
 K.onFrame((dt,now,wall)=>{acc+=dt;const w=Number.isFinite(wall)?wall:dt;
  crowT-=w;if(crowT<0){crowT=25+Math.random()*60;crow()}
  heliT-=w;if(heliT<0){heliT=360+Math.random()*420;heli()}
  if(windG&&K.wind)windG.gain.value=.025+.06*Math.min(1,K.wind.strength||0);
  if(acc<.5)return;acc=0;if(!K.clock)return;drawChip();
  const m=Math.floor(K.clock.minutes),day=Math.floor(m/1440);
  if(m>lastMin){ // 지나친 방송(시계를 빠르게 돌린 경우)은 마지막 하나만
   let hit=null;for(let x=Math.max(lastMin+1,m-30);x<=m;x++){const mm=((x%1440)+1440)%1440;for(const p of PA)if(p[0]===mm)hit=p}
   if(hit)broadcast(hit[1],hit[2],hit[3]);
   if(K.weather&&(K.weather.snow||0)>.3&&snowDay!==day&&K.clock.isDay){snowDay=day;broadcast(SNOW[0],SNOW[1],"chime")}
  }
  lastMin=m;
 });
 if(K.addButton){const b=K.addButton("army-pa",st.sound?"📢":"🔇",L("부대 방송 소리 켜기 끄기","Toggle unit PA sound"),()=>{st.sound=!st.sound;save();b.textContent=st.sound?"📢":"🔇";if(!st.sound){try{speechSynthesis.cancel()}catch(e){}if(master)master.gain.value=0}else{audio();if(master)master.gain.value=.55}K.toast&&K.toast(st.sound?L("부대 방송 소리를 켰어요","Unit PA sound on"):L("부대 방송 소리를 껐어요","Unit PA sound off"))})}
 R.ready=true;
});})();
