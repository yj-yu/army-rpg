import * as THREE from 'three';
import { createComicToonMaterial } from './ToonMaterials';

let activeOutlineCount = 0;

export function getOutlineCount(): number {
  return activeOutlineCount;
}

export function resetOutlineCount(): void {
  activeOutlineCount = 0;
}

export interface OutlineOptions {
  thickness?: number;
  color?: THREE.ColorRepresentation;
  skinned?: boolean;
}

const outlineMaterialCache = new Map<string, THREE.ShaderMaterial>();

function getOutlineShaderMaterial(
  thickness: number,
  color: THREE.ColorRepresentation,
  skinned: boolean
): THREE.ShaderMaterial {
  const c = new THREE.Color(color);
  const key = `${thickness.toFixed(4)}_${c.getHexString()}_${skinned ? 'skin' : 'std'}`;
  const cached = outlineMaterialCache.get(key);
  if (cached) return cached;

  const vertexShader = skinned
    ? /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uThickness;
      void main() {
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mvCenter = modelViewMatrix * vec4(transformed, 1.0);
        float dist = length(mvCenter.xyz);
        float scaledThickness = uThickness * clamp(dist * 0.08, 0.7, 2.4);
        transformed += normalize(objectNormal) * scaledThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `
    : /* glsl */ `
      uniform float uThickness;
      void main() {
        vec4 mvCenter = modelViewMatrix * vec4(position, 1.0);
        float dist = length(mvCenter.xyz);
        float scaledThickness = uThickness * clamp(dist * 0.08, 0.7, 2.4);
        vec3 extruded = position + normalize(normal) * scaledThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `;

  const fragmentShader = /* glsl */ `
    uniform vec3 uColor;
    void main() {
      gl_FragColor = vec4(uColor, 1.0);
    }
  `;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: c },
    },
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: true,
  });
  mat.userData.isComicOutline = true;
  outlineMaterialCache.set(key, mat);
  return mat;
}

/**
 * Attaches a distance-clamped inverted-hull bold ink outline to any Mesh or SkinnedMesh.
 */
export function addComicOutline(
  mesh: THREE.Mesh,
  options: OutlineOptions = {}
): THREE.Mesh | null {
  if (!mesh.geometry || mesh.userData.isComicOutline || mesh.userData.hasComicOutline) {
    return null;
  }

  const thickness = options.thickness ?? 0.032;
  const color = options.color ?? 0x16161d;
  const isSkinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh === true;

  const outlineMat = getOutlineShaderMaterial(thickness, color, isSkinned);

  let outlineMesh: THREE.Mesh;
  if (isSkinned) {
    const src = mesh as THREE.SkinnedMesh;
    const sk = new THREE.SkinnedMesh(src.geometry, outlineMat);
    sk.bind(src.skeleton, src.bindMatrix);
    outlineMesh = sk;
  } else {
    outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
  }

  outlineMesh.name = `${mesh.name || 'mesh'}_ink_outline`;
  outlineMesh.userData.isComicOutline = true;
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  outlineMesh.frustumCulled = mesh.frustumCulled;

  mesh.userData.hasComicOutline = true;
  mesh.add(outlineMesh);
  activeOutlineCount += 1;
  return outlineMesh;
}

/**
 * Removes any attached inverted-hull comic ink outline children from an object
 * and decrements the live outline counter accurately.
 */
export function removeComicOutline(mesh: THREE.Object3D): number {
  let removed = 0;
  for (let i = mesh.children.length - 1; i >= 0; i--) {
    const child = mesh.children[i];
    if (child.userData?.isComicOutline) {
      mesh.remove(child);
      activeOutlineCount = Math.max(0, activeOutlineCount - 1);
      removed += 1;
    }
  }
  if (removed > 0 && mesh.userData) {
    mesh.userData.hasComicOutline = false;
  }
  return removed;
}

/**
 * Convenience factory to build a cel-shaded mesh with an inverted-hull comic ink outline.
 */
export function createComicMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  outlineOptions: OutlineOptions | false = {}
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (outlineOptions !== false) {
    addComicOutline(mesh, outlineOptions);
  }
  return mesh;
}

export interface GLBComicStyleOptions {
  outlineThickness?: number;
  outlineColor?: THREE.ColorRepresentation;
  tintColor?: THREE.ColorRepresentation;
  rimStrength?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function convertGlbSourceMaterial(
  srcMat: THREE.Material | undefined,
  hasVertexColors: boolean,
  options: GLBComicStyleOptions
): THREE.MeshToonMaterial {
  const std = srcMat as THREE.MeshStandardMaterial | undefined;
  const baseColor = options.tintColor
    ? new THREE.Color(options.tintColor)
    : std && 'color' in std && std.color
      ? std.color.clone()
      : new THREE.Color(0xffffff);

  // Boost slight saturation/brightness so CC0 props pop in comic daylight
  const hsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(hsl);
  baseColor.setHSL(hsl.h, Math.min(1, hsl.s * 1.18 + 0.04), Math.min(0.92, hsl.l * 1.06 + 0.03));

  return createComicToonMaterial({
    color: baseColor,
    map: std && 'map' in std ? std.map : null,
    vertexColors: hasVertexColors,
    rimStrength: options.rimStrength ?? 0.32,
    halftoneStrength: 0.14,
    side: std?.side ?? THREE.FrontSide,
  });
}

/**
 * Upgrades any loaded CC0/original GLB scene to cel-shaded MeshToonMaterial + bold ink outlines.
 * Handles multi-material arrays safely and disposes replaced source materials without touching reused maps.
 */
export function applyComicStyleToGLB(
  root: THREE.Object3D,
  options: GLBComicStyleOptions = {}
): number {
  let added = 0;
  const meshes: THREE.Mesh[] = [];
  const replacedSourceMaterials = new Set<THREE.Material>();

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !obj.userData.isComicOutline) {
      meshes.push(obj as THREE.Mesh);
    }
  });

  for (const mesh of meshes) {
    const hasVertexColors = Boolean(mesh.geometry.attributes.color);

    if (Array.isArray(mesh.material)) {
      const converted: THREE.MeshToonMaterial[] = [];
      for (const srcMat of mesh.material) {
        if (srcMat) {
          replacedSourceMaterials.add(srcMat);
        }
        converted.push(convertGlbSourceMaterial(srcMat, hasVertexColors, options));
      }
      mesh.material = converted;
    } else {
      if (mesh.material) {
        replacedSourceMaterials.add(mesh.material);
      }
      mesh.material = convertGlbSourceMaterial(mesh.material, hasVertexColors, options);
    }

    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? true;

    const outline = addComicOutline(mesh, {
      thickness: options.outlineThickness ?? 0.024,
      color: options.outlineColor ?? 0x16161d,
    });
    if (outline) added += 1;
  }

  // Dispose replaced source materials cleanly; Three.js Material.dispose() leaves reused .map textures intact
  for (const oldMat of replacedSourceMaterials) {
    oldMat.dispose();
  }

  return added;
}
