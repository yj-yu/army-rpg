export interface InputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
  specialPressed: boolean;
  interactPressed: boolean;
  mutePressed: boolean;
  menuPressed: boolean;
  orbitDeltaX: number;
  orbitDeltaY: number;
}

export interface MobileDetectEnv {
  maxTouchPoints: number;
  coarsePointer: boolean;
  innerWidth: number;
}

/**
 * CRITICAL Chromium 159 fix:
 * Never rely solely on `'ontouchstart' in window` (evaluates false in Chromium 159 emulation).
 */
export function shouldShowMobileControls(env?: MobileDetectEnv): boolean {
  if (env) {
    return env.maxTouchPoints > 0 || env.coarsePointer || env.innerWidth <= 900;
  }
  if (typeof window === 'undefined') return false;
  const maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
  const coarse =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
  return maxTouchPoints > 0 || coarse || window.innerWidth <= 900;
}

export class InputManager {
  private readonly keysDown = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private activeJoyPointerId: number | null = null;
  private activeJoyTouchId: number | null = null;

  private isMouseDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private pendingOrbitX = 0;
  private pendingOrbitY = 0;

  private jumpQueued = false;
  private attackQueued = false;
  private specialQueued = false;
  private interactQueued = false;
  private muteQueued = false;
  private menuQueued = false;

  private mobileVisible = false;
  private forceMobileOverride: boolean | null = null;

  private joyEl: HTMLElement | null = null;
  private joyKnobEl: HTMLElement | null = null;
  private onUserGesture?: () => void;

  constructor(onUserGesture?: () => void) {
    this.onUserGesture = onUserGesture;
    this.mobileVisible = shouldShowMobileControls();
  }

  isMobileVisible(): boolean {
    return this.forceMobileOverride ?? this.mobileVisible;
  }

  refreshMobileDetection(): boolean {
    this.mobileVisible = shouldShowMobileControls();
    return this.isMobileVisible();
  }

  setForceMobile(override: boolean | null): void {
    this.forceMobileOverride = override;
  }

  /**
   * Resets all held movement keys & joystick axes to (0, 0) for zero post-release drift.
   */
  resetAll(): void {
    this.keysDown.clear();
    this.resetJoystick();
    this.isMouseDragging = false;
    this.pendingOrbitX = 0;
    this.pendingOrbitY = 0;
  }

  resetJoystick(): void {
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.activeJoyPointerId = null;
    this.activeJoyTouchId = null;
    if (this.joyKnobEl) {
      this.joyKnobEl.style.transform = 'translate(-50%, -50%)';
    }
  }

  setKeyState(code: string, down: boolean): void {
    if (down) {
      const wasDown = this.keysDown.has(code);
      this.keysDown.add(code);
      if (!wasDown) {
        if (code === 'Space') this.jumpQueued = true;
        if (code === 'KeyJ') this.attackQueued = true;
        if (code === 'KeyK') this.specialQueued = true;
        if (code === 'KeyE') this.interactQueued = true;
        if (code === 'KeyM') this.muteQueued = true;
        if (code === 'Escape') this.menuQueued = true;
      }
    } else {
      this.keysDown.delete(code);
    }
  }

