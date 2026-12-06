import * as THREE from 'three';
import { createComicToonMaterial } from './ToonMaterials';
import { addComicOutline, removeComicOutline } from './OutlineHelper';

export type OnomatopoeiaStyle = 'impact' | 'shout' | 'comic' | 'cat';

export const MAX_ONOMATOPOEIA = 10;
export const MAX_DUST_PUFFS = 36;
export const MAX_SHOCKWAVE_RINGS = 12;

interface ActiveWord {
  el: HTMLDivElement;
  worldPos: THREE.Vector3;
  age: number;
  duration: number;
  riseSpeed: number;
  tiltDeg: number;
}

interface DustPuff {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  duration: number;
  baseScale: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  maxScale: number;
}

const STYLE_COLORS: Record<OnomatopoeiaStyle, { fill: string; burst: string }> = {
  impact: { fill: '#ffdf33', burst: '#ff4733' },
  shout: { fill: '#ffffff', burst: '#ff3b3b' },
  comic: { fill: '#7ef9ff', burst: '#ff8a00' },
  cat: { fill: '#ffd6f5', burst: '#ff66b2' },
};

export class ComicVFX {
  private readonly scene: THREE.Scene;
  private readonly layer: HTMLElement | null;
  private readonly words: ActiveWord[] = [];
  private readonly puffs: DustPuff[] = [];
  private readonly rings: ShockwaveRing[] = [];
  private readonly puffMaterials = new Map<number, THREE.MeshToonMaterial>();

  private hitstopRemaining = 0;
  private trauma = 0;
  private flashRemaining = 0;
  private shakeTime = 0;

  private readonly puffGeo = new THREE.IcosahedronGeometry(0.28, 1);
  private readonly ringGeo = new THREE.RingGeometry(0.65, 1.05, 24);

  constructor(scene: THREE.Scene, layer: HTMLElement | null) {
    this.scene = scene;
    this.layer = layer;
    this.ringGeo.rotateX(-Math.PI / 2);
  }

  get onomatopoeiaCount(): number {
    return this.words.length;
  }

  get dustPuffCount(): number {
    return this.puffs.length;
  }

  get cachedPuffMaterialCount(): number {
    return this.puffMaterials.size;
  }

  get isHitstopActive(): boolean {
    return this.hitstopRemaining > 0;
  }

  private getPuffMaterial(color: number): THREE.MeshToonMaterial {
    const hexKey = color & 0xffffff;
    const cached = this.puffMaterials.get(hexKey);
    if (cached) return cached;

    const mat =
      hexKey === 0xffffff
        ? createComicToonMaterial({
            color: 0xffffff,
            emissive: 0xeaf6ff,
            emissiveIntensity: 0.2,
            halftoneStrength: 0,
          })
        : createComicToonMaterial({
            color: hexKey,
            halftoneStrength: 0,
          });

    this.puffMaterials.set(hexKey, mat);
    return mat;
  }

  private removeDustPuff(puff: DustPuff): void {
    removeComicOutline(puff.mesh);
    this.scene.remove(puff.mesh);
  }

  private removeShockwaveRing(ring: ShockwaveRing): void {
    this.scene.remove(ring.mesh);
    (ring.mesh.material as THREE.Material).dispose();
  }

  triggerHitstop(ms = 60): void {
    this.hitstopRemaining = Math.max(this.hitstopRemaining, ms / 1000);
  }

