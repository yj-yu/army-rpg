import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  createCampGroundTexture,
  createComicToonMaterial,
  createParadeGroundTexture,
  createSignageTexture,
} from '../render/ToonMaterials';
import { applyComicStyleToGLB, createComicMesh } from '../render/OutlineHelper';
import { createBlobShadow } from '../render/LightingSky';
import { CAMP_WORLD_BOUNDS, type ColliderBox } from './Collision';

export interface CampWorldHandle {
  group: THREE.Group;
  colliders: ColliderBox[];
  flagMesh: THREE.Mesh;
  loadedGlbCount: () => number;
  getCatAnchor: () => THREE.Group;
  update(dt: number, elapsed: number): void;
}

export function buildCampWorld(scene: THREE.Scene): CampWorldHandle {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const mixers: THREE.AnimationMixer[] = [];
  let loadedGlbs = 0;

  // --- Ground Plane (~180x180m) ---
  const groundTex = createCampGroundTexture();
  const groundMat = createComicToonMaterial({
    color: 0xffffff,
    map: groundTex,
    rimStrength: 0.05,
    halftoneStrength: 0.08,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.userData.isComicOutline = true;
  group.add(ground);

  // --- Parade Ground (Center 연병장) ---
  const paradeTex = createParadeGroundTexture();
  const paradeMat = createComicToonMaterial({
    color: 0xffffff,
    map: paradeTex,
    rimStrength: 0.04,
    halftoneStrength: 0.06,
  });
  const paradePad = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), paradeMat);
  paradePad.rotation.x = -Math.PI / 2;
  paradePad.position.y = 0.025;
  paradePad.receiveShadow = true;
  paradePad.userData.isComicOutline = true;
  group.add(paradePad);

  // --- Comic Paved Roads connecting all 7 zones ---
  const roadMat = createComicToonMaterial({
    color: 0x677285,
    rimStrength: 0.04,
    halftoneStrength: 0.1,
  });
  const roadStripeMat = createComicToonMaterial({
    color: 0xffdf4d,
    rimStrength: 0.04,
    halftoneStrength: 0,
  });
  const addRoad = (x: number, z: number, w: number, d: number, horizontal: boolean) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.02, z);
    r.receiveShadow = true;
    r.userData.isComicOutline = true;
    group.add(r);

    // Center dashed comic yellow stripes
    const len = horizontal ? w : d;
    const count = Math.max(2, Math.floor(len / 6));
    for (let i = 0; i < count; i++) {
      const offset = -len / 2 + (i + 0.5) * (len / count);
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(horizontal ? 2.6 : 0.35, horizontal ? 0.35 : 2.6),
        roadStripeMat
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(
        horizontal ? x + offset : x,
        0.032,
        horizontal ? z : z + offset
      );
      stripe.userData.isComicOutline = true;
      group.add(stripe);
    }
  };
  addRoad(0, -34, 8, 28, false); // Parade -> HQ
  addRoad(0, 44, 8, 48, false); // Parade -> Guard Post
  addRoad(-32, 0, 26, 7.5, true); // Parade -> Barracks
  addRoad(32, 0, 26, 7.5, true); // Parade -> PX
  addRoad(34, 24, 7, 36, false); // PX -> Canteen
  addRoad(-34, 24, 7, 36, false); // Barracks -> Snow Yard

  // Helper: add AABB collider
  const addBoxCollider = (cx: number, cz: number, w: number, d: number, label: string) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      label,
    });
  };

  // Helper: comic signboard mesh
  const createSignboard = (
    title: string,
    subtitle: string,
    w: number,
    h: number,
    bgColor: string,
    accentColor: string,
    textColor = '#16161d'
  ): THREE.Mesh => {
    const tex = createSignageTexture({
      title,
      subtitle,
      bgColor,
      accentColor,
      textColor,
    });
    const mat = createComicToonMaterial({
      color: 0xffffff,
      map: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.48,
      rimStrength: 0.1,
      halftoneStrength: 0,
    });
    mat.emissiveMap = tex;
    const board = createComicMesh(new THREE.BoxGeometry(w, h, 0.28), mat, {
      thickness: 0.04,
      color: 0x16161d,
    });
    board.castShadow = false;
    return board;
  };

  // Helper: stylized comic building with roof overhang, windows, door, and bold Korean sign
  const createComicBuilding = (cfg: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rotY?: number;
    wallColor: number;
    roofColor: number;
    trimColor: number;
    title: string;
    subtitle: string;
    signBg: string;
    signAccent: string;
    signText?: string;
    label: string;
  }) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(cfg.x, 0, cfg.z);
    if (cfg.rotY) bGroup.rotation.y = cfg.rotY;

    const wallMat = createComicToonMaterial({ color: cfg.wallColor, rimStrength: 0.22 });
    const roofMat = createComicToonMaterial({ color: cfg.roofColor, rimStrength: 0.25 });
    const trimMat = createComicToonMaterial({ color: cfg.trimColor, rimStrength: 0.2 });
    const winMat = createComicToonMaterial({
      color: 0x70d6ff,
      emissive: 0x2885c7,
      emissiveIntensity: 0.28,
      rimStrength: 0.35,
      halftoneStrength: 0,
    });
    const doorMat = createComicToonMaterial({ color: 0x5c3c24 });

    // Main body
    const body = createComicMesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), wallMat, {
      thickness: 0.065,
    });
    body.position.y = cfg.h / 2;
    bGroup.add(body);

    // Base plinth
    const plinth = createComicMesh(
      new THREE.BoxGeometry(cfg.w + 0.5, 0.7, cfg.d + 0.5),
      trimMat,
      { thickness: 0.04 }
    );
    plinth.position.y = 0.35;
    bGroup.add(plinth);

    // Bold pitched/overhanging comic roof
    const roof = createComicMesh(
      new THREE.BoxGeometry(cfg.w + 1.4, 1.1, cfg.d + 1.4),
      roofMat,
      { thickness: 0.075 }
    );
    roof.position.y = cfg.h + 0.55;
    bGroup.add(roof);

    // Roof ridge cap
    const ridge = createComicMesh(
      new THREE.BoxGeometry(cfg.w * 0.72, 0.9, cfg.d * 0.55),
      trimMat,
      { thickness: 0.055 }
    );
    ridge.position.y = cfg.h + 1.45;
    bGroup.add(ridge);

    // Door on +Z front face
    const door = createComicMesh(new THREE.BoxGeometry(2.4, 3.2, 0.28), doorMat, {
      thickness: 0.035,
    });
    door.position.set(0, 1.65, cfg.d / 2 + 0.12);
    bGroup.add(door);

    // Comic windows along front face
    const winCount = Math.max(2, Math.floor(cfg.w / 4.2));
    for (let i = 0; i < winCount; i++) {
      const wx = -cfg.w / 2 + 2.4 + (i * (cfg.w - 4.8)) / Math.max(1, winCount - 1);
      if (Math.abs(wx) < 2.2) continue;
      const win = createComicMesh(new THREE.BoxGeometry(1.9, 1.6, 0.22), winMat, false);
      win.castShadow = false;
      win.position.set(wx, cfg.h * 0.56, cfg.d / 2 + 0.1);
      bGroup.add(win);
    }

    // Giant readable Korean comic signboard mounted above roofline
    const signW = Math.min(cfg.w * 0.9, 10.2);
    const sign = createSignboard(
      cfg.title,
      cfg.subtitle,
      signW,
      3.1,
      cfg.signBg,
      cfg.signAccent,
      cfg.signText ?? '#16161d'
    );
    sign.position.set(0, cfg.h + 2.65, cfg.d / 2 - 0.15);
    bGroup.add(sign);

    group.add(bGroup);

    // Compute world-axis AABB for 0 / ±90° / 180° rotations
    const rot = Math.abs((cfg.rotY ?? 0) % Math.PI);
    const swapped = Math.abs(rot - Math.PI / 2) < 0.25;
    addBoxCollider(
      cfg.x,
      cfg.z,
      (swapped ? cfg.d : cfg.w) + 0.8,
      (swapped ? cfg.w : cfg.d) + 0.8,
      cfg.label
    );
    return bGroup;
  };

  // --- 1. Parade Stand (구령대) on North edge of Parade Ground ---
  const standGroup = new THREE.Group();
  standGroup.position.set(0, 0, -17.5);
  const standBase = createComicMesh(
    new THREE.BoxGeometry(11.5, 1.8, 5.2),
    createComicToonMaterial({ color: 0xe8e2d0 }),
    { thickness: 0.055 }
  );
  standBase.position.y = 0.9;
  standGroup.add(standBase);

  const standCanopy = createComicMesh(
    new THREE.BoxGeometry(12.2, 0.65, 5.8),
    createComicToonMaterial({ color: 0xd93829 }),
    { thickness: 0.06 }
  );
  standCanopy.position.y = 5.4;
  standGroup.add(standCanopy);

  const pillarMat = createComicToonMaterial({ color: 0xffdf4d });
  for (const px of [-5.1, 5.1]) {
    for (const pz of [-2.1, 2.1]) {
      const pillar = createComicMesh(new THREE.CylinderGeometry(0.24, 0.26, 3.6, 8), pillarMat, {
        thickness: 0.03,
      });
      pillar.position.set(px, 3.5, pz);
      standGroup.add(pillar);
    }
  }

  const mainBanner = createSignboard(
    '제404 병맛생활대대',
    '무사고 1,287일 · 각 잡자 90.0°!',
    11.4,
    2.9,
    '#ffdf4d',
    '#d93829',
    '#16161d'
  );
  mainBanner.position.set(0, 6.85, 2.55);
  standGroup.add(mainBanner);
  group.add(standGroup);
  addBoxCollider(0, -17.5, 12, 5.6, 'parade_stand');

  // --- Battalion Flagpole (태극/404 코믹 깃발) ---
  const poleX = 9.5;
  const poleZ = -15.5;
  const pole = createComicMesh(
    new THREE.CylinderGeometry(0.14, 0.2, 11, 10),
    createComicToonMaterial({ color: 0xf4f7fa }),
    { thickness: 0.03 }
  );
  pole.position.set(poleX, 5.5, poleZ);
  group.add(pole);

  const flagTex = createSignageTexture({
    title: '제404',
    subtitle: '충성!',
    bgColor: '#2d8cf0',
    accentColor: '#ffdf4d',
    textColor: '#ffffff',
    width: 256,
    height: 160,
  });
  const flagMesh = createComicMesh(
    new THREE.BoxGeometry(3.4, 2.1, 0.08),
    createComicToonMaterial({ color: 0xffffff, map: flagTex, side: THREE.DoubleSide }),
    { thickness: 0.025 }
  );
  flagMesh.position.set(poleX + 1.8, 9.7, poleZ);
  group.add(flagMesh);
  addBoxCollider(poleX, poleZ, 1.0, 1.0, 'flagpole');

  // --- 2. 생활관 (Barracks - West) ---
  createComicBuilding({
    x: -48,
    z: -4,
    w: 22,
    h: 7.4,
    d: 13,
    rotY: Math.PI / 2,
    wallColor: 0xf4ebd0,
    roofColor: 0x3b6e4c,
    trimColor: 0x628c50,
    title: '생활관',
    subtitle: '각 잡자! 90.0° 칼각 모포',
    signBg: '#8ae86b',
    signAccent: '#2b5e36',
    label: 'barracks_building',
  });

  // --- 3. PX 황금마차 (Golden PX - East) ---
  const pxBuilding = createComicBuilding({
    x: 48,
    z: -6,
    w: 18,
    h: 6.2,
    d: 12,
    rotY: -Math.PI / 2,
    wallColor: 0xfff3b8,
    roofColor: 0xff5a36,
    trimColor: 0xffc933,
    title: 'PX 황금마차',
    subtitle: '냉동·맛스타·건빵 마감 임박!',
    signBg: '#ffdf4d',
    signAccent: '#ff422e',
    label: 'px_building',
  });

  // Colorful striped comic awning on PX front
  for (let i = 0; i < 6; i++) {
    const stripe = createComicMesh(
      new THREE.BoxGeometry(2.5, 0.24, 2.6),
      createComicToonMaterial({ color: i % 2 === 0 ? 0xff422e : 0xffffff }),
      { thickness: 0.025 }
    );
    stripe.position.set(-6.25 + i * 2.5, 3.9, 7.1);
    stripe.rotation.x = 0.24;
    pxBuilding.add(stripe);
  }

  // --- 4. 병영식당 (Canteen - Southeast) ---
  createComicBuilding({
    x: 46,
    z: 44,
    w: 18,
    h: 6.2,
    d: 12,
    rotY: -Math.PI / 2,
    wallColor: 0xe6f8f5,
    roofColor: 0x20a4b8,
    trimColor: 0xff9f1c,
    title: '병영식당',
    subtitle: '오늘 특식: 전설의 군대리아!',
    signBg: '#5ce1e6',
    signAccent: '#ff8a00',
    label: 'canteen_building',
  });

  // --- 5. 행정반 (Battalion HQ - North) ---
  createComicBuilding({
    x: 0,
    z: -54,
    w: 24,
    h: 8.2,
    d: 13,
    rotY: 0,
    wallColor: 0xd98a6c,
    roofColor: 0x324a5e,
    trimColor: 0xffcf40,
    title: '행정반',
    subtitle: '행보관 본부 · 작업은 끝이 없다',
    signBg: '#ff6b4a',
    signAccent: '#ffdf4d',
    signText: '#ffffff',
    label: 'hq_building',
  });

  // --- 6. 제설구역 (Snow Yard - Southwest) ---
  const snowPad = new THREE.Mesh(
    new THREE.CircleGeometry(21, 24),
    createComicToonMaterial({
      color: 0xf4fbff,
      emissive: 0xd9efff,
      emissiveIntensity: 0.16,
      rimStrength: 0.08,
      halftoneStrength: 0.06,
    })
  );
  snowPad.rotation.x = -Math.PI / 2;
  snowPad.position.set(-46, 0.04, 46);
  snowPad.receiveShadow = true;
  snowPad.userData.isComicOutline = true;
  group.add(snowPad);

  // Comic Snowdrifts + Soldier Snowman in 제설구역
  const snowMat = createComicToonMaterial({ color: 0xf2fbff, rimColor: 0x9bd7ff, rimStrength: 0.3 });
  const drifts: Array<[number, number, number]> = [
    [-56, 40, 3.2],
    [-52, 56, 3.8],
    [-36, 56, 2.9],
    [-60, 50, 2.6],
  ];
  for (const [dx, dz, dr] of drifts) {
    const mound = createComicMesh(new THREE.SphereGeometry(dr, 12, 10), snowMat, {
      thickness: 0.045,
    });
    mound.scale.set(1.2, 0.58, 1.0);
    mound.position.set(dx, dr * 0.28, dz);
    group.add(mound);
    addBoxCollider(dx, dz, dr * 1.9, dr * 1.6, 'snowdrift');
  }

  // Cheerful comic snowman wearing an olive patrol cap
  const snowman = new THREE.Group();
  snowman.position.set(-46, 0, 48);
  const smBot = createComicMesh(new THREE.SphereGeometry(1.15, 12, 10), snowMat, { thickness: 0.04 });
  smBot.position.y = 1.05;
  const smMid = createComicMesh(new THREE.SphereGeometry(0.82, 12, 10), snowMat, { thickness: 0.04 });
  smMid.position.y = 2.5;
  const smHead = createComicMesh(new THREE.SphereGeometry(0.62, 12, 10), snowMat, { thickness: 0.035 });
  smHead.position.y = 3.6;
  const smCarrot = createComicMesh(
    new THREE.ConeGeometry(0.14, 0.65, 8),
    createComicToonMaterial({ color: 0xff7b1c }),
    { thickness: 0.02 }
  );
  smCarrot.rotation.x = Math.PI / 2;
  smCarrot.position.set(0, 3.55, 0.72);
  const smCap = createComicMesh(
    new THREE.CylinderGeometry(0.55, 0.58, 0.34, 10),
    createComicToonMaterial({ color: 0x4b7038 }),
    { thickness: 0.03 }
  );
  smCap.position.y = 4.22;
  snowman.add(smBot, smMid, smHead, smCarrot, smCap);
  group.add(snowman);
  addBoxCollider(-46, 48, 2.4, 2.4, 'snowman');

  // Snow Yard Signboard
  const snowSignPost = new THREE.Group();
  snowSignPost.position.set(-34, 0, 32);
  const postL = createComicMesh(
    new THREE.CylinderGeometry(0.16, 0.16, 3.8, 8),
    createComicToonMaterial({ color: 0x6e4f32 }),
    { thickness: 0.025 }
  );
  postL.position.set(-2.3, 1.9, 0);
  const postR = postL.clone();
  postR.position.set(2.3, 1.9, 0);
  const snowSign = createSignboard(
    '제설구역',
    '99% 완료 시 폭설 경보!',
    6.4,
    2.2,
    '#d9f4ff',
    '#2d8cf0',
    '#16161d'
  );
  snowSign.position.set(0, 3.5, 0);
  snowSignPost.add(postL, postR, snowSign);
  snowSignPost.rotation.y = Math.PI / 6;
  group.add(snowSignPost);
  addBoxCollider(-34, 32, 5.2, 1.2, 'snow_sign');

  // --- 7. 위병소 (Guard Post - South) ---
  const guardGroup = new THREE.Group();
  guardGroup.position.set(0, 0, 58);

  const booth = createComicMesh(
    new THREE.BoxGeometry(5.6, 4.4, 4.6),
    createComicToonMaterial({ color: 0xf4f7fa }),
    { thickness: 0.055 }
  );
  booth.position.set(-7.2, 2.2, 0);
  guardGroup.add(booth);

  const boothRoof = createComicMesh(
    new THREE.BoxGeometry(6.4, 0.75, 5.4),
    createComicToonMaterial({ color: 0x2d6a4f }),
    { thickness: 0.05 }
  );
  boothRoof.position.set(-7.2, 4.75, 0);
  guardGroup.add(boothRoof);

  // Watchtower on right side
  const towerLegs = createComicMesh(
    new THREE.BoxGeometry(4.2, 5.5, 4.2),
    createComicToonMaterial({ color: 0x5c7c4a }),
    { thickness: 0.05 }
  );
  towerLegs.position.set(8.2, 2.75, 0);
  guardGroup.add(towerLegs);

  const towerCab = createComicMesh(
    new THREE.BoxGeometry(5.2, 3.2, 5.2),
    createComicToonMaterial({ color: 0xffdf4d }),
    { thickness: 0.055 }
  );
  towerCab.position.set(8.2, 7.0, 0);
  guardGroup.add(towerCab);

  // Red & white comic boom barrier
  for (let i = 0; i < 6; i++) {
    const seg = createComicMesh(
      new THREE.BoxGeometry(1.4, 0.28, 0.28),
      createComicToonMaterial({ color: i % 2 === 0 ? 0xff3b3b : 0xffffff }),
      { thickness: 0.02 }
    );
    seg.position.set(-3.2 + i * 1.4, 1.45, 0);
    guardGroup.add(seg);
  }

  const guardSign = createSignboard(
    '위병소',
    '충성! 암구호: 짬타이거',
    9.2,
    2.6,
    '#ffffff',
    '#d93829',
    '#16161d'
  );
  guardSign.position.set(0, 6.2, 0);
  guardGroup.add(guardSign);
  group.add(guardGroup);
  addBoxCollider(-7.2, 58, 6.2, 5.2, 'guard_booth');
  addBoxCollider(8.2, 58, 5.0, 5.0, 'watchtower');

  // --- 8. 짬타이거 쉼터 (Camp Cat Lounge) near sunny corner of Parade Ground & PX ---
  const catLounge = new THREE.Group();
  catLounge.position.set(20, 0, 14);

  const deck = createComicMesh(
    new THREE.BoxGeometry(7.6, 0.35, 6.2),
    createComicToonMaterial({ color: 0xd99b52 }),
    { thickness: 0.03 }
  );
  deck.position.y = 0.175;
  catLounge.add(deck);

  const catRoof = createComicMesh(
    new THREE.BoxGeometry(6.2, 0.45, 5.0),
    createComicToonMaterial({ color: 0xff85a2 }),
    { thickness: 0.04 }
  );
  catRoof.position.set(0, 3.6, -0.4);
  catRoof.rotation.x = -0.1;
  catLounge.add(catRoof);

  const catPostMat = createComicToonMaterial({ color: 0x8c5930 });
  for (const [cx, cz] of [
    [-2.6, -2.2],
    [2.6, -2.2],
    [-2.6, 1.6],
    [2.6, 1.6],
  ]) {
    const p = createComicMesh(new THREE.CylinderGeometry(0.15, 0.16, 3.4, 8), catPostMat, {
      thickness: 0.025,
    });
    p.position.set(cx, 1.8, cz);
    catLounge.add(p);
  }

  const catSign = createSignboard(
    '짬타이거 쉼터',
    '대대 서열 0위 · 참치캔 상납처',
    6.4,
    2.0,
    '#ffd6e8',
    '#ff5c8a',
    '#16161d'
  );
  catSign.position.set(0, 4.75, 1.8);
  catLounge.add(catSign);

  // Cute comic cat cushion
  const cushion = createComicMesh(
    new THREE.CylinderGeometry(0.95, 1.05, 0.25, 14),
    createComicToonMaterial({ color: 0xffdf4d }),
    { thickness: 0.025 }
  );
  cushion.position.set(0, 0.48, 0.2);
  catLounge.add(cushion);

  // Live cat anchor (occupied by toon-outlined cat.glb + procedural fallback)
  const catAnchor = new THREE.Group();
  catAnchor.position.set(20, 0.62, 14.2);
  catAnchor.add(createBlobShadow(0.62));
  group.add(catAnchor);
  group.add(catLounge);
  addBoxCollider(20, 11.8, 6.2, 1.2, 'cat_lounge_back');

  // --- Stylized Cel-Shaded Cartoon Pine Trees around camp perimeter & corners ---
  const trunkMat = createComicToonMaterial({ color: 0x7d4f2b });
  const leafMats = [
    createComicToonMaterial({ color: 0x2fa84f, rimColor: 0xc2ff7a, rimStrength: 0.35 }),
    createComicToonMaterial({ color: 0x268c44, rimColor: 0x9ef07a, rimStrength: 0.3 }),
    createComicToonMaterial({ color: 0x3ec45d, rimColor: 0xebff94, rimStrength: 0.35 }),
  ];

  const addComicPine = (x: number, z: number, scale = 1.0) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const trunk = createComicMesh(
      new THREE.CylinderGeometry(0.32 * scale, 0.44 * scale, 2.2 * scale, 7),
      trunkMat,
      { thickness: 0.03 }
    );
    trunk.position.y = 1.1 * scale;
    tree.add(trunk);

    const tiers = [
      { y: 2.9, r: 2.15, h: 3.1 },
      { y: 5.0, r: 1.45, h: 2.5 },
    ];
    tiers.forEach((tier, idx) => {
      const cone = createComicMesh(
        new THREE.ConeGeometry(tier.r * scale, tier.h * scale, 7),
        leafMats[idx % leafMats.length],
        { thickness: 0.042 }
      );
      cone.position.y = tier.y * scale;
      tree.add(cone);
    });
    group.add(tree);
    addBoxCollider(x, z, 1.6 * scale, 1.6 * scale, 'pine_tree');
  };

  const treeCoords: Array<[number, number, number]> = [
    [-26, -24, 1.15],
    [26, -24, 1.2],
    [-26, 26, 1.05],
    [28, -28, 1.1],
    [-34, -36, 1.3],
    [34, -36, 1.25],
    [-64, -34, 1.35],
    [-64, 24, 1.2],
    [66, -30, 1.3],
    [66, 22, 1.25],
    [-22, 62, 1.15],
    [22, 62, 1.2],
  ];
  for (const [tx, tz, ts] of treeCoords) {
    addComicPine(tx, tz, ts);
  }

  // --- Comic Perimeter Fence Posts with Yellow/Black Warning Rails ---
  const fencePostMat = createComicToonMaterial({ color: 0x3b4856 });
  const fenceRailMat = createComicToonMaterial({ color: 0xffcf33 });
  const bMin = CAMP_WORLD_BOUNDS.minX + 2;
  const bMax = CAMP_WORLD_BOUNDS.maxX - 2;
  for (let p = bMin; p <= bMax; p += 28) {
    for (const [fx, fz] of [
      [p, bMin],
      [p, bMax],
      [bMin, p],
      [bMax, p],
    ]) {
      const post = createComicMesh(new THREE.BoxGeometry(0.65, 3.2, 0.65), fencePostMat, false);
      post.castShadow = false;
      post.receiveShadow = false;
      post.position.set(fx, 1.6, fz);
      group.add(post);
    }
  }
  const railSides: Array<[number, number, number, number]> = [
    [0, bMin, bMax - bMin, 0.3],
    [0, bMax, bMax - bMin, 0.3],
    [bMin, 0, 0.3, bMax - bMin],
    [bMax, 0, 0.3, bMax - bMin],
  ];
  for (const [rx, rz, rw, rd] of railSides) {
    const rail = createComicMesh(new THREE.BoxGeometry(rw, 0.35, rd), fenceRailMat, false);
    rail.castShadow = false;
    rail.receiveShadow = false;
    rail.position.set(rx, 2.3, rz);
    group.add(rail);
  }

  // --- Comic Barricades & Slogan Pillars around Parade Ground ---
  const addBarricade = (x: number, z: number, rotY = 0) => {
    const bar = new THREE.Group();
    bar.position.set(x, 0, z);
    bar.rotation.y = rotY;
    const board = createComicMesh(
      new THREE.BoxGeometry(2.8, 0.85, 0.32),
      createComicToonMaterial({ color: 0xffdf4d }),
      { thickness: 0.025 }
    );
    board.position.y = 0.88;
    const stripe = createComicMesh(
      new THREE.BoxGeometry(1.1, 0.87, 0.36),
      createComicToonMaterial({ color: 0x16161d }),
      false
    );
    stripe.position.y = 0.88;
    bar.add(board, stripe);
    group.add(bar);
    addBoxCollider(x, z, 2.6, 0.8, 'barricade');
  };
  addBarricade(-16, 18, 0.25);
  addBarricade(15, -16, -0.3);

  // --- Asynchronous Loading of Verified CC0 & Original GLB Assets ---
  // Uses relative `./models/...` so both localhost and `/army-rpg/` GitHub Pages resolve cleanly!
  const loader = new GLTFLoader();

  interface GlbPlacement {
    url: string;
    x: number;
    y: number;
    z: number;
    scale: number;
    rotY?: number;
    parent?: THREE.Object3D;
    collider?: [number, number, string];
    tint?: number;
    animate?: boolean;
  }

  const placements: GlbPlacement[] = [
    // Animated Quaternius CC0 cat (짬타이거)
    {
      url: './models/cc0/lib/cat.glb',
      x: 0,
      y: 0,
      z: 0,
      scale: 2.3,
      rotY: -0.65,
      parent: catAnchor,
      tint: 0xffa63d,
      animate: true,
    },
    // Original olive lockers lined up outside 생활관 for "관물대 각 잡기" inspection
    {
      url: './models/original/olive_locker.glb',
      x: -36,
      y: 0,
      z: -10,
      scale: 1.35,
      rotY: Math.PI / 2,
      collider: [1.6, 1.6, 'olive_locker_1'],
    },
    {
      url: './models/original/olive_locker.glb',
      x: -36,
      y: 0,
      z: -7.5,
      scale: 1.35,
      rotY: Math.PI / 2,
      collider: [1.6, 1.6, 'olive_locker_2'],
    },
    // CC0 Bunk bed showcase outside 생활관 porch
    {
      url: './models/cc0/lib/bed_bunk.glb',
      x: -36,
      y: 0,
      z: 4.5,
      scale: 1.25,
      rotY: Math.PI / 2,
      collider: [2.8, 1.8, 'bed_bunk'],
    },
    // CC0 Desk, chair & bookcase near 행정반 outdoor briefing desk
    {
      url: './models/cc0/lib/desk.glb',
      x: -8.5,
      y: 0,
      z: -39,
      scale: 1.3,
      rotY: 0,
      collider: [2.1, 1.3, 'hq_desk'],
    },
    {
      url: './models/cc0/lib/chair_wood.glb',
      x: -8.5,
      y: 0,
      z: -40.5,
      scale: 1.25,
      rotY: 0,
    },
    {
      url: './models/cc0/lib/bookcase.glb',
      x: -11.5,
      y: 0,
      z: -40.5,
      scale: 1.25,
      rotY: 0.25,
      collider: [1.3, 1.1, 'hq_bookcase'],
    },
    // CC0 Park benches near PX & Cat Lounge
    {
      url: './models/cc0/lib/bench_park.glb',
      x: 34,
      y: 0,
      z: -12,
      scale: 1.35,
      rotY: -Math.PI / 2,
      collider: [1.2, 2.5, 'px_bench_1'],
    },
    {
      url: './models/cc0/lib/bench_park.glb',
      x: 24,
      y: 0,
      z: 18,
      scale: 1.35,
      rotY: 0.4,
      collider: [2.5, 1.2, 'cat_bench'],
    },
    // Original Olive Supply Container near PX
    {
      url: './models/original/olive_container.glb',
      x: 42,
      y: 0,
      z: -22,
      scale: 1.15,
      rotY: 0.15,
      collider: [5.2, 3.0, 'olive_container'],
    },
    // Original Fitness equipment near 제설구역 / 체력단련장
    {
      url: './models/original/fitness_pullup.glb',
      x: -32,
      y: 0,
      z: 22,
      scale: 1.2,
      rotY: Math.PI / 4,
      collider: [2.4, 2.4, 'fitness_pullup'],
    },
    {
      url: './models/original/fitness_parallel.glb',
      x: -26,
      y: 0,
      z: 25,
      scale: 1.2,
      rotY: 0,
      collider: [2.2, 2.2, 'fitness_parallel'],
    },
    {
      url: './models/original/fitness_bench.glb',
      x: -29,
      y: 0,
      z: 28,
      scale: 1.2,
      rotY: 0.3,
      collider: [1.8, 1.4, 'fitness_bench'],
    },
  ];

  // Add colliders synchronously for GLBs so collision never pops in late
  for (const p of placements) {
    if (p.collider) {
      addBoxCollider(p.x, p.z, p.collider[0], p.collider[1], p.collider[2]);
    }
  }

  for (const p of placements) {
    loader.load(
      p.url,
      (gltf) => {
        const model = gltf.scene;
        model.position.set(p.x, p.y, p.z);
        model.scale.setScalar(p.scale);
        if (p.rotY) model.rotation.y = p.rotY;

        applyComicStyleToGLB(model, {
          outlineThickness: p.animate ? 0.015 : 0.022,
          tintColor: p.tint,
        });

        // Ground bottom accurately to y=p.y
        const box = new THREE.Box3().setFromObject(model);
        if (Number.isFinite(box.min.y)) {
          model.position.y += p.y - box.min.y;
        }

        (p.parent ?? group).add(model);
        loadedGlbs += 1;

        if (p.animate && gltf.animations && gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(model);
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
          mixers.push(mixer);
        }
      },
      undefined,
      () => {
        // Fallback procedural comic cat if cat.glb fails unexpectedly
        if (p.animate && p.parent) {
          const fallbackCat = createComicMesh(
            new THREE.BoxGeometry(0.65, 0.5, 0.95),
            createComicToonMaterial({ color: 0xffa63d }),
            { thickness: 0.03 }
          );
          fallbackCat.position.y = 0.25;
          p.parent.add(fallbackCat);
        }
      }
    );
  }

  scene.add(group);

  return {
    group,
    colliders,
    flagMesh,
    loadedGlbCount: () => loadedGlbs,
    getCatAnchor: () => catAnchor,
    update(dt: number, elapsed: number) {
      // Flutter battalion flag
      flagMesh.rotation.y = Math.sin(elapsed * 4.2) * 0.22;
      flagMesh.rotation.z = Math.cos(elapsed * 3.1) * 0.05;

      // Update GLB animation mixers (cat.glb)
      for (const mixer of mixers) {
        mixer.update(dt);
      }

      // Gentle playful bob for 짬타이거
      catAnchor.rotation.y = -0.65 + Math.sin(elapsed * 1.4) * 0.25;
    },
  };
}
