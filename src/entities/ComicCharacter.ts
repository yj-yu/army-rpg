import * as THREE from 'three';
import type { ComicExpression } from '../core/types';
import { createComicCamoTexture, createComicToonMaterial } from '../render/ToonMaterials';
import { createComicMesh } from '../render/OutlineHelper';
import { createBlobShadow } from '../render/LightingSky';

export type HeadgearStyle = 'patrol_cap' | 'beret' | 'chef_hat' | 'visor' | 'malnyeon_band';

export interface ComicCharacterConfig {
  name: string;
  uniformColors?: [string, string, string, string];
  skinColor?: number;
  accentColor?: number;
  headgear?: HeadgearStyle;
  mustache?: boolean;
  scale?: number;
  initialExpression?: ComicExpression;
  holdProp?: 'none' | 'shovel' | 'megaphone' | 'ladle';
}

export const ALL_EXPRESSIONS: ComicExpression[] = [
  'neutral',
  'angry',
  'shocked',
  'smug',
  'sweat',
  'dizzy',
];

/**
 * Draws a crisp 256x256 Korean comic face expression onto an HTMLCanvasElement.
 */
export function drawComicFaceToCanvas(
  ctx: CanvasRenderingContext2D,
  expression: ComicExpression,
  skinHex = '#ffd7b3',
  mustache = false
): void {
  const w = 256;
  const h = 256;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, w, h);

  // Rosy comic cheeks
  ctx.fillStyle = 'rgba(255, 118, 128, 0.35)';
  ctx.beginPath();
  ctx.ellipse(62, 152, 22, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(194, 152, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  const ink = '#16161d';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Eyes & Brows per expression
  if (expression === 'neutral') {
    // Expressive cartoon dot eyes with shiny catchlight
    for (const ex of [86, 170]) {
      ctx.beginPath();
      ctx.ellipse(ex, 118, 15, 19, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, 120, 8, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex - 4, 114, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    // Brows
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(64, 88);
    ctx.lineTo(106, 92);
    ctx.moveTo(150, 92);
    ctx.lineTo(192, 88);
    ctx.stroke();

    // Cheerful confident smile
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 158, 26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (expression === 'angry') {
    // Fierce glaring eyes + V-brows + shouting mouth
    for (const ex of [86, 170]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 122, 17, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, 124, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(58, 84);
    ctx.lineTo(114, 108);
    ctx.moveTo(198, 84);
    ctx.lineTo(142, 108);
    ctx.stroke();

    // Comic anger vein on forehead
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(192, 48);
    ctx.lineTo(202, 58);
    ctx.lineTo(192, 68);
    ctx.moveTo(220, 48);
    ctx.lineTo(210, 58);
    ctx.lineTo(220, 68);
    ctx.stroke();

    // Wide open shout mouth
    ctx.strokeStyle = ink;
    ctx.fillStyle = '#b81d24';
    ctx.beginPath();
    ctx.roundRect(92, 162, 72, 46, 16);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(102, 166, 52, 12);
  } else if (expression === 'shocked') {
    // Huge bug-out white eyes with tiny pinpoint pupils
    for (const ex of [84, 172]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 114, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, 116, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // High shocked eyebrows
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(84, 72, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(172, 72, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Jaw-dropped O-mouth
    ctx.fillStyle = '#a4161a';
    ctx.beginPath();
    ctx.ellipse(128, 186, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.stroke();
  } else if (expression === 'smug') {
    // Half-lidded cool 말년병장 eyes
    for (const ex of [86, 170]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, 122, 16, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + 3, 126, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(62, 102);
    ctx.lineTo(108, 104);
    ctx.moveTo(148, 96);
    ctx.lineTo(194, 88);
    ctx.stroke();

    // Lopsided smirk
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(96, 176);
    ctx.quadraticCurveTo(132, 190, 168, 164);
    ctx.stroke();
  } else if (expression === 'sweat') {
    // Nervous recruit eyes + giant blue anime sweat drop
    for (const ex of [86, 170]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 120, 17, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, 123, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Worried sloped brows
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(64, 98);
    ctx.lineTo(106, 86);
    ctx.moveTo(150, 86);
    ctx.lineTo(192, 98);
    ctx.stroke();

    // Giant blue comic sweat drop
    ctx.fillStyle = '#48cae4';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(212, 42);
    ctx.quadraticCurveTo(232, 76, 212, 92);
    ctx.quadraticCurveTo(192, 76, 212, 42);
    ctx.fill();
    ctx.stroke();

    // Wavy nervous mouth
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(94, 178);
    ctx.bezierCurveTo(110, 164, 122, 190, 138, 176);
    ctx.bezierCurveTo(150, 166, 158, 186, 166, 176);
    ctx.stroke();
  } else if (expression === 'dizzy') {
    // Spiral dizzy comic eyes
    ctx.lineWidth = 6;
    for (const ex of [86, 170]) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.5; a += 0.35) {
        const r = a * 1.9;
        const px = ex + Math.cos(a) * r;
        const py = 118 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Wobbly open mouth
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(128, 182, 22, 14, 0.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Optional iconic 행보관 comic mustache
  if (mustache) {
    ctx.fillStyle = '#252530';
    ctx.beginPath();
    ctx.ellipse(110, 154, 24, 10, -0.18, 0, Math.PI * 2);
    ctx.ellipse(146, 154, 24, 10, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class ComicCharacter {
  readonly root = new THREE.Group();
  readonly bodyRig = new THREE.Group();
  readonly headGroup = new THREE.Group();
  readonly leftArm = new THREE.Group();
  readonly rightArm = new THREE.Group();
  readonly leftLeg = new THREE.Group();
  readonly rightLeg = new THREE.Group();

  private readonly faceCanvas: HTMLCanvasElement;
  private readonly faceCtx: CanvasRenderingContext2D;
  private readonly faceTex: THREE.CanvasTexture;
  private readonly skinHex: string;
  private readonly mustache: boolean;

  private currentExpression: ComicExpression;
  private expressionTimer = 0;
  private defaultExpression: ComicExpression;

  // Animation & squash-and-stretch spring state
  private walkPhase = 0;
  private actionTimer = 0;
  private actionType: 'none' | 'bonk' | 'shout' | 'hop' = 'none';
  private scaleY = 1;
  private scaleYVel = 0;

  constructor(config: ComicCharacterConfig) {
    const skinColor = config.skinColor ?? 0xffd7b3;
    this.skinHex = `#${new THREE.Color(skinColor).getHexString()}`;
    this.mustache = config.mustache ?? false;
    this.defaultExpression = config.initialExpression ?? 'neutral';
    this.currentExpression = this.defaultExpression;

    // Face canvas texture
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 256;
    this.faceCanvas.height = 256;
    this.faceCtx = this.faceCanvas.getContext('2d')!;
    drawComicFaceToCanvas(this.faceCtx, this.currentExpression, this.skinHex, this.mustache);

    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceTex.needsUpdate = true;

    const camoTex = createComicCamoTexture(
      config.uniformColors ?? ['#5b7a43', '#39522a', '#8aa35a', '#c9b87a']
    );
    const uniformMat = createComicToonMaterial({
      color: 0xffffff,
      map: camoTex,
      rimColor: 0xfff5c0,
      rimStrength: 0.36,
    });
    const skinMat = createComicToonMaterial({
      color: skinColor,
      rimColor: 0xfff2d9,
      rimStrength: 0.32,
    });
    const bootMat = createComicToonMaterial({ color: 0x262833, rimStrength: 0.25 });
    const accentMat = createComicToonMaterial({
      color: config.accentColor ?? 0xffdf4d,
      rimStrength: 0.35,
    });

    // Blob shadow grounded at y=0
    this.root.add(createBlobShadow(0.75));
    this.root.add(this.bodyRig);

    // Legs (articulated around hip y = 0.72)
    const legGeo = new THREE.CapsuleGeometry(0.16, 0.38, 6, 10);
    const bootGeo = new THREE.BoxGeometry(0.32, 0.22, 0.44);
    for (const [grp, lx] of [
      [this.leftLeg, -0.22],
      [this.rightLeg, 0.22],
    ] as const) {
      grp.position.set(lx, 0.72, 0);
      const legMesh = createComicMesh(legGeo, uniformMat, { thickness: 0.025 });
      legMesh.position.y = -0.32;
      const bootMesh = createComicMesh(bootGeo, bootMat, { thickness: 0.022 });
      bootMesh.position.set(0, -0.6, 0.06);
      grp.add(legMesh, bootMesh);
      this.bodyRig.add(grp);
    }

    // Chunky cartoon torso
    const torso = createComicMesh(new THREE.BoxGeometry(0.84, 0.86, 0.52), uniformMat, {
      thickness: 0.032,
    });
    torso.position.y = 1.16;
    this.bodyRig.add(torso);

    // Belt + comic gold buckle
    const belt = createComicMesh(new THREE.BoxGeometry(0.88, 0.14, 0.56), bootMat, {
      thickness: 0.018,
    });
    belt.position.y = 0.8;
    const buckle = createComicMesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), accentMat, {
      thickness: 0.015,
    });
    buckle.position.set(0, 0.8, 0.29);
    this.bodyRig.add(belt, buckle);

    // Chest rank patch / scarf accent
    const badge = createComicMesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), accentMat, {
      thickness: 0.014,
    });
    badge.position.set(0.22, 1.38, 0.27);
    this.bodyRig.add(badge);

    // Arms (articulated at shoulder y = 1.48)
    const armGeo = new THREE.CapsuleGeometry(0.14, 0.42, 6, 10);
    const handGeo = new THREE.SphereGeometry(0.15, 10, 8);
    for (const [grp, ax] of [
      [this.leftArm, -0.56],
      [this.rightArm, 0.56],
    ] as const) {
      grp.position.set(ax, 1.48, 0);
      const armMesh = createComicMesh(armGeo, uniformMat, { thickness: 0.024 });
      armMesh.position.y = -0.26;
      const handMesh = createComicMesh(handGeo, skinMat, { thickness: 0.022 });
      handMesh.position.y = -0.56;
      grp.add(armMesh, handMesh);
      this.bodyRig.add(grp);
    }

    // Optional comedy prop in right hand
    if (config.holdProp === 'megaphone') {
      const mega = createComicMesh(
        new THREE.ConeGeometry(0.24, 0.54, 10),
        createComicToonMaterial({ color: 0xff422e }),
        { thickness: 0.022 }
      );
      mega.rotation.x = -Math.PI / 2;
      mega.position.set(0, -0.56, 0.34);
      this.rightArm.add(mega);
    } else if (config.holdProp === 'shovel') {
      const handle = createComicMesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6),
        createComicToonMaterial({ color: 0x9c6633 }),
        { thickness: 0.015 }
      );
      handle.position.set(0, -0.35, 0.22);
      handle.rotation.x = 0.55;
      const blade = createComicMesh(
        new THREE.BoxGeometry(0.38, 0.34, 0.06),
        createComicToonMaterial({ color: 0xcbd5e1 }),
        { thickness: 0.018 }
      );
      blade.position.set(0, -0.82, 0.5);
      blade.rotation.x = 0.55;
      this.rightArm.add(handle, blade);
    } else if (config.holdProp === 'ladle') {
      const ladle = createComicMesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6),
        createComicToonMaterial({ color: 0xdce4ed }),
        { thickness: 0.015 }
      );
      ladle.position.set(0, -0.45, 0.24);
      ladle.rotation.x = 0.65;
      this.rightArm.add(ladle);
    }

    // Oversized expressive cartoon head (~1.35x scale!)
    this.headGroup.position.set(0, 2.08, 0);
    const faceMat = createComicToonMaterial({
      color: 0xffffff,
      map: this.faceTex,
      rimColor: 0xfff4d6,
      rimStrength: 0.25,
      halftoneStrength: 0.08,
    });
    // Multi-material rounded box head so +Z face displays the crisp 256x256 comic face!
    const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
    const headMesh = createComicMesh(new THREE.BoxGeometry(0.92, 0.88, 0.84), headMats, {
      thickness: 0.036,
    });
    this.headGroup.add(headMesh);

    // Cute comic ears
    for (const ex of [-0.49, 0.49]) {
      const ear = createComicMesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat, {
        thickness: 0.018,
      });
      ear.position.set(ex, -0.02, 0);
      this.headGroup.add(ear);
    }

    // Headgear variant
    const headgear = config.headgear ?? 'patrol_cap';
    if (headgear === 'patrol_cap') {
      const capCrown = createComicMesh(
        new THREE.CylinderGeometry(0.5, 0.52, 0.34, 12),
        uniformMat,
        { thickness: 0.026 }
      );
      capCrown.position.y = 0.52;
      const capBrim = createComicMesh(new THREE.BoxGeometry(0.76, 0.08, 0.44), uniformMat, {
        thickness: 0.02,
      });
      capBrim.position.set(0, 0.39, 0.42);
      const capBadge = createComicMesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), accentMat, {
        thickness: 0.012,
      });
      capBadge.position.set(0, 0.53, 0.51);
      this.headGroup.add(capCrown, capBrim, capBadge);
    } else if (headgear === 'beret') {
      const beret = createComicMesh(
        new THREE.SphereGeometry(0.56, 12, 10),
        createComicToonMaterial({ color: 0x1b3a2b }),
        { thickness: 0.028 }
      );
      beret.scale.set(1.12, 0.46, 1.05);
      beret.position.set(0.08, 0.52, 0);
      beret.rotation.z = -0.18;
      this.headGroup.add(beret);
    } else if (headgear === 'chef_hat') {
      const chefBase = createComicMesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12),
        createComicToonMaterial({ color: 0xffffff }),
        { thickness: 0.026 }
      );
      chefBase.position.y = 0.52;
      const chefPuff = createComicMesh(
        new THREE.SphereGeometry(0.56, 12, 10),
        createComicToonMaterial({ color: 0xffffff }),
        { thickness: 0.028 }
      );
      chefPuff.scale.set(1.05, 0.78, 1.05);
      chefPuff.position.y = 0.88;
      this.headGroup.add(chefBase, chefPuff);
    } else if (headgear === 'visor') {
      const band = createComicMesh(
        new THREE.CylinderGeometry(0.51, 0.51, 0.22, 12),
        accentMat,
        { thickness: 0.024 }
      );
      band.position.y = 0.44;
      const visor = createComicMesh(new THREE.BoxGeometry(0.76, 0.08, 0.46), accentMat, {
        thickness: 0.02,
      });
      visor.position.set(0, 0.38, 0.42);
      this.headGroup.add(band, visor);
    } else if (headgear === 'malnyeon_band') {
      // Iconic golden 말년병장 headband + smug aura collar
      const band = createComicMesh(
        new THREE.CylinderGeometry(0.51, 0.51, 0.2, 12),
        createComicToonMaterial({ color: 0xffd700 }),
        { thickness: 0.024 }
      );
      band.position.y = 0.42;
      const hair = createComicMesh(
        new THREE.SphereGeometry(0.5, 10, 8),
        createComicToonMaterial({ color: 0x252530 }),
        { thickness: 0.025 }
      );
      hair.scale.set(1.0, 0.55, 1.0);
      hair.position.y = 0.56;
      this.headGroup.add(band, hair);
    }

    this.bodyRig.add(this.headGroup);

    if (config.scale && config.scale !== 1) {
      this.root.scale.setScalar(config.scale);
    }
  }

  getExpression(): ComicExpression {
    return this.currentExpression;
  }

  setExpression(expr: ComicExpression, holdSeconds = 0): void {
    if (this.currentExpression !== expr) {
      this.currentExpression = expr;
      drawComicFaceToCanvas(this.faceCtx, expr, this.skinHex, this.mustache);
      this.faceTex.needsUpdate = true;
    }
    this.expressionTimer = holdSeconds;
  }

  triggerSquash(targetScaleY: number): void {
    this.scaleY = targetScaleY;
    this.scaleYVel = 0;
  }

  triggerAction(type: 'bonk' | 'shout' | 'hop'): void {
    this.actionType = type;
    this.actionTimer = type === 'shout' ? 0.55 : 0.38;
    if (type === 'bonk') {
      this.triggerSquash(1.22);
      this.setExpression('angry', 0.65);
    } else if (type === 'shout') {
      this.triggerSquash(1.28);
      this.setExpression('angry', 0.9);
    } else if (type === 'hop') {
      this.triggerSquash(0.76);
    }
  }

  update(dt: number, moveSpeed: number, isGrounded: boolean): void {
    // Revert temporary expression back to default
    if (this.expressionTimer > 0) {
      this.expressionTimer -= dt;
      if (this.expressionTimer <= 0) {
        this.setExpression(this.defaultExpression, 0);
      }
    }

    // Spring-damped squash-and-stretch
    const springK = 140;
    const damping = 14;
    const force = (1 - this.scaleY) * springK - this.scaleYVel * damping;
    this.scaleYVel += force * dt;
    this.scaleY = THREE.MathUtils.clamp(this.scaleY + this.scaleYVel * dt, 0.65, 1.45);
    const invXZ = 1 / Math.sqrt(this.scaleY);
    this.bodyRig.scale.set(invXZ, this.scaleY, invXZ);

    // Limb animation
    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      const t = this.actionTimer;
      if (this.actionType === 'bonk') {
        // Snappy salute-bonk chop swing
        this.rightArm.rotation.x = -2.3 + Math.sin(t * 22) * 1.1;
        this.leftArm.rotation.x = 0.55;
        this.bodyRig.rotation.y = Math.sin(t * 18) * 0.28;
      } else if (this.actionType === 'shout') {
        // Both arms thrown wide/up for "충성!" shout
        this.rightArm.rotation.x = -2.45;
        this.rightArm.rotation.z = -0.35;
        this.leftArm.rotation.x = -2.1;
        this.leftArm.rotation.z = 0.35;
        this.headGroup.rotation.x = -0.22;
      } else if (this.actionType === 'hop') {
        this.rightArm.rotation.x = -1.6;
        this.leftArm.rotation.x = -1.6;
      }
      if (this.actionTimer <= 0) {
        this.actionType = 'none';
        this.bodyRig.rotation.y = 0;
        this.rightArm.rotation.z = 0;
        this.leftArm.rotation.z = 0;
        this.headGroup.rotation.x = 0;
      }
      return;
    }

    if (!isGrounded) {
      this.leftLeg.rotation.x = 0.45;
      this.rightLeg.rotation.x = -0.35;
      this.leftArm.rotation.x = -0.85;
      this.rightArm.rotation.x = -0.85;
      this.bodyRig.position.y = 0;
      return;
    }

    if (moveSpeed > 0.2) {
      this.walkPhase += dt * (7.5 + moveSpeed * 0.9);
      const swing = Math.sin(this.walkPhase) * 0.72;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.85;
      this.rightArm.rotation.x = swing * 0.85;
      this.bodyRig.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.14;
      this.headGroup.rotation.z = Math.sin(this.walkPhase) * 0.06;
    } else {
      // Lively idle breathing bob
      this.walkPhase += dt * 3.1;
      this.leftLeg.rotation.x *= 0.82;
      this.rightLeg.rotation.x *= 0.82;
      this.leftArm.rotation.x *= 0.82;
      this.rightArm.rotation.x *= 0.82;
      this.bodyRig.position.y = Math.sin(this.walkPhase) * 0.04;
      this.headGroup.rotation.z = Math.sin(this.walkPhase * 0.6) * 0.03;
    }
  }
}
