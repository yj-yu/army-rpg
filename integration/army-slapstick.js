/* Exaggerated Slapstick Physics, Parabolic Knockbacks, Domino Knockdowns, Hitstop,
   Bounded Trauma Camera Shake, PBR Shockwave Ring & Korean Impact Callouts.
   Photorealistic PBR ONLY (MeshStandardMaterial shockwave — ZERO toon/ink outlines!). */
(() => {
  "use strict";

  const ATTACK_CALLOUTS = ["충성!", "퍽!", "각 잡혔다!", "전입신고!"];
  const SPECIAL_CALLOUTS = ["콰앙!", "정신차려!", "집합!", "말년 무적!"];

  const MAX_POWER = 18;
  const MAX_ARC_Y = 8.5;
  const MAX_SPIN_SPEED = 10;
  const MAX_SPIN_Z = 0.85;
  const MAX_WALL_BOUNCES = 2;
  const MAX_GROUND_BOUNCES = 2;
  const MAX_AIR_AGE = 3.0;
  const WORLD_LIMIT_X = 1180;
  const WORLD_LIMIT_Z = 1030;

  function clampFinite(val, min, max, fallback = 0) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function sanitizeLaunch(dirX, dirZ, power, randVal = Math.random()) {
    const dx = Number.isFinite(dirX) ? dirX : 0;
    const dz = Number.isFinite(dirZ) ? dirZ : 1;
    const rawLen = Math.hypot(dx, dz);
    const nx = Number.isFinite(rawLen) && rawLen > 1e-4 ? dx / rawLen : 0;
    const nz = Number.isFinite(rawLen) && rawLen > 1e-4 ? dz / rawLen : 1;
    const clampedPower = clampFinite(power, 0, MAX_POWER, 6);
    const sign = (Number.isFinite(randVal) ? randVal : 0.5) >= 0.5 ? 1 : -1;
    return {
      vx: clampFinite(nx * clampedPower, -MAX_POWER, MAX_POWER, 0),
      vz: clampFinite(nz * clampedPower, -MAX_POWER, MAX_POWER, 0),
      vy: clampFinite(3.6 + clampedPower * 0.42, 0, 8.5, 4.5),
      spinSpeed: clampFinite(sign * (5.5 + clampedPower * 0.45), -MAX_SPIN_SPEED, MAX_SPIN_SPEED, 5.5),
      spinZ: clampFinite(sign * (0.28 + clampedPower * 0.03), -MAX_SPIN_Z, MAX_SPIN_Z, 0.35),
      wallBounces: 0,
      groundBounces: 0
    };
  }

  function stepAirborne(st, rawDt, isBlocked) {
    const dt = clampFinite(rawDt, 0, 0.06, 0);
    st.x = clampFinite(st.x, -WORLD_LIMIT_X, WORLD_LIMIT_X, 0);
    st.z = clampFinite(st.z, -WORLD_LIMIT_Z, WORLD_LIMIT_Z, 0);
    st.vx = clampFinite(st.vx, -MAX_POWER, MAX_POWER, 0);
    st.vz = clampFinite(st.vz, -MAX_POWER, MAX_POWER, 0);
    st.vy = clampFinite(st.vy, -28, 12, 0);
    st.arcY = clampFinite(st.arcY, 0, MAX_ARC_Y, 0);
    st.spinSpeed = clampFinite(st.spinSpeed, -MAX_SPIN_SPEED, MAX_SPIN_SPEED, 0);
    st.spinZ = clampFinite(st.spinZ, -MAX_SPIN_Z, MAX_SPIN_Z, 0);
    st.age = clampFinite(st.age, 0, MAX_AIR_AGE + 1, 0) + dt;
    st.wallBounces = Number.isInteger(st.wallBounces) ? Math.max(0, st.wallBounces) : 0;
    st.groundBounces = Number.isInteger(st.groundBounces) ? Math.max(0, st.groundBounces) : 0;

    const nx = clampFinite(st.x + st.vx * dt, -WORLD_LIMIT_X, WORLD_LIMIT_X, st.x);
    const nz = clampFinite(st.z + st.vz * dt, -WORLD_LIMIT_Z, WORLD_LIMIT_Z, st.z);
    const blocked = typeof isBlocked === "function" && Boolean(isBlocked(nx, nz));
    if (!blocked) {
      st.x = nx;
      st.z = nz;
    } else if (st.wallBounces < MAX_WALL_BOUNCES) {
      st.wallBounces++;
      st.vx = clampFinite(st.vx * -0.45, -MAX_POWER, MAX_POWER, 0);
      st.vz = clampFinite(st.vz * -0.45, -MAX_POWER, MAX_POWER, 0);
      st.spinZ = clampFinite(st.spinZ * -0.6, -MAX_SPIN_Z, MAX_SPIN_Z, 0);
    } else {
      // Bounce cap reached: halt horizontal velocity cleanly so body settles instead of oscillating.
      st.vx = 0;
      st.vz = 0;
      st.spinZ = clampFinite(st.spinZ * 0.4, -MAX_SPIN_Z, MAX_SPIN_Z, 0);
    }

    st.vy = clampFinite(st.vy - 18.5 * dt, -28, 12, 0);
    st.arcY = clampFinite(st.arcY + st.vy * dt, -10, MAX_ARC_Y, 0);

    if (st.arcY <= 0 || st.age >= MAX_AIR_AGE) {
      st.arcY = 0;
      if (st.age < MAX_AIR_AGE && st.groundBounces < MAX_GROUND_BOUNCES && Math.abs(st.vy) > 3.2) {
        st.groundBounces++;
        st.vy = clampFinite(Math.abs(st.vy) * 0.36, 0, 6.0, 0);
        st.vx = clampFinite(st.vx * 0.55, -MAX_POWER, MAX_POWER, 0);
        st.vz = clampFinite(st.vz * 0.55, -MAX_POWER, MAX_POWER, 0);
      } else {
        st.phase = "down";
        st.vx = 0;
        st.vz = 0;
        st.vy = 0;
        st.spinZ = 0;
      }
    }
    return st;
  }

  window.ArmySlapstickPhysics = {
    MAX_POWER,
    MAX_ARC_Y,
    MAX_SPIN_SPEED,
    MAX_SPIN_Z,
    MAX_WALL_BOUNCES,
    MAX_GROUND_BOUNCES,
    MAX_AIR_AGE,
    clampFinite,
    sanitizeLaunch,
    stepAirborne
  };

  const K = window.KRPG;
  if (!K) return;

  K.onBuilt(() => {
    const T = K.T;
    const P = K.player;
    if (!T || !P || !K.scene) return;

    const knocked = new Map(); // mesh -> physics state
    const rings = [];
    const MAX_RINGS = 4;

    let hitstopTimer = 0;
    let trauma = 0;
    let lastShakeX = 0;
    let lastShakeY = 0;
    let lastShakeZ = 0;
    let combo = 0;
    let comboTimer = 0;
    let attackCooldown = 0;
    let specialCooldown = 0;
    let attackIdx = 0;
    let specialIdx = 0;
    let playerClipTimer = 0;

    function resetCameraShake() {
      if (K.camera && (lastShakeX !== 0 || lastShakeY !== 0 || lastShakeZ !== 0)) {
        if (Number.isFinite(lastShakeX)) K.camera.position.x -= lastShakeX;
        if (Number.isFinite(lastShakeY)) K.camera.position.y -= lastShakeY;
        if (Number.isFinite(lastShakeZ)) K.camera.position.z -= lastShakeZ;
      }
      lastShakeX = 0;
      lastShakeY = 0;
      lastShakeZ = 0;
      trauma = 0;
      hitstopTimer = 0;
    }

    function playPlayerClip(clipName, dur = 0.55, rate = 1.25) {
      if (!P.mesh) return;
      P.mesh.userData.armyPlayerClip = clipName;
      P.mesh.userData.armyPlayerRate = clampFinite(rate, 0.25, 3, 1.25);
      P.mesh.userData.armyClipSeq = (P.mesh.userData.armyClipSeq || 0) + 1;
      playerClipTimer = clampFinite(dur, 0.05, 2.5, 0.55);
    }

    function spawnShockwaveRing(x, y, z, maxRadius, colorHex) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
      if (rings.length >= MAX_RINGS) {
        const old = rings.shift();
        if (old?.mesh?.parent) old.mesh.parent.remove(old.mesh);
        old?.mesh?.geometry?.dispose?.();
        old?.mesh?.material?.dispose?.();
      }
      const geo = new T.RingGeometry(0.45, 0.88, 28);
      geo.rotateX(-Math.PI / 2);
      const mat = new T.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.7,
        roughness: 0.42,
        metalness: 0.25,
        transparent: true,
        opacity: 0.78,
        side: T.DoubleSide,
        depthWrite: false
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.name = "army-slapstick-shockwave";
      mesh.position.set(x, y + 0.14, z);
      K.scene.add(mesh);
      rings.push({ mesh, age: 0, dur: 0.42, maxRadius: clampFinite(maxRadius, 1, 14, 3) });
    }

    function collectTargetNpcs() {
      const out = [];
      if (Array.isArray(K.armyLife?.actors)) {
        for (const a of K.armyLife.actors) {
          if (a?.mesh && a.mesh.visible && a.id !== "cat") out.push(a);
        }
      }
      if (Array.isArray(K.armyInteriors?.npcs)) {
        for (const n of K.armyInteriors.npcs) {
          if (n?.mesh && n.mesh.visible) out.push(n);
        }
      }
      return out;
    }

    function launchNpc(target, dirX, dirZ, power, isDomino = false) {
      const m = target?.mesh;
      if (!m || !Number.isFinite(m.position.x) || !Number.isFinite(m.position.z)) return false;
      const existing = knocked.get(m);
      if (existing && existing.phase === "air" && existing.age < 0.18) return false;

      const launch = sanitizeLaunch(dirX, dirZ, power, Math.random());
      const home = existing
        ? existing.home
        : {
            x: clampFinite(target.anchor?.x, -WORLD_LIMIT_X, WORLD_LIMIT_X, m.position.x),
            z: clampFinite(target.anchor?.z, -WORLD_LIMIT_Z, WORLD_LIMIT_Z, m.position.z),
            yaw: clampFinite(m.rotation.y, -Math.PI * 4, Math.PI * 4, 0)
          };

      const st = {
        target,
        mesh: m,
        home,
        phase: "air",
        age: 0,
        x: clampFinite(m.position.x, -WORLD_LIMIT_X, WORLD_LIMIT_X, home.x),
        z: clampFinite(m.position.z, -WORLD_LIMIT_Z, WORLD_LIMIT_Z, home.z),
        vx: launch.vx,
        vz: launch.vz,
        vy: launch.vy,
        arcY: 0,
        spinSpeed: launch.spinSpeed,
        spinZ: launch.spinZ,
        wallBounces: 0,
        groundBounces: 0,
        downTimer: 0,
        dominoSource: !isDomino
      };
      knocked.set(m, st);
      m.userData.armySlapstickClip = "hit";
      m.userData.armySlapstickRate = 1.15;
      m.userData.armyClipSeq = (m.userData.armyClipSeq || 0) + 1;
      return true;
    }

    function addCombo(count = 1) {
      const inc = clampFinite(count, 0, 50, 1);
      combo = Math.min(999, Math.floor(combo + inc));
      comboTimer = 4.0;
    }

    function addTrauma(amount) {
      const inc = clampFinite(amount, 0, 1, 0);
      trauma = Math.min(1.0, Math.max(0, trauma + inc));
    }

    function flinchPlayer() {
      playPlayerClip("hit", 0.55, 1.0);
      addTrauma(0.35);
      hitstopTimer = Math.max(hitstopTimer, 0.05);
    }

    function attack() {
      const qaMode = window.__GAME_QA__?.getState?.().mode;
      if (qaMode && qaMode !== "play") return false;
      if (attackCooldown > 0) return false;
      attackCooldown = 0.14;

      const perks = window.ArmyRank?.getPerks?.() || { shockwaveMul: 1 };
      const sysStats = K.armySystem?.getComputedStats?.();
      const rawMul = sysStats && Number.isFinite(sysStats.slapstickPower) ? sysStats.slapstickPower : perks.shockwaveMul;
      const shockMul = clampFinite(rawMul, 0.5, 3.0, 1);
      const range = 5.8 * Math.min(1.45, shockMul);
      const fwdX = Math.sin(P.yaw);
      const fwdZ = Math.cos(P.yaw);

      playPlayerClip(attackIdx % 2 === 0 ? "punchR" : "punchL", 0.48, 1.35);
      if (K.armyAudio?.playSfx) K.armyAudio.playSfx("salute");

      let hits = 0;
      const targets = collectTargetNpcs();
      for (const t of targets) {
        const dx = t.mesh.position.x - P.pos.x;
        const dz = t.mesh.position.z - P.pos.z;
        const d = Math.hypot(dx, dz);
        if (Number.isFinite(d) && d <= range) {
          const pushX = d > 0.25 ? dx / d : fwdX;
          const pushZ = d > 0.25 ? dz / d : fwdZ;
          if (launchNpc(t, pushX, pushZ, 7.2 * shockMul, false)) {
            hits++;
          }
        }
      }

      const groundY = K.hAt(P.pos.x, P.pos.z);
      spawnShockwaveRing(
        P.pos.x + fwdX * 1.1,
        Number.isFinite(groundY) ? groundY : P.pos.y,
        P.pos.z + fwdZ * 1.1,
        2.6,
        "#e0bc62"
      );

      if (hits > 0) {
        hitstopTimer = 0.065;
        addTrauma(0.42);
        addCombo(hits);
        if (K.armyAudio?.playSfx) K.armyAudio.playSfx("bonk");
        if (window.ArmyRank) {
          window.ArmyRank.recordSlapstickHit();
          window.ArmyRank.addXp(10 * hits, null, true);
        }
      } else {
        addTrauma(0.16);
        addCombo(1);
      }

      const callout = hits > 0 ? "퍽!" : ATTACK_CALLOUTS[attackIdx % ATTACK_CALLOUTS.length];
      attackIdx++;
      if (K.armyHUD?.spawnCallout) {
        K.armyHUD.spawnCallout(callout, hits > 0 ? "impact" : "salute");
      }
      return true;
    }

    function special() {
      const qaMode = window.__GAME_QA__?.getState?.().mode;
      if (qaMode && qaMode !== "play") return false;
      if (specialCooldown > 0) return false;
      specialCooldown = 0.2;

      const perks = window.ArmyRank?.getPerks?.() || { shockwaveMul: 1, invincible: false };
      const sysStats = K.armySystem?.getComputedStats?.();
      const rawMul = sysStats && Number.isFinite(sysStats.slapstickPower) ? sysStats.slapstickPower : perks.shockwaveMul;
      const shockMul = clampFinite(rawMul, 0.5, 3.0, 1);
      const radius = 8.8 * Math.min(2.2, shockMul);

      playPlayerClip("wave", 0.65, 1.3);
      if (K.armyAudio?.playSfx) K.armyAudio.playSfx("megaphone");

      let hits = 0;
      const targets = collectTargetNpcs();
      for (const t of targets) {
        const dx = t.mesh.position.x - P.pos.x;
        const dz = t.mesh.position.z - P.pos.z;
        const d = Math.hypot(dx, dz);
        if (Number.isFinite(d) && d <= radius) {
          const pushX = d > 0.2 ? dx / d : Math.sin(P.yaw);
          const pushZ = d > 0.2 ? dz / d : Math.cos(P.yaw);
          if (launchNpc(t, pushX, pushZ, 10.2 * shockMul, false)) {
            hits++;
          }
        }
      }

      const isMalnyeon = window.ArmyRank?.getRank?.() === "말년병장";
      const groundY = K.hAt(P.pos.x, P.pos.z);
      spawnShockwaveRing(
        P.pos.x,
        Number.isFinite(groundY) ? groundY : P.pos.y,
        P.pos.z,
        Math.min(11, radius * 0.72),
        isMalnyeon ? "#f5d469" : "#d96b38"
      );

      hitstopTimer = hits > 0 ? 0.095 : 0.05;
      addTrauma(hits > 0 ? 0.68 : 0.34);
      addCombo(Math.max(1, hits * 2));

      if (hits > 0 && window.ArmyRank) {
        window.ArmyRank.recordSlapstickHit();
        window.ArmyRank.addXp(15 * hits, null, true);
      }

      const callout = isMalnyeon
        ? "말년 무적!"
        : hits > 0
        ? "콰앙!"
        : SPECIAL_CALLOUTS[specialIdx % (SPECIAL_CALLOUTS.length - 1)];
      specialIdx++;
      if (K.armyHUD?.spawnCallout) {
        K.armyHUD.spawnCallout(callout, isMalnyeon ? "gold" : "shock");
      }
      return true;
    }

    // Per-frame slapstick physics + hitstop + bounded trauma camera shake (runs AFTER player.js!)
    K.onFrame((rawDt) => {
      const dt = clampFinite(rawDt, 0, 0.06, 0);
      lastShakeX = 0;
      lastShakeY = 0;
      lastShakeZ = 0;

      if (attackCooldown > 0) attackCooldown = Math.max(0, attackCooldown - dt);
      if (specialCooldown > 0) specialCooldown = Math.max(0, specialCooldown - dt);

      if (comboTimer > 0) {
        comboTimer = Math.max(0, comboTimer - dt);
        if (comboTimer === 0) combo = 0;
      }

      if (playerClipTimer > 0) {
        playerClipTimer = Math.max(0, playerClipTimer - dt);
        if (playerClipTimer === 0 && P.mesh) {
          P.mesh.userData.armyPlayerClip = null;
        }
      }

      // Hitstop slows physical motion briefly for punchy comedy impact without freezing input/renderer
      let simDt = dt;
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        simDt = dt * 0.12;
      }

      // Animate expanding PBR shockwave rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.age += dt;
        const t = Math.min(1, rg.age / rg.dur);
        const sc = 0.6 + rg.maxRadius * (1 - Math.pow(1 - t, 3));
        rg.mesh.scale.set(sc, 1, sc);
        rg.mesh.material.opacity = Math.max(0, (1 - t) * 0.78);
        if (rg.age >= rg.dur) {
          if (rg.mesh.parent) rg.mesh.parent.remove(rg.mesh);
          rg.mesh.geometry.dispose();
          rg.mesh.material.dispose();
          rings.splice(i, 1);
        }
      }

      // Update launched & tumbling NPCs (capped bounces, clamped spinZ, strict finite guards + domino knockdowns)
      const allTargets = knocked.size > 0 ? collectTargetNpcs() : null;
      const blockedFn = typeof P.blocked === "function" ? (x, z) => P.blocked(x, z) : null;
      for (const [mesh, st] of knocked) {
        if (st.phase === "air") {
          stepAirborne(st, simDt, blockedFn);
          mesh.position.x = st.x;
          mesh.position.z = st.z;
          const groundY = K.hAt(st.x, st.z);
          const safeGroundY = Number.isFinite(groundY) ? groundY : 0;

          if (st.phase === "down") {
            st.downTimer = 1.25;
            mesh.position.y = safeGroundY;
            mesh.rotation.x = 1.32;
            mesh.rotation.z = 0;
            mesh.userData.armySlapstickClip = "death";
            mesh.userData.armyClipSeq = (mesh.userData.armyClipSeq || 0) + 1;
          } else {
            mesh.position.y = safeGroundY + st.arcY;
            mesh.rotation.y += st.spinSpeed * simDt;
            mesh.rotation.x = Math.min(1.25, st.age * 3.8);
            mesh.rotation.z = clampFinite(st.spinZ * Math.sin(st.age * 6), -MAX_SPIN_Z, MAX_SPIN_Z, 0);

            // Bowling-pin domino knockdown when a flying NPC slams near another NPC
            if (st.dominoSource && allTargets) {
              for (const other of allTargets) {
                if (!other?.mesh || other.mesh === mesh || knocked.has(other.mesh)) continue;
                const d = Math.hypot(
                  other.mesh.position.x - mesh.position.x,
                  other.mesh.position.z - mesh.position.z
                );
                if (Number.isFinite(d) && d < 1.9) {
                  launchNpc(other, st.vx || 1, st.vz || 1, 6.2, true);
                  addCombo(1);
                  if (K.armyHUD?.spawnCallout) K.armyHUD.spawnCallout("도미노!", "impact");
                  if (K.armyAudio?.playSfx) K.armyAudio.playSfx("bonk");
                }
              }
            }
          }
        } else if (st.phase === "down") {
          st.downTimer -= dt;
          if (st.downTimer <= 0) {
            st.phase = "recover";
            st.age = 0;
            mesh.userData.armySlapstickClip = null;
          }
        } else if (st.phase === "recover") {
          st.age += dt;
          const t = Math.min(1, st.age / 0.75);
          mesh.rotation.x = 1.32 * (1 - t);
          mesh.rotation.z = 0;
          const rx = clampFinite(
            mesh.position.x + (st.home.x - mesh.position.x) * Math.min(1, dt * 3.5),
            -WORLD_LIMIT_X,
            WORLD_LIMIT_X,
            st.home.x
          );
          const rz = clampFinite(
            mesh.position.z + (st.home.z - mesh.position.z) * Math.min(1, dt * 3.5),
            -WORLD_LIMIT_Z,
            WORLD_LIMIT_Z,
            st.home.z
          );
          if (!(blockedFn && blockedFn(rx, rz))) {
            mesh.position.x = rx;
            mesh.position.z = rz;
          }
          const gy = K.hAt(mesh.position.x, mesh.position.z);
          mesh.position.y = Number.isFinite(gy) ? gy : 0;
          if (t >= 1) {
            mesh.rotation.set(0, st.home.yaw, 0);
            mesh.userData.armySlapstickClip = null;
            knocked.delete(mesh);
          }
        }
      }

      // Bounded finite trauma camera shake (zero NaN even under 32-press rapid spam!)
      if (trauma > 0 && K.camera && window.__GAME_QA__?.getState?.().mode === "play") {
        trauma = Math.max(0, trauma - dt * 2.4);
        const mag = trauma * trauma * 0.22;
        if (Number.isFinite(mag) && mag > 0.0005) {
          const tNow = performance.now() * 0.045;
          const ox = Math.sin(tNow * 1.7) * mag;
          const oy = Math.cos(tNow * 2.3) * mag * 0.7;
          const oz = Math.sin(tNow * 1.3 + 1.1) * mag;
          if (Number.isFinite(ox) && Number.isFinite(oy) && Number.isFinite(oz)) {
            K.camera.position.x += ox;
            K.camera.position.y += oy;
            K.camera.position.z += oz;
            lastShakeX = ox;
            lastShakeY = oy;
            lastShakeZ = oz;
          }
        }
      }
    });

    K.armySlapstick = {
      ready: true,
      attack,
      special,
      flinchPlayer,
      resetCameraShake,
      getCombo: () => combo,
      getActiveCount: () => knocked.size
    };
  });
})();
