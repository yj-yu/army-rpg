import type { ZoneId, ZoneMeta } from '../core/types';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label: string;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CAMP_WORLD_BOUNDS: WorldBounds = {
  minX: -84,
  maxX: 84,
  minZ: -84,
  maxZ: 84,
};

export const ZONE_LIST: ZoneMeta[] = [
  {
    id: 'parade_ground',
    nameKo: '연병장',
    nameEn: 'Parade Ground',
    tagline: '제404 병맛생활대대 심장부 — 아침 점호와 구호의 성지',
    spawn: { x: 0, z: 10 },
    bounds: { minX: -24, maxX: 24, minZ: -24, maxZ: 24 },
  },
  {
    id: 'barracks',
    nameKo: '생활관',
    nameEn: 'Barracks',
    tagline: '각 잡자! 90.0° 칼각 관물대와 말년병장의 안식처',
    spawn: { x: -30, z: 2 },
    bounds: { minX: -78, maxX: -24, minZ: -34, maxZ: 22 },
  },
  {
    id: 'px',
    nameKo: 'PX 황금마차',
    nameEn: 'Golden PX',
    tagline: '냉동치킨·맛스타·건빵 완비! 마감 30초 전 전쟁터',
    spawn: { x: 30, z: 2 },
    bounds: { minX: 24, maxX: 78, minZ: -32, maxZ: 18 },
  },
  {
    id: 'canteen',
    nameKo: '병영식당',
    nameEn: 'Canteen',
    tagline: '오늘의 특식: 전설의 군대리아 & 짬밥 레전드',
    spawn: { x: 28, z: 36 },
    bounds: { minX: 20, maxX: 78, minZ: 18, maxZ: 74 },
  },
  {
    id: 'hq',
    nameKo: '행정반',
    nameEn: 'Battalion HQ',
    tagline: '행보관 본부 — 작업 투입 경보 상시 발령 구역',
    spawn: { x: 0, z: -31 },
    bounds: { minX: -36, maxX: 36, minZ: -80, maxZ: -24 },
  },
  {
    id: 'snow_yard',
    nameKo: '제설구역',
    nameEn: 'Snow Yard',
    tagline: '99% 완료 시 폭설 경보가 울리는 무한 제설 필드',
    spawn: { x: -34, z: 38 },
    bounds: { minX: -78, maxX: -20, minZ: 22, maxZ: 78 },
  },
  {
    id: 'guard_post',
    nameKo: '위병소',
    nameEn: 'Guard Post',
    tagline: '충성! 암구호: 짬타이거 — 대대 정문 초소',
    spawn: { x: 0, z: 46 },
    bounds: { minX: -20, maxX: 20, minZ: 24, maxZ: 82 },
  },
];

export const ZONE_MAP: Record<ZoneId, ZoneMeta> = Object.fromEntries(
  ZONE_LIST.map((z) => [z.id, z])
) as Record<ZoneId, ZoneMeta>;

/**
 * Prototype-safe zone ID validation (rejects Object.prototype keys like 'toString', 'constructor', '__proto__').
 */
export function isValidZoneId(zoneId: unknown): zoneId is ZoneId {
  return (
    typeof zoneId === 'string' &&
    Object.prototype.hasOwnProperty.call(ZONE_MAP, zoneId)
  );
}

/**
 * Resolves a player/entity circle against world bounds and all AABB building/prop colliders.
 */
export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: readonly ColliderBox[],
  bounds: WorldBounds = CAMP_WORLD_BOUNDS
): { x: number; z: number; collided: boolean } {
  let rx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, x));
  let rz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, z));
  let collided = rx !== x || rz !== z;

  for (let pass = 0; pass < 2; pass++) {
    for (const box of colliders) {
      const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Center is inside AABB: push out along shallowest axis
          const penLeft = Math.abs(rx - box.minX);
          const penRight = Math.abs(box.maxX - rx);
          const penTop = Math.abs(rz - box.minZ);
          const penBottom = Math.abs(box.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) rx = box.minX - radius;
          else if (minPen === penRight) rx = box.maxX + radius;
          else if (minPen === penTop) rz = box.minZ - radius;
          else rz = box.maxZ + radius;
        }
      }
    }
  }

  rx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, rx));
  rz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, rz));

  return { x: rx, z: rz, collided };
}

/**
 * Returns the canonical ZoneId for any world (x, z) position.
 */
export function detectZone(x: number, z: number): ZoneId {
  for (const zone of ZONE_LIST) {
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return zone.id;
    }
  }

  // Fallback to nearest zone center
  let best: ZoneId = 'parade_ground';
  let bestDist = Infinity;
  for (const zone of ZONE_LIST) {
    const cx = (zone.bounds.minX + zone.bounds.maxX) * 0.5;
    const cz = (zone.bounds.minZ + zone.bounds.maxZ) * 0.5;
    const d = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (d < bestDist) {
      bestDist = d;
      best = zone.id;
    }
  }
  return best;
}
