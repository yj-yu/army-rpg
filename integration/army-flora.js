/* 극사실 2단계: 나무와 풀. 엔진 nature 모듈의 동글동글한 나무 덩어리를 숨기고,
   알파 카드(교차 판)로 만든 소나무(붉은 줄기, 우산 모양 솔잎 뭉치)와 활엽수(겨울엔 빈 가지, 5~10월 잎)를 세운다.
   발밑엔 마른 풀 포기 카드. 그림은 모두 캔버스로 직접 그린 창작 무늬(외부 사진 없음).
   그리기 호출: 나무 2개 인스턴스 메시 x 재질 2 + 풀 1. ?real=off 로 끈다. */
(()=>{"use strict";const K=window.KRPG;if(!K||new URLSearchParams(location.search).get("real")==="off")return;
const F=window.ArmyFlora={ready:false,trees:0,pines:0,grass:0};
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
K.onBuilt(()=>{const T=K.T,scene=K.scene,LOW=K.tier==="low",HIGH=K.tier==="high",SH=K.renderer.shadowMap.enabled;
 if(!K.trees||!K.trees.list)return;
 /* ---------- 아틀라스: 왼쪽 위 = 활엽수 가지(계절마다 다시 그림), 오른쪽 위 = 솔잎 뭉치, 아래 = 마른 풀 ---------- */
 const AW=1024,AH=AW,atlas=document.createElement("canvas");atlas.width=AW;atlas.height=AH;const A=atlas.getContext("2d");
 const cell=AW/2; // 칸: [0,0]=가지 [1,0]=솔잎 [0,1]=풀 [1,1]=풀2
 let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 function drawBranches(month){
  A.clearRect(0,0,cell,cell);seed=7;
  const leafy=month>=5&&month<=10,bud=month===4,autumn=month===10||month===11;
  const leaves=[];
  function br(x,y,a,len,w,d){
   const x2=x+Math.sin(a)*len,y2=y-Math.cos(a)*len;
   A.strokeStyle=d<2?"#4d443b":"#6a6158";A.lineWidth=Math.max(.7,w*.8);A.lineCap="round";A.beginPath();A.moveTo(x,y);
   A.quadraticCurveTo((x+x2)/2+(rnd()-.5)*len*.25,(y+y2)/2,x2,y2);A.stroke();
   if(d>=7||len<3){leaves.push([x2,y2]);return}
   const n=d<2?3:2+(rnd()<.45?1:0);
   for(let i=0;i<n;i++)br(x2,y2,a+(rnd()-.5)*1.25+(i-(n-1)/2)*.32,len*(.68+rnd()*.12),Math.max(.6,w*.66),d+1);
   if(d>=3&&rnd()<.5)leaves.push([x2,y2]);
  }
  br(cell/2,cell,0,cell*.2,cell*.045,0);
  // 잔가지 안개(멀리서 보면 겨울 나무 머리가 회갈색 덩어리로 보이는 것)
  A.globalAlpha=.4;for(const [x,y] of leaves){A.strokeStyle="#7a7066";A.lineWidth=.6;for(let k=0;k<3;k++){const a=rnd()*6.28,l=3+rnd()*7;A.beginPath();A.moveTo(x,y);A.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);A.stroke()}}A.globalAlpha=1;
  if(leafy||bud||autumn){
   const col=bud?["#9aa865","#b5bb79","#869252"]:autumn?["#8d6a2e","#a6783a","#6f5a2e","#9a5a2a"]:["#4f6b34","#5f7a3c","#3f5a2c","#6c8044"];
   const n=bud?1:leafy?10:6;
   for(const [x,y] of leaves)for(let k=0;k<n;k++){const r=(bud?2.2:4.5)*(.5+rnd());A.fillStyle=col[(rnd()*col.length)|0];A.globalAlpha=.85;A.beginPath();A.ellipse(x+(rnd()-.5)*22,y+(rnd()-.5)*18,r,r*.7,rnd()*3,0,6.283);A.fill()}
   A.globalAlpha=1;
  }
 }
 function drawNeedles(){ // 솔잎 뭉치: 가운데서 퍼지는 짧은 바늘 획 수천 개, 아래는 어둡게
  const ox=cell,oy=0;seed=21;A.save();A.translate(ox,oy);A.clearRect(0,0,cell,cell);
  for(let c=0;c<9;c++){const cx=cell*(.2+rnd()*.6),cy=cell*(.3+rnd()*.42),R=cell*(.12+rnd()*.1);
   for(let i=0;i<(LOW?260:620);i++){const a=rnd()*6.283,rr=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.6,dark=(y-cy)/R;
    const g=Math.round(70+rnd()*40-dark*30),r=Math.round(g*.62),b=Math.round(g*.5);A.strokeStyle=`rgb(${r},${g},${b})`;A.lineWidth=1.1;
    const na=a+(rnd()-.5)*.9,l=cell*.03*(.6+rnd()*.6);A.beginPath();A.moveTo(x,y);A.lineTo(x+Math.cos(na)*l,y+Math.sin(na)*l*.7);A.stroke()}}
  // 잔가지
  A.strokeStyle="#4b3426";A.lineWidth=2;for(let i=0;i<6;i++){A.beginPath();A.moveTo(cell/2,cell*.7);A.lineTo(cell*(.2+rnd()*.6),cell*(.35+rnd()*.3));A.stroke()}
  A.restore();
 }
 function drawGrass(ox,oy,warm){ // 마른 풀 포기: 아래에서 위로 휘는 잎 획, 짚빛과 바랜 초록
  A.save();A.translate(ox,oy);A.clearRect(0,0,cell,cell);seed=warm?33:44;
  for(let i=0;i<(LOW?140:300);i++){const x=cell*(.08+rnd()*.84),h=cell*(.3+rnd()*.65),bend=(rnd()-.5)*cell*.35;
   const t=rnd(),r=Math.round(warm?150+t*50:110+t*40),g=Math.round(warm?130+t*40:115+t*35),b=Math.round(warm?80+t*30:70+t*20);
   A.strokeStyle=`rgb(${r},${g},${b})`;A.lineWidth=1+rnd()*1.6;A.beginPath();A.moveTo(x,cell);A.quadraticCurveTo(x+bend*.3,cell-h*.6,x+bend,cell-h);A.stroke()}
  A.restore();
 }
 drawNeedles();drawGrass(0,cell,true);drawGrass(cell,cell,false);
 const month=()=>K.nature?K.nature.month:3;let lastM=month();drawBranches(lastM);
 const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,K.renderer.capabilities.getMaxAnisotropy());
 const fol=new T.MeshStandardMaterial({map:tex,alphaTest:.42,side:T.DoubleSide,roughness:.95,metalness:0});
 // 바람: 카드 꼭대기만 살짝(정점 y 높이에 비례)
 const windU={value:0};
 fol.onBeforeCompile=sh=>{sh.uniforms.uWT=windU;sh.vertexShader="uniform float uWT;\n"+sh.vertexShader.replace("#include <begin_vertex>",
  "#include <begin_vertex>\n float sway = max(0.0, transformed.y - 1.5) * 0.012;\n#ifdef USE_INSTANCING\n vec3 ip = instanceMatrix[3].xyz;\n#else\n vec3 ip = vec3(0.0);\n#endif\n transformed.x += sin(uWT * 1.3 + ip.x * 0.37 + ip.z * 0.21) * sway; transformed.z += cos(uWT * 1.1 + ip.z * 0.31) * sway;")};
 fol.customProgramCacheKey=()=>"armyfol";
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.42,side:T.DoubleSide});
 // 나무껍질: 세로 결 캔버스
 const bc=document.createElement("canvas");bc.width=64;bc.height=256;{const b=bc.getContext("2d");b.fillStyle="#6d6257";b.fillRect(0,0,64,256);seed=5;
  for(let i=0;i<400;i++){const x=rnd()*64,y=rnd()*256,l=6+rnd()*30,v=rnd()<.5?"rgba(40,34,28,.45)":"rgba(170,160,145,.25)";b.strokeStyle=v;b.lineWidth=1+rnd()*2;b.beginPath();b.moveTo(x,y);b.lineTo(x+(rnd()-.5)*3,y+l);b.stroke()}}
 const bark=new T.CanvasTexture(bc);bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.colorSpace=T.SRGBColorSpace;
 const trunkMat=new T.MeshStandardMaterial({map:bark,roughness:1,vertexColors:true});
 /* ---------- 모양 ---------- */
 // 조각들을 하나의 지오메트리로(그룹 0 = 줄기, 그룹 1 = 카드)
 function build(parts){const pos=[],nor=[],uv=[],col=[],idx0=[],idx1=[];let v=0;
  for(const p of parts){const g=p.g.index?p.g.toNonIndexed():p.g,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
   for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(N.getX(i),N.getY(i),N.getZ(i));uv.push(p.u0+U.getX(i)*p.us,p.v0+U.getY(i)*p.vs);const c=p.c||[1,1,1],sh=p.shade?p.shade(P.getY(i)):1;col.push(c[0]*sh,c[1]*sh,c[2]*sh);(p.card?idx1:idx0).push(v++)}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(nor,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(col,3));
  g.setIndex(idx0.concat(idx1));g.addGroup(0,idx0.length,0);g.addGroup(idx0.length,idx1.length,1);g.computeBoundingSphere();return g}
 const M=new T.Matrix4(),E=new T.Euler();
 const xf=(g,x,y,z,rx,ry,rz,s)=>{g.applyMatrix4(M.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(E.set(rx||0,ry||0,rz||0)),new T.Vector3(s||1,s||1,s||1)));return g};
 // 아틀라스 UV(CanvasTexture flipY: v 위가 1)
 const BR={u0:0,v0:.5,us:.5,vs:.5},ND={u0:.5,v0:.5,us:.5,vs:.5};
 const seg=LOW?5:7;
 // 활엽수: 높이 1 기준(인스턴스 크기로 키움, 약 9~14m)
 const decid=(()=>{const parts=[];
  parts.push({g:xf(new T.CylinderGeometry(.11,.2,3.2,seg,1,true),0,1.6,0),u0:0,v0:0,us:1,vs:1.2,c:[.95,.92,.88],shade:y=>.7+.3*y/3});
  // 줄기 위로 교차 카드 3장(가지 그림 아래쪽이 줄기 끝과 맞물림)
  for(let i=0;i<3;i++)parts.push({g:xf(new T.PlaneGeometry(8.5,8.5),0,2.6+4.25,0,0,i*Math.PI/3),...BR,card:1});
  return build(parts)})();
 // 소나무: 휜 붉은 줄기 + 우산 모양으로 솔잎 뭉치 여러 개
 const pine=(()=>{const parts=[];
  const pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push(new T.Vector3(Math.sin(t*2.2)*.7*t,t*8.2,Math.sin(t*3.1+1)*.4*t))}
  const curve=new T.CatmullRomCurve3(pts),tube=new T.TubeGeometry(curve,LOW?6:10,.2,seg,false),tp=tube.attributes.position;
  for(let i=0;i<tp.count;i++){const y=tp.getY(i),k=1-.55*y/8.2,c=curve.getPoint(Math.max(0,Math.min(1,y/8.2)));tp.setXYZ(i,c.x+(tp.getX(i)-c.x)*k,y,c.z+(tp.getZ(i)-c.z)*k)}tube.computeVertexNormals();
  // 아래는 회갈 껍질, 위로 갈수록 붉은 소나무 껍질
  parts.push({g:tube,u0:0,v0:0,us:4,vs:3,c:[1,1,1],shade:y=>1,red:1});
  const clumps=LOW?[[0,8.4,0,3.6],[1.6,7.3,.8,2.8],[-1.4,7.6,-.6,2.9],[.4,6.4,-1.5,2.6]]:[[0,8.6,0,3.6],[1.7,7.4,.9,2.9],[-1.5,7.7,-.7,3],[.5,6.5,-1.6,2.6],[-.8,6.2,1.4,2.5],[1.1,8.9,-.9,2.4],[-1.9,6.6,.6,2.2]];
  for(const [x,y,z,s] of clumps){const c=curve.getPoint(Math.max(0,Math.min(1,y/8.2)));if(!LOW&&Math.hypot(x,z)>.6){const a=curve.getPoint(Math.max(0,Math.min(1,(y-1.05)/8.2))),b=new T.Vector3(c.x*.6+x,y-.15,c.z*.6+z),v=b.clone().sub(a);const branch=new T.CylinderGeometry(.035,.095,v.length(),HIGH?9:6,1,true);branch.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));branch.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);parts.push({g:branch,u0:0,v0:0,us:1,vs:1.5,c:[.92,.83,.73]})}
   for(let i=0;i<2;i++)parts.push({g:xf(new T.PlaneGeometry(s,s*.8),c.x*.6+x,y,c.z*.6+z,0,i*Math.PI/2+x,0),...ND,card:1});
   parts.push({g:xf(new T.PlaneGeometry(s*.95,s*.95),c.x*.6+x,y+.15,c.z*.6+z,-Math.PI/2,0,x),...ND,card:1,c:[.9,.95,.9]})}
  const g=build(parts);
  // 붉은 껍질: 줄기 높이 따라 정점 색
  const P=g.attributes.position,C=g.attributes.color,n=g.groups[0].count;for(let i=0;i<n;i++){const y=P.getY(g.index.getX(i)),t=Math.min(1,Math.max(0,(y-2)/5));const vi=g.index.getX(i);C.setXYZ(vi,.82+.5*t,.78+.08*t,.74-.1*t)}
  return g})();
 /* ---------- 자리: 엔진 나무 자리를 그대로 쓴다(바람, 길, 건물 피하기 이미 됨) ---------- */
 const extra=window.ArmyScenicGroves(K.D,K.trees.list,K.tier,(x,z)=>!!K.buildingAt(x,z)||K.waterAt(x,z)!=null);F.extraTrees=extra.length;F.extraSites=extra;const list=K.trees.list.concat(extra),pl=[],dl=[];for(const t of list)(t.sp==="pine"||t.sp==="meta"?pl:dl).push(t);
 // 숲 영역은 소나무 비율을 높인다(한국 산 = 소나무 + 참나무)
 for(const t of dl.slice())if(hash(t.x*.1,t.z*.1)<.25){pl.push(t);dl.splice(dl.indexOf(t),1)}
 const mk=(geo,arr,name)=>{const m=new T.InstancedMesh(geo,[trunkMat,fol],Math.max(1,arr.length));m.name=name;m.castShadow=HIGH&&SH;m.receiveShadow=SH;m.customDepthMaterial=depth;
  const q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),c=new T.Color();
  arr.forEach((t,i)=>{const sc=(t.s||1)*(name==="army-pines"?1.05:1.1)*(.85+hash(t.x,t.z)*.35);q.setFromAxisAngle(new T.Vector3(0,1,0),(t.r||hash(t.z,t.x))*6.283);p.set(t.x,K.hAt(t.x,t.z)-.15,t.z);s.set(sc,sc*(.9+hash(t.z,1)*.25),sc);M.compose(p,q,s);m.setMatrixAt(i,M);
   const v=.8+hash(t.x,2)*.3;m.setColorAt(i,c.setRGB(v,v*(.96+hash(3,t.z)*.08),v*.95))});
  m.count=arr.length;m.instanceMatrix.needsUpdate=true;scene.add(m);return m};
 const pineM=mk(pine,pl,"army-pines"),decM=mk(decid,dl,"army-trees");F.pines=pl.length;F.trees=dl.length;
 // 엔진 나무는 숨긴다(자리 정보 K.trees.list 는 다른 모듈이 계속 쓴다)
 const hide=()=>{for(const k of ["leaf","leafFar","trunk","conifer"])if(K.trees[k])K.trees[k].visible=false;scene.traverse(o=>{if(o.name==="nature-flowers"||o.name==="nature-grass")o.visible=false})};hide();
 // 덤불: 분홍, 연두 동글이 대신 칙칙한 회갈, 검녹색
 // (엔진이 매 프레임 인스턴스 색을 다시 써서, 셰이더에서 색만 바꾼다: 밝기 결은 남기고 겨울 회양목 빛으로)
 const shrubTone=()=>scene.traverse(o=>{if(o.name!=="nature-shrubs"||!o.material||o.material.userData.armyTone)return;const m=o.material,prev=m.onBeforeCompile;m.userData.armyTone=1;
  m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.fragmentShader=sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n { float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = vec3(0.17, 0.21, 0.13) * clamp(0.3 + l * 0.9, 0.3, 0.95); }")};
  const ck=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(ck?ck():"")+"+armyshrub";m.needsUpdate=true});shrubTone();
 /* ---------- 마른 풀 포기: 사람 둘레에만, 움직이면 다시 심는다 ---------- */
 const mask=document.createElement("canvas"),[X0,Z0,X1,Z1]=K.bounds,MS=.5;mask.width=Math.ceil((X1-X0)*MS);mask.height=Math.ceil((Z1-Z0)*MS);
 {const m=mask.getContext("2d");m.fillStyle="#fff";m.fillRect(0,0,mask.width,mask.height);m.fillStyle="#000";m.strokeStyle="#000";m.lineCap="round";
  const TX=x=>(x-X0)*MS,TZ=z=>(z-Z0)*MS,poly=p=>{m.beginPath();p.forEach((q,i)=>i?m.lineTo(TX(q[0]),TZ(q[1])):m.moveTo(TX(q[0]),TZ(q[1])));m.closePath()};
  for(const a of K.D.a)if(/water|track|pitch|parking|stadium/.test(a.t)){poly(a.p);m.fill()}
  for(const b of K.D.b){poly(b.p);m.fill();m.lineWidth=3*MS;m.stroke()}
  for(const r of (window.ArmyRoom?.ROOMS||[])){poly([[r.x-r.width/2,r.z-r.depth/2],[r.x+r.width/2,r.z-r.depth/2],[r.x+r.width/2,r.z+r.depth/2],[r.x-r.width/2,r.z+r.depth/2]]);m.fill();m.lineWidth=3*MS;m.stroke()}
  const RW={residential:8,service:6.5,footway:3.6,path:3,track:4};for(const r of K.D.r){if(!RW[r.t])continue;m.lineWidth=RW[r.t]*MS;m.beginPath();r.p.forEach((q,i)=>i?m.lineTo(TX(q[0]),TZ(q[1])):m.moveTo(TX(q[0]),TZ(q[1])));m.stroke()}}
 const md=mask.getContext("2d").getImageData(0,0,mask.width,mask.height).data;
 const open=(x,z)=>{const i=Math.floor((x-X0)*MS),j=Math.floor((z-Z0)*MS);if(i<0||j<0||i>=mask.width||j>=mask.height)return false;return md[(j*mask.width+i)*4]>128};
 F.open=open;
 const tuft=(()=>{const parts=[];for(let i=0;i<3;i++)parts.push({g:xf(new T.PlaneGeometry(.9,.55),0,.27,0,0,i*Math.PI/3),u0:i%2?.5:0,v0:0,us:.5,vs:.5,card:1});const g=build(parts);g.clearGroups();g.addGroup(0,g.index.count,0);return g})();
 const GR=LOW?28:HIGH?55:40,CELL=LOW?1.5:1.1,maxN=Math.ceil(Math.PI*GR*GR/(CELL*CELL));
 const grassM=new T.InstancedMesh(tuft,fol,maxN);grassM.name="army-grass";grassM.receiveShadow=SH;grassM.frustumCulled=false;grassM.count=0;scene.add(grassM);
 let gcx=1e9,gcz=1e9;const gq=new T.Quaternion(),gs=new T.Vector3(),gp=new T.Vector3(),gc=new T.Color();
 function plant(px,pz){gcx=px;gcz=pz;let n=0;const i0=Math.floor((px-GR)/CELL),i1=Math.floor((px+GR)/CELL),j0=Math.floor((pz-GR)/CELL),j1=Math.floor((pz+GR)/CELL);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const h=hash(i*.73,j*1.31);if(h<.5)continue;const x=(i+hash(i,j))*CELL,z=(j+hash(j,i))*CELL;if((x-px)**2+(z-pz)**2>GR*GR||!open(x,z))continue;
   const camp=x>-205&&x<175&&z>-170&&z<180;if(camp&&h<.72)continue;const s=(camp?.3:.6)+hash(j*.3,i)*(camp?.25:.7);gq.setFromAxisAngle(gp.set(0,1,0),h*30);gp.set(x,K.hAt(x,z)-.05,z);gs.set(s,s*(camp?.35+h*.25:.6+h*.6),s);M.compose(gp,gq,gs);grassM.setMatrixAt(n,M);const v=.62+hash(i,j*2)*.3,gr=hash(j,i*3);grassM.setColorAt(n,gc.setRGB(v*(gr<.4?.8:1),v,v*(gr<.4?.8:.9)));if(++n>=maxN)break}
  grassM.count=n;grassM.instanceMatrix.needsUpdate=true;if(grassM.instanceColor)grassM.instanceColor.needsUpdate=true;F.grass=n}
 let t=0;
 K.onFrame(dt=>{windU.value+=dt*(.6+(K.wind?K.wind.strength:.3));t+=dt;
  const P=K.player;if(P&&Math.hypot(P.pos.x-gcx,P.pos.z-gcz)>GR*.25)plant(P.pos.x,P.pos.z);
  if(t>2){t=0;hide();shrubTone();const m=month();if(m!==lastM){lastM=m;drawBranches(m);tex.needsUpdate=true;shrubTone()}}
 });
 F.ready=true;
});})();
