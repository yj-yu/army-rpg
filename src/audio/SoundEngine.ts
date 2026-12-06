export type ArmySfxId =
  | 'bonk'
  | 'salute'
  | 'shout'
  | 'jump'
  | 'uiClick'
  | 'catMeow'
  | 'interact';

export interface AudioStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const STORAGE_KEY = 'army-rpg:audio';

interface PersistedAudioPrefs {
  muted: boolean;
}

// Cheerful 120 BPM comic Barracks March melody (Hz)
const MARCH_MELODY = [
  523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 659.25, 698.46, 0, 659.25, 587.33, 523.25, 0,
  523.25, 659.25, 783.99, 1046.5, 987.77, 880.0, 783.99, 0,
  698.46, 659.25, 587.33, 659.25, 523.25, 0, 392.0, 0,
];

const MARCH_BASS = [
  130.81, 0, 196.0, 0, 174.61, 0, 196.0, 0,
  146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0,
  130.81, 0, 196.0, 0, 174.61, 0, 196.0, 0,
  146.83, 0, 196.0, 0, 130.81, 130.81, 196.0, 0,
];

/**
 * Clamps stale BGM scheduling timestamps so tab-resume never triggers a catch-up burst.
 */
export function clampBgmNextNoteTime(nextNoteTime: number, currentTime: number): number {
  if (nextNoteTime < currentTime - 0.25) {
    return currentTime + 0.05;
  }
  return nextNoteTime;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private snareNoiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private unlocked = false;
  private bgmTrack = 'barracks_march';
  private bgmTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private readonly storage: AudioStorageLike | null;
  private readonly audioContextFactory?: () => AudioContext;

  constructor(storage?: AudioStorageLike | null, audioContextFactory?: () => AudioContext) {
    this.audioContextFactory = audioContextFactory;
    if (storage !== undefined) {
      this.storage = storage;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      this.storage = window.localStorage;
    } else {
      this.storage = null;
    }
    this.loadPrefs();
  }

  private loadPrefs(): void {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedAudioPrefs>;
        if (typeof parsed.muted === 'boolean') {
          this.muted = parsed.muted;
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }

  private savePrefs(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify({ muted: this.muted }));
    } catch {
      // Ignore storage quota errors
    }
  }

  getState(): { unlocked: boolean; muted: boolean; bgmTrack: string } {
    const unlocked = this.ctx ? this.ctx.state === 'running' : false;
    this.unlocked = unlocked;
    return {
      unlocked: this.unlocked,
      muted: this.muted,
      bgmTrack: this.bgmTrack,
    };
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.savePrefs();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private createAudioContext(): AudioContext | null {
    if (this.audioContextFactory) {
      return this.audioContextFactory();
    }
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    return new AudioCtx();
  }

  /**
   * Autoplay-safe lazy unlock called on first pointerdown/keydown gesture.
   * Silently no-ops if Web Audio API is unavailable (e.g. Node unit tests).
   */
  unlock(): void {
    try {
      if (!this.ctx) {
        const created = this.createAudioContext();
        if (!created) return;
        this.ctx = created;
        this.snareNoiseBuffer = null;
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.34;
        this.masterGain.connect(this.ctx.destination);
        this.ctx.addEventListener?.('statechange', () => {
          this.unlocked = this.ctx?.state === 'running';
        });
      }
      this.unlocked = this.ctx.state === 'running';
      if (this.ctx.state === 'suspended') {
        void this.ctx
          .resume()
          .then(() => {
            if (this.ctx) {
              this.unlocked = this.ctx.state === 'running';
            }
          })
          .catch(() => {
            if (this.ctx) {
              this.unlocked = this.ctx.state === 'running';
            }
          });
      }
      this.startBgmLoop();
    } catch {
      // Zero-error fallback in headless or restricted audio environments
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || !this.ctx || typeof window === 'undefined') return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.bgmTimer = window.setInterval(() => {
      this.scheduleBgmSteps();
    }, 25);
  }

  private scheduleBgmSteps(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    this.nextNoteTime = clampBgmNextNoteTime(this.nextNoteTime, this.ctx.currentTime);
    const stepDur = 0.25; // 120 BPM eighth-notes
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
      const idx = this.stepIndex % MARCH_MELODY.length;
      const mel = MARCH_MELODY[idx];
      const bass = MARCH_BASS[idx];

      if (!this.muted) {
        if (mel > 0) {
          this.scheduleTone(mel, this.nextNoteTime, 0.17, 'triangle', 0.14);
        }
        if (bass > 0) {
          this.scheduleTone(bass, this.nextNoteTime, 0.2, 'sine', 0.18);
        }
        if (idx % 2 === 1) {
          // Light snare tick
          this.scheduleSnare(this.nextNoteTime, idx % 4 === 3 ? 0.08 : 0.045);
        }
      }

      this.nextNoteTime += stepDur;
      this.stepIndex += 1;
    }
  }

  private scheduleTone(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private getSnareNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.snareNoiseBuffer) return this.snareNoiseBuffer;

    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * 0.055));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    this.snareNoiseBuffer = buffer;
    return buffer;
  }

  private scheduleSnare(startTime: number, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const buffer = this.getSnareNoiseBuffer();
    if (!buffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
  }

  playSfx(id: ArmySfxId): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;

    if (id === 'bonk') {
      // Cartoon slapstick bonk (fast pitch drop + snap)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
      this.scheduleSnare(now, 0.2);
    } else if (id === 'salute') {
      this.scheduleTone(660, now, 0.09, 'square', 0.18);
      this.scheduleTone(880, now + 0.06, 0.14, 'triangle', 0.22);
    } else if (id === 'shout') {
      // Megaphone comic brass chord blast!
      this.scheduleTone(392, now, 0.28, 'sawtooth', 0.18);
      this.scheduleTone(523.25, now + 0.02, 0.28, 'sawtooth', 0.18);
      this.scheduleTone(783.99, now + 0.04, 0.3, 'triangle', 0.22);
    } else if (id === 'jump') {
      // Elastic cartoon boing glide
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(590, now + 0.16);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (id === 'catMeow') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.26);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.29);
    } else if (id === 'interact') {
      this.scheduleTone(523.25, now, 0.08, 'triangle', 0.2);
      this.scheduleTone(783.99, now + 0.06, 0.12, 'triangle', 0.2);
    } else if (id === 'uiClick') {
      this.scheduleTone(740, now, 0.055, 'sine', 0.18);
    }
  }

  dispose(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.snareNoiseBuffer = null;
    this.unlocked = false;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
