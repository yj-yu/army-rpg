import * as THREE from 'three';
import type { GameMode, ZoneId } from '../core/types';
import { ZONE_LIST, ZONE_MAP } from '../world/Collision';
import type { CampNPC } from '../entities/NPCSystem';
import type { InputManager } from '../core/InputManager';

export interface ComicUICallbacks {
  onStartGame: () => void;
  onToggleAudio: () => void;
  onToggleMenu: () => void;
  onWarpZone: (zoneId: ZoneId) => void;
  onDismissDialogue: () => void;
}

export class ComicUI {
  private readonly titleEl: HTMLDivElement;
  private readonly hudEl: HTMLDivElement;
  private readonly rankEl: HTMLElement;
  private readonly zoneEl: HTMLElement;
  private readonly hpFillEl: HTMLElement;
  private readonly hpTextEl: HTMLElement;
  private readonly questBodyEl: HTMLElement;
  private readonly audioBtn: HTMLButtonElement;
  private readonly desktopHintsEl: HTMLDivElement;
  private readonly touchControlsEl: HTMLDivElement;
  private readonly interactPromptEl: HTMLButtonElement;
  private readonly dialogueEl: HTMLDivElement;
  private readonly dialogueSpeakerEl: HTMLElement;
  private readonly dialogueTextEl: HTMLElement;
  private readonly menuModalEl: HTMLDivElement;
  private readonly nameplatesLayer: HTMLDivElement;
  private readonly nameplateMap = new Map<string, HTMLDivElement>();

  private dialogueTimeout: number | null = null;

