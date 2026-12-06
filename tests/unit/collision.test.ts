import { describe, expect, it } from 'vitest';
import {
  CAMP_WORLD_BOUNDS,
  detectZone,
  isValidZoneId,
  resolveCircleCollisions,
  ZONE_LIST,
  ZONE_MAP,
  type ColliderBox,
} from '../../src/world/Collision';

describe('CampWorld Collision & Zones', () => {
  it('clamps positions inside world bounds', () => {
    const res = resolveCircleCollisions(500, -500, 0.75, [], CAMP_WORLD_BOUNDS);
    expect(res.collided).toBe(true);
    expect(res.x).toBeCloseTo(CAMP_WORLD_BOUNDS.maxX - 0.75, 4);
    expect(res.z).toBeCloseTo(CAMP_WORLD_BOUNDS.minZ + 0.75, 4);
  });

  it('pushes entity circle cleanly out of AABB building colliders', () => {
    const colliders: ColliderBox[] = [
      { minX: -5, maxX: 5, minZ: -5, maxZ: 5, label: 'test_building' },
    ];
    const fromRight = resolveCircleCollisions(5.2, 0, 0.75, colliders);
    expect(fromRight.collided).toBe(true);
    expect(fromRight.x).toBeCloseTo(5.75, 4);
    expect(fromRight.z).toBeCloseTo(0, 4);

    const fromInside = resolveCircleCollisions(4.5, 0, 0.75, colliders);
    expect(fromInside.collided).toBe(true);
    expect(fromInside.x).toBeGreaterThanOrEqual(5.74);
  });

  it('detects all 7 canonical army-rpg zones accurately', () => {
    const expectedIds = [
      'parade_ground',
      'barracks',
      'px',
      'canteen',
      'hq',
      'snow_yard',
      'guard_post',
    ];
    expect(ZONE_LIST.map((z) => z.id)).toEqual(expectedIds);

    for (const z of ZONE_LIST) {
      expect(detectZone(z.spawn.x, z.spawn.z)).toBe(z.id);
      expect(ZONE_MAP[z.id].nameKo.length).toBeGreaterThan(0);
    }
  });

  it('isValidZoneId accepts all 7 canonical zones and rejects Object.prototype keys & invalid values', () => {
    for (const z of ZONE_LIST) {
      expect(isValidZoneId(z.id)).toBe(true);
    }

    const invalidKeys: unknown[] = [
      'toString',
      'constructor',
      '__proto__',
      'valueOf',
      'hasOwnProperty',
      '',
      'nonexistent_zone',
      null,
      undefined,
      42,
      {},
    ];
    for (const key of invalidKeys) {
      expect(isValidZoneId(key)).toBe(false);
    }
  });
});
