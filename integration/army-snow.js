/* 극사실 6단계: 3월에도 오는 눈과 제설 작업. 첫날 아침(게임 날짜 3월 2일)은 눈이 내리고 쌓여 있다.
   부대 안 길에 쌓인 눈은 걸어 다니면 넉가래로 밀린다(길 위에서만, 사람 둘레 1.6m). 길 밖 눈밭엔 발자국이 남는다.
   제설 진행률이 다 차면 "제설 완료" 방송 뒤에 눈이 다시 내린다(부대의 오래된 농담). 겨울(12~3월) 다른 날은 가끔 새벽 눈.
   그리기 호출 +1(눈송이 점). 땅 셰이더에 눈 덮임과 치운 자리 마스크를 더한다. 저장 army.snow.v1. ?real=off 또는 ?weather=off 면 끈다. */
(()=>{"use strict";const K=window.KRPG,Q=new URLSearchParams(location.search);if(!K||Q.get("real")==="off"||Q.get("weather")==="off")return;
const L=(a,b)=>window.I18N&&I18N.L?I18N.L(a,b):a;
const KEY="army.snow.v1";let st={best:0,done:0};try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const S=window.ArmySnow={ready:false,cover:0,falling:0,progress:0,cleared:0};
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
K.onBuilt(()=>{const T=K.T,scene=K.scene,LOW=K.tier==="low",HIGH=K.tier==="high";
 /* ---------- 치운 자리 마스크(부대 둘레, 0.5m 한 칸): 흰색 = 눈 그대로, 검정 = 치움 ---------- */
 const MX0=-215,MZ0=-180,MX1=190,MZ1=190,MR=2,mc=document.createElement("canvas");mc.width=Math.round((MX1-MX0)*MR);mc.height=Math.round((MZ1-MZ0)*MR);
 const mx=mc.getContext("2d");mx.fillStyle="#fff";mx.fillRect(0,0,mc.width,mc.height);
 const maskTex=new T.CanvasTexture(mc);maskTex.minFilter=T.LinearFilter;maskTex.generateMipmaps=false;
 const MX=x=>(x-MX0)*MR,MZ=z=>(z-MZ0)*MR;
 // 치울 길: 부대 안 차도와 보행로를 2m마다 점으로
 const ROUTE=[],RW={residential:6,service:4.5,footway:2.4};
 for(const r of K.D.r){const w=RW[r.t];if(!w)continue;for(let i=0;i<r.p.length-1;i++){const [ax,az]=r.p[i],[bx,bz]=r.p[i+1],Ln=Math.hypot(bx-ax,bz-az);for(let s=0;s<Ln;s+=2){const x=ax+(bx-ax)*s/Ln,z=az+(bz-az)*s/Ln;if(x>-200&&x<175&&z>-165&&z<175)ROUTE.push([x,z,w/2])}}}
 S.routePoints=ROUTE.length;
 const onRoute=(x,z)=>{for(const [rx,rz,hw] of ROUTE)if((x-rx)**2+(z-rz)**2<(hw+1)*(hw+1))return true;return false};
 let dirty=false;
 function clearAt(x,z,r,a){mx.fillStyle=`rgba(0,0,0,${a})`;mx.beginPath();mx.ellipse(MX(x),MZ(z),r*MR,r*MR*.8,0,0,6.283);mx.fill();dirty=true}
 function resetMask(){mx.globalCompositeOperation="source-over";mx.fillStyle="#fff";mx.fillRect(0,0,mc.width,mc.height);dirty=true}
 function progress(){const d=mx.getImageData(0,0,mc.width,mc.height).data;let c=0;for(const [x,z] of ROUTE){const i=Math.floor(MX(x)),j=Math.floor(MZ(z));if(d[(j*mc.width+i)*4]<110)c++}return ROUTE.length?c/ROUTE.length:0}
 /* ---------- 땅 셰이더: 위를 향한 면에 눈, 마스크 자리는 젖은 바닥 ---------- */
 const U={uCover:{value:0},uMask:{value:maskTex},uMB:{value:new T.Vector4(MX0,MZ0,MX1-MX0,MZ1-MZ0)}};
 {const gm=K.ground.material,prev=gm.onBeforeCompile;
  gm.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,U);
   if(!/vNatW/.test(sh.vertexShader))sh.vertexShader="varying vec3 vNatW;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vNatW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
   sh.fragmentShader=("uniform float uCover; uniform sampler2D uMask; uniform vec4 uMB;\n"+(/varying vec3 vNatW/.test(sh.fragmentShader)?"":"varying vec3 vNatW;\n")+sh.fragmentShader).replace("#include <map_fragment>",["#include <map_fragment>",
    " if (uCover > 0.001) { vec2 mu = (vNatW.xz - uMB.xy) / uMB.zw; float m = (mu.x > 0.0 && mu.x < 1.0 && mu.y > 0.0 && mu.y < 1.0) ? texture2D(uMask, vec2(mu.x, 1.0 - mu.y)).r : 1.0;",
    "   float br = fract(sin(dot(floor(vNatW.xz * 1.7), vec2(12.9898, 78.233))) * 43758.5453);",
    "   float amt = clamp(uCover * 1.25 - 0.08 * br, 0.0, 1.0) * m;",
    "   vec3 snow = vec3(0.86, 0.88, 0.92) * (0.93 + 0.07 * br);",
    "   diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.78, uCover * (1.0 - m)), snow, amt); }"].join("\n"));
  };
  const ck=gm.customProgramCacheKey?gm.customProgramCacheKey.bind(gm):null;gm.customProgramCacheKey=()=>(ck?ck():"")+"+armysnow";gm.needsUpdate=true}
 // 지붕도 하얗게(엔진 지붕 재질, 마을 지붕)
 const roofish=[];if(K.buildingMeshes&&K.buildingMeshes.roofs)roofish.push(K.buildingMeshes.roofs.material);
 scene.traverse(o=>{if(/^army-village-r|army-base-solid/.test(o.name)&&o.material)roofish.push(o.material)});
 for(const m of new Set(roofish)){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uCover=U.uCover;
  sh.vertexShader="varying float vUpN;\n"+sh.vertexShader.replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\n vUpN = normalize(mat3(modelMatrix) * objectNormal).y;");
  sh.fragmentShader="uniform float uCover; varying float vUpN;\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.9, 0.93), clamp(uCover * 1.3, 0.0, 1.0) * smoothstep(0.55, 0.85, vUpN));")};
  const ck=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(ck?ck():"")+"+armysnowroof";m.needsUpdate=true}
 /* ---------- 내리는 눈 ---------- */
 const NP=LOW?1500:HIGH?7000:3500,BOX=new T.Vector3(70,36,70),pos=new Float32Array(NP*3),rnd=new Float32Array(NP);
 for(let i=0;i<NP;i++){pos[i*3]=hash(i,1)*BOX.x;pos[i*3+1]=hash(i,2)*BOX.y;pos[i*3+2]=hash(i,3)*BOX.z;rnd[i]=hash(i,4)}
 const pg=new T.BufferGeometry();pg.setAttribute("position",new T.BufferAttribute(pos,3));pg.setAttribute("rnd",new T.BufferAttribute(rnd,1));
 const PU={uT:{value:0},uCam:{value:new T.Vector3()},uBox:{value:BOX},uFall:{value:0},uWind:{value:new T.Vector2(.6,.2)},uPx:{value:K.renderer.getPixelRatio()*(innerHeight/2)}};
 const pm=new T.ShaderMaterial({uniforms:PU,transparent:true,depthWrite:false,
  vertexShader:["uniform float uT; uniform vec3 uCam; uniform vec3 uBox; uniform vec2 uWind; uniform float uPx; attribute float rnd; varying float vA;",
   "void main(){ vec3 p = position; float sp = 0.9 + rnd * 0.7;",
   " p.y -= uT * sp; p.x += uT * uWind.x + sin(uT * (0.6 + rnd) + rnd * 20.0) * 0.6; p.z += uT * uWind.y + cos(uT * (0.5 + rnd) + rnd * 11.0) * 0.6;",
   " vec3 o = uCam - uBox * 0.5; p = mod(p - o, uBox) + o;",
   " vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z;",
   " gl_PointSize = clamp((0.08 + rnd * 0.07) * uPx / d, 1.5, 12.0); vA = smoothstep(60.0, 8.0, d) * smoothstep(0.3, 2.0, d); }"].join("\n"),
  fragmentShader:["uniform float uFall; varying float vA;","void main(){ vec2 c = gl_PointCoord - 0.5; float r = dot(c, c); if (r > 0.25) discard; gl_FragColor = vec4(0.95, 0.96, 1.0, (1.0 - r * 4.0) * vA * uFall * 0.9); }"].join("\n")});
 const flakes=new T.Points(pg,pm);flakes.name="army-snowfall";flakes.frustumCulled=false;flakes.visible=false;scene.add(flakes);
 /* ---------- 날씨 상태: 첫날은 눈, 겨울 다른 날은 가끔 새벽 눈 ---------- */
 const W=K.weather||(K.weather={});
 const month=()=>K.nature?K.nature.month:3;
 let day=-1,falling=0,want=0,cover=0,announced=-1,doneDay=st.done||-99,again=false;
 function plan(d){const winter=[12,1,2,3].includes(month());if(d===0)return {from:0,to:9.5*60,amt:.85};if(winter&&hash(d,7.7)<.35){const from=4*60+hash(d,1)*120;return {from,to:from+120+hash(d,2)*180,amt:.5+hash(d,3)*.4}}return null}
 let today=null;
 /* ---------- 진행 표시 ---------- */
 const hud=document.createElement("div");hud.id="army-snow-hud";hud.hidden=true;hud.style.cssText="margin-top:4px;background:#e9eef3ee;color:#1f2d3a;border-radius:7px;padding:3px 6px;font:600 12px system-ui;pointer-events:none";
 const header=document.querySelector("#hud header");if(header)header.appendChild(hud);
 let lastHud="";const drawHud=s=>{if(s!==lastHud){hud.textContent=s;lastHud=s}};
 /* ---------- 매 프레임 ---------- */
 let px=1e9,pz=1e9,acc=0,upd=0,lastFoot=null,cleared=0;
 K.onFrame((dt,now,wall)=>{const w=Number.isFinite(wall)?wall:dt;
  if(K.clock){const m=K.clock.minutes,d=Math.floor(m/1440),mm=m-d*1440;
   if(d!==day){day=d;today=plan(d);if(today&&d===0&&cover===0){cover=today.amt*.9;resetMask()}}
   want=today&&mm>=today.from&&mm<today.to?today.amt:0;
   if(again)want=Math.max(want,.35);}
  falling+=(want-falling)*Math.min(1,w*.3);
  if(falling>.05)cover=Math.min(1,cover+w*falling*.004);else if(K.clock&&K.clock.isDay)cover=Math.max(0,cover-w*.0006); // 낮엔 천천히 녹는다
  S.cover=cover;S.falling=falling;U.uCover.value=cover;W.snow=Math.max(cover*.8,falling*.5);
  flakes.visible=falling>.03;PU.uFall.value=Math.min(1,falling*1.3);PU.uT.value+=w;PU.uCam.value.copy(K.camera.position);
  if(K.wind){PU.uWind.value.set(.4+K.wind.strength*1.4,.15)}
  // 넉가래질과 발자국
  const P=K.player;if(P&&cover>.1){const dx=P.pos.x-px,dz=P.pos.z-pz,dd=Math.hypot(dx,dz);
   if(dd>.35){if(onRoute(P.pos.x,P.pos.z)){clearAt(P.pos.x,P.pos.z,1.6,.85);cleared+=dd}else if(dd<5){const side=(lastFoot=!lastFoot)?1:-1,nx=-dz/dd,nz=dx/dd;clearAt(P.pos.x+nx*.14*side,P.pos.z+nz*.14*side,.16,.55)}px=P.pos.x;pz=P.pos.z}}
  acc+=w;if(dirty&&acc>.25){acc=0;dirty=false;maskTex.needsUpdate=true}
  upd+=w;if(upd>1.5){upd=0;
   const show=cover>.15&&K.clock;hud.hidden=!show;
   if(show){S.progress=progress();drawHud(L(`❄️ 제설 ${Math.round(S.progress*100)}%, 길을 걸으면 넉가래질`,`❄️ Snow cleared ${Math.round(S.progress*100)}%, walk roads to shovel`));
    if(S.progress>=.92&&doneDay!==day){doneDay=day;st.done=day;st.best=Math.max(st.best||0,1);save();again=true;
     const say=()=>window.ArmyRoutine&&ArmyRoutine.broadcast?ArmyRoutine.broadcast("제설 완료 보고 잘 받았습니다. 수고했습니다. 그런데 지금 다시 눈이 오고 있습니다.","Snow clearing report received. Good work. Also, it is snowing again.","chime"):K.toast&&K.toast(L("제설 끝! 그런데 눈이 다시 온다","Cleared! And it is snowing again"));
     say();setTimeout(()=>{again=false},90000)}}}
 });
 S.clearAt=clearAt;S.progressNow=progress;S.ready=true;
});})();
