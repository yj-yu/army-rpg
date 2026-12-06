/* Online-Game-Grade 6-Tab System Menu, RPG Inventory/Equipment/Titles,
   Live [1][2][3][4] Quick-Slot Hotbar, 3D Photorealistic Objective Waypoint Beacon,
   Interactive Tactical World Map + 1-Click Fast Travel & Live Graphics/Audio/Save Settings.
   Photorealistic PBR ONLY (ZERO MeshToonMaterial, ZERO cartoon ink outlines!). */
(() => {
  "use strict";

  const SAVE_KEY = "army.comedy.v1";

  const RARITY_META = new Map([
    ["common", { ko: "일반", color: "#94a3b8", border: "rgba(148, 163, 184, 0.55)" }],
    ["rare", { ko: "희귀", color: "#60a5fa", border: "rgba(96, 165, 250, 0.72)" }],
    ["epic", { ko: "영웅", color: "#c084fc", border: "rgba(192, 132, 252, 0.78)" }],
    ["legendary", { ko: "전설", color: "#f5c85b", border: "rgba(245, 200, 91, 0.9)" }]
  ]);

  const ITEMS = new Map([
    [
      "px_mandu",
      {
        id: "px_mandu",
        name: "PX 냉동만두",
        shortName: "냉동만두",
        icon: "🥟",
        rarity: "rare",
        type: "consumable",
        defaultQty: 3,
        hpRestore: 35,
        staminaRestore: 10,
        buff: { id: "microwave", name: "전자레인지 1분30초", desc: "기력 회복 +25%", dur: 90, staminaRegenAdd: 0.25 },
        callout: "전자레인지 1분30초!",
        desc: "PX 전자레인지에서 갓 데운 고향만두. HP +35 회복 및 90초간 포만감으로 기력 회복 +25%."
      }
    ],
    [
      "matstar",
      {
        id: "matstar",
        name: "맛스타",
        shortName: "맛스타",
        icon: "🥫",
        rarity: "common",
        type: "consumable",
        defaultQty: 4,
        hpRestore: 5,
        staminaRestore: 50,
        buff: { id: "matstar", name: "맛스타 부스트", desc: "이동속도 +15%", dur: 45, speedMulAdd: 0.15 },
        callout: "맛스타 부스트!",
        desc: "전설의 병영 캔음료. 기력 +50 즉시 회복 및 45초간 이동속도 +15%."
      }
    ],
    [
      "geonppang",
      {
        id: "geonppang",
        name: "건빵 & 별사탕",
        shortName: "건빵",
        icon: "⭐",
        rarity: "common",
        type: "consumable",
        defaultQty: 5,
        hpRestore: 20,
        staminaRestore: 25,
        buff: null,
        callout: "별사탕 충전!",
        desc: "별사탕이 2배로 들어간 행운의 전투 건빵. HP +20, 기력 +25 즉시 회복."
      }
    ],
    [
      "combat_ration",
      {
        id: "combat_ration",
        name: "전투식량 (발열팩)",
        shortName: "전투식량",
        icon: "🍱",
        rarity: "epic",
        type: "consumable",
        defaultQty: 2,
        hpRestore: 999,
        staminaRestore: 40,
        buff: { id: "ration", name: "전투식량 열기", desc: "슬랩스틱 파워 +25%", dur: 60, powerAdd: 0.25 },
        callout: "전투식량 완식!",
        desc: "끈만 당기면 김이 모락모락! HP 전회복 + 60초간 슬랩스틱 충격파 파워 +25%."
      }
    ],
    [
      "golden_shovel",
      {
        id: "golden_shovel",
        name: "황금 제설삽",
        shortName: "황금삽",
        icon: "⛏️",
        rarity: "legendary",
        type: "equipment",
        slot: "tool",
        defaultQty: 1,
        bonuses: { slapstickPower: 0.35 },
        callout: "황금 제설삽 장착!",
        desc: "전설의 제설왕이 남긴 황금 코팅 삽. 장착 시 슬랩스틱 충격파 파워 +35%, 넉백 위력 대폭 증가."
      }
    ],
    [
      "malnyeon_slipper",
      {
        id: "malnyeon_slipper",
        name: "말년 슬리퍼",
        shortName: "슬리퍼",
        icon: "🩴",
        rarity: "legendary",
        type: "equipment",
        slot: "footwear",
        defaultQty: 1,
        bonuses: { speedMul: 0.15, staminaRegen: 0.2 },
        callout: "말년 슬리퍼 은신!",
        desc: "소리 없이 행정반 앞을 스쳐 지나가는 전설의 활동화. 이동속도 +15%, 기력 회복 +20%."
      }
    ],
    [
      "patrol_cap_gear",
      {
        id: "patrol_cap_gear",
        name: "각 잡힌 전투모",
        shortName: "전투모",
        icon: "🪖",
        rarity: "common",
        type: "equipment",
        slot: "head",
        styleId: "patrolcap",
        defaultQty: 1,
        bonuses: { maxHp: 10 },
        callout: "전투모 각 완료!",
        desc: "칼각으로 다림질한 전투모. 장착 시 최대 HP +10 및 3D 병사 전투모 착용."
      }
    ],
    [
      "kevlar_helmet",
      {
        id: "kevlar_helmet",
        name: "방탄헬멧",
        shortName: "방탄모",
        icon: "⛑️",
        rarity: "rare",
        type: "equipment",
        slot: "head",
        styleId: "armyhelmet",
        defaultQty: 1,
        bonuses: { maxHp: 25, slapstickPower: 0.08 },
        callout: "방탄헬멧 착용!",
        desc: "행보관 잔소리도 튕겨내는 든든한 방탄모. 최대 HP +25, 슬랩스틱 파워 +8% 및 3D 방탄모 착용."
      }
    ]
  ]);

  const TITLES = new Map([
    ["rookie_ace", { id: "rookie_ace", name: "신병 에이스", desc: "기력 회복 +10%", bonuses: { staminaRegen: 0.1 } }],
    ["angle_master", { id: "angle_master", name: "각 잡는 자", desc: "슬랩스틱 파워 +12%", bonuses: { slapstickPower: 0.12 } }],
    ["snow_king", { id: "snow_king", name: "제설왕", desc: "이동속도 +8%", bonuses: { speedMul: 0.08 } }],
    ["malnyeon_invincible", { id: "malnyeon_invincible", name: "말년 무적", desc: "최대 HP +20 · 파워 +15%", bonuses: { maxHp: 20, slapstickPower: 0.15 } }]
  ]);

  const OUTFITS = new Map([
    ["army-combat", { id: "army-combat", name: "전투복 (표준)", icon: "🪖", desc: "제404 생활대대 디지털 패턴 전투복" }],
    ["army-combat-f", { id: "army-combat-f", name: "전투복 B", icon: "🎖️", desc: "전투복 B형 실루엣" }],
    ["army-pt", { id: "army-pt", name: "활동복 / 체육복", icon: "🏃", desc: "아침 구보·풋살용 활동복" }],
    ["army-liner", { id: "army-liner", name: "깔깔이 (방상내피)", icon: "🧥", desc: "겨울 제설과 PX 오픈런의 필수품" }],
    ["army-cook", { id: "army-cook", name: "취사복", icon: "👨‍🍳", desc: "병영식당 오셰프 스타일 취사복" }],
    ["army-leave", { id: "army-leave", name: "휴가 사복", icon: "🧥", desc: "외출·휴가용 캐주얼 사복" }]
  ]);

  const VALID_SLOTS = new Set(["head", "tool", "footwear"]);
  const VALID_QUALITIES = new Set(["ultra", "high", "balanced"]);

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

  function defaultSystemState() {
    const inventory = {};
    for (const [id, item] of ITEMS) {
      inventory[id] = item.defaultQty;
    }
    return {
      v: 1,
      inventory,
      equipped: {
        head: "patrol_cap_gear",
        tool: "",
        footwear: ""
      },
      title: "rookie_ace",
      outfit: "army-combat",
      quickSlots: ["px_mandu", "matstar", "geonppang", "combat_ration"],
      trackedObjectiveId: null,
      visitedRooms: [],
      needs: {
        fatigue: 18,
        hunger: 24,
        tension: 32,
        standing: 55
      },
      settings: {
        graphicsQuality: "high",
        shadowsEnabled: true,
        exposure: 1.08,
        atmosphereGlow: 0.45,
        cameraSensitivity: 1.0
      }
    };
  }

  function sanitizeSystemState(raw) {
    const base = defaultSystemState();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

    if (Object.hasOwn(raw, "inventory") && raw.inventory && typeof raw.inventory === "object" && !Array.isArray(raw.inventory)) {
      for (const [id, item] of ITEMS) {
        if (Object.hasOwn(raw.inventory, id)) {
          const n = Number(raw.inventory[id]);
          if (Number.isFinite(n)) {
            base.inventory[id] = Math.max(0, Math.min(99, Math.floor(n)));
          }
        } else {
          base.inventory[id] = item.defaultQty;
        }
      }
    }

    if (Object.hasOwn(raw, "equipped") && raw.equipped && typeof raw.equipped === "object" && !Array.isArray(raw.equipped)) {
      for (const slot of VALID_SLOTS) {
        if (Object.hasOwn(raw.equipped, slot)) {
          const val = raw.equipped[slot];
          if (val === "") {
            base.equipped[slot] = "";
          } else if (typeof val === "string" && ITEMS.has(val) && ITEMS.get(val).slot === slot && base.inventory[val] > 0) {
            base.equipped[slot] = val;
          }
        }
      }
    }

    if (Object.hasOwn(raw, "title") && typeof raw.title === "string" && TITLES.has(raw.title)) {
      base.title = raw.title;
    }

    if (Object.hasOwn(raw, "outfit") && typeof raw.outfit === "string" && OUTFITS.has(raw.outfit)) {
      base.outfit = raw.outfit;
    }

    if (Object.hasOwn(raw, "quickSlots") && Array.isArray(raw.quickSlots)) {
      for (let i = 0; i < 4; i++) {
        const id = raw.quickSlots[i];
        if (typeof id === "string" && ITEMS.has(id)) {
          base.quickSlots[i] = id;
        }
      }
    }

    if (Object.hasOwn(raw, "trackedObjectiveId") && typeof raw.trackedObjectiveId === "string" && raw.trackedObjectiveId.length > 0 && raw.trackedObjectiveId.length <= 64) {
      base.trackedObjectiveId = raw.trackedObjectiveId;
    }

    if (Object.hasOwn(raw, "visitedRooms") && Array.isArray(raw.visitedRooms)) {
      const seen = new Set();
      for (const r of raw.visitedRooms) {
        if (typeof r === "string" && r.length > 0 && r.length <= 40) seen.add(r);
      }
      base.visitedRooms = [...seen];
    }

    if (Object.hasOwn(raw, "needs") && raw.needs && typeof raw.needs === "object" && !Array.isArray(raw.needs)) {
      const nd = raw.needs;
      for (const k of ["fatigue", "hunger", "tension", "standing"]) {
        if (Object.hasOwn(nd, k) && Number.isFinite(Number(nd[k]))) {
          base.needs[k] = Math.max(0, Math.min(100, Math.round(Number(nd[k]))));
        }
      }
    }

    if (Object.hasOwn(raw, "settings") && raw.settings && typeof raw.settings === "object" && !Array.isArray(raw.settings)) {
      const s = raw.settings;
      if (Object.hasOwn(s, "graphicsQuality") && typeof s.graphicsQuality === "string" && VALID_QUALITIES.has(s.graphicsQuality)) {
        base.settings.graphicsQuality = s.graphicsQuality;
      }
      if (Object.hasOwn(s, "shadowsEnabled") && typeof s.shadowsEnabled === "boolean") {
        base.settings.shadowsEnabled = s.shadowsEnabled;
      }
      if (Object.hasOwn(s, "exposure") && Number.isFinite(Number(s.exposure))) {
        base.settings.exposure = Math.max(0.8, Math.min(1.45, Number(s.exposure)));
      }
      if (Object.hasOwn(s, "atmosphereGlow") && Number.isFinite(Number(s.atmosphereGlow))) {
        base.settings.atmosphereGlow = Math.max(0, Math.min(1, Number(s.atmosphereGlow)));
      }
      if (Object.hasOwn(s, "cameraSensitivity") && Number.isFinite(Number(s.cameraSensitivity))) {
        base.settings.cameraSensitivity = Math.max(0.5, Math.min(2.0, Number(s.cameraSensitivity)));
      }
    }

    return base;
  }

  function createSystemEngine(initialRaw) {
    let state = sanitizeSystemState(initialRaw);
    const activeBuffs = new Map(); // buffId -> { id, name, desc, remaining, speedMulAdd, staminaRegenAdd, powerAdd }

    function loadFromStorage() {
      if (window.ArmyRank && typeof window.ArmyRank.getSystemData === "function") {
        const fromRank = window.ArmyRank.getSystemData();
        if (fromRank) {
          state = sanitizeSystemState(fromRank);
          return state;
        }
      }
      try {
        const storage = getStorage();
        if (!storage) return state;
        const raw = storage.getItem(SAVE_KEY);
        if (!raw) return state;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && Object.hasOwn(parsed, "system")) {
          state = sanitizeSystemState(parsed.system);
        }
      } catch (_) {
        state = defaultSystemState();
      }
      return state;
    }

    function persist() {
      const snapshot = getSnapshot();
      if (window.ArmyRank && typeof window.ArmyRank.setSystemData === "function") {
        window.ArmyRank.setSystemData(snapshot, true);
        return true;
      }
      try {
        const storage = getStorage();
        if (!storage) return false;
        let envelope = { v: 1, rank: "신병", xp: 0 };
        try {
          const prev = JSON.parse(storage.getItem(SAVE_KEY) || "null");
          if (prev && typeof prev === "object" && !Array.isArray(prev)) {
            envelope = prev;
          }
        } catch (_) {}
        envelope.system = snapshot;
        envelope.updatedAt = Date.now();
        storage.setItem(SAVE_KEY, JSON.stringify(envelope));
        return true;
      } catch (_) {
        return false;
      }
    }

    function getSnapshot() {
      return {
        v: 1,
        inventory: { ...state.inventory },
        equipped: { ...state.equipped },
        title: state.title,
        outfit: state.outfit,
        quickSlots: state.quickSlots.slice(),
        trackedObjectiveId: state.trackedObjectiveId,
        visitedRooms: state.visitedRooms.slice(),
        needs: { ...state.needs },
        settings: { ...state.settings }
      };
    }

    function getActiveBuffs() {
      return [...activeBuffs.values()].map((b) => ({ ...b }));
    }

    function tickBuffs(dt) {
      const step = Number.isFinite(dt) && dt > 0 ? Math.min(0.25, dt) : 0;
      let changed = false;
      for (const [id, b] of activeBuffs) {
        b.remaining -= step;
        if (b.remaining <= 0) {
          activeBuffs.delete(id);
          changed = true;
        }
      }
      return changed;
    }

    function getComputedStats(rankPerksOverride) {
      const perks = rankPerksOverride || (window.ArmyRank?.getPerks?.() || { sprintMul: 1, staminaRegen: 1, shockwaveMul: 1, invincible: false });
      let maxHp = 100;
      let speedMul = Number.isFinite(perks.sprintMul) ? perks.sprintMul : 1.0;
      let staminaRegen = Number.isFinite(perks.staminaRegen) ? perks.staminaRegen : 1.0;
      let slapstickPower = Number.isFinite(perks.shockwaveMul) ? perks.shockwaveMul : 1.0;

      for (const slot of VALID_SLOTS) {
        const itemId = state.equipped[slot];
        if (!itemId || !ITEMS.has(itemId)) continue;
        const b = ITEMS.get(itemId).bonuses || {};
        if (b.maxHp) maxHp += b.maxHp;
        if (b.speedMul) speedMul += b.speedMul;
        if (b.staminaRegen) staminaRegen += b.staminaRegen;
        if (b.slapstickPower) slapstickPower += b.slapstickPower;
      }

      const titleDef = TITLES.get(state.title);
      if (titleDef && titleDef.bonuses) {
        const tb = titleDef.bonuses;
        if (tb.maxHp) maxHp += tb.maxHp;
        if (tb.speedMul) speedMul += tb.speedMul;
        if (tb.staminaRegen) staminaRegen += tb.staminaRegen;
        if (tb.slapstickPower) slapstickPower += tb.slapstickPower;
      }

      for (const buff of activeBuffs.values()) {
        if (buff.speedMulAdd) speedMul += buff.speedMulAdd;
        if (buff.staminaRegenAdd) staminaRegen += buff.staminaRegenAdd;
        if (buff.powerAdd) slapstickPower += buff.powerAdd;
      }

      return {
        maxHp: Math.round(maxHp),
        speedMul: Number(speedMul.toFixed(3)),
        staminaRegen: Number(staminaRegen.toFixed(3)),
        slapstickPower: Number(slapstickPower.toFixed(3)),
        spirit: Math.round(100 * staminaRegen),
        invincible: Boolean(perks.invincible)
      };
    }

    function equipItem(itemId) {
      if (typeof itemId !== "string" || !ITEMS.has(itemId)) return { ok: false, reason: "invalid_item" };
      const item = ITEMS.get(itemId);
      if (item.type !== "equipment" || !VALID_SLOTS.has(item.slot)) return { ok: false, reason: "not_equipment" };
      if ((state.inventory[itemId] || 0) <= 0) return { ok: false, reason: "not_owned" };
      const already = state.equipped[item.slot] === itemId;
      state.equipped[item.slot] = already ? "" : itemId;
      persist();
      return { ok: true, equipped: !already, slot: item.slot, item };
    }

    function useItem(itemId) {
      if (typeof itemId !== "string" || !ITEMS.has(itemId)) return { ok: false, reason: "invalid_item" };
      const item = ITEMS.get(itemId);
      if (item.type === "equipment") {
        return equipItem(itemId);
      }
      const qty = state.inventory[itemId] || 0;
      if (qty <= 0) return { ok: false, reason: "empty" };
      state.inventory[itemId] = qty - 1;
      if (item.buff) {
        activeBuffs.set(item.buff.id, {
          id: item.buff.id,
          name: item.buff.name,
          desc: item.buff.desc,
          remaining: item.buff.dur,
          speedMulAdd: item.buff.speedMulAdd || 0,
          staminaRegenAdd: item.buff.staminaRegenAdd || 0,
          powerAdd: item.buff.powerAdd || 0
        });
      }
      // Wire authentic Private Second Class (이병) living needs directly to military consumables!
      if (itemId === "px_mandu") {
        adjustNeeds({ hunger: -35, tension: -12, fatigue: -6 }, false);
      } else if (itemId === "matstar") {
        adjustNeeds({ fatigue: -28, hunger: -10, tension: -5 }, false);
      } else if (itemId === "geonppang") {
        adjustNeeds({ hunger: -20, fatigue: -12 }, false);
      } else if (itemId === "combat_ration") {
        adjustNeeds({ hunger: -70, fatigue: -25, tension: -10, standing: 4 }, false);
      }
      persist();
      return {
        ok: true,
        consumed: true,
        remainingQty: state.inventory[itemId],
        hpRestore: item.hpRestore || 0,
        staminaRestore: item.staminaRestore || 0,
        needs: { ...state.needs },
        item
      };
    }

    function adjustNeeds(deltas, saveNow = true) {
      if (!deltas || typeof deltas !== "object" || Array.isArray(deltas)) return false;
      let changed = false;
      for (const k of ["fatigue", "hunger", "tension", "standing"]) {
        if (Object.hasOwn(deltas, k) && Number.isFinite(Number(deltas[k]))) {
          const next = Math.max(0, Math.min(100, Math.round(state.needs[k] + Number(deltas[k]))));
          if (next !== state.needs[k]) {
            state.needs[k] = next;
            changed = true;
          }
        }
      }
      if (changed && saveNow) persist();
      return changed;
    }

    function setQuickSlot(slotIndex, itemId) {
      if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > 3) return false;
      if (typeof itemId !== "string" || !ITEMS.has(itemId)) return false;
      state.quickSlots[slotIndex] = itemId;
      persist();
      return true;
    }

    function setTitle(titleId) {
      if (typeof titleId !== "string" || !TITLES.has(titleId)) return false;
      state.title = titleId;
      persist();
      return true;
    }

    function setOutfit(outfitId) {
      if (typeof outfitId !== "string" || !OUTFITS.has(outfitId)) return false;
      state.outfit = outfitId;
      persist();
      return true;
    }

    function setTrackedObjective(objId) {
      if (objId === null || objId === "") {
        state.trackedObjectiveId = null;
        persist();
        return true;
      }
      if (typeof objId !== "string" || objId.length > 64) return false;
      state.trackedObjectiveId = state.trackedObjectiveId === objId ? null : objId;
      persist();
      return true;
    }

    function recordVisitedRoom(roomId) {
      if (typeof roomId !== "string" || !roomId || roomId.length > 40) return false;
      if (state.visitedRooms.includes(roomId)) return false;
      state.visitedRooms.push(roomId);
      persist();
      return true;
    }

    function updateSettings(patch) {
      if (!patch || typeof patch !== "object" || Array.isArray(patch)) return false;
      let changed = false;
      if (Object.hasOwn(patch, "graphicsQuality") && typeof patch.graphicsQuality === "string" && VALID_QUALITIES.has(patch.graphicsQuality)) {
        state.settings.graphicsQuality = patch.graphicsQuality;
        changed = true;
      }
      if (Object.hasOwn(patch, "shadowsEnabled") && typeof patch.shadowsEnabled === "boolean") {
        state.settings.shadowsEnabled = patch.shadowsEnabled;
        changed = true;
      }
      if (Object.hasOwn(patch, "exposure") && Number.isFinite(Number(patch.exposure))) {
        state.settings.exposure = Math.max(0.8, Math.min(1.45, Number(patch.exposure)));
        changed = true;
      }
      if (Object.hasOwn(patch, "atmosphereGlow") && Number.isFinite(Number(patch.atmosphereGlow))) {
        state.settings.atmosphereGlow = Math.max(0, Math.min(1, Number(patch.atmosphereGlow)));
        changed = true;
      }
      if (Object.hasOwn(patch, "cameraSensitivity") && Number.isFinite(Number(patch.cameraSensitivity))) {
        state.settings.cameraSensitivity = Math.max(0.5, Math.min(2.0, Number(patch.cameraSensitivity)));
        changed = true;
      }
      if (changed) persist();
      return changed;
    }

    function restockConsumables() {
      for (const [id, item] of ITEMS) {
        if (item.type === "consumable") {
          state.inventory[id] = Math.max(state.inventory[id] || 0, item.defaultQty);
        }
      }
      persist();
      return true;
    }

    return {
      loadFromStorage,
      persist,
      getSnapshot,
      getActiveBuffs,
      tickBuffs,
      getComputedStats,
      equipItem,
      useItem,
      setQuickSlot,
      setTitle,
      setOutfit,
      setTrackedObjective,
      recordVisitedRoom,
      adjustNeeds,
      updateSettings,
      restockConsumables
    };
  }

  function resolveRoutinePhase(totalMinutes) {
    const mins = Number.isFinite(totalMinutes) ? ((Math.floor(totalMinutes) % 1440) + 1440) % 1440 : 500;
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    const clock = hh + ":" + mm;
    if (mins >= 360 && mins < 420) return { clock, phase: "06:00 기상 & 아침 점호", tip: "생활관 모포 90° 정리 후 연병장 집합!" };
    if (mins >= 420 && mins < 510) return { clock, phase: "07:00 병영식당 배식", tip: "병영식당 식판 배식 · 아침 짬밥 식사" };
    if (mins >= 510 && mins < 720) return { clock, phase: "08:30 오전 일과", tip: "제설·보급·정비 과업 및 행보관 순찰 주의" };
    if (mins >= 720 && mins < 810) return { clock, phase: "12:00 점심 & PX 눈치싸움", tip: "병영식당 식사 & 충성클럽 PX 냉동 오픈런" };
    if (mins >= 810 && mins < 1050) return { clock, phase: "13:30 오후 일과", tip: "체력단련실·솔바람 풋살·부대 시설 정비" };
    if (mins >= 1050 && mins < 1290) return { clock, phase: "17:30 개인정비", tip: "생활관 TV·세면장 빨래·마을 면회실 휴식" };
    if (mins >= 1290 && mins < 1320) return { clock, phase: "21:30 청소 & 저녁 점호", tip: "복도 청소·슬리퍼 정렬·당직사관 관등성명!" };
    return { clock, phase: "22:00 취침 & 02:00 새벽 불침번", tip: "소등 시간 · 생활관 복도 및 위병소 야간 경계" };
  }

  window.ArmySystemState = {
    SAVE_KEY,
    ITEMS,
    TITLES,
    OUTFITS,
    RARITY_META,
    defaultSystemState,
    sanitizeSystemState,
    createSystemEngine,
    resolveRoutinePhase
  };

  const K = window.KRPG;
  if (!K || typeof K.onBuilt !== "function") return;

  K.onBuilt(() => {
    const T = K.T;
    const P = K.player;
    const hud = document.getElementById("hud");
    if (!T || !P || !hud) return;

    const engine = createSystemEngine();
    engine.loadFromStorage();

    const TABS = [
      { id: "character", key: "1", icon: "🎖️", label: "캐릭터" },
      { id: "inventory", key: "2", icon: "🎒", label: "가방" },
      { id: "quests", key: "3", icon: "📋", label: "퀘스트" },
      { id: "worldmap", key: "4", icon: "🗺️", label: "월드맵" },
      { id: "controls", key: "5", icon: "🎮", label: "조작법" },
      { id: "settings", key: "6", icon: "⚙️", label: "설정" }
    ];

    const ROOM_INFO = new Map([
      ["barracks", { ko: "제404 생활관", role: "생활·관물대 구역", desc: "침상과 6개 관물대, TV, 선임들의 일상이 펼쳐지는 핵심 내무반." }],
      ["px", { ko: "충성클럽 PX", role: "보급·매점 구역", desc: "냉동만두·전자레인지·맛스타가 모여 있는 병영 최고의 성지." }],
      ["canteen", { ko: "병영식당", role: "취사·배식 구역", desc: "오셰프의 짬밥 배식대와 식탁이 늘어선 식당 홀." }],
      ["gym", { ko: "체력단련실", role: "체력·미니게임 구역", desc: "런닝머신·벤치프레스·덤벨 등 4종 체력 리듬 미니게임 공간." }],
      ["hq", { ko: "행정반", role: "지휘·작전 구역", desc: "행보관 김원사의 책상과 작전상황판이 있는 부대 심장부." }],
      ["guard_post", { ko: "위병소", role: "정문·경계 구역", desc: "위병 조장 박상병이 지키는 부대 출입 통제소와 차단기." }],
      ["supply_shed", { ko: "보급창고·제설장비고", role: "제설·보급 구역", desc: "넉가래, 제설삽, 전투식량 상자가 가득한 보급 창고." }],
      ["washroom", { ko: "화장실·세면장", role: "위생·세면 구역", desc: "타일 세면대, 대형 거울, 샤워부스가 갖춰진 세면장." }],
      ["ammo_depot", { ko: "탄약고·보급고", role: "보안·장비 구역", desc: "철제 랙과 국방색 탄약상자, 경고 표지가 설치된 보안 창고." }],
      ["parade_podium", { ko: "연병장 단상", role: "지휘·점호 구역", desc: "태극기·부대기와 지휘 마이크가 설치된 연병장 연설 단상." }],
      ["village_shop", { ko: "마을 상점·면회실", role: "마을·휴식 구역", desc: "산골 상점 아주머니가 운영하는 면회 매점과 휴식 공간." }],
      ["village_hall", { ko: "마을 회관", role: "마을·커뮤니티 구역", desc: "이장님이 맞이하는 정겨운 좌식 마을 회관." }]
    ]);

    const OBJECTIVES = [
      { id: "obj_hq", kind: "story", title: "행정반 행보관 전입 보고", desc: "행정반에 입장해 행보관 김원사에게 전입 신고를 올리세요.", x: 100, z: -25, roomId: "hq" },
      { id: "obj_px", kind: "daily", title: "충성클럽 PX 냉동 보급 확인", desc: "충성클럽 PX 내부 전자레인지와 보급 매대를 확인하세요.", x: 50, z: -65, roomId: "px" },
      { id: "obj_barracks", kind: "story", title: "생활관 관물대 90.0° 점검", desc: "제404 생활관으로 이동해 내무반 침상과 관물대를 둘러보세요.", x: -70, z: -95, roomId: "barracks" },
      { id: "obj_guard", kind: "daily", title: "위병소 경계근무 합동 순찰", desc: "정문 위병소를 방문해 위병 조장 박상병과 교대 점검을 하세요.", x: 185, z: -5, roomId: "guard_post" },
      { id: "obj_supply", kind: "daily", title: "제설장비고 넉가래 점검", desc: "보급창고·제설장비고에서 폭설 대비 장비를 점검하세요.", x: -140, z: 35, roomId: "supply_shed" },
      { id: "obj_village", kind: "daily", title: "산골 마을 상점·회관 방문", desc: "부대 밖 마을 상점과 마을 회관을 탐방해 주민들과 인사하세요.", x: 575, z: -272, roomId: "village_shop" },
      { id: "obj_futsal", kind: "daily", title: "솔바람 풋살장 5회 슛 도전", desc: "풋살장에서 드리블과 슛으로 최고 득점 메달에 도전하세요.", x: 119, z: 135, roomId: null },
      { id: "obj_gym", kind: "daily", title: "체력단련실 4종 리듬 기록", desc: "체력단련실 내부 기구 앞에서 리듬 퍼즐에 도전하세요.", x: 72, z: 100, roomId: "gym" }
    ];

    function getTrackedObjective() {
      const id = engine.getSnapshot().trackedObjectiveId;
      if (!id) return null;
      return OBJECTIVES.find((o) => o.id === id) || null;
    }

    /* ===================== 1. 3D Photorealistic Objective Waypoint Beacon ===================== */
    // Strictly MeshStandardMaterial — ZERO MeshToonMaterial, ZERO cartoon ink outlines!
    const beaconGroup = new T.Group();
    beaconGroup.name = "army-objective-beacon";
    beaconGroup.visible = false;

    const beaconRingMat = new T.MeshStandardMaterial({
      color: "#f2cb6e",
      emissive: "#d8a234",
      emissiveIntensity: 0.95,
      roughness: 0.34,
      metalness: 0.45
    });
    const beaconRing = new T.Mesh(new T.TorusGeometry(1.15, 0.08, 12, 32), beaconRingMat);
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.y = 0.16;

    const beaconBeamMat = new T.MeshStandardMaterial({
      color: "#7be8cf",
      emissive: "#44d4b4",
      emissiveIntensity: 0.85,
      roughness: 0.3,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22,
      side: T.DoubleSide,
      depthWrite: false
    });
    const beaconBeam = new T.Mesh(new T.CylinderGeometry(0.18, 0.72, 16, 18, 1, true), beaconBeamMat);
    beaconBeam.position.y = 8.1;

    const beaconDiamondMat = new T.MeshStandardMaterial({
      color: "#ffe494",
      emissive: "#e3b142",
      emissiveIntensity: 1.0,
      roughness: 0.24,
      metalness: 0.55
    });
    const beaconDiamond = new T.Mesh(new T.OctahedronGeometry(0.52, 0), beaconDiamondMat);
    beaconDiamond.position.y = 3.2;

    beaconGroup.add(beaconRing, beaconBeam, beaconDiamond);
    K.scene.add(beaconGroup);

    let lastArrivalBeaconId = null;
    function syncBeaconPosition() {
      const tracked = getTrackedObjective();
      if (!tracked) {
        beaconGroup.visible = false;
        lastArrivalBeaconId = null;
        return;
      }
      const gy = typeof K.hAt === "function" ? K.hAt(tracked.x, tracked.z) : 9;
      beaconGroup.position.set(tracked.x, Number.isFinite(gy) ? gy : 9, tracked.z);
      beaconGroup.visible = true;
    }

    /* ===================== 2. Apply Live Settings & Equipment to Engine ===================== */
    function applyStyleFromGear() {
      if (!K.style || typeof K.style.wear !== "function" || !K.style.state) return;
      const headGear = engine.getSnapshot().equipped.head;
      const item = headGear ? ITEMS.get(headGear) : null;
      const wantStyleId = item && item.styleId ? item.styleId : "";
      const curHat = K.style.state.hat || "";
      if (wantStyleId && curHat !== wantStyleId) {
        K.style.wear(wantStyleId);
      } else if (!wantStyleId && (curHat === "patrolcap" || curHat === "armyhelmet")) {
        K.style.wear(curHat);
      }
    }

    function applyOutfitToAvatar(outfitId, announce = false) {
      if (!OUTFITS.has(outfitId)) return false;
      engine.setOutfit(outfitId);
      const presets = window.SCHOOL?.avatar?.presets;
      const preset = Array.isArray(presets) ? presets.find((p) => p.id === outfitId) : null;
      if (preset && K.avatar && typeof K.avatar.apply === "function") {
        const cur = K.avatar.profile || {};
        const nextProfile = {
          ...cur,
          body: preset.body,
          head: preset.head,
          top: preset.top,
          legs: preset.legs,
          feet: preset.feet,
          preset: preset.id,
          colors: { ...(cur.colors || {}), ...(preset.colors || {}) }
        };
        Promise.resolve(K.avatar.apply(nextProfile))
          .then(() => {
            if (Array.isArray(preset.style) && K.style?.state) {
              for (const sl of ["hat", "neck", "outer"]) {
                const want = preset.style.find((id) => K.style.item?.(id)?.slot === sl) || "";
                const curS = K.style.state[sl] || "";
                if (want && curS !== want) K.style.wear(want);
                else if (!want && curS) K.style.wear(curS);
              }
            }
          })
          .catch(() => {});
      }
      if (announce) {
        if (K.armyAudio?.playSfx) K.armyAudio.playSfx("equip");
        if (K.toast) K.toast("👕 복장 변경: " + OUTFITS.get(outfitId).name);
      }
      return true;
    }

    function applyAllSettingsToEngine() {
      const s = engine.getSnapshot().settings;
      if (K.armyPBR) {
        if (typeof K.armyPBR.setQuality === "function") K.armyPBR.setQuality(s.graphicsQuality);
        if (typeof K.armyPBR.setShadowsEnabled === "function") K.armyPBR.setShadowsEnabled(s.shadowsEnabled);
        if (typeof K.armyPBR.setExposure === "function") K.armyPBR.setExposure(s.exposure);
        if (typeof K.armyPBR.setAtmosphereGlow === "function") K.armyPBR.setAtmosphereGlow(s.atmosphereGlow);
      }
      K.camSensitivity = s.cameraSensitivity;
      syncStatsToEngine();
    }

    function syncStatsToEngine() {
      const stats = engine.getComputedStats();
      if (!K.armyHUD?.isSprintToggled?.()) {
        K.speedMul = stats.speedMul;
      }
      if (K.armyHUD?.syncMaxHp) {
        K.armyHUD.syncMaxHp(stats.maxHp);
      }
      if (window.ArmyRank?.syncHudChip) {
        window.ArmyRank.syncHudChip();
      }
    }

    /* ===================== 3. Live Bottom-Center [1][2][3][4] Quick-Slot Hotbar ===================== */
    const hotbar = document.createElement("div");
    hotbar.id = "army-hotbar";
    hotbar.dataset.testid = "hud-hotbar";
    hotbar.setAttribute("role", "toolbar");
    hotbar.setAttribute("aria-label", "퀵슬롯 [1~4]");
    hud.appendChild(hotbar);

    function triggerQuickSlot(slotIdx) {
      const snap = engine.getSnapshot();
      const itemId = snap.quickSlots[slotIdx];
      if (!itemId || !ITEMS.has(itemId)) return false;
      const res = engine.useItem(itemId);
      if (!res.ok) {
        if (K.armyAudio?.playUiClick) K.armyAudio.playUiClick(320);
        if (K.toast) K.toast("⚠️ " + ITEMS.get(itemId).name + " 수량이 부족합니다! (가방에서 보급)");
        return false;
      }
      if (res.consumed) {
        if (K.armyHUD?.heal) K.armyHUD.heal(res.hpRestore, res.staminaRestore);
        if (K.armyAudio?.playSfx) K.armyAudio.playSfx("use");
        if (K.armyHUD?.spawnCallout) K.armyHUD.spawnCallout(res.item.callout || res.item.shortName, "gold");
        if (K.toast) K.toast(res.item.icon + " " + res.item.name + " 사용! (" + (res.item.buff ? res.item.buff.desc : "회복 완료") + ")");
      } else {
        applyStyleFromGear();
        if (K.armyAudio?.playSfx) K.armyAudio.playSfx("equip");
        if (K.armyHUD?.spawnCallout) K.armyHUD.spawnCallout(res.equipped ? res.item.callout : res.item.shortName + " 해제", "salute");
        if (K.toast) K.toast(res.item.icon + " " + res.item.name + (res.equipped ? " 장착!" : " 해제"));
      }
      syncStatsToEngine();
      renderHotbar();
      if (menuOpen) renderActiveTab();
      return true;
    }

    function renderHotbar() {
      const snap = engine.getSnapshot();
      const buffs = new Set(engine.getActiveBuffs().map((b) => b.id));
      hotbar.replaceChildren();
      for (let i = 0; i < 4; i++) {
        const itemId = snap.quickSlots[i];
        const item = itemId ? ITEMS.get(itemId) : null;
        const qty = item ? snap.inventory[item.id] || 0 : 0;
        const isEquipped = item && item.type === "equipment" && snap.equipped[item.slot] === item.id;
        const isBuffOn = Boolean(item && item.buff && buffs.has(item.buff.id));
        const rMeta = item ? RARITY_META.get(item.rarity) : RARITY_META.get("common");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "army-hotbar-slot" + (isBuffOn ? " buff-active" : "") + (isEquipped ? " is-equipped" : "") + (qty <= 0 ? " is-empty" : "");
        btn.dataset.slot = String(i + 1);
        btn.dataset.item = item ? item.id : "";
        btn.style.setProperty("--slot-rarity", rMeta.color);
        btn.title = item ? `[${i + 1}] ${item.name} — ${item.desc}` : `슬롯 ${i + 1}`;
        btn.innerHTML =
          '<span class="army-hotbar-key">' + (i + 1) + "</span>" +
          '<span class="army-hotbar-icon">' + (item ? item.icon : "·") + "</span>" +
          '<span class="army-hotbar-name">' + (item ? item.shortName : "비어있음") + "</span>" +
          '<span class="army-hotbar-qty">' + (item ? (item.type === "equipment" ? (isEquipped ? "ON" : "장비") : "x" + qty) : "") + "</span>";
        btn.addEventListener("mouseenter", () => K.armyAudio?.playUiHover?.());
        btn.addEventListener("click", () => {
          K.armyAudio?.unlock?.();
          triggerQuickSlot(i);
        });
        hotbar.appendChild(btn);
      }
      if (K.armyHUD?.alignHudLanes) K.armyHUD.alignHudLanes();
    }

    /* ===================== 4. Online-Game 6-Tab System Menu DOM ===================== */
    const backdrop = document.createElement("div");
    backdrop.id = "army-system-menu-backdrop";
    backdrop.dataset.testid = "system-menu";
    backdrop.hidden = true;
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "군대 RPG 온라인 시스템 메뉴");

    backdrop.innerHTML =
      '<div id="army-system-menu" class="army-sys-panel">' +
      '  <div class="army-sys-topbar">' +
      '    <div class="army-sys-brand">' +
      '      <span class="army-sys-emblem">★</span>' +
      '      <div>' +
      '        <div class="army-sys-title">제404 생활대대 · COMMAND SYSTEM</div>' +
      '        <div class="army-sys-sub" id="army-sys-status-line">신병 · 0 XP · 신병 에이스</div>' +
      '      </div>' +
      '    </div>' +
      '    <div class="army-sys-top-right">' +
      '      <div class="army-sys-buff-pills" id="army-sys-buff-pills"></div>' +
      '      <span class="army-sys-kbd-hint">[1~6] 탭 · [ESC] 닫기</span>' +
      '      <button type="button" id="army-sys-close" class="army-sys-close-btn" aria-label="메뉴 닫기">✕ 닫기</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="army-sys-body">' +
      '    <nav class="army-sys-rail" id="army-sys-rail" role="tablist" aria-label="시스템 메뉴 탭"></nav>' +
      '    <main class="army-sys-content" id="army-sys-content"></main>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(backdrop);

    const railEl = document.getElementById("army-sys-rail");
    const contentEl = document.getElementById("army-sys-content");
    const statusLineEl = document.getElementById("army-sys-status-line");
    const buffPillsEl = document.getElementById("army-sys-buff-pills");
    const closeBtn = document.getElementById("army-sys-close");

    let menuOpen = false;
    let activeTab = "character";
    let selectedItemId = "px_mandu";
    let selectedMapRoomId = "hq";

    // Build 6 Tab Buttons
    const tabButtons = new Map();
    for (const tab of TABS) {
      const b = document.createElement("button");
      b.type = "button";
      b.id = "army-tab-" + tab.id;
      b.className = "army-sys-tab";
      b.dataset.tab = tab.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(tab.id === activeTab));
      b.innerHTML =
        '<span class="army-sys-tab-icon">' + tab.icon + "</span>" +
        '<span class="army-sys-tab-label">' + tab.label + "</span>" +
        '<span class="army-sys-tab-key">' + tab.key + "</span>";
      b.addEventListener("mouseenter", () => K.armyAudio?.playUiHover?.());
      b.addEventListener("click", () => {
        K.armyAudio?.playUiClick?.(620);
        selectTab(tab.id);
      });
      railEl.appendChild(b);
      tabButtons.set(tab.id, b);
    }

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        K.armyAudio?.playUiClick?.(480);
        setMenuOpen(false);
      }
    });
    closeBtn.addEventListener("click", () => {
      K.armyAudio?.playUiClick?.(480);
      setMenuOpen(false);
    });

    function selectTab(tabId) {
      if (!tabButtons.has(tabId)) return false;
      activeTab = tabId;
      for (const [id, b] of tabButtons) {
        b.setAttribute("aria-selected", String(id === activeTab));
        b.classList.toggle("active", id === activeTab);
      }
      renderActiveTab();
      return true;
    }

    function setMenuOpen(open, tabId) {
      const next = Boolean(open);
      menuOpen = next;
      backdrop.hidden = !next;
      if (K.armyHUD?.setMenuButtonState) K.armyHUD.setMenuButtonState(next);
      if (next) {
        if (typeof P.clearInput === "function") P.clearInput();
        if (tabId && tabButtons.has(tabId)) activeTab = tabId;
        selectTab(activeTab);
      } else {
        if (typeof P.clearInput === "function") P.clearInput();
        renderHotbar();
      }
      return menuOpen;
    }

    function updateTopbarStatus() {
      const rankSt = window.ArmyRank?.getState?.() || { rank: "신병", totalXp: 0 };
      const snap = engine.getSnapshot();
      const titleObj = TITLES.get(snap.title);
      statusLineEl.textContent =
        rankSt.rank + " · " + (rankSt.totalXp || 0) + " XP · 칭호 [" + (titleObj ? titleObj.name : "신병 에이스") + "] · 방문 " + snap.visitedRooms.length + "/12";
      buffPillsEl.replaceChildren();
      for (const b of engine.getActiveBuffs()) {
        const pill = document.createElement("span");
        pill.className = "army-sys-buff-pill";
        pill.textContent = "✦ " + b.name + " " + Math.ceil(b.remaining) + "s";
        buffPillsEl.appendChild(pill);
      }
    }

    /* ===================== TAB 1: 캐릭터 / 프로필 ===================== */
    function renderCharacterTab() {
      const rankApi = window.ArmyRank;
      const rankSt = rankApi?.getState?.() || { rank: "신병", totalXp: 0, qteCleared: 0, slapstickHits: 0 };
      const ranks = rankApi?.RANKS || [];
      const curRankIdx = Math.max(0, ranks.findIndex((r) => r.id === rankSt.rank));
      const curRank = ranks[curRankIdx] || { id: "신병", en: "Recruit", badge: "▬", minXp: 0, perkKo: "기본 군기" };
      const nextRank = ranks[curRankIdx + 1] || null;
      const xpVal = rankSt.totalXp || 0;
      const xpPct = nextRank
        ? Math.max(0, Math.min(100, ((xpVal - curRank.minXp) / Math.max(1, nextRank.minXp - curRank.minXp)) * 100))
        : 100;
      const stats = engine.getComputedStats();
      const vitals = K.armyHUD?.getVitals?.() || { hp: stats.maxHp, maxHp: stats.maxHp, stamina: 100 };
      const snap = engine.getSnapshot();

      const wrap = document.createElement("div");
      wrap.className = "army-sys-grid-2";

      const needs = snap.needs || { fatigue: 18, hunger: 24, tension: 32, standing: 55 };
      const routine = resolveRoutinePhase(K.clock ? K.clock.minutes : 500);

      // Left column: Status Card + Private Living Needs & 24h Routine + RPG Stats + Rank Perks
      const left = document.createElement("div");
      left.className = "army-sys-col";
      left.innerHTML =
        '<section class="army-sys-card army-char-hero">' +
        '  <div class="army-char-insignia">' + curRank.badge + "</div>" +
        '  <div class="army-char-id">' +
        '    <div class="army-char-rank-row"><span class="army-char-rank">' + curRank.id + '</span><span class="army-char-en">' + curRank.en + '</span><span class="army-char-title-chip">' + (TITLES.get(snap.title)?.name || "") + "</span></div>" +
        '    <div class="army-char-xp-meta"><span>공적 경험치 ' + xpVal + ' XP</span><span>' + (nextRank ? "다음 진급(" + nextRank.id + "): " + nextRank.minXp + " XP" : "최고 계급 달성 ★") + "</span></div>" +
        '    <div class="army-sys-bar"><div class="army-sys-bar-fill" style="width:' + xpPct.toFixed(1) + '%"></div></div>' +
        "  </div>" +
        "</section>" +
        '<section class="army-sys-card">' +
        '  <div class="army-sec-head"><h3 class="army-sys-sec-title">이병 병영 생활 지표 (PRIVATE LIFE SIM)</h3><span class="army-sys-pill">' + routine.clock + " · " + routine.phase + "</span></div>" +
        '  <div class="army-routine-tip">' + routine.tip + "</div>" +
        '  <div class="army-needs-grid">' +
        '    <div class="army-need-item"><div class="army-need-head"><span>😴 피로도</span><strong>' + needs.fatigue + '%</strong></div><div class="army-sys-bar"><div class="army-sys-bar-fill need-fatigue" style="width:' + needs.fatigue + '%"></div></div></div>' +
        '    <div class="army-need-item"><div class="army-need-head"><span>🍚 배고픔</span><strong>' + needs.hunger + '%</strong></div><div class="army-sys-bar"><div class="army-sys-bar-fill need-hunger" style="width:' + needs.hunger + '%"></div></div></div>' +
        '    <div class="army-need-item"><div class="army-need-head"><span>👀 눈치/긴장</span><strong>' + needs.tension + '%</strong></div><div class="army-sys-bar"><div class="army-sys-bar-fill need-tension" style="width:' + needs.tension + '%"></div></div></div>' +
        '    <div class="army-need-item"><div class="army-need-head"><span>🎖️ 군기/신뢰</span><strong>' + needs.standing + '%</strong></div><div class="army-sys-bar"><div class="army-sys-bar-fill need-standing" style="width:' + needs.standing + '%"></div></div></div>' +
        "  </div>" +
        "</section>" +
        '<section class="army-sys-card">' +
        '  <h3 class="army-sys-sec-title">전투 & 병영 능력치 (LIVE STATS)</h3>' +
        '  <div class="army-stat-grid">' +
        '    <div class="army-stat-box"><span>체력 (HP)</span><strong>' + vitals.hp + " / " + stats.maxHp + "</strong></div>" +
        '    <div class="army-stat-box"><span>스태미나</span><strong>' + vitals.stamina + "%</strong></div>" +
        '    <div class="army-stat-box"><span>기력 / 정신력</span><strong>' + stats.spirit + "</strong></div>" +
        '    <div class="army-stat-box"><span>슬랩스틱 파워</span><strong>x' + stats.slapstickPower.toFixed(2) + "</strong></div>" +
        '    <div class="army-stat-box"><span>이동 속도</span><strong>x' + stats.speedMul.toFixed(2) + "</strong></div>" +
        '    <div class="army-stat-box"><span>무적 / 은신</span><strong>' + (stats.invincible ? "활성 ★" : "대기") + "</strong></div>" +
        "  </div>" +
        "</section>" +
        '<section class="army-sys-card">' +
        '  <h3 class="army-sys-sec-title">5단계 계급 특전 (RANK PERKS)</h3>' +
        '  <div class="army-perk-list">' +
        ranks
          .map((r, i) => {
            const unlocked = i <= curRankIdx;
            return (
              '<div class="army-perk-row' + (unlocked ? " unlocked" : "") + '">' +
              '<span class="army-perk-badge">' + r.badge + " " + r.id + "</span>" +
              '<span class="army-perk-desc">' + r.perkKo + "</span>" +
              '<span class="army-perk-state">' + (unlocked ? "해금" : r.minXp + " XP") + "</span>" +
              "</div>"
            );
          })
          .join("") +
        "  </div>" +
        "</section>";

      // Right column: Live Costume Switcher + Equipment Loadout + Title Selector
      const right = document.createElement("div");
      right.className = "army-sys-col";

      // Costume switcher
      const outfitSec = document.createElement("section");
      outfitSec.className = "army-sys-card";
      outfitSec.innerHTML = '<div class="army-sec-head"><h3 class="army-sys-sec-title">3D 병사 복장 선택 (LIVE COSTUME)</h3><button type="button" class="army-mini-btn" id="army-open-wardrobe">세부 꾸미기</button></div>';
      const outfitGrid = document.createElement("div");
      outfitGrid.className = "army-chip-grid";
      for (const o of OUTFITS.values()) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "army-select-chip" + (snap.outfit === o.id ? " active" : "");
        btn.dataset.outfit = o.id;
        btn.innerHTML = "<span>" + o.icon + " " + o.name + "</span><small>" + o.desc + "</small>";
        btn.addEventListener("mouseenter", () => K.armyAudio?.playUiHover?.());
        btn.addEventListener("click", () => {
          applyOutfitToAvatar(o.id, true);
          renderActiveTab();
        });
        outfitGrid.appendChild(btn);
      }
      outfitSec.appendChild(outfitGrid);

      // Equipment loadout
      const gearSec = document.createElement("section");
      gearSec.className = "army-sys-card";
      gearSec.innerHTML = '<h3 class="army-sys-sec-title">장착 장비 (EQUIPMENT)</h3>';
      const gearList = document.createElement("div");
      gearList.className = "army-gear-slots";
      const slotLabels = [
        ["head", "머리 장비", ["patrol_cap_gear", "kevlar_helmet"]],
        ["tool", "특수 도구", ["golden_shovel"]],
        ["footwear", "활동화", ["malnyeon_slipper"]]
      ];
      for (const [slot, label, candidates] of slotLabels) {
        const curId = snap.equipped[slot];
        const row = document.createElement("div");
        row.className = "army-gear-row";
        const lbl = document.createElement("div");
        lbl.className = "army-gear-label";
        lbl.textContent = label + (curId && ITEMS.has(curId) ? " · " + ITEMS.get(curId).name : " · 미착용");
        row.appendChild(lbl);
        const btns = document.createElement("div");
        btns.className = "army-gear-btns";
        for (const cid of candidates) {
          const it = ITEMS.get(cid);
          const on = curId === cid;
          const b = document.createElement("button");
          b.type = "button";
          b.className = "army-mini-btn" + (on ? " active" : "");
          b.dataset.equip = cid;
          b.textContent = it.icon + " " + it.name + (on ? " (장착중)" : " 장착");
          b.addEventListener("click", () => {
            const res = engine.equipItem(cid);
            if (res.ok) {
              applyStyleFromGear();
              syncStatsToEngine();
              K.armyAudio?.playSfx?.("equip");
              K.toast?.(it.icon + " " + it.name + (res.equipped ? " 장착 완료!" : " 해제"));
              renderHotbar();
              renderActiveTab();
            }
          });
          btns.appendChild(b);
        }
        row.appendChild(btns);
        gearList.appendChild(row);
      }
      gearSec.appendChild(gearList);

      // Title switcher
      const titleSec = document.createElement("section");
      titleSec.className = "army-sys-card";
      titleSec.innerHTML = '<h3 class="army-sys-sec-title">칭호 선택 (TITLES)</h3>';
      const titleGrid = document.createElement("div");
      titleGrid.className = "army-chip-grid";
      for (const t of TITLES.values()) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "army-select-chip" + (snap.title === t.id ? " active" : "");
        b.dataset.titleId = t.id;
        b.innerHTML = "<span>🏅 " + t.name + "</span><small>" + t.desc + "</small>";
        b.addEventListener("click", () => {
          engine.setTitle(t.id);
          syncStatsToEngine();
          K.armyAudio?.playSfx?.("equip");
          K.toast?.("🏅 칭호 변경: " + t.name);
          renderActiveTab();
        });
        titleGrid.appendChild(b);
      }
      titleSec.appendChild(titleGrid);

      right.append(outfitSec, gearSec, titleSec);
      wrap.append(left, right);
      contentEl.replaceChildren(wrap);

      const wardBtn = document.getElementById("army-open-wardrobe");
      if (wardBtn) {
        wardBtn.addEventListener("click", () => {
          setMenuOpen(false);
          if (K.avatar && typeof K.avatar.open === "function") K.avatar.open(false);
        });
      }
    }

    /* ===================== TAB 2: 가방 / 인벤토리 & 퀵슬롯 ===================== */
    function renderInventoryTab() {
      const snap = engine.getSnapshot();
      if (!ITEMS.has(selectedItemId)) selectedItemId = "px_mandu";
      const selItem = ITEMS.get(selectedItemId);
      const selQty = snap.inventory[selItem.id] || 0;
      const selRarity = RARITY_META.get(selItem.rarity);
      const selEquipped = selItem.type === "equipment" && snap.equipped[selItem.slot] === selItem.id;

      const wrap = document.createElement("div");
      wrap.className = "army-inv-layout";

      // Left: Rarity-bordered RPG Inventory Grid
      const gridPanel = document.createElement("section");
      gridPanel.className = "army-sys-card";
      gridPanel.innerHTML =
        '<div class="army-sec-head">' +
        '  <h3 class="army-sys-sec-title">보급품 & 장비 인벤토리</h3>' +
        '  <button type="button" class="army-mini-btn" id="army-inv-restock">📦 PX 보급 재충전</button>' +
        "</div>";

      const grid = document.createElement("div");
      grid.className = "army-inv-grid";
      for (const item of ITEMS.values()) {
        const qty = snap.inventory[item.id] || 0;
        const rMeta = RARITY_META.get(item.rarity);
        const equipped = item.type === "equipment" && snap.equipped[item.slot] === item.id;
        const slotIdx = snap.quickSlots.indexOf(item.id);
        const card = document.createElement("button");
        card.type = "button";
        card.className = "army-inv-tile" + (item.id === selectedItemId ? " selected" : "") + (qty <= 0 ? " depleted" : "");
        card.dataset.itemId = item.id;
        card.style.setProperty("--rarity-color", rMeta.color);
        card.style.setProperty("--rarity-border", rMeta.border);
        card.innerHTML =
          '<div class="army-inv-top"><span class="army-inv-rarity">' + rMeta.ko + "</span>" +
          (slotIdx >= 0 ? '<span class="army-inv-qbadge">[' + (slotIdx + 1) + "]</span>" : "") + "</div>" +
          '<div class="army-inv-icon">' + item.icon + "</div>" +
          '<div class="army-inv-name">' + item.name + "</div>" +
          '<div class="army-inv-qty">' + (equipped ? "장착중 ★" : item.type === "equipment" ? "전용 장비" : "보유 x" + qty) + "</div>";
        card.addEventListener("mouseenter", () => K.armyAudio?.playUiHover?.());
        card.addEventListener("click", () => {
          K.armyAudio?.playUiClick?.(600);
          selectedItemId = item.id;
          renderInventoryTab();
        });
        grid.appendChild(card);
      }
      gridPanel.appendChild(grid);

      // Right: Item Inspector & Quick-Slot Assignment
      const detail = document.createElement("section");
      detail.className = "army-sys-card army-inv-detail";
      detail.style.setProperty("--rarity-color", selRarity.color);
      detail.innerHTML =
        '<div class="army-inv-detail-head">' +
        '  <div class="army-inv-detail-icon">' + selItem.icon + "</div>" +
        '  <div>' +
        '    <div class="army-inv-detail-rarity">' + selRarity.ko + " · " + (selItem.type === "equipment" ? "장비 아이템" : "소비 아이템") + "</div>" +
        '    <h3 class="army-inv-detail-name">' + selItem.name + "</h3>" +
        "  </div>" +
        "</div>" +
        '<p class="army-inv-detail-desc">' + selItem.desc + "</p>" +
        '<div class="army-inv-meta-line"><span>보유 수량: <strong>' + selQty + '</strong></span><span>상태: <strong>' + (selEquipped ? "장착중" : selItem.type === "equipment" ? "보관중" : "사용 가능") + "</strong></span></div>" +
        '<button type="button" id="army-inv-action-btn" class="army-primary-btn"' + (selQty <= 0 ? " disabled" : "") + ">" +
        (selItem.type === "equipment" ? (selEquipped ? "장비 해제하기" : "장비 장착하기 (EQUIP)") : "지금 사용하기 (USE)") +
        "</button>" +
        '<div class="army-qslot-assign">' +
        '  <div class="army-sys-sec-title">하단 퀵슬롯 배정 ([1] ~ [4])</div>' +
        '  <div class="army-qslot-btns" id="army-qslot-btns"></div>' +
        "</div>";

      const qBtns = detail.querySelector("#army-qslot-btns");
      for (let i = 0; i < 4; i++) {
        const assigned = snap.quickSlots[i] === selItem.id;
        const curItem = ITEMS.get(snap.quickSlots[i]);
        const b = document.createElement("button");
        b.type = "button";
        b.className = "army-mini-btn" + (assigned ? " active" : "");
        b.dataset.assignSlot = String(i + 1);
        b.textContent = "[" + (i + 1) + "] " + (assigned ? "배정됨" : (curItem ? curItem.shortName : "비어있음"));
        b.addEventListener("click", () => {
          engine.setQuickSlot(i, selItem.id);
          K.armyAudio?.playUiClick?.(720);
          K.toast?.("퀵슬롯 [" + (i + 1) + "] → " + selItem.name + " 배정!");
          renderHotbar();
          renderInventoryTab();
        });
        qBtns.appendChild(b);
      }

      wrap.append(gridPanel, detail);
      contentEl.replaceChildren(wrap);

      const actBtn = document.getElementById("army-inv-action-btn");
      if (actBtn) {
        actBtn.addEventListener("click", () => {
          const res = engine.useItem(selItem.id);
          if (!res.ok) return;
          if (res.consumed) {
            K.armyHUD?.heal?.(res.hpRestore, res.staminaRestore);
            K.armyAudio?.playSfx?.("use");
            K.armyHUD?.spawnCallout?.(res.item.callout || res.item.shortName, "gold");
            K.toast?.(res.item.icon + " " + res.item.name + " 사용 완료!");
          } else {
            applyStyleFromGear();
            K.armyAudio?.playSfx?.("equip");
            K.toast?.(res.item.icon + " " + res.item.name + (res.equipped ? " 장착 완료!" : " 해제"));
          }
          syncStatsToEngine();
          renderHotbar();
          renderActiveTab();
        });
      }

      const restockBtn = document.getElementById("army-inv-restock");
      if (restockBtn) {
        restockBtn.addEventListener("click", () => {
          engine.restockConsumables();
          K.armyAudio?.playSfx?.("use");
          K.toast?.("📦 PX 보급품 수량이 재충전되었습니다!");
          renderHotbar();
          renderInventoryTab();
        });
      }
    }

    /* ===================== TAB 3: 퀘스트 / 일일 작전 & 업적 ===================== */
    function medalFor(score, sMin, aMin, bMin) {
      if (score >= sMin) return { grade: "S", cls: "medal-s" };
      if (score >= aMin) return { grade: "A", cls: "medal-a" };
      if (score >= bMin) return { grade: "B", cls: "medal-b" };
      return { grade: "C", cls: "medal-c" };
    }

    function renderQuestsTab() {
      const snap = engine.getSnapshot();
      const questSnap = K.armyQuest?.snapshot?.() || { completed: [], progress: {}, xp: 0 };
      const incSnap = K.armyIncidents?.snapshot?.() || { done: [], active: null, xp: 0 };
      const futsalSnap = K.armyFutsal?.snapshot?.() || { best: 0 };
      const fitRec = K.armyFitness?.records || {};
      const rankSt = window.ArmyRank?.getState?.() || { qteCleared: 0, qteBest: 0, slapstickHits: 0 };

      const wrap = document.createElement("div");
      wrap.className = "army-sys-grid-2";

      // Left: Trackable Objectives (with 3D glowing waypoint beacon!)
      const left = document.createElement("section");
      left.className = "army-sys-card";
      left.innerHTML =
        '<div class="army-sec-head">' +
        '  <h3 class="army-sys-sec-title">일일 작전 & 목표 추적 (3D 웨이포인트 비컨)</h3>' +
        '  <span class="army-sys-pill">방문 ' + snap.visitedRooms.length + "/12</span>" +
        "</div>";

      const list = document.createElement("div");
      list.className = "army-quest-list";
      for (const obj of OBJECTIVES) {
        const tracked = snap.trackedObjectiveId === obj.id;
        const done = obj.roomId ? snap.visitedRooms.includes(obj.roomId) : false;
        const distM = Math.round(Math.hypot(obj.x - P.pos.x, obj.z - P.pos.z));
        const row = document.createElement("div");
        row.className = "army-quest-item" + (tracked ? " tracked" : "") + (done ? " done" : "");
        row.innerHTML =
          '<div class="army-quest-item-info">' +
          '  <div class="army-quest-item-title">' + (done ? "✓ " : "◆ ") + obj.title + '<span class="army-quest-dist">' + distM + "m</span></div>" +
          '  <div class="army-quest-item-desc">' + obj.desc + "</div>" +
          "</div>";
        const trackBtn = document.createElement("button");
        trackBtn.type = "button";
        trackBtn.className = "army-mini-btn" + (tracked ? " active" : "");
        trackBtn.dataset.trackId = obj.id;
        trackBtn.textContent = tracked ? "◎ 추적중" : "추적 (Track)";
        trackBtn.addEventListener("click", () => {
          engine.setTrackedObjective(obj.id);
          syncBeaconPosition();
          K.armyHUD?.updateHeader?.();
          K.armyHUD?.redrawMinimap?.();
          K.armyAudio?.playUiClick?.(700);
          const nowTracked = engine.getSnapshot().trackedObjectiveId === obj.id;
          K.toast?.(nowTracked ? "◎ 목표 추적 시작: " + obj.title + " (3D 비컨 활성화)" : "목표 추적을 해제했습니다.");
          renderQuestsTab();
        });
        row.appendChild(trackBtn);
        list.appendChild(row);
      }
      left.appendChild(list);

      // Right: Story Arcs + Barracks Incidents + Mini-Game S/A/B/C Medal Records
      const right = document.createElement("div");
      right.className = "army-sys-col";

      const storiesCard = document.createElement("section");
      storiesCard.className = "army-sys-card";
      const arcNames = [
        ["first-day", "제1장 · 전입 첫날"],
        ["px-festival", "제2장 · PX 대작전"],
        ["picnic", "제3장 · 산골 소풍"],
        ["farewell", "제4장 · 전역 전야"]
      ];
      storiesCard.innerHTML =
        '<div class="army-sec-head">' +
        '  <h3 class="army-sys-sec-title">4대 병영 스토리 & 사건 게시판</h3>' +
        '  <div class="army-inline-btns">' +
        '    <button type="button" class="army-mini-btn" id="army-open-story">이야기 도감</button>' +
        '    <button type="button" class="army-mini-btn" id="army-open-incidents">사건 게시판</button>' +
        "  </div>" +
        "</div>" +
        '<div class="army-story-rows">' +
        arcNames
          .map(([id, label]) => {
            const done = Array.isArray(questSnap.completed) && questSnap.completed.includes(id);
            const prog = questSnap.progress?.[id] || 0;
            return '<div class="army-perk-row' + (done ? " unlocked" : "") + '"><span>' + label + '</span><span class="army-perk-state">' + (done ? "완료 ★" : "단계 " + prog) + "</span></div>";
          })
          .join("") +
        '<div class="army-perk-row"><span>병영 생활 사건 6종 (army-incidents)</span><span class="army-perk-state">' + incSnap.done.length + " / 6 해결</span></div>" +
        "</div>";

      const fitScores = Object.values(fitRec).filter((n) => Number.isFinite(n));
      const gymBest = fitScores.length ? Math.max(...fitScores) : 0;
      const medals = [
        { name: "솔바람 풋살 5회 슛", val: futsalSnap.best + " 골", medal: medalFor(futsalSnap.best, 5, 3, 1) },
        { name: "체력단련실 리듬 최고점", val: gymBest + " 점", medal: medalFor(gymBest, 100, 80, 50) },
        { name: "관등성명 QTE 최고점", val: (rankSt.qteBest || 0) + " XP (" + (rankSt.qteCleared || 0) + "회)", medal: medalFor(rankSt.qteBest || 0, 100, 65, 20) },
        { name: "12개 시설 탐방 업적", val: snap.visitedRooms.length + " / 12", medal: medalFor(snap.visitedRooms.length, 12, 8, 4) }
      ];

      const medalsCard = document.createElement("section");
      medalsCard.className = "army-sys-card";
      medalsCard.innerHTML =
        '<h3 class="army-sys-sec-title">미니게임 & 업적 훈장 기록 (S / A / B / C)</h3>' +
        '<div class="army-medal-grid">' +
        medals
          .map(
            (m) =>
              '<div class="army-medal-row">' +
              '  <span class="army-medal-badge ' + m.medal.cls + '">' + m.medal.grade + "</span>" +
              '  <div><strong>' + m.name + "</strong><small>" + m.val + "</small></div>" +
              "</div>"
          )
          .join("") +
        "</div>";

      right.append(storiesCard, medalsCard);
      wrap.append(left, right);
      contentEl.replaceChildren(wrap);

      document.getElementById("army-open-story")?.addEventListener("click", () => {
        setMenuOpen(false);
        K.armyQuest?.open?.();
      });
      document.getElementById("army-open-incidents")?.addEventListener("click", () => {
        setMenuOpen(false);
        K.armyIncidents?.open?.();
      });
    }

    /* ===================== TAB 4: 월드맵 / 빠른 이동 ===================== */
    function renderWorldMapTab() {
      const rooms = Array.isArray(window.ArmyRoom?.ROOMS) ? window.ArmyRoom.ROOMS : [];
      if (!rooms.some((r) => r.id === selectedMapRoomId) && rooms[0]) {
        selectedMapRoomId = rooms[0].id;
      }

      const wrap = document.createElement("div");
      wrap.className = "army-map-layout";

      // Left: Interactive Tactical Base + Village Canvas
      const mapPanel = document.createElement("section");
      mapPanel.className = "army-sys-card army-map-stage";
      mapPanel.innerHTML =
        '<div class="army-sec-head">' +
        '  <h3 class="army-sys-sec-title">제404 생활대대 & 산골 마을 전술 월드맵</h3>' +
        '  <span class="army-sys-pill">12개 전 건물 진입 가능 · 핀 클릭 빠른 이동</span>' +
        "</div>" +
        '<canvas id="army-worldmap-canvas" width="560" height="360"></canvas>' +
        '<div class="army-map-legend">' +
        '  <span><i class="dot-room"></i> 진입 가능 건물 (12)</span>' +
        '  <span><i class="dot-player"></i> 내 위치</span>' +
        '  <span><i class="dot-npc"></i> NPC</span>' +
        '  <span><i class="dot-beacon"></i> 추적 목표</span>' +
        "</div>";

      // Right: Facility Directory & 1-Click Fast Travel Actions
      const sidePanel = document.createElement("section");
      sidePanel.className = "army-sys-card army-map-side";
      const selRoom = rooms.find((r) => r.id === selectedMapRoomId) || rooms[0];
      const selMeta = ROOM_INFO.get(selRoom?.id) || { ko: selRoom?.id || "", role: "병영 시설", desc: "" };

      sidePanel.innerHTML =
        '<div class="army-map-selected">' +
        '  <div class="army-map-sel-role">' + selMeta.role + "</div>" +
        '  <h3 class="army-map-sel-name">' + selMeta.ko + "</h3>" +
        '  <p class="army-map-sel-desc">' + selMeta.desc + "</p>" +
        '  <div class="army-map-sel-actions">' +
        '    <button type="button" id="army-fast-enter" class="army-primary-btn">🚪 실내 바로 입장</button>' +
        '    <button type="button" id="army-fast-warp" class="army-mini-btn">⚡ 입구로 빠른 이동</button>' +
        "  </div>" +
        "</div>" +
        '<div class="army-map-dir-title">전 시설 빠른 이동 목록 (12개)</div>' +
        '<div class="army-map-dir" id="army-map-dir"></div>';

      const dir = sidePanel.querySelector("#army-map-dir");
      const snap = engine.getSnapshot();
      for (const r of rooms) {
        const info = ROOM_INFO.get(r.id) || { ko: r.id, role: "" };
        const visited = snap.visitedRooms.includes(r.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "army-map-row" + (r.id === selectedMapRoomId ? " active" : "");
        btn.dataset.roomId = r.id;
        btn.innerHTML =
          "<span>" + (visited ? "✓ " : "▪ ") + info.ko + "</span>" +
          "<small>" + info.role + "</small>";
        btn.addEventListener("click", () => {
          K.armyAudio?.playUiClick?.(620);
          selectedMapRoomId = r.id;
          renderWorldMapTab();
        });
        dir.appendChild(btn);
      }

      wrap.append(mapPanel, sidePanel);
      contentEl.replaceChildren(wrap);

      // Draw interactive world map canvas
      const cv = document.getElementById("army-worldmap-canvas");
      const pinHits = [];
      if (cv && cv.getContext) {
        const ctx = cv.getContext("2d");
        const W = cv.width;
        const H = cv.height;
        // Bounding box covering base (-210..210) + lake (440, 250) + village (650, -320)
        const minX = -240, maxX = 680, minZ = -345, maxZ = 280;
        const sx = (W - 36) / (maxX - minX);
        const sz = (H - 36) / (maxZ - minZ);
        const scale = Math.min(sx, sz);
        const offX = (W - (maxX - minX) * scale) / 2;
        const offY = (H - (maxZ - minZ) * scale) / 2;
        const toXY = (wx, wz) => [offX + (wx - minX) * scale, offY + (wz - minZ) * scale];

        // Terrain dark tactical base
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#101a1e");
        bg.addColorStop(1, "#0a1114");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Tactical grid
        ctx.strokeStyle = "rgba(186, 198, 170, 0.08)";
        ctx.lineWidth = 1;
        for (let gx = -200; gx <= 650; gx += 100) {
          const [u] = toXY(gx, 0);
          ctx.beginPath();
          ctx.moveTo(u, 0);
          ctx.lineTo(u, H);
          ctx.stroke();
        }
        for (let gz = -300; gz <= 250; gz += 100) {
          const [, v] = toXY(0, gz);
          ctx.beginPath();
          ctx.moveTo(0, v);
          ctx.lineTo(W, v);
          ctx.stroke();
        }

        // Areas (water, forest, pitch)
        for (const a of K.D?.a || []) {
          if (!a.p || a.p.length < 3) continue;
          ctx.fillStyle =
            a.t === "water"
              ? "rgba(38, 92, 126, 0.8)"
              : a.t === "pitch" || a.t === "track"
              ? "rgba(104, 92, 64, 0.5)"
              : "rgba(38, 60, 42, 0.55)";
          ctx.beginPath();
          a.p.forEach((pt, i) => {
            const [u, v] = toXY(pt[0], pt[1]);
            i ? ctx.lineTo(u, v) : ctx.moveTo(u, v);
          });
          ctx.closePath();
          ctx.fill();
        }

        // Roads
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const r of K.D?.r || []) {
          if (!r.p || r.p.length < 2) continue;
          ctx.strokeStyle = r.t === "waterway" ? "rgba(62, 130, 168, 0.85)" : r.t === "residential" ? "#77858c" : "#8b7f62";
          ctx.lineWidth = r.t === "residential" ? 3 : 1.5;
          ctx.beginPath();
          r.p.forEach((pt, i) => {
            const [u, v] = toXY(pt[0], pt[1]);
            i ? ctx.lineTo(u, v) : ctx.moveTo(u, v);
          });
          ctx.stroke();
        }

        // Non-interior buildings
        for (const b of K.D?.b || []) {
          if (!b.p || b.p.length < 3 || b.armyInterior) continue;
          ctx.fillStyle = "#2d3940";
          ctx.beginPath();
          b.p.forEach((pt, i) => {
            const [u, v] = toXY(pt[0], pt[1]);
            i ? ctx.lineTo(u, v) : ctx.moveTo(u, v);
          });
          ctx.closePath();
          ctx.fill();
        }

        // NPC dots
        const npcs = [...(K.armyLife?.actors || []), ...(K.armyInteriors?.npcs || [])];
        for (const n of npcs) {
          if (!n?.mesh?.visible) continue;
          const [nu, nv] = toXY(n.mesh.position.x, n.mesh.position.z);
          ctx.fillStyle = "#f2be5c";
          ctx.beginPath();
          ctx.arc(nu, nv, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // ALL 12 enterable room pins
        ctx.font = "700 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        for (const r of rooms) {
          const [ru, rv] = toXY(r.x, r.z);
          const isSel = r.id === selectedMapRoomId;
          const info = ROOM_INFO.get(r.id) || { ko: r.id };
          ctx.fillStyle = isSel ? "#ffe284" : "#62a65a";
          ctx.strokeStyle = isSel ? "#ffffff" : "#d8b25c";
          ctx.lineWidth = isSel ? 2.2 : 1.4;
          ctx.beginPath();
          ctx.arc(ru, rv, isSel ? 7.5 : 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (isSel) {
            ctx.fillStyle = "#0c1216";
            ctx.fillRect(ru - 44, rv - 24, 88, 15);
            ctx.strokeStyle = "#d8b25c";
            ctx.lineWidth = 1;
            ctx.strokeRect(ru - 44, rv - 24, 88, 15);
            ctx.fillStyle = "#ffe596";
            ctx.fillText(info.ko, ru, rv - 13);
          }
          pinHits.push({ id: r.id, u: ru, v: rv });
        }

        // Tracked objective marker
        const tracked = getTrackedObjective();
        if (tracked) {
          const [tu, tv] = toXY(tracked.x, tracked.z);
          ctx.strokeStyle = "#4fe3c1";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tu, tv, 10, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Player arrow
        const [pu, pv] = toXY(P.pos.x, P.pos.z);
        ctx.save();
        ctx.translate(pu, pv);
        ctx.rotate(-P.yaw + Math.PI);
        ctx.fillStyle = "#f6d878";
        ctx.strokeStyle = "#0b1115";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(-5.5, 6);
        ctx.lineTo(0, 2.8);
        ctx.lineTo(5.5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Click on canvas pin -> select facility
        cv.addEventListener("click", (e) => {
          const rect = cv.getBoundingClientRect();
          const mx = ((e.clientX - rect.left) / rect.width) * W;
          const my = ((e.clientY - rect.top) / rect.height) * H;
          let best = null;
          let bestD = 22;
          for (const pin of pinHits) {
            const d = Math.hypot(mx - pin.u, my - pin.v);
            if (d < bestD) {
              bestD = d;
              best = pin.id;
            }
          }
          if (best) {
            K.armyAudio?.playUiClick?.(660);
            selectedMapRoomId = best;
            renderWorldMapTab();
          }
        });
      }

      document.getElementById("army-fast-enter")?.addEventListener("click", () => {
        if (!selRoom) return;
        K.armyAudio?.playSfx?.("warp");
        setMenuOpen(false);
        if (window.__GAME_QA__?.getState?.().insideBuilding) {
          window.__GAME_QA__.exitBuilding();
        }
        if (window.__GAME_QA__?.enterBuilding?.(selRoom.id)) {
          K.armyHUD?.spawnCallout?.(selMeta.ko + " 도착!", "salute");
          K.toast?.("⚡ 빠른 이동: " + selMeta.ko + " 실내 입장 완료!");
        }
      });

      document.getElementById("army-fast-warp")?.addEventListener("click", () => {
        if (!selRoom) return;
        K.armyAudio?.playSfx?.("warp");
        setMenuOpen(false);
        if (window.__GAME_QA__?.getState?.().insideBuilding) {
          window.__GAME_QA__.exitBuilding();
        }
        if (window.__GAME_QA__?.warpTo?.(selRoom.id)) {
          K.armyHUD?.spawnCallout?.(selMeta.ko + " 앞!", "salute");
          K.toast?.("⚡ 빠른 이동: " + selMeta.ko + " 입구 도착!");
        }
      });
    }

    /* ===================== TAB 5: 조작법 & 콤보 가이드 ===================== */
    function renderControlsTab() {
      const wrap = document.createElement("div");
      wrap.className = "army-sys-grid-2";

      wrap.innerHTML =
        '<section class="army-sys-card">' +
        '  <h3 class="army-sys-sec-title">키보드 & 마우스 조작법 (DESKTOP)</h3>' +
        '  <div class="army-key-list">' +
        '    <div class="army-key-row"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 방향키</span><span>병영 및 12개 실내 자유 이동</span></div>' +
        '    <div class="army-key-row"><span><kbd>Shift</kbd></span><span>전속력 구보 (스태미나 소모)</span></div>' +
        '    <div class="army-key-row"><span><kbd>Space</kbd></span><span>점프 / 컷신 다음 대사 / QTE 복창</span></div>' +
        '    <div class="army-key-row"><span><kbd>E</kbd></span><span>건물 출입 · NPC 대화 · 풋살 슛 · 운동기구</span></div>' +
        '    <div class="army-key-row"><span><kbd>J</kbd></span><span>경례 펀치 · 기본 슬랩스틱 넉백 (콤보)</span></div>' +
        '    <div class="army-key-row"><span><kbd>K</kbd></span><span>확성기 고함 충격파 · 광역 도미노 넉백</span></div>' +
        '    <div class="army-key-row"><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd></span><span>하단 퀵슬롯 아이템 즉시 사용 / 장착</span></div>' +
        '    <div class="army-key-row"><span><kbd>M</kbd> / <kbd>Esc</kbd></span><span>음소거 토글 / 6-탭 시스템 메뉴 열기·닫기</span></div>' +
        '    <div class="army-key-row"><span>마우스 드래그 · 휠</span><span>3인칭 카메라 자유 회전 및 줌</span></div>' +
        "  </div>" +
        "</section>" +
        '<div class="army-sys-col">' +
        '  <section class="army-sys-card">' +
        '    <h3 class="army-sys-sec-title">슬랩스틱 콤보 & 이등병 관등성명 QTE</h3>' +
        '    <p class="army-ctrl-note">• <strong>[J] 경례 펀치 → [K] 고함 충격파</strong> 연계로 주변 NPC를 포물선 넉백·도미노 연쇄 충돌시키고 공적 XP를 획득하세요.</p>' +
        '    <p class="army-ctrl-note">• <strong>황금 제설삽</strong> 장착 + <strong>전투식량</strong> 사용 시 충격파 반경과 넉백 위력이 대폭 상승합니다.</p>' +
        '    <p class="army-ctrl-note">• <strong>말년병장</strong> 진급 시 말년 무적 오라와 황금 충격파가 해금됩니다.</p>' +
        '    <button type="button" id="army-ctrl-qte-btn" class="army-primary-btn">🎖️ 이등병 관등성명 QTE 바로 시작</button>' +
        "  </section>" +
        '  <section class="army-sys-card">' +
        '    <h3 class="army-sys-sec-title">모바일 터치 조작 (MOBILE / TABLET)</h3>' +
        '    <div class="army-key-list">' +
        '      <div class="army-key-row"><span>좌측 가상 조이스틱</span><span>360° 이동 (최대 기울기 시 자동 질주)</span></div>' +
        '      <div class="army-key-row"><span>우측 화면 드래그 / 핀치</span><span>카메라 시점 회전 및 확대·축소</span></div>' +
        '      <div class="army-key-row"><span>[경례] / [고함] / [점프] / [E]</span><span>원터치 슬랩스틱·점프·출입 버튼</span></div>' +
        '      <div class="army-key-row"><span>상단 [INDOOR] 배너 탭</span><span>실내에서 즉시 밖으로 나가기</span></div>' +
        "    </div>" +
        "  </section>" +
        "</div>";

      contentEl.replaceChildren(wrap);

      document.getElementById("army-ctrl-qte-btn")?.addEventListener("click", () => {
        setMenuOpen(false);
        window.ArmyRank?.openQte?.();
      });
    }

    /* ===================== TAB 6: 시스템 설정 ===================== */
    function renderSettingsTab() {
      const snap = engine.getSnapshot();
      const s = snap.settings;
      const audio = K.armyAudio?.getVolumes?.() || { bgmVolume: 0.7, sfxVolume: 0.8, muted: false };

      const wrap = document.createElement("div");
      wrap.className = "army-sys-grid-2";

      wrap.innerHTML =
        '<section class="army-sys-card">' +
        '  <h3 class="army-sys-sec-title">그래픽 & 실사 PBR 설정 (GRAPHICS)</h3>' +
        '  <div class="army-set-row">' +
        '    <label>그래픽 품질 프리셋</label>' +
        '    <div class="army-inline-btns" id="army-set-quality">' +
        '      <button type="button" class="army-mini-btn' + (s.graphicsQuality === "ultra" ? " active" : "") + '" data-q="ultra">Ultra</button>' +
        '      <button type="button" class="army-mini-btn' + (s.graphicsQuality === "high" ? " active" : "") + '" data-q="high">High</button>' +
        '      <button type="button" class="army-mini-btn' + (s.graphicsQuality === "balanced" ? " active" : "") + '" data-q="balanced">Balanced</button>' +
        "    </div>" +
        "  </div>" +
        '  <div class="army-set-row">' +
        '    <label>실시간 그림자 (PCFSoftShadow)</label>' +
        '    <button type="button" id="army-set-shadow" class="army-mini-btn' + (s.shadowsEnabled ? " active" : "") + '">' + (s.shadowsEnabled ? "ON · 활성" : "OFF · 끔") + "</button>" +
        "  </div>" +
        '  <div class="army-set-slider">' +
        '    <div class="army-set-slider-head"><label for="army-set-exp">노출도 (Exposure)</label><strong id="army-set-exp-val">' + s.exposure.toFixed(2) + "</strong></div>" +
        '    <input type="range" id="army-set-exp" min="0.80" max="1.45" step="0.01" value="' + s.exposure.toFixed(2) + '">' +
        "  </div>" +
        '  <div class="army-set-slider">' +
        '    <div class="army-set-slider-head"><label for="army-set-glow">대기광 / 블룸 밝기 (Atmosphere)</label><strong id="army-set-glow-val">' + Math.round(s.atmosphereGlow * 100) + "%</strong></div>" +
        '    <input type="range" id="army-set-glow" min="0" max="100" step="5" value="' + Math.round(s.atmosphereGlow * 100) + '">' +
        "  </div>" +
        '  <div class="army-set-slider">' +
        '    <div class="army-set-slider-head"><label for="army-set-cam">카메라 회전 감도</label><strong id="army-set-cam-val">' + s.cameraSensitivity.toFixed(2) + "x</strong></div>" +
        '    <input type="range" id="army-set-cam" min="0.50" max="2.00" step="0.05" value="' + s.cameraSensitivity.toFixed(2) + '">' +
        "  </div>" +
        "</section>" +
        '<div class="army-sys-col">' +
        '  <section class="army-sys-card">' +
        '    <h3 class="army-sys-sec-title">오디오 & 방송 설정 (AUDIO)</h3>' +
        '    <div class="army-set-row">' +
        '      <label>전체 음소거 (M)</label>' +
        '      <button type="button" id="army-set-mute" class="army-mini-btn' + (!audio.muted ? " active" : "") + '">' + (audio.muted ? "🔇 음소거됨" : "🔊 소리 켜짐") + "</button>" +
        "    </div>" +
        '    <div class="army-set-slider">' +
        '      <div class="army-set-slider-head"><label for="army-set-bgm">배경음 / 방송 볼륨 (BGM/PA)</label><strong id="army-set-bgm-val">' + Math.round(audio.bgmVolume * 100) + "%</strong></div>" +
        '      <input type="range" id="army-set-bgm" min="0" max="100" step="5" value="' + Math.round(audio.bgmVolume * 100) + '">' +
        "    </div>" +
        '    <div class="army-set-slider">' +
        '      <div class="army-set-slider-head"><label for="army-set-sfx">효과음 볼륨 (SFX)</label><strong id="army-set-sfx-val">' + Math.round(audio.sfxVolume * 100) + "%</strong></div>" +
        '      <input type="range" id="army-set-sfx" min="0" max="100" step="5" value="' + Math.round(audio.sfxVolume * 100) + '">' +
        "    </div>" +
        "  </section>" +
        '  <section class="army-sys-card">' +
        '    <h3 class="army-sys-sec-title">부대 일과 시각 전환 (TIME OF DAY)</h3>' +
        '    <div class="army-inline-btns" id="army-set-time-btns">' +
        '      <button type="button" class="army-mini-btn" data-hour="6">🌅 06:00 기상</button>' +
        '      <button type="button" class="army-mini-btn" data-hour="8.5">☀️ 08:30 일과</button>' +
        '      <button type="button" class="army-mini-btn" data-hour="12">🍱 12:00 PX</button>' +
        '      <button type="button" class="army-mini-btn" data-hour="17.5">🌇 17:30 황혼</button>' +
        '      <button type="button" class="army-mini-btn" data-hour="22">🌙 22:00 야간</button>' +
        "    </div>" +
        "  </section>" +
        '  <section class="army-sys-card">' +
        '    <h3 class="army-sys-sec-title">저장 · 사진첩 · 부대 환경</h3>' +
        '    <div class="army-action-grid">' +
        '      <button type="button" id="army-set-save" class="army-primary-btn">💾 수동 저장</button>' +
        '      <button type="button" id="army-set-load" class="army-mini-btn">📂 저장 불러오기</button>' +
        '      <button type="button" id="army-set-photo" class="army-mini-btn">📷 사진첩 / 촬영</button>' +
        '      <button type="button" id="army-set-pa" class="army-mini-btn">📢 부대 안내 방송</button>' +
        "    </div>" +
        "  </section>" +
        "</div>";

      contentEl.replaceChildren(wrap);

      // Bind live graphics controls
      for (const qb of wrap.querySelectorAll("#army-set-quality button")) {
        qb.addEventListener("click", () => {
          const q = qb.dataset.q;
          engine.updateSettings({ graphicsQuality: q });
          applyAllSettingsToEngine();
          K.armyAudio?.playUiClick?.(660);
          K.toast?.("🖥️ 그래픽 프리셋: " + q.toUpperCase());
          renderSettingsTab();
        });
      }

      document.getElementById("army-set-shadow")?.addEventListener("click", () => {
        const next = !engine.getSnapshot().settings.shadowsEnabled;
        engine.updateSettings({ shadowsEnabled: next });
        applyAllSettingsToEngine();
        K.armyAudio?.playUiClick?.(600);
        renderSettingsTab();
      });

      const expInput = document.getElementById("army-set-exp");
      const expVal = document.getElementById("army-set-exp-val");
      expInput?.addEventListener("input", () => {
        const v = Number(expInput.value);
        if (expVal) expVal.textContent = v.toFixed(2);
        engine.updateSettings({ exposure: v });
        applyAllSettingsToEngine();
      });

      const glowInput = document.getElementById("army-set-glow");
      const glowVal = document.getElementById("army-set-glow-val");
      glowInput?.addEventListener("input", () => {
        const v = Number(glowInput.value) / 100;
        if (glowVal) glowVal.textContent = Math.round(v * 100) + "%";
        engine.updateSettings({ atmosphereGlow: v });
        applyAllSettingsToEngine();
      });

      const camInput = document.getElementById("army-set-cam");
      const camVal = document.getElementById("army-set-cam-val");
      camInput?.addEventListener("input", () => {
        const v = Number(camInput.value);
        if (camVal) camVal.textContent = v.toFixed(2) + "x";
        engine.updateSettings({ cameraSensitivity: v });
        applyAllSettingsToEngine();
      });

      // Audio controls
      document.getElementById("army-set-mute")?.addEventListener("click", () => {
        const cur = K.armyAudio?.isMuted?.() || false;
        K.armyAudio?.setMuted?.(!cur, true);
        renderSettingsTab();
      });

      const bgmInput = document.getElementById("army-set-bgm");
      const bgmVal = document.getElementById("army-set-bgm-val");
      bgmInput?.addEventListener("input", () => {
        const v = Number(bgmInput.value) / 100;
        if (bgmVal) bgmVal.textContent = Math.round(v * 100) + "%";
        K.armyAudio?.setVolumes?.({ bgmVolume: v });
      });

      const sfxInput = document.getElementById("army-set-sfx");
      const sfxVal = document.getElementById("army-set-sfx-val");
      sfxInput?.addEventListener("input", () => {
        const v = Number(sfxInput.value) / 100;
        if (sfxVal) sfxVal.textContent = Math.round(v * 100) + "%";
        K.armyAudio?.setVolumes?.({ sfxVolume: v });
      });

      // Save / Load / Photo / PA
      document.getElementById("army-set-save")?.addEventListener("click", () => {
        engine.persist();
        window.ArmyRank?.saveState?.();
        K.armyAudio?.playSfx?.("use");
        K.toast?.("💾 작전 데이터(계급·장비·인벤토리·설정) 수동 저장 완료!");
      });

      document.getElementById("army-set-load")?.addEventListener("click", () => {
        window.ArmyRank?.reloadState?.();
        engine.loadFromStorage();
        applyAllSettingsToEngine();
        applyStyleFromGear();
        syncBeaconPosition();
        renderHotbar();
        K.armyAudio?.playUiClick?.(680);
        K.toast?.("📂 저장된 작전 데이터를 불러왔습니다!");
        renderSettingsTab();
      });

      document.getElementById("army-set-photo")?.addEventListener("click", () => {
        setMenuOpen(false);
        const photoBtn = document.getElementById("etav-photo-btn");
        if (photoBtn) photoBtn.click();
      });

      // Time-of-day quick jump buttons (replaces legacy #gk-time clutter!)
      for (const tb of wrap.querySelectorAll("#army-set-time-btns button")) {
        tb.addEventListener("click", () => {
          const hr = Number(tb.dataset.hour);
          if (Number.isFinite(hr) && K.clock) {
            const curDay = Math.floor((K.clock.minutes || 0) / 1440);
            if (typeof K.clock.setMinutes === "function") {
              K.clock.setMinutes(curDay * 1440 + Math.round(hr * 60));
            } else {
              K.clock.minutes = curDay * 1440 + Math.round(hr * 60);
            }
            K.armyAudio?.playUiClick?.(680);
            K.armyHUD?.updateHeader?.();
            K.toast?.("🕒 부대 시각 전환: " + tb.textContent.trim());
          }
        });
      }

      document.getElementById("army-set-pa")?.addEventListener("click", () => {
        K.armyAudio?.unlock?.();
        window.ArmyRoutine?.broadcast?.(
          "행정반에서 알립니다. 제404 생활대대 전 장병은 오늘도 즐겁고 안전하게 병영 생활을 즐기시기 바랍니다.",
          "Admin HQ announcement: Have a safe and hilarious day at the 404th Life Battalion!",
          "chime"
        );
      });
    }

    function renderActiveTab() {
      updateTopbarStatus();
      if (activeTab === "character") renderCharacterTab();
      else if (activeTab === "inventory") renderInventoryTab();
      else if (activeTab === "quests") renderQuestsTab();
      else if (activeTab === "worldmap") renderWorldMapTab();
      else if (activeTab === "controls") renderControlsTab();
      else if (activeTab === "settings") renderSettingsTab();
    }

    /* ===================== 5. Keyboard Capture (Menu Nav + [1-4] Hotbar + WASD Suspend) ===================== */
    const BLOCKED_WHILE_MENU = new Set([
      "KeyW", "KeyA", "KeyS", "KeyD",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
      "Space", "KeyE", "KeyF", "KeyJ", "KeyK"
    ]);

    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target && e.target.matches && e.target.matches("input, textarea, select, [contenteditable=true]")) {
          return;
        }
        const qaMode = window.__GAME_QA__?.getState?.().mode;
        if (qaMode === "title" || qaMode === "cutscene" || window.ArmyRank?.isQteActive?.()) {
          return;
        }

        if (menuOpen) {
          if (e.code === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            K.armyAudio?.playUiClick?.(480);
            setMenuOpen(false);
            return;
          }
          if (!e.repeat && /^Digit[1-6]$/.test(e.code)) {
            const idx = Number(e.code.charAt(5)) - 1;
            if (TABS[idx]) {
              e.preventDefault();
              e.stopPropagation();
              K.armyAudio?.playUiClick?.(640);
              selectTab(TABS[idx].id);
              return;
            }
          }
          if (!e.repeat && (e.code === "ArrowRight" || e.code === "ArrowLeft")) {
            const cur = TABS.findIndex((t) => t.id === activeTab);
            const delta = e.code === "ArrowRight" ? 1 : -1;
            const next = TABS[(cur + delta + TABS.length) % TABS.length];
            e.preventDefault();
            e.stopPropagation();
            K.armyAudio?.playUiClick?.(620);
            selectTab(next.id);
            return;
          }
          if (BLOCKED_WHILE_MENU.has(e.code)) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof P.clearInput === "function") P.clearInput();
          }
          return;
        }

        // Gameplay mode: [1]–[4] triggers Quick-Slot Hotbar!
        if (!e.repeat && !document.querySelector("dialog[open]") && /^Digit[1-4]$/.test(e.code)) {
          const slotIdx = Number(e.code.charAt(5)) - 1;
          e.preventDefault();
          K.armyAudio?.unlock?.();
          triggerQuickSlot(slotIdx);
        }
      },
      true
    );

    /* ===================== 6. Per-Frame Beacon Animation, Buff Tick & Room Discovery ===================== */
    let sysTick = 0;
    let beaconPhase = 0;
    K.onFrame((dt) => {
      const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
      if (beaconGroup.visible) {
        beaconPhase += safeDt;
        beaconDiamond.rotation.y = beaconPhase * 1.8;
        beaconDiamond.position.y = 3.15 + Math.sin(beaconPhase * 2.6) * 0.35;
        const tracked = getTrackedObjective();
        if (tracked) {
          const d = Math.hypot(tracked.x - P.pos.x, tracked.z - P.pos.z);
          if (d < 4.0 && lastArrivalBeaconId !== tracked.id) {
            lastArrivalBeaconId = tracked.id;
            K.toast?.("◎ 목표 지점 도착: " + tracked.title);
            K.armyHUD?.spawnCallout?.("목표 도착!", "gold");
          }
        }
      }

      if (engine.tickBuffs(safeDt)) {
        syncStatsToEngine();
        renderHotbar();
        if (menuOpen) updateTopbarStatus();
      }

      sysTick += safeDt;
      if (sysTick >= 0.4) {
        sysTick = 0;
        const room = window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(P.pos.x, P.pos.z) : null;
        if (room && engine.recordVisitedRoom(room.id)) {
          engine.adjustNeeds({ standing: 3, tension: -2 }, true);
          const count = engine.getSnapshot().visitedRooms.length;
          const info = ROOM_INFO.get(room.id);
          K.toast?.("🏛️ 시설 탐방 기록 (" + count + "/12): " + (info ? info.ko : room.id));
        }
        if (menuOpen && engine.getActiveBuffs().length > 0) {
          updateTopbarStatus();
        }
      }
    });

    /* ===================== 7. Initial Boot Sync & Public API ===================== */
    applyAllSettingsToEngine();
    setTimeout(() => applyStyleFromGear(), 900);
    syncBeaconPosition();
    renderHotbar();

    K.armySystem = {
      ready: true,
      isOpen: () => menuOpen,
      setMenuOpen,
      toggleMenu: () => setMenuOpen(!menuOpen),
      openTab: (tabId) => setMenuOpen(true, tabId),
      selectTab,
      getActiveTab: () => activeTab,
      triggerQuickSlot,
      useItem: (id) => {
        const res = engine.useItem(id);
        if (res.ok) {
          if (res.consumed) K.armyHUD?.heal?.(res.hpRestore, res.staminaRestore);
          else applyStyleFromGear();
          syncStatsToEngine();
          renderHotbar();
          if (menuOpen) renderActiveTab();
        }
        return res;
      },
      adjustNeeds: (deltas) => {
        const ok = engine.adjustNeeds(deltas, true);
        if (ok && menuOpen && activeTab === "character") renderCharacterTab();
        return ok;
      },
      setTrackedObjective: (id) => {
        const ok = engine.setTrackedObjective(id);
        syncBeaconPosition();
        K.armyHUD?.updateHeader?.();
        K.armyHUD?.redrawMinimap?.();
        return ok;
      },
      getTrackedObjective,
      getComputedStats: () => engine.getComputedStats(),
      getState: () => engine.getSnapshot(),
      getBeacon: () => beaconGroup
    };
  });
})();
