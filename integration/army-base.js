/* 극사실 3단계: 부대다운 것들. 가상 병영 둘레의 철조망 울타리(시멘트 기둥, 철망, Y자 받침, 윤형 철조망),
   모서리 초소, 위병소와 차단기, 연병장 구령대와 게양대(태극기, 가상 부대기), 흰 페인트 칠한 연석,
   표어판, 무사고 게시판, 제설 도구 걸이, 폐타이어, 확성기 기둥. 실제 부대 배치나 보안 절차를 본뜨지 않은 창작 배치다.
   재질별로 합친 메시 몇 개(그리기 호출 약 6) + 철조망 코일 인스턴스(가까운 것만). ?real=off 로 끈다. */
(()=>{"use strict";const K=window.KRPG;if(!K||new URLSearchParams(location.search).get("real")==="off")return;
const B=window.ArmyBase={ready:false,posts:0,coils:0,curbs:0};
const L=(a,b)=>window.I18N&&I18N.L?I18N.L(a,b):a;
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
// 울타리 둘레(가상): 서쪽, 동쪽 정문과 남쪽 쪽문 자리는 비운다
const FENCE={x0:-205,x1:180,z0:-170,z1:180,gaps:[["w",0,7],["e",0,7],["s",0,2.5]]};B.fence=FENCE;
K.onBuilt(()=>{const T=K.T,scene=K.scene,LOW=K.tier==="low",HIGH=K.tier==="high",SH=K.renderer.shadowMap.enabled,h=(x,z)=>K.hAt(x,z);
 /* ---------- 조립 도구: 정점 색으로 여러 색을 한 재질에 ---------- */
 function Batch(){this.p=[];this.n=[];this.c=[];this.u=[]}
 const M4=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3(),E=new T.Euler(),N3=new T.Matrix3(),tv=new T.Vector3();
 Batch.prototype.add=function(geo,x,y,z,ry,col,sx,sy,sz,rx,rz,uv){
  const g=geo.index?geo.toNonIndexed():geo;M4.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx||0,ry||0,rz||0)),S.set(sx||1,sy||1,sz||1));N3.getNormalMatrix(M4);
  const P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,c=new T.Color(col);
  for(let i=0;i<P.count;i++){tv.fromBufferAttribute(P,i).applyMatrix4(M4);this.p.push(tv.x,tv.y,tv.z);tv.fromBufferAttribute(Nn,i).applyMatrix3(N3).normalize();this.n.push(tv.x,tv.y,tv.z);
   const sh=.92+.16*hash(x+i*.01,z);this.c.push(c.r*sh,c.g*sh,c.b*sh);if(uv){const a=U?U.getX(i):0,b=U?U.getY(i):0;this.u.push(uv[0]+a*uv[2],uv[1]+b*uv[3])}else this.u.push(0,0)}
  if(g!==geo)g.dispose();return this};
 Batch.prototype.mesh=function(mat,name){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(this.n,3));g.setAttribute("color",new T.Float32BufferAttribute(this.c,3));g.setAttribute("uv",new T.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();
  const m=new T.Mesh(g,mat);m.name=name;m.castShadow=SH&&!LOW;m.receiveShadow=SH;scene.add(m);return m};
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,8),cyl6=new T.CylinderGeometry(.5,.5,1,6),plane=new T.PlaneGeometry(1,1);
 const solid=new Batch(),signs=new Batch(),cloth=new Batch(),wire=new Batch();
 /* ---------- 글자판 아틀라스 ---------- */
 const AC=document.createElement("canvas");AC.width=1024;AC.height=1024;const A=AC.getContext("2d");
 const slots=[];let sy=0,sx=0,rowH=0;
 function slot(w,hh,draw){if(sx+w>1024){sx=0;sy+=rowH;rowH=0}const s={x:sx,y:sy,w,h:hh};A.save();A.translate(sx,sy);A.beginPath();A.rect(0,0,w,hh);A.clip();draw(A,w,hh);A.restore();sx+=w;rowH=Math.max(rowH,hh);slots.push(s);return [s.x/1024,1-(s.y+hh)/1024,w/1024,hh/1024]}
 const font=(px,w)=>`${w||700} ${px}px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif`;
 function grime(c,w,hh,a){for(let i=0;i<220;i++){c.fillStyle=`rgba(60,50,35,${(a||.06)*hash(i,w)})`;const x=hash(i,1)*w,y=hash(i,2)*hh;c.fillRect(x,y,2+hash(i,3)*14,1+hash(i,4)*3)}const gr=c.createLinearGradient(0,hh*.7,0,hh);gr.addColorStop(0,"rgba(80,60,30,0)");gr.addColorStop(1,"rgba(80,60,30,.25)");c.fillStyle=gr;c.fillRect(0,0,w,hh)}
 function board(text,sub,bg,fg,w,hh){return slot(w,hh,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(8,8,W-16,H-16);c.fillStyle=fg;c.textAlign="center";c.textBaseline="middle";
  let fs=sub?H*.38:H*.5;c.font=font(fs);while(c.measureText(text).width>W*.86&&fs>10){fs-=2;c.font=font(fs)}c.fillText(text,W/2,sub?H*.38:H/2);
  if(sub){let s2=H*.2;c.font=font(s2,500);while(c.measureText(sub).width>W*.86&&s2>8){s2-=1;c.font=font(s2,500)}c.fillText(sub,W/2,H*.74)}grime(c,W,H)})}
 const UV={
  slogan:board(L("오늘도 안전한 하루","Another safe day"),L("기본에 충실하자, 사고는 방심에서","Back to basics, accidents start with carelessness"),"#1f3d2a","#f2efe4",512,160),
  noacc:slot(320,200,(c,W,H)=>{c.fillStyle="#eae6d8";c.fillRect(0,0,W,H);c.fillStyle="#7a1f1a";c.fillRect(0,0,W,52);c.fillStyle="#fff";c.textAlign="center";c.textBaseline="middle";c.font=font(30);c.fillText(L("무사고 운행","Accident-free days"),W/2,27);
   c.fillStyle="#1d1d1d";c.font=font(72,800);c.fillText("1,287",W/2,112);c.font=font(26,600);c.fillText(L("일째","days and counting"),W/2,168);grime(c,W,H,.08)}),
  fitness:board(L("체력은 국력","Fitness is strength"),"",  "#e9e4d2","#24341f",384,96),
  victory:board(L("필 승","VICTORY"),"","#203a26","#f0e8c8",256,96),
  guard:board(L("위병소","GUARD POST"),"","#e8e2cf","#18301f",256,80),
  slow:slot(128,128,(c,W,H)=>{c.fillStyle="#fff";c.beginPath();c.arc(64,64,60,0,6.283);c.fill();c.strokeStyle="#c0221b";c.lineWidth=12;c.beginPath();c.arc(64,64,53,0,6.283);c.stroke();c.fillStyle="#111";c.font=font(54,800);c.textAlign="center";c.textBaseline="middle";c.fillText("10",64,68);grime(c,W,H,.05)}),
  clean:board(L("청소 구역","Cleaning zone"),L("낙엽 한 장 없이","Not a single leaf"),"#efeadb","#2b3b26",256,128),
  snow:board(L("제설 도구함","Snow tools"),L("쓴 자리 그대로 반납","Return where you found it"),"#efeadb","#2b3b26",256,128),
  stripe:slot(256,32,(c,W,H)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?"#f1eee4":"#b8261d";c.fillRect(i*32,0,32,H)}grime(c,W,H,.05)}),
  hazard:slot(128,32,(c,W,H)=>{c.fillStyle="#e1b52a";c.fillRect(0,0,W,H);c.fillStyle="#1d1b17";for(let i=-1;i<6;i++){c.beginPath();c.moveTo(i*28,H);c.lineTo(i*28+14,H);c.lineTo(i*28+28,0);c.lineTo(i*28+14,0);c.fill()}})
 };
 const signTex=new T.CanvasTexture(AC);signTex.colorSpace=T.SRGBColorSpace;signTex.anisotropy=4;
 /* ---------- 1. 울타리 ---------- */
 const edges=[["n",[FENCE.x0,FENCE.z0],[FENCE.x1,FENCE.z0]],["e",[FENCE.x1,FENCE.z0],[FENCE.x1,FENCE.z1]],["s",[FENCE.x1,FENCE.z1],[FENCE.x0,FENCE.z1]],["w",[FENCE.x0,FENCE.z1],[FENCE.x0,FENCE.z0]]];
 const inGap=(side,x,z)=>FENCE.gaps.some(([s,c,r])=>s===side&&Math.abs((side==="e"||side==="w"?z:x)-c)<r);
 const linkP=[],linkU=[],coilPts=[];let posts=0;
 for(const [side,a,b] of edges){const L0=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L0,uz=(b[1]-a[1])/L0,ry=Math.atan2(-uz,ux),STEP=3;
  // 바깥쪽(울타리 밖) 방향: 둘레 시계 방향이므로 왼쪽 법선
  const ox=uz,oz=-ux;
  for(let s=0;s<L0-.01;s+=STEP){const x=a[0]+ux*s,z=a[1]+uz*s,x2=a[0]+ux*Math.min(L0,s+STEP),z2=a[1]+uz*Math.min(L0,s+STEP);
   const gapA=inGap(side,x,z),gapB=inGap(side,x2,z2);
   if(!gapA){const y=h(x,z);solid.add(box,x,y+1.2,z,ry,"#b9b5aa",.16,2.4,.16).add(box,x+ox*.22,y+2.55,z+oz*.22,ry,"#8d8a80",.07,.55,.07,(side==="n"||side==="s"?1:0)*.0,0,0);
    // Y자 받침(바깥으로 기울어진 팔 둘)
    for(const k of [-1,1])solid.add(box,x+ox*.18+k*0,y+2.62,z+oz*.18,ry,"#6e6c66",.05,.7,.05,0,0,0);
    posts++;}
   if(gapA||gapB)continue;
   // 철망 판(땅 높이 따라 기울어짐)
   const y1=h(x,z),y2=h(x2,z2);linkP.push(x,y1+.05,z,x2,y2+.05,z2,x2,y2+2.3,z2,x,y1+.05,z,x2,y2+2.3,z2,x,y1+2.3,z);const L1=Math.hypot(x2-x,z2-z)/1.2;linkU.push(0,0,L1,0,L1,2,0,0,L1,2,0,2);
   // 가시철선 세 가닥(위)
   for(const k of [0,1,2]){const yy=2.4+k*.17;wire.add(box,(x+x2)/2+ox*(.08+k*.1),(y1+y2)/2+yy,(z+z2)/2+oz*(.08+k*.1),ry,"#3a3a36",STEP,.012,.012)}
   coilPts.push([(x+x2)/2+ox*.35,(y1+y2)/2+2.95,(z+z2)/2+oz*.35,ry,STEP]);
  }}
 B.posts=posts;
 // 철망 무늬: 마름모 철사(알파)
 const lc=document.createElement("canvas");lc.width=lc.height=64;{const c=lc.getContext("2d");c.strokeStyle="rgba(150,150,140,1)";c.lineWidth=2.2;for(let i=-64;i<128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i+64,64);c.stroke();c.beginPath();c.moveTo(i+64,0);c.lineTo(i,64);c.stroke()}}
 const linkTex=new T.CanvasTexture(lc);linkTex.wrapS=linkTex.wrapT=T.RepeatWrapping;linkTex.repeat.set(1,4);linkTex.anisotropy=4;
 {const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(linkP,3));g.setAttribute("uv",new T.Float32BufferAttribute(linkU,2));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:linkTex,color:"#8f9088",alphaTest:.35,side:T.DoubleSide,metalness:.4,roughness:.6}));m.name="army-fence-link";scene.add(m)}
 // 윤형 철조망: 나선 하나를 인스턴스로, 가까운 구간만 그린다
 const coilG=(()=>{const pts=[],TURNS=LOW?5:8;for(let i=0;i<=TURNS*12;i++){const t=i/(TURNS*12),a=t*TURNS*6.283;pts.push(new T.Vector3(t*3-1.5,Math.sin(a)*.32,Math.cos(a)*.32))}return new T.TubeGeometry(new T.CatmullRomCurve3(pts),TURNS*12,.011,3,false)})();
 const coilM=new T.InstancedMesh(coilG,new T.MeshStandardMaterial({color:"#77776f",metalness:.7,roughness:.45}),coilPts.length);coilM.name="army-concertina";coilM.frustumCulled=false;coilM.count=0;scene.add(coilM);B.coils=coilPts.length;
 const coilR=LOW?70:HIGH?240:140;let ccx=1e9,ccz=1e9;
 function coils(px,pz){ccx=px;ccz=pz;let n=0;for(const [x,y,z,ry] of coilPts){if((x-px)**2+(z-pz)**2>coilR*coilR)continue;M4.compose(V.set(x,y,z),Q.setFromEuler(E.set(0,ry,0)),S.set(1,1,1));coilM.setMatrixAt(n++,M4)}coilM.count=n;coilM.instanceMatrix.needsUpdate=true}
 /* ---------- 2. 모서리 초소 ---------- */
 for(const [x,z] of [[FENCE.x0+3,FENCE.z0+3],[FENCE.x1-3,FENCE.z0+3],[FENCE.x1-3,FENCE.z1-3],[FENCE.x0+3,FENCE.z1-3]]){const y=h(x,z);
  for(const [dx,dz] of [[-1.1,-1.1],[1.1,-1.1],[1.1,1.1],[-1.1,1.1]])solid.add(box,x+dx,y+2,z+dz,0,"#6d7058",.18,4,.18);
  solid.add(box,x,y+4.05,z,0,"#9a9786",2.9,.15,2.9); // 바닥판
  for(const [dx,dz,w,d] of [[0,-1.35,2.9,.12],[0,1.35,2.9,.12],[-1.35,0,.12,2.9],[1.35,0,.12,2.9]])solid.add(box,x+dx,y+4.6,z+dz,0,"#b8b4a2",w,1,d);
  for(const [dx,dz] of [[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]])solid.add(box,x+dx,y+5.4,z+dz,0,"#5e6150",.1,1.2,.1);
  solid.add(box,x,y+6.1,z,0,"#4d5243",3.4,.14,3.4).add(box,x,y+6.3,z,0,"#45493c",2.4,.25,2.4);
  // 사다리
  for(let k=0;k<9;k++)solid.add(box,x+1.6,y+.3+k*.45,z,0,"#5b5d52",.05,.05,.6);solid.add(box,x+1.6,y+2,z-.3,0,"#5b5d52",.06,4,.06).add(box,x+1.6,y+2,z+.3,0,"#5b5d52",.06,4,.06);
  // 모래주머니 둘레(아래)
  for(let a=0;a<12;a++){const t=a/12*6.283;for(let r=0;r<2;r++)solid.add(box,x+Math.cos(t)*2.1,y+.18+r*.3,z+Math.sin(t)*2.1,-t,"#8e8264",.75,.28,.4)}
 }
 /* ---------- 3. 위병소, 차단기(동쪽 정문) ---------- */
 {const x=FENCE.x1+5,z=-9,y=h(x,z);
  solid.add(box,x,y+1.4,z,0,"#e2ddcc",4.2,2.8,3.2).add(box,x,y+2.95,z,0,"#556148",4.9,.25,3.9).add(box,x,y+.12,z,0,"#9d9a90",4.6,.24,3.6);
  solid.add(box,x-2.11,y+1.6,z,0,"#7e9aa8",.04,1,2.2).add(box,x,y+1.6,z+1.61,0,"#7e9aa8",2.6,1,.04); // 유리창
  solid.add(box,x+2.11,y+1.1,z+.6,0,"#55604b",.05,2.1,.9); // 문
  signs.add(plane,x-2.14,y+2.45,z,-Math.PI/2,"#ffffff",2.2,.68,1,0,0,UV.guard);
  // 흰 띠 칠한 바닥 경계석, 반사경
  solid.add(cyl,x-3.2,y+2,z+4,0,"#c4c4bc",.1,4,.1).add(cyl6,x-3.2,y+4.1,z+4,0,"#e8a23a",.9,.08,.9,Math.PI/2,0);
  // 차단기: 붉은 흰 줄무늬 막대(위병소 옆 기둥에서 길 건너로)
  solid.add(box,x-3,y+.6,z+2.8,0,"#2d2f2a",.5,1.2,.5);
  signs.add(box,x-3,y+1.05,z+2.8-4.2,Math.PI/2,"#ffffff",8.4,.14,.14,0,0,UV.stripe);
  // 모래주머니 진지
  for(let a=0;a<7;a++)for(let r=0;r<3;r++)solid.add(box,x-5.5+(r%2)*.3,y+.15+r*.28,z-4+a*.72,0,"#8a7e60",.4,.27,.72);
  // 서행 표지
  solid.add(cyl,x-6,y+1.1,z+6,0,"#9a9a94",.08,2.2,.08);signs.add(plane,x-6.05,y+2.25,z+6,-Math.PI/2,"#ffffff",.7,.7,1,0,0,UV.slow);
 }
 // 서쪽 문: 기둥 두 개와 단순한 철문(열린 채)
 {const x=FENCE.x0,y=h(x,0);for(const k of [-1,1]){solid.add(box,x,y+1.5,k*7.3,0,"#c9c4b4",.7,3,.7);solid.add(box,x-.1,y+3.08,k*7.3,0,"#8f8a7c",.85,.16,.85);solid.add(box,x-2.8,y+1,k*(7.3+.15),Math.PI/2*0,"#4e5546",5,1.6,.06)}}
 /* ---------- 4. 연병장: 구령대, 게양대 ---------- */
 const field=K.D.a.find(a=>a.t==="track");
 if(field){const xs=field.p.map(p=>p[0]),zs=field.p.map(p=>p[1]),fx0=Math.min(...xs),fz0=Math.min(...zs),fz1=Math.max(...zs),cz=(fz0+fz1)/2;
  const x=fx0-6,y=h(x,cz);
  // 구령대: 시멘트 단, 계단, 뒷벽, 차양
  solid.add(box,x,y+.6,cz,0,"#bdb8a8",5,1.2,9).add(box,x+3,y+.3,cz,0,"#b2ad9c",1,.6,4).add(box,x+3.6,y+.15,cz,0,"#aca796",1,.3,4);
  solid.add(box,x-2.3,y+2.6,cz,0,"#b5b0a0",.4,2.8,9).add(box,x,y+4.1,cz,0,"#4f5a44",5.6,.18,9.6);
  for(const dz of [-4.4,4.4])solid.add(box,x+2.3,y+2.65,cz+dz,0,"#878274",.2,2.9,.2);
  signs.add(plane,x-2.08,y+3.1,cz,Math.PI/2,"#ffffff",4.4,1.65,1,0,0,UV.victory);
  signs.add(plane,x+2.51,y+.8,cz,Math.PI/2,"#ffffff",4.2,.8,1,0,0,UV.fitness);
  // 게양대 셋(가운데 태극기, 양옆 가상 부대기)
  B.flags=[];for(const [dz,ht] of [[-9,10],[-12,8.5],[-6,8.5]]){const px=x+1,pz=cz+dz,py=h(px,pz);solid.add(cyl,px,py+ht/2,pz,0,"#d8d8d2",.14,ht,.14).add(new T.SphereGeometry(.5,8,6),px,py+ht+.1,pz,0,"#c9a640",.24,.24,.24).add(box,px,py+.25,pz,0,"#a9a596",1.4,.5,1.4);B.flags.push([px,py+ht-.2,pz,dz===-9?0:1])}
 }
 /* ---------- 5. 흰 페인트 칠한 연석(부대 안 길 양쪽) ---------- */
 const inCamp=(x,z)=>x>FENCE.x0+2&&x<FENCE.x1-2&&z>FENCE.z0+2&&z<FENCE.z1-2;
 const RWD={residential:6,service:4.5,footway:2.4};let curbs=0;
 const curbG=new T.BoxGeometry(1,1,1),segs=[];
 for(const r of K.D.r){const w=RWD[r.t];if(!w)continue;for(let i=0;i<r.p.length-1;i++)segs.push([r.p[i],r.p[i+1],w/2+.05])}
 const onRoad=(x,z)=>segs.some(([a,b,hw])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<hw});
 for(const r of K.D.r){const w=RWD[r.t];if(!w)continue;
  for(let i=0;i<r.p.length-1;i++){const [ax,az]=r.p[i],[bx,bz]=r.p[i+1],L0=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L0,uz=(bz-az)/L0,ry=Math.atan2(-uz,ux),SEG=1;
   for(let s=.5;s<L0;s+=SEG){const x=ax+ux*s,z=az+uz*s;if(!inCamp(x,z))continue;
    for(const k of [-1,1]){const cx=x-uz*k*(w/2+.12),cz=z+ux*k*(w/2+.12);if(onRoad(cx,cz)||(K.buildingAt&&K.buildingAt(cx,cz)))continue;const y=K.groundY?K.groundY(cx,cz):h(cx,cz);
     // 흰 칠이 군데군데 벗겨져 회색 시멘트가 보인다
     solid.add(curbG,cx,y+.08,cz,ry,hash(cx,cz)<.12?"#a7a397":"#eceae2",SEG*.96,.2,.18);curbs++}}}}
 B.curbs=curbs;
 /* ---------- 6. 표어판, 게시판, 제설 도구, 타이어, 확성기 ---------- */
 const sign=(x,z,ry,uv,w,hh,lift)=>{const y=h(x,z);for(const k of [-1,1])solid.add(box,x+Math.cos(ry)*k*(w/2-.15),y+(lift+hh)/2,z-Math.sin(ry)*k*(w/2-.15),ry,"#4f5446",.12,lift+hh,.12);solid.add(box,x,y+lift+hh/2,z,ry,"#3d4136",w+.12,hh+.12,.08);signs.add(plane,x+Math.sin(ry)*.05,y+lift+hh/2,z+Math.cos(ry)*.05,ry,"#ffffff",w,hh,1,0,0,uv)};
 sign(14,-9,0,UV.slogan,6.4,2,1.6); // 정문 들어오는 길가 표어
 sign(-40,-84,0,UV.noacc,1.9,1.2,1.1); // 생활관 앞 무사고 게시판
 sign(-24,-111,Math.PI,UV.clean,1.5,.75,.9);
 // 제설 도구 걸이: 넉가래, 싸리비, 삽
 {const x=-55,z=-86.6,y=h(x,z);solid.add(box,x,y+.9,z,0,"#4e5a44",3.2,1.8,.5).add(box,x,y+1.85,z,0,"#3f4937",3.4,.1,.7);signs.add(plane,x,y+2.2,z+.01,0,"#ffffff",1.2,.6,1,0,0,UV.snow);
  for(let i=0;i<4;i++){const tx=x-1.2+i*.35;solid.add(cyl6,tx,y+1.0,z+.38,0,"#8c6b43",.05,1.9,.05,.12,0).add(box,tx,y+.18,z+.42,0,i%2?"#2f5d8a":"#b7a07a",.55,.32,.04)}
  for(let i=0;i<3;i++){const tx=x+.5+i*.35;solid.add(cyl6,tx,y+1.0,z+.38,0,"#a08a5e",.05,1.8,.05,-.1,0);for(let k=0;k<14;k++)solid.add(box,tx+(k-7)*.025,y+.25,z+.4,0,"#8d7a4a",.012,.5,.012,0,(k-7)*.04)}}
 // 폐타이어 줄(반쯤 묻힌 경계), 연병장 가장자리
 if(field){const xs=field.p.map(p=>p[0]),zs=field.p.map(p=>p[1]);const tor=new T.TorusGeometry(.32,.13,6,10);
  for(let x=Math.min(...xs)+2;x<Math.max(...xs)-2;x+=.75){const z=Math.max(...zs)+1.2,y=h(x,z);solid.add(tor,x,y+.12,z,0,hash(x,1)<.85?"#1f1f1d":"#e9e7df",1,1,1,Math.PI/2*0,0)}}
 // 확성기 기둥: 나무 전봇대 + 나팔 스피커 둘
 B.speakers=[];for(const [x,z] of [[-20,-60],[20,85],[60,-30],[-120,20]]){const y=h(x,z);solid.add(cyl,x,y+4,z,0,"#6b5b45",.22,8,.22).add(box,x,y+7.2,z,0,"#4b4b46",1.4,.1,.1);
  for(const k of [-1,1])solid.add(new T.CylinderGeometry(.28,.06,.55,10,1,true),x+k*.55,y+7,z+.15,0,"#c8c6bc",1,1,1,Math.PI/2.6,0);B.speakers.push([x,y+7,z])}
 /* ---------- 재질과 메시 ---------- */
 const solidMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0});
 if(window.ArmyMaterials){try{window.ArmyMaterials.apply&&0}catch(e){}}
 solid.mesh(solidMat,"army-base-solid");
 signs.mesh(new T.MeshStandardMaterial({map:signTex,vertexColors:true,roughness:.85,side:T.DoubleSide}),"army-base-signs");
 wire.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.6,roughness:.5}),"army-base-wire").castShadow=false;
 // 깃발: 태극기(국기 도안), 가상 부대기. 바람에 펄럭이는 정점 셰이더
 if(B.flags&&B.flags.length){const fc=document.createElement("canvas");fc.width=512;fc.height=256;const f=fc.getContext("2d");
  { // 왼쪽 칸: 태극기(3:2)
   const W=256,H=171,ox=0,oy=42;f.fillStyle="#fff";f.fillRect(ox,oy,W,H);const cx=ox+W/2,cy=oy+H/2,r=H/4,ang=Math.atan2(2,3);
   f.save();f.translate(cx,cy);f.rotate(ang);f.fillStyle="#cd2e3a";f.beginPath();f.arc(0,0,r,Math.PI,0);f.fill();f.fillStyle="#0047a0";f.beginPath();f.arc(0,0,r,0,Math.PI);f.fill();
   f.fillStyle="#cd2e3a";f.beginPath();f.arc(-r/2,0,r/2,0,Math.PI*2);f.fill();f.fillStyle="#0047a0";f.beginPath();f.arc(r/2,0,r/2,0,Math.PI*2);f.fill();f.restore();
   // 괘(건곤감리): 막대 셋, 끊긴 막대는 가운데 틈
   const bars=(ax,ay,rot,pat)=>{f.save();f.translate(ax,ay);f.rotate(rot);f.fillStyle="#000";const bw=r*1,bh=r/6,gap=r/12;pat.forEach((br,i)=>{const yy=(i-1)*(bh+gap);if(br)f.fillRect(-bw/2,yy-bh/2,bw,bh);else{f.fillRect(-bw/2,yy-bh/2,bw*.46,bh);f.fillRect(bw*.04,yy-bh/2,bw*.46,bh)}});f.restore()};
   const d=r*1.75;
   bars(cx-Math.cos(ang)*d,cy-Math.sin(ang)*d,ang+Math.PI/2,[1,1,1]);bars(cx+Math.cos(ang)*d,cy+Math.sin(ang)*d,ang+Math.PI/2,[0,0,0]);
   bars(cx+Math.cos(-ang)*d,cy+Math.sin(-ang)*d,-ang+Math.PI/2,[0,1,0]);bars(cx-Math.cos(-ang)*d,cy-Math.sin(-ang)*d,-ang+Math.PI/2,[1,0,1]);}
  { // 오른쪽 칸: 가상 부대기(국방색, 404)
   f.fillStyle="#4d5a3c";f.fillRect(256,42,256,171);f.strokeStyle="#c9a640";f.lineWidth=8;f.strokeRect(264,50,240,155);f.fillStyle="#e9e1c4";f.font=font(64,800);f.textAlign="center";f.textBaseline="middle";f.fillText("404",384,112);f.font=font(22,600);f.fillText(L("생활대대","LIFE BN"),384,168)}
  const ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;
  const fu={uT:{value:0}},fm=new T.MeshStandardMaterial({map:ft,side:T.DoubleSide,roughness:.9});
  fm.onBeforeCompile=sh=>{sh.uniforms.uT=fu.uT;sh.vertexShader="uniform float uT;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n float fx = uv.x; transformed.z += sin(fx * 7.0 - uT * 5.0) * 0.16 * fx; transformed.y -= fx * fx * 0.25;")};
  for(const [x,y,z,k] of B.flags){const g=new T.PlaneGeometry(2.4,1.6,12,4);g.translate(1.2,-.8,0);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i));
   // 칸 고르기: 원래 uv.x 는 펄럭임에 쓰고, 텍스처 좌표는 따로 계산
   const m=new T.Mesh(g,fm);m.position.set(x,y,z);m.rotation.y=-Math.PI/2+.4;m.name="army-flag";scene.add(m);
   g.setAttribute("uv",new T.Float32BufferAttribute([...Array(uv.count)].flatMap((_,i)=>{const u=uv.getX(i),v=uv.getY(i);return [u,v]}),2));
   // map 은 같은 텍스처를 쓰되 오프셋을 메시마다 다르게 하려면 재질이 둘이어야 한다
   if(k){m.material=fm.clone();m.material.map=ft.clone();m.material.map.needsUpdate=true;m.material.onBeforeCompile=fm.onBeforeCompile;m.material.map.offset.set(.5,.164);m.material.map.repeat.set(.5,.668)}else{fm.map.offset.set(0,.164);fm.map.repeat.set(.5,.668)}}
  K.onFrame(dt=>{fu.uT.value+=dt*(.6+(K.wind?K.wind.strength:.4))});}
 // 캠퍼스용 가로등 깃발(학교 배너)은 부대에 맞지 않아 숨긴다
 scene.traverse(o=>{if(o.name==="street-lamp-flags")o.visible=false});
 K.onFrame(()=>{const P=K.player;if(P&&Math.hypot(P.pos.x-ccx,P.pos.z-ccz)>20)coils(P.pos.x,P.pos.z)});
 // 울타리는 지나갈 수 없다(문 자리 빼고)
 {const old=K.buildingAt;K.buildingAt=(x,z,...args)=>{const hit=old(x,z,...args);if(hit)return hit;
  for(const [side,a,b] of edges){const along=side==="n"||side==="s",d=along?Math.abs(z-a[1]):Math.abs(x-a[0]),t=along?x:z,lo=Math.min(along?a[0]:a[1],along?b[0]:b[1]),hi=Math.max(along?a[0]:a[1],along?b[0]:b[1]);
   if(d<.35&&t>lo-.3&&t<hi+.3&&!inGap(side,x,z)){const r=.35;return {p:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],box:[x-r,z-r,x+r,z+r],top:h(x,z)+2.4,b:{n:"울타리",en:"Fence",h:2.4,fence:true}}}}return null}}
 B.ready=true;
});})();
