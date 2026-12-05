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
export const ROOMS=[ROOM,PX,CANTEEN,GYM];
export function roomAt(x,z){return ROOMS.find(r=>Math.abs(x-r.x)<r.width/2&&Math.abs(z-r.z)<r.depth/2)||null}
export function roomBlocked(x,z){const r=roomAt(x,z);if(!r)return false;const a=x-r.x,b=z-r.z,hw=r.width/2,hd=r.depth/2;if(Math.abs(a)>hw-r.wallMargin||b< -hd+r.wallMargin||(b>hd-r.wallMargin&&Math.abs(a)>r.doorHalf))return true;return (r.fixtures||[...r.beds,...r.lockers]).some(f=>Math.abs(a-f.x)<f.rx&&Math.abs(b-f.z)<f.rz)}
