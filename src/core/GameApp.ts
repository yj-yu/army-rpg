import * as THREE from 'three';
import type { GameMode, GameQABridge, GameQASnapshot, ZoneId } from './types';
import { InputManager } from './InputManager';
import { SoundEngine } from '../audio/SoundEngine';
import { detectRendererQuality, setupComicLightingAndSky } from '../render/LightingSky';
import { getOutlineCount, resetOutlineCount } from '../render/OutlineHelper';
import {
  hasActiveComicToonMaterials,
  resetComicToonMaterialCount,
} from '../render/ToonMaterials';
import { ComicVFX } from '../render/ComicVFX';
import { buildCampWorld, type CampWorldHandle } from '../world/CampWorld';
import {
  detectZone,
  isValidZoneId,
  resolveCircleCollisions,
  ZONE_MAP,
} from '../world/Collision';
import { ComicCharacter } from '../entities/ComicCharacter';
import { NPCSystem } from '../entities/NPCSystem';
import { ComicUI } from '../ui/ComicUI';

export class GameApp {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly quality: ReturnType<typeof detectRendererQuality>;
  private readonly skyRig: ReturnType<typeof setupComicLightingAndSky>;
  private readonly world: CampWorldHandle;
  private readonly vfx: ComicVFX;
  private readonly input: InputManager;
  private readonly sound: SoundEngine;
  private readonly player: ComicCharacter;
  private readonly npcSystem: NPCSystem;
  private readonly ui: ComicUI;

  private mode: GameMode = 'title';
  private ready = false;
  private rafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;

  // Player simulation state
  private playerPos = new THREE.Vector3(0, 0, 10);
  private playerVelY = 0;
  private playerYaw = Math.PI; // Facing north toward Parade Stand & 행보관
  private playerGrounded = true;
  private playerHp = 100;
  private readonly playerMaxHp = 100;
  private playerStamina = 100;
  private rankOrTitle = '신병';
  private xp = 0;
  private combo = 0;
  private comboResetTimer = 0;
  private currentZone: ZoneId = 'parade_ground';
  private visitedZones = new Set<ZoneId>(['parade_ground']);
  private questsCompleted: string[] = [];

