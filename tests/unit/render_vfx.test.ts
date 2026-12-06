import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addComicOutline,
  applyComicStyleToGLB,
  getOutlineCount,
  removeComicOutline,
  resetOutlineCount,
} from '../../src/render/OutlineHelper';
import {
  createComicToonMaterial,
  getComicToonMaterialCount,
  hasActiveComicToonMaterials,
  resetComicToonMaterialCount,
} from '../../src/render/ToonMaterials';
import { ComicVFX, MAX_DUST_PUFFS, MAX_ONOMATOPOEIA } from '../../src/render/ComicVFX';

function createFakeDomLayer() {
  const children: Array<{ remove: () => void; className: string; innerHTML: string; style: Record<string, string> }> = [];
  const layer = {
    children,
    classList: {
      add: vi.fn(),
      remove: vi.fn(),
    },
    appendChild(el: { remove: () => void; className: string; innerHTML: string; style: Record<string, string> }) {
      children.push(el);
      return el;
    },
  };

  const fakeDocument = {
    createElement: () => {
      const node = {
        className: '',
        innerHTML: '',
        style: {} as Record<string, string>,
        remove() {
          const idx = children.indexOf(node);
          if (idx >= 0) children.splice(idx, 1);
        },
      };
      return node;
    },
  };

  return { layer, children, fakeDocument };
}

describe('OutlineHelper, ToonMaterials & ComicVFX lifecycle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetOutlineCount();
    resetComicToonMaterialCount();
  });

  it('addComicOutline + removeComicOutline restores exact baseline outline count', () => {
    resetOutlineCount();
    const baseline = getOutlineCount();
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );

    const outline = addComicOutline(mesh, { thickness: 0.03 });
    expect(outline).not.toBeNull();
    expect(getOutlineCount()).toBe(baseline + 1);
    expect(mesh.children.length).toBe(1);

    // Duplicate call is a safe no-op
    expect(addComicOutline(mesh)).toBeNull();
    expect(getOutlineCount()).toBe(baseline + 1);

    // Removal restores exact baseline and allows clean re-attachment
    expect(removeComicOutline(mesh)).toBe(1);
    expect(getOutlineCount()).toBe(baseline);
    expect(mesh.children.length).toBe(0);

    // Extra removal is a safe no-op and never goes negative
    expect(removeComicOutline(mesh)).toBe(0);
    expect(getOutlineCount()).toBe(baseline);

    expect(addComicOutline(mesh)).not.toBeNull();
    expect(getOutlineCount()).toBe(baseline + 1);
    removeComicOutline(mesh);
    expect(getOutlineCount()).toBe(baseline);
  });

  it('applyComicStyleToGLB converts multi-material arrays and disposes source materials without disposing reused textures', () => {
    resetOutlineCount();
    const sharedMap = new THREE.Texture();
    const mapDisposeSpy = vi.spyOn(sharedMap, 'dispose');

    const srcMatA = new THREE.MeshStandardMaterial({ color: 0x44aa66, map: sharedMap });
    const srcMatB = new THREE.MeshStandardMaterial({ color: 0xddaa33 });
    const disposeSpyA = vi.spyOn(srcMatA, 'dispose');
    const disposeSpyB = vi.spyOn(srcMatB, 'dispose');

    const root = new THREE.Group();
    const multiMesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [srcMatA, srcMatB]);
    root.add(multiMesh);

    const added = applyComicStyleToGLB(root);
    expect(added).toBe(1);
    expect(Array.isArray(multiMesh.material)).toBe(true);

    const mats = multiMesh.material as THREE.MeshToonMaterial[];
    expect(mats).toHaveLength(2);
    expect(mats[0]).toBeInstanceOf(THREE.MeshToonMaterial);
    expect(mats[1]).toBeInstanceOf(THREE.MeshToonMaterial);
    expect(mats[0].map).toBe(sharedMap);

    expect(disposeSpyA).toHaveBeenCalledTimes(1);
    expect(disposeSpyB).toHaveBeenCalledTimes(1);
    expect(mapDisposeSpy).not.toHaveBeenCalled();
  });

  it('tracks active comic toon materials accurately for render.celShaded', () => {
    resetComicToonMaterialCount();
    expect(hasActiveComicToonMaterials()).toBe(false);
    expect(getComicToonMaterialCount()).toBe(0);

    const m1 = createComicToonMaterial({ color: 0xff0000 });
    const m2 = createComicToonMaterial({ color: 0x00ff00 });
    expect(hasActiveComicToonMaterials()).toBe(true);
    expect(getComicToonMaterialCount()).toBe(2);

    m1.dispose();
    // Double dispose does not double-decrement
    m1.dispose();
    expect(getComicToonMaterialCount()).toBe(1);
    expect(hasActiveComicToonMaterials()).toBe(true);

    m2.dispose();
    expect(getComicToonMaterialCount()).toBe(0);
    expect(hasActiveComicToonMaterials()).toBe(false);
  });

  it('ComicVFX caps onomatopoeia DOM nodes at MAX_ONOMATOPOEIA, caches dust materials, and restores outlineCount on expiry', () => {
    resetOutlineCount();
    const { layer, children, fakeDocument } = createFakeDomLayer();
    vi.stubGlobal('document', fakeDocument);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200);
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 0, 0);

    // Baseline scene outline
    const baseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      createComicToonMaterial({ color: 0x557744 })
    );
    addComicOutline(baseMesh);
    scene.add(baseMesh);
    const baselineOutlines = getOutlineCount();
    expect(baselineOutlines).toBe(1);

    const vfx = new ComicVFX(scene, layer as unknown as HTMLElement);

    // 1. Spam 25 onomatopoeia words -> capped strictly at MAX_ONOMATOPOEIA (10)
    for (let i = 0; i < 25; i++) {
      vfx.spawnOnomatopoeia(`퍽!${i}`, new THREE.Vector3(0, 2, 0), 'impact', 0.5);
    }
    expect(vfx.onomatopoeiaCount).toBe(MAX_ONOMATOPOEIA);
    expect(children.length).toBe(MAX_ONOMATOPOEIA);

    // 2. Spam 10 dust bursts across only 2 hex colors -> capped at MAX_DUST_PUFFS & cached by color
    for (let i = 0; i < 10; i++) {
      vfx.spawnDustBurst(new THREE.Vector3(0, 0, 0), 8, i % 2 === 0 ? 0xffef9f : 0x7ef9ff);
    }
    expect(vfx.dustPuffCount).toBeLessThanOrEqual(MAX_DUST_PUFFS);
    expect(vfx.cachedPuffMaterialCount).toBe(2);
    expect(getOutlineCount()).toBe(baselineOutlines + vfx.dustPuffCount);

    // 3. Advance simulation until all words & puffs expire -> exact baseline outline count (delta === 0)
    for (let step = 0; step < 30; step++) {
      vfx.update(0.05, camera, 1280, 720);
    }
    expect(vfx.onomatopoeiaCount).toBe(0);
    expect(children.length).toBe(0);
    expect(vfx.dustPuffCount).toBe(0);
    expect(getOutlineCount()).toBe(baselineOutlines);

    vfx.dispose();
    expect(vfx.cachedPuffMaterialCount).toBe(0);
  });
});
