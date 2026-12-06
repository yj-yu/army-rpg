import * as THREE from 'three';
import { ComicCharacter } from './ComicCharacter';
import type { ComicExpression } from '../core/types';

export interface CampNPC {
  id: string;
  name: string;
  roleBadge: string;
  position: THREE.Vector3;
  basePosition: THREE.Vector3;
  character: ComicCharacter | null; // null for GLB cat (uses catAnchor)
  anchor: THREE.Object3D;
  isCat?: boolean;
  lines: string[];
  lineIndex: number;
  reactionQuip: string;
  reactionExpression: ComicExpression;
  hopVelY: number;
  hopY: number;
  talked: boolean;
}

export class NPCSystem {
  readonly npcs: CampNPC[] = [];

  constructor(scene: THREE.Scene, catAnchor: THREE.Object3D) {
    // 1. 행보관 — near Parade Stand looking stern & hilarious
    this.spawnSoldierNPC(scene, {
      id: 'haengbogwan',
      name: '행보관',
      roleBadge: '보급관 · 작업 마스터',
      x: 0,
      z: -11.5,
      rotY: 0,
      scale: 1.16,
      headgear: 'beret',
      mustache: true,
      holdProp: 'megaphone',
      accentColor: 0xff3b3b,
      uniformColors: ['#3f5e32', '#263d1e', '#698a4a', '#a69862'],
      initialExpression: 'angry',
      lines: [
        '신병! 지금 연병장 각이 89.7°인 거 안 보이냐?! 당장 칼각 맞춰라!',
        '오늘 작업은 딱 두 가지다. 오전 제설, 오후 제설... 야간에도 눈 오면 제설!',
        '어이! 짬타이거한테 참치캔 상납했냐? 대대 서열 0위 심기 거스르지 마라!',
      ],
      reactionQuip: '정신차려!',
      reactionExpression: 'angry',
    });

    // 2. 최초심 — right near Player spawn on Parade Ground (immediate Day 1 buddy!)
    this.spawnSoldierNPC(scene, {
      id: 'rookie',
      name: '최초심',
      roleBadge: '이등병 · 동기',
      x: 4.5,
      z: 6.5,
      rotY: -0.6,
      scale: 0.96,
      headgear: 'patrol_cap',
      holdProp: 'shovel',
      accentColor: 0x5ce1e6,
      initialExpression: 'sweat',
      lines: [
        '이병! 최! 초! 심! 관등성명 연습하다가 목이 쉬었습니다!',
        '선배님, 저기 서쪽 생활관 앞에서 모포 각 잡기 연습한대요! 같이 가시죠!',
        '방금 행보관님이 저 쳐다보신 것 같은데... 제설 삽 꼭 쥐고 있겠습니다!',
      ],
      reactionQuip: '충성!!',
      reactionExpression: 'shocked',
    });

    // 3. 김말년 — chilling outside 생활관 (Barracks) with golden headband
    this.spawnSoldierNPC(scene, {
      id: 'malnyeon',
      name: '김말년',
      roleBadge: '말년병장 · 전역 D-7',
      x: -29,
      z: -2,
      rotY: Math.PI / 2,
      scale: 1.04,
      headgear: 'malnyeon_band',
      accentColor: 0xffd700,
      uniformColors: ['#6f8c54', '#496336', '#9ab56d', '#e0d28d'],
      initialExpression: 'smug',
      lines: [
        '후임아, 말년병장은 떨어지는 낙엽도 피해서 걷는 법이다. 무리하지 마라.',
        '관물대 각 잡기? 눈 감고도 90.0° 나오지... 물론 난 이제 안 접는다.',
        'PX 마감 30초 전엔 냉동치킨부터 잡아라. 그게 군생활의 진리다.',
      ],
      reactionQuip: '어허! 낙엽 조심!',
      reactionExpression: 'smug',
    });

    // 4. 이냉동 (PX) — cheering outside PX 황금마차
    this.spawnSoldierNPC(scene, {
      id: 'px_keeper',
      name: '이냉동 (PX)',
      roleBadge: 'PX 황금마차 점장',
      x: 33,
      z: -4,
      rotY: -Math.PI / 2,
      scale: 1.02,
      headgear: 'visor',
      accentColor: 0xff5a36,
      uniformColors: ['#ff9f1c', '#e07a00', '#ffd166', '#fff3b8'],
      initialExpression: 'smug',
      lines: [
        '어서 오십쇼! 오늘 슈넬치킨이랑 맛스타 방금 입고됐습니다!',
        '마감 30초 러시 때는 행보관님 시야 피해서 카운터로 슬라이딩해야 제맛이죠!',
        '건빵 별사탕은 두 봉지 챙겨가세요. 짬타이거가 노립니다!',
      ],
      reactionQuip: '냉동 세일!',
      reactionExpression: 'shocked',
    });

    // 5. 오셰프 — proudly guarding 병영식당 with tall chef hat & ladle
    this.spawnSoldierNPC(scene, {
      id: 'chef',
      name: '오셰프',
      roleBadge: '병영식당 특식 장인',
      x: 33,
      z: 42,
      rotY: -Math.PI / 2,
      scale: 1.08,
      headgear: 'chef_hat',
      holdProp: 'ladle',
      accentColor: 0x20a4b8,
      uniformColors: ['#ffffff', '#dce4ed', '#f1f5f9', '#cbd5e1'],
      initialExpression: 'neutral',
      lines: [
        '오늘의 전설 특식! 바삭한 패티에 딸기잼 듬뿍 올린 군대리아다!',
        '전투식량 발열팩 당길 땐 화상 조심해라! 맛은 내가 보장한다!',
        '제설하고 오면 국밥 두 그릇씩 퍼주마. 든든하게 먹어라 신병!',
      ],
      reactionQuip: '특식 완성!',
      reactionExpression: 'dizzy',
    });

    // 6. 짬타이거 — animated toon-outlined CC0 cat.glb at 짬타이거 쉼터
    this.npcs.push({
      id: 'jjam_tiger',
      name: '짬타이거',
      roleBadge: '대대 서열 0위',
      position: catAnchor.position.clone(),
      basePosition: catAnchor.position.clone(),
      character: null,
      anchor: catAnchor,
      isCat: true,
      lines: [
        '야옹~ (신병인가? 참치캔 하나 바치면 행보관 레이더 피하는 법 알려주마옹)',
        '그르릉~ (이 쉼터의 진정한 대대장은 나다옹. 쓰다듬고 가라옹!)',
        '미야옹! (PX 냉동치킨 냄새가 여기까지 난다옹!)',
      ],
      lineIndex: 0,
      reactionQuip: '야옹!!',
      reactionExpression: 'shocked',
      hopVelY: 0,
      hopY: 0,
      talked: false,
    });
  }