    // Third-person camera orbit
  private camYaw = 0;
  private camPitch = 0.3;
  private readonly camDist = 12.2;
  private readonly camLookAt = new THREE.Vector3(0, 2.35, 10);
  private frameCounter = 0;
  private readonly onResize = () => this.handleResize();

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement, onoLayer: HTMLElement | null) {
    resetOutlineCount();
    resetComicToonMaterialCount();

    const isQaQuery =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('qa') === '1';

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isQaQuery,
      powerPreference: 'high-performance',
    });
    this.quality = detectRendererQuality(this.renderer);
    this.renderer.setPixelRatio(this.quality.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.quality.isSoftwareRenderer
      ? THREE.BasicShadowMap
      : THREE.PCFSoftShadowMap;
    if (this.quality.isSoftwareRenderer) {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.2,
      400
    );

    this.skyRig = setupComicLightingAndSky(this.scene, this.quality);
    this.world = buildCampWorld(this.scene);
    this.vfx = new ComicVFX(this.scene, onoLayer);
    this.sound = new SoundEngine();

    this.input = new InputManager(() => {
      this.sound.unlock();
    });
    this.input.attachWindowListeners(canvas);

    // Player: cheerful recruit soldier with oversized expressive comic head
    this.player = new ComicCharacter({
      name: '신병',
      headgear: 'patrol_cap',
      accentColor: 0xffdf4d,
      initialExpression: 'neutral',
    });
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.scene.add(this.player.root);

    // Lively battalion NPC cast + toon-outlined cat.glb
    this.npcSystem = new NPCSystem(this.scene, this.world.getCatAnchor());

    // Comic UI & Mobile Controls
    this.ui = new ComicUI(uiRoot, this.input, {
      onStartGame: () => this.startPlay(),
      onToggleAudio: () => this.handleAudioToggle(),
      onToggleMenu: () => this.toggleMenu(),
      onWarpZone: (zoneId) => this.warpToZone(zoneId),
      onDismissDialogue: () => this.ui.hideDialogue(),
    });

    window.addEventListener('resize', this.onResize);

    this.syncHudAndMode();
    this.updateCamera(1);
    this.ready = true;
    this.exposeQABridge();
    this.renderNow();

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private exposeQABridge(): void {
    const bridge: GameQABridge = {
      getState: () => this.getQASnapshot(),
      renderNow: () => this.renderNow(),
      warpTo: (zoneId: string) => {
        if (isValidZoneId(zoneId)) {
          return this.warpToZone(zoneId);
        }
        return false;
      },
      // Clean Day 1 placeholders for M2–M5 systems
      triggerCutscene: () => false,
      startMinigame: () => false,
      startBoss: () => false,
      grantProgress: () => false,
    };
    window.__GAME_QA__ = bridge;
  }

  getQASnapshot(): GameQASnapshot {
    const axes = this.input.getMoveAxes();
    return {
      gameId: 'army-rpg',
      ready: this.ready,
      mode: this.mode,
      player: {
        x: Number(this.playerPos.x.toFixed(3)),
        y: Number(this.playerPos.y.toFixed(3)),
        z: Number(this.playerPos.z.toFixed(3)),
        hp: this.playerHp,
        maxHp: this.playerMaxHp,
        stamina: Math.round(this.playerStamina),
        rankOrTitle: this.rankOrTitle,
        xpOrFame: this.xp,
        combo: this.combo,
        invincible: false,
      },
      zone: this.currentZone,
      activeCutscene: null,
      activeMinigame: null,
      minigameScore: 0,
      activeBoss: null,
      bossHp: 0,
      questsCompleted: [...this.questsCompleted],
      onomatopoeiaCount: this.vfx.onomatopoeiaCount,
      audio: this.sound.getState(),
      render: {
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        renderer: this.quality.rendererName,
        celShaded: hasActiveComicToonMaterials(),
        outlineCount: getOutlineCount(),
      },
      controls: {
        mobileVisible: this.mode === 'play' && this.input.isMobileVisible(),
        moveX: Number(axes.moveX.toFixed(3)),
        moveY: Number(axes.moveY.toFixed(3)),
      },
    };
  }

  renderNow(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.input.refreshMobileDetection();
    this.syncHudAndMode();
  }

  private startPlay(): void {
    this.sound.unlock();
    this.sound.playSfx('salute');
    this.mode = 'play';
    this.input.resetAll();
    this.syncHudAndMode();
    this.vfx.spawnOnomatopoeia(
      '충성!',
      new THREE.Vector3(this.playerPos.x, this.playerPos.y + 3.0, this.playerPos.z),
      'shout'
    );
    this.vfx.spawnDustBurst(this.playerPos, 8, 0xfff5cc);
    this.player.triggerAction('shout');
  }

  private toggleMenu(): void {
    if (this.mode === 'title') return;
    this.sound.unlock();
    this.sound.playSfx('uiClick');
    this.mode = this.mode === 'pause' ? 'play' : 'pause';
    this.input.resetAll();
    this.syncHudAndMode();
  }

  private handleAudioToggle(): void {
    this.sound.unlock();
    this.sound.toggleMute();
    if (!this.sound.isMuted()) {
      this.sound.playSfx('uiClick');
    }
    this.syncHudAndMode();
  }

  private warpToZone(zoneId: ZoneId): boolean {
    if (!isValidZoneId(zoneId)) return false;
    const meta = ZONE_MAP[zoneId];
    if (!meta) return false;
    this.playerPos.set(meta.spawn.x, 0, meta.spawn.z);
    this.playerVelY = 0;
    this.playerGrounded = true;
    this.player.root.position.copy(this.playerPos);
    this.currentZone = zoneId;
    this.visitedZones.add(zoneId);
    if (this.mode === 'pause') {
      this.mode = 'play';
    }
    this.input.resetAll();
    this.vfx.spawnOnomatopoeia(
      `${meta.nameKo}!`,
      new THREE.Vector3(this.playerPos.x, 3.0, this.playerPos.z),
      'comic'
    );
    this.vfx.spawnDustBurst(this.playerPos, 6, 0x7ef9ff);
    this.sound.playSfx('uiClick');
    this.syncHudAndMode();
    this.updateCamera(1);
    return true;
  }

  private getQuestSummary(): string {
    const talked = this.npcSystem.getTalkedCount();
    const total = this.npcSystem.npcs.length;
    if (talked >= total) {
      return `전원 인사 완료! (${talked}/${total}) · 부대 자유 탐험 중`;
    }
    return `부대 식구들과 인사하기 (${talked}/${total}) · 구역 ${this.visitedZones.size}/7`;
  }

  private syncHudAndMode(): void {
    this.ui.syncMode(this.mode, this.input.isMobileVisible());
    const nearest = this.mode === 'play' ? this.npcSystem.findNearest(this.playerPos, 5.4) : null;
    this.ui.updateHud({
      rank: this.rankOrTitle,
      zoneId: this.currentZone,
      hp: this.playerHp,
      maxHp: this.playerMaxHp,
      questText: this.getQuestSummary(),
      muted: this.sound.isMuted(),
      nearestNpc: nearest,
    });
  }

  private performSaluteBonk(): void {
    this.player.triggerAction('bonk');
    this.sound.playSfx('bonk');
    this.vfx.triggerHitstop(60);
    this.vfx.addTrauma(0.45);
    this.vfx.triggerFlash(60);

    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    const impactPos = this.playerPos.clone().addScaledVector(forward, 1.4);
    impactPos.y += 1.6;

    this.combo += 1;
    this.comboResetTimer = 2.6;
    const words = ['퍽!', '각 잡혔다!', '찰싹!', '칼각!'];
    const word = words[(this.combo - 1) % words.length];
    this.vfx.spawnOnomatopoeia(word, impactPos, 'impact');
    this.vfx.spawnDustBurst(new THREE.Vector3(impactPos.x, 0.2, impactPos.z), 7, 0xffef9f);

    const reacted = this.npcSystem.reactToPlayerAction(this.playerPos, 6.2, false);
    for (const r of reacted) {
      this.xp += 5;
      this.vfx.spawnOnomatopoeia(
        r.quip,
        new THREE.Vector3(r.npc.position.x, r.npc.position.y + 3.0, r.npc.position.z),
        r.npc.isCat ? 'cat' : 'comic'
      );
      if (r.npc.isCat) this.sound.playSfx('catMeow');
    }
  }

  private performShoutWave(): void {
    this.player.triggerAction('shout');
    this.sound.playSfx('shout');
    this.vfx.triggerHitstop(60);
    this.vfx.addTrauma(0.65);
    this.vfx.triggerFlash(75);

    this.vfx.spawnShockwave(this.playerPos, 0xffdf33, 8.0);
    this.vfx.spawnDustBurst(this.playerPos, 10, 0xffffff);
    this.vfx.spawnOnomatopoeia(
      '충성!!',
      new THREE.Vector3(this.playerPos.x, this.playerPos.y + 3.1, this.playerPos.z),
      'shout',
      1.3
    );

    const reacted = this.npcSystem.reactToPlayerAction(this.playerPos, 9.5, true);
    for (const r of reacted) {
      this.xp += 10;
      this.vfx.spawnOnomatopoeia(
        r.quip,
        new THREE.Vector3(r.npc.position.x, r.npc.position.y + 3.1, r.npc.position.z),
        r.npc.isCat ? 'cat' : 'shout'
      );
      if (r.npc.isCat) this.sound.playSfx('catMeow');
    }
  }

  private performInteract(): void {
    const nearest = this.npcSystem.findNearest(this.playerPos, 5.8);
    if (!nearest) {
      // Friendly zone announcement if no NPC nearby
      const meta = ZONE_MAP[this.currentZone];
      this.ui.showDialogue(`${meta.nameKo} 안내판`, meta.tagline);
      this.sound.playSfx('interact');
      return;
    }

    const { line, newlyTalked } = this.npcSystem.interactWith(nearest, this.playerPos);
    this.ui.showDialogue(`${nearest.name} (${nearest.roleBadge})`, line);
    this.sound.playSfx(nearest.isCat ? 'catMeow' : 'interact');
    this.vfx.spawnOnomatopoeia(
      nearest.isCat ? '야옹!' : '충성!',
      new THREE.Vector3(nearest.position.x, nearest.position.y + 2.8, nearest.position.z),
      nearest.isCat ? 'cat' : 'comic'
    );

    if (newlyTalked) {
      this.xp += 25;
      if (
        this.npcSystem.getTalkedCount() >= this.npcSystem.npcs.length &&
        !this.questsCompleted.includes('camp_orientation')
      ) {
        this.questsCompleted.push('camp_orientation');
        this.vfx.spawnOnomatopoeia(
          '임무 완료!',
          new THREE.Vector3(this.playerPos.x, 3.4, this.playerPos.z),
          'shout',
          1.5
        );
      }
    }
  }

  private updateCamera(alpha: number): void {
    if (this.mode === 'title') {
      // Lively sweeping showcase orbit over the Parade Ground, Parade Stand, Barracks & PX
      const angle = this.elapsed * 0.24 + 0.55;
      const radius = 26;
      const cx = Math.sin(angle) * radius;
      const cz = Math.cos(angle) * radius + 2;
      this.camera.position.set(cx, 12.5, cz);
      this.camera.lookAt(0, 3.2, -5);
      return;
    }

    const shake = this.vfx.getCameraShakeOffset();
    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist + 1.8;

    const targetCamPos = new THREE.Vector3(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist + shake.x,
      this.playerPos.y + vertDist + shake.y,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist
    );

    const targetLook = new THREE.Vector3(
      this.playerPos.x,
      this.playerPos.y + 2.35,
      this.playerPos.z
    );

    if (alpha >= 0.99) {
      this.camera.position.copy(targetCamPos);
      this.camLookAt.copy(targetLook);
    } else {
      this.camera.position.lerp(targetCamPos, alpha);
      this.camLookAt.lerp(targetLook, alpha);
    }

    this.camera.lookAt(this.camLookAt);
    this.camera.rotation.z += shake.roll;
  }

  private loop(now: number): void {
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;
    this.elapsed += dt;

    const frameInput = this.input.sampleFrame();

    if (frameInput.mutePressed) {
      this.handleAudioToggle();
    }
    if (frameInput.menuPressed && this.mode !== 'title') {
      this.toggleMenu();
    }

    // Update VFX (returns true while hitstop is active)
    const frozenByHitstop = this.vfx.update(
      dt,
      this.camera,
      window.innerWidth,
      window.innerHeight
    );

    if (!frozenByHitstop) {
      this.world.update(dt, this.elapsed);
      this.skyRig.update(dt, this.elapsed, this.playerPos);

      if (this.mode === 'play') {
        // Camera orbit via mouse drag
        if (frameInput.orbitDeltaX !== 0 || frameInput.orbitDeltaY !== 0) {
          this.camYaw -= frameInput.orbitDeltaX * 0.0065;
          this.camPitch = THREE.MathUtils.clamp(
            this.camPitch + frameInput.orbitDeltaY * 0.0045,
            0.22,
            0.95
          );
        }

        // Camera-relative snappy movement (zero drift when axes === 0!)
        let moveSpeed = 0;
        const inputLen = Math.hypot(frameInput.moveX, frameInput.moveY);
        if (inputLen > 0.01) {
          const isSprinting = frameInput.sprint && this.playerStamina > 5;
          const baseSpeed = isSprinting ? 13.8 : 9.4;
          if (isSprinting) {
            this.playerStamina = Math.max(0, this.playerStamina - 22 * dt);
          } else {
            this.playerStamina = Math.min(100, this.playerStamina + 18 * dt);
          }

          // Camera forward projected onto XZ plane
          const forwardX = -Math.sin(this.camYaw);
          const forwardZ = -Math.cos(this.camYaw);
          const rightX = Math.cos(this.camYaw);
          const rightZ = -Math.sin(this.camYaw);

          // moveY < 0 is forward (KeyW / joystick up)
          const dirX = rightX * frameInput.moveX + forwardX * -frameInput.moveY;
          const dirZ = rightZ * frameInput.moveX + forwardZ * -frameInput.moveY;
          const dirLen = Math.hypot(dirX, dirZ) || 1;
          const vx = (dirX / dirLen) * baseSpeed * Math.min(1, inputLen);
          const vz = (dirZ / dirLen) * baseSpeed * Math.min(1, inputLen);

          const nextX = this.playerPos.x + vx * dt;
          const nextZ = this.playerPos.z + vz * dt;

          const resolved = resolveCircleCollisions(nextX, nextZ, 0.72, this.world.colliders);
          this.playerPos.x = resolved.x;
          this.playerPos.z = resolved.z;

          moveSpeed = Math.hypot(vx, vz);

          // Smoothly face travel direction
          const targetYaw = Math.atan2(dirX, dirZ);
          let diff = targetYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * Math.min(1, dt * 14);
        } else {
          this.playerStamina = Math.min(100, this.playerStamina + 24 * dt);
        }

        // Jump physics
        if (frameInput.jumpPressed && this.playerGrounded) {
          this.playerVelY = 10.6;
          this.playerGrounded = false;
          this.player.triggerSquash(1.26);
          this.sound.playSfx('jump');
          this.vfx.spawnDustBurst(this.playerPos, 5, 0xffffff);
        }

        if (!this.playerGrounded || this.playerPos.y > 0) {
          this.playerPos.y += this.playerVelY * dt;
          this.playerVelY -= 26 * dt;
          if (this.playerPos.y <= 0) {
            this.playerPos.y = 0;
            this.playerVelY = 0;
            this.playerGrounded = true;
            this.player.triggerSquash(0.78);
            this.vfx.spawnDustBurst(this.playerPos, 4, 0xfff5cc);
          }
        }

        this.player.root.position.copy(this.playerPos);
        this.player.root.rotation.y = this.playerYaw;
        this.player.update(dt, moveSpeed, this.playerGrounded);

        // Actions
        if (frameInput.attackPressed) {
          this.performSaluteBonk();
        }
        if (frameInput.specialPressed) {
          this.performShoutWave();
        }
        if (frameInput.interactPressed) {
          this.performInteract();
        }

        if (this.comboResetTimer > 0) {
          this.comboResetTimer -= dt;
          if (this.comboResetTimer <= 0) this.combo = 0;
        }

        // Zone detection
        const nextZone = detectZone(this.playerPos.x, this.playerPos.z);
        if (nextZone !== this.currentZone) {
          this.currentZone = nextZone;
          this.visitedZones.add(nextZone);
          const meta = ZONE_MAP[nextZone];
          this.vfx.spawnOnomatopoeia(
            meta.nameKo,
            new THREE.Vector3(this.playerPos.x, 3.0, this.playerPos.z),
            'comic',
            1.0
          );
        }

        this.npcSystem.update(dt);
        this.syncHudAndMode();
      } else {
        // Animate player & NPCs lightly during title/pause
        this.player.update(dt, 0, true);
        this.npcSystem.update(dt);
      }
    }

    this.updateCamera(Math.min(1, dt * 10));

    if (this.mode === 'play') {
      this.ui.updateNameplates(
        this.npcSystem.npcs,
        this.camera,
        this.playerPos,
        window.innerWidth,
        window.innerHeight
      );
    }

    this.frameCounter += 1;
    if (this.quality.isSoftwareRenderer && this.frameCounter % 6 === 0) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.quality.isSoftwareRenderer) {
      this.rafId = window.setTimeout(() => {
        this.rafId = requestAnimationFrame((ts) => this.loop(ts));
      }, 24);
    } else {
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    window.clearTimeout(this.rafId);
    cancelAnimationFrame(this.rafId);
    this.vfx.dispose();
    this.sound.dispose();
    this.renderer.dispose();
  }
}
