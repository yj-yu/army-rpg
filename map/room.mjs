// Entirely fictional recreational room, original design, in local meters.
export const ROOM={
  "id": "barracks",
  "x": -70,
  "z": -95,
  "width": 24,
  "depth": 15,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "height": 4.2,
  "beds": [
    {
      "x": -8.7,
      "z": -4.65,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": -8.7,
      "z": -2.1,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": -8.7,
      "z": 0.45,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": -8.7,
      "z": 3,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": 8.7,
      "z": -4.65,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": 8.7,
      "z": -2.1,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": 8.7,
      "z": 0.45,
      "rx": 1.35,
      "rz": 0.68
    },
    {
      "x": 8.7,
      "z": 3,
      "rx": 1.35,
      "rz": 0.68
    }
  ],
  "lockers": [
    {
      "x": -5.5,
      "z": -6.5,
      "rx": 0.7,
      "rz": 0.53
    },
    {
      "x": -4,
      "z": -6.5,
      "rx": 0.7,
      "rz": 0.53
    },
    {
      "x": -2.5,
      "z": -6.5,
      "rx": 0.7,
      "rz": 0.53
    },
    {
      "x": 2.5,
      "z": -6.5,
      "rx": 0.7,
      "rz": 0.53
    },
    {
      "x": 4,
      "z": -6.5,
      "rx": 0.7,
      "rz": 0.53
    },
    {
      "x": 5.5,
      "z": -6.5,
      "rx": 0.7,
      "rz": 0.53
    }
  ]
};
export function roomInside(x,z){return Math.abs(x-ROOM.x)<ROOM.width/2&&Math.abs(z-ROOM.z)<ROOM.depth/2}
export const PX={
  "id": "px",
  "x": 50,
  "z": -65,
  "width": 14,
  "depth": 10,
  "height": 4.5,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "fixtures": [
    {
      "kind": "shelf",
      "x": -3.5,
      "z": -1.35,
      "rx": 0.67,
      "rz": 1.55
    },
    {
      "kind": "shelf",
      "x": 3.5,
      "z": -1.35,
      "rx": 0.67,
      "rz": 1.55
    },
    {
      "kind": "shelf",
      "x": -3.5,
      "z": 2,
      "rx": 0.67,
      "rz": 1.15
    },
    {
      "kind": "chiller",
      "x": -3.7,
      "z": -3.8,
      "rx": 1.65,
      "rz": 0.65
    },
    {
      "kind": "chiller",
      "x": 2.3,
      "z": -3.8,
      "rx": 1.65,
      "rz": 0.65
    },
    {
      "kind": "counter",
      "x": 4.5,
      "z": 2.2,
      "rx": 1.45,
      "rz": 0.75
    }
  ]
};
export const CANTEEN={
  "id": "canteen",
  "x": -60,
  "z": 55,
  "width": 22,
  "depth": 14,
  "height": 4.5,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "fixtures": [
    {
      "kind": "table",
      "x": -5.3,
      "z": -2.5,
      "rx": 2.35,
      "rz": 1.45
    },
    {
      "kind": "table",
      "x": -5.3,
      "z": 2.5,
      "rx": 2.35,
      "rz": 1.45
    },
    {
      "kind": "table",
      "x": 5.3,
      "z": -2.5,
      "rx": 2.35,
      "rz": 1.45
    },
    {
      "kind": "table",
      "x": 5.3,
      "z": 2.5,
      "rx": 2.35,
      "rz": 1.45
    },
    {
      "kind": "serving",
      "x": -5.5,
      "z": -5.6,
      "rx": 3.7,
      "rz": 0.72
    },
    {
      "kind": "return",
      "x": 5.7,
      "z": -5.6,
      "rx": 2.4,
      "rz": 0.72
    }
  ]
};
export const GYM={
  "id": "gym",
  "x": 72,
  "z": 100,
  "width": 29,
  "depth": 19,
  "height": 5.6,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "fixtures": [
    {
      "kind": "treadmill",
      "x": -10,
      "z": -5.5,
      "rx": 0.85,
      "rz": 1.6
    },
    {
      "kind": "treadmill",
      "x": -6,
      "z": -5.5,
      "rx": 0.85,
      "rz": 1.6
    },
    {
      "kind": "treadmill",
      "x": -10,
      "z": 0,
      "rx": 0.85,
      "rz": 1.6
    },
    {
      "kind": "bike",
      "x": 6,
      "z": -5.5,
      "rx": 0.85,
      "rz": 1.25
    },
    {
      "kind": "bike",
      "x": 10,
      "z": -5.5,
      "rx": 0.85,
      "rz": 1.25
    },
    {
      "kind": "bench",
      "x": -8,
      "z": 5.3,
      "rx": 1.65,
      "rz": 0.8
    },
    {
      "kind": "bench",
      "x": 7,
      "z": 5.3,
      "rx": 1.65,
      "rz": 0.8
    },
    {
      "kind": "rack",
      "x": 10,
      "z": 0,
      "rx": 0.8,
      "rz": 1.6
    }
  ]
};
export const HQ={
  "id": "hq",
  "worldId": "office",
  "x": 100,
  "z": -25,
  "width": 16,
  "depth": 12,
  "height": 4.5,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "doorSide": "south",
  "fixtures": [
    {"kind": "boss_desk", "x": 0, "z": -3.2, "rx": 1.9, "rz": 0.8},
    {"kind": "clerk_desk", "x": -4.6, "z": -0.6, "rx": 1.5, "rz": 0.75},
    {"kind": "clerk_desk", "x": 4.6, "z": -0.6, "rx": 1.5, "rz": 0.75},
    {"kind": "cabinet", "x": -6.2, "z": -4.5, "rx": 0.8, "rz": 0.6},
    {"kind": "cabinet", "x": 6.2, "z": -4.5, "rx": 0.8, "rz": 0.6},
    {"kind": "copier", "x": -6.2, "z": 2.8, "rx": 0.75, "rz": 0.65},
    {"kind": "suggestion_box", "x": 6.3, "z": 3.1, "rx": 0.55, "rz": 0.55}
  ]
};
export const GUARD_POST={
  "id": "guard_post",
  "x": 185,
  "z": -10.5,
  "width": 8,
  "depth": 6,
  "height": 3.8,
  "wallMargin": 0.72,
  "doorHalf": 1.05,
  "doorSide": "south",
  "camDist": 3.3,
  "fixtures": [
    {"kind": "control_desk", "x": -1.35, "z": -1.45, "rx": 1.45, "rz": 0.6},
    {"kind": "switch_rack", "x": 2.25, "z": -1.55, "rx": 0.75, "rz": 0.55},
    {"kind": "guard_locker", "x": -2.65, "z": 0.75, "rx": 0.55, "rz": 0.7}
  ]
};
export const SUPPLY_SHED={
  "id": "supply_shed",
  "worldId": "garage",
  "x": -140,
  "z": 35,
  "width": 20,
  "depth": 14,
  "height": 4.5,
  "wallMargin": 0.85,
  "doorHalf": 1.25,
  "doorSide": "south",
  "fixtures": [
    {"kind": "shovel_rack", "x": -7.4, "z": -4.8, "rx": 1.5, "rz": 0.7},
    {"kind": "salt_pallet", "x": -6.8, "z": 1.6, "rx": 1.7, "rz": 1.2},
    {"kind": "mre_stack", "x": 0, "z": -4.7, "rx": 2.2, "rz": 0.85},
    {"kind": "mre_stack", "x": 6.8, "z": -4.4, "rx": 1.7, "rz": 1.1},
    {"kind": "hideout", "x": 6.8, "z": 2.5, "rx": 1.45, "rz": 1.0}
  ]
};
export const WASHROOM={
  "id": "washroom",
  "worldId": "washhouse",
  "x": -99,
  "z": -61,
  "width": 17,
  "depth": 12,
  "height": 4.0,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "doorSide": "south",
  "fixtures": [
    {"kind": "sink_counter", "x": -5.8, "z": -1.4, "rx": 1.15, "rz": 3.2},
    {"kind": "shower_block", "x": 5.8, "z": -1.6, "rx": 1.35, "rz": 3.0},
    {"kind": "stall_block", "x": 0, "z": -4.4, "rx": 2.8, "rz": 0.75},
    {"kind": "laundry_tub", "x": -5.8, "z": 3.5, "rx": 1.0, "rz": 0.8}
  ]
};
export const AMMO_DEPOT={
  "id": "ammo_depot",
  "worldId": "storage",
  "x": -170,
  "z": 35,
  "width": 16,
  "depth": 12,
  "height": 4.2,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "doorSide": "south",
  "fixtures": [
    {"kind": "ammo_rack", "x": -5.2, "z": -2.8, "rx": 1.5, "rz": 1.3},
    {"kind": "ammo_rack", "x": -5.2, "z": 1.8, "rx": 1.5, "rz": 1.3},
    {"kind": "ammo_rack", "x": 5.2, "z": -2.8, "rx": 1.5, "rz": 1.3},
    {"kind": "ammo_rack", "x": 5.2, "z": 1.8, "rx": 1.5, "rz": 1.3},
    {"kind": "fire_sand", "x": 0, "z": -4.4, "rx": 1.4, "rz": 0.65}
  ]
};
export const PARADE_PODIUM={
  "id": "parade_podium",
  "x": -42,
  "z": 125,
  "width": 8,
  "depth": 10,
  "height": 4.4,
  "wallMargin": 0.65,
  "doorHalf": 2.6,
  "doorSide": "east",
  "camDist": 4.2,
  "fixtures": [
    {"kind": "lectern", "x": -1.75, "z": 0, "rx": 0.65, "rz": 0.8},
    {"kind": "podium_speaker", "x": -2.2, "z": -3.5, "rx": 0.6, "rz": 0.55},
    {"kind": "podium_speaker", "x": -2.2, "z": 3.5, "rx": 0.6, "rz": 0.55}
  ]
};
export const VILLAGE_SHOP={
  "id": "village_shop",
  "worldId": "village-market",
  "x": 575,
  "z": -248,
  "width": 17,
  "depth": 11,
  "height": 4.2,
  "wallMargin": 0.85,
  "doorHalf": 1.15,
  "doorSide": "north",
  "fixtures": [
    {"kind": "shop_counter", "x": 4.8, "z": 2.9, "rx": 2.2, "rz": 0.8},
    {"kind": "shop_shelf", "x": -4.8, "z": -1.2, "rx": 1.6, "rz": 0.7},
    {"kind": "shop_shelf", "x": 4.8, "z": -1.2, "rx": 1.6, "rz": 0.7},
    {"kind": "visit_table", "x": -4.8, "z": 2.5, "rx": 1.5, "rz": 1.0},
    {"kind": "shop_fridge", "x": 0, "z": 3.9, "rx": 1.4, "rz": 0.65}
  ]
};
export const VILLAGE_HALL={
  "id": "village_hall",
  "worldId": "village-hall",
  "x": 627,
  "z": -300,
  "width": 20,
  "depth": 14,
  "height": 4.8,
  "wallMargin": 0.85,
  "doorHalf": 1.2,
  "doorSide": "south",
  "fixtures": [
    {"kind": "low_table", "x": -4.8, "z": -0.4, "rx": 2.0, "rz": 1.35},
    {"kind": "low_table", "x": 4.8, "z": -0.4, "rx": 2.0, "rz": 1.35},
    {"kind": "tv_console", "x": 0, "z": -5.3, "rx": 2.6, "rz": 0.65},
    {"kind": "water_cooler", "x": -7.8, "z": -4.9, "rx": 0.7, "rz": 0.65},
    {"kind": "chief_desk", "x": 7.1, "z": -4.7, "rx": 1.4, "rz": 0.8}
  ]
};
export const ROOMS=[ROOM,PX,CANTEEN,GYM,HQ,GUARD_POST,SUPPLY_SHED,WASHROOM,AMMO_DEPOT,PARADE_PODIUM,VILLAGE_SHOP,VILLAGE_HALL];
export function roomDoorPos(r,offset=0){
  const side=r.doorSide||"south";
  if(side==="north")return {x:r.x,z:r.z-r.depth/2-offset,yaw:0};
  if(side==="east")return {x:r.x+r.width/2+offset,z:r.z,yaw:Math.PI/2};
  if(side==="west")return {x:r.x-r.width/2-offset,z:r.z,yaw:-Math.PI/2};
  return {x:r.x,z:r.z+r.depth/2+offset,yaw:Math.PI};
}
export function roomAt(x,z){return ROOMS.find(r=>Math.abs(x-r.x)<r.width/2&&Math.abs(z-r.z)<r.depth/2)||null}
export function roomBlocked(x,z){
  const r=roomAt(x,z);
  if(!r)return false;
  const a=x-r.x,b=z-r.z,hw=r.width/2,hd=r.depth/2,m=r.wallMargin,dh=r.doorHalf,side=r.doorSide||"south";
  const hitW=a<-hw+m&&!(side==="west"&&Math.abs(b)<=dh);
  const hitE=a>hw-m&&!(side==="east"&&Math.abs(b)<=dh);
  const hitN=b<-hd+m&&!(side==="north"&&Math.abs(a)<=dh);
  const hitS=b>hd-m&&!(side==="south"&&Math.abs(a)<=dh);
  if(hitW||hitE||hitN||hitS)return true;
  return (r.fixtures||[...r.beds,...r.lockers]).some(f=>Math.abs(a-f.x)<f.rx&&Math.abs(b-f.z)<f.rz);
}
