// Original detailed glTF mesh modeller, no borrowed geometry. Import resulting GLBs into Blender for editing.
export function model(id){
 const mats=[["olive",[.19,.25,.105,1],.55,.72],["dark steel",[.065,.085,.045,1],.6,.67],["edge wear",[.39,.40,.32,1],.75,.52],["shadow",[.028,.034,.023,1],.15,.9],["label",[.70,.70,.57,1],.1,.9]];
 const groups=mats.map(()=>({p:[],n:[]}));
 function tri(m,a,b,c){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-9)throw Error("degenerate");for(const q of [a,b,c]){groups[m].p.push(...q);groups[m].n.push(...n.map(x=>x/l))}}
 function quad(m,a,b,c,d){tri(m,a,b,c);tri(m,a,c,d)}
 // Eight-sided bevelled profile, swept along the vertical axis, with real chamfer faces.
 function bevel(m,x,y,z,w,h,d,r=.012){r=Math.min(r,w/3,d/3);const p=[[-w/2+r,-d/2],[w/2-r,-d/2],[w/2,-d/2+r],[w/2,d/2-r],[w/2-r,d/2],[-w/2+r,d/2],[-w/2,d/2-r],[-w/2,-d/2+r]];const lo=p.map(([a,b])=>[x+a,y-h/2,z+b]),hi=p.map(([a,b])=>[x+a,y+h/2,z+b]);for(let i=0;i<8;i++){let j=(i+1)%8;quad(m,lo[i],hi[i],hi[j],lo[j]);tri(m,[x,y+h/2,z],hi[j],hi[i]);tri(m,[x,y-h/2,z],lo[i],lo[j])}}
 // A folded metal sheet with actual trapezoidal ribs (not a surface texture).
 function folded(m,axis,start,end,bottom,top,plane,amp,pitch,sign=1){const count=Math.ceil((end-start)/pitch),p=[];for(let j=0;j<count;j++){let x=start+(end-start)*j/count,step=(end-start)/count;for(const [t,v] of [[0,0],[.19,0],[.34,amp],[.65,amp],[.81,0]])p.push([x+step*t,plane+sign*v]);}p.push([end,plane]);const at=(u,y,v)=>axis==="x"?[u,y,v]:[v,y,u];for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i];quad(m,at(a,bottom,b),at(c,bottom,d),at(c,top,d),at(a,top,b));}}
 function roof(){const y=2.60;for(let i=0;i<30;i++){const a=-2.9+i*5.8/30,b=-2.9+(i+1)*5.8/30;const p=[[a,y],[a+(b-a)*.18,y],[a+(b-a)*.34,y+.025],[a+(b-a)*.66,y+.025],[a+(b-a)*.82,y],[b,y]];for(let j=1;j<p.length;j++)quad(0,[p[j-1][0],p[j-1][1],-1.12],[p[j][0],p[j][1],-1.12],[p[j][0],p[j][1],1.12],[p[j-1][0],p[j-1][1],1.12]);}}
 function rod(m,x,y,z,r,h){const count=12;for(let i=0;i<count;i++){let a=i*Math.PI*2/count,b=(i+1)*Math.PI*2/count;let p=[x+r*Math.cos(a),y-h/2,z+r*Math.sin(a)],q=[x+r*Math.cos(b),y-h/2,z+r*Math.sin(b)],s=[p[0],y+h/2,p[2]],t=[q[0],y+h/2,q[2]];quad(m,p,s,t,q);tri(m,[x,y+h/2,z],t,s);tri(m,[x,y-h/2,z],p,q)}}
 if(id==="olive_container"){
  bevel(1,0,.11,0,6.04,.22,2.43,.035);bevel(1,0,2.60,0,6.04,.15,2.43,.035);roof();
  for(const sign of [-1,1]){folded(0,"x",-2.88,2.88,.22,2.48,sign*1.13,.065,.28,sign);bevel(1,0,.27,sign*1.16,6.02,.10,.12);bevel(1,0,2.47,sign*1.16,6.02,.12,.12);}
  folded(0,"z",-1.10,1.10,.22,2.48,-2.92,.06,.26,-1);
  for(const x of [-2.97,2.97])for(const z of [-1.16,1.16]){bevel(1,x,1.35,z,.12,2.48,.12);for(const y of [.12,2.61])bevel(2,x,y,z,.17,.18,.17,.02);}
  for(const z of [-.57,.57]){bevel(0,2.94,1.34,z,.065,2.20,1.08,.014);for(let j=0;j<5;j++){bevel(0,2.986,1.34,z-.4+j*.2,.045,2.00,.065,.008)}for(const k of [-.31,.31]){rod(2,3.015,1.35,z+k,.023,2.10);for(const y of [.33,2.36])bevel(1,3.02,y,z+k,.105,.13,.09);}for(const y of [.42,2.22])bevel(1,3.012,y,z+(z<0?-.48:.48),.105,.20,.12);bevel(2,3.065,1.08,z+.15,.06,.07,.22);}
  bevel(3,2.987,1.35,0,.035,2.24,.025);bevel(4,3.008,1.93,.73,.025,.19,.33);
  for(const x of [-2.14,2.14])for(const z of [-1.0,1.0])bevel(1,x,.055,z,.34,.11,.30);
 }else if(id==="olive_locker"){
  // Closed-back two-door cabinet with separately recessed panels and open-looking vent slots.
  bevel(1,0,.055,0,1.18,.11,.56);bevel(0,0,1.07,-.255,1.19,2.03,.055);
  for(const x of [-.572,.572])bevel(0,x,1.07,0,.055,2.03,.56);
  for(const y of [.14,2.07])bevel(0,0,y,0,1.19,.07,.56);
  bevel(1,0,1.08,.245,.035,1.86,.045);
  for(const x of [-.29,.29]){
   bevel(3,x,1.08,.225,.53,1.86,.03);
   // Door is perforated: broad bottom, top band, narrow side rails and slats with gaps.
   bevel(0,x,.79,.276,.53,1.22,.047,.012);bevel(0,x,1.99,.276,.53,.09,.047);
   for(const s of [-1,1])bevel(0,x+s*.225,1.75,.276,.08,.40,.047);
   for(let i=0;i<6;i++)bevel(0,x,1.57+i*.062,.280,.37,.038,.042,.005);
   for(const s of [-1,1])bevel(1,x+s*.23,1.08,.307,.027,1.72,.015);
   for(const y of [.38,1.78])bevel(2,x+(x<0?-.255:.255),y,.31,.045,.10,.035);
   bevel(2,x+(x<0?.16:-.16),1.03,.333,.05,.17,.065);
   bevel(4,x,1.36,.309,.16,.07,.019);
   for(let k=0;k<2;k++)rod(2,x+(x<0?.16:-.16),.99+k*.09,.366,.012,.022);
  }
  for(const x of [-.48,.48])for(const z of [-.2,.2])bevel(1,x,.06,z,.085,.12,.085);
 }else throw Error("unknown model");
 // glTF 2.0 with one indexed-by-material primitive per surface group, normals baked.
 const buffers=[],views=[],accessors=[],primitives=[],bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};let offset=0,triangles=0;
 function add(a,kind){const f=new Float32Array(a);const bytes=new Uint8Array(f.buffer);const bv=views.length;views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962});buffers.push(bytes);offset+=bytes.length;const acc={bufferView:bv,componentType:5126,count:a.length/3,type:"VEC3"};if(kind==="position"){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){let k=i%3;min[k]=Math.min(min[k],f[i]);max[k]=Math.max(max[k],f[i]);bounds.min[k]=Math.min(bounds.min[k],f[i]);bounds.max[k]=Math.max(bounds.max[k],f[i]);}acc.min=min;acc.max=max;}accessors.push(acc);return accessors.length-1}
 for(let m=0;m<groups.length;m++){let g=groups[m];if(!g.p.length)continue;triangles+=g.p.length/9;primitives.push({attributes:{POSITION:add(g.p,"position"),NORMAL:add(g.n,"normal")},material:m,mode:4});}
 const json={asset:{version:"2.0",generator:"Army original mesh modeller"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:id,mesh:0}],meshes:[{name:id,primitives}],materials:mats.map(([name,baseColorFactor,metallicFactor,roughnessFactor])=>({name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor,metallicFactor,roughnessFactor}})),buffers:[{byteLength:offset}],bufferViews:views,accessors};
 const str=JSON.stringify(json),jlen=Math.ceil(str.length/4)*4,len=12+8+jlen+8+offset,bytes=new Uint8Array(len),dv=new DataView(bytes.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,len,true);dv.setUint32(12,jlen,true);dv.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jlen);for(let i=0;i<str.length;i++)bytes[20+i]=str.charCodeAt(i);let bin=20+jlen;dv.setUint32(bin,offset,true);dv.setUint32(bin+4,0x004e4942,true);let cursor=bin+8;for(const data of buffers){bytes.set(data,cursor);cursor+=data.length;}if(cursor!==len||dv.getUint32(8,true)!==bytes.length||triangles<200||bounds.min.some(x=>!Number.isFinite(x)))throw Error("GLB validation");
 return {bytes,triangles,bounds,materials:primitives.length};
}
