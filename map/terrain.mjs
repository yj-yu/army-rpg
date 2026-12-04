// Original fictional terrain; not derived from geographic data.
export function terrainHeight(x,z){const ridge=(cx,cz,h,sx,sz)=>h*Math.exp(-((x-cx)**2/sx**2+(z-cz)**2/sz**2));return 12+ridge(-760,-680,155,370,330)+ridge(770,-780,115,370,290)+ridge(-900,550,75,250,300)+ridge(950,800,90,260,250)+2*Math.sin(x/130)*Math.cos(z/150);}
