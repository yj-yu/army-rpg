import { describe, expect, it, vi } from 'vitest';
import {
  clampBgmNextNoteTime,
  SoundEngine,
  type AudioStorageLike,
} from '../../src/audio/SoundEngine';
import { ALL_EXPRESSIONS, drawComicFaceToCanvas } from '../../src/entities/ComicCharacter';
import type { GameQASnapshot } from '../../src/core/types';

function createMemoryStorage(): AudioStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

function createMockAudioContext(opts: {
  initialState: AudioContextState;
  resumeResolvesTo?: AudioContextState;
  rejectResume?: boolean;
}) {
  let state: AudioContextState = opts.initialState;
  const createBuffer = vi.fn((_channels: number, length: number, sampleRate: number) => ({
    length,
    sampleRate,
    getChannelData: () => new Float32Array(length),
  }));
  const ctx = {
    get state() {
      return state;
    },
    currentTime: 1.0,
    sampleRate: 44100,
    destination: {},
    createGain: () => ({
      gain: {
        value: 0,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        setTargetAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }),
    createOscillator: () => ({
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }),
    createBuffer,
    createBufferSource: () => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
    }),
    createBiquadFilter: () => ({
      type: 'highpass',
      frequency: { value: 0 },
      connect: vi.fn(),
    }),
    resume: vi.fn(async () => {
      if (opts.rejectResume) {
        throw new Error('Autoplay blocked');
      }
      if (opts.resumeResolvesTo) {
        state = opts.resumeResolvesTo;
      }
    }),
    close: vi.fn(async () => {
      state = 'closed';
    }),
    addEventListener: vi.fn(),
  };
  return { ctx: ctx as unknown as AudioContext, createBuffer };
}

describe('SoundEngine persistence & autoplay safety', () => {
  it('persists mute state under army-rpg:audio and reloads cleanly', () => {
    const storage = createMemoryStorage();
    const s1 = new SoundEngine(storage);
    expect(s1.isMuted()).toBe(false);
    expect(s1.getState().bgmTrack).toBe('barracks_march');

    expect(s1.toggleMute()).toBe(true);
    expect(s1.isMuted()).toBe(true);

    // Reloading a second engine reads persisted muted preference
    const s2 = new SoundEngine(storage);
    expect(s2.isMuted()).toBe(true);

    // Calling playSfx/unlock in headless Node environment never throws
    expect(() => s2.unlock()).not.toThrow();
    expect(() => s2.playSfx('bonk')).not.toThrow();
    expect(() => s2.playSfx('shout')).not.toThrow();
    expect(() => s2.playSfx('catMeow')).not.toThrow();
  });

  it('clamps stale BGM nextNoteTime after background tab suspension', () => {
    // Stale timestamp 30 seconds behind currentTime clamps to currentTime + 0.05
    expect(clampBgmNextNoteTime(5.0, 35.0)).toBeCloseTo(35.05, 5);
    // Just below threshold (-0.26s) clamps
    expect(clampBgmNextNoteTime(9.74, 10.0)).toBeCloseTo(10.05, 5);
    // Normal lookahead timestamps remain untouched
    expect(clampBgmNextNoteTime(9.9, 10.0)).toBeCloseTo(9.9, 5);
    expect(clampBgmNextNoteTime(10.08, 10.0)).toBeCloseTo(10.08, 5);
  });

  it('reports accurate unlocked state and caches snare noise AudioBuffer once per context', async () => {
    // Case 1: suspended & rejected -> unlocked stays false
    const blocked = createMockAudioContext({ initialState: 'suspended', rejectResume: true });
    const sBlocked = new SoundEngine(createMemoryStorage(), () => blocked.ctx);
    expect(sBlocked.getState().unlocked).toBe(false);
    sBlocked.unlock();
    await Promise.resolve();
    expect(sBlocked.getState().unlocked).toBe(false);

    // Case 2: suspended -> resume resolves to running -> unlocked transitions false -> true
    const resuming = createMockAudioContext({
      initialState: 'suspended',
      resumeResolvesTo: 'running',
    });
    const sResuming = new SoundEngine(createMemoryStorage(), () => resuming.ctx);
    sResuming.unlock();
    await Promise.resolve();
    expect(sResuming.getState().unlocked).toBe(true);

    // Case 3: running -> repeated bonk SFX reuses cached snare buffer (created only once)
    const running = createMockAudioContext({ initialState: 'running' });
    const sRunning = new SoundEngine(createMemoryStorage(), () => running.ctx);
    sRunning.unlock();
    expect(sRunning.getState().unlocked).toBe(true);
    sRunning.playSfx('bonk');
    sRunning.playSfx('bonk');
    sRunning.playSfx('bonk');
    expect(running.createBuffer).toHaveBeenCalledTimes(1);
    sRunning.dispose();
    expect(sRunning.getState().unlocked).toBe(false);
  });
});

describe('ComicCharacter expressions & QA snapshot contract', () => {
  it('renders all 6 comic facial expressions cleanly onto a 2D canvas context', () => {
    expect(ALL_EXPRESSIONS).toEqual([
      'neutral',
      'angry',
      'shocked',
      'smug',
      'sweat',
      'dizzy',
    ]);

    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    for (const expr of ALL_EXPRESSIONS) {
      expect(() => drawComicFaceToCanvas(mockCtx, expr, '#ffd7b3', true)).not.toThrow();
    }
    expect((mockCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(
      ALL_EXPRESSIONS.length
    );
  });

  it('matches canonical GameQASnapshot interface contract', () => {
    const sample: GameQASnapshot = {
      gameId: 'army-rpg',
      ready: true,
      mode: 'play',
      player: {
        x: 0,
        y: 0,
        z: 10,
        hp: 100,
        maxHp: 100,
        stamina: 100,
        rankOrTitle: '신병',
        xpOrFame: 0,
        combo: 0,
        invincible: false,
      },
      zone: 'parade_ground',
      activeCutscene: null,
      activeMinigame: null,
      minigameScore: 0,
      activeBoss: null,
      bossHp: 0,
      questsCompleted: [],
      onomatopoeiaCount: 0,
      audio: { unlocked: false, muted: false, bgmTrack: 'barracks_march' },
      render: {
        drawCalls: 120,
        triangles: 14000,
        renderer: 'SwiftShader',
        celShaded: true,
        outlineCount: 95,
      },
      controls: { mobileVisible: false, moveX: 0, moveY: 0 },
    };
    expect(sample.gameId).toBe('army-rpg');
    expect(sample.render.celShaded).toBe(true);
    expect(sample.player.rankOrTitle).toBe('신병');
  });
});
