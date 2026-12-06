/* 5-Tier Korean Military Rank Progression (신병 → 이등병 → 일병 → 상병 → 말년병장),
   Versioned Save/Load (localStorage["army.comedy.v1"]) with Corrupt-JSON Recovery,
   Rank Perks, and Comedic 이등병 관등성명 Timing QTE. */
(() => {
  "use strict";

  const SAVE_KEY = "army.comedy.v1";

  const RANKS = [
    {
      id: "신병",
      en: "Recruit",
      minXp: 0,
      badge: "▬",
      sprintMul: 1.0,
      staminaRegen: 1.0,
      shockwaveMul: 1.0,
      invincible: false,
      perkKo: "전입 신병 · 기본 군기"
    },
    {
      id: "이등병",
      en: "Private",
      minXp: 200,
      badge: "━",
      sprintMul: 1.06,
      staminaRegen: 1.1,
      shockwaveMul: 1.15,
      invincible: false,
      perkKo: "관등성명 가속 (+6% 기동력)"
    },
    {
      id: "일병",
      en: "PFC",
      minXp: 450,
      badge: "═",
      sprintMul: 1.12,
      staminaRegen: 1.2,
      shockwaveMul: 1.3,
      invincible: false,
      perkKo: "일병 짬바 (+12% 기동력 · 충격파 강화)"
    },
    {
      id: "상병",
      en: "Corporal",
      minXp: 900,
      badge: "≡",
      sprintMul: 1.18,
      staminaRegen: 1.3,
      shockwaveMul: 1.5,
      invincible: false,
      perkKo: "상병 에이스 (+18% 기동력 · 넉백 대폭 강화)"
    },
    {
      id: "말년병장",
      en: "Veteran Sgt",
      minXp: 1500,
      badge: "★≡",
      sprintMul: 1.25,
      staminaRegen: 1.45,
      shockwaveMul: 1.85,
      invincible: true,
      perkKo: "말년 무적/은신 오라 · 최강 충격파"
    }
  ];

  const RANK_MAP = new Map(RANKS.map((r) => [r.id, r]));
  const VALID_RANK_IDS = new Set(RANKS.map((r) => r.id));

  function rankForXp(xp) {
    const v = Number.isFinite(xp) ? Math.max(0, xp) : 0;
    let best = RANKS[0];
    for (const r of RANKS) {
      if (v >= r.minXp) best = r;
    }
    return best;
  }

  function defaultState() {
    return {
      v: 1,
      rank: "신병",
      xp: 0,
      qteCleared: 0,
      qteBest: 0,
      slapstickHits: 0,
      unlockedPerks: [],
      system: null,
      updatedAt: Date.now()
    };
  }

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

  function loadState() {
    const base = defaultState();
    try {
      const storage = getStorage();
      if (!storage) return base;
      const raw = storage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return base;
      const xp =
        Object.hasOwn(parsed, "xp") && Number.isFinite(Number(parsed.xp))
          ? Math.max(0, Math.floor(Number(parsed.xp)))
          : 0;
      const rank =
        Object.hasOwn(parsed, "rank") &&
        typeof parsed.rank === "string" &&
        VALID_RANK_IDS.has(parsed.rank)
          ? parsed.rank
          : rankForXp(xp).id;
      return {
        v: 1,
        rank,
        xp,
        qteCleared:
          Object.hasOwn(parsed, "qteCleared") && Number.isFinite(Number(parsed.qteCleared))
            ? Math.max(0, Math.floor(Number(parsed.qteCleared)))
            : 0,
        qteBest:
          Object.hasOwn(parsed, "qteBest") && Number.isFinite(Number(parsed.qteBest))
            ? Math.max(0, Math.floor(Number(parsed.qteBest)))
            : 0,
        slapstickHits:
          Object.hasOwn(parsed, "slapstickHits") && Number.isFinite(Number(parsed.slapstickHits))
            ? Math.max(0, Math.floor(Number(parsed.slapstickHits)))
            : 0,
        unlockedPerks:
          Object.hasOwn(parsed, "unlockedPerks") && Array.isArray(parsed.unlockedPerks)
            ? parsed.unlockedPerks.filter((x) => typeof x === "string")
            : [],
        system:
          Object.hasOwn(parsed, "system") &&
          parsed.system &&
          typeof parsed.system === "object" &&
          !Array.isArray(parsed.system)
            ? parsed.system
            : null,
        updatedAt:
          Object.hasOwn(parsed, "updatedAt") && Number.isFinite(Number(parsed.updatedAt))
            ? Number(parsed.updatedAt)
            : Date.now()
      };
    } catch (_) {
      // Corrupt JSON or SecurityError in localStorage: recover cleanly without throwing.
      return base;
    }
  }

  let state = loadState();
  let malnyeonAuraActive = state.rank === "말년병장";

  function reloadState() {
    state = loadState();
    malnyeonAuraActive = state.rank === "말년병장";
    syncHudChip();
    applyRankPerksToEngine();
    return { ...state };
  }

  function getSystemData() {
    return state.system && typeof state.system === "object" && !Array.isArray(state.system)
      ? state.system
      : null;
  }

  function setSystemData(nextSys, persist = true) {
    if (!nextSys || typeof nextSys !== "object" || Array.isArray(nextSys)) return false;
    state.system = nextSys;
    if (persist) saveState();
    applyRankPerksToEngine();
    return true;
  }

  function saveState() {
    state.updatedAt = Date.now();
    try {
      const storage = getStorage();
      if (storage) storage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getRankDef(id) {
    return RANK_MAP.get(id || state.rank) || RANKS[0];
  }

  function getTotalXp() {
    const K = window.__g || window.KRPG;
    const storyXp =
      (K?.armyQuest?.snapshot?.()?.xp || 0) +
      (K?.armyJourney?.snapshot?.()?.xp || 0) +
      (K?.armyIncidents?.snapshot?.()?.xp || 0);
    return Math.max(state.xp, storyXp);
  }

  function computePerks() {
    const def = getRankDef(state.rank);
    return {
      sprintMul: def.sprintMul,
      staminaRegen: def.staminaRegen,
      shockwaveMul: def.shockwaveMul,
      invincible: Boolean(def.invincible || malnyeonAuraActive),
      perkKo: def.perkKo
    };
  }

  function syncHudChip(daysLeftOverride) {
    const el = document.getElementById("army-dday");
    const def = getRankDef(state.rank);
    const daysLeft =
      typeof daysLeftOverride === "number"
        ? daysLeftOverride
        : typeof window.ArmyRoutine?.daysLeft === "number"
        ? window.ArmyRoutine.daysLeft
        : 547;
    if (window.ArmyRoutine) {
      window.ArmyRoutine.rank = state.rank;
    }
    if (!el) return;
    const text =
      def.badge +
      " " +
      def.id +
      " · " +
      (daysLeft > 0 ? "D-" + daysLeft : "전역") +
      " (" +
      getTotalXp() +
      " XP)";
    if (el.textContent !== text) {
      el.textContent = text;
    }
    el.dataset.rank = def.id;
  }

  function applyRankPerksToEngine() {
    const K = window.__g || window.KRPG;
    const def = getRankDef(state.rank);
    const sysStats = K?.armySystem?.getComputedStats?.();
    if (K && !K.armyHUD?.isSprintToggled?.()) {
      K.speedMul = sysStats && Number.isFinite(sysStats.speedMul) ? sysStats.speedMul : def.sprintMul;
    }
    if (K?.armyHUD?.syncMaxHp && sysStats && Number.isFinite(sysStats.maxHp)) {
      K.armyHUD.syncMaxHp(sysStats.maxHp);
    }
  }

  function recordSlapstickHit() {
    state.slapstickHits++;
    saveState();
  }

  function addXp(amount, reason, allowPromotionCutscene = true) {
    const delta = Number(amount);
    if (!Number.isFinite(delta) || delta <= 0) return false;
    const prevRank = state.rank;
    state.xp = Math.max(0, Math.floor(state.xp + delta));
    const nextDef = rankForXp(state.xp);
    const prevIdx = RANKS.findIndex((r) => r.id === prevRank);
    const nextIdx = RANKS.findIndex((r) => r.id === nextDef.id);
    let promoted = false;
    if (nextIdx > prevIdx) {
      state.rank = nextDef.id;
      promoted = true;
      if (state.rank === "말년병장") malnyeonAuraActive = true;
      if (!state.unlockedPerks.includes(nextDef.perkKo)) {
        state.unlockedPerks.push(nextDef.perkKo);
      }
    }
    saveState();
    syncHudChip();
    applyRankPerksToEngine();

    const K = window.__g || window.KRPG;
    if (promoted) {
      if (K?.armyAudio?.playSfx) K.armyAudio.playSfx("promote");
      if (K?.armyHUD?.spawnCallout) K.armyHUD.spawnCallout(state.rank + " 진급!");
      if (K?.toast) K.toast("🎖️ 진급 축하! [" + state.rank + "] — " + nextDef.perkKo);
      if (
        allowPromotionCutscene &&
        state.rank === "말년병장" &&
        window.__GAME_QA__?.getState?.().mode === "play" &&
        K?.armyCutscene?.trigger
      ) {
        K.armyCutscene.trigger("rank_malnyeon");
      }
    } else if (reason && K?.toast) {
      K.toast("+" + Math.floor(delta) + " 공적 XP (" + reason + ")");
    }
    return true;
  }

  // Deterministic QA / progression helper: sets exact canonical rank & XP, saves immediately, NEVER hijacks mode!
  function grantProgress(opts) {
    if (!opts || typeof opts !== "object" || Array.isArray(opts)) return false;
    const hasRank = Object.hasOwn(opts, "rank") && opts.rank !== undefined;
    const hasXp = Object.hasOwn(opts, "xp") && opts.xp !== undefined;
    const hasFame = Object.hasOwn(opts, "fame") && opts.fame !== undefined;
    if (!hasRank && !hasXp && !hasFame) return false;

    if (hasRank) {
      if (typeof opts.rank !== "string" || !VALID_RANK_IDS.has(opts.rank)) {
        return false;
      }
    }
    const rawXp = hasXp ? opts.xp : hasFame ? opts.fame : null;
    const reqXp = rawXp !== null ? (typeof rawXp === "number" ? rawXp : Number(rawXp)) : null;
    if (reqXp !== null && (!Number.isFinite(reqXp) || reqXp < 0)) {
      return false;
    }

    if (reqXp !== null) {
      state.xp = Math.max(0, Math.floor(reqXp));
    }
    if (hasRank) {
      state.rank = opts.rank;
      const def = RANK_MAP.get(opts.rank);
      if (reqXp === null) {
        state.xp = Math.max(state.xp, def.minXp);
      }
      if (!state.unlockedPerks.includes(def.perkKo)) {
        state.unlockedPerks.push(def.perkKo);
      }
      malnyeonAuraActive = state.rank === "말년병장";
    } else if (reqXp !== null) {
      state.rank = rankForXp(state.xp).id;
      malnyeonAuraActive = state.rank === "말년병장";
    }

    saveState();
    syncHudChip();
    applyRankPerksToEngine();
    return true;
  }

  function toggleMalnyeonAura() {
    if (state.rank !== "말년병장") return false;
    malnyeonAuraActive = !malnyeonAuraActive;
    syncHudChip();
    return malnyeonAuraActive;
  }

  /* ===================== Comedic 이등병 관등성명 Timing QTE ===================== */
  let qteActive = false;
  let qteOverlay = null;
  let qteRaf = 0;
  let qtePos = 0;
  let qteDir = 1;
  let qteLastTs = 0;
  let qteSpeed = 1.45;
  let qteResultLock = false;

  const QTE_PROMPTS = [
    { target: "이병! 김전입! 충성!", fail: "이병! 김전... 아니 충성병장?!" },
    { target: "제404 생활대대 일병 김전입!", fail: "제404 치킨대대… 아 죄송합니다!" },
    { target: "관물대 각도 90.0도 이상 무!", fail: "관물대 각도… 눈대중으로 대충 90도!" }
  ];
  let qtePromptIdx = 0;

  function ensureQteDom() {
    if (qteOverlay) return qteOverlay;
    const el = document.createElement("div");
    el.id = "army-qte-overlay";
    el.hidden = true;
    el.innerHTML =
      '<div class="army-qte-card">' +
      '  <div class="army-qte-kicker">MILITARY COMEDY QTE · 관등성명</div>' +
      '  <h2 class="army-qte-title">이등병 관등성명 챌린지!</h2>' +
      '  <p class="army-qte-quote" id="army-qte-quote"></p>' +
      '  <div class="army-qte-bar">' +
      '    <div class="army-qte-sweet"></div>' +
      '    <div class="army-qte-cursor" id="army-qte-cursor"></div>' +
      "  </div>" +
      '  <div class="army-qte-result" id="army-qte-result">녹색 골든 존에 맞춰 [Space] 또는 복창 버튼을 누르세요!</div>' +
      '  <div class="army-qte-actions">' +
      '    <button type="button" id="army-qte-shout">복창! (Space)</button>' +
      '    <button type="button" id="army-qte-close">닫기 (Esc)</button>' +
      "  </div>" +
      "</div>";
    document.body.appendChild(el);

    el.querySelector("#army-qte-shout").addEventListener("click", () => submitQte());
    el.querySelector("#army-qte-close").addEventListener("click", () => closeQte());
    qteOverlay = el;
    return el;
  }

  function stepQte(ts) {
    if (!qteActive || qteResultLock) return;
    const dt = qteLastTs ? Math.min(0.05, (ts - qteLastTs) / 1000) : 0.016;
    qteLastTs = ts;
    qtePos += qteDir * qteSpeed * dt;
    if (qtePos >= 1) {
      qtePos = 1;
      qteDir = -1;
    } else if (qtePos <= 0) {
      qtePos = 0;
      qteDir = 1;
    }
    const cursor = document.getElementById("army-qte-cursor");
    if (cursor) cursor.style.left = (qtePos * 100).toFixed(1) + "%";
    qteRaf = requestAnimationFrame(stepQte);
  }

  function openQte() {
    const K = window.__g || window.KRPG;
    if (qteActive) return true;
    const el = ensureQteDom();
    const prompt = QTE_PROMPTS[qtePromptIdx % QTE_PROMPTS.length];
    qtePromptIdx++;
    el.querySelector("#army-qte-quote").textContent = '목표 복창: "' + prompt.target + '"';
    el.querySelector("#army-qte-result").textContent = "녹색 골든 존(중앙)에 맞춰 [Space] 또는 복창 버튼!";
    el.querySelector("#army-qte-result").dataset.outcome = "";
    el.hidden = false;
    qteActive = true;
    qteResultLock = false;
    qtePos = 0.08;
    qteDir = 1;
    qteLastTs = 0;
    if (K?.player?.clearInput) K.player.clearInput();
    qteRaf = requestAnimationFrame(stepQte);
    return true;
  }

  function closeQte() {
    qteActive = false;
    qteResultLock = false;
    if (qteRaf) cancelAnimationFrame(qteRaf);
    qteRaf = 0;
    if (qteOverlay) qteOverlay.hidden = true;
  }

  function submitQte() {
    if (!qteActive || qteResultLock) return;
    qteResultLock = true;
    if (qteRaf) cancelAnimationFrame(qteRaf);
    const K = window.__g || window.KRPG;
    const prompt = QTE_PROMPTS[(qtePromptIdx - 1 + QTE_PROMPTS.length) % QTE_PROMPTS.length];
    const dist = Math.abs(qtePos - 0.5);
    const perfect = dist <= 0.12;
    const good = dist <= 0.22;
    const resEl = document.getElementById("army-qte-result");

    if (perfect || good) {
      const bonus = perfect ? 100 : 65;
      state.qteCleared++;
      state.qteBest = Math.max(state.qteBest, bonus);
      if (resEl) {
        resEl.dataset.outcome = "win";
        resEl.textContent = (perfect ? "★ 칼각 완벽 복창! " : "✓ 깔끔한 복창! ") + '"' + prompt.target + '" (+' + bonus + " XP)";
      }
      if (K?.armyHUD?.spawnCallout) K.armyHUD.spawnCallout(perfect ? "충성! 칼각!" : "충성!");
      if (K?.armyAudio?.playSfx) K.armyAudio.playSfx("salute");
      K?.armySystem?.adjustNeeds?.({ standing: perfect ? 10 : 6, tension: -6 });
      addXp(bonus, "관등성명 QTE");
    } else {
      if (resEl) {
        resEl.dataset.outcome = "fail";
        resEl.textContent = '💥 혀가 꼬였다! "' + prompt.fail + '" (참가상 +20 XP)';
      }
      if (K?.armyHUD?.spawnCallout) K.armyHUD.spawnCallout("정신차려!");
      if (K?.armyAudio?.playSfx) K.armyAudio.playSfx("bonk");
      if (K?.armySlapstick?.flinchPlayer) K.armySlapstick.flinchPlayer();
      K?.armySystem?.adjustNeeds?.({ tension: 8, fatigue: 4 });
      addXp(20, "관등성명 재도전");
    }
    setTimeout(() => {
      if (qteActive) closeQte();
    }, 1500);
  }

  window.addEventListener(
    "keydown",
    (e) => {
      if (!qteActive) return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        submitQte();
      } else if (e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeQte();
      }
    },
    true
  );

  const api = {
    SAVE_KEY,
    RANKS,
    RANK_MAP,
    VALID_RANK_IDS,
    getState: () => ({ ...state, totalXp: getTotalXp(), perks: computePerks() }),
    getRank: () => state.rank,
    getXp: () => getTotalXp(),
    getPerks: computePerks,
    isInvincible: () => computePerks().invincible,
    addXp,
    grantProgress,
    recordSlapstickHit,
    toggleMalnyeonAura,
    syncHudChip,
    getSystemData,
    setSystemData,
    reloadState,
    saveState,
    openQte,
    closeQte,
    isQteActive: () => qteActive
  };
  window.ArmyRank = api;

  const K = window.KRPG;
  if (K && typeof K.onBuilt === "function") {
    K.onBuilt(() => {
      K.armyRank = api;
      syncHudChip();
      applyRankPerksToEngine();
      if (typeof K.addButton === "function") {
        K.addButton("army-qte", "🎖️", "관등성명 QTE / Salute QTE", () => openQte());
      }
    });
  }
})();
