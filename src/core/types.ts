export type GameMode = 'title' | 'play' | 'cutscene' | 'minigame' | 'boss' | 'pause';

export type ZoneId =
  | 'parade_ground'
  | 'barracks'
  | 'px'
  | 'canteen'
  | 'hq'
  | 'snow_yard'
  | 'guard_post';

export type ComicExpression =
  | 'neutral'
  | 'angry'
  | 'shocked'
  | 'smug'
  | 'sweat'
  | 'dizzy';

export interface ZoneMeta {
  id: ZoneId;
  nameKo: string;
  nameEn: string;
  tagline: string;
  spawn: { x: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface GameQASnapshot {
  gameId: 'army-rpg' | 'wild-rpg';
  ready: boolean;
  mode: GameMode;
  player: {
    x: number;
    y: number;
    z: number;
    hp: number;
    maxHp: number;
    stamina: number;
    rankOrTitle: string;
    xpOrFame: number;
    combo: number;
    invincible: boolean;
  };
  zone: ZoneId;
  activeCutscene: string | null;
  activeMinigame: string | null;
  minigameScore: number;
  activeBoss: string | null;
  bossHp: number;
  questsCompleted: string[];
  onomatopoeiaCount: number;
  audio: {
    unlocked: boolean;
    muted: boolean;
    bgmTrack: string;
  };
  render: {
    drawCalls: number;
    triangles: number;
    renderer: string;
    celShaded: boolean;
    outlineCount: number;
  };
  controls: {
    mobileVisible: boolean;
    moveX: number;
    moveY: number;
  };
}

export interface GameQABridge {
  getState(): GameQASnapshot;
  renderNow(): void;
  warpTo?(zoneId: string): boolean;
  triggerCutscene?(id: string): boolean;
  startMinigame?(id: string): boolean;
  startBoss?(id: string): boolean;
  grantProgress?(opts: { rank?: string; xp?: number; fame?: number }): boolean;
}

declare global {
  interface Window {
    __GAME_QA__?: GameQABridge;
  }
}
