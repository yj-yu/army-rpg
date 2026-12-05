/* 극사실 5단계: 생활관 안 살림살이. 침대 끝에 칼같이 줄 맞춘 군화와 삼선 슬리퍼, 침대 머리맡 벽 고리에 전투모,
   침대마다 이름표, 문 위 벽시계, 거울과 "용모 단정" 표, 소화기, 벽걸이 TV, 생활관 수칙판, 빨래 건조대.
   army-room.js 가 만든 생활관 무리(army-original-walkable-barracks)에 붙인다. 충돌 없는 벽, 침대 둘레에만 둔다.
   재질 둘(정점 색 하나, 글자판 하나). ?real=off 로 끈다. */
(()=>{"use strict";const K=window.KRPG;if(!K||new URLSearchParams(location.search).get("real")==="off")return;
const L=(a,b)=>window.I18N&&I18N.L?I18N.L(a,b):a;
const S=window.ArmyBarracksLife={ready:false,items:0};
K.onBuilt(()=>{const T=K.T,R=window.ArmyRoom&&window.ArmyRoom.ROOM;if(!R)return;
 let tries=0;const go=()=>{const g=K.scene.getObjectByName("army-original-walkable-barracks");if(!g){if(++tries<40)setTimeout(go,250);return}build(g)};go();
 function build(group){
  const p=[],n=[],c=[],sp=[],sn=[],su=[],M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3(),N3=new T.Matrix3(),tv=new T.Vector3();
  function add(geo,x,y,z,col,sx,sy,sz,ry,rx,rz){const g=geo.index?geo.toNonIndexed():geo.clone();M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx||0,ry||0,rz||0)),SC.set(sx,sy,sz));N3.getNormalMatrix(M);const P=g.attributes.position,Nn=g.attributes.normal,C=new T.Color(col);
   for(let i=0;i<P.count;i++){tv.fromBufferAttribute(P,i).applyMatrix4(M);p.push(tv.x,tv.y,tv.z);tv.fromBufferAttribute(Nn,i).applyMatrix3(N3).normalize();n.push(tv.x,tv.y,tv.z);c.push(C.r,C.g,C.b)}g.dispose();S.items++}
  function quad(x,y,z,w,h,ry,uv){const g=new T.PlaneGeometry(w,h);M.compose(V.set(x,y,z),Q.setFromEuler(E.set(0,ry,0)),SC.set(1,1,1));N3.getNormalMatrix(M);const P=g.attributes.position,U=g.attributes.uv,Nn=g.attributes.normal,ix=g.index.array;
   for(const i of ix){tv.fromBufferAttribute(P,i).applyMatrix4(M);sp.push(tv.x,tv.y,tv.z);tv.fromBufferAttribute(Nn,i).applyMatrix3(N3).normalize();sn.push(tv.x,tv.y,tv.z);su.push(uv[0]+U.getX(i)*uv[2],uv[1]+U.getY(i)*uv[3])}g.dispose()}
  const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,10),sph=new T.SphereGeometry(.5,10,6,0,6.283,0,1.6);
  // 글자판 아틀라스
  const cv=document.createElement("canvas");cv.width=1024;cv.height=512;const x=cv.getContext("2d"),F=(s,w)=>`${w||700} ${s}px "Noto Sans KR","Malgun Gothic",sans-serif`;
  // 수칙판 0..512
  x.fillStyle="#f1ecd9";x.fillRect(0,0,512,512);x.fillStyle="#2c3b28";x.fillRect(0,0,512,74);x.fillStyle="#f3eedc";x.font=F(38);x.textAlign="center";x.fillText(L("생활관 수칙","Squad Room Rules"),256,50);
  x.textAlign="left";x.fillStyle="#1d221b";x.font=F(25,600);
  const rules=[L("1. 취침 전 관물대 정리","1. Tidy lockers before bed"),L("2. 모포는 각 잡아 개기","2. Fold blankets with sharp corners"),L("3. 군화와 슬리퍼는 침대 끝에 나란히","3. Boots and slippers lined up at the bed end"),L("4. 불침번 교대는 조용히","4. Change night watch quietly"),L("5. 소등 뒤 휴대폰 반납 시간 지키기","5. Hand in phones on time after lights out"),L("6. 서로 존중, 괴롭힘 없는 생활관","6. Respect each other, no bullying")];
  rules.forEach((r,i)=>{let fs=25;x.font=F(fs,600);while(x.measureText(r).width>470&&fs>14){fs--;x.font=F(fs,600)}x.fillText(r,24,128+i*62)});
  x.strokeStyle="#2c3b28";x.lineWidth=6;x.strokeRect(3,3,506,506);
  // 거울 위 표 512..1024 x 0..128
  x.fillStyle="#2c3b28";x.fillRect(512,0,512,128);x.fillStyle="#f3eedc";x.textAlign="center";x.font=F(54);x.fillText(L("용모 단정","Look sharp"),768,84);
  // 시계판 512..768 x 128..384
  x.fillStyle="#f7f5ee";x.beginPath();x.arc(640,256,120,0,6.283);x.fill();x.strokeStyle="#222";x.lineWidth=10;x.stroke();x.fillStyle="#222";x.font=F(30);for(let i=1;i<=12;i++){const a=i/12*6.283-1.5708;x.fillText(String(i),640+Math.cos(a)*92,266+Math.sin(a)*92)}
  // 이름표 768..1024 x 128..192 (이름 대신 번호)
  x.fillStyle="#fff";x.fillRect(768,128,256,64);x.fillStyle="#111";x.font=F(34);x.fillText(L("이병  ○○○","PVT  ___"),896,172);
  // 거울 768..1024 x 192..448: 흐릿한 회색 반사
  const gr=x.createLinearGradient(768,192,1024,448);gr.addColorStop(0,"#c9d0d2");gr.addColorStop(.5,"#9aa3a6");gr.addColorStop(1,"#d7dcdc");x.fillStyle=gr;x.fillRect(768,192,256,256);x.fillStyle="rgba(255,255,255,.35)";x.beginPath();x.moveTo(800,192);x.lineTo(860,192);x.lineTo(790,448);x.lineTo(768,448);x.fill();
  // TV 화면 512..768 x 384..512: 꺼진 화면
  x.fillStyle="#15181a";x.fillRect(512,384,256,128);x.fillStyle="rgba(255,255,255,.07)";x.fillRect(530,392,90,110);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const U=(px,py,w,h)=>[px/1024,1-(py+h)/512,w/1024,h/512];
  const HW=R.width/2,HD=R.depth/2;
  // 침대마다: 군화 한 켤레(코가 통로 쪽), 슬리퍼, 이름표, 벽 고리와 전투모
  for(const b of R.beds){const s=b.x<0?-1:1,foot=b.x-s*1.2,head=b.x+s*1.2;
   for(const k of [-1,1]){const bz=b.z+k*.12,bx=foot-s*.18;
    add(box,bx,.07,bz,"#1b1b1a",.3,.14,.11);add(box,bx+s*.08,.2,bz,"#1e1e1c",.12,.2,.1);add(box,bx-s*.12,.04,bz,"#2a2622",.08,.08,.115); // 군화 앞코, 목, 굽
    add(box,bx,.015,bz+k*.33,"#2a2d33",.27,.03,.1);for(const o of [-.03,0,.03])add(box,bx-s*.04,.035,bz+k*.33+o,"#e9e9e6",.03,.012,.012,0)} // 삼선 슬리퍼
   quad(foot-s*.02,.5,b.z,.32,.08,s>0?-Math.PI/2:Math.PI/2,U(768,128,256,64));
   const wx=s*(HW-.4);add(box,wx,1.75,b.z,"#6a6a64",.05,.05,.12);add(sph,wx-s*.12,1.68,b.z,"#4f5a3b",.28,.24,.28,0,0,s*.35);add(box,wx-s*.24,1.6,b.z,"#4a5437",.18,.03,.24);
  }
  // 문 쪽 벽(남쪽, z=+HD): 시계, 거울, 용모 단정, 소화기, TV
  const wz=HD-.4;
  quad(0,3.25,wz,.5,.5,Math.PI,U(512,128,256,256));add(cyl,0,3.25,wz+.02,"#222",.54,.03,.54,0,Math.PI/2);
  quad(2.4,1.55,wz,.8,1.3,Math.PI,U(768,192,256,256));add(box,2.4,1.55,wz+.025,"#6b6f68",.9,1.4,.03);quad(2.4,2.35,wz,.9,.22,Math.PI,U(512,0,512,128));
  add(cyl,-2.2,.3,wz-.12,"#b52c22",.18,.55,.18);add(cyl,-2.2,.62,wz-.12,"#222",.06,.1,.06);add(box,-2.2,1.05,wz-.02,"#b52c22",.25,.15,.02);
  add(box,-6,2.4,wz-.03,"#1a1c1e",1.5,.88,.06);quad(-6,2.4,wz-.07,1.38,.78,Math.PI,U(512,384,256,128));
  // 북쪽 벽 수칙판
  quad(-9.2,2.05,-HD+.42,1.4,1.4,0,U(0,0,512,512));add(box,-9.2,2.05,-HD+.39,"#3b3b35",1.5,1.5,.03);
  // 빨래 건조대(통로 끝, 벽 쪽)
  {const bx=-10.6,bz=-6.5;for(const k of [-1,1])add(box,bx,.6,bz+k*.55,"#a7aaa6",.03,1.2,.03);for(let i=0;i<4;i++)add(box,bx,1.18-i*.001,bz,"#b8bbb6",.02,.02,1.1);
   for(let i=0;i<3;i++)add(box,bx,.95,bz-.35+i*.35,i===1?"#c7c3b4":"#4f5a3e",.02,.45,.3)}
  const mk=(P,N,mat,name,extra)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));if(extra)g.setAttribute(extra[0],new T.Float32BufferAttribute(extra[1],extra[2]));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.receiveShadow=true;group.add(m);return m};
  mk(p,n,new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),"army-barracks-life").geometry.setAttribute("color",new T.Float32BufferAttribute(c,3));
  mk(sp,sn,new T.MeshStandardMaterial({map:tex,roughness:.6,side:T.DoubleSide}),"army-barracks-signs",["uv",su,2]);
  // 바닥: 물걸레 자주 미는 데코타일처럼 살짝 반들반들
  group.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.material.color.getHexString()==="acaaa0"){o.material.roughness=.42;o.material.needsUpdate=true}});
  S.ready=true;
 }
});})();
