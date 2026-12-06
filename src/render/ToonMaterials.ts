import * as THREE from 'three';

let sharedToonGradient: THREE.DataTexture | null = null;
let activeComicToonMaterialCount = 0;

export function getComicToonMaterialCount(): number {
  return activeComicToonMaterialCount;
}

export function hasActiveComicToonMaterials(): boolean {
  return activeComicToonMaterialCount > 0;
}

export function resetComicToonMaterialCount(): void {
  activeComicToonMaterialCount = 0;
}

/**
 * Shared 4-band NearestFilter toon gradient texture ([58, 132, 210, 255]).
 */
export function getSharedToonGradient(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;
  const bands = new Uint8Array([58, 132, 210, 255]);
  const tex = new THREE.DataTexture(bands, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonGradient = tex;
  return tex;
}

export interface ComicToonOptions {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  rimColor?: THREE.ColorRepresentation;
  rimStrength?: number;
  halftoneStrength?: number;
  vertexColors?: boolean;
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
}

/**
 * Creates a cel-shaded MeshToonMaterial enhanced with cartoon rim highlight
 * and subtle screen-space Ben-Day shadow halftone dots (with cached shader key).
 */
export function createComicToonMaterial(options: ComicToonOptions = {}): THREE.MeshToonMaterial {
  const rimColor = new THREE.Color(options.rimColor ?? 0xfff4c2);
  const rimStrength = options.rimStrength ?? 0.34;
  const halftoneStrength = options.halftoneStrength ?? 0.16;

  const mat = new THREE.MeshToonMaterial({
    color: options.color ?? 0xffffff,
    map: options.map ?? null,
    gradientMap: getSharedToonGradient(),
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    vertexColors: options.vertexColors ?? false,
    side: options.side ?? THREE.FrontSide,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
  });

  mat.userData.isComicToon = true;
  activeComicToonMaterialCount += 1;
  let countedDisposed = false;
  mat.addEventListener('dispose', () => {
    if (!countedDisposed) {
      countedDisposed = true;
      activeComicToonMaterialCount = Math.max(0, activeComicToonMaterialCount - 1);
    }
  });

  mat.customProgramCacheKey = () => 'army-comic-toon-v1';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uHalftoneStrength = { value: halftoneStrength };

    shader.fragmentShader =
      `uniform vec3 uRimColor;\nuniform float uRimStrength;\nuniform float uHalftoneStrength;\n` +
      shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      // Comic rim highlight separating characters/landmarks from sky
      vec3 comicN = normalize(normal);
      vec3 comicV = normalize(vViewPosition);
      float rimFactor = pow(1.0 - max(dot(comicN, comicV), 0.0), 3.0);
      float rimBand = smoothstep(0.32, 0.72, rimFactor);
      gl_FragColor.rgb += uRimColor * rimBand * uRimStrength;

      // Subtle screen-space Ben-Day halftone dots in the deepest shadow band
      float lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      if (lum < 0.36 && uHalftoneStrength > 0.001) {
        vec2 cell = fract(gl_FragCoord.xy / 6.0) - 0.5;
        float dotMask = smoothstep(0.27, 0.16, length(cell));
        float shadowWeight = smoothstep(0.36, 0.12, lum);
        gl_FragColor.rgb *= (1.0 - dotMask * shadowWeight * uHalftoneStrength);
      }
      #include <dithering_fragment>
      `
    );
  };

  return mat;
}

/**
 * Generates a crisp stylized comic digital camo CanvasTexture for uniforms & gear.
 */
export function createComicCamoTexture(
  palette: [string, string, string, string] = ['#5b7a43', '#39522a', '#8aa35a', '#c9b87a']
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 128, 128);

  const cell = 16;
  // Deterministic pattern so builds and screenshots are rock-steady
  let seed = 4041337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const r = rand();
      if (r < 0.32) {
        ctx.fillStyle = palette[1];
        ctx.fillRect(x, y, cell, cell);
      } else if (r < 0.58) {
        ctx.fillStyle = palette[2];
        ctx.fillRect(x, y, cell, cell * 0.75);
      } else if (r < 0.72) {
        ctx.fillStyle = palette[3];
        ctx.fillRect(x + 2, y + 2, cell * 0.75, cell * 0.65);
      }
    }
  }

  // Subtle comic ink stitch grid
  ctx.strokeStyle = 'rgba(20, 20, 28, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export interface SignageOptions {
  title: string;
  subtitle?: string;
  bgColor?: string;
  borderColor?: string;
  textColor?: string;
  accentColor?: string;
  width?: number;
  height?: number;
}

/**
 * Generates ultra-crisp bold Korean comic signboards for camp landmarks.
 */
export function createSignageTexture(opts: SignageOptions): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = opts.bgColor ?? '#ffdf4d';
  const border = opts.borderColor ?? '#16161d';
  const textColor = opts.textColor ?? '#16161d';
  const accent = opts.accentColor ?? '#e94f37';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle comic halftone corner stripe
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 20);
  ctx.fillRect(0, h - 18, w, 18);

  // Diagonal comic caution notches on left/right edges
  ctx.fillStyle = border;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(i * 22 + 12, 0, 10, 20);
    ctx.fillRect(w - (i * 22 + 22), h - 18, 10, 18);
  }

  // Heavy comic ink frame
  ctx.strokeStyle = border;
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Corner bolts
  const bolts: Array<[number, number]> = [
    [24, 34],
    [w - 24, 34],
    [24, h - 32],
    [w - 24, h - 32],
  ];
  for (const [bx, by] of bolts) {
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fillStyle = border;
    ctx.fill();
  }

  // Main Title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontStack = '"Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  const mainY = opts.subtitle ? h * 0.45 : h * 0.52;
  const mainSize = opts.title.length > 9 ? 44 : 56;
  ctx.font = `900 ${mainSize}px ${fontStack}`;

  // Hard comic ink shadow behind text
  ctx.fillStyle = border;
  ctx.fillText(opts.title, w / 2 + 4, mainY + 4);

  // Crisp stroke + fill
  ctx.lineWidth = 8;
  ctx.strokeStyle = textColor === '#ffffff' ? border : '#ffffff';
  ctx.strokeText(opts.title, w / 2, mainY);
  ctx.fillStyle = textColor;
  ctx.fillText(opts.title, w / 2, mainY);

  // Subtitle
  if (opts.subtitle) {
    ctx.font = `800 26px ${fontStack}`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = border;
    ctx.strokeText(opts.subtitle, w / 2, h * 0.76);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(opts.subtitle, w / 2, h * 0.76);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates vibrant stylized comic snow-and-earth battalion ground texture.
 */
export function createCampGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Crisp comic winter-meadow sunlit olive-mint base
  ctx.fillStyle = '#7ec86c';
  ctx.fillRect(0, 0, 512, 512);

  // Stylized grass & winter snow patch blobs
  let seed = 9001;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 14 + rand() * 34;
    ctx.fillStyle = i % 3 === 0 ? '#9be07a' : i % 3 === 1 ? '#6cb75c' : '#e6f5ff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp comic ink grass tufts
  ctx.strokeStyle = 'rgba(26, 46, 26, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 80; i++) {
    const x = rand() * 500 + 6;
    const y = rand() * 500 + 6;
    ctx.beginPath();
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x - 8, y - 9);
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 11);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + 8, y - 8);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp cel-shaded parade ground asphalt/sand markings texture.
 */
export function createParadeGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7cfa2';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm sand speckles
  ctx.fillStyle = '#d9bc88';
  for (let y = 16; y < 512; y += 32) {
    for (let x = 16; x < 512; x += 32) {
      if ((x + y) % 64 === 0) {
        ctx.fillRect(x, y, 10, 6);
      }
    }
  }

  // Bold white comic parade boundary & formation lines
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);

  // Inner ink border
  ctx.strokeStyle = '#16161d';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);

  // Center battalion compass emblem
  ctx.beginPath();
  ctx.arc(256, 256, 78, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd84d';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#16161d';
  ctx.stroke();

  // Formation lines
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let row = 0; row < 4; row++) {
    const y = 96 + row * 105;
    if (Math.abs(y - 256) < 65) continue;
    ctx.fillRect(72, y, 368, 7);
  }

  // Bold "404" emblem in center
  ctx.font = '900 54px "Noto Sans CJK KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#16161d';
  ctx.fillText('404', 256, 260);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
