/* Sleek Tactical Military AAA HUD, Custom Radar Minimap, Cinematic Title Screen,
   Bulletproof Touch Controls, Distance-Clamped NPC Labels & window.__GAME_QA__ Bridge. */
(() => {
  "use strict";

  const QS = new URLSearchParams(location.search);
  const isQA = QS.get("qa") === "1";
  if (isQA && document.documentElement) {
    document.documentElement.dataset.qa = "1";
  }
  const skipTitle =
    QS.get("notitle") === "1" ||
    (!isQA && QS.get("gfx") === "low" && QS.get("weather") === "off");

  const AUDIO_STORAGE_KEY = "army-rpg:audio";
  const AUDIO_KEY = "army.audio.muted";
  const ROUTINE_KEY = "army.routine.v1";

  function getStorage() {
    try {
      if (typeof window !== "undefined" && "localStorage" in window) {
        return window.localStorage || null;
      }
      return typeof localStorage !== "undefined" ? localStorage : null;
    } catch (_) {
      return null;
    }
  }

  function readInitialMuted() {
    const storage = getStorage();
    if (!storage) return false;
    try {
      const canonical = storage.getItem(AUDIO_STORAGE_KEY);
      if (canonical) {
        if (canonical === "true") return true;
        if (canonical === "false") return false;
        const parsed = JSON.parse(canonical);
        if (parsed && typeof parsed === "object" && Object.hasOwn(parsed, "muted") && typeof parsed.muted === "boolean") {
          return parsed.muted;
        }
      }
    } catch (_) {
      // Corrupt JSON or SecurityError in army-rpg:audio: recover cleanly without throwing.
    }
    try {
      const explicit = storage.getItem(AUDIO_KEY);
      if (explicit === "true") return true;
      if (explicit === "false") return false;
      const routine = JSON.parse(storage.getItem(ROUTINE_KEY) || "null");
      if (routine && typeof routine === "object" && Object.hasOwn(routine, "sound") && typeof routine.sound === "boolean") {
        return !routine.sound;
      }
    } catch (_) {}
    return false;
  }

  function readInitialAudioPrefs() {
    const out = { muted: readInitialMuted(), bgmVolume: 0.7, sfxVolume: 0.8 };
    const storage = getStorage();
    if (!storage) return out;
    try {
      const raw = storage.getItem(AUDIO_STORAGE_KEY);
      if (raw && raw.startsWith("{")) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          if (Object.hasOwn(parsed, "bgmVolume") && Number.isFinite(Number(parsed.bgmVolume))) {
            out.bgmVolume = Math.max(0, Math.min(1, Number(parsed.bgmVolume)));
          }
          if (Object.hasOwn(parsed, "sfxVolume") && Number.isFinite(Number(parsed.sfxVolume))) {
            out.sfxVolume = Math.max(0, Math.min(1, Number(parsed.sfxVolume)));
          }
        }
      }
    } catch (_) {}
    return out;
  }

  const initAudio = readInitialAudioPrefs();
  const hudState = {
    ready: false,
    mode: skipTitle ? "play" : "title",
    hp: 100,
    maxHp: 100,
    hpTrail: 100,
    stamina: 100,
    combo: 0,
    onomatopoeiaCount: 0,
    audioUnlocked: false,
    audioMuted: initAudio.muted,
    bgmVolume: initAudio.bgmVolume,
    sfxVolume: initAudio.sfxVolume,
    drawerOpen: false,
    sprintToggled: false,
    moveX: 0,
    moveY: 0,
    stickActive: false,
    titleAngle: 0.45
  };

  // Canonical warp targets using Map to guarantee prototype-key rejection.
  // Keep hq and guard_post outdoors right outside their doorways so warpTo lands outdoors!
  const WARP_ZONES = new Map([
    ["parade_ground", { x: 0, z: 125, yaw: Math.PI }],
    ["field", { x: 0, z: 125, yaw: Math.PI }],
    ["barracks", { x: -70, z: -83, yaw: Math.PI }],
    ["px", { x: 50, z: -56, yaw: Math.PI }],
    ["canteen", { x: -60, z: 66, yaw: Math.PI }],
    ["gym", { x: 72, z: 113, yaw: Math.PI }],
    ["futsal", { x: 119, z: 135, yaw: 0 }],
    ["sports", { x: 119, z: 135, yaw: 0 }],
    ["village", { x: 540, z: -255, yaw: 0.7 }],
    ["lake", { x: 395, z: 78, yaw: 1.1 }],
    ["hq", { x: 100, z: -16.2, yaw: Math.PI }],
    ["office", { x: 100, z: -16.2, yaw: Math.PI }],
    ["guard_post", { x: 185, z: -4.7, yaw: Math.PI }],
    ["booth", { x: 185, z: -4.7, yaw: Math.PI }],
    ["supply_shed", { x: -140, z: 45, yaw: Math.PI }],
    ["washroom", { x: -99, z: -52, yaw: Math.PI }],
    ["ammo_depot", { x: -170, z: 44, yaw: Math.PI }],
    ["parade_podium", { x: -35, z: 125, yaw: -Math.PI / 2 }],
    ["village_shop", { x: 575, z: -256.5, yaw: 0 }],
    ["village_hall", { x: 627, z: -290, yaw: Math.PI }],
    ["snow_yard", { x: 0, z: 0, yaw: 0 }]
  ]);

  const ROOM_META = new Map([
    ["barracks", { ko: "제404 생활관", en: "BARRACKS", hint: "[E] 나가기" }],
    ["px", { ko: "충성클럽 PX", en: "PINE BREEZE PX", hint: "[E] 나가기" }],
    ["canteen", { ko: "병영식당", en: "DINING HALL", hint: "[E] 나가기" }],
    ["gym", { ko: "체력단련실", en: "FITNESS GYM", hint: "[E] 나가기" }],
    ["hq", { ko: "행정반", en: "ADMIN HQ", hint: "[E] 나가기" }],
    ["guard_post", { ko: "위병소", en: "GUARD POST", hint: "[E] 나가기" }],
    ["supply_shed", { ko: "보급창고·제설장비고", en: "SUPPLY SHED", hint: "[E] 나가기" }],
    ["washroom", { ko: "화장실·세면장", en: "WASHROOM", hint: "[E] 나가기" }],
    ["ammo_depot", { ko: "탄약고·보급고", en: "AMMO DEPOT", hint: "[E] 나가기" }],
    ["parade_podium", { ko: "연병장 단상", en: "PARADE PODIUM", hint: "[E] 나가기" }],
    ["village_shop", { ko: "마을 상점·면회실", en: "VILLAGE SHOP", hint: "[E] 나가기" }],
    ["village_hall", { ko: "마을 회관", en: "VILLAGE HALL", hint: "[E] 나가기" }]
  ]);

  const ZONE_LABELS = new Map([
    ["parade_ground", "연병장"],
    ["barracks", "제404 생활관"],
    ["px", "충성클럽 PX"],
    ["canteen", "병영식당"],
    ["gym", "체력단련실"],
    ["futsal", "풋살장"],
    ["village", "부대 밖 마을"],
    ["lake", "산골 저수지"],
    ["hq", "행정반"],
    ["guard_post", "위병소"],
    ["supply_shed", "보급창고"],
    ["washroom", "화장실·세면장"],
    ["ammo_depot", "탄약고"],
    ["parade_podium", "연병장 단상"],
    ["village_shop", "마을 상점"],
    ["village_hall", "마을 회관"],
    ["snow_yard", "부대 중앙로"]
  ]);

  let uiAudioCtx = null;
  function unlockUiAudio() {
    hudState.audioUnlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!uiAudioCtx) uiAudioCtx = new AC();
      if (uiAudioCtx.state === "suspended") {
        Promise.resolve(uiAudioCtx.resume()).catch(() => {});
      }
    } catch (_) {}
  }

  function playUiHover() {
    if (hudState.audioMuted || hudState.sfxVolume <= 0.001) return;
    if (!uiAudioCtx || uiAudioCtx.state !== "running") return;
    try {
      const now = uiAudioCtx.currentTime;
      const osc = uiAudioCtx.createOscillator();
      const gain = uiAudioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.032);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.024 * hudState.sfxVolume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(gain);
      gain.connect(uiAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch (_) {}
  }

  function playUiClick(freq = 660) {
    if (hudState.audioMuted || hudState.sfxVolume <= 0.001) return;
    unlockUiAudio();
    if (!uiAudioCtx) return;
    try {
      const now = uiAudioCtx.currentTime;
      const osc = uiAudioCtx.createOscillator();
      const gain = uiAudioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.06);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06 * hudState.sfxVolume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain);
      gain.connect(uiAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (_) {}
  }

  function playProceduralSfx(kind) {
    if (hudState.audioMuted || hudState.sfxVolume <= 0.001) return;
    unlockUiAudio();
    if (!uiAudioCtx) return;
    try {
      const ac = uiAudioCtx;
      const now = ac.currentTime;
      const volMul = Math.max(0, Math.min(1.25, hudState.sfxVolume));
      const tone = (type, f0, f1, dur, vol, delay = 0) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, now + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + delay + dur);
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(Math.max(0.0002, vol * volMul), now + delay + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      };
      if (kind === "salute") {
        tone("triangle", 520, 780, 0.09, 0.08, 0);
        tone("sine", 780, 1040, 0.08, 0.06, 0.05);
      } else if (kind === "bonk") {
        tone("sawtooth", 240, 68, 0.16, 0.11, 0);
        tone("triangle", 640, 220, 0.1, 0.07, 0.02);
      } else if (kind === "megaphone") {
        tone("sawtooth", 180, 420, 0.14, 0.09, 0);
        tone("square", 320, 110, 0.24, 0.08, 0.06);
      } else if (kind === "splash") {
        tone("sawtooth", 130, 55, 0.35, 0.12, 0);
        tone("triangle", 520, 260, 0.22, 0.08, 0.04);
      } else if (kind === "promote") {
        tone("triangle", 523, 523, 0.11, 0.08, 0);
        tone("triangle", 659, 659, 0.11, 0.08, 0.11);
        tone("triangle", 784, 1046, 0.24, 0.1, 0.22);
      } else if (kind === "use") {
        tone("sine", 440, 660, 0.09, 0.07, 0);
        tone("triangle", 660, 990, 0.12, 0.08, 0.06);
      } else if (kind === "equip") {
        tone("triangle", 360, 540, 0.07, 0.07, 0);
        tone("sine", 720, 880, 0.08, 0.06, 0.04);
      } else if (kind === "warp") {
        tone("sine", 320, 760, 0.18, 0.08, 0);
        tone("triangle", 640, 1120, 0.15, 0.06, 0.07);
      } else if (kind === "type") {
        tone("square", 860, 740, 0.025, 0.025, 0);
      } else {
        playUiClick(640);
      }
    } catch (_) {}
  }

  function isTouchDevice(K) {
    return (
      (navigator.maxTouchPoints || 0) > 0 ||
      Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      Boolean(K && K.mobile)
    );
  }

  function isEffectivelyVisible(obj, scene) {
    if (!obj || !scene) return false;
    for (let p = obj; p; p = p.parent) {
      if (!p.visible) return false;
      if (p === scene) return true;
    }
    return false;
  }

  function countRiggedAvatars(K) {
    if (!K || !K.scene) return 0;
    let count = 0;
    const seen = new Set();
    const inspect = (root) => {
      if (!root || seen.has(root) || !isEffectivelyVisible(root, K.scene)) return;
      let hasRig = false;
      root.traverse((o) => {
        if (
          o.isSkinnedMesh &&
          o.skeleton &&
          Array.isArray(o.skeleton.bones) &&
          o.skeleton.bones.length > 0 &&
          isEffectivelyVisible(o, K.scene)
        ) {
          hasRig = true;
        }
      });
      if (hasRig) {
        seen.add(root);
        count++;
      }
    };

    // Never fall through to K.avatar.model if playerAvatar wrapper exists with visible === false!
    const playerAvatar = K.player?.mesh?.getObjectByName("etaverse-avatar");
    if (playerAvatar) {
      inspect(playerAvatar);
    } else if (K.avatar?.status === "ready" && K.avatar.model) {
      inspect(K.avatar.model);
    }

    if (Array.isArray(K.armyLife?.actors)) {
      for (const a of K.armyLife.actors) {
        const rig = a?.mesh?.getObjectByName("etaverse-avatar");
        if (rig) inspect(rig);
      }
    }
    if (Array.isArray(K.armyInteriors?.npcs)) {
      for (const n of K.armyInteriors.npcs) {
        const rig = n?.mesh?.getObjectByName("etaverse-avatar");
        if (rig) inspect(rig);
      }
    }
    return count;
  }

  function resolveCurrentZone(K, P, room) {
    if (room && room.id) return room.id;
    if (!P || !P.pos) return "snow_yard";
    const x = P.pos.x;
    const z = P.pos.z;
    if (Math.hypot(x - 580, z + 275) < 170) return "village";
    if (Math.hypot(x - 440, z - 250) < 250 || Math.hypot(x - 420, z - 75) < 95) return "lake";
    if (Math.hypot(x - 125, z - 135) < 42) return "futsal";
    if (Math.hypot(x - 0, z - 125) < 55) return "parade_ground";
    if (Math.hypot(x + 70, z + 95) < 28) return "barracks";
    if (Math.hypot(x - 50, z + 65) < 24) return "px";
    if (Math.hypot(x + 60, z - 55) < 28) return "canteen";
    if (Math.hypot(x - 72, z - 100) < 34) return "gym";
    if (Math.hypot(x - 100, z + 25) < 32) return "hq";
    if (Math.hypot(x - 185, z + 5) < 32) return "guard_post";
    if (Math.hypot(x + 140, z - 35) < 26) return "supply_shed";
    if (Math.hypot(x + 99, z + 61) < 24) return "washroom";
    if (Math.hypot(x + 170, z - 35) < 24) return "ammo_depot";
    return "snow_yard";
  }

  let syncInteriorBannerFn = () => {};
  let drawMinimapFn = () => {};
  let updateHeaderFn = () => {};
  let startGameFn = () => {};
  let setAudioMutedFn = () => {};
  let alignHudLanesFn = () => {};

  function getRoomMap() {
    const map = new Map();
    const rooms = window.ArmyRoom?.ROOMS;
    if (Array.isArray(rooms)) {
      for (const r of rooms) {
        if (r && typeof r.id === "string") map.set(r.id, r);
      }
    }
    return map;
  }

  function syncInteriorStates(K, activeRoomId) {
    if (!K) return;
    const entries = [
      ["barracks", K.armyInterior, "army-original-walkable-barracks"],
      ["px", K.armyPX, "army-original-px"],
      ["canteen", K.armyCanteen, "army-original-canteen"],
      ["gym", K.armyGym, "army-original-gym"]
    ];
    for (const [id, state, groupName] of entries) {
      const active = activeRoomId === id;
      if (state) {
        state.active = active;
        if (state.roof) state.roof.visible = !active;
      }
      const grp = K.scene?.getObjectByName(groupName);
      if (grp) {
        grp.traverse((o) => {
          if (o.isPointLight) o.visible = active;
        });
      }
    }
    if (K.armyInteriors && typeof K.armyInteriors.syncAll === "function") {
      K.armyInteriors.syncAll(activeRoomId || null);
    }
    if (K.armyPBR && typeof K.armyPBR.syncInteriorFill === "function") {
      K.armyPBR.syncInteriorFill();
    }
    if (K.renderer && K.renderer.shadowMap) {
      K.renderer.shadowMap.needsUpdate = true;
    }
    syncInteriorBannerFn(activeRoomId || null);
    alignHudLanesFn();
  }

  function snapCameraToPlayer(K, indoorRoom) {
    const P = K?.player;
    const camera = K?.camera;
    if (!P || !camera) return;
    if (indoorRoom) {
      const dist = indoorRoom.camDist || 3.8;
      const pitch = 0.16;
      const hd = Math.cos(pitch) * dist;
      const focusX = P.pos.x - Math.sin(P.cam.yaw) * 2.0;
      const focusY = P.pos.y + 1.45;
      const focusZ = P.pos.z - Math.cos(P.cam.yaw) * 2.0;
      let cx = P.pos.x + Math.sin(P.cam.yaw) * hd;
      let cz = P.pos.z + Math.cos(P.cam.yaw) * hd;
      cx = Math.max(indoorRoom.x - indoorRoom.width / 2 + 0.7, Math.min(indoorRoom.x + indoorRoom.width / 2 - 0.7, cx));
      cz = Math.max(indoorRoom.z - indoorRoom.depth / 2 + 0.7, Math.min(indoorRoom.z + indoorRoom.depth / 2 - 0.7, cz));
      const cy = Math.min(P.pos.y + 2.15, K.hAt(P.pos.x, P.pos.z) + 2.85);
      camera.position.set(cx, cy, cz);
      camera.lookAt(focusX, focusY, focusZ);
    } else {
      const dist = P.cam.dist || (K.mobile ? 12.5 : 10.5);
      const pitch = P.cam.pitch || (K.mobile ? 0.34 : 0.3);
      const hd = Math.cos(pitch) * dist;
      const focusX = P.pos.x;
      const focusY = P.pos.y + 1.5;
      const focusZ = P.pos.z;
      const cx = focusX + Math.sin(P.cam.yaw) * hd;
      const cz = focusZ + Math.cos(P.cam.yaw) * hd;
      const cy = Math.max(focusY + 0.1 + Math.sin(pitch) * dist, K.hAt(cx, cz) + 1.2);
      camera.position.set(cx, cy, cz);
      camera.lookAt(focusX, focusY, focusZ);
    }
  }

  function renderNow() {
    const K = window.__g || window.KRPG;
    if (!K || !K.renderer || !K.scene || !K.camera) return;
    drawMinimapFn();
    if (K.armyPBR && typeof K.armyPBR.renderImmediate === "function") {
      K.armyPBR.renderImmediate(K.scene, K.camera);
    } else {
      K.renderer.render(K.scene, K.camera);
    }
  }

  function warpTo(zoneId) {
    if (typeof zoneId !== "string" || !WARP_ZONES.has(zoneId)) return false;
    const K = window.__g || window.KRPG;
    const P = K?.player;
    if (!K || !P || typeof K.hAt !== "function") return false;
    const target = WARP_ZONES.get(zoneId);
    if (typeof P.clearInput === "function") P.clearInput();
    hudState.moveX = 0;
    hudState.moveY = 0;
    const y = K.hAt(target.x, target.z);
    P.pos.set(target.x, y, target.z);
    P.yaw = target.yaw;
    P.cam.yaw = target.yaw + Math.PI;
    P.cam.dist = K.mobile ? 12.5 : 10.5;
    P.cam.pitch = K.mobile ? 0.34 : 0.3;
    P.speed = 0;
    if (P.mesh) {
      P.mesh.position.copy(P.pos);
      P.mesh.rotation.y = P.yaw;
    }
    const room = window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(target.x, target.z) : null;
    syncInteriorStates(K, room ? room.id : null);
    if (typeof K.followShadow === "function") K.followShadow(P.pos.x, P.pos.z);
    if (hudState.mode !== "title") snapCameraToPlayer(K, room);
    updateHeaderFn();
    drawMinimapFn();
    if (!K.armyPBR?.isSwiftShader) renderNow();
    return true;
  }

  function inwardYawForSide(side) {
    if (side === "north") return 0;
    if (side === "east") return -Math.PI / 2;
    if (side === "west") return Math.PI / 2;
    return Math.PI;
  }

  function enterBuilding(buildingId) {
    const roomMap = getRoomMap();
    if (typeof buildingId !== "string" || !roomMap.has(buildingId)) return false;
    const K = window.__g || window.KRPG;
    const P = K?.player;
    if (!K || !P || typeof K.hAt !== "function") return false;
    const r = roomMap.get(buildingId);
    if (typeof P.clearInput === "function") P.clearInput();
    hudState.moveX = 0;
    hudState.moveY = 0;
    const side = r.doorSide || "south";
    const span = side === "east" || side === "west" ? r.width : r.depth;
    const inset = Math.min(3.5, Math.max(1.75, span * 0.3));
    const dp =
      typeof window.ArmyRoom?.roomDoorPos === "function"
        ? window.ArmyRoom.roomDoorPos(r, -inset)
        : { x: r.x, z: r.z + r.depth / 2 - inset };
    const ix = dp.x;
    const iz = dp.z;
    const iy = K.hAt(ix, iz);
    const inYaw = inwardYawForSide(side);
    P.pos.set(ix, iy, iz);
    P.yaw = inYaw;
    P.cam.yaw = inYaw + Math.PI;
    P.cam.pitch = 0.16;
    P.cam.dist = r.camDist || 3.8;
    P.speed = 0;
    if (P.mesh) {
      P.mesh.position.copy(P.pos);
      P.mesh.rotation.y = P.yaw;
    }
    syncInteriorStates(K, r.id);
    if (typeof K.followShadow === "function") K.followShadow(P.pos.x, P.pos.z);
    if (hudState.mode !== "title") snapCameraToPlayer(K, r);
    updateHeaderFn();
    drawMinimapFn();
    if (!K.armyPBR?.isSwiftShader) renderNow();
    return true;
  }

  function exitBuilding() {
    const K = window.__g || window.KRPG;
    const P = K?.player;
    if (!K || !P || !window.ArmyRoom?.roomAt) return false;
    const r = window.ArmyRoom.roomAt(P.pos.x, P.pos.z);
    if (!r) return false;
    if (typeof P.clearInput === "function") P.clearInput();
    hudState.moveX = 0;
    hudState.moveY = 0;
    const side = r.doorSide || "south";
    const dp =
      typeof window.ArmyRoom?.roomDoorPos === "function"
        ? window.ArmyRoom.roomDoorPos(r, 2.8)
        : { x: r.x, z: r.z + r.depth / 2 + 2.8 };
    const ox = dp.x;
    const oz = dp.z;
    const oy = K.hAt(ox, oz);
    const outYaw = inwardYawForSide(side) + Math.PI;
    P.pos.set(ox, oy, oz);
    P.yaw = outYaw;
    P.cam.yaw = outYaw + Math.PI;
    P.cam.dist = K.mobile ? 12.5 : 10.5;
    P.cam.pitch = K.mobile ? 0.34 : 0.3;
    P.speed = 0;
    if (P.mesh) {
      P.mesh.position.copy(P.pos);
      P.mesh.rotation.y = P.yaw;
    }
    syncInteriorStates(K, null);
    if (typeof K.followShadow === "function") K.followShadow(P.pos.x, P.pos.z);
    if (hudState.mode !== "title") snapCameraToPlayer(K, null);
    updateHeaderFn();
    drawMinimapFn();
    if (!K.armyPBR?.isSwiftShader) renderNow();
    return true;
  }

  function triggerCutscene(id) {
    const K = window.__g || window.KRPG;
    if (!K?.armyCutscene || typeof K.armyCutscene.trigger !== "function") return false;
    return Boolean(K.armyCutscene.trigger(id));
  }

  function startMinigame(_id) {
    // M3–M4 signature mini-games (locker_folding, endless_snow, px_rush, night_guard) are scheduled for Day 3–4.
    // Honest non-fake contract: return false for unimplemented mini-game IDs.
    return false;
  }

  function startBoss(_id) {
    // M5 boss showdown (haengbogwan) is scheduled for Day 5.
    // Honest non-fake contract: return false for unimplemented boss IDs.
    return false;
  }

  function grantProgress(opts) {
    if (!window.ArmyRank || typeof window.ArmyRank.grantProgress !== "function") return false;
    const ok = Boolean(window.ArmyRank.grantProgress(opts));
    if (ok) updateHeaderFn();
    return ok;
  }

  function getQASnapshot() {
    const K = window.__g || window.KRPG;
    const P = K?.player;
    const room = P && window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(P.pos.x, P.pos.z) : null;
    const matAudit =
      K?.armyPBR && typeof K.armyPBR.auditMaterials === "function"
        ? K.armyPBR.auditMaterials()
        : { pbrRealistic: false, celShaded: false, toneMapping: "None" };

    const avatarSettled =
      K?.avatar?.status === "ready" || K?.avatar?.status === "failed";
    const drawCalls = K?.renderer?.info?.render?.calls || 0;
    const worldReady = Boolean(
      K &&
        K.armyInterior?.ready &&
        K.armyPX?.ready &&
        K.armyCanteen?.ready &&
        K.armyGym?.ready &&
        K.armyInteriors?.ready &&
        K.armyLife?.ready &&
        K.armyProps?.ready &&
        K.armyPBR?.ready &&
        hudState.ready &&
        avatarSettled &&
        drawCalls > 0
    );

    const questSnap = K?.armyQuest?.snapshot ? K.armyQuest.snapshot() : null;
    const journeySnap = K?.armyJourney?.snapshot ? K.armyJourney.snapshot() : null;
    const incidentSnap = K?.armyIncidents?.snapshot ? K.armyIncidents.snapshot() : null;
    const futsalSnap = K?.armyFutsal?.snapshot ? K.armyFutsal.snapshot() : null;

    const legacyXp =
      (questSnap?.xp || 0) + (journeySnap?.xp || 0) + (incidentSnap?.xp || 0);
    const xpTotal = window.ArmyRank ? Math.max(window.ArmyRank.getXp(), legacyXp) : legacyXp;
    const rankStr = window.ArmyRank ? window.ArmyRank.getRank() : (window.ArmyRoutine?.rank || "신병");
    const invincible = Boolean(window.ArmyRank?.isInvincible?.());
    const activeCutscene = K?.armyCutscene?.getActive ? K.armyCutscene.getActive() : null;
    const effectiveMode = activeCutscene ? "cutscene" : hudState.mode;
    const comboVal = K?.armySlapstick?.getCombo ? K.armySlapstick.getCombo() : hudState.combo;

    const activeMinigame = window.ArmyRollcall?.active
      ? "rollcall"
      : K?.armyFitness?.round
      ? "gym"
      : futsalSnap && (futsalSnap.phase === "dribble" || futsalSnap.phase === "shot")
      ? "futsal"
      : null;

    const touchEl = document.getElementById("army-touch-controls");
    const mobileVisible = Boolean(
      touchEl &&
        !touchEl.hidden &&
        getComputedStyle(touchEl).display !== "none" &&
        document.getElementById("stick") &&
        !document.getElementById("stick").hidden
    );

    return {
      gameId: "army-rpg",
      ready: worldReady,
      mode: effectiveMode,
      player: {
        x: Number((P?.pos?.x ?? 0).toFixed(3)),
        y: Number((P?.pos?.y ?? 0).toFixed(3)),
        z: Number((P?.pos?.z ?? 0).toFixed(3)),
        hp: Math.round(hudState.hp),
        maxHp: hudState.maxHp,
        stamina: Math.round(hudState.stamina),
        rankOrTitle: rankStr,
        xpOrFame: xpTotal,
        combo: comboVal,
        invincible
      },
      zone: resolveCurrentZone(K, P, room),
      insideBuilding: Boolean(room),
      interior: room ? room.id : null,
      enterableBuildings: Array.isArray(window.ArmyRoom?.ROOMS)
        ? window.ArmyRoom.ROOMS.map((r) => r.id)
        : [],
      activeCutscene,
      activeMinigame,
      minigameScore: futsalSnap?.goals || K?.armyFitness?.last?.score || 0,
      activeBoss: null,
      bossHp: 0,
      questsCompleted: Array.isArray(questSnap?.completed) ? questSnap.completed.slice() : [],
      onomatopoeiaCount: hudState.onomatopoeiaCount,
      audio: {
        unlocked: hudState.audioUnlocked,
        muted: hudState.audioMuted,
        bgmTrack: hudState.audioMuted
          ? "muted"
          : activeCutscene
          ? "cutscene_drama"
          : room
          ? "interior_ambient"
          : "camp_wind_pa"
      },
      render: {
        drawCalls,
        triangles: K?.renderer?.info?.render?.triangles || 0,
        renderer: K?.armyPBR?.rendererString || "WebGLRenderer",
        pbrRealistic: Boolean(matAudit.pbrRealistic),
        celShaded: Boolean(matAudit.celShaded),
        toneMapping: matAudit.toneMapping || "None",
        riggedAvatarCount: countRiggedAvatars(K)
      },
      controls: {
        mobileVisible,
        moveX: Number(hudState.moveX.toFixed(3)),
        moveY: Number(hudState.moveY.toFixed(3))
      }
    };
  }

  // Expose full standardized 9-method bridge immediately on boot.
  window.__GAME_QA__ = {
    getState: getQASnapshot,
    renderNow,
    warpTo,
    enterBuilding,
    exitBuilding,
    triggerCutscene,
    startMinigame,
    startBoss,
    grantProgress
  };

  const K = window.KRPG;
  if (!K) return;

  K.onBuilt(() => {
    const $ = (id) => document.getElementById(id);
    const L = window.I18N && window.I18N.L ? window.I18N.L : (a) => a;
    const P = K.player;
    const hud = $("hud");
    const header = hud ? hud.querySelector("header") : null;
    const canvas = $("view");
    const mini = $("mini");
    const menu = $("menu");
    const stick = $("stick");
    const bAct = $("b-act");
    const bJump = $("b-jump");
    if (!hud || !header || !canvas || !mini || !menu) return;

    /* 1. Standardized data-testid tagging + Dedicated Flicker-Free Tactical Radar Canvas */
    canvas.dataset.testid = "game-canvas";
    hud.dataset.testid = "hud-root";

    // Detach & hide legacy #mini completely so legacy 60Hz/4Hz engine draws NEVER fight our dark tactical radar!
    mini.removeAttribute("data-testid");
    mini.hidden = true;
    mini.setAttribute("aria-hidden", "true");
    mini.style.display = "none";

    // Permanently hide legacy #hint bar from live gameplay HUD (all controls now live in System Menu Tab 5!).
    const legacyHint = $("hint");
    if (legacyHint) {
      legacyHint.hidden = true;
      legacyHint.setAttribute("aria-hidden", "true");
      legacyHint.style.display = "none";
    }

    // Permanently hide legacy #gk-time clock box (time controls now live inside System Menu Tab 6!)
    const legacyClock = $("gk-time");
    if (legacyClock) {
      legacyClock.hidden = true;
      legacyClock.setAttribute("aria-hidden", "true");
      legacyClock.style.display = "none";
    }

    // Create dedicated tactical radar canvas owned 100% exclusively by army-aaa-hud.js
    let radar = $("army-tactical-radar");
    if (!radar) {
      radar = document.createElement("canvas");
      radar.id = "army-tactical-radar";
      radar.width = 176;
      radar.height = 176;
      hud.appendChild(radar);
    }
    radar.dataset.testid = "hud-minimap";
    radar.setAttribute("role", "img");
    radar.setAttribute("aria-label", L("전술 레이더 미니맵", "Tactical radar minimap"));
    radar.title = L("전술 레이더 — 클릭하여 월드맵 열기", "Tactical radar — click to open World Map");
    radar.addEventListener("click", () => {
      if (hudState.mode === "play" && K.armySystem?.openTab) {
        playUiClick(620);
        K.armySystem.openTab("worldmap");
      }
    });

    // Single compact Location · Time subline right underneath the tactical radar
    const radarSub = document.createElement("div");
    radarSub.id = "army-radar-sub";
    const zoneReadout = document.createElement("span");
    zoneReadout.id = "army-zone-readout";
    zoneReadout.textContent = "부대 중앙로 · 08:20";
    radarSub.appendChild(zoneReadout);
    hud.appendChild(radarSub);

    /* 2. Pull mobile camera back for clean character framing */
    if (K.mobile || window.innerWidth < 760) {
      P.cam.dist = 12.5;
      P.cam.pitch = 0.34;
    } else {
      P.cam.dist = 10.5;
      P.cam.pitch = 0.3;
    }

    /* 3. Ultra-Slim Top-Left Status Capsule (Rank + Thin HP/Stamina Bars ONLY — ZERO clutter!) */
    let ddayEl = $("army-dday");
    const hdrRow = document.createElement("div");
    hdrRow.className = "army-hdr-row";
    if (!ddayEl) {
      ddayEl = document.createElement("div");
      ddayEl.id = "army-dday";
      ddayEl.textContent = L("▬ 신병 · D-547", "▬ Recruit · D-547");
    }
    ddayEl.dataset.testid = "hud-rank";
    hdrRow.appendChild(ddayEl);

    const vitals = document.createElement("div");
    vitals.id = "army-vitals";
    vitals.className = "army-vitals";
    vitals.dataset.testid = "hud-hp";
    vitals.innerHTML =
      '<div class="army-bar-row"><span>HP</span><div class="army-bar-track"><div class="army-bar-trail" id="army-hp-trail" style="width:100%"></div><div class="army-bar-fill hp" id="army-hp-fill" style="width:100%"></div></div><span class="army-bar-val" id="army-hp-val">100</span></div>' +
      '<div class="army-bar-row"><span>SP</span><div class="army-bar-track"><div class="army-bar-fill stamina" id="army-st-fill" style="width:100%"></div></div><span class="army-bar-val" id="army-st-val">100%</span></div>';

    header.prepend(hdrRow, vitals);

    const hpFill = $("army-hp-fill");
    const hpTrail = $("army-hp-trail");
    const hpVal = $("army-hp-val");
    const stFill = $("army-st-fill");
    const stVal = $("army-st-val");

    /* 4. Compact 2-Button Utility Bar below Radar Subline ([ESC] 메뉴 + Mute Icon) */
    const utilBar = document.createElement("div");
    utilBar.id = "army-util-bar";
    const audioBtn = document.createElement("button");
    audioBtn.id = "army-btn-audio";
    audioBtn.type = "button";
    audioBtn.dataset.testid = "btn-audio-toggle";
    const menuBtn = document.createElement("button");
    menuBtn.id = "army-btn-menu";
    menuBtn.type = "button";
    menuBtn.dataset.testid = "btn-menu";
    menuBtn.textContent = L("ESC 메뉴", "ESC Menu");
    menuBtn.setAttribute("aria-expanded", "false");
    utilBar.append(audioBtn, menuBtn);
    hud.appendChild(utilBar);

    /* 4b. Context-Only Subtle [E] Interaction Prompt (visible ONLY near a door/NPC!) */
    const contextPrompt = document.createElement("div");
    contextPrompt.id = "army-context-prompt";
    contextPrompt.hidden = true;
    hud.appendChild(contextPrompt);

    menu.dataset.drawerOpen = "false";
    menu.hidden = true;
    function setDrawerOpen(open) {
      const next = Boolean(open);
      hudState.drawerOpen = next;
      menuBtn.setAttribute("aria-expanded", next ? "true" : "false");
      menuBtn.setAttribute("aria-pressed", next ? "true" : "false");
      if (K.armySystem && typeof K.armySystem.setMenuOpen === "function") {
        K.armySystem.setMenuOpen(next);
      } else {
        menu.dataset.drawerOpen = next ? "true" : "false";
        menu.hidden = !next;
      }
    }
    menuBtn.addEventListener("click", () => {
      playUiClick(580);
      const curOpen = K.armySystem?.isOpen ? K.armySystem.isOpen() : hudState.drawerOpen;
      setDrawerOpen(!curOpen);
    });

    // Audio toggle synced with BOTH localStorage keys AND legacy army-routine PA button (0aebf794 + HEAD compatible).
    function findLegacyPaButton() {
      const byId = $("army-pa");
      if (byId) return byId;
      for (const b of menu.querySelectorAll("button")) {
        const t = (b.textContent || "").trim();
        if (t === "📢" || t === "🔇") return b;
      }
      return null;
    }

    function syncAudioButtonUI() {
      audioBtn.textContent = hudState.audioMuted ? "🔇" : "🔊";
      audioBtn.setAttribute("aria-pressed", hudState.audioMuted ? "true" : "false");
      audioBtn.title = hudState.audioMuted
        ? L("소리 켜기 (M)", "Unmute audio (M)")
        : L("음소거 (M)", "Mute audio (M)");
      audioBtn.setAttribute("aria-label", audioBtn.title);
    }

    function persistAudioPrefs() {
      try {
        const storage = getStorage();
        if (storage) {
          storage.setItem(
            AUDIO_STORAGE_KEY,
            JSON.stringify({
              v: 1,
              muted: hudState.audioMuted,
              bgmVolume: Number(hudState.bgmVolume.toFixed(2)),
              sfxVolume: Number(hudState.sfxVolume.toFixed(2))
            })
          );
          storage.setItem(AUDIO_KEY, String(hudState.audioMuted));
          const parsed = JSON.parse(storage.getItem(ROUTINE_KEY) || "{}");
          const cur = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
          cur.sound = !hudState.audioMuted;
          storage.setItem(ROUTINE_KEY, JSON.stringify(cur));
        }
      } catch (_) {}
    }

    function setAudioMuted(muted, announce = false) {
      hudState.audioMuted = Boolean(muted);
      persistAudioPrefs();

      const paBtn = findLegacyPaButton();
      if (paBtn) {
        const legacyMuted = (paBtn.textContent || "").trim() === "🔇";
        if (legacyMuted !== hudState.audioMuted) {
          paBtn.click();
        }
      }
      if (hudState.audioMuted) {
        try {
          if (window.speechSynthesis) window.speechSynthesis.cancel();
        } catch (_) {}
      } else if (announce) {
        unlockUiAudio();
        playUiClick(740);
      }
      syncAudioButtonUI();
    }
    setAudioMutedFn = setAudioMuted;
    setAudioMuted(hudState.audioMuted, false);

    function setAudioVolumes(opts = {}) {
      if (opts && typeof opts === "object") {
        if (Object.hasOwn(opts, "bgmVolume") && Number.isFinite(Number(opts.bgmVolume))) {
          hudState.bgmVolume = Math.max(0, Math.min(1, Number(opts.bgmVolume)));
        }
        if (Object.hasOwn(opts, "sfxVolume") && Number.isFinite(Number(opts.sfxVolume))) {
          hudState.sfxVolume = Math.max(0, Math.min(1, Number(opts.sfxVolume)));
        }
        persistAudioPrefs();
      }
      return { bgmVolume: hudState.bgmVolume, sfxVolume: hudState.sfxVolume, muted: hudState.audioMuted };
    }

    K.armyAudio = {
      isMuted: () => hudState.audioMuted,
      unlock: unlockUiAudio,
      playSfx: playProceduralSfx,
      playUiClick,
      playUiHover,
      setMuted: setAudioMuted,
      setVolumes: setAudioVolumes,
      getVolumes: () => ({ bgmVolume: hudState.bgmVolume, sfxVolume: hudState.sfxVolume, muted: hudState.audioMuted })
    };

    audioBtn.addEventListener("click", () => {
      unlockUiAudio();
      setAudioMuted(!hudState.audioMuted, true);
    });

    /* 5. Clickable Interior Location Banner */
    const interiorBanner = document.createElement("div");
    interiorBanner.id = "army-interior-banner";
    interiorBanner.dataset.testid = "interior-banner";
    interiorBanner.setAttribute("role", "button");
    interiorBanner.setAttribute("tabindex", "0");
    interiorBanner.title = L("클릭하거나 [E]를 눌러 밖으로 나가기", "Click or press [E] to exit");
    interiorBanner.hidden = true;
    interiorBanner.addEventListener("click", () => {
      if (hudState.mode === "play") {
        playUiClick(620);
        exitBuilding();
      }
    });
    interiorBanner.addEventListener("keydown", (e) => {
      if ((e.code === "Enter" || e.code === "Space") && hudState.mode === "play") {
        e.preventDefault();
        playUiClick(620);
        exitBuilding();
      }
    });
    hud.appendChild(interiorBanner);

    let lastBannerRoom = "__init__";
    syncInteriorBannerFn = (roomId) => {
      if (roomId === lastBannerRoom) return;
      lastBannerRoom = roomId;
      if (!roomId || !ROOM_META.has(roomId)) {
        interiorBanner.hidden = true;
        interiorBanner.textContent = "";
        return;
      }
      const meta = ROOM_META.get(roomId);
      interiorBanner.hidden = false;
      interiorBanner.innerHTML =
        '<span class="army-interior-tag">INDOOR</span>' +
        "<span>" + meta.ko + " (" + meta.en + ")</span>" +
        '<span class="army-interior-sub">· ' + meta.hint + "</span>";
      alignHudLanesFn();
    };

    /* 6. Collapsible Quest Tracker */
    const questTracker = document.createElement("div");
    questTracker.id = "army-quest-tracker";
    questTracker.dataset.testid = "hud-quest";
    questTracker.dataset.collapsed = "false";
    questTracker.innerHTML =
      '<div class="army-quest-head"><span>ACTIVE MISSION</span><span id="army-quest-toggle">▾</span></div>' +
      '<div class="army-quest-body" id="army-quest-text">생활관 · PX · 병영식당 · 체력단련실 탐험</div>';
    hud.appendChild(questTracker);

    const questText = $("army-quest-text");
    const questToggle = $("army-quest-toggle");
    questTracker.addEventListener("click", () => {
      const next = questTracker.dataset.collapsed !== "true";
      questTracker.dataset.collapsed = next ? "true" : "false";
      if (questToggle) questToggle.textContent = next ? "▸" : "▾";
      alignHudLanes();
    });

    /* 7. Impact Typography Layer */
    const onoLayer = document.createElement("div");
    onoLayer.id = "army-onomatopoeia-layer";
    onoLayer.dataset.testid = "onomatopoeia-layer";
    document.body.appendChild(onoLayer);

    function spawnCallout(text, variant = "salute") {
      if (!text) return;
      hudState.onomatopoeiaCount++;
      // Keep concurrent callout DOM nodes bounded (<= 12)
      while (onoLayer.children.length >= 12) {
        onoLayer.firstElementChild.remove();
      }
      const el = document.createElement("div");
      el.className = "army-callout-pop army-callout-" + variant;
      el.textContent = text;
      const offsetX = (Math.random() - 0.5) * 18;
      const offsetY = (Math.random() - 0.5) * 10;
      el.style.left = 50 + offsetX + "%";
      el.style.top = 36 + offsetY + "%";
      onoLayer.appendChild(el);
      setTimeout(() => el.remove(), 1850);
    }

    /* 8. Bulletproof Mobile Touch Controls (#army-touch-controls) */
    const touchWrap = document.createElement("div");
    touchWrap.id = "army-touch-controls";
    touchWrap.dataset.testid = "touch-controls";

    const btnAttack = document.createElement("button");
    btnAttack.id = "army-btn-attack";
    btnAttack.type = "button";
    btnAttack.className = "army-touch-btn";
    btnAttack.dataset.testid = "touch-btn-attack";
    btnAttack.textContent = L("경례", "Salute");

    const btnSpecial = document.createElement("button");
    btnSpecial.id = "army-btn-special";
    btnSpecial.type = "button";
    btnSpecial.className = "army-touch-btn";
    btnSpecial.dataset.testid = "touch-btn-special";
    btnSpecial.textContent = L("고함", "Shout");
    btnSpecial.setAttribute("aria-pressed", "false");

    if (stick) {
      stick.dataset.testid = "touch-joystick";
      touchWrap.appendChild(stick);
    }
    if (bAct) {
      bAct.dataset.testid = "touch-btn-interact";
      bAct.textContent = "E";
      touchWrap.appendChild(bAct);
    }
    if (bJump) {
      bJump.dataset.testid = "touch-btn-jump";
      bJump.textContent = L("점프", "Jump");
      touchWrap.appendChild(bJump);
    }
    touchWrap.append(btnAttack, btnSpecial);
    hud.appendChild(touchWrap);

    function syncTouchVisibility() {
      const touch = isTouchDevice(K);
      hud.dataset.touch = touch ? "true" : "false";
      touchWrap.hidden = !touch;
      if (stick) stick.hidden = !touch;
      if (bAct) bAct.hidden = !touch;
      if (bJump) bJump.hidden = !touch;
      if (touch && bJump && !bJump.onclick) {
        bJump.onclick = () => P.cityJump && P.cityJump();
      }
    }
    syncTouchVisibility();
    window.addEventListener("resize", syncTouchVisibility);

    btnAttack.addEventListener("click", () => {
      unlockUiAudio();
      if (K.armySlapstick && typeof K.armySlapstick.attack === "function") {
        if (!K.armySlapstick.attack()) spawnCallout("충성!", "salute");
      } else {
        playUiClick(780);
        spawnCallout("충성!", "salute");
      }
    });
    btnSpecial.addEventListener("click", () => {
      unlockUiAudio();
      if (K.armySlapstick && typeof K.armySlapstick.special === "function") {
        if (!K.armySlapstick.special()) spawnCallout("콰앙!", "shock");
      } else {
        playUiClick(820);
        spawnCallout("콰앙!", "shock");
      }
    });

    /* 9. Live Input Vector Tracking & Zero Post-Release / Blur Drift Guarantee */
    const trackedKeys = new Set();
    let stickVecX = 0;
    let stickVecY = 0;

    function recomputeMoveVector() {
      const kx =
        (trackedKeys.has("KeyD") || trackedKeys.has("ArrowRight") ? 1 : 0) -
        (trackedKeys.has("KeyA") || trackedKeys.has("ArrowLeft") ? 1 : 0);
      const ky =
        (trackedKeys.has("KeyS") || trackedKeys.has("ArrowDown") ? 1 : 0) -
        (trackedKeys.has("KeyW") || trackedKeys.has("ArrowUp") ? 1 : 0);
      hudState.moveX = Math.max(-1, Math.min(1, kx + stickVecX));
      hudState.moveY = Math.max(-1, Math.min(1, ky + stickVecY));
    }

    function updateStickFromPoint(clientX, clientY) {
      if (!stick) return;
      const r = stick.getBoundingClientRect();
      if (!r.width || !r.height) return;
      let x = (clientX - r.left - r.width / 2) / (r.width / 2);
      let y = (clientY - r.top - r.height / 2) / (r.height / 2);
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      stickVecX = x;
      stickVecY = y;
      recomputeMoveVector();
    }

    function hardClearTouchStick() {
      const wasActive = hudState.stickActive || stickVecX !== 0 || stickVecY !== 0;
      hudState.stickActive = false;
      stickVecX = 0;
      stickVecY = 0;
      if (stick && stick.firstElementChild) {
        stick.firstElementChild.style.transform = "";
      }
      if (wasActive && typeof P.clearInput === "function") {
        P.clearInput();
      }
      recomputeMoveVector();
    }

    if (stick) {
      stick.addEventListener("pointerdown", (e) => {
        hudState.stickActive = true;
        updateStickFromPoint(e.clientX, e.clientY);
      });
      stick.addEventListener("pointermove", (e) => {
        if (hudState.stickActive) updateStickFromPoint(e.clientX, e.clientY);
      });
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
        stick.addEventListener(ev, hardClearTouchStick);
      }
      stick.addEventListener(
        "touchstart",
        (e) => {
          const t = e.changedTouches && e.changedTouches[0];
          if (t) {
            hudState.stickActive = true;
            updateStickFromPoint(t.clientX, t.clientY);
          }
        },
        { passive: true }
      );
      stick.addEventListener(
        "touchmove",
        (e) => {
          const t = e.changedTouches && e.changedTouches[0];
          if (t && hudState.stickActive) updateStickFromPoint(t.clientX, t.clientY);
        },
        { passive: true }
      );
      stick.addEventListener("touchend", hardClearTouchStick, { passive: true });
      stick.addEventListener("touchcancel", hardClearTouchStick, { passive: true });
    }

    window.addEventListener(
      "touchend",
      (e) => {
        if (!e.touches || e.touches.length === 0) hardClearTouchStick();
      },
      { passive: true }
    );
    window.addEventListener("touchcancel", hardClearTouchStick, { passive: true });
    window.addEventListener("blur", () => {
      trackedKeys.clear();
      hardClearTouchStick();
      if (typeof P.clearInput === "function") P.clearInput();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        trackedKeys.clear();
        hardClearTouchStick();
      }
    });

    window.addEventListener("keydown", (e) => {
      if (
        e.target &&
        e.target.matches &&
        e.target.matches("input, textarea, select, [contenteditable=true]")
      ) {
        return;
      }
      if (e.code === "KeyM" && !e.repeat && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        unlockUiAudio();
        setAudioMuted(!hudState.audioMuted, hudState.mode !== "title");
        return;
      }
      if (hudState.mode === "title") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          startGameFn();
        }
        return;
      }
      if (hudState.mode === "cutscene" || window.ArmyRank?.isQteActive?.()) {
        return;
      }
      // If 6-Tab System Menu is open, let army-system-menu handle navigation/Esc & suspend WASD cleanly!
      if (K.armySystem?.isOpen?.()) {
        if (e.code === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setDrawerOpen(false);
        }
        return;
      }
      if (e.code === "KeyJ" && !e.repeat && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        unlockUiAudio();
        if (K.armySlapstick?.attack) K.armySlapstick.attack();
        else spawnCallout("충성!", "salute");
        return;
      }
      if (e.code === "KeyK" && !e.repeat && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        unlockUiAudio();
        if (K.armySlapstick?.special) K.armySlapstick.special();
        else spawnCallout("콰앙!", "shock");
        return;
      }
      if (e.code === "Escape" && !e.repeat && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        if ($("card") && !$("card").hidden) {
          $("card").hidden = true;
        } else {
          playUiClick(580);
          setDrawerOpen(true);
        }
        return;
      }
      trackedKeys.add(e.code);
      recomputeMoveVector();
    });

    const MOVE_KEYS = new Set([
      "KeyW", "KeyA", "KeyS", "KeyD",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"
    ]);
    window.addEventListener("keyup", (e) => {
      const wasMoveKey = MOVE_KEYS.has(e.code);
      trackedKeys.delete(e.code);
      recomputeMoveVector();
      if (wasMoveKey && hudState.moveX === 0 && hudState.moveY === 0 && !hudState.stickActive) {
        if (typeof P.clearInput === "function") P.clearInput();
        P.speed = 0;
      }
    });

    /* 10. Non-Overlapping Mobile/Desktop/Tablet/Landscape Lane Alignment */
    function alignHudLanes() {
      const hRect = header.getBoundingClientRect();
      if (hRect.bottom <= 0) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isNarrow = vw <= 760;

      // Ultra-compact 1-line quest pill sits cleanly right below top-left status capsule on ALL viewports!
      const questTop = Math.ceil(hRect.bottom) + 6;
      questTracker.style.top = questTop + "px";
      questTracker.style.setProperty("--army-quest-top", questTop + "px");
      const qRect = questTracker.getBoundingClientRect();
      const laneTop = Math.ceil(Math.max(hRect.bottom, qRect.bottom)) + 8;

      const toasts = $("toasts");
      const card = $("card");
      if (toasts) toasts.style.top = laneTop + "px";
      if (card) {
        card.style.top = laneTop + "px";
        card.style.setProperty("--army-card-top", laneTop + "px");
      }

      // Dynamically position #army-interior-banner with 0px overlap across 1280x720, 768x1024, 390x844, 844x390!
      const mRect = radar.getBoundingClientRect();
      const gapLeft = Math.ceil(Math.max(hRect.right, qRect.right)) + 10;
      const gapRight = Math.floor(mRect.left) - 10;
      const midGapW = gapRight - gapLeft;
      if (midGapW >= 220 && !isNarrow) {
        interiorBanner.style.top = "14px";
        interiorBanner.style.left = Math.round(gapLeft + midGapW / 2) + "px";
        interiorBanner.style.transform = "translateX(-50%)";
        interiorBanner.style.maxWidth = Math.min(400, midGapW) + "px";
      } else {
        const utilRect = utilBar.getBoundingClientRect();
        const safeTop = Math.ceil(Math.max(hRect.bottom, qRect.bottom, utilRect.bottom)) + 8;
        const clampedTop = Math.min(safeTop, Math.max(8, vh - 220));
        interiorBanner.style.top = clampedTop + "px";
        interiorBanner.style.left = "50%";
        interiorBanner.style.transform = "translateX(-50%)";
        interiorBanner.style.maxWidth = Math.max(180, vw - 20) + "px";
      }

      // Keep bottom-center #army-hotbar strictly non-overlapping with touch controls!
      const hotbar = $("army-hotbar");
      if (hotbar && !hotbar.hidden) {
        const touchOn = hud.dataset.touch === "true";
        if (isNarrow && touchOn) {
          hotbar.style.bottom = "164px";
          hotbar.style.left = "50%";
          hotbar.style.transform = "translateX(-50%)";
        } else if (vh <= 460) {
          hotbar.style.bottom = "8px";
          hotbar.style.left = "50%";
          hotbar.style.transform = "translateX(-50%)";
        } else {
          hotbar.style.bottom = "12px";
          hotbar.style.left = "50%";
          hotbar.style.transform = "translateX(-50%)";
        }
      }
    }
    alignHudLanesFn = alignHudLanes;
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(alignHudLanes).observe(header);
      new ResizeObserver(alignHudLanes).observe(questTracker);
      new ResizeObserver(alignHudLanes).observe(radar);
    }
    window.addEventListener("resize", alignHudLanes);

    /* 11. Cinematic Live-Camera Title Screen Overlay */
    const titleEl = document.createElement("section");
    titleEl.id = "army-title-screen";
    titleEl.dataset.testid = "title-screen";
    titleEl.setAttribute("aria-label", L("군대 RPG 타이틀", "Army RPG Title"));
    titleEl.innerHTML =
      '<div class="army-title-top">' +
      '  <div class="army-title-unit">ROK 404TH LIFE BATTALION · 제404 생활대대</div>' +
      "</div>" +
      '<div class="army-title-main">' +
      '  <div class="army-title-kicker">PHOTOREALISTIC 3D OPEN-WORLD MILITARY COMEDY RPG</div>' +
      '  <h1 class="army-title-heading">군대 RPG<br>제404 생활대대</h1>' +
      '  <p class="army-title-sub">실사 PBR 3D 병영과 산골 마을의 12개 건물·공간을 모두 드나들며 용과 같이 스타일 코믹 컷신, 물리 슬랩스틱, 신병→말년병장 승급을 체험하세요.</p>' +
      '  <div class="army-title-chips">' +
      '    <span class="army-title-chip">실사 PBR 3D · 리깅 GLB 병사</span>' +
      '    <span class="army-title-chip">12개 전 건물 100% 실내 진입</span>' +
      '    <span class="army-title-chip">코믹 컷신 · 슬랩스틱 · 5단계 계급</span>' +
      "  </div>" +
      '  <div class="army-title-actions">' +
      '    <button id="army-btn-start" type="button" data-testid="btn-start">작전 개시 · START</button>' +
      '    <span class="army-title-hint">Enter 또는 Space로 바로 시작</span>' +
      "  </div>" +
      "</div>" +
      '<div class="army-title-foot">' +
      "  <span>[1~4] 퀵슬롯 · [ESC] 6-탭 온라인 시스템 메뉴 · [WASD/J/K/E] 조작 (상세 안내: 메뉴 → 조작법)</span>" +
      "  <span>가상 병영 · Fictional Camp</span>" +
      "</div>";
    document.body.appendChild(titleEl);

    const startBtn = $("army-btn-start");
    startGameFn = () => {
      if (hudState.mode === "play") return;
      unlockUiAudio();
      playUiClick(680);
      hudState.mode = "play";
      titleEl.hidden = true;
      hud.hidden = false;
      if (typeof P.clearInput === "function") P.clearInput();
      P.cam.yaw = P.yaw + Math.PI;
      P.cam.dist = K.mobile || window.innerWidth < 760 ? 12.5 : 10.5;
      P.cam.pitch = K.mobile || window.innerWidth < 760 ? 0.34 : 0.3;
      const room = window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(P.pos.x, P.pos.z) : null;
      snapCameraToPlayer(K, room);
      alignHudLanes();
      spawnCallout("충성!", "salute");
      drawMinimapFn();
      if (!K.armyPBR?.isSwiftShader) renderNow();
    };
    startBtn.addEventListener("click", startGameFn);

    if (skipTitle) {
      titleEl.hidden = true;
      hudState.mode = "play";
    } else {
      titleEl.hidden = false;
      hudState.mode = "title";
      // Keep HUD hidden while title screen is active; city-main.js unhides #hud right after onBuilt.
      requestAnimationFrame(() => {
        if (hudState.mode === "title") hud.hidden = true;
      });
    }

    /* 12. Dedicated Zero-Flicker Dark Tactical Radar Minimap (#army-tactical-radar — 100% exclusive owner!) */
    const miniCtx = radar.getContext("2d");
    function drawTacticalMinimap() {
      if (!miniCtx || !P || !K.D) return;
      const w = radar.width;
      const h = radar.height;
      const cx = w / 2;
      const cy = h / 2;
      const px = P.pos.x;
      const pz = P.pos.z;
      const scale = 0.44;
      const xy = (pt) => [(pt[0] - px) * scale + cx, (pt[1] - pz) * scale + cy];

      // Dark obsidian tactical canvas (100% exclusive writer — zero legacy overwrites!)
      const bgGrad = miniCtx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.72);
      bgGrad.addColorStop(0, "#152126");
      bgGrad.addColorStop(1, "#0b1115");
      miniCtx.fillStyle = bgGrad;
      miniCtx.fillRect(0, 0, w, h);

      // Subtle tactical world grid (every 40m)
      miniCtx.strokeStyle = "rgba(164, 188, 162, 0.08)";
      miniCtx.lineWidth = 1;
      const step = 40 * scale;
      const ox = ((-px * scale) % step + step) % step;
      const oz = ((-pz * scale) % step + step) % step;
      miniCtx.beginPath();
      for (let gx = ox; gx < w; gx += step) {
        miniCtx.moveTo(gx, 0);
        miniCtx.lineTo(gx, h);
      }
      for (let gz = oz; gz < h; gz += step) {
        miniCtx.moveTo(0, gz);
        miniCtx.lineTo(w, gz);
      }
      miniCtx.stroke();

      // Natural areas (forests, pitches, lake, river)
      const areaFill = {
        forest: "rgba(38, 58, 42, 0.65)",
        wood: "rgba(38, 58, 42, 0.65)",
        park: "rgba(44, 62, 45, 0.55)",
        pitch: "rgba(96, 86, 62, 0.48)",
        track: "rgba(96, 86, 62, 0.48)",
        water: "rgba(36, 84, 114, 0.85)"
      };
      for (const a of K.D.a || []) {
        const col = areaFill[a.t];
        if (!col || !a.p || a.p.length < 3) continue;
        miniCtx.fillStyle = col;
        miniCtx.beginPath();
        a.p.forEach((pt, i) => {
          const [u, v] = xy(pt);
          i ? miniCtx.lineTo(u, v) : miniCtx.moveTo(u, v);
        });
        miniCtx.closePath();
        miniCtx.fill();
        if (a.t === "water") {
          miniCtx.strokeStyle = "rgba(96, 158, 196, 0.5)";
          miniCtx.lineWidth = 1;
          miniCtx.stroke();
        }
      }

      // ALL roads, footpaths & waterways (independent of road_profile)
      miniCtx.lineCap = "round";
      miniCtx.lineJoin = "round";
      for (const r of K.D.r || []) {
        if (!r.p || r.p.length < 2) continue;
        if (r.t === "waterway") {
          miniCtx.strokeStyle = "rgba(56, 118, 154, 0.85)";
          miniCtx.lineWidth = 3.2;
        } else if (r.t === "residential" || r.t === "service") {
          miniCtx.strokeStyle = "#626d72";
          miniCtx.lineWidth = r.t === "residential" ? 3.2 : 2.4;
        } else {
          miniCtx.strokeStyle = "#8a7e63";
          miniCtx.lineWidth = 1.6;
        }
        miniCtx.beginPath();
        r.p.forEach((pt, i) => {
          const [u, v] = xy(pt);
          i ? miniCtx.lineTo(u, v) : miniCtx.moveTo(u, v);
        });
        miniCtx.stroke();
      }

      // Non-interior buildings from K.D.b in tactical slate
      for (const b of K.D.b || []) {
        if (!b.p || b.p.length < 3 || b.armyInterior) continue;
        miniCtx.fillStyle = "#323f46";
        miniCtx.strokeStyle = "#566872";
        miniCtx.lineWidth = 0.9;
        miniCtx.beginPath();
        b.p.forEach((pt, i) => {
          const [u, v] = xy(pt);
          i ? miniCtx.lineTo(u, v) : miniCtx.moveTo(u, v);
        });
        miniCtx.closePath();
        miniCtx.fill();
        miniCtx.stroke();
      }

      // ALL 12 enterable canonical rooms directly from window.ArmyRoom.ROOMS with directional gold doorway dots!
      const activeRoom = window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(px, pz) : null;
      for (const r of window.ArmyRoom?.ROOMS || []) {
        const isHere = activeRoom && activeRoom.id === r.id;
        const pts = [
          [r.x - r.width / 2, r.z - r.depth / 2],
          [r.x + r.width / 2, r.z - r.depth / 2],
          [r.x + r.width / 2, r.z + r.depth / 2],
          [r.x - r.width / 2, r.z + r.depth / 2]
        ];
        miniCtx.fillStyle = isHere ? "#62a65a" : "#4b6b42";
        miniCtx.strokeStyle = isHere ? "#ffe184" : "#d8b25c";
        miniCtx.lineWidth = isHere ? 1.8 : 1.3;
        miniCtx.beginPath();
        pts.forEach((pt, i) => {
          const [u, v] = xy(pt);
          i ? miniCtx.lineTo(u, v) : miniCtx.moveTo(u, v);
        });
        miniCtx.closePath();
        miniCtx.fill();
        miniCtx.stroke();

        const dp =
          typeof window.ArmyRoom?.roomDoorPos === "function"
            ? window.ArmyRoom.roomDoorPos(r, 0)
            : { x: r.x, z: r.z + r.depth / 2 };
        const [du, dv] = xy([dp.x, dp.z]);
        if (du > 3 && du < w - 3 && dv > 3 && dv < h - 3) {
          miniCtx.fillStyle = "#f2cb6e";
          miniCtx.beginPath();
          miniCtx.arc(du, dv, 2.5, 0, Math.PI * 2);
          miniCtx.fill();
        }
      }

      // Uncollected relic pings
      if (Array.isArray(K.armyJourney?.markers)) {
        miniCtx.fillStyle = "rgba(240, 200, 96, 0.75)";
        for (const m of K.armyJourney.markers) {
          if (!m.mesh || !m.mesh.visible) continue;
          const [u, v] = xy([m.mesh.position.x, m.mesh.position.z]);
          if (u > 4 && u < w - 4 && v > 4 && v < h - 4) {
            miniCtx.fillRect(u - 1.5, v - 1.5, 3, 3);
          }
        }
      }

      // Live NPC markers (camp actors + 5 interior NPCs)
      const npcList = [];
      if (Array.isArray(K.armyLife?.actors)) npcList.push(...K.armyLife.actors);
      if (Array.isArray(K.armyInteriors?.npcs)) npcList.push(...K.armyInteriors.npcs);
      for (const a of npcList) {
        if (!a?.mesh?.visible) continue;
        const [u, v] = xy([a.mesh.position.x, a.mesh.position.z]);
        if (u > 4 && u < w - 4 && v > 4 && v < h - 4) {
          miniCtx.fillStyle = "#0b1115";
          miniCtx.beginPath();
          miniCtx.arc(u, v, 3.6, 0, Math.PI * 2);
          miniCtx.fill();
          miniCtx.fillStyle = "#f0be5b";
          miniCtx.beginPath();
          miniCtx.arc(u, v, 2.3, 0, Math.PI * 2);
          miniCtx.fill();
        }
      }

      // Tracked objective waypoint beacon on radar (pin if in range, edge arrow if off-radar)
      const tracked = K.armySystem?.getTrackedObjective?.();
      if (tracked && Number.isFinite(tracked.x) && Number.isFinite(tracked.z)) {
        const [wu, wv] = xy([tracked.x, tracked.z]);
        const dx = wu - cx;
        const dy = wv - cy;
        const distPx = Math.hypot(dx, dy);
        const edgeR = w * 0.42;
        if (distPx <= edgeR) {
          miniCtx.strokeStyle = "#4fe3c1";
          miniCtx.lineWidth = 1.8;
          miniCtx.beginPath();
          miniCtx.arc(wu, wv, 6, 0, Math.PI * 2);
          miniCtx.stroke();
          miniCtx.fillStyle = "#ffe284";
          miniCtx.beginPath();
          miniCtx.arc(wu, wv, 3, 0, Math.PI * 2);
          miniCtx.fill();
        } else if (distPx > 1) {
          const ang = Math.atan2(dy, dx);
          const ex = cx + Math.cos(ang) * edgeR;
          const ey = cy + Math.sin(ang) * edgeR;
          miniCtx.save();
          miniCtx.translate(ex, ey);
          miniCtx.rotate(ang);
          miniCtx.fillStyle = "#4fe3c1";
          miniCtx.strokeStyle = "#0b1115";
          miniCtx.lineWidth = 1.2;
          miniCtx.beginPath();
          miniCtx.moveTo(6, 0);
          miniCtx.lineTo(-4, -4);
          miniCtx.lineTo(-2, 0);
          miniCtx.lineTo(-4, 4);
          miniCtx.closePath();
          miniCtx.fill();
          miniCtx.stroke();
          miniCtx.restore();
        }
      }

      // Radar concentric rings
      miniCtx.strokeStyle = "rgba(186, 198, 170, 0.16)";
      miniCtx.lineWidth = 1;
      for (const ratio of [0.24, 0.44]) {
        miniCtx.beginPath();
        miniCtx.arc(cx, cy, w * ratio, 0, Math.PI * 2);
        miniCtx.stroke();
      }

      // Player heading scan cone & directional chevron
      miniCtx.save();
      miniCtx.translate(cx, cy);
      miniCtx.rotate(-P.yaw + Math.PI);
      miniCtx.fillStyle = "rgba(216, 178, 92, 0.22)";
      miniCtx.beginPath();
      miniCtx.moveTo(0, 0);
      miniCtx.arc(0, 0, 24, -Math.PI * 0.72, -Math.PI * 0.28);
      miniCtx.closePath();
      miniCtx.fill();

      miniCtx.fillStyle = "#f3ce74";
      miniCtx.strokeStyle = "#0e1519";
      miniCtx.lineWidth = 1.4;
      miniCtx.beginPath();
      miniCtx.moveTo(0, -8);
      miniCtx.lineTo(-5.5, 5.5);
      miniCtx.lineTo(0, 2.5);
      miniCtx.lineTo(5.5, 5.5);
      miniCtx.closePath();
      miniCtx.fill();
      miniCtx.stroke();
      miniCtx.restore();

      // Compass ticks
      miniCtx.font = "700 10px system-ui, sans-serif";
      miniCtx.textAlign = "center";
      miniCtx.textBaseline = "middle";
      miniCtx.fillStyle = "#d8b25c";
      miniCtx.fillText("N", cx, 10);
      miniCtx.fillStyle = "rgba(186, 198, 170, 0.65)";
      miniCtx.fillText("S", cx, h - 10);
      miniCtx.fillText("W", 10, cy);
      miniCtx.fillText("E", w - 10, cy);
    }
    drawMinimapFn = drawTacticalMinimap;

    /* 13. Distance-Clamped Non-Clipping NPC World Sprites */
    const spritePos = new K.T.Vector3();
    function updateNpcNameplates() {
      const camPos = K.camera?.position;
      if (!camPos) return;
      const allActors = [];
      if (Array.isArray(K.armyLife?.actors)) allActors.push(...K.armyLife.actors);
      if (Array.isArray(K.armyInteriors?.npcs)) allActors.push(...K.armyInteriors.npcs);
      for (const a of allActors) {
        if (!a?.mesh) continue;
        for (const ch of a.mesh.children) {
          if (!ch.isSprite) continue;
          ch.getWorldPosition(spritePos);
          const d = camPos.distanceTo(spritePos);
          if (d < 1.8 || d > 38) {
            ch.visible = false;
            continue;
          }
          ch.visible = true;
          const isSocial = ch.name === "army-social-line";
          const s = Math.max(1.2, Math.min(isSocial ? 2.3 : 2.5, d * 0.135));
          ch.scale.set(s, s * 0.25, 1);
          if (ch.material) {
            const nearAlpha = Math.min(1, (d - 1.8) / 1.4);
            const farAlpha = Math.min(1, (38 - d) / 10);
            ch.material.transparent = true;
            ch.material.depthTest = true;
            ch.material.opacity = Math.max(0, Math.min(1, Math.min(nearAlpha, farAlpha)));
          }
        }
      }
    }

    /* 14. Header, Vitals & Quest Tracker Sync */
    updateHeaderFn = () => {
      const room = window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(P.pos.x, P.pos.z) : null;
      syncInteriorBannerFn(room ? room.id : null);

      const zoneId = resolveCurrentZone(K, P, room);
      const zLabel = ZONE_LABELS.get(zoneId) || "부대 중앙로";
      const timeStr = K.clock?.label || "08:20";
      const weatherStr = K.weather?.snow > 0.25 ? "눈" : K.weather?.wet > 0.25 ? "비" : "맑음";
      zoneReadout.textContent = zLabel + " · " + timeStr + " · " + weatherStr;

      if (hpFill && hpTrail && hpVal) {
        const hpPct = Math.max(0, Math.min(100, (hudState.hp / hudState.maxHp) * 100));
        const trailPct = Math.max(hpPct, Math.min(100, (hudState.hpTrail / hudState.maxHp) * 100));
        hpFill.style.width = hpPct.toFixed(1) + "%";
        hpTrail.style.width = trailPct.toFixed(1) + "%";
        hpVal.textContent = String(Math.round(hudState.hp));
      }
      if (stFill && stVal) {
        const stPct = Math.max(0, Math.min(100, hudState.stamina));
        stFill.style.width = stPct.toFixed(1) + "%";
        stVal.textContent = Math.round(stPct) + "%";
      }

      if (questText) {
        const tracked = K.armySystem?.getTrackedObjective?.();
        if (tracked && Number.isFinite(tracked.x) && Number.isFinite(tracked.z)) {
          const dx = tracked.x - P.pos.x;
          const dz = tracked.z - P.pos.z;
          const distM = Math.round(Math.hypot(dx, dz));
          const dirs = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
          const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
          const dirKo = dirs[Math.round(deg / 45) % 8];
          questText.textContent = "◎ " + tracked.title + " · " + distM + "m " + dirKo;
        } else {
          const stage = K.armyQuest?.stage ? K.armyQuest.stage() : null;
          if (stage) {
            questText.textContent = L(stage.ko || stage.title || "이야기 진행", stage.en || "Continue story");
          } else {
            questText.textContent = L("12개 병영·마을 시설 탐방", "Explore 12 facilities");
          }
        }
      }

      // Context-only subtle [E] interaction prompt (visible ONLY when right next to a door or NPC!)
      if (contextPrompt) {
        let promptStr = "";
        if (hudState.mode === "play" && !K.armySystem?.isOpen?.()) {
          // 1. Check nearby NPCs first
          const allNpcs = [...(K.armyInteriors?.npcs || []), ...(K.armyLife?.actors || [])];
          let nearestNpc = null;
          let bestNpcD = 3.4;
          for (const n of allNpcs) {
            if (!n?.mesh?.visible) continue;
            const d = Math.hypot(n.mesh.position.x - P.pos.x, n.mesh.position.z - P.pos.z);
            if (d < bestNpcD) {
              bestNpcD = d;
              nearestNpc = n;
            }
          }
          if (nearestNpc) {
            const nm =
              nearestNpc.nameKo ||
              nearestNpc.name?.ko ||
              (typeof nearestNpc.name === "string" ? nearestNpc.name : "");
            promptStr = nm ? "[E] " + nm + " 대화" : "[E] 대화하기";
          } else if (!room && Array.isArray(window.ArmyRoom?.ROOMS)) {
            // 2. Check nearby enterable building doorway
            for (const r of window.ArmyRoom.ROOMS) {
              const dp = typeof window.ArmyRoom.roomDoorPos === "function" ? window.ArmyRoom.roomDoorPos(r, 1.2) : { x: r.x, z: r.z + r.depth / 2 + 1.2 };
              if (Math.hypot(dp.x - P.pos.x, dp.z - P.pos.z) <= 3.6) {
                const rm = ROOM_META.get(r.id);
                promptStr = "[E] " + (rm ? rm.ko : r.id) + " 들어가기";
                break;
              }
            }
          }
        }
        if (promptStr) {
          if (contextPrompt.textContent !== promptStr) contextPrompt.textContent = promptStr;
          contextPrompt.hidden = false;
        } else {
          contextPrompt.hidden = true;
        }
      }
      // NOTE: Legacy #hint and #gk-time are permanently hidden (zero HUD clutter & zero flicker!).
    };

    /* 15. Main Per-Frame Hook (runs LAST so radar minimap, title camera, & clamped labels always win) */
    let hudTick = 0;
    let miniTick = 0;
    let lastGoals = 0;
    K.onFrame((dt) => {
      // Title screen slow atmospheric live-camera orbit over 제404 생활대대
      if (hudState.mode === "title") {
        if (!hud.hidden) hud.hidden = true;
        if (typeof P.clearInput === "function") P.clearInput();
        hudState.titleAngle += dt * 0.14;
        const radius = 28;
        const fx = P.pos.x;
        const fy = P.pos.y + 3.2;
        const fz = P.pos.z - 8;
        const cx = fx + Math.sin(hudState.titleAngle) * radius;
        const cz = fz + Math.cos(hudState.titleAngle) * radius;
        const cy = Math.max(K.hAt(cx, cz) + 17, fy + 14);
        K.camera.position.set(cx, cy, cz);
        K.camera.lookAt(fx, fy, fz);
        return;
      }

      // Smooth stamina drain on sprint & smooth regeneration (boosted by rank perks + equipment/buffs!)
      const perks = window.ArmyRank?.getPerks?.() || { staminaRegen: 1 };
      const sysStats = K.armySystem?.getComputedStats?.();
      const regenMul = sysStats && Number.isFinite(sysStats.staminaRegen) ? sysStats.staminaRegen : perks.staminaRegen;
      const sprinting = Boolean(P.run || hudState.sprintToggled) && P.speed > 1.2;
      if (sprinting) {
        hudState.stamina = Math.max(15, hudState.stamina - dt * 16);
      } else {
        hudState.stamina = Math.min(100, hudState.stamina + dt * 22 * regenMul);
      }
      if (hudState.hpTrail > hudState.hp) {
        hudState.hpTrail = Math.max(hudState.hp, hudState.hpTrail - dt * 24);
      }

      // Subtle futsal goal callout
      const goals = K.armyFutsal?.snapshot ? K.armyFutsal.snapshot().goals || 0 : 0;
      if (goals > lastGoals) {
        lastGoals = goals;
        spawnCallout("골!", "gold");
      }

      // Clamp NPC nameplates every frame
      updateNpcNameplates();

      // Paint dedicated #army-tactical-radar cleanly (zero competing writers = zero flicker!)
      miniTick += dt;
      if (miniTick >= 0.08) {
        miniTick = 0;
        drawTacticalMinimap();
      }

      hudTick += dt;
      if (hudTick >= 0.2) {
        hudTick = 0;
        updateHeaderFn();
      }
    });

    alignHudLanes();
    updateHeaderFn();
    drawTacticalMinimap();

    hudState.ready = true;
    K.armyHUD = {
      ready: true,
      spawnCallout,
      setDrawerOpen,
      setMenuButtonState: (open) => {
        hudState.drawerOpen = Boolean(open);
        menuBtn.setAttribute("aria-expanded", hudState.drawerOpen ? "true" : "false");
        menuBtn.setAttribute("aria-pressed", hudState.drawerOpen ? "true" : "false");
      },
      setAudioMuted,
      startGame: startGameFn,
      redrawMinimap: drawTacticalMinimap,
      updateHeader: updateHeaderFn,
      alignHudLanes,
      getVitals: () => ({ hp: Math.round(hudState.hp), maxHp: hudState.maxHp, stamina: Math.round(hudState.stamina) }),
      heal: (hpDelta = 0, staminaDelta = 0) => {
        if (Number.isFinite(hpDelta) && hpDelta !== 0) {
          hudState.hp = Math.max(1, Math.min(hudState.maxHp, hudState.hp + hpDelta));
          if (hudState.hp > hudState.hpTrail) hudState.hpTrail = hudState.hp;
        }
        if (Number.isFinite(staminaDelta) && staminaDelta !== 0) {
          hudState.stamina = Math.max(0, Math.min(100, hudState.stamina + staminaDelta));
        }
        updateHeaderFn();
      },
      syncMaxHp: (nextMaxHp) => {
        if (!Number.isFinite(nextMaxHp) || nextMaxHp < 50) return;
        const prevMax = hudState.maxHp;
        const next = Math.round(nextMaxHp);
        if (next === prevMax) return;
        const ratio = prevMax > 0 ? hudState.hp / prevMax : 1;
        hudState.maxHp = next;
        hudState.hp = Math.max(1, Math.min(next, Math.round(ratio * next)));
        hudState.hpTrail = Math.max(hudState.hp, Math.min(next, hudState.hpTrail));
        updateHeaderFn();
      },
      getRoomMeta: () => ROOM_META,
      getWarpZones: () => WARP_ZONES,
      isSprintToggled: () => hudState.sprintToggled,
      setMode: (nextMode) => {
        hudState.mode = nextMode;
        if (nextMode === "play" && titleEl.hidden === false) titleEl.hidden = true;
        if (nextMode !== "title") hud.hidden = false;
      }
    };
  });
})();
