// Original fictional recreational green belts. No real-site or tactical layout.
export function scenicGroves(D,existing=[],tier="mid",blocked=()=>false){
 const cap=tier==="low"?180:tier==="high"?480:320,spacing=tier==="low"?7:5.8;
 // Fictional recreational forest margins, lakeshore, and civilian village green belts.
 const groves=[[-330,-160,80,55],[-510,-270,110,65],[-650,-480,105,72],[220,205,48,80],[605,215,65,100],[360,440,100,38],[560,420,80,40],[440,0,100,40],[530,-365,95,36],[674,-265,43,90],[492,-235,35,54],[760,-370,75,75],[55,345,85,75]];
 const rnd=(x,z)=>{const a=Math.sin(x*127.1+z*311.7+19.73)*43758.5453;return a-Math.floor(a)};
 const inside=(x,z,p)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])v=!v}return v};
 const dist2=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2};
 const areas=(D.a||[]).filter(a=>/water|track|pitch|parking|stadium|garden/.test(a.t));
 const buildingBoxes=(D.b||[]).map(b=>[Math.min(...b.p.map(p=>p[0]))-3,Math.min(...b.p.map(p=>p[1]))-3,Math.max(...b.p.map(p=>p[0]))+3,Math.max(...b.p.map(p=>p[1]))+3]);
 const roads=(D.r||[]).flatMap(r=>r.p.slice(1).map((p,i)=>[r.p[i],p,/residential|service|primary|secondary|tertiary/.test(r.t)?6.5:4]));
 const cells=new Map(),size=spacing,cell=(x,z)=>[Math.floor(x/size),Math.floor(z/size)],key=(i,j)=>i+":"+j;
 function add(x,z){const [i,j]=cell(x,z),k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push([x,z])}
 for(const t of existing)if(Number.isFinite(t.x)&&Number.isFinite(t.z))add(t.x,t.z);
 function crowded(x,z){const [i,j]=cell(x,z);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const p of cells.get(key(a,b))||[])if((p[0]-x)**2+(p[1]-z)**2<spacing**2)return true;return false}
 const candidates=[];
 for(let g=0;g<groves.length;g++){const [cx,cz,rx,rz]=groves[g];for(let i=-Math.ceil(rx/spacing);i<=Math.ceil(rx/spacing);i++)for(let j=-Math.ceil(rz/spacing);j<=Math.ceil(rz/spacing);j++){const h=rnd(i+g*97,j+g*19),x=cx+(i+(h-.5)*.85)*spacing,z=cz+(j+(rnd(j+g*31,i)-.5)*.85)*spacing,d=((x-cx)/rx)**2+((z-cz)/rz)**2;if(d>1||h<.28+d*.25)continue;candidates.push({x,z,h,g,order:rnd(x*.17,z*.29)})}}
 candidates.sort((a,b)=>a.order-b.order);
 const out=[];
 for(const p of candidates){const {x,z,h,g}=p;if(out.length>=cap)break;const [x0,z0,x1,z1]=D.bounds;if(x<x0+8||x>x1-8||z<z0+8||z>z1-8||crowded(x,z))continue;
 if(buildingBoxes.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]))continue;
 if(areas.some(a=>inside(x,z,a.p)||(a.t==="water"&&a.p.some((q,i)=>dist2(x,z,q,a.p[(i+1)%a.p.length])<9))))continue;
 if(roads.some(([a,b,r])=>dist2(x,z,a,b)<r*r)||blocked(x,z))continue;
 const sp=h<.62?"pine":h<.83?"oak":"maple",s=.58+rnd(z,x)*.85;
 out.push({x,z,s,r:rnd(x,z),sp,grove:g});add(x,z)
 }
 return out;
}