  constructor(
    root: HTMLElement,
    input: InputManager,
    callbacks: ComicUICallbacks
  ) {
    root.innerHTML = `
      <div class="npc-nameplates-layer" id="npc-nameplates"></div>

      <section class="title-screen" data-testid="title-screen">
        <div class="title-header">
          <div class="title-kicker">3D 카툰 코믹 액션 RPG · DAY 1</div>
          <h1 class="title-logo">군대 RPG</h1>
          <p class="title-subtitle">제404 병맛생활대대 · 각 잡자 90.0°!</p>
        </div>

        <div class="title-footer">
          <button class="comic-btn btn-start-main" data-testid="btn-start" type="button">
            출동! 병영 입소 ▶
          </button>
          <div class="title-hints">
            <span class="hint-chip">WASD 이동</span>
            <span class="hint-chip">J/좌클릭 경례퍽!</span>
            <span class="hint-chip">K/우클릭 충성!</span>
            <span class="hint-chip">E 대화</span>
            <span class="hint-chip">M 음소거</span>
          </div>
          <div class="title-disclaimer">
            완전히 가상의 생활 코미디 부대 · CC0/오리지널 에셋 기반 · 데스크톱 &amp; 모바일 지원
          </div>
        </div>
      </section>

      <section class="hud-root hidden" data-testid="hud-root">
        <div class="hud-top">
          <div class="comic-panel hud-status-card">
            <div class="hud-rank-row">
              <span class="hud-rank-badge" data-testid="hud-rank">신병</span>
              <span class="hud-zone-pill" id="hud-zone-pill">연병장</span>
            </div>
            <div class="hud-hp-wrap" data-testid="hud-hp">
              <span>기합</span>
              <div class="hud-bar-track">
                <div class="hud-bar-fill" id="hud-hp-fill"></div>
              </div>
              <span id="hud-hp-text">100</span>
            </div>
          </div>

          <div class="hud-right-col">
            <div class="hud-icon-row">
              <button
                class="comic-btn hud-icon-btn"
                data-testid="btn-audio-toggle"
                type="button"
                aria-label="사운드 음소거 토글"
              >🔊 소리</button>
              <button
                class="comic-btn hud-icon-btn"
                data-testid="btn-menu"
                type="button"
                aria-label="메뉴 및 부대 지도"
              >☰ 메뉴</button>
            </div>
            <div class="comic-panel hud-quest-card" data-testid="hud-quest">
              <div class="hud-quest-title">★ 신병 적응 임무</div>
              <div class="hud-quest-body" id="hud-quest-body">
                부대 식구들과 인사하기 (0/6)
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="hud-bottom-center">
        <button class="interact-prompt hidden" id="interact-prompt" type="button">
          [E] 대화하기
        </button>
        <div class="comic-panel dialogue-bubble hidden" id="dialogue-bubble">
          <div class="dialogue-speaker" id="dialogue-speaker">행보관</div>
          <p class="dialogue-text" id="dialogue-text"></p>
          <div class="dialogue-close-hint">클릭하거나 E 키로 다음 대사</div>
        </div>
      </div>

      <div class="desktop-controls-bar hidden" id="desktop-controls-bar">
        <span class="hint-chip">WASD 이동</span>
        <span class="hint-chip">Shift 전력질주</span>
        <span class="hint-chip">Space 점프</span>
        <span class="hint-chip">J 경례/퍽!</span>
        <span class="hint-chip">K 충성!</span>
        <span class="hint-chip">E 대화</span>
      </div>

      <div class="touch-controls hidden" data-testid="touch-controls">
        <div class="touch-joystick" data-testid="touch-joystick" aria-label="이동 조이스틱">
          <div class="touch-joystick-knob" id="touch-joystick-knob"></div>
        </div>
        <div class="touch-actions">
          <button class="touch-btn touch-btn-special" data-testid="touch-btn-special" type="button">충성!</button>
          <button class="touch-btn touch-btn-attack" data-testid="touch-btn-attack" type="button">퍽!</button>
          <button class="touch-btn touch-btn-interact" data-testid="touch-btn-interact" type="button">대화</button>
          <button class="touch-btn touch-btn-jump" data-testid="touch-btn-jump" type="button">점프</button>
        </div>
      </div>

      <div class="menu-modal hidden" id="menu-modal">
        <div class="comic-panel menu-card">
          <div class="menu-header">
            <h2>제404 병맛생활대대 안내</h2>
            <button class="comic-btn hud-icon-btn" id="btn-menu-close" type="button">✕ 닫기</button>
          </div>
          <div class="warp-grid" id="warp-grid"></div>
          <ul class="menu-help-list">
            <li><strong>이동</strong>: WASD / 화살표 / 모바일 조이스틱 (Shift 질주, Space 점프)</li>
            <li><strong>코믹 액션</strong>: J / 좌클릭 (경례·퍽!), K / 우클릭 ("충성!" 충격파)</li>
            <li><strong>상호작용</strong>: E (NPC·짬타이거와 대화), 마우스 드래그 (카메라 회전), M (음소거)</li>
          </ul>
          <div class="menu-credits">
            CC0 3D 에셋 출처: Quaternius (cat.glb), Kenney (bed_bunk, desk, bookcase), KayKit (bench_park, chair_wood) + 오리지널 프로시저럴 3D 에셋 (olive_locker, olive_container, fitness props). 완전 가상의 코미디 세계관입니다.
          </div>
        </div>
      </div>
    `;

    this.titleEl = root.querySelector('[data-testid="title-screen"]')!;
    this.hudEl = root.querySelector('[data-testid="hud-root"]')!;
    this.rankEl = root.querySelector('[data-testid="hud-rank"]')!;
    this.zoneEl = root.querySelector('#hud-zone-pill')!;
    this.hpFillEl = root.querySelector('#hud-hp-fill')!;
    this.hpTextEl = root.querySelector('#hud-hp-text')!;
    this.questBodyEl = root.querySelector('#hud-quest-body')!;
    this.audioBtn = root.querySelector('[data-testid="btn-audio-toggle"]')!;
    this.desktopHintsEl = root.querySelector('#desktop-controls-bar')!;
    this.touchControlsEl = root.querySelector('[data-testid="touch-controls"]')!;
    this.interactPromptEl = root.querySelector('#interact-prompt')!;
    this.dialogueEl = root.querySelector('#dialogue-bubble')!;
    this.dialogueSpeakerEl = root.querySelector('#dialogue-speaker')!;
    this.dialogueTextEl = root.querySelector('#dialogue-text')!;
    this.menuModalEl = root.querySelector('#menu-modal')!;
    this.nameplatesLayer = root.querySelector('#npc-nameplates')!;

    // Populate quick-warp buttons inside menu modal
    const warpGrid = root.querySelector('#warp-grid')!;
    for (const z of ZONE_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'comic-btn warp-btn';
      btn.textContent = `▶ ${z.nameKo}`;
      btn.addEventListener('click', () => {
        callbacks.onWarpZone(z.id);
      });
      warpGrid.appendChild(btn);
    }

    // Event bindings
    const startBtn = root.querySelector<HTMLButtonElement>('[data-testid="btn-start"]')!;
    startBtn.addEventListener('click', () => callbacks.onStartGame());

    this.audioBtn.addEventListener('click', () => callbacks.onToggleAudio());
    root.querySelector('[data-testid="btn-menu"]')!.addEventListener('click', () => {
      callbacks.onToggleMenu();
    });
    root.querySelector('#btn-menu-close')!.addEventListener('click', () => {
      callbacks.onToggleMenu();
    });

    this.interactPromptEl.addEventListener('click', () => {
      input.triggerAction('interact');
    });
    this.dialogueEl.addEventListener('click', () => {
      callbacks.onDismissDialogue();
    });

    // Bind mobile touch joystick + comic action buttons
    const joyEl = root.querySelector<HTMLElement>('[data-testid="touch-joystick"]')!;
    const knobEl = root.querySelector<HTMLElement>('#touch-joystick-knob')!;
    input.bindJoystick(joyEl, knobEl);

    const bindTouchAction = (
      selector: string,
      action: 'attack' | 'special' | 'jump' | 'interact'
    ) => {
      const btn = root.querySelector<HTMLButtonElement>(selector)!;
      const fire = (e: Event) => {
        e.preventDefault();
        input.triggerAction(action);
      };
      btn.addEventListener('pointerdown', fire);
    };

    bindTouchAction('[data-testid="touch-btn-attack"]', 'attack');
    bindTouchAction('[data-testid="touch-btn-special"]', 'special');
    bindTouchAction('[data-testid="touch-btn-jump"]', 'jump');
    bindTouchAction('[data-testid="touch-btn-interact"]', 'interact');
  }

