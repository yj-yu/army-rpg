/* Photorealistic / Cinematic PBR 3D Wave 1 upgrade for Army RPG (제404 생활대대).
   Enforces ACESFilmic tone mapping, sRGB output, 2048px/1024px texel-snapped PCFSoftShadowMap,
   procedural PMREM sky/ground environment reflections, MeshStandard/Physical material polish,
   reusable dual interior fill lighting, realistic water reflection tuning, and ZERO cel-shading/outlines. */
(() => {
  "use strict";
  const K = window.KRPG;
  if (!K) return;

  const QS = new URLSearchParams(location.search);
  const isQA = QS.get("qa") === "1";

  function getRendererString(renderer) {
    try {
      const gl = renderer && renderer.getContext ? renderer.getContext() : null;
      if (!gl) return "WebGLRenderer";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      return raw ? String(raw) : "WebGLRenderer";
    } catch (_) {
      return "WebGLRenderer";
    }
  }

  function toneMappingName(T, value) {
    if (value === T.ACESFilmicToneMapping) return "ACESFilmic";
    if (value === T.ReinhardToneMapping) return "Reinhard";
    if (value === T.CineonToneMapping) return "Cineon";
    if (value === T.LinearToneMapping) return "Linear";
    return "None";
  }

  function buildProceduralEnv(T, renderer) {
    if (typeof T.PMREMGenerator !== "function") return null;
    const pmrem = new T.PMREMGenerator(renderer);
    const w = 128;
    const h = 64;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");

    // Vertical sky/horizon/ground gradient: cool azure zenith -> atmospheric horizon -> olive-ochre ground bounce.
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, "#4670a6");
    grad.addColorStop(0.32, "#87a9cc");
    grad.addColorStop(0.49, "#d6dfe8");
    grad.addColorStop(0.53, "#7a7662");
    grad.addColorStop(1.0, "#434433");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm solar hotspot in upper sky hemisphere for crisp metallic/glass specular highlights.
    const sunGrad = ctx.createRadialGradient(w * 0.28, h * 0.24, 1, w * 0.28, h * 0.24, 18);
    sunGrad.addColorStop(0.0, "rgba(255, 246, 220, 1)");
    sunGrad.addColorStop(0.35, "rgba(255, 232, 188, 0.65)");
    sunGrad.addColorStop(1.0, "rgba(255, 232, 188, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    const eqTex = new T.CanvasTexture(cv);
    eqTex.mapping = T.EquirectangularReflectionMapping;
    if (T.SRGBColorSpace !== undefined) eqTex.colorSpace = T.SRGBColorSpace;
    eqTex.needsUpdate = true;

    let envRT = null;
    try {
      envRT = pmrem.fromEquirectangular(eqTex);
    } finally {
      pmrem.dispose();
      eqTex.dispose();
    }
    return envRT;
  }

  K.onBuilt(() => {
    const T = K.T;
    const renderer = K.renderer;
    const scene = K.scene;
    if (!T || !renderer || !scene) return;

    const rendererString = getRendererString(renderer);
    const isSwiftShader = /SwiftShader|llvmpipe|Software/i.test(rendererString);
    if (isSwiftShader) {
      K.maxFps = 10;
      if (document.documentElement) document.documentElement.dataset.qa = "1";
    }
    const lowBudget = isQA || isSwiftShader || K.mobile;
    const shadowSize = isSwiftShader ? 512 : lowBudget ? 1024 : 2048;

    const pbrSettings = {
      quality: lowBudget ? "balanced" : "high",
      shadowsEnabled: true,
      exposure: 1.08,
      atmosphereGlow: 0.45
    };

    /* 1. ACESFilmic tone mapping, sRGB output & DPR */
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = pbrSettings.exposure;
    if ("outputColorSpace" in renderer && T.SRGBColorSpace !== undefined) {
      renderer.outputColorSpace = T.SRGBColorSpace;
    } else if (T.sRGBEncoding !== undefined) {
      renderer.outputEncoding = T.sRGBEncoding;
    }
    renderer.setPixelRatio(lowBudget ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    /* 2. Crisp PCFSoftShadowMap (2048px on real GPU; lightweight 512px PCFShadowMap on CPU SwiftShader) */
    renderer.shadowMap.enabled = pbrSettings.shadowsEnabled;
    renderer.shadowMap.type = isSwiftShader ? T.PCFShadowMap : T.PCFSoftShadowMap;
    // On software renderers (SwiftShader), update shadow map on movement/scene-change instead of burning CPU every idle frame.
    renderer.shadowMap.autoUpdate = !isSwiftShader;
    renderer.shadowMap.needsUpdate = true;

    // On software renderers (SwiftShader), headless RAF lacks VSync backpressure and can flood the GPU
    // process with dozens of queued PBR frames. A non-blocking WebGL2 fenceSync keeps strictly at most
    // 1 frame in flight, plus a brief post-fence breather so Chromium Viz commits screenshots immediately.
    const rawRender = renderer.render.bind(renderer);
    let firstFrameDone = false;
    let needsResizeRender = false;
    let renderImmediate = (s, c) => {
      firstFrameDone = true;
      needsResizeRender = false;
      rawRender(s || scene, c || K.camera);
      return true;
    };
    let isGpuIdle = () => true;
    if (isSwiftShader) {
      const gl = renderer.getContext && renderer.getContext();
      if (gl && typeof gl.fenceSync === "function" && typeof gl.clientWaitSync === "function") {
        let gpuFence = null;
        let nextAllowedMs = 0;
        const bootGraceUntil = performance.now() + 450;
        const syncComplete = gl.SYNC_GPU_COMMANDS_COMPLETE;
        const timeoutExpired = gl.TIMEOUT_EXPIRED;
        const pollFenceIdle = () => {
          if (!gpuFence) return true;
          const status = gl.clientWaitSync(gpuFence, 0, 0);
          if (status === timeoutExpired) return false;
          gl.deleteSync(gpuFence);
          gpuFence = null;
          nextAllowedMs = performance.now() + 120;
          return true;
        };
        isGpuIdle = pollFenceIdle;
        renderer.render = function pacedSwiftShaderRender(s, c) {
          if (!firstFrameDone && K.avatar?.status === "loading" && performance.now() < bootGraceUntil) {
            return;
          }
          if (!pollFenceIdle()) return;
          if (!needsResizeRender && performance.now() < nextAllowedMs) return;
          firstFrameDone = true;
          needsResizeRender = false;
          rawRender(s, c);
          gpuFence = gl.fenceSync(syncComplete, 0);
          gl.flush();
        };
        renderImmediate = (s, c) => {
          if (!needsResizeRender && !pollFenceIdle()) return false;
          if (gpuFence) {
            gl.deleteSync(gpuFence);
            gpuFence = null;
          }
          firstFrameDone = true;
          needsResizeRender = false;
          rawRender(s || scene, c || K.camera);
          gpuFence = gl.fenceSync(syncComplete, 0);
          nextAllowedMs = performance.now() + 220;
          gl.flush();
          return true;
        };
      }
    }
    window.addEventListener("resize", () => {
      needsResizeRender = true;
      renderer.shadowMap.needsUpdate = true;
      if (firstFrameDone && K.camera) {
        renderImmediate(scene, K.camera);
      }
    });

    const frustumR = (isQA || K.mobile) ? 56 : 72;
    let lastShadowX = NaN;
    let lastShadowZ = NaN;
    if (K.sun) {
      K.sun.castShadow = true;
      if (K.sun.shadow.mapSize.x !== shadowSize || K.sun.shadow.mapSize.y !== shadowSize) {
        K.sun.shadow.mapSize.set(shadowSize, shadowSize);
        if (K.sun.shadow.map) {
          K.sun.shadow.map.dispose();
          K.sun.shadow.map = null;
        }
      }
      const sc = K.sun.shadow.camera;
      sc.left = -frustumR;
      sc.right = frustumR;
      sc.top = frustumR;
      sc.bottom = -frustumR;
      sc.near = 20;
      sc.far = 650;
      sc.updateProjectionMatrix();
      K.sun.shadow.bias = -0.00035;
      K.sun.shadow.normalBias = 0.045;

      const texel = (frustumR * 2) / shadowSize;
      K.followShadow = (x, z) => {
        const sx = Math.round(x / texel) * texel;
        const sz = Math.round(z / texel) * texel;
        K.sun.position.set(sx + K.sunDir.x * 320, K.sunDir.y * 320, sz + K.sunDir.z * 320);
        K.sun.target.position.set(sx, 0, sz);
        K.sun.target.updateMatrixWorld();
        if (isSwiftShader && (!Number.isFinite(lastShadowX) || Math.hypot(sx - lastShadowX, sz - lastShadowZ) > 3.5)) {
          lastShadowX = sx;
          lastShadowZ = sz;
          renderer.shadowMap.needsUpdate = true;
        }
      };
      if (K.player?.pos) K.followShadow(K.player.pos.x, K.player.pos.z);
    }

    /* 3. Procedural PMREM sky/ground environment reflections */
    const envRT = buildProceduralEnv(T, renderer);
    if (envRT && envRT.texture) {
      scene.environment = envRT.texture;
    }

    /* 4. Atmospheric aerial depth (preserve THREE.Fog for campus-clock / campus-sky compatibility) */
    if (scene.fog && scene.fog.isFog) {
      scene.fog.near = 140;
      scene.fog.far = K.mobile ? 850 : 1450;
    }

    /* 5. Material PBR upgrade pass + ZERO toon / ZERO inverted-hull outline enforcement */
    const lampLinks = [];
    const upgradedAvatars = new WeakSet();

    function replaceToonMaterial(mat) {
      if (!mat || !mat.isMeshToonMaterial) return mat;
      const pbr = new T.MeshStandardMaterial({
        name: mat.name || "",
        color: mat.color ? mat.color.clone() : new T.Color(0xffffff),
        map: mat.map || null,
        normalMap: mat.normalMap || null,
        bumpMap: mat.bumpMap || null,
        roughness: 0.78,
        metalness: 0.06,
        envMapIntensity: 0.6,
        vertexColors: !!mat.vertexColors,
        transparent: !!mat.transparent,
        opacity: mat.opacity !== undefined ? mat.opacity : 1,
        side: mat.side
      });
      if (typeof mat.dispose === "function") mat.dispose();
      return pbr;
    }

    function sanitizeObjectMaterials(obj) {
      if (!obj || !obj.isMesh) return;
      if (obj.name && /outline/i.test(obj.name) && obj.material && obj.material.side === T.BackSide) {
        obj.visible = false;
        if (obj.parent) obj.parent.remove(obj);
        return;
      }
      if (Array.isArray(obj.material)) {
        let changed = false;
        const next = obj.material.map((m) => {
          if (m && m.isMeshToonMaterial) { changed = true; return replaceToonMaterial(m); }
          return m;
        });
        if (changed) obj.material = next;
      } else if (obj.material && obj.material.isMeshToonMaterial) {
        obj.material = replaceToonMaterial(obj.material);
      }
    }

    function tunePBRMaterial(mat, opts) {
      if (!mat || (!mat.isMeshStandardMaterial && !mat.isMeshPhysicalMaterial)) return;
      if (opts.roughness !== undefined) mat.roughness = opts.roughness;
      if (opts.metalness !== undefined) mat.metalness = opts.metalness;
      if (opts.envMapIntensity !== undefined) mat.envMapIntensity = opts.envMapIntensity;
    }

    // Terrain
    if (K.ground) {
      K.ground.receiveShadow = true;
      const gm = K.ground.material;
      if (gm && gm.isMeshStandardMaterial) {
        gm.roughness = 0.92;
        gm.metalness = 0.0;
        gm.envMapIntensity = 0.35;
        if (gm.bumpMap) gm.bumpScale = 0.065;
      }
    }

    // Merged building walls & roofs
    if (K.buildingMeshes) {
      if (K.buildingMeshes.walls) {
        K.buildingMeshes.walls.castShadow = true;
        K.buildingMeshes.walls.receiveShadow = true;
        tunePBRMaterial(K.buildingMeshes.walls.material, { roughness: 0.88, metalness: 0.03, envMapIntensity: 0.55 });
      }
      if (K.buildingMeshes.roofs) {
        K.buildingMeshes.roofs.castShadow = true;
        K.buildingMeshes.roofs.receiveShadow = true;
        tunePBRMaterial(K.buildingMeshes.roofs.material, { roughness: 0.82, metalness: 0.08, envMapIntensity: 0.65 });
      }
    }

    // Walkable interiors: PBR material polish + pooled lights (ZERO extra per-room PointLights for SwiftShader speed)
    const interiorConfigs = [
      { id: "barracks", groupName: "army-original-walkable-barracks", state: () => K.armyInterior, offsets: [[-6.5, 3.4, 0], [6.5, 3.4, 0]], dist: 15, intensity: 1.1, needsKey: false },
      { id: "px", groupName: "army-original-px", state: () => K.armyPX, offsets: [[-3.6, 3.5, 0], [3.6, 3.5, 0.8]], dist: 13, intensity: 1.15, needsKey: false },
      { id: "canteen", groupName: "army-original-canteen", state: () => K.armyCanteen, offsets: [[-5.8, 3.5, 0], [5.8, 3.5, 0]], dist: 16, intensity: 1.15, needsKey: false },
      { id: "gym", groupName: "army-original-gym", state: () => K.armyGym, offsets: [[-7.5, 4.2, 0], [7.5, 4.2, 0]], dist: 18, intensity: 1.25, needsKey: false }
    ];

    if (K.armyInteriors?.rooms instanceof Map) {
      for (const [id, entry] of K.armyInteriors.rooms) {
        interiorConfigs.push({
          id,
          groupName: entry.root?.name || ("army-interior-" + id),
          group: entry.root,
          state: () => entry,
          offsets: entry.lightOffsets || [[-3.5, 3.3, 0], [3.5, 3.3, 0]],
          dist: entry.lightDist || 15,
          intensity: 1.2,
          needsKey: true
        });
      }
    }

    const sharedFillA = new T.PointLight("#fff2dc", 1.15, 16, 1.8);
    const sharedFillB = new T.PointLight("#eef5ff", 1.1, 16, 1.8);
    const sharedKey = new T.PointLight("#fff4de", 1.65, 18, 1.4);
    sharedFillA.name = "army-pbr-interior-fill-a";
    sharedFillB.name = "army-pbr-interior-fill-b";
    sharedKey.name = "army-pbr-interior-key";
    sharedFillA.visible = false;
    sharedFillB.visible = false;
    sharedKey.visible = false;
    scene.add(sharedFillA, sharedFillB, sharedKey);

    for (const cfg of interiorConfigs) {
      const grp = cfg.group || scene.getObjectByName(cfg.groupName);
      if (!grp) continue;
      cfg.group = grp;
      grp.traverse((o) => {
        sanitizeObjectMaterials(o);
        if (!o.isMesh || !o.material) return;
        const m = o.material;
        if (!m.isMeshBasicMaterial) {
          o.castShadow = !isSwiftShader;
          o.receiveShadow = true;
        }
        if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
          if (m.roughness <= 0.31 && m.metalness < 0.25) {
            // Interior window / chiller glass
            m.roughness = 0.12;
            m.metalness = 0.12;
            m.envMapIntensity = 1.4;
          } else if (m.metalness >= 0.45) {
            // Brushed steel / bed frames / gym bars / mirror / canteen serving line
            m.metalness = Math.max(0.75, m.metalness);
            m.roughness = Math.min(0.32, m.roughness);
            m.envMapIntensity = 1.18;
          } else if (m.roughness <= 0.46) {
            // Mopped barracks/washroom tiles
            m.roughness = 0.38;
            m.envMapIntensity = 0.75;
          } else {
            m.envMapIntensity = 0.62;
          }
        }
      });
    }

    function syncSharedInteriorFill() {
      let activeCfg = null;
      for (const cfg of interiorConfigs) {
        if (cfg.group && cfg.state()?.active) {
          activeCfg = cfg;
          break;
        }
      }
      if (!activeCfg) {
        sharedFillA.visible = false;
        sharedFillB.visible = false;
        sharedKey.visible = false;
        return;
      }
      const gp = activeCfg.group.position;
      const [a, b] = activeCfg.offsets;
      sharedFillA.position.set(gp.x + a[0], gp.y + a[1], gp.z + a[2]);
      sharedFillB.position.set(gp.x + b[0], gp.y + b[1], gp.z + b[2]);
      sharedFillA.distance = activeCfg.dist;
      sharedFillB.distance = activeCfg.dist;
      sharedFillA.intensity = activeCfg.intensity;
      sharedFillB.intensity = activeCfg.intensity * 0.95;
      sharedFillA.visible = true;
      sharedFillB.visible = true;
      if (activeCfg.needsKey) {
        sharedKey.position.set(gp.x, gp.y + Math.min(3.6, (a[1] + b[1]) * 0.5), gp.z);
        sharedKey.distance = activeCfg.dist + 2;
        sharedKey.intensity = 1.65;
        sharedKey.visible = true;
      } else {
        sharedKey.visible = false;
      }
    }

    // Scene-wide pass: streetlamps, razor wire, village, base props, and toon/outline purge
    scene.traverse((o) => {
      sanitizeObjectMaterials(o);
      if (!o.isMesh) return;
      const name = o.name || "";

      if (name === "street-lamp-poles" && o.material && o.material.isMeshLambertMaterial) {
        const old = o.material;
        o.material = new T.MeshStandardMaterial({
          color: old.color ? old.color.clone() : new T.Color("#4a5058"),
          metalness: 0.68,
          roughness: 0.4,
          envMapIntensity: 0.95
        });
        old.dispose();
        o.castShadow = !lowBudget;
      } else if (name === "street-lamp-heads" && o.material && o.material.isMeshLambertMaterial) {
        const old = o.material;
        const upgraded = new T.MeshStandardMaterial({
          color: old.color ? old.color.clone() : new T.Color("#d9dde2"),
          emissive: old.emissive ? old.emissive.clone() : new T.Color("#ffd79a"),
          emissiveIntensity: old.emissiveIntensity || 0,
          metalness: 0.62,
          roughness: 0.36,
          envMapIntensity: 0.9
        });
        o.material = upgraded;
        lampLinks.push({ old, upgraded });
      } else if (/army-base-wire|razor/i.test(name)) {
        tunePBRMaterial(o.material, { metalness: 0.78, roughness: 0.36, envMapIntensity: 1.1 });
      } else if (/^army-village-/.test(name)) {
        o.castShadow = !isSwiftShader;
        o.receiveShadow = true;
        if (o.material && o.material.isMeshStandardMaterial) {
          o.material.envMapIntensity = 0.6;
        }
      } else if (/^army-base-/.test(name)) {
        o.castShadow = !lowBudget;
        o.receiveShadow = true;
        if (o.material && o.material.isMeshStandardMaterial) {
          o.material.envMapIntensity = 0.6;
        }
      } else if (o.material && (o.material.isMeshStandardMaterial || o.material.isMeshPhysicalMaterial)) {
        if (o.material.envMapIntensity === undefined || o.material.envMapIntensity === 1) {
          o.material.envMapIntensity = 0.58;
        }
      }
    });

    /* 6. Quaternius GLB Rigged Soldier PBR Polish (NEVER breaking army-camo-1 onBeforeCompile!) */
    function upgradeAvatarRoot(root) {
      if (!root || upgradedAvatars.has(root)) return;
      upgradedAvatars.add(root);
      root.traverse((o) => {
        sanitizeObjectMaterials(o);
        if (!o.isMesh) return;
        if (o.isSkinnedMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        } else {
          o.castShadow = true;
        }
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m || (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial)) continue;
          const cacheKey = typeof m.customProgramCacheKey === "function" ? m.customProgramCacheKey() : "";
          const mName = (m.name || o.name || "").toLowerCase();
          if (cacheKey === "army-camo-1") {
            m.roughness = 0.84;
            m.metalness = 0.04;
            m.envMapIntensity = 0.55;
          } else if (/skin|face|head/.test(mName) || (m.color && m.color.r > 0.72 && m.color.g > 0.52 && m.color.b > 0.36 && m.color.r > m.color.b + 0.14)) {
            m.roughness = 0.58;
            m.metalness = 0.0;
            m.envMapIntensity = 0.42;
          } else if (m.metalness >= 0.4) {
            m.roughness = 0.32;
            m.metalness = Math.max(m.metalness, 0.72);
            m.envMapIntensity = 1.05;
          } else {
            m.roughness = Math.min(0.86, Math.max(0.42, m.roughness || 0.78));
            m.envMapIntensity = 0.58;
          }
        }
      });
      if (isSwiftShader) renderer.shadowMap.needsUpdate = true;
    }

    function scanAvatars() {
      if (K.avatar?.model) upgradeAvatarRoot(K.avatar.model);
      const playerRig = K.player?.mesh?.getObjectByName("etaverse-avatar");
      if (playerRig) upgradeAvatarRoot(playerRig);
      if (K.armyLife?.actors) {
        for (const a of K.armyLife.actors) {
          const rig = a?.mesh?.getObjectByName("etaverse-avatar");
          if (rig) upgradeAvatarRoot(rig);
        }
      }
      if (K.armyInteriors?.npcs) {
        for (const n of K.armyInteriors.npcs) {
          const rig = n?.mesh?.getObjectByName("etaverse-avatar");
          if (rig) upgradeAvatarRoot(rig);
        }
      }
    }

    /* 7. Water reflection shimmer reference */
    const water = scene.getObjectByName("nature-water");
    const waterSky = new T.Color();
    const waterSkyTint = new T.Color("#6e8da8");
    const waterDeepDay = new T.Color("#14262c");
    const waterDeepNight = new T.Color("#070d14");

    /* 8. Live, non-hardcoded PBR Material Auditor */
    function auditMaterials() {
      let pbrCount = 0;
      let toonCount = 0;
      let outlineCount = 0;
      scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        if (o.visible && o.name && /outline/i.test(o.name) && o.material.side === T.BackSide) {
          outlineCount++;
        }
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.isMeshToonMaterial) toonCount++;
          else if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) pbrCount++;
        }
      });
      const tm = toneMappingName(T, renderer.toneMapping);
      return {
        pbrCount,
        toonCount,
        outlineCount,
        toneMapping: tm,
        pbrRealistic: tm === "ACESFilmic" && pbrCount > 0 && toonCount === 0 && outlineCount === 0,
        celShaded: toonCount > 0 || outlineCount > 0
      };
    }

    /* 9. Live Graphics Preset, Shadow, Exposure & Atmosphere Glow Controllers */
    function applyQualityPreset(preset) {
      const valid = preset === "ultra" || preset === "high" || preset === "balanced" ? preset : "high";
      pbrSettings.quality = valid;
      const maxDpr = isSwiftShader || isQA ? 1 : valid === "ultra" ? Math.min(window.devicePixelRatio || 1, 2) : valid === "high" ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
      renderer.setPixelRatio(maxDpr);
      const targetShadow = isSwiftShader ? 512 : valid === "ultra" ? 2048 : valid === "high" ? 1536 : 1024;
      if (K.sun && K.sun.shadow && (K.sun.shadow.mapSize.x !== targetShadow || K.sun.shadow.mapSize.y !== targetShadow)) {
        K.sun.shadow.mapSize.set(targetShadow, targetShadow);
        if (K.sun.shadow.map) {
          K.sun.shadow.map.dispose();
          K.sun.shadow.map = null;
        }
      }
      if (scene.fog && scene.fog.isFog) {
        scene.fog.far = valid === "ultra" ? 1650 : valid === "high" ? 1450 : 980;
      }
      renderer.shadowMap.needsUpdate = true;
      return valid;
    }

    function setShadowsEnabled(enabled) {
      const next = Boolean(enabled);
      pbrSettings.shadowsEnabled = next;
      renderer.shadowMap.enabled = next;
      if (K.sun) K.sun.castShadow = next;
      renderer.shadowMap.needsUpdate = true;
      return next;
    }

    function setExposure(val) {
      const n = Number(val);
      if (!Number.isFinite(n)) return pbrSettings.exposure;
      pbrSettings.exposure = Math.max(0.8, Math.min(1.45, n));
      renderer.toneMappingExposure = pbrSettings.exposure;
      return pbrSettings.exposure;
    }

    function setAtmosphereGlow(val) {
      const n = Number(val);
      if (!Number.isFinite(n)) return pbrSettings.atmosphereGlow;
      pbrSettings.atmosphereGlow = Math.max(0, Math.min(1, n));
      return pbrSettings.atmosphereGlow;
    }

    /* 10. Per-frame calibration (runs AFTER campus-clock.js & army-real.js) */
    let scanTimer = 0;
    let lastDressed = -1;
    K.onFrame((dt) => {
      if (renderer.toneMapping !== T.ACESFilmicToneMapping) {
        renderer.toneMapping = T.ACESFilmicToneMapping;
      }
      const isNight = Boolean(K.clock?.night);
      const isDay = K.clock ? K.clock.isDay : true;
      const baseExp = pbrSettings.exposure;
      const glowBoost = (pbrSettings.atmosphereGlow - 0.45) * 0.14;
      const todScale = isNight ? 0.90 : isDay ? 1.0 : 0.96;
      renderer.toneMappingExposure = Math.max(0.72, Math.min(1.55, baseExp * todScale + glowBoost));

      if (K.sun && isDay) {
        K.sun.intensity = Math.max(K.sun.intensity, 2.2 + pbrSettings.atmosphereGlow * 0.28);
      }
      if (K.hemi) {
        if (K.hemi.color && isDay) K.hemi.color.setRGB(0.66, 0.75, 0.86);
        if (K.hemi.groundColor) K.hemi.groundColor.setRGB(0.32, 0.30, 0.24);
      }

      const lampGlowMul = 0.85 + pbrSettings.atmosphereGlow * 0.5;
      for (const link of lampLinks) {
        const wantEmissive = (link.old.emissiveIntensity || 0) * lampGlowMul;
        if (Math.abs(link.upgraded.emissiveIntensity - wantEmissive) > 0.01) {
          link.upgraded.emissiveIntensity = wantEmissive;
        }
      }

      syncSharedInteriorFill();

      if (water && water.material && water.material.uniforms) {
        const u = water.material.uniforms;
        if (u.uSky && scene.fog?.color) {
          waterSky.copy(scene.fog.color).lerp(waterSkyTint, isNight ? 0.12 : 0.34);
          u.uSky.value.copy(waterSky);
        }
        if (u.uDeep) {
          u.uDeep.value.copy(isNight ? waterDeepNight : waterDeepDay);
        }
        if (u.uSun && K.sun) {
          if (u.uSun.value && typeof u.uSun.value.copy === "function") {
            u.uSun.value.copy(K.sun.color).multiplyScalar(isNight ? 0.35 : 1.15);
          } else if (typeof u.uSun.value === "number") {
            u.uSun.value = isNight ? 0.25 : Math.max(u.uSun.value, 0.92);
          }
        }
      }

      scanTimer += dt;
      const dressedNow = Array.isArray(K.avatar?.dressed) ? K.avatar.dressed.length : 0;
      if (scanTimer >= 0.45 || dressedNow !== lastDressed) {
        scanTimer = 0;
        lastDressed = dressedNow;
        scanAvatars();
      }
    });

    scanAvatars();
    syncSharedInteriorFill();

    K.armyPBR = {
      ready: true,
      envReady: Boolean(envRT && envRT.texture),
      shadowSize,
      frustumRadius: frustumR,
      isSwiftShader,
      isQA,
      rendererString,
      syncInteriorFill: syncSharedInteriorFill,
      renderImmediate,
      isGpuIdle,
      auditMaterials,
      setQuality: applyQualityPreset,
      setShadowsEnabled,
      setExposure,
      setAtmosphereGlow,
      getSettings: () => ({ ...pbrSettings })
    };
  });
})();
