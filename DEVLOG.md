# DEVLOG — 군대 RPG (`army-rpg`)

## Day 1 (2026-12-05 PST) — Milestone M1: 3D Cartoon Cel-Shaded Foundation
### Summary
Migrated **군대 RPG: 제404 병맛생활대대** from the legacy template-patched UMD setup to a standalone **Vite 6 + TypeScript 5 + Three.js ESM + Vitest** 3D Cartoon Open-Zone Comic Action RPG with full GitHub Pages (`./` relative base) and real-browser WebGL2 desktop + mobile verification.

### Key Systems Shipped
- **Cel-Shaded 3D & Ink Outlines (`src/render/ToonMaterials.ts`, `src/render/OutlineHelper.ts`, `src/render/LightingSky.ts`)**:
  - 4-band `NearestFilter` `DataTexture` toon ramp (`[58, 132, 210, 255]`) with cached `onBeforeCompile` rim highlight and screen-space Ben-Day shadow halftone dots.
  - Distance-clamped inverted-hull bold ink outlines (`268` active outlines verified live) + `applyComicStyleToGLB` converting all 13 preserved CC0 & original GLBs (`cat.glb`, `bed_bunk.glb`, `olive_locker.glb`, `olive_container.glb`, `bench_park.glb`, `desk.glb`, `chair_wood.glb`, `bookcase.glb`, `fitness_*.glb`) to cohesive cartoon cel-shading.
  - Vibrant stylized comic sky dome, drifting cel-shaded clouds, warm sun + cool hemisphere fill, blob ground shadows, and automatic SwiftShader quality scaling (`512×512` `BasicShadowMap` + `dpr = 1` on SwiftShader; `1024×1024` `PCFSoftShadowMap` + `min(dpr, 2)` on real GPUs).
- **Dense Comic Battalion Open-Zone (`src/world/CampWorld.ts`, `src/world/Collision.ts`)**:
  - ~180×180m open zone covering all 7 canonical zones (`parade_ground`, `barracks`, `px`, `canteen`, `hq`, `snow_yard`, `guard_post`) plus `짬타이거 쉼터`, bold self-lit Korean comic signage, parade stand, snowman, watchtower, barricades, and toon-outlined pines.
- **Expressive Cartoon Cast (`src/entities/ComicCharacter.ts`, `src/entities/NPCSystem.ts`)**:
  - Chunky oversized-head soldier rigs with 6 procedural 256×256 canvas facial expressions (`neutral`, `angry`, `shocked`, `smug`, `sweat`, `dizzy`), squash-and-stretch springs, and live reactions for **행보관**, **김말년**, **최초심**, **이냉동 (PX)**, **오셰프**, and animated **짬타이거 (`cat.glb`)**.
- **Comic Juice, Controls, Audio & HUD (`src/render/ComicVFX.ts`, `src/core/InputManager.ts`, `src/audio/SoundEngine.ts`, `src/ui/ComicUI.ts`)**:
  - 60ms hitstop freeze, trauma camera shake, dust puffs, expanding `"충성!"` shockwave rings, and 3D-projected Korean comic onomatopoeia (`"충성!"`, `"퍽!"`, `"각 잡혔다!"`, `"야옹!"`).
  - Chromium 159-safe mobile touch controls (`navigator.maxTouchPoints > 0 || (pointer: coarse) || innerWidth <= 900`), zero-drift virtual joystick (`pointer-events: none` knob), and autoplay-safe Web Audio procedural Barracks March BGM + comedy SFX persisted under `army-rpg:audio`.
  - Standardized `window.__GAME_QA__` bridge and canonical `data-testid` selectors.

### Iteration 2 Hardening & Verification
- **Hardening Fixes**:
  - Bounded `ComicVFX` onomatopoeia (`<= 10`), dust puffs (`<= 36`), and shockwave rings (`<= 12`); cached dust puff `MeshToonMaterial` by hex color; added `removeComicOutline()` so transient dust expiry restores `render.outlineCount` to exact baseline (`268 -> 268`).
  - Added `clampBgmNextNoteTime()` tab-resume guard, accurate `AudioContext.state === 'running'` `unlocked` tracking, and single cached snare noise `AudioBuffer` in `SoundEngine`.
  - Added prototype-safe `isValidZoneId()` for `window.__GAME_QA__.warpTo`, derived `render.celShaded` from active comic toon materials (`hasActiveComicToonMaterials()`), guarded dual-finger joystick hijacking (`pointerdown`/`touchstart`/`lostpointercapture`), and adapted mobile interact prompt prefix (`💬` on mobile, `[E]` on desktop).
- `npm run typecheck`: PASS (`tsc --noEmit`, 0 errors)
- `npm test`: PASS (`4 test files, 18/18 unit tests passed`)
- `npm run build`: PASS (`dist/` built cleanly with `base: './'`)
- `python3 scripts/qa_browser.py` (served under `/army-rpg/?qa=1` via SwiftShader WebGL2):
  - Desktop `1280×720`: PASS — `0` console errors, `0` page errors, `0` failed requests, `outlineCount: 268`, `drawCalls: 324`, keyboard movement + `0.0` post-release drift, comic onomatopoeia, NPC dialogue, audio mute persistence across reload.
  - Mobile `390×844` (`has_touch=True, is_mobile=True, dpr=2`): PASS — `touch-controls` & `touch-joystick` visible and unblocked, real CDP `Input.dispatchTouchEvent` drag + `0.0` post-release drift, attack button onomatopoeia, `💬` mobile interact prompt, zero horizontal overflow.
  - Updated screenshots visually audited via `view_file` (`02-world-desktop.png`, `03-action-comic-desktop.png`, `04-npc-interact-desktop.png`, `06-world-mobile.png`) confirming zero visual regressions.
