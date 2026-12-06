/* Photorealistic PBR walkable interiors for all 8 remaining canonical Army RPG buildings & spaces:
   hq (행정반), guard_post (위병소), supply_shed (보급창고/제설장비고), washroom (화장실·세면장),
   ammo_depot (탄약고), parade_podium (연병장 단상), village_shop (마을 상점·면회실), village_hall (마을 회관).
   Zero extra per-room PointLights (all 12 interiors share army-pbr.js's pooled lights for SwiftShader speed). */
(() => {
  "use strict";
  const K = window.KRPG;
  const AR = window.ArmyRoom;
  if (!K || !AR) return;

  const NEW_ROOM_IDS = [
    "hq",
    "guard_post",
    "supply_shed",
    "washroom",
    "ammo_depot",
    "parade_podium",
    "village_shop",
    "village_hall"
  ];

  function makeCanvasSign(T, w, h, drawFn) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    drawFn(ctx, w, h);
    const tex = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function makeSignMesh(T, tex, width, height) {
    const mat = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.45,
      side: T.DoubleSide
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height), mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function makeNpcLabel(T, name, role) {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 128;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "rgba(12, 17, 22, 0.86)";
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 96, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(216, 178, 92, 0.78)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#f2cb6e";
    ctx.font = '700 34px "Noto Sans KR", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, 256, 48);
    ctx.fillStyle = "#dce3d6";
    ctx.font = '600 24px "Noto Sans KR", system-ui, sans-serif';
    ctx.fillText(role, 256, 86);
    const tex = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
    const sp = new T.Sprite(mat);
    sp.name = "army-interior-npc-label";
    sp.position.set(0, 2.28, 0);
    sp.scale.set(2.1, 0.52, 1);
    return sp;
  }

  function buildShell(add, box, r, opts) {
    const w = r.width;
    const d = r.depth;
    const h = r.height;
    const hw = w / 2;
    const hd = d / 2;
    const wt = opts.wallThick || 0.32;
    const side = r.doorSide || "south";
    const dh = r.doorHalf || 1.15;
    const doorH = Math.min(h - 0.65, opts.doorH || 2.85);
    const floorY = opts.floorY !== undefined ? opts.floorY : -0.04;
    const floorThick = opts.floorThick || 0.14;

    // Grounded floor slab
    box("floor", 0, floorY, 0, w + 0.16, floorThick, d + 0.16);
    // Floor tile grid seams
    const seamStep = opts.tileStep || 2;
    for (let x = -Math.floor(hw - 1); x <= Math.floor(hw - 1); x += seamStep) {
      box("seam", x, floorY + floorThick / 2 + 0.004, 0, 0.018, 0.006, d - 0.6);
    }
    for (let z = -Math.floor(hd - 1); z <= Math.floor(hd - 1); z += seamStep) {
      box("seam", 0, floorY + floorThick / 2 + 0.004, z, w - 0.6, 0.006, 0.018);
    }

    function wallWithDoor(wallSide) {
      const hasDoor = side === wallSide;
      const isNS = wallSide === "north" || wallSide === "south";
      const span = isNS ? w : d;
      const fixed = (wallSide === "south" ? 1 : wallSide === "north" ? -1 : wallSide === "east" ? 1 : -1) * ((isNS ? hd : hw) - wt / 2);

      const placeSegment = (offset, segLen, yCenter, segH, key = "wall") => {
        if (segLen <= 0.05 || segH <= 0.05) return;
        if (isNS) box(key, offset, yCenter, fixed, segLen, segH, wt);
        else box(key, fixed, yCenter, offset, wt, segH, segLen);
      };

      if (!hasDoor) {
        if (opts.openFront && wallSide === "east") return;
        // Solid wall + optional window opening
        const winSpan = opts.windows && span >= 9 ? Math.min(3.4, span * 0.28) : 0;
        if (winSpan > 0 && !opts.noWindows?.includes(wallSide)) {
          const halfS = span / 2;
          const sideLen = halfS - winSpan / 2;
          placeSegment(-(winSpan / 2 + sideLen / 2), sideLen, h / 2, h);
          placeSegment(winSpan / 2 + sideLen / 2, sideLen, h / 2, h);
          placeSegment(0, winSpan, 0.55, 1.1);
          placeSegment(0, winSpan, h - (h - 2.65) / 2, h - 2.65);
          // Glass pane & steel frame
          if (isNS) {
            box("glass", 0, 1.88, fixed, winSpan - 0.08, 1.5, 0.06);
            box("steel", 0, 1.12, fixed, winSpan + 0.06, 0.08, wt + 0.06);
            box("steel", 0, 2.64, fixed, winSpan + 0.06, 0.08, wt + 0.06);
            box("steel", 0, 1.88, fixed, 0.07, 1.56, wt + 0.05);
          } else {
            box("glass", fixed, 1.88, 0, 0.06, 1.5, winSpan - 0.08);
            box("steel", fixed, 1.12, 0, wt + 0.06, 0.08, winSpan + 0.06);
            box("steel", fixed, 2.64, 0, wt + 0.06, 0.08, winSpan + 0.06);
            box("steel", fixed, 1.88, 0, wt + 0.05, 1.56, 0.07);
          }
        } else {
          placeSegment(0, span, h / 2, h);
        }
        // Baseboard skirting
        const inset = (wallSide === "south" || wallSide === "east" ? -1 : 1) * (wt / 2 + 0.03);
        if (isNS) box("base", 0, 0.18, fixed + inset, span - wt * 2, 0.36, 0.08);
        else box("base", fixed + inset, 0.18, 0, 0.08, 0.36, span - wt * 2);
      } else {
        const doorW = dh * 2 + 0.35;
        const sideLen = Math.max(0.2, (span - doorW) / 2);
        const offset = doorW / 2 + sideLen / 2;
        placeSegment(-offset, sideLen, h / 2, h);
        placeSegment(offset, sideLen, h / 2, h);
        placeSegment(0, doorW, doorH + (h - doorH) / 2, h - doorH);
        // Doorframe jambs & lintel
        const frameThick = wt + 0.12;
        if (isNS) {
          box("trim", -doorW / 2, doorH / 2, fixed, 0.14, doorH, frameThick);
          box("trim", doorW / 2, doorH / 2, fixed, 0.14, doorH, frameThick);
          box("trim", 0, doorH + 0.06, fixed, doorW + 0.24, 0.14, frameThick);
        } else {
          box("trim", fixed, doorH / 2, -doorW / 2, frameThick, doorH, 0.14);
          box("trim", fixed, doorH / 2, doorW / 2, frameThick, doorH, 0.14);
          box("trim", fixed, doorH + 0.06, 0, frameThick, 0.14, doorW + 0.24);
        }
      }
    }

    wallWithDoor("north");
    wallWithDoor("south");
    wallWithDoor("east");
    wallWithDoor("west");

    // Cutaway roof slab + fascia + emissive ceiling strips (ZERO extra PointLights!)
    box("roof", 0, h + 0.14, 0, w + 0.6, 0.28, d + 0.6, "roof");
    box("trim", 0, h + 0.02, hd + 0.28, w + 0.66, 0.18, 0.1, "roof");
    box("trim", 0, h + 0.02, -hd - 0.28, w + 0.66, 0.18, 0.1, "roof");
    if (opts.gableRoof) {
      // Stepped gable crown for village buildings (hides cleanly when inside!)
      for (let k = 0; k < 4; k++) {
        const frac = 1 - k * 0.22;
        box("roof", 0, h + 0.34 + k * 0.28, 0, w + 0.45 - k * 0.2, 0.28, (d + 0.4) * frac, "roof");
      }
    }
    const cols = w >= 16 ? [-w * 0.26, 0, w * 0.26] : w >= 12 ? [-w * 0.22, w * 0.22] : [0];
    const rows = d >= 11 ? [-d * 0.22, d * 0.22] : [0];
    for (const lx of cols) {
      for (const lz of rows) {
        box("light", lx, h - 0.1, lz, Math.min(1.8, w * 0.24), 0.08, 0.24, "roof");
      }
    }
  }

  K.onBuilt(() => {
    const T = K.T;
    const P = K.player;
    const L = window.I18N && window.I18N.L ? window.I18N.L : (a) => a;
    if (!T || !P || !K.scene) return;

    const SH = Boolean(K.renderer?.shadowMap?.enabled);
    const roomsState = new Map();
    const interiorNpcs = [];

    function createRoomBuilder(r, palette) {
      const root = new T.Group();
      const roof = new T.Group();
      const props = new T.Group();
      root.name = "army-interior-" + r.id;
      roof.name = "army-interior-roof-" + r.id;
      props.name = "army-interior-props-" + r.id;
      const baseY = K.hAt(r.x, r.z);
      root.position.set(r.x, baseY, r.z);
      root.add(roof);
      root.add(props);
      K.scene.add(root);

      const batches = new Map();
      function add(g, key, x, y, z, targetName = "root", rotY = 0) {
        const n = g.index ? g.toNonIndexed() : g;
        if (rotY) n.rotateY(rotY);
        n.translate(x, y, z);
        const target = targetName === "roof" ? roof : targetName === "props" ? props : root;
        const prefix = target === roof ? "r:" : target === props ? "p:" : "m:";
        const id = prefix + key;
        let b = batches.get(id);
        if (!b) {
          b = { key, target, p: [], n: [] };
          batches.set(id, b);
        }
        const pa = n.attributes.position.array;
        const na = n.attributes.normal.array;
        for (let i = 0; i < pa.length; i++) b.p.push(pa[i]);
        for (let i = 0; i < na.length; i++) b.n.push(na[i]);
        n.dispose();
        if (n !== g) g.dispose();
      }
      const box = (key, x, y, z, w, h, d, target = "root", ry = 0) =>
        add(new T.BoxGeometry(w, h, d), key, x, y, z, target, ry);
      const pbox = (key, x, y, z, w, h, d, ry = 0) =>
        add(new T.BoxGeometry(w, h, d), key, x, y, z, "props", ry);
      const pcyl = (key, x, y, z, rad, h) =>
        add(new T.CylinderGeometry(rad, rad, h, 10), key, x, y, z, "props");

      function finish(lightOffsets, lightDist) {
        for (const b of batches.values()) {
          const g = new T.BufferGeometry();
          g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
          g.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
          g.computeBoundingSphere();
          const col = palette[b.key] || "#9aa092";
          const isGlass = b.key === "glass" || b.key === "mirror";
          const isSteel = b.key === "steel" || b.key === "metal";
          const isLight = b.key === "light";
          const m = new T.MeshStandardMaterial({
            color: col,
            roughness:
              b.key === "mirror"
                ? 0.08
                : isGlass
                ? 0.16
                : isSteel
                ? 0.34
                : b.key === "floor"
                ? 0.56
                : 0.78,
            metalness: b.key === "mirror" ? 0.92 : isSteel ? 0.72 : isGlass ? 0.14 : 0.05,
            transparent: b.key === "glass",
            opacity: b.key === "glass" ? 0.42 : 1.0,
            emissive: isLight ? col : "#000000",
            emissiveIntensity: isLight ? 0.95 : 0
          });
          if (window.ArmyMaterials && !isGlass && !isLight && b.key !== "mirror") {
            window.ArmyMaterials.apply(g, m, b.key);
          }
          const mesh = new T.Mesh(g, m);
          mesh.castShadow = SH && !isLight && !isGlass;
          mesh.receiveShadow = SH;
          b.target.add(mesh);
        }
        const entry = {
          id: r.id,
          room: r,
          root,
          roof,
          props,
          active: false,
          lightOffsets: lightOffsets || [
            [-r.width * 0.24, Math.min(3.5, r.height - 0.5), 0],
            [r.width * 0.24, Math.min(3.5, r.height - 0.5), 0]
          ],
          lightDist: lightDist || Math.max(12, Math.max(r.width, r.depth) * 0.95)
        };
        roomsState.set(r.id, entry);
        return entry;
      }

      return { root, roof, props, add, shellBox: box, box: pbox, cyl: pcyl, finish };
    }

    const roomById = new Map(AR.ROOMS.map((r) => [r.id, r]));

    /* ===================== 1. HQ (행정반) ===================== */
    {
      const r = roomById.get("hq");
      const B = createRoomBuilder(r, {
        floor: "#b4b2a4",
        seam: "#8f8e82",
        wall: "#d6d4c4",
        base: "#55614a",
        trim: "#3d4637",
        roof: "#485442",
        wood: "#7c5c3b",
        woodDark: "#533b24",
        steel: "#747b74",
        dark: "#2c312e",
        cream: "#e7e3d3",
        red: "#a8382c",
        gold: "#c7a348",
        green: "#3e5938",
        glass: "#84a5b2",
        light: "#fff4d6"
      });
      buildShell(B.add, B.shellBox, r, { windows: true, noWindows: ["north"] });
      for (const f of r.fixtures) {
        if (f.kind === "boss_desk") {
          B.box("woodDark", f.x, 0.39, f.z, 3.1, 0.78, 1.15);
          B.box("wood", f.x, 0.81, f.z, 3.25, 0.08, 1.25);
          B.box("dark", f.x - 0.85, 1.05, f.z - 0.15, 0.62, 0.42, 0.08); // monitor
          B.box("steel", f.x - 0.85, 0.88, f.z - 0.15, 0.16, 0.12, 0.18);
          B.box("dark", f.x + 0.9, 0.92, f.z + 0.1, 0.28, 0.14, 0.26); // military phone
          B.box("gold", f.x, 0.92, f.z + 0.42, 0.56, 0.16, 0.12); // nameplate stand
          B.box("cream", f.x + 0.15, 0.88, f.z - 0.05, 0.48, 0.06, 0.34); // paperwork stack
          // Boss chair behind desk
          B.box("dark", f.x, 0.5, f.z - 0.85, 0.68, 0.12, 0.62);
          B.box("dark", f.x, 0.98, f.z - 1.12, 0.66, 0.92, 0.12);
        } else if (f.kind === "clerk_desk") {
          B.box("steel", f.x, 0.38, f.z, 2.3, 0.76, 1.05);
          B.box("wood", f.x, 0.79, f.z, 2.4, 0.07, 1.12);
          B.box("dark", f.x - 0.45, 1.03, f.z - 0.12, 0.52, 0.38, 0.07);
          B.box("cream", f.x + 0.55, 0.9, f.z + 0.08, 0.42, 0.14, 0.32);
        } else if (f.kind === "cabinet") {
          B.box("steel", f.x, 1.05, f.z, 1.3, 2.1, 0.76);
          for (let row = 0; row < 4; row++) {
            B.box("dark", f.x, 0.38 + row * 0.48, f.z + 0.39, 1.12, 0.4, 0.03);
            B.box("gold", f.x, 0.38 + row * 0.48, f.z + 0.42, 0.24, 0.06, 0.03);
          }
        } else if (f.kind === "copier") {
          B.box("cream", f.x, 0.56, f.z, 1.05, 1.12, 0.88);
          B.box("dark", f.x, 1.15, f.z, 0.98, 0.08, 0.82);
          B.box("steel", f.x + 0.54, 0.78, f.z, 0.14, 0.06, 0.52);
        } else if (f.kind === "suggestion_box") {
          B.box("wood", f.x, 0.62, f.z, 0.72, 1.24, 0.65);
          B.box("red", f.x, 1.38, f.z, 0.58, 0.56, 0.46);
          B.box("gold", f.x, 1.67, f.z, 0.34, 0.04, 0.08);
        }
      }
      // North wall tactical situation board (작전상황판)
      const opsTex = makeCanvasSign(T, 768, 384, (c, W, H) => {
        c.fillStyle = "#16261d";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#c7a348";
        c.lineWidth = 10;
        c.strokeRect(10, 10, W - 20, H - 20);
        c.fillStyle = "#c7a348";
        c.font = '800 42px "Noto Sans KR", sans-serif';
        c.textAlign = "center";
        c.fillText("제404 생활대대 작전·일과 상황판", W / 2, 60);
        c.strokeStyle = "rgba(186, 210, 180, 0.32)";
        c.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          c.beginPath();
          c.moveTo(40, 96 + i * 64);
          c.lineTo(W - 40, 96 + i * 64);
          c.stroke();
        }
        c.fillStyle = "#e6efe2";
        c.font = '600 28px "Noto Sans KR", sans-serif';
        c.textAlign = "left";
        c.fillText("• 06:30 아침점호 / 관물대 각도 90.0° 유지", 56, 138);
        c.fillText("• 10:40 PX 냉동 입고 (말년병장 경계 요망)", 56, 202);
        c.fillText("• 14:00 연병장 돌 고르기 & 무한 제설 대비", 56, 266);
        c.fillStyle = "#f2c45a";
        c.fillText("★ 중대 구호: 오늘도 무사히, 내일도 제설!", 56, 332);
      });
      const opsBoard = makeSignMesh(T, opsTex, 5.2, 2.35);
      opsBoard.position.set(0, 2.55, -r.depth / 2 + 0.35);
      B.props.add(opsBoard);

      // Exterior signboard above south door
      const extTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#243825";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#d8b25c";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#f4efe0";
        c.textAlign = "center";
        c.font = '800 46px "Noto Sans KR", sans-serif';
        c.fillText("행 정 반", W / 2, 56);
        c.font = '600 24px sans-serif';
        c.fillStyle = "#d8b25c";
        c.fillText("ADMINISTRATION HQ", W / 2, 98);
      });
      const extSign = makeSignMesh(T, extTex, 4.2, 1.05);
      extSign.position.set(0, 3.65, r.depth / 2 + 0.06);
      B.root.add(extSign);

      B.finish([[-4.2, 3.6, -1.2], [4.2, 3.6, 1.2]], 15);
    }

    /* ===================== 2. GUARD_POST (위병소) ===================== */
    {
      const r = roomById.get("guard_post");
      const B = createRoomBuilder(r, {
        floor: "#aba89d",
        seam: "#87847a",
        wall: "#dfd8c5",
        base: "#4c5941",
        trim: "#343e2e",
        roof: "#4d5943",
        wood: "#72583b",
        steel: "#6c7470",
        dark: "#262b28",
        red: "#c43025",
        green: "#3e8c4b",
        gold: "#d9b44a",
        glass: "#7ca2b0",
        light: "#fff3d0"
      });
      buildShell(B.add, B.shellBox, r, { windows: true, wallThick: 0.28, doorH: 2.55 });
      for (const f of r.fixtures) {
        if (f.kind === "control_desk") {
          B.box("wood", f.x, 0.44, f.z, 2.4, 0.88, 0.9);
          B.box("dark", f.x - 0.55, 1.04, f.z - 0.1, 0.44, 0.34, 0.22); // radio transceiver
          B.cyl("steel", f.x - 0.68, 1.38, f.z - 0.12, 0.015, 0.52); // antenna
          B.box("steel", f.x + 0.45, 0.94, f.z + 0.08, 0.56, 0.08, 0.38); // visitor logbook
          B.box("gold", f.x + 0.45, 0.99, f.z + 0.08, 0.46, 0.03, 0.3);
        } else if (f.kind === "switch_rack") {
          B.box("steel", f.x, 0.85, f.z, 1.1, 1.7, 0.72);
          B.box("dark", f.x, 1.25, f.z + 0.37, 0.86, 0.62, 0.05);
          B.box("red", f.x - 0.22, 1.28, f.z + 0.41, 0.16, 0.16, 0.06); // barrier stop button
          B.box("green", f.x + 0.22, 1.28, f.z + 0.41, 0.16, 0.16, 0.06); // barrier open button
          B.box("gold", f.x, 1.04, f.z + 0.41, 0.44, 0.08, 0.05);
        } else if (f.kind === "guard_locker") {
          B.box("steel", f.x, 1.0, f.z, 0.78, 2.0, 1.05);
          B.box("dark", f.x + 0.4, 1.0, f.z, 0.04, 1.8, 0.88);
        }
      }
      const dutyTex = makeCanvasSign(T, 512, 256, (c, W, H) => {
        c.fillStyle = "#17251d";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#d9b44a";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#f2cb6e";
        c.textAlign = "center";
        c.font = '800 34px "Noto Sans KR", sans-serif';
        c.fillText("정문 경계근무 현황판", W / 2, 52);
        c.fillStyle = "#e4ece0";
        c.font = '600 24px "Noto Sans KR", sans-serif';
        c.fillText("암구호:  문) 짬밥  /  답) 슈넬치킨", W / 2, 126);
        c.fillStyle = "#8ce08e";
        c.fillText("차단기 상태: 정상 · 무사고 1,287일째", W / 2, 194);
      });
      const dutyBoard = makeSignMesh(T, dutyTex, 2.8, 1.35);
      dutyBoard.position.set(0.2, 2.25, -r.depth / 2 + 0.3);
      B.props.add(dutyBoard);

      const extTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#e8e2cf";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#1f3522";
        c.lineWidth = 10;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#18301f";
        c.textAlign = "center";
        c.font = '800 46px "Noto Sans KR", sans-serif';
        c.fillText("위 병 소", W / 2, 58);
        c.font = '700 24px sans-serif';
        c.fillText("EAST GATE GUARD POST", W / 2, 100);
      });
      const extSign = makeSignMesh(T, extTex, 3.6, 0.9);
      extSign.position.set(0, 3.18, r.depth / 2 + 0.05);
      B.root.add(extSign);

      B.finish([[-1.5, 3.1, 0], [1.5, 3.1, 0]], 11);
    }

    /* ===================== 3. SUPPLY_SHED (보급창고·제설장비고) ===================== */
    {
      const r = roomById.get("supply_shed");
      const B = createRoomBuilder(r, {
        floor: "#9b9c94",
        seam: "#797b74",
        wall: "#8c947d",
        base: "#4c543e",
        trim: "#363c2d",
        roof: "#454e3c",
        wood: "#8f6f47",
        steel: "#6e7573",
        olive: "#515e3d",
        blue: "#34628f",
        white: "#e9e6da",
        gold: "#c9a44c",
        red: "#a94032",
        dark: "#2d322e",
        glass: "#7c9da8",
        light: "#fff0cc"
      });
      buildShell(B.add, B.shellBox, r, { windows: true, noWindows: ["north"] });
      for (const f of r.fixtures) {
        if (f.kind === "shovel_rack") {
          B.box("steel", f.x, 1.0, f.z, 2.5, 2.0, 0.9);
          for (let i = 0; i < 6; i++) {
            const sx = f.x - 1.0 + i * 0.4;
            B.cyl("wood", sx, 1.15, f.z + 0.48, 0.035, 1.85);
            B.box(i % 2 === 0 ? "blue" : "steel", sx, 0.28, f.z + 0.5, 0.34, 0.36, 0.06);
          }
        } else if (f.kind === "salt_pallet") {
          B.box("wood", f.x, 0.12, f.z, 2.8, 0.24, 1.8);
          for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
              B.box("white", f.x - 0.85 + col * 0.85, 0.4 + row * 0.28, f.z - 0.38 + (row % 2) * 0.1, 0.74, 0.24, 0.62);
              B.box("white", f.x - 0.85 + col * 0.85, 0.4 + row * 0.28, f.z + 0.38 - (row % 2) * 0.1, 0.74, 0.24, 0.62);
            }
          }
        } else if (f.kind === "mre_stack") {
          const w = f.rx * 1.65;
          B.box("wood", f.x, 0.1, f.z, w, 0.2, f.rz * 1.6);
          for (let tier = 0; tier < 3; tier++) {
            for (let i = -1; i <= 1; i++) {
              B.box(tier === 2 ? "gold" : "olive", f.x + i * (w * 0.3), 0.45 + tier * 0.52, f.z, w * 0.27, 0.48, f.rz * 1.25);
            }
          }
        } else if (f.kind === "hideout") {
          // Secret corner hideout: makeshift crate table + ramen cup + folding stools
          B.box("wood", f.x, 0.42, f.z, 1.6, 0.84, 1.1);
          B.box("red", f.x - 0.32, 0.94, f.z + 0.1, 0.22, 0.2, 0.22); // cup ramen
          B.box("gold", f.x + 0.35, 0.92, f.z - 0.12, 0.32, 0.14, 0.24); // snack box
          B.box("olive", f.x - 1.05, 0.28, f.z + 0.42, 0.45, 0.56, 0.45);
          B.box("olive", f.x + 1.05, 0.28, f.z - 0.35, 0.45, 0.56, 0.45);
        }
      }
      const extTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#3b4731";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#e0bc56";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#f5f1e4";
        c.textAlign = "center";
        c.font = '800 42px "Noto Sans KR", sans-serif';
        c.fillText("보급창고 · 제설장비고", W / 2, 56);
        c.font = '600 22px sans-serif';
        c.fillStyle = "#e0bc56";
        c.fillText("SUPPLY & SNOW GEAR SHED", W / 2, 98);
      });
      const extSign = makeSignMesh(T, extTex, 4.8, 1.1);
      extSign.position.set(0, 3.65, r.depth / 2 + 0.06);
      B.root.add(extSign);

      B.finish([[-5.2, 3.6, 0], [5.2, 3.6, 0]], 16);
    }

    /* ===================== 4. WASHROOM (화장실·세면장) ===================== */
    {
      const r = roomById.get("washroom");
      const B = createRoomBuilder(r, {
        floor: "#c6d0d1",
        seam: "#8fa2a6",
        wall: "#dce3df",
        base: "#6a8894",
        trim: "#4c626b",
        roof: "#4e5c53",
        white: "#f2f4f0",
        steel: "#aeb6b8",
        mirror: "#d2e4ec",
        blue: "#4c7fa3",
        red: "#b84a3d",
        dark: "#3b4448",
        glass: "#8ab2bf",
        light: "#eef8ff"
      });
      buildShell(B.add, B.shellBox, r, { windows: true, tileStep: 1 });
      for (const f of r.fixtures) {
        if (f.kind === "sink_counter") {
          B.box("white", f.x, 0.44, f.z, 1.5, 0.88, 5.8);
          for (let i = 0; i < 5; i++) {
            const sz = f.z - 2.3 + i * 1.15;
            B.box("dark", f.x + 0.1, 0.89, sz, 0.62, 0.06, 0.72);
            B.cyl("steel", f.x - 0.32, 1.04, sz, 0.03, 0.28);
          }
          // Reflective mirror strip on west wall
          B.box("mirror", -r.width / 2 + 0.36, 1.75, f.z, 0.06, 1.1, 5.6);
          B.box("steel", -r.width / 2 + 0.34, 2.34, f.z, 0.08, 0.06, 5.7);
          B.box("steel", -r.width / 2 + 0.34, 1.16, f.z, 0.08, 0.06, 5.7);
        } else if (f.kind === "shower_block") {
          B.box("base", f.x, 0.08, f.z, 2.1, 0.16, 5.6);
          for (let i = 0; i <= 4; i++) {
            const pz = f.z - 2.6 + i * 1.3;
            B.box("white", f.x, 1.25, pz, 1.9, 2.2, 0.08);
          }
          for (let i = 0; i < 4; i++) {
            const sz = f.z - 1.95 + i * 1.3;
            B.cyl("steel", f.x + 0.82, 1.65, sz, 0.03, 1.5);
            B.box("steel", f.x + 0.62, 2.22, sz, 0.28, 0.06, 0.14);
          }
        } else if (f.kind === "stall_block") {
          for (let i = 0; i <= 3; i++) {
            B.box("base", f.x - 2.4 + i * 1.6, 1.15, f.z, 0.08, 2.1, 1.2);
          }
          B.box("white", f.x, 1.15, f.z + 0.6, 4.9, 2.0, 0.08);
        } else if (f.kind === "laundry_tub") {
          B.cyl("blue", f.x - 0.35, 0.36, f.z, 0.42, 0.72);
          B.cyl("red", f.x + 0.42, 0.28, f.z, 0.38, 0.56);
        }
      }
      const extTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#2b4d5c";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#b8d6e0";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#f2f7f8";
        c.textAlign = "center";
        c.font = '800 42px "Noto Sans KR", sans-serif';
        c.fillText("화장실 · 세면장", W / 2, 56);
        c.font = '600 22px sans-serif';
        c.fillText("WASHROOM & SHOWER", W / 2, 98);
      });
      const extSign = makeSignMesh(T, extTex, 4.2, 1.0);
      extSign.position.set(0, 3.38, r.depth / 2 + 0.06);
      B.root.add(extSign);

      B.finish([[-4.2, 3.3, 0], [4.2, 3.3, 0]], 15);
    }

    /* ===================== 5. AMMO_DEPOT (탄약고·보급고) ===================== */
    {
      const r = roomById.get("ammo_depot");
      const B = createRoomBuilder(r, {
        floor: "#8c8f88",
        seam: "#6d706a",
        wall: "#8f9484",
        base: "#464d3e",
        trim: "#32372c",
        roof: "#424a3c",
        steel: "#5f6664",
        olive: "#475534",
        oliveDark: "#323d24",
        red: "#c42e24",
        gold: "#e0b32c",
        dark: "#222522",
        light: "#ffe7b5"
      });
      buildShell(B.add, B.shellBox, r, { windows: false });
      for (const f of r.fixtures) {
        if (f.kind === "ammo_rack") {
          for (const dx of [-1.05, 1.05]) {
            for (const dz of [-0.9, 0.9]) {
              B.box("steel", f.x + dx, 1.15, f.z + dz, 0.1, 2.3, 0.1);
            }
          }
          for (let tier = 0; tier < 3; tier++) {
            const ty = 0.25 + tier * 0.78;
            B.box("steel", f.x, ty, f.z, 2.3, 0.08, 2.0);
            for (const cx of [-0.62, 0.62]) {
              for (const cz of [-0.46, 0.46]) {
                B.box((tier + (cx > 0 ? 1 : 0)) % 2 === 0 ? "olive" : "oliveDark", f.x + cx, ty + 0.26, f.z + cz, 0.95, 0.42, 0.72);
                B.box("gold", f.x + cx, ty + 0.26, f.z + cz + 0.37, 0.45, 0.08, 0.02);
              }
            }
          }
        } else if (f.kind === "fire_sand") {
          // Red fire sand box + extinguisher + shovel
          B.box("red", f.x - 0.3, 0.44, f.z, 1.45, 0.88, 0.85);
          B.box("dark", f.x - 0.3, 0.9, f.z, 1.5, 0.06, 0.9);
          B.cyl("red", f.x + 0.85, 0.42, f.z, 0.18, 0.78);
          B.box("dark", f.x + 0.85, 0.86, f.z, 0.16, 0.12, 0.12);
        }
      }
      const warnTex = makeCanvasSign(T, 512, 256, (c, W, H) => {
        c.fillStyle = "#e0b32c";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#1a1a18";
        for (let i = -4; i < 16; i++) {
          c.beginPath();
          c.moveTo(i * 44, 0);
          c.lineTo(i * 44 + 22, 0);
          c.lineTo(i * 44 + 6, 36);
          c.lineTo(i * 44 - 16, 36);
          c.fill();
          c.beginPath();
          c.moveTo(i * 44, H - 36);
          c.lineTo(i * 44 + 22, H - 36);
          c.lineTo(i * 44 + 6, H);
          c.lineTo(i * 44 - 16, H);
          c.fill();
        }
        c.textAlign = "center";
        c.font = '900 44px "Noto Sans KR", sans-serif';
        c.fillText("⚠ 화기 엄금 · 보급 탄약고", W / 2, 118);
        c.font = '700 26px sans-serif';
        c.fillText("NO SMOKING · AMMO & GEAR DEPOT", W / 2, 178);
      });
      const warnBoard = makeSignMesh(T, warnTex, 3.6, 1.5);
      warnBoard.position.set(0, 2.45, -r.depth / 2 + 0.35);
      B.props.add(warnBoard);

      const extSign = makeSignMesh(T, warnTex, 4.0, 1.0);
      extSign.position.set(0, 3.45, r.depth / 2 + 0.06);
      B.root.add(extSign);

      B.finish([[-4.2, 3.4, 0], [4.2, 3.4, 0]], 15);
    }

    /* ===================== 6. PARADE_PODIUM (연병장 단상) ===================== */
    {
      const r = roomById.get("parade_podium");
      const B = createRoomBuilder(r, {
        floor: "#c2bdb0",
        seam: "#9a9588",
        wall: "#b7b2a2",
        base: "#55614a",
        trim: "#414c38",
        roof: "#4f5a44",
        wood: "#6b4a2b",
        steel: "#8d928c",
        dark: "#272b28",
        gold: "#d8b25c",
        red: "#a5352c",
        light: "#fff2d0"
      });
      // Ground-level slab (y=+0.06) so player feet sit flush with K.hAt without sinking!
      buildShell(B.add, B.shellBox, r, {
        windows: false,
        floorY: 0.0,
        floorThick: 0.12,
        wallThick: 0.3,
        doorH: 3.55
      });
      for (const f of r.fixtures) {
        if (f.kind === "lectern") {
          B.box("wood", f.x, 0.56, f.z, 0.9, 1.12, 1.15);
          B.box("gold", f.x + 0.46, 0.72, f.z, 0.04, 0.42, 0.62); // crest plate
          B.cyl("steel", f.x + 0.25, 1.24, f.z - 0.14, 0.018, 0.28); // mic 1
          B.cyl("steel", f.x + 0.25, 1.24, f.z + 0.14, 0.018, 0.28); // mic 2
          B.box("dark", f.x + 0.32, 1.38, f.z - 0.14, 0.08, 0.06, 0.06);
          B.box("dark", f.x + 0.32, 1.38, f.z + 0.14, 0.08, 0.06, 0.06);
        } else if (f.kind === "podium_speaker") {
          B.box("dark", f.x, 0.65, f.z, 0.68, 1.3, 0.68);
          B.box("steel", f.x + 0.36, 0.65, f.z, 0.04, 1.1, 0.54);
        }
      }
      // West back wall "필 승 / VICTORY" banner
      const vicTex = makeCanvasSign(T, 512, 192, (c, W, H) => {
        c.fillStyle = "#1e3a25";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#e0c26b";
        c.lineWidth = 10;
        c.strokeRect(10, 10, W - 20, H - 20);
        c.fillStyle = "#f4eccb";
        c.textAlign = "center";
        c.font = '900 72px "Noto Sans KR", sans-serif';
        c.fillText("필   승", W / 2, 92);
        c.font = '700 30px sans-serif';
        c.fillStyle = "#e0c26b";
        c.fillText("VICTORY · 404TH BATTALION", W / 2, 152);
      });
      const vicSign = makeSignMesh(T, vicTex, 5.6, 2.0);
      vicSign.position.set(-r.width / 2 + 0.35, 2.5, 0);
      vicSign.rotation.y = Math.PI / 2;
      B.root.add(vicSign);

      // East front lintel banner "체력은 국력"
      const fitTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#ece5d0";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#22341e";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#20331d";
        c.textAlign = "center";
        c.font = '900 48px "Noto Sans KR", sans-serif';
        c.fillText("체 력 은  국 력", W / 2, 62);
        c.font = '700 22px sans-serif';
        c.fillText("PARADE COMMAND PODIUM", W / 2, 102);
      });
      const fitSign = makeSignMesh(T, fitTex, 5.2, 0.9);
      fitSign.position.set(r.width / 2 + 0.06, 3.92, 0);
      fitSign.rotation.y = Math.PI / 2;
      B.root.add(fitSign);

      B.finish([[-1.2, 3.5, -2.0], [1.2, 3.5, 2.0]], 13);
    }

    /* ===================== 7. VILLAGE_SHOP (마을 상점·면회실) ===================== */
    {
      const r = roomById.get("village_shop");
      const B = createRoomBuilder(r, {
        floor: "#cabca6",
        seam: "#a4947e",
        wall: "#e4d8c4",
        base: "#7a5e44",
        trim: "#594330",
        roof: "#7c5842",
        wood: "#8f6742",
        cream: "#f2ead8",
        steel: "#9ea6a8",
        glass: "#84b0bd",
        red: "#c24432",
        blue: "#3e6f9c",
        gold: "#d9aa43",
        green: "#527c44",
        dark: "#302d2a",
        light: "#ffefc8"
      });
      buildShell(B.add, B.shellBox, r, { windows: true, gableRoof: true });
      for (const f of r.fixtures) {
        if (f.kind === "shop_counter") {
          B.box("wood", f.x, 0.48, f.z, 3.6, 0.96, 1.05);
          B.box("cream", f.x, 0.99, f.z, 3.72, 0.08, 1.15);
          B.box("dark", f.x - 1.1, 1.2, f.z, 0.48, 0.34, 0.32); // register
          B.box("gold", f.x + 0.85, 1.16, f.z, 0.72, 0.26, 0.48); // snack basket
        } else if (f.kind === "shop_shelf") {
          B.box("steel", f.x, 0.92, f.z, 2.6, 1.84, 0.85);
          for (let tier = 0; tier < 4; tier++) {
            const ty = 0.35 + tier * 0.42;
            B.box("cream", f.x, ty, f.z, 2.52, 0.06, 0.8);
            for (let j = 0; j < 6; j++) {
              const bx = f.x - 1.0 + j * 0.4;
              const col = ["red", "gold", "green", "blue"][(tier + j) % 4];
              B.box(col, bx, ty + 0.16, f.z, 0.26, 0.24, 0.56);
            }
          }
        } else if (f.kind === "visit_table") {
          B.box("wood", f.x, 0.74, f.z, 2.1, 0.08, 1.2);
          for (const dx of [-0.9, 0.9]) for (const dz of [-0.45, 0.45]) B.box("dark", f.x + dx, 0.37, f.z + dz, 0.08, 0.74, 0.08);
          for (const dz of [-0.82, 0.82]) B.box("wood", f.x, 0.42, f.z + dz, 1.75, 0.08, 0.38);
        } else if (f.kind === "shop_fridge") {
          B.box("cream", f.x, 1.05, f.z, 2.3, 2.1, 0.9);
          B.box("glass", f.x, 1.15, f.z - 0.46, 2.05, 1.65, 0.05);
          B.box("steel", f.x, 1.15, f.z - 0.48, 0.08, 1.7, 0.06);
        }
      }
      // Menu board on south wall
      const menuTex = makeCanvasSign(T, 512, 256, (c, W, H) => {
        c.fillStyle = "#3a291e";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#e0b860";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#f7d478";
        c.textAlign = "center";
        c.font = '800 36px "Noto Sans KR", sans-serif';
        c.fillText("산골 마을 상점 · 면회 쉼터", W / 2, 52);
        c.fillStyle = "#f2ece0";
        c.font = '600 24px "Noto Sans KR", sans-serif';
        c.fillText("치킨 세트 · 컵라면 · 맛스타 · 탄산음료", W / 2, 124);
        c.fillStyle = "#b5e0a8";
        c.fillText("군 장병 여러분 오늘도 고생 많아요!", W / 2, 192);
      });
      const menuBoard = makeSignMesh(T, menuTex, 3.6, 1.6);
      menuBoard.position.set(4.2, 2.45, r.depth / 2 - 0.35);
      menuBoard.rotation.y = Math.PI;
      B.props.add(menuBoard);

      // Exterior signboard on NORTH door facing the village street!
      const extTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#7a3b28";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#f2d694";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#fff8ea";
        c.textAlign = "center";
        c.font = '800 44px "Noto Sans KR", sans-serif';
        c.fillText("산골 상점 · 면회실", W / 2, 56);
        c.font = '600 22px sans-serif';
        c.fillStyle = "#f2d694";
        c.fillText("VILLAGE SHOP & VISITORS ROOM", W / 2, 98);
      });
      const extSign = makeSignMesh(T, extTex, 4.6, 1.05);
      extSign.position.set(0, 3.45, -r.depth / 2 - 0.06);
      extSign.rotation.y = Math.PI;
      B.root.add(extSign);

      B.finish([[-4.2, 3.4, 0], [4.2, 3.4, 0]], 16);
    }

    /* ===================== 8. VILLAGE_HALL (마을 회관) ===================== */
    {
      const r = roomById.get("village_hall");
      const B = createRoomBuilder(r, {
        floor: "#c9ad85",
        seam: "#a48963",
        wall: "#e8e2d2",
        base: "#6b553d",
        trim: "#4c3c2a",
        roof: "#59624c",
        wood: "#885e37",
        red: "#a94034",
        blue: "#3e6288",
        cream: "#f3efe4",
        steel: "#8d9699",
        dark: "#25292c",
        gold: "#d9b04e",
        glass: "#8ab0bc",
        light: "#fff1d0"
      });
      buildShell(B.add, B.shellBox, r, { windows: true, gableRoof: true });
      for (const f of r.fixtures) {
        if (f.kind === "low_table") {
          // Korean floor-seating table + colorful floor cushions (방석)
          B.box("wood", f.x, 0.34, f.z, 3.0, 0.08, 1.5);
          for (const dx of [-1.25, 1.25]) for (const dz of [-0.55, 0.55]) B.box("wood", f.x + dx, 0.17, f.z + dz, 0.1, 0.34, 0.1);
          for (const dx of [-0.85, 0, 0.85]) {
            B.box("red", f.x + dx, 0.06, f.z - 1.02, 0.54, 0.1, 0.54);
            B.box("blue", f.x + dx, 0.06, f.z + 1.02, 0.54, 0.1, 0.54);
          }
        } else if (f.kind === "tv_console") {
          B.box("wood", f.x, 0.36, f.z, 4.2, 0.72, 0.85);
          B.box("dark", f.x, 1.85, f.z - 0.15, 3.1, 1.75, 0.1); // large wall-mounted TV
          B.box("blue", f.x, 1.85, f.z - 0.09, 2.9, 1.56, 0.03);
        } else if (f.kind === "water_cooler") {
          B.box("cream", f.x, 0.55, f.z, 0.55, 1.1, 0.55);
          B.cyl("glass", f.x, 1.38, f.z, 0.22, 0.54);
        } else if (f.kind === "chief_desk") {
          B.box("wood", f.x, 0.4, f.z, 2.1, 0.8, 1.05);
          B.box("cream", f.x - 0.4, 0.88, f.z, 0.5, 0.12, 0.38);
          B.box("dark", f.x + 0.55, 0.94, f.z - 0.1, 0.34, 0.22, 0.26); // PA mic
        }
      }
      const hallTex = makeCanvasSign(T, 512, 256, (c, W, H) => {
        c.fillStyle = "#f0ead8";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#526646";
        c.lineWidth = 10;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#2b4227";
        c.textAlign = "center";
        c.font = '800 36px "Noto Sans KR", sans-serif';
        c.fillText("솔바람 마을 공지 게시판", W / 2, 54);
        c.fillStyle = "#2b2b28";
        c.font = '600 24px "Noto Sans KR", sans-serif';
        c.fillText("• 제404 대대 대민지원 제설 감사 인사", W / 2, 124);
        c.fillText("• 마을 잔치: 토요일 오후 4시 회관 마당", W / 2, 184);
      });
      const hallBoard = makeSignMesh(T, hallTex, 3.2, 1.55);
      hallBoard.position.set(-r.width / 2 + 0.35, 2.25, -0.5);
      hallBoard.rotation.y = Math.PI / 2;
      B.props.add(hallBoard);

      const extTex = makeCanvasSign(T, 512, 128, (c, W, H) => {
        c.fillStyle = "#364b34";
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#e8c86e";
        c.lineWidth = 8;
        c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = "#f7f3e8";
        c.textAlign = "center";
        c.font = '800 46px "Noto Sans KR", sans-serif';
        c.fillText("솔바람 마을 회관", W / 2, 58);
        c.font = '600 22px sans-serif';
        c.fillStyle = "#e8c86e";
        c.fillText("VILLAGE COMMUNITY HALL", W / 2, 100);
      });
      const extSign = makeSignMesh(T, extTex, 4.8, 1.1);
      extSign.position.set(0, 3.85, r.depth / 2 + 0.06);
      B.root.add(extSign);

      B.finish([[-5.2, 3.7, 0], [5.2, 3.7, 0]], 16);
    }

    /* ===================== Collision Wrapper for guard_post & parade_podium ===================== */
    // Preserves K.D.b.length === 27 while giving both landmark structures full roomBlocked() walls & fixtures.
    const landmarkRooms = [roomById.get("guard_post"), roomById.get("parade_podium")].filter(Boolean);
    if (typeof K.buildingAt === "function" && landmarkRooms.length) {
      const prevBuildingAt = K.buildingAt;
      K.buildingAt = (x, z, ...args) => {
        const hit = prevBuildingAt(x, z, ...args);
        if (hit) return hit;
        for (const r of landmarkRooms) {
          if (Math.abs(x - r.x) < r.width / 2 && Math.abs(z - r.z) < r.depth / 2) {
            if (AR.roomBlocked(x, z)) {
              return {
                p: [
                  [r.x - r.width / 2, r.z - r.depth / 2],
                  [r.x + r.width / 2, r.z - r.depth / 2],
                  [r.x + r.width / 2, r.z + r.depth / 2],
                  [r.x - r.width / 2, r.z + r.depth / 2]
                ],
                box: [r.x - r.width / 2, r.z - r.depth / 2, r.x + r.width / 2, r.z + r.depth / 2],
                top: K.hAt(r.x, r.z) + r.height,
                b: { id: r.id, n: r.id, en: r.id, h: r.height, armyInterior: true }
              };
            }
            return null;
          }
        }
        return null;
      };
    }

    /* ===================== 5 Interactive Rigged Interior NPCs ===================== */
    const NPC_SPECS = [
      {
        id: "haengbogwan",
        roomId: "hq",
        dx: 0,
        dz: -1.65,
        yaw: 0,
        color: "#4a563b",
        legacyProfile: "senior",
        nameKo: "행보관 김원사",
        roleKo: "행정반 총괄",
        lines: [
          "어이 신병! 관물대 각도 90도 맞췄어? 눈대중으로 봐도 88.5도구만!",
          "연병장에 낙엽 한 장만 보여도 오늘 오후는 전원 제초 작업이다. 알겠나?",
          "소원수리함에 'PX 24시간 열어달라'고 쓴 놈 누구야… 근데 나도 찬성이다."
        ],
        cutsceneId: "haengbogwan_entry"
      },
      {
        id: "sentry",
        roomId: "guard_post",
        dx: 0.75,
        dz: -0.45,
        yaw: 0,
        color: "#556145",
        legacyProfile: "rookie",
        nameKo: "위병 조장 박상병",
        roleKo: "정문 경계근무",
        lines: [
          "정지! 손들어! 움직이면 쏜다… 아, 같은 404대대네. 충성!",
          "오늘 암구호는 '짬밥 / 슈넬치킨'이야. 까먹으면 차단기 안 올려준다.",
          "밤에 불침번 설 때 복도 끝에서 들리는 발소리는… 보통 말년병장 야식 소리야."
        ]
      },
      {
        id: "supply",
        roomId: "supply_shed",
        dx: -1.4,
        dz: -1.6,
        yaw: 0.25,
        color: "#5f6948",
        legacyProfile: "senior",
        nameKo: "보급병 이일병",
        roleKo: "제설·전투식량 보급",
        lines: [
          "넉가래랑 염화칼슘은 넉넉해! 눈만 오면 연병장이 우리 무대지.",
          "구석 비밀 아지트에는 절대 들어가지 마… 거기 내 비상 전투식량 숨겨뒀거든.",
          "전투식량 발열팩 당길 땐 조심해. 작년엔 수증기 때문에 화재경보기 울렸어."
        ]
      },
      {
        id: "merchant",
        roomId: "village_shop",
        dx: 2.1,
        dz: 1.4,
        yaw: Math.PI,
        color: "#9e5a49",
        legacyProfile: "shop",
        nameKo: "산골 상점 아주머니",
        roleKo: "면회실 매점",
        lines: [
          "어서 와요 군인 아저씨! 면회 온 가족들 기다리는 동안 따뜻하게 쉬다 가요.",
          "404대대 장병들은 컵라면에 계란 하나씩 서비스로 넣어주지~",
          "말년병장님들은 여기만 오면 시간이 멈춘 것처럼 3시간씩 앉아 있더라니까!"
        ]
      },
      {
        id: "chief",
        roomId: "village_hall",
        dx: 4.5,
        dz: -2.8,
        yaw: -0.4,
        color: "#5a5e4f",
        legacyProfile: "caretaker",
        nameKo: "솔바람 마을 이장님",
        roleKo: "마을 회관",
        lines: [
          "허허, 404대대 장병들이 지난 겨울 마을 길 눈을 싹 치워줘서 얼마나 고마운지 몰라.",
          "마을 회관 TV도 크고 방석도 따뜻하니까, 외출 나오면 편하게 놀다 가게!",
          "참, 저수지 쪽 풍경이 해 질 녘에 기가 막혀. 사진 한 장 꼭 찍어 두게나."
        ]
      }
    ];

    if (typeof K.makeStudent === "function") {
      for (const spec of NPC_SPECS) {
        const r = roomById.get(spec.roomId);
        if (!r) continue;
        const wx = r.x + spec.dx;
        const wz = r.z + spec.dz;
        const wy = K.hAt(wx, wz);
        const mesh = K.makeStudent(spec.color, spec.legacyProfile);
        mesh.name = "army-npc-" + spec.id;
        if (mesh.userData && mesh.userData.bag) mesh.userData.bag.visible = false;
        mesh.position.set(wx, wy, wz);
        mesh.rotation.y = spec.yaw;
        mesh.add(makeNpcLabel(T, spec.nameKo, spec.roleKo));
        K.scene.add(mesh);
        interiorNpcs.push({
          ...spec,
          mesh,
          anchor: { x: wx, y: wy, z: wz, yaw: spec.yaw },
          lineIdx: 0
        });
      }
    }

    function showNpcCard(npc, line) {
      const card = document.getElementById("card");
      if (card) {
        card.hidden = false;
        card.innerHTML =
          "<strong>" +
          npc.nameKo +
          " (" +
          npc.roleKo +
          ")</strong><p style='margin:6px 0 0;line-height:1.5'>" +
          line +
          "</p>";
      } else if (K.toast) {
        K.toast(npc.nameKo + ": " + line);
      }
    }

    function interactNpc() {
      if (!P?.pos) return false;
      let best = null;
      let bestDist = 4.2;
      for (const npc of interiorNpcs) {
        if (!npc.mesh || !npc.mesh.visible) continue;
        const d = Math.hypot(P.pos.x - npc.mesh.position.x, P.pos.z - npc.mesh.position.z);
        if (d < bestDist) {
          bestDist = d;
          best = npc;
        }
      }
      if (!best) return false;
      const line = best.lines[best.lineIdx % best.lines.length];
      best.lineIdx++;
      best.mesh.rotation.y = Math.atan2(P.pos.x - best.mesh.position.x, P.pos.z - best.mesh.position.z);
      best.mesh.userData.armySlapstickClip = "wave";
      best.mesh.userData.armyClipSeq = (best.mesh.userData.armyClipSeq || 0) + 1;
      setTimeout(() => {
        if (best.mesh.userData.armySlapstickClip === "wave") {
          best.mesh.userData.armySlapstickClip = null;
        }
      }, 900);
      showNpcCard(best, line);
      if (window.ArmyRank && typeof window.ArmyRank.addXp === "function") {
        window.ArmyRank.addXp(15, best.nameKo + " 대화");
      }
      if (K.armyHUD && typeof K.armyHUD.spawnCallout === "function") {
        K.armyHUD.spawnCallout("충성!");
      }
      return true;
    }

    function interactDoor() {
      if (!P?.pos || !window.__GAME_QA__) return false;
      const curRoom = AR.roomAt(P.pos.x, P.pos.z);
      if (curRoom) {
        return Boolean(window.__GAME_QA__.exitBuilding());
      }
      let bestRoom = null;
      let bestDist = 5.6;
      for (const r of AR.ROOMS) {
        const dp = AR.roomDoorPos(r, 0.8);
        const d = Math.hypot(P.pos.x - dp.x, P.pos.z - dp.z);
        if (d < bestDist) {
          bestDist = d;
          bestRoom = r;
        }
      }
      if (bestRoom) {
        return Boolean(window.__GAME_QA__.enterBuilding(bestRoom.id));
      }
      return false;
    }

    function syncAll(activeRoomId) {
      const px = P?.pos?.x || 0;
      const pz = P?.pos?.z || 0;
      for (const [id, st] of roomsState) {
        const active = activeRoomId === id;
        st.active = active;
        const dist = Math.hypot(px - st.room.x, pz - st.room.z);
        if (st.roof) st.roof.visible = !active;
        if (st.props) st.props.visible = active || dist < 26;
        if (st.root) {
          st.root.visible = active || dist < 135;
        }
      }
      for (const npc of interiorNpcs) {
        if (!npc.mesh) continue;
        const dist = Math.hypot(px - npc.mesh.position.x, pz - npc.mesh.position.z);
        npc.mesh.visible = activeRoomId === npc.roomId || dist < 28;
      }
    }

    K.onFrame(() => {
      const cur = AR.roomAt(P.pos.x, P.pos.z);
      syncAll(cur ? cur.id : null);
    });

    syncAll(AR.roomAt(P.pos.x, P.pos.z)?.id || null);

    K.armyInteriors = {
      ready: true,
      ids: NEW_ROOM_IDS.slice(),
      rooms: roomsState,
      npcs: interiorNpcs,
      syncAll,
      interactNpc,
      interactDoor
    };
  });
})();
