import { describe, expect, it } from 'vitest';
import { InputManager, shouldShowMobileControls } from '../../src/core/InputManager';

describe('InputManager & Chromium 159 Mobile Detection', () => {
  it('detects mobile via maxTouchPoints, coarse pointer, or narrow width (never ontouchstart only)', () => {
    expect(
      shouldShowMobileControls({ maxTouchPoints: 0, coarsePointer: false, innerWidth: 1280 })
    ).toBe(false);
    expect(
      shouldShowMobileControls({ maxTouchPoints: 1, coarsePointer: false, innerWidth: 1280 })
    ).toBe(true);
    expect(
      shouldShowMobileControls({ maxTouchPoints: 0, coarsePointer: true, innerWidth: 1280 })
    ).toBe(true);
    expect(
      shouldShowMobileControls({ maxTouchPoints: 0, coarsePointer: false, innerWidth: 390 })
    ).toBe(true);
  });

  it('normalizes diagonal WASD movement and resets cleanly with zero drift', () => {
    const input = new InputManager();
    input.setKeyState('KeyW', true);
    input.setKeyState('KeyD', true);

    const diag = input.getMoveAxes();
    expect(Math.hypot(diag.moveX, diag.moveY)).toBeCloseTo(1, 5);
    expect(diag.moveX).toBeGreaterThan(0.7);
    expect(diag.moveY).toBeLessThan(-0.7);

    input.resetAll();
    const afterReset = input.getMoveAxes();
    expect(afterReset.moveX).toBe(0);
    expect(afterReset.moveY).toBe(0);
  });

  it('applies virtual joystick deadzone, clamps magnitude, and resets to zero on release', () => {
    const input = new InputManager();
    input.setVirtualJoystick(0.03, 0.02);
    expect(input.getMoveAxes()).toEqual({ moveX: 0, moveY: 0 });

    input.setVirtualJoystick(2.0, 0);
    expect(input.getMoveAxes()).toEqual({ moveX: 1, moveY: 0 });

    input.resetJoystick();
    expect(input.getMoveAxes()).toEqual({ moveX: 0, moveY: 0 });
  });

  it('consumes edge-triggered action presses once per sampled frame', () => {
    const input = new InputManager();
    input.setKeyState('KeyJ', true);
    input.setKeyState('KeyK', true);
    input.setKeyState('KeyE', true);
    input.setKeyState('Space', true);

    const frame1 = input.sampleFrame();
    expect(frame1.attackPressed).toBe(true);
    expect(frame1.specialPressed).toBe(true);
    expect(frame1.interactPressed).toBe(true);
    expect(frame1.jumpPressed).toBe(true);

    // Held keys must not re-fire single-press actions on next frame
    const frame2 = input.sampleFrame();
    expect(frame2.attackPressed).toBe(false);
    expect(frame2.specialPressed).toBe(false);
    expect(frame2.interactPressed).toBe(false);
    expect(frame2.jumpPressed).toBe(false);
  });

  it('ignores secondary touchstart/pointerdown on joystick while first finger is active and resets on lostpointercapture', () => {
    const listeners = new Map<string, Array<(e: unknown) => void>>();
    const fakeJoyEl = {
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 120,
        height: 120,
        right: 120,
        bottom: 120,
      }),
      setPointerCapture: () => {},
    } as unknown as HTMLElement;

    const fakeKnobEl = {
      style: { transform: '' },
    } as unknown as HTMLElement;

    const fire = (type: string, evt: Record<string, unknown>) => {
      const payload = { preventDefault: () => {}, ...evt };
      for (const fn of listeners.get(type) ?? []) {
        fn(payload);
      }
    };

    const input = new InputManager();
    input.bindJoystick(fakeJoyEl, fakeKnobEl);

    // 1. Touch path: finger 0 holds right side of joystick
    fire('touchstart', {
      changedTouches: [{ identifier: 0, clientX: 105, clientY: 60 }],
    });
    const axesF0 = input.getMoveAxes();
    expect(axesF0.moveX).toBeGreaterThan(0.8);
    expect(axesF0.moveY).toBe(0);

    // Finger 1 touches left side while finger 0 is active -> MUST be ignored
    fire('touchstart', {
      changedTouches: [{ identifier: 1, clientX: 15, clientY: 60 }],
    });
    expect(input.getMoveAxes().moveX).toBeCloseTo(axesF0.moveX, 5);

    // Finger 1 moves & lifts -> MUST NOT affect finger 0
    fire('touchmove', {
      changedTouches: [{ identifier: 1, clientX: 10, clientY: 10 }],
    });
    fire('touchend', {
      changedTouches: [{ identifier: 1, clientX: 10, clientY: 10 }],
    });
    expect(input.getMoveAxes().moveX).toBeCloseTo(axesF0.moveX, 5);

    // Finger 0 lifts -> resets cleanly to (0, 0)
    fire('touchend', {
      changedTouches: [{ identifier: 0, clientX: 105, clientY: 60 }],
    });
    expect(input.getMoveAxes()).toEqual({ moveX: 0, moveY: 0 });

    // 2. Pointer path: pointer 10 holds right side; pointer 11 on left is ignored
    fire('pointerdown', { pointerId: 10, clientX: 105, clientY: 60 });
    const axesP10 = input.getMoveAxes();
    expect(axesP10.moveX).toBeGreaterThan(0.8);

    fire('pointerdown', { pointerId: 11, clientX: 15, clientY: 60 });
    expect(input.getMoveAxes().moveX).toBeCloseTo(axesP10.moveX, 5);

    // lostpointercapture on active pointer resets joystick cleanly
    fire('lostpointercapture', { pointerId: 10 });
    expect(input.getMoveAxes()).toEqual({ moveX: 0, moveY: 0 });
  });
});
