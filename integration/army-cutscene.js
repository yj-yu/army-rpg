/* Like-a-Dragon / 용과 같이 Style Military Comedy Cutscene Director & Freeze-Frame Boss Splashes.
   Canonical IDs: intro_recruit, haengbogwan_entry, locker_inspect, rank_malnyeon.
   Keeps central 60% of the photorealistic PBR 3D canvas cleanly visible (top/bottom letterbox,
   compact calligraphic splash banner, translucent lower-third dialogue box). */
(() => {
  "use strict";
  const K = window.KRPG;
  if (!K) return;

  const CUTSCENES = new Map([
    [
      "intro_recruit",
      {
        id: "intro_recruit",
        titleKo: "제404 생활대대 전입",
        subtitleEn: "WELCOME TO THE 404TH LIFE BATTALION",
        tag: "CHAPTER 01 · 전입신고",
        accent: "#d8b25c",
        tilt: -0.045,
        fovDelta: -9,
        beats: [
          {
            speaker: "안내 방송",
            badge: "PA",
            text: "제404 생활대대에 전입 온 신병을 환영합니다. 지금 이 순간부터 당신의 전역 시계는… 아직 547일 남았습니다."
          },
          {
            speaker: "선임 병장",
            badge: "말년",
            text: "신병, 딱 세 가지만 기억해. 생활관 관물대는 90.0도 칼각, PX 냉동은 10시 40분 오픈런, 그리고 행보관님 시야에는 절대 띄지 마라."
          },
          {
            speaker: "김전입 (신병)",
            badge: "신병",
            text: "이병! 김전입! 모든 건물에 다 들어가 보고, 오늘 안에 부대 최고 에이스가 되겠습니다! 충성!"
          },
          {
            speaker: "행보관 김원사",
            badge: "행보관",
            text: "허허, 패기가 좋구만! 그럼 일단 행정반이랑 위병소, 보급창고부터 싹 돌고 연병장 돌 좀 골라 놓으라고!"
          }
        ]
      }
    ],
    [
      "haengbogwan_entry",
      {
        id: "haengbogwan_entry",
        titleKo: "행보관 강림",
        subtitleEn: "SERGEANT MAJOR KIM · MASTER OF ROLL CALL",
        tag: "BOSS INTRO · 중대 최강자",
        accent: "#d64a38",
        tilt: 0.055,
        fovDelta: -12,
        beats: [
          {
            speaker: "행정반 문소리",
            badge: "SFX",
            text: "끼이익— 행정반 철문이 열리자, 연병장의 모든 참새와 짬타이거가 일제히 부동자세를 취했다."
          },
          {
            speaker: "행보관 김원사",
            badge: "행보관",
            text: "어이! 누가 연병장 한가운데 낙엽 세 장 떨어져 있는데 모른 척 지나갔어?! 내 눈은 레이저 측정기야!"
          },
          {
            speaker: "행보관 김원사",
            badge: "행보관",
            text: "보급창고에서 넉가래랑 싸리비 꺼내 와! 오늘 해 지기 전에 부대 바닥을 거울처럼 닦아 놓는다!"
          },
          {
            speaker: "김전입",
            badge: "긴장",
            text: "(속마음) 아… 이래서 선임들이 행정반 반경 20미터 안에는 얼씬도 말라고 했던 거구나…"
          }
        ]
      }
    ],
    [
      "locker_inspect",
      {
        id: "locker_inspect",
        titleKo: "관물대 점호",
        subtitleEn: "OPERATION 90.0° BLANKET PRECISION",
        tag: "INSPECTION · 칼각 심판",
        accent: "#e3b94f",
        tilt: -0.04,
        fovDelta: -10,
        beats: [
          {
            speaker: "당직사관",
            badge: "점호",
            text: "자, 제404 생활관 관물대 각도 점검 들어간다. 각도기 준비! 모포 모서리 0.5도라도 삐뚤어지면 전원 재정비다!"
          },
          {
            speaker: "행보관 김원사",
            badge: "행보관",
            text: "잠깐! 3번 침상 모포 각도가 89.4도잖아! 0.6도가 모자라면 내 마음도 0.6도만큼 아파진단 말이다!"
          },
          {
            speaker: "생활관 전원",
            badge: "합창",
            text: "시정하겠습니다!! (속마음: 아니 0.6도를 맨눈으로 어떻게 보신 거지?!)"
          }
        ]
      }
    ],
    [
      "rank_malnyeon",
      {
        id: "rank_malnyeon",
        titleKo: "말년병장 각성",
        subtitleEn: "ULTIMATE VETERAN SERGEANT AWAKENING",
        tag: "AWAKENING · 무적 모드",
        accent: "#f3cf68",
        tilt: 0.04,
        fovDelta: -11,
        beats: [
          {
            speaker: "전역모의 빛",
            badge: "각성",
            text: "수많은 제설과 점호, PX 오픈런을 이겨낸 끝에… 마침내 전설의 계급 [말년병장]에 도달했다!"
          },
          {
            speaker: "말년병장 패시브",
            badge: "무적",
            text: "신규 특성 해금: '작업 소집 방송 자동 필터링' + '행보관 시야 은신' + '초강력 말년 충격파'!"
          },
          {
            speaker: "후임 일병",
            badge: "경외",
            text: "우와… 병장님, 방금 걷기만 하셨는데 연병장 눈이 알아서 비켜가는 것 같습니다!"
          },
          {
            speaker: "김말년 (말년병장)",
            badge: "말년",
            text: "후임아, 걱정 마라. 전역 전날까지는 내가 이 제404 생활대대의 평화를 지켜주마. 일단 PX 냉동부터 돌리고!"
          }
        ]
      }
    ]
  ]);

  K.onBuilt(() => {
    const P = K.player;
    if (!P || !K.camera) return;

    const overlay = document.createElement("section");
    overlay.id = "army-cutscene-overlay";
    overlay.dataset.testid = "cutscene-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="army-cs-bar army-cs-bar-top"></div>' +
      '<div class="army-cs-splash" id="army-cs-splash">' +
      '  <div class="army-cs-tag" id="army-cs-tag"></div>' +
      '  <div class="army-cs-title" id="army-cs-title"></div>' +
      '  <div class="army-cs-sub" id="army-cs-sub"></div>' +
      "</div>" +
      '<div class="army-cs-bar army-cs-bar-bot">' +
      '  <div class="army-cs-dialog">' +
      '    <div class="army-cs-speaker-row">' +
      '      <span class="army-cs-badge" id="army-cs-badge"></span>' +
      '      <span class="army-cs-speaker" id="army-cs-speaker"></span>' +
      '      <span class="army-cs-step" id="army-cs-step"></span>' +
      "    </div>" +
      '    <div class="army-cs-caption" id="army-cs-caption" data-testid="cutscene-caption"></div>' +
      '    <div class="army-cs-actions">' +
      '      <button type="button" id="army-btn-cs-next" data-testid="btn-cutscene-next">다음 ▶ (Space)</button>' +
      '      <button type="button" id="army-btn-cs-skip" data-testid="btn-cutscene-skip">건너뛰기 (Esc)</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";
    document.body.appendChild(overlay);

    const splashEl = overlay.querySelector("#army-cs-splash");
    const tagEl = overlay.querySelector("#army-cs-tag");
    const titleEl = overlay.querySelector("#army-cs-title");
    const subEl = overlay.querySelector("#army-cs-sub");
    const badgeEl = overlay.querySelector("#army-cs-badge");
    const speakerEl = overlay.querySelector("#army-cs-speaker");
    const stepEl = overlay.querySelector("#army-cs-step");
    const captionEl = overlay.querySelector("#army-cs-caption");
    const btnNext = overlay.querySelector("#army-btn-cs-next");
    const btnSkip = overlay.querySelector("#army-btn-cs-skip");

    let activeSpec = null;
    let beatIdx = 0;
    let typeTimer = null;
    let typingFull = "";
    let typingDone = true;
    let priorMode = "play";
    let baseFov = K.camera.fov || 58;
    let savedCamera = null;
    let elapsed = 0;

    function clearTimers() {
      if (typeTimer) {
        clearInterval(typeTimer);
        typeTimer = null;
      }
    }

    function restoreCamera() {
      if (K.armySlapstick && typeof K.armySlapstick.resetCameraShake === "function") {
        K.armySlapstick.resetCameraShake();
      }
      if (!K.camera) return;
      if (savedCamera) {
        K.camera.fov = savedCamera.fov;
        K.camera.position.copy(savedCamera.pos);
        K.camera.quaternion.copy(savedCamera.quat);
        K.camera.rotation.z = 0;
        K.camera.updateProjectionMatrix();
        savedCamera = null;
      } else {
        K.camera.fov = baseFov;
        K.camera.rotation.z = 0;
        K.camera.updateProjectionMatrix();
      }
    }

    function renderBeat() {
      if (!activeSpec) return;
      clearTimers();
      const beat = activeSpec.beats[beatIdx];
      if (!beat) {
        finish();
        return;
      }
      badgeEl.textContent = beat.badge || "SCENE";
      speakerEl.textContent = beat.speaker || "";
      stepEl.textContent = (beatIdx + 1) + " / " + activeSpec.beats.length;
      typingFull = beat.text;
      // Show initial lead-in immediately so cutscene-caption is ALWAYS non-empty even on the first tick!
      let shown = Math.min(typingFull.length, 6);
      captionEl.textContent = typingFull.slice(0, shown);
      typingDone = shown >= typingFull.length;

      btnNext.textContent =
        beatIdx >= activeSpec.beats.length - 1 ? "완료 ▶ (Space)" : "다음 ▶ (Space)";

      if (!typingDone) {
        let tickCount = 0;
        typeTimer = setInterval(() => {
          if (!activeSpec) {
            clearTimers();
            return;
          }
          shown = Math.min(typingFull.length, shown + 3);
          captionEl.textContent = typingFull.slice(0, shown);
          tickCount++;
          if (tickCount % 3 === 0 && K.armyAudio?.playSfx) {
            K.armyAudio.playSfx("type");
          }
          if (shown >= typingFull.length) {
            typingDone = true;
            clearTimers();
          }
        }, 28);
      }
    }

    function finish() {
      clearTimers();
      activeSpec = null;
      beatIdx = 0;
      typingDone = true;
      overlay.hidden = true;
      restoreCamera();
      if (P && typeof P.clearInput === "function") P.clearInput();
      if (K.armyHUD && typeof K.armyHUD.setMode === "function") {
        K.armyHUD.setMode(priorMode === "title" ? "play" : priorMode);
      }
    }

    function advance() {
      if (!activeSpec) return false;
      if (!typingDone) {
        // First click/press finishes typewriter immediately if still typing, OR if user clicks Next quickly
        // move straight to next beat so deterministic E2E clicks advance reliably!
        clearTimers();
        typingDone = true;
        captionEl.textContent = typingFull;
      }
      beatIdx++;
      if (beatIdx >= activeSpec.beats.length) {
        finish();
      } else {
        if (K.armyAudio?.playSfx) K.armyAudio.playSfx("click");
        renderBeat();
      }
      return true;
    }

    function skip() {
      if (!activeSpec) return false;
      if (K.armyAudio?.playSfx) K.armyAudio.playSfx("click");
      finish();
      return true;
    }

    function trigger(id) {
      if (typeof id !== "string" || !CUTSCENES.has(id)) return false;
      // Cleanly reset any active cutscene and any active slapstick camera shake BEFORE snapshotting savedCamera!
      clearTimers();
      if (K.armySlapstick && typeof K.armySlapstick.resetCameraShake === "function") {
        K.armySlapstick.resetCameraShake();
      }
      if (!activeSpec) {
        K.camera.rotation.z = 0;
        baseFov = Number.isFinite(K.camera.fov) ? K.camera.fov : 58;
        savedCamera = {
          fov: baseFov,
          pos: K.camera.position.clone(),
          quat: K.camera.quaternion.clone()
        };
        const curMode = window.__GAME_QA__?.getState?.().mode || "play";
        priorMode = curMode === "cutscene" ? "play" : curMode;
      }
      activeSpec = CUTSCENES.get(id);
      beatIdx = 0;
      elapsed = 0;

      if (P && typeof P.clearInput === "function") P.clearInput();
      if (K.armyHUD && typeof K.armyHUD.setMode === "function") {
        K.armyHUD.setMode("cutscene");
      }

      overlay.style.setProperty("--cs-accent", activeSpec.accent);
      tagEl.textContent = activeSpec.tag;
      titleEl.textContent = activeSpec.titleKo;
      subEl.textContent = activeSpec.subtitleEn;
      splashEl.classList.remove("army-cs-splash-pop");
      void splashEl.offsetWidth;
      splashEl.classList.add("army-cs-splash-pop");

      overlay.hidden = false;
      renderBeat();
      if (K.armyAudio?.playSfx) K.armyAudio.playSfx("splash");
      return true;
    }

    btnNext.addEventListener("click", (e) => {
      e.stopPropagation();
      advance();
    });
    btnSkip.addEventListener("click", (e) => {
      e.stopPropagation();
      skip();
    });

    window.addEventListener(
      "keydown",
      (e) => {
        if (!activeSpec) return;
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          advance();
        } else if (e.code === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          skip();
        }
      },
      true
    );

    // Dramatic zoom + subtle Dutch-tilt freeze-frame (runs AFTER player.js & army-slapstick.js)
    K.onFrame((dt) => {
      if (!activeSpec) return;
      elapsed += Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (P && typeof P.clearInput === "function") P.clearInput();

      const ease = 1 - Math.pow(1 - Math.min(1, elapsed / 0.45), 3);
      const targetFov = Math.max(38, baseFov + activeSpec.fovDelta * ease);
      if (Math.abs(K.camera.fov - targetFov) > 0.05) {
        K.camera.fov = targetFov;
        K.camera.updateProjectionMatrix();
      }
      // Frame the player dramatically with a subtle Yakuza close-up Dutch tilt (clamped indoors!)
      const indoor = window.ArmyRoom?.roomAt ? window.ArmyRoom.roomAt(P.pos.x, P.pos.z) : null;
      const yaw = P.yaw + 0.42 + Math.sin(elapsed * 0.5) * 0.08;
      const dist = (indoor ? Math.min(3.4, indoor.camDist || 3.4) : 4.6) - 0.65 * ease;
      const fx = P.pos.x;
      const fy = P.pos.y + 1.48;
      const fz = P.pos.z;
      let cx = fx + Math.sin(yaw) * dist;
      let cz = fz + Math.cos(yaw) * dist;
      let cy = Math.max(K.hAt(cx, cz) + 0.85, fy + 0.35);
      if (indoor) {
        cx = Math.max(indoor.x - indoor.width / 2 + 0.7, Math.min(indoor.x + indoor.width / 2 - 0.7, cx));
        cz = Math.max(indoor.z - indoor.depth / 2 + 0.7, Math.min(indoor.z + indoor.depth / 2 - 0.7, cz));
        cy = Math.min(cy, K.hAt(P.pos.x, P.pos.z) + 3.1);
      }
      K.camera.position.set(cx, cy, cz);
      K.camera.lookAt(fx, fy, fz);
      K.camera.rotation.z += activeSpec.tilt * ease;
    });

    // Add quick cutscene replay button in Ops Drawer (#menu)
    let replayIdx = 0;
    const replayOrder = ["intro_recruit", "haengbogwan_entry", "locker_inspect", "rank_malnyeon"];
    if (typeof K.addButton === "function") {
      K.addButton("army-cutscene-btn", "🎬", "코믹 컷신 / Cutscene", () => {
        const id = replayOrder[replayIdx % replayOrder.length];
        replayIdx++;
        trigger(id);
      });
    }

    K.armyCutscene = {
      ready: true,
      ids: Array.from(CUTSCENES.keys()),
      has: (id) => typeof id === "string" && CUTSCENES.has(id),
      getActive: () => (activeSpec ? activeSpec.id : null),
      trigger,
      advance,
      skip
    };
  });
})();
