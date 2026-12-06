import * as THREE from 'three';
import { createComicToonMaterial } from './ToonMaterials';
import { addComicOutline } from './OutlineHelper';

export interface RendererQualityInfo {
  rendererName: string;
  isSoftwareRenderer: boolean;
  shadowMapSize: number;
  pixelRatio: number;
}

/**
 * Inspects WebGL debug renderer string & URL ?qa=1 flag for SwiftShader-safe auto quality scaling.
 */
export function detectRendererQuality(renderer: THREE.WebGLRenderer): RendererQualityInfo {
  const gl = renderer.getContext();
  let rendererName = 'WebGL2';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const unmasked = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
      if (typeof unmasked === 'string' && unmasked.length > 0) {
        rendererName = unmasked;
      }
    }
  } catch {
    // Fallback to generic WebGL2
  }

  const qaMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('qa') === '1';
  const isSoftwareRenderer =
    qaMode || /swiftshader|llvmpipe|software|subzero/i.test(rendererName);

  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return {
    rendererName,
    isSoftwareRenderer,
    shadowMapSize: isSoftwareRenderer ? 512 : 1024,
    pixelRatio: isSoftwareRenderer ? 1 : Math.min(dpr, 2),
  };
}

let sharedBlobShadowTex: THREE.CanvasTexture | null = null;

function getBlobShadowTexture(): THREE.CanvasTexture {
  if (sharedBlobShadowTex) return sharedBlobShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 6, 32, 32, 30);
  grad.addColorStop(0, 'rgba(18, 22, 34, 0.56)');
  grad.addColorStop(0.65, 'rgba(18, 22, 34, 0.34)');
  grad.addColorStop(1, 'rgba(18, 22, 34, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  sharedBlobShadowTex = tex;
  return tex;
}

/**
 * Lightweight comic blob shadow disc grounded under every character, NPC, and cat.
 */
export function createBlobShadow(radius = 0.72): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getBlobShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  mesh.renderOrder = 1;
  mesh.userData.isComicOutline = true; // never outline blob shadow
  return mesh;
}

export interface ComicSkyRig {
  skyDome: THREE.Mesh;
  clouds: THREE.Group;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  update(dt: number, elapsed: number, focusPos: THREE.Vector3): void;
}

/**
 * Builds vibrant stylized comic daylight sky dome, fluffy cel-shaded clouds,
 * warm sun key light + cool hemisphere fill + crisp horizon fog.
 */
export function setupComicLightingAndSky(
  scene: THREE.Scene,
  quality: RendererQualityInfo
): ComicSkyRig {
  scene.background = new THREE.Color(0x7fd2ff);
  scene.fog = new THREE.Fog(0xbfe8ff, 95, 220);

  // Stylized comic gradient sky dome with crisp cartoon sun disc
  const skyGeo = new THREE.SphereGeometry(260, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x2d8cf0) },
      uMidColor: { value: new THREE.Color(0x79d2ff) },
      uHorizonColor: { value: new THREE.Color(0xfff4d6) },
      uSunDir: { value: new THREE.Vector3(0.55, 0.62, -0.56).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        // Cel-stepped comic sky gradient
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.26, 0.82, h));

        // Stylized cartoon sun disc with warm halo
        float sunDot = dot(dir, normalize(uSunDir));
        float halo = smoothstep(0.955, 0.982, sunDot);
        float core = smoothstep(0.986, 0.991, sunDot);
        col = mix(col, vec3(1.0, 0.95, 0.68), halo * 0.55);
        col = mix(col, vec3(1.0, 0.99, 0.88), core);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.userData.isComicOutline = true;
  scene.add(skyDome);

  // Fluffy cel-shaded comic clouds
  const clouds = new THREE.Group();
  const cloudMat = createComicToonMaterial({
    color: 0xffffff,
    emissive: 0xdff2ff,
    emissiveIntensity: 0.25,
    rimColor: 0xfff8d6,
    rimStrength: 0.2,
    halftoneStrength: 0,
  });

  const puffGeo = new THREE.SphereGeometry(1, 8, 6);
  const cloudConfigs = [
    { x: -48, y: 21, z: -64, s: 5.4 },
    { x: 14, y: 24, z: -72, s: 6.4 },
    { x: 62, y: 22, z: -38, s: 5.2 },
    { x: -64, y: 24, z: 24, s: 5.5 },
    { x: 40, y: 23, z: 58, s: 5.4 },
    { x: -16, y: 26, z: 70, s: 5.8 },
  ];

  for (const cfg of cloudConfigs) {
    const cluster = new THREE.Group();
    const offsets: Array<[number, number, number, number]> = [
      [0, 0, 0, 1.0],
      [-0.95, -0.14, 0.1, 0.74],
      [0.95, -0.1, -0.12, 0.78],
    ];
    for (const [ox, oy, oz, sc] of offsets) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.castShadow = false;
      puff.receiveShadow = false;
      puff.position.set(ox * cfg.s, oy * cfg.s * 0.7, oz * cfg.s);
      puff.scale.set(cfg.s * sc * 1.18, cfg.s * sc * 0.72, cfg.s * sc * 0.95);
      addComicOutline(puff, { thickness: 0.04, color: 0x3b6ca8 });
      cluster.add(puff);
    }
    cluster.position.set(cfg.x, cfg.y, cfg.z);
    cluster.userData.baseX = cfg.x;
    cluster.userData.speed = 0.7 + (Math.abs(cfg.x) % 3) * 0.25;
    clouds.add(cluster);
  }
  scene.add(clouds);

  // Cool comic sky + warm olive ground hemisphere light
  const hemiLight = new THREE.HemisphereLight(0xaee0ff, 0x5c7c4a, 0.95);
  scene.add(hemiLight);

  // Crisp warm directional sun
  const sunLight = new THREE.DirectionalLight(0xfff5db, 1.85);
  sunLight.position.set(42, 56, -42);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 175;
  const d = 58;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  return {
    skyDome,
    clouds,
    sunLight,
    hemiLight,
    update(dt: number, _elapsed: number, focusPos: THREE.Vector3) {
      // Gently drift comic clouds across the sky
      for (const child of clouds.children) {
        child.position.x += (child.userData.speed as number) * dt;
        if (child.position.x > 120) {
          child.position.x = -120;
        }
      }
      // Keep directional shadow frustum centered near player
      sunLight.position.set(focusPos.x + 38, 52, focusPos.z - 38);
      sunLight.target.position.set(focusPos.x, 0, focusPos.z);
      sunLight.target.updateMatrixWorld();
      skyDome.position.set(focusPos.x, 0, focusPos.z);
    },
  };
}
