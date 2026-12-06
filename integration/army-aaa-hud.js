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

  const AUDIO_KEY = "army.audio.muted";
  const ROUTINE_KEY = "army.routine.v1";

  function readInitialMuted() {
    try {
      const explicit = localStorage.getItem(AUDIO_KEY);
      if (explicit === "true") return true;
      if (explicit === "false") return false;
      const routine = JSON.parse(localStorage.getItem(ROUTINE_KEY) || "null");
      if (routine && typeof routine.sound === "boolean") return !routine.sound;
    } catch (_) {}
    return false;
  }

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
    audioMuted: readInitialMuted(),
    drawerOpen: false,
    sprintToggled: false,
    moveX: 0,
    moveY: 0,
    stickActive: false,
    titleAngle: 0.45
  };

  // Canonical warp targets using Map to guarantee prototype-key rejection.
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
    ["hq", { x: 100, z: -14, yaw: Math.PI }],
    ["office", { x: 100, z: -14, yaw: Math.PI }],
    ["guard_post", { x: 185, z: 0, yaw: -Math.PI / 2 }],
    ["booth", { x: 185, z: 0, yaw: -Math.PI / 2 }],
    ["snow_yard", { x: 0, z: 0, yaw: 0 }]
  ]);

  const ROOM_META = new Map([
    ["barracks", { ko: "제404 생활관", en: "BARRACKS", hint: "남쪽 출입구로 나가기" }],
    ["px", { ko: "솔바람 PX", en: "PINE BREEZE PX", hint: "남쪽 출입구로 나가기" }],
    ["canteen", { ko: "병영식당", en: "DINING HALL", hint: "남쪽 출입구로 나가기" }],
    ["gym", { ko: "체력단련실", en: "FITNESS GYM", hint: "남쪽 출입구로 나가기" }]
  ]);

  const ZONE_LABELS = new Map([
    ["parade_ground", "연병장"],
    ["barracks", "제404 생활관"],
    ["px", "솔바람 PX"],
    ["canteen", "병영식당"],
    ["gym", "체력단련실"],
    ["futsal", "풋살장"],
    ["village", "부대 밖 마을"],
    ["lake", "산골 저수지"],
    ["hq", "행정반"],
    ["guard_post", "위병소"],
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

  function playUiClick(freq = 660) {
    if (hudState.audioMuted) return;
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
      gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain);
      gain.connect(uiAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (_) {}
  }

  function isTouchDevice(K) {
    return (
      (navigator.maxTouchPoints || 0) > 0 ||
      Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      Boolean(K && K.mobile)
    );
  }

  function countRiggedAvatars(K) {
    if (!K) return 0;
    let count = 0;
    const seen = new Set();
    const inspect = (root) => {
      if (!root || seen.has(root)) return;
      let hasRig = false;
      root.traverse((o) => {
        if (
          o.isSkinnedMesh &&
          o.visible &&
          o.skeleton &&
          Array.isArray(o.skeleton.bones) &&
          o.skeleton.bones.length > 0
        ) {
          hasRig = true;
        }
      });
      if (hasRig) {
        seen.add(root);
        count++;
      }
    };

    const playerAvatar = K.player?.mesh?.getObjectByName("etaverse-avatar");
    if (playerAvatar && playerAvatar.visible) inspect(playerAvatar);
    else if (K.avatar?.status === "ready" && K.avatar.model && K.avatar.model.visible) {
      inspect(K.avatar.model);
    }

    if (Array.isArray(K.armyLife?.actors)) {
      for (const a of K.armyLife.actors) {
        const rig = a?.mesh?.getObjectByName("etaverse-avatar");
        if (rig && a.mesh.visible && rig.visible) inspect(rig);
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
    if (Math.hypot(x - 185, z) < 30) return "guard_post";
    return "snow_yard";
  }

  let syncInteriorBannerFn = () => {};
  let drawMinimapFn = () => {};
  let updateHeaderFn = () => {};
  let startGameFn = () => {};
  let setAudioMutedFn = () => {};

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
    if (K.armyPBR && typeof K.armyPBR.syncInteriorFill === "function") {
      K.armyPBR.syncInteriorFill();
    }
    if (K.renderer && K.renderer.shadowMap) {
      K.renderer.shadowMap.needsUpdate = true;
    }
    syncInteriorBannerFn(activeRoomId || null);
  }

  function snapCameraToPlayer(K, indoorRoom) {
    const P = K?.player;
    const camera = K?.camera;
    if (!P || !camera) return;
    if (indoorRoom) {
      const dist = 3.8;
      const pitch = 0.16;
      const hd = Math.cos(pitch) * dist;
      const focusX = P.pos.x;
      const focusY = P.pos.y + 1.45;
      const focusZ = P.pos.z - Math.cos(P.cam.yaw) * 2.2;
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
    const ix = r.x;
    const inset = Math.min(3.8, Math.max(2.2, r.depth * 0.3));
    const iz = r.z + r.depth / 2 - inset;
    const iy = K.hAt(ix, iz);
    P.pos.set(ix, iy, iz);
    P.yaw = Math.PI;
    P.cam.yaw = 0;
    P.cam.pitch = 0.16;
    P.cam.dist = 3.8;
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
    const ox = r.x;
    const oz = r.z + r.depth / 2 + 2.8;
    const oy = K.hAt(ox, oz);
    P.pos.set(ox, oy, oz);
    P.yaw = 0;
    P.cam.yaw = Math.PI;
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
    const worldReady = Boolean(
      K &&
        K.armyInterior?.ready &&
        K.armyPX?.ready &&
        K.armyCanteen?.ready &&
        K.armyGym?.ready &&
        K.armyLife?.ready &&
        K.armyProps?.ready &&
        K.armyPBR?.ready &&
        hudState.ready &&
        avatarSettled
    );

    const questSnap = K?.armyQuest?.snapshot ? K.armyQuest.snapshot() : null;
    const journeySnap = K?.armyJourney?.snapshot ? K.armyJourney.snapshot() : null;
    const incidentSnap = K?.armyIncidents?.snapshot ? K.armyIncidents.snapshot() : null;
    const futsalSnap = K?.armyFutsal?.snapshot ? K.armyFutsal.snapshot() : null;

    const xpTotal =
      (questSnap?.xp || 0) + (journeySnap?.xp || 0) + (incidentSnap?.xp || 0);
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
      mode: hudState.mode,
      player: {
        x: Number((P?.pos?.x ?? 0).toFixed(3)),
        y: Number((P?.pos?.y ?? 0).toFixed(3)),
        z: Number((P?.pos?.z ?? 0).toFixed(3)),
        hp: Math.round(hudState.hp),
        maxHp: hudState.maxHp,
        stamina: Math.round(hudState.stamina),
        rankOrTitle: window.ArmyRoutine?.rank || "이병",
        xpOrFame: xpTotal,
        combo: hudState.combo,
        invincible: false
      },
      zone: resolveCurrentZone(K, P, room),
      insideBuilding: Boolean(room),
      interior: room ? room.id : null,
      enterableBuildings: Array.isArray(window.ArmyRoom?.ROOMS)
        ? window.ArmyRoom.ROOMS.map((r) => r.id)
        : [],
      activeCutscene: null,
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
          : room
          ? "interior_ambient"
          : "camp_wind_pa"
      },
      render: {
        drawCalls: K?.renderer?.info?.render?.calls || 0,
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

  // Expose standardized bridge immediately on boot.
  window.__GAME_QA__ = {
    getState: getQASnapshot,
    renderNow,
    warpTo,
    enterBuilding,
    exitBuilding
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

    /* 1. Standardized data-testid tagging */
    canvas.dataset.testid = "game-canvas";
    hud.dataset.testid = "hud-root";
    mini.dataset.testid = "hud-minimap";

    /* 2. Pull mobile camera back for clean character framing */
    if (K.mobile || window.innerWidth < 760) {
      P.cam.dist = 12.5;
      P.cam.pitch = 0.34;
    } else {
      P.cam.dist = 10.5;
      P.cam.pitch = 0.3;
    }

    /* 3. Rebuild Top-Left Tactical Operator Card inside preserved #hud header */
    const worldName = $("world-name");
    const posEl = $("position");
    const journeyEl = $("army-journey-hud");
    let ddayEl = $("army-dday");
    const snowEl = $("army-snow-hud");

    const hdrRow = document.createElement("div");
    hdrRow.className = "army-hdr-row";
    if (worldName) hdrRow.appendChild(worldName);
    if (!ddayEl) {
      ddayEl = document.createElement("div");
      ddayEl.id = "army-dday";
      ddayEl.textContent = L("이병  전역 D-547", "Private  Discharge D-547");
    }
    ddayEl.dataset.testid = "hud-rank";
    hdrRow.appendChild(ddayEl);

    const vitals = document.createElement("div");
    vitals.id = "army-vitals";
    vitals.className = "army-vitals";
    vitals.dataset.testid = "hud-hp";
    vitals.innerHTML =
      '<div class="army-bar-row"><span>HP</span><div class="army-bar-track"><div class="army-bar-trail" id="army-hp-trail" style="width:100%"></div><div class="army-bar-fill hp" id="army-hp-fill" style="width:100%"></div></div><span class="army-bar-val" id="army-hp-val">100/100</span></div>' +
      '<div class="army-bar-row"><span>기력</span><div class="army-bar-track"><div class="army-bar-fill stamina" id="army-st-fill" style="width:100%"></div></div><span class="army-bar-val" id="army-st-val">100%</span></div>';

    const hdrMeta = document.createElement("div");
    hdrMeta.className = "army-hdr-meta";
    const zoneReadout = document.createElement("span");
    zoneReadout.id = "army-zone-readout";
    zoneReadout.textContent = "부대 중앙로 · 08:20";
    hdrMeta.appendChild(zoneReadout);
    if (posEl) hdrMeta.appendChild(posEl);

    header.prepend(hdrRow, vitals);
    if (journeyEl) header.appendChild(journeyEl);
    if (snowEl) header.appendChild(snowEl);
    header.appendChild(hdrMeta);

    const hpFill = $("army-hp-fill");
    const hpTrail = $("army-hp-trail");
    const hpVal = $("army-hp-val");
    const stFill = $("army-st-fill");
    const stVal = $("army-st-val");

    /* 4. Compact 2-Button Utility Bar below Minimap + Collapsible Ops Drawer (#menu) */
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
    menuBtn.textContent = L("☰ 작전", "☰ Ops");
    menuBtn.setAttribute("aria-expanded", "false");
    utilBar.append(audioBtn, menuBtn);
    hud.appendChild(utilBar);

    menu.dataset.drawerOpen = "false";
    function setDrawerOpen(open) {
      hudState.drawerOpen = Boolean(open);
      menu.dataset.drawerOpen = hudState.drawerOpen ? "true" : "false";
      menuBtn.setAttribute("aria-expanded", hudState.drawerOpen ? "true" : "false");
      menuBtn.setAttribute("aria-pressed", hudState.drawerOpen ? "true" : "false");
    }
    menuBtn.addEventListener("click", () => {
      playUiClick(580);
      setDrawerOpen(!hudState.drawerOpen);
    });
    // Auto-close Ops Drawer when selecting any feature button inside it.
    menu.addEventListener("click", (e) => {
      if (e.target && e.target.closest("button, a")) {
        setDrawerOpen(false);
      }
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

    function setAudioMuted(muted, announce = false) {
      hudState.audioMuted = Boolean(muted);
      try {
        localStorage.setItem(AUDIO_KEY, String(hudState.audioMuted));
        const parsed = JSON.parse(localStorage.getItem(ROUTINE_KEY) || "{}");
        const cur = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
        cur.sound = !hudState.audioMuted;
        localStorage.setItem(ROUTINE_KEY, JSON.stringify(cur));
      } catch (_) {}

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

    audioBtn.addEventListener("click", () => {
      unlockUiAudio();
      setAudioMuted(!hudState.audioMuted, true);
    });

    /* 5. Interior Location Banner */
    const interiorBanner = document.createElement("div");
    interiorBanner.id = "army-interior-banner";
    interiorBanner.dataset.testid = "interior-banner";
    interiorBanner.hidden = true;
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

    function spawnCallout(text) {
      if (!text) return;
      hudState.onomatopoeiaCount++;
      const el = document.createElement("div");
      el.className = "army-callout-pop";
      el.textContent = text;
      const offsetX = (Math.random() - 0.5) * 14;
      const offsetY = (Math.random() - 0.5) * 8;
      el.style.left = 50 + offsetX + "%";
      el.style.top = 38 + offsetY + "%";
      onoLayer.appendChild(el);
      setTimeout(() => el.remove(), 1100);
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
    btnSpecial.textContent = L("질주", "Sprint");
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
      playUiClick(780);
      spawnCallout("충성!");
      if (K.emit) K.emit("act");
    });
    btnSpecial.addEventListener("click", () => {
      unlockUiAudio();
      hudState.sprintToggled = !hudState.sprintToggled;
      K.speedMul = hudState.sprintToggled ? 1.45 : 1.0;
      btnSpecial.setAttribute("aria-pressed", hudState.sprintToggled ? "true" : "false");
      playUiClick(hudState.sprintToggled ? 820 : 520);
      if (hudState.sprintToggled) spawnCallout("전력질주!");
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
      if (hudState.mode === "title") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          startGameFn();
        }
        return;
      }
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
        setAudioMuted(!hudState.audioMuted, true);
        return;
      }
      if (e.code === "Escape" && !document.querySelector("dialog[open]")) {
        if (hudState.drawerOpen) {
          setDrawerOpen(false);
        } else if ($("card") && !$("card").hidden) {
          $("card").hidden = true;
        }
        return;
      }
      trackedKeys.add(e.code);
      recomputeMoveVector();
    });

    window.addEventListener("keyup", (e) => {
      trackedKeys.delete(e.code);
      recomputeMoveVector();
    });

    /* 10. Non-Overlapping Mobile/Desktop Lane Alignment */
    function alignHudLanes() {
      const hRect = header.getBoundingClientRect();
      if (hRect.bottom <= 0) return;
      const isNarrow = window.innerWidth <= 760;
      let laneTop = Math.ceil(hRect.bottom) + 8;
      if (isNarrow) {
        questTracker.style.setProperty("--army-quest-top", Math.ceil(hRect.bottom) + 6 + "px");
        const qRect = questTracker.getBoundingClientRect();
        if (qRect.height > 0) {
          laneTop = Math.ceil(qRect.bottom) + 6;
        }
      }
      const toasts = $("toasts");
      const card = $("card");
      if (toasts) toasts.style.top = laneTop + "px";
      if (card) {
        card.style.top = laneTop + "px";
        card.style.setProperty("--army-card-top", laneTop + "px");
      }
    }
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(alignHudLanes).observe(header);
      new ResizeObserver(alignHudLanes).observe(questTracker);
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
      '  <div class="army-title-kicker">PHOTOREALISTIC 3D OPEN-WORLD MILITARY RPG</div>' +
      '  <h1 class="army-title-heading">군대 RPG<br>제404 생활대대</h1>' +
      '  <p class="army-title-sub">경기 북부 산골 병영과 마을을 실사 PBR 3D로 누비며 생활관·PX·식당·체력단련실과 4개의 병영 이야기를 체험하세요.</p>' +
      '  <div class="army-title-chips">' +
      '    <span class="army-title-chip">실사 PBR 3D · 2048px 소프트 섀도우</span>' +
      '    <span class="army-title-chip">리깅 GLB 전투복 아바타</span>' +
      '    <span class="army-title-chip">실내 4개 동 · 마을 · 호수 · 풋살 · 제설</span>' +
      "  </div>" +
      '  <div class="army-title-actions">' +
      '    <button id="army-btn-start" type="button" data-testid="btn-start">작전 개시 · START</button>' +
      '    <span class="army-title-hint">Enter 또는 Space로 바로 시작</span>' +
      "  </div>" +
      "</div>" +
      '<div class="army-title-foot">' +
      "  <span>WASD 이동 · Shift 질주 · Space 점프 · E 상호작용 · M 음소거 · ESC 작전 메뉴</span>" +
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
      spawnCallout("충성!");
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

    /* 12. Custom High-Clarity Dark Tactical Radar Minimap (works on BOTH 0aebf794 & HEAD) */
    const miniCtx = mini.getContext("2d");
    function drawTacticalMinimap() {
      if (!miniCtx || !P || !K.D) return;
      const w = mini.width;
      const h = mini.height;
      const cx = w / 2;
      const cy = h / 2;
      const px = P.pos.x;
      const pz = P.pos.z;
      const scale = 0.44;
      const xy = (pt) => [(pt[0] - px) * scale + cx, (pt[1] - pz) * scale + cy];

      // Dark obsidian tactical canvas
      miniCtx.clearRect(0, 0, w, h);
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

      // All 27 buildings (highlight enterable buildings + south doorway beacon)
      for (const b of K.D.b || []) {
        if (!b.p || b.p.length < 3) continue;
        const enterable = Boolean(b.armyInterior);
        miniCtx.fillStyle = enterable ? "#4b6b42" : "#323f46";
        miniCtx.strokeStyle = enterable ? "#d8b25c" : "#566872";
        miniCtx.lineWidth = enterable ? 1.4 : 0.9;
        miniCtx.beginPath();
        b.p.forEach((pt, i) => {
          const [u, v] = xy(pt);
          i ? miniCtx.lineTo(u, v) : miniCtx.moveTo(u, v);
        });
        miniCtx.closePath();
        miniCtx.fill();
        miniCtx.stroke();

        if (enterable && Array.isArray(b.c)) {
          let maxZ = -Infinity;
          for (const pt of b.p) maxZ = Math.max(maxZ, pt[1]);
          const [du, dv] = xy([b.c[0], maxZ]);
          if (du > 3 && du < w - 3 && dv > 3 && dv < h - 3) {
            miniCtx.fillStyle = "#f2cb6e";
            miniCtx.beginPath();
            miniCtx.arc(du, dv, 2.5, 0, Math.PI * 2);
            miniCtx.fill();
          }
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

      // Live NPC markers
      if (Array.isArray(K.armyLife?.actors)) {
        for (const a of K.armyLife.actors) {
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
      const actors = K.armyLife?.actors;
      const camPos = K.camera?.position;
      if (!Array.isArray(actors) || !camPos) return;
      for (const a of actors) {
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
        hpVal.textContent = Math.round(hudState.hp) + "/" + hudState.maxHp;
      }
      if (stFill && stVal) {
        const stPct = Math.max(0, Math.min(100, hudState.stamina));
        stFill.style.width = stPct.toFixed(1) + "%";
        stVal.textContent = Math.round(stPct) + "%";
      }

      if (questText) {
        const stage = K.armyQuest?.stage ? K.armyQuest.stage() : null;
        if (stage) {
          const text = L(stage.ko || stage.title || "이야기 진행", stage.en || "Continue story");
          questText.textContent = text;
        } else {
          questText.textContent = L(
            "생활관 · PX · 병영식당 · 체력단련실 탐험",
            "Explore Barracks, PX, Dining Hall & Gym"
          );
        }
      }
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

      // Smooth stamina drain on sprint & smooth regeneration
      const sprinting = Boolean(P.run || hudState.sprintToggled) && P.speed > 1.2;
      if (sprinting) {
        hudState.stamina = Math.max(15, hudState.stamina - dt * 16);
      } else {
        hudState.stamina = Math.min(100, hudState.stamina + dt * 22);
      }
      if (hudState.hpTrail > hudState.hp) {
        hudState.hpTrail = Math.max(hudState.hp, hudState.hpTrail - dt * 24);
      }

      // Subtle futsal goal callout
      const goals = K.armyFutsal?.snapshot ? K.armyFutsal.snapshot().goals || 0 : 0;
      if (goals > lastGoals) {
        lastGoals = goals;
        spawnCallout("골!");
      }

      // Clamp NPC nameplates every frame
      updateNpcNameplates();

      // Keep custom dark tactical radar painted cleanly over legacy mini()
      miniTick += dt;
      if (miniTick >= 0.08) {
        miniTick = 0;
        drawTacticalMinimap();
      }

      hudTick += dt;
      if (hudTick >= 0.2) {
        hudTick = 0;
        updateHeaderFn();
        // Keep desktop hint crisp & concise
        const hint = $("hint");
        if (hint && !isTouchDevice(K)) {
          hint.textContent = L(
            "[WASD] 이동 · [Shift] 질주 · [Space] 점프 · [E] 상호작용 · [M] 음소거 · [ESC] 작전 메뉴",
            "[WASD] Move · [Shift] Run · [Space] Jump · [E] Interact · [M] Mute · [ESC] Ops"
          );
        }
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
      setAudioMuted,
      startGame: startGameFn,
      redrawMinimap: drawTacticalMinimap
    };
  });
})();