  addTrauma(amount: number): void {
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  triggerFlash(ms = 70): void {
    this.flashRemaining = Math.max(this.flashRemaining, ms / 1000);
    if (this.layer) {
      this.layer.classList.add('comic-flash-active');
    }
  }

  /**
   * Computes exponentially-damped trauma shake offset + roll angle for camera rig.
   */
  getCameraShakeOffset(): { x: number; y: number; roll: number } {
    if (this.trauma <= 0.001) return { x: 0, y: 0, roll: 0 };
    const shake = this.trauma * this.trauma;
    const t = this.shakeTime * 48;
    return {
      x: Math.sin(t * 1.7) * 0.42 * shake,
      y: Math.cos(t * 2.3) * 0.32 * shake,
      roll: Math.sin(t * 1.9) * 0.045 * shake,
    };
  }

  spawnOnomatopoeia(
    text: string,
    worldPos: THREE.Vector3,
    style: OnomatopoeiaStyle = 'impact',
    duration = 1.15
  ): void {
    if (!this.layer) return;

    while (this.words.length >= MAX_ONOMATOPOEIA) {
      const oldest = this.words.shift();
      oldest?.el.remove();
    }

    const palette = STYLE_COLORS[style];
    const el = document.createElement('div');
    el.className = `comic-onomatopoeia comic-ono-${style}`;
    const tiltDeg = (Math.random() - 0.5) * 18;

    el.innerHTML = `
      <svg class="comic-burst-svg" viewBox="0 0 186 102" aria-hidden="true">
        <polygon
          transform="translate(5, 5)"
          points="14,48 32,26 24,8 58,20 88,4 114,20 156,10 144,32 174,48 144,64 156,86 114,74 88,92 58,74 24,86 34,64"
          fill="#16161d"
        />
        <polygon
          points="14,48 32,26 24,8 58,20 88,4 114,20 156,10 144,32 174,48 144,64 156,86 114,74 88,92 58,74 24,86 34,64"
          fill="${palette.burst}"
          stroke="#16161d"
          stroke-width="6"
          stroke-linejoin="round"
        />
      </svg>
      <span class="comic-ono-text" style="color:${palette.fill}">${text}</span>
    `;

    el.style.left = '50%';
    el.style.top = '45%';
    el.style.transform = `translate(-50%, -50%) rotate(${tiltDeg.toFixed(1)}deg) scale(0.35)`;
    this.layer.appendChild(el);

    this.words.push({
      el,
      worldPos: worldPos.clone(),
      age: 0,
      duration,
      riseSpeed: 1.55,
      tiltDeg,
    });
  }

  spawnDustBurst(origin: THREE.Vector3, count = 6, color = 0xfff8e6): void {
    const mat = this.getPuffMaterial(color);
    for (let i = 0; i < count; i++) {
      while (this.puffs.length >= MAX_DUST_PUFFS) {
        const oldest = this.puffs.shift();
        if (oldest) {
          this.removeDustPuff(oldest);
        }
      }

      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 1.6 + Math.random() * 2.2;
      const mesh = new THREE.Mesh(this.puffGeo, mat);
      mesh.position.set(
        origin.x + Math.cos(angle) * 0.25,
        origin.y + 0.25,
        origin.z + Math.sin(angle) * 0.25
      );
      addComicOutline(mesh, { thickness: 0.025, color: 0x16161d });
      this.scene.add(mesh);

      this.puffs.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * speed,
          1.4 + Math.random() * 1.4,
          Math.sin(angle) * speed
        ),
        age: 0,
        duration: 0.48 + Math.random() * 0.16,
        baseScale: 0.75 + Math.random() * 0.5,
      });
    }
  }

  spawnShockwave(origin: THREE.Vector3, color = 0xffdf33, maxScale = 7.2): void {
    while (this.rings.length >= MAX_SHOCKWAVE_RINGS) {
      const oldest = this.rings.shift();
      if (oldest) {
        this.removeShockwaveRing(oldest);
      }
    }

    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(origin.x, origin.y + 0.14, origin.z);
    mesh.scale.setScalar(0.6);
    mesh.userData.isComicOutline = true;
    this.scene.add(mesh);

    this.rings.push({
      mesh,
      age: 0,
      duration: 0.46,
      maxScale,
    });
  }

  /**
   * Advances hitstop, trauma shake, 3D FX, and projects floating comic words onto screen.
   * Returns true if simulation should freeze this frame due to hitstop.
   */
  update(dt: number, camera: THREE.Camera, viewWidth: number, viewHeight: number): boolean {
    this.shakeTime += dt;
    this.trauma = Math.max(0, this.trauma - dt * 2.2);

    if (this.flashRemaining > 0) {
      this.flashRemaining -= dt;
      if (this.flashRemaining <= 0 && this.layer) {
        this.layer.classList.remove('comic-flash-active');
      }
    }

    // Always project & animate onomatopoeia even during hitstop for snappy comic feel
    const proj = new THREE.Vector3();
    for (let i = this.words.length - 1; i >= 0; i--) {
      const w = this.words[i];
      w.age += dt;
      if (w.age >= w.duration) {
        w.el.remove();
        this.words.splice(i, 1);
        continue;
      }

      const progress = w.age / w.duration;
      w.worldPos.y += w.riseSpeed * dt * (1 - progress * 0.65);

      proj.copy(w.worldPos).project(camera);
      const inFront = proj.z < 1;
      const sx = THREE.MathUtils.clamp((proj.x * 0.5 + 0.5) * viewWidth, 72, viewWidth - 72);
      const sy = THREE.MathUtils.clamp((-proj.y * 0.5 + 0.5) * viewHeight, 72, viewHeight - 96);

      // Elastic comic pop-in + gentle wiggle + fade out
      let scale = 1.0;
      if (progress < 0.18) {
        const p = progress / 0.18;
        scale = 0.35 + Math.sin(p * Math.PI * 0.72) * 0.92;
      } else if (progress < 0.35) {
        scale = 1.18 - ((progress - 0.18) / 0.17) * 0.18;
      } else {
        scale = 1.0 + Math.sin(w.age * 24) * 0.03;
      }

      const opacity = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;
      const wiggle = Math.sin(w.age * 30) * 2.2;

      w.el.style.display = inFront ? 'flex' : 'none';
      w.el.style.left = `${sx.toFixed(1)}px`;
      w.el.style.top = `${sy.toFixed(1)}px`;
      w.el.style.opacity = opacity.toFixed(2);
      w.el.style.transform = `translate(-50%, -50%) rotate(${(w.tiltDeg + wiggle).toFixed(1)}deg) scale(${scale.toFixed(2)})`;
    }

    if (this.hitstopRemaining > 0) {
      this.hitstopRemaining = Math.max(0, this.hitstopRemaining - dt);
      return true;
    }

    // Update 3D dust puffs
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt;
      if (p.age >= p.duration) {
        this.removeDustPuff(p);
        this.puffs.splice(i, 1);
        continue;
      }
      const t = p.age / p.duration;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(0.92);
      p.vel.y -= 2.6 * dt;
      const sc = p.baseScale * (1 - t * 0.85) * (0.65 + Math.sin(t * Math.PI) * 0.6);
      p.mesh.scale.setScalar(Math.max(0.05, sc));
    }

    // Update expanding shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.removeShockwaveRing(r);
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.age / r.duration;
      const sc = 0.6 + (r.maxScale - 0.6) * (1 - Math.pow(1 - t, 3));
      r.mesh.scale.setScalar(sc);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.9);
    }

    return false;
  }

  dispose(): void {
    while (this.words.length > 0) {
      const w = this.words.pop();
      w?.el.remove();
    }
    while (this.puffs.length > 0) {
      const p = this.puffs.pop();
      if (p) this.removeDustPuff(p);
    }
    while (this.rings.length > 0) {
      const r = this.rings.pop();
      if (r) this.removeShockwaveRing(r);
    }
    for (const mat of this.puffMaterials.values()) {
      mat.dispose();
    }
    this.puffMaterials.clear();
    this.puffGeo.dispose();
    this.ringGeo.dispose();
  }
}
