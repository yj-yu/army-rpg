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
export function roomBlocked(x,z){const a=x-ROOM.x,b=z-ROOM.z,hw=ROOM.width/2,hd=ROOM.depth/2;if(!roomInside(x,z))return false;if(Math.abs(a)>hw-ROOM.wallMargin||b< -hd+ROOM.wallMargin||(b>hd-ROOM.wallMargin&&Math.abs(a)>ROOM.doorHalf))return true;return [...ROOM.beds,...ROOM.lockers].some(f=>Math.abs(a-f.x)<f.rx&&Math.abs(b-f.z)<f.rz)}