  private spawnSoldierNPC(
    scene: THREE.Scene,
    opts: {
      id: string;
      name: string;
      roleBadge: string;
      x: number;
      z: number;
      rotY: number;
      scale: number;
      headgear: 'patrol_cap' | 'beret' | 'chef_hat' | 'visor' | 'malnyeon_band';
      mustache?: boolean;
      holdProp?: 'none' | 'shovel' | 'megaphone' | 'ladle';
      accentColor: number;
      uniformColors?: [string, string, string, string];
      initialExpression: ComicExpression;
      lines: string[];
      reactionQuip: string;
      reactionExpression: ComicExpression;
    }
  ): void {
    const ch = new ComicCharacter({
      name: opts.name,
      scale: opts.scale,
      headgear: opts.headgear,
      mustache: opts.mustache,
      holdProp: opts.holdProp,
      accentColor: opts.accentColor,
      uniformColors: opts.uniformColors,
      initialExpression: opts.initialExpression,
    });
    ch.root.position.set(opts.x, 0, opts.z);
    ch.root.rotation.y = opts.rotY;
    scene.add(ch.root);

    this.npcs.push({
      id: opts.id,
      name: opts.name,
      roleBadge: opts.roleBadge,
      position: ch.root.position.clone(),
      basePosition: new THREE.Vector3(opts.x, 0, opts.z),
      character: ch,
      anchor: ch.root,
      lines: opts.lines,
      lineIndex: 0,
      reactionQuip: opts.reactionQuip,
      reactionExpression: opts.reactionExpression,
      hopVelY: 0,
      hopY: 0,
      talked: false,
    });
  }

  findNearest(pos: THREE.Vector3, maxDistance = 5.5): CampNPC | null {
    let best: CampNPC | null = null;
    let bestDistSq = maxDistance * maxDistance;
    for (const npc of this.npcs) {
      const dx = npc.position.x - pos.x;
      const dz = npc.position.z - pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = npc;
      }
    }
    return best;
  }

  /**
   * Triggers slapstick comic reactions on NPCs within range of player bonk/shout!
   */
  reactToPlayerAction(
    origin: THREE.Vector3,
    radius: number,
    isShout: boolean
  ): Array<{ npc: CampNPC; quip: string }> {
    const reacted: Array<{ npc: CampNPC; quip: string }> = [];
    for (const npc of this.npcs) {
      const dx = npc.position.x - origin.x;
      const dz = npc.position.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= radius) {
        npc.hopVelY = isShout ? 6.8 : 5.2;
        if (npc.character) {
          npc.character.setExpression(
            isShout ? 'shocked' : npc.reactionExpression,
            2.0
          );
          npc.character.triggerAction('hop');
          // Face player on reaction
          npc.anchor.rotation.y = Math.atan2(origin.x - npc.position.x, origin.z - npc.position.z);
        }
        reacted.push({ npc, quip: npc.reactionQuip });
      }
    }
    return reacted;
  }

  interactWith(npc: CampNPC, playerPos: THREE.Vector3): { line: string; newlyTalked: boolean } {
    const line = npc.lines[npc.lineIndex % npc.lines.length];
    npc.lineIndex = (npc.lineIndex + 1) % npc.lines.length;
    const newlyTalked = !npc.talked;
    npc.talked = true;
    npc.hopVelY = 3.8;
    if (npc.character) {
      npc.character.triggerSquash(1.18);
      npc.anchor.rotation.y = Math.atan2(
        playerPos.x - npc.position.x,
        playerPos.z - npc.position.z
      );
    }
    return { line, newlyTalked };
  }

  getTalkedCount(): number {
    return this.npcs.filter((n) => n.talked).length;
  }

  update(dt: number): void {
    for (const npc of this.npcs) {
      // Comic startled hop physics
      if (npc.hopY > 0 || npc.hopVelY !== 0) {
        npc.hopY += npc.hopVelY * dt;
        npc.hopVelY -= 20 * dt;
        if (npc.hopY <= 0) {
          npc.hopY = 0;
          npc.hopVelY = 0;
          npc.character?.triggerSquash(0.8);
        }
      }

      npc.anchor.position.y = npc.basePosition.y + npc.hopY;
      npc.position.copy(npc.anchor.position);

      if (npc.character) {
        npc.character.update(dt, 0, npc.hopY <= 0.01);
      }
    }
  }
}