  setVirtualJoystick(nx: number, ny: number): void {
    const mag = Math.hypot(nx, ny);
    if (mag > 1) {
      this.touchMoveX = nx / mag;
      this.touchMoveY = ny / mag;
    } else if (mag < 0.08) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
    } else {
      this.touchMoveX = nx;
      this.touchMoveY = ny;
    }
    if (this.joyKnobEl) {
      const px = this.touchMoveX * 34;
      const py = this.touchMoveY * 34;
      this.joyKnobEl.style.transform = `translate(calc(-50% + ${px.toFixed(1)}px), calc(-50% + ${py.toFixed(1)}px))`;
    }
  }

  triggerAction(action: 'jump' | 'attack' | 'special' | 'interact' | 'mute' | 'menu'): void {
    this.onUserGesture?.();
    if (action === 'jump') this.jumpQueued = true;
    else if (action === 'attack') this.attackQueued = true;
    else if (action === 'special') this.specialQueued = true;
    else if (action === 'interact') this.interactQueued = true;
    else if (action === 'mute') this.muteQueued = true;
    else if (action === 'menu') this.menuQueued = true;
  }

  attachWindowListeners(canvas: HTMLCanvasElement): void {
    window.addEventListener('keydown', (e) => {
      this.onUserGesture?.();
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
      ) {
        e.preventDefault();
      }
      this.setKeyState(e.code, true);
    });

    window.addEventListener('keyup', (e) => {
      this.setKeyState(e.code, false);
    });

    window.addEventListener('blur', () => this.resetAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetAll();
    });
    window.addEventListener('resize', () => {
      this.refreshMobileDetection();
    });

    // Mouse drag camera orbit + left/right click comic actions on canvas
    let dragDistance = 0;
    canvas.addEventListener('mousedown', (e) => {
      this.onUserGesture?.();
      if (e.button === 0) {
        this.isMouseDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        dragDistance = 0;
      } else if (e.button === 2) {
        this.specialQueued = true;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isMouseDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      this.pendingOrbitX += dx;
      this.pendingOrbitY += dy;
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 && this.isMouseDragging) {
        this.isMouseDragging = false;
        if (dragDistance < 8 && e.target === canvas) {
          this.attackQueued = true;
        }
      }
    });

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  /**
   * Binds virtual joystick supporting BOTH Pointer Events and Touch Events (CDP Input.dispatchTouchEvent).
   */
  bindJoystick(joyEl: HTMLElement, knobEl: HTMLElement): void {
    this.joyEl = joyEl;
    this.joyKnobEl = knobEl;

    const updateFromClientXY = (clientX: number, clientY: number) => {
      if (!this.joyEl) return;
      const rect = this.joyEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(24, rect.width * 0.42);
      const nx = (clientX - cx) / maxR;
      const ny = (clientY - cy) / maxR;
      this.setVirtualJoystick(nx, ny);
    };

    // Pointer Events path
    joyEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onUserGesture?.();
      if (this.activeJoyPointerId !== null) return;
      this.activeJoyPointerId = e.pointerId;
      try {
        joyEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if synthetic event lacks capture support
      }
      updateFromClientXY(e.clientX, e.clientY);
    });

    joyEl.addEventListener('pointermove', (e) => {
      if (this.activeJoyPointerId !== e.pointerId) return;
      e.preventDefault();
      updateFromClientXY(e.clientX, e.clientY);
    });

    const endPointer = (e: PointerEvent) => {
      if (this.activeJoyPointerId !== e.pointerId) return;
      this.resetJoystick();
    };
    joyEl.addEventListener('pointerup', endPointer);
    joyEl.addEventListener('pointercancel', endPointer);
    joyEl.addEventListener('lostpointercapture', endPointer);

    // Native Touch Events fallback (ensures CDP Input.dispatchTouchEvent works flawlessly)
    joyEl.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this.onUserGesture?.();
        if (this.activeJoyTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        this.activeJoyTouchId = t.identifier;
        updateFromClientXY(t.clientX, t.clientY);
      },
      { passive: false }
    );

    joyEl.addEventListener(
      'touchmove',
      (e) => {
        if (this.activeJoyTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.activeJoyTouchId) {
            e.preventDefault();
            updateFromClientXY(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const endTouch = (e: TouchEvent) => {
      if (this.activeJoyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.activeJoyTouchId) {
          this.resetJoystick();
          break;
        }
      }
    };
    joyEl.addEventListener('touchend', endTouch);
    joyEl.addEventListener('touchcancel', endTouch);
  }

  getMoveAxes(): { moveX: number; moveY: number } {
    let kx = 0;
    let ky = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) kx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) kx += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) ky -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) ky += 1;

    let mx = kx + this.touchMoveX;
    let my = ky + this.touchMoveY;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    return { moveX: mx, moveY: my };
  }

  sampleFrame(): InputState {
    const { moveX, moveY } = this.getMoveAxes();
    const state: InputState = {
      moveX,
      moveY,
      sprint: this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight'),
      jumpPressed: this.jumpQueued,
      attackPressed: this.attackQueued,
      specialPressed: this.specialQueued,
      interactPressed: this.interactQueued,
      mutePressed: this.muteQueued,
      menuPressed: this.menuQueued,
      orbitDeltaX: this.pendingOrbitX,
      orbitDeltaY: this.pendingOrbitY,
    };

    this.jumpQueued = false;
    this.attackQueued = false;
    this.specialQueued = false;
    this.interactQueued = false;
    this.muteQueued = false;
    this.menuQueued = false;
    this.pendingOrbitX = 0;
    this.pendingOrbitY = 0;

    return state;
  }
}
