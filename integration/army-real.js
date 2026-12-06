/* 극사실 1단계: 빛과 공기, 땅. 늦겨울 경기 북부 산골 부대 느낌(마른 잔디, 마사토 연병장, 시멘트 길, 잿빛 하늘).
   엔진은 건드리지 않고 KRPG 고리로만 붙인다. ?real=off 로 끈다. */
(()=>{"use strict";const K=window.KRPG;if(!K||new URLSearchParams(location.search).get("real")==="off")return;
const R=window.ArmyReal={ready:false,graded:0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// 결정적 잡음(시드 고정): 같은 세계는 늘 같은 모습
function hash(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
function fbm(x,z,o){let s=0,a=.5,f=1;for(let k=0;k<(o||4);k++){s+=a*vnoise(x*f,z*f);f*=2.03;a*=.5}return s/(1-Math.pow(.5,o||4))}
R.fbm=fbm;R.hash=hash;

K.onBuilt(()=>{const T=K.T,D=K.D,scene=K.scene,LOW=K.tier==="low",HIGH=K.tier==="high";
 /* ---------- 1. 빛과 공기: 분홍, 하늘색 동화풍 하늘을 잿빛 겨울 하늘로 ---------- */
 const tmp=new T.Color(),hsl={};
 function grade(c,amt){ // 채도 낮추고 푸르스름한 회색 쪽으로, 밝기 대비 조금
  c.getHSL(hsl);const l=hsl.l;
  tmp.setHSL(hsl.h,hsl.s*.15,l);
  const grey=.66*l+.07;tmp.lerp(new T.Color(grey*.95,grey*.99,grey*1.05),.5);
  return c.lerp(tmp,amt);
 }
 let lastOut=new T.Color(-1,-1,-1);
 function gradeSky(){const f=scene.fog&&scene.fog.color;if(!f)return;if(f.equals(lastOut))return;grade(f,.95);if(scene.background&&scene.background.isColor)scene.background.copy(f);lastOut.copy(f);R.graded++;}
 // 시계(campus-clock.js)가 하늘색을 정한 바로 다음, 하늘 돔(campus-sky.js)이 읽기 전에 끼운다
 const hooks=K.frameHooks;let at=hooks.findIndex(fn=>/scene\.background\.copy\(sky\)/.test(String(fn)));
 if(at<0)hooks.push(gradeSky);else hooks.splice(at+1,0,gradeSky);
 const sunWarm=new T.Color();
 K.onFrame(()=>{ // 해도 덜 노랗게, 땅에서 올라오는 빛은 흙빛
  if(K.sun){K.sun.color.getHSL(hsl);K.sun.color.setHSL(hsl.h,hsl.s*.55,hsl.l);}
  if(K.hemi&&K.hemi.groundColor){K.hemi.groundColor.setRGB(.36,.33,.27);}
 });
 if(K.hemi){K.hemi.color&&K.hemi.color.setRGB(.78,.82,.88);}
 // 먼 산: 초록 무더기 대신 겨울 산(갈색 활엽수림 + 검푸른 솔숲 얼룩)
 scene.traverse(o=>{
  if(o.name==="nature-mountains"&&o.geometry.attributes.color){const c=o.geometry.attributes.color,p=o.geometry.attributes.position;
   for(let i=0;i<c.count;i++){const x=p.getX(i),z=p.getZ(i),n=fbm(x*.0015,z*.0015,3),pine=clamp((n-.45)*2.5,0,.75);const k=(c.getX(i)+c.getY(i)+c.getZ(i))/3/.3;
    const r=.3*(1-pine)+.17*pine,g=.28*(1-pine)+.2*pine,b=.23*(1-pine)+.17*pine;c.setXYZ(i,r*k,g*k,b*k)}c.needsUpdate=true}
 });
 // 지도 밖 먼 들판(엔진 기본 연두색)
 scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshBasicMaterial&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.width===9000)o.material.color.set("#776f55")});

 /* ---------- 2. 땅 다시 칠하기 ---------- */
 const gc=K.groundCanvas,g=gc.getContext("2d"),[X0,Z0,X1,Z1]=K.bounds,sx=gc.width/(X1-X0),sz=gc.height/(Z1-Z0);
 const TX=x=>(x-X0)*sx,TZ=z=>(z-Z0)*sz;
 { // 바탕: 마른 잔디, 맨흙, 아직 덜 마른 풀이 고도 음영과 함께 얼룩덜룩
  const RW=LOW?384:768,RH=Math.round(RW*gc.height/gc.width),c=document.createElement("canvas");c.width=RW;c.height=RH;const cx=c.getContext("2d"),img=cx.createImageData(RW,RH),d=img.data;
  for(let j=0;j<RH;j++)for(let i=0;i<RW;i++){
   const x=X0+(i+.5)/RW*(X1-X0),z=Z0+(j+.5)/RH*(Z1-Z0),e=K.hAt(x,z);
   const sh=clamp((-(K.hAt(x+5,z)-e)*.8+(K.hAt(x,z+5)-e)*.7)*.2,-1,1);
   const n1=fbm(x*.012,z*.012,4),n2=fbm(x*.06+9,z*.06,3),n3=hash(i*1.3,j*.7);
   // 마른 풀(짚빛) ↔ 묵은 녹색 ↔ 맨흙
   let r=146,gg=134,b=92;
   const green=clamp((n1-.52)*3.2,0,1)*.75,soil=clamp((n2-.62)*4,0,1)*.7;
   r+=(-38)*green;gg+=(-14)*green;b+=(-26)*green;
   r=r*(1-soil)+118*soil;gg=gg*(1-soil)+100*soil;b=b*(1-soil)+76*soil;
   const v=.88+.18*n2+(n3-.5)*.06+sh*.22;
   const k=(j*RW+i)*4;d[k]=clamp(r*v,0,255);d[k+1]=clamp(gg*v,0,255);d[k+2]=clamp(b*v,0,255);d[k+3]=255;
  }
  cx.putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(c,0,0,gc.width,gc.height);
 }
 const poly=pts=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(TX(p[0]),TZ(p[1])):g.moveTo(TX(p[0]),TZ(p[1])));g.closePath()};
 const line=pts=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(TX(p[0]),TZ(p[1])):g.moveTo(TX(p[0]),TZ(p[1])))};
 // 흩뿌린 얼룩: 영역 안에 반투명 점을 많이 찍어 결을 만든다(캔버스 한 번 그리기)
 function speckle(pts,cols,count,size){g.save();poly(pts);g.clip();let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(const p of pts){minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);minz=Math.min(minz,p[1]);maxz=Math.max(maxz,p[1])}
  const cap=LOW?600:2400,n=Math.min(count,cap,Math.round((maxx-minx)*(maxz-minz)*.6)),scaleMul=count>cap?Math.min(2.2,Math.sqrt(count/cap)*0.55):1;
  for(let i=0;i<n;i++){const x=minx+hash(i,1.7)*(maxx-minx),z=minz+hash(i,9.1)*(maxz-minz);g.fillStyle=cols[i%cols.length];const s=size*scaleMul*(.4+hash(i,4.4))*sx;g.globalAlpha=.18+hash(i,2.2)*.25;g.beginPath();g.ellipse(TX(x),TZ(z),s,s*(.5+hash(i,3)*.5),hash(i,5)*3,0,6.283);g.fill()}g.restore()}
 const AREA={forest:"#5d5140",wood:"#5d5140",park:"#857b56",parking:"#8f8c84",water:"#3f4a3f",track:"#a8987b",pitch:"#ad9d80",garden:"#6b5a45"};
 for(const a of D.a){const col=AREA[a.t];if(!col)continue;g.fillStyle=col;poly(a.p);g.fill();
  if(a.t==="forest"||a.t==="wood")speckle(a.p,["#3e3528","#6e5d44","#4b4a33","#7a6a4e"],60000,3);
  if(a.t==="track"||a.t==="pitch")speckle(a.p,["#9c8c70","#b9aa8e","#8f8166","#c2b498"],9000,1.4);
  if(a.t==="parking")speckle(a.p,["#7d7a73","#a3a097","#6d6a63"],3000,1);
 }
 // 연병장 횟가루 선(희미하게), 타이어 자국
 for(const a of D.a)if(a.t==="pitch"){g.save();g.strokeStyle="rgba(232,228,214,.45)";g.lineWidth=.12*sx;poly(a.p);g.stroke();
  const xs=a.p.map(p=>p[0]),zs=a.p.map(p=>p[1]),cx0=(Math.min(...xs)+Math.max(...xs))/2;line([[cx0,Math.min(...zs)],[cx0,Math.max(...zs)]]);g.stroke();g.restore()}
 // 물: 탁한 녹갈색, 물가 진흙 띠
 for(const a of D.a)if(a.t==="water"){g.save();g.strokeStyle="#5a4f3c";g.lineWidth=5*sx;poly(a.p);g.stroke();g.strokeStyle="#6f6650";g.lineWidth=2*sx;g.stroke();g.restore()}
 // 길: 부대 안 차도는 줄눈 있는 시멘트 포장, 보행로는 시멘트, 밖은 흙길
 const RWD={residential:6,service:4.5,footway:2.4,path:2.2,track:3};
 g.lineCap="round";g.lineJoin="round";
 for(const r of D.r){const w=RWD[r.t];if(!w)continue;
  const dirt=r.t==="path"||r.t==="track";
  g.strokeStyle=dirt?"#7c6b4f":"rgba(60,56,46,.3)";g.lineWidth=(w+(dirt?.9:1.4))*sx;line(r.p);g.stroke();
  g.strokeStyle=dirt?"#8f7d5d":r.t==="footway"?"#a39f93":"#9a978d";g.lineWidth=w*sx;line(r.p);g.stroke();
  if(dirt){g.strokeStyle="rgba(70,58,40,.5)";g.lineWidth=.35*sx;g.setLineDash([2*sx,1.2*sx]);for(const o of [-.5,.5]){g.save();g.translate(o*sx*.9,0);line(r.p);g.stroke();g.restore()}g.setLineDash([])}
  else{ // 시멘트 줄눈(차도 6m마다, 보행로 2m마다), 기름 얼룩
   const step=r.t==="footway"?2:6;g.strokeStyle="rgba(60,58,52,.22)";g.lineWidth=Math.max(1,.04*sx);
   for(let i=0;i<r.p.length-1;i++){const [ax,az]=r.p[i],[bx,bz]=r.p[i+1],L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;
    for(let s=step;s<L;s+=step){const px=ax+ux*s,pz=az+uz*s;g.beginPath();g.moveTo(TX(px-uz*w/2),TZ(pz+ux*w/2));g.lineTo(TX(px+uz*w/2),TZ(pz-ux*w/2));g.stroke()}
    if(r.t!=="footway")for(let s=0;s<L;s+=3){if(hash(ax+s,az)<.75)continue;g.fillStyle="rgba(45,42,38,.18)";g.beginPath();g.ellipse(TX(ax+ux*s+(hash(s,ax)-.5)*w*.5),TZ(az+uz*s),.5*sx,.35*sx,0,0,6.283);g.fill()}}
  }
 }
 K.groundTexture.needsUpdate=true;

 /* ---------- 3. 땅 가까이 결(세계 좌표 타일 무늬, 그리기 호출 그대로) ---------- */
 if(!LOW){
  const N=256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),img=x.createImageData(N,N),d=img.data;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){ // 타일되는 잡음: 주기 경계에서 감싼다
   const per=(a,b,f)=>{let s=0,amp=.5,fr=f;for(let o=0;o<4;o++){const p=fr,ii=Math.floor(a*p/N),jj=Math.floor(b*p/N),fx=a*p/N-ii,fz=b*p/N-jj,h=(u,v)=>hash(((u%p)+p)%p+o*31,((v%p)+p)%p+o*17),u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);s+=amp*((h(ii,jj)*(1-u)+h(ii+1,jj)*u)*(1-v)+(h(ii,jj+1)*(1-u)+h(ii+1,jj+1)*u)*v);amp*=.5;fr*=2}return s/.9375};
   const n=per(i,j,16),k=(j*N+i)*4,v=clamp(128+(n-.5)*120+(hash(i,j)-.5)*60,0,255);d[k]=d[k+1]=d[k+2]=v;d[k+3]=255}
  x.putImageData(img,0,0);
  // 마른 풀잎 획
  for(let s=0;s<(HIGH?2600:1500);s++){const px=hash(s,1)*N,py=hash(s,2)*N,len=2+hash(s,3)*7,a=-1.2+hash(s,4)*2.4,v=hash(s,5)<.5?60:200;x.strokeStyle=`rgba(${v},${v},${v},.35)`;x.lineWidth=.8;for(const ox of [0,-N,N])for(const oy of [0,-N,N]){x.beginPath();x.moveTo(px+ox,py+oy);x.lineTo(px+ox+Math.sin(a)*len,py+oy-Math.cos(a)*len);x.stroke()}}
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,K.renderer.capabilities.getMaxAnisotropy());
  const gm=K.ground.material,prev=gm.onBeforeCompile;
  gm.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uArmyDetail={value:tex};
   if(!/vNatW/.test(sh.vertexShader))sh.vertexShader="varying vec3 vNatW;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vNatW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
   sh.fragmentShader=("uniform sampler2D uArmyDetail;\n"+(/varying vec3 vNatW/.test(sh.fragmentShader)?"":"varying vec3 vNatW;\n")+sh.fragmentShader).replace("#include <map_fragment>",["#include <map_fragment>",
    " { float dd = distance(cameraPosition, vNatW); float fade = 1.0 - smoothstep(40.0, 160.0, dd);",
    "   float a = texture2D(uArmyDetail, vNatW.xz * 0.35).r, b = texture2D(uArmyDetail, vNatW.xz * 0.061 + 0.37).r;",
    "   diffuseColor.rgb *= mix(1.0, 0.62 + 0.76 * a, fade * 0.85) * (0.86 + 0.28 * b); }"].join("\n"));
  };
  const ck=gm.customProgramCacheKey?gm.customProgramCacheKey.bind(gm):null;gm.customProgramCacheKey=()=>(ck?ck():"")+"+armyreal";gm.needsUpdate=true;gm.roughness=1;
 }
 /* ---------- 4. 건물 외벽: 캠퍼스 유리창 무늬 대신 칠 바랜 시멘트 막사 벽(작은 알루미늄 창, 창 밑 녹물, 금 간 칠) ---------- */
 const BM=K.buildingMeshes;
 if(BM&&BM.facade&&BM.facade.image&&BM.facade.image.getContext){const c=BM.facade.image,x=c.getContext("2d"),N=c.width,k=N/256;x.save();x.setTransform(k,0,0,k,0,0);
  x.fillStyle="#efebe0";x.fillRect(0,0,256,256);
  for(let i=0;i<1600;i++){const v=hash(i,1)<.5?"0,0,0":"255,255,255";x.fillStyle=`rgba(${v},${.02+hash(i,2)*.05})`;x.fillRect(hash(i,3)*256,hash(i,4)*256,1+hash(i,5)*4,1+hash(i,6)*3)}
  // 층 사이 띠(돌출 슬래브)와 물때
  x.fillStyle="#d9d4c6";x.fillRect(0,236,256,14);x.fillStyle="rgba(0,0,0,.16)";x.fillRect(0,250,256,6);
  // 창(유리 자리는 밤 불빛 맵과 같게: 가로 .14~.48, .52~.86, 세로 .27~.69)
  x.fillStyle="#7d7a72";x.fillRect(33,66,190,114);
  x.fillStyle="#d7d8d4";x.fillRect(35,68,186,110);
  for(const [gx,gw] of [[38,84],[134,84]]){const gr=x.createLinearGradient(0,71,0,175);gr.addColorStop(0,"#5f6a73");gr.addColorStop(1,"#3f474f");x.fillStyle=gr;x.fillRect(gx,71,gw,104);
   x.fillStyle="rgba(255,255,255,.1)";x.fillRect(gx+4,74,gw*.3,98);
   // 방충망 결
   x.strokeStyle="rgba(30,30,30,.12)";x.lineWidth=1;for(let yy=73;yy<175;yy+=3){x.beginPath();x.moveTo(gx,yy);x.lineTo(gx+gw,yy);x.stroke()}
   x.fillStyle="#d7d8d4";x.fillRect(gx,118,gw,3)}
  x.fillStyle="#c9cac5";x.fillRect(124,68,8,110);
  // 창턱과 그 밑으로 흘러내린 녹물, 때 자국
  x.fillStyle="#cfcabd";x.fillRect(28,180,200,7);x.fillStyle="rgba(0,0,0,.2)";x.fillRect(30,187,196,4);
  for(let i=0;i<9;i++){const sx=40+hash(i,7)*176,len=20+hash(i,8)*44,g=x.createLinearGradient(0,188,0,188+len);g.addColorStop(0,hash(i,9)<.4?"rgba(120,70,40,.35)":"rgba(60,55,45,.25)");g.addColorStop(1,"rgba(60,55,45,0)");x.fillStyle=g;x.fillRect(sx,188,2+hash(i,10)*4,len)}
  // 벽 아래쪽 비 튄 얼룩, 칠 갈라짐
  const g2=x.createLinearGradient(0,196,0,236);g2.addColorStop(0,"rgba(90,80,60,0)");g2.addColorStop(1,"rgba(90,80,60,.12)");x.fillStyle=g2;x.fillRect(0,196,256,40);
  x.strokeStyle="rgba(70,65,55,.35)";x.lineWidth=.8;for(let i=0;i<6;i++){let px=hash(i,11)*256,py=hash(i,12)*60;x.beginPath();x.moveTo(px,py);for(let j=0;j<5;j++){px+=(hash(i,j)-.5)*14;py+=4+hash(j,i)*6;x.lineTo(px,py)}x.stroke()}
  x.restore();BM.facade.needsUpdate=true;
  if(BM.walls&&BM.walls.material){BM.walls.material.roughness=.95}
 }
 // 물: 하늘을 비추는 하늘색 대신 탁한 산골 저수지 빛
 const water=scene.getObjectByName("nature-water");
 if(water&&water.material.uniforms){const u=water.material.uniforms;K.onFrame(()=>{const f=scene.fog.color;if(u.uSky)u.uSky.value.copy(f).multiplyScalar(.72);if(u.uDeep)u.uDeep.value.setRGB(.07,.085,.065)})}
 // 화단: 개나리, 철쭉 색 덤불 대신 겨울 회양목(검푸른 잎)
 scene.traverse(shrubs=>{if(shrubs.name!=="nature-shrubs"||!shrubs.material)return;shrubs.material.vertexColors=false;shrubs.material.needsUpdate=true;if(shrubs.instanceColor){shrubs.instanceColor.array.fill(1);shrubs.instanceColor.needsUpdate=true}});
 // 잔디 포기(엔진 nature-grass)와 화단 꽃은 겨울 짚빛으로, 동화풍 꽃은 줄인다
 scene.traverse(o=>{if(o.name==="nature-flowers")o.visible=false;});
 R.ready=true;
});})();