  private lastModeKey = '';
  private mobileVisible = false;

  syncMode(mode: GameMode, mobileVisible: boolean): void {
    const key = `${mode}|${mobileVisible}`;
    if (key === this.lastModeKey) return;
    this.lastModeKey = key;
    this.mobileVisible = mobileVisible;

    const isTitle = mode === 'title';
    const isPause = mode === 'pause';

    this.titleEl.classList.toggle('hidden', !isTitle);
    this.hudEl.classList.toggle('hidden', isTitle);
    this.menuModalEl.classList.toggle('hidden', !isPause);

    const showTouch = !isTitle && !isPause && mobileVisible;
    this.touchControlsEl.classList.toggle('hidden', !showTouch);
    this.desktopHintsEl.classList.toggle('hidden', isTitle || isPause || mobileVisible);
    this.nameplatesLayer.style.display = isTitle ? 'none' : 'block';
  }

  private lastHudKey = '';

  updateHud(opts: {
    rank: string;
    zoneId: ZoneId;
    hp: number;
    maxHp: number;
    questText: string;
    muted: boolean;
    nearestNpc: CampNPC | null;
  }): void {
    const key = `${opts.rank}|${opts.zoneId}|${Math.round(opts.hp)}|${opts.maxHp}|${opts.questText}|${opts.muted}|${opts.nearestNpc?.id ?? ''}|${this.mobileVisible}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.rankEl.textContent = opts.rank;
    this.zoneEl.textContent = ZONE_MAP[opts.zoneId]?.nameKo ?? opts.zoneId;
    const pct = Math.max(0, Math.min(100, (opts.hp / Math.max(1, opts.maxHp)) * 100));
    this.hpFillEl.style.width = `${pct.toFixed(0)}%`;
    this.hpTextEl.textContent = `${Math.round(opts.hp)}`;
    this.questBodyEl.textContent = opts.questText;

    this.audioBtn.textContent = opts.muted ? '🔇 꺼짐' : '🔊 소리';
    this.audioBtn.classList.toggle('muted', opts.muted);

    if (opts.nearestNpc) {
      const prefix = this.mobileVisible ? '💬' : '[E]';
      this.interactPromptEl.textContent = `${prefix} ${opts.nearestNpc.name}에게 말 걸기`;
      this.interactPromptEl.classList.remove('hidden');
    } else {
      this.interactPromptEl.classList.add('hidden');
    }
  }

  showDialogue(speaker: string, text: string): void {
    this.dialogueSpeakerEl.textContent = speaker;
    this.dialogueTextEl.textContent = text;
    this.dialogueEl.classList.remove('hidden');

    if (this.dialogueTimeout !== null) {
      window.clearTimeout(this.dialogueTimeout);
    }
    this.dialogueTimeout = window.setTimeout(() => {
      this.hideDialogue();
    }, 5200);
  }

  hideDialogue(): void {
    this.dialogueEl.classList.add('hidden');
    if (this.dialogueTimeout !== null) {
      window.clearTimeout(this.dialogueTimeout);
      this.dialogueTimeout = null;
    }
  }

  isDialogueVisible(): boolean {
    return !this.dialogueEl.classList.contains('hidden');
  }

  /**
   * Projects floating Korean comic nameplates above NPCs when within view & readable range.
   */
  updateNameplates(
    npcs: readonly CampNPC[],
    camera: THREE.Camera,
    playerPos: THREE.Vector3,
    viewW: number,
    viewH: number
  ): void {
    const proj = new THREE.Vector3();
    for (const npc of npcs) {
      let plate = this.nameplateMap.get(npc.id);
      if (!plate) {
        plate = document.createElement('div');
        plate.className = 'npc-plate';
        plate.innerHTML = `<span>${npc.name}</span><span class="npc-plate-role">${npc.roleBadge}</span>`;
        this.nameplatesLayer.appendChild(plate);
        this.nameplateMap.set(npc.id, plate);
      }

      const dist = npc.position.distanceTo(playerPos);
      if (dist > 34) {
        plate.style.display = 'none';
        continue;
      }

      proj.set(npc.position.x, npc.position.y + (npc.isCat ? 1.55 : 3.25), npc.position.z);
      proj.project(camera);

      const visible = proj.z > -1 && proj.z < 1 && Math.abs(proj.x) < 0.92 && Math.abs(proj.y) < 0.86;
      if (!visible) {
        plate.style.display = 'none';
        continue;
      }

      const sx = (proj.x * 0.5 + 0.5) * viewW;
      const sy = (-proj.y * 0.5 + 0.5) * viewH;

      // Avoid overlapping top HUD band
      if (sy < 86 || sy > viewH - 64) {
        plate.style.display = 'none';
        continue;
      }

      plate.style.display = 'flex';
      plate.style.left = `${sx.toFixed(1)}px`;
      plate.style.top = `${sy.toFixed(1)}px`;
    }
  }
}
