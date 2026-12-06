# DEVLOG — 군대 RPG (`army-rpg`)

## Priority #0 (2026-12-06) — 100% World Restoration, Photorealistic PBR 3D Wave 1 & Sleek Tactical AAA HUD
### Summary
Executed the full photorealistic architecture pivot ("실사화"): restored **100% of the pre-Day-1 `97f494e` 제404 생활대대 world** (27 buildings, 25,921 terrain samples, village, mountains, lake, river, futsal, gym with 4 puzzles, 4 walkable interiors, 4 story arcs, weather, snow clearing, flora, props, photo gallery, and rigged Quaternius GLB skeletal soldier avatars) as the live GitHub Pages `_site` build, cleanly retired the Day 1 cel-shaded voxel rewrite, upgraded rendering to **Photorealistic PBR 3D Wave 1**, and rebuilt the entire interface into a **Sleek Tactical Military AAA HUD**.

### Key Systems Shipped
- **Photorealistic PBR 3D Wave 1 (`integration/army-pbr.js`)**:
  - `THREE.ACESFilmicToneMapping` (exposure `1.08` day / `0.96` night), sRGB output, `2048×2048` (`1024×1024` + `dpr=1` in QA/SwiftShader/mobile) texel-snapped player-following `PCFSoftShadowMap`, procedural `PMREMGenerator` sky/ground `scene.environment`, and calibrated `MeshStandardMaterial` / `MeshPhysicalMaterial` across terrain, buildings, water, streetlamps, interiors (2 reusable shared fill `PointLight`s), and rigged Quaternius GLB avatars (preserving `army-camo-1`).
  - Live non-hardcoded `auditMaterials()` proving `pbrRealistic: true`, `celShaded: false`, `toneMapping: "ACESFilmic"` (ZERO `MeshToonMaterial`, ZERO inverted-hull outlines).
  - Non-blocking WebGL2 `fenceSync` GPU backpressure on software renderers (`isSwiftShader`) keeping strictly at most 1 frame in flight with a post-fence breather so Chromium Viz commits screenshots cleanly even under heavy CPU contention without affecting hardware GPUs.
- **Sleek Tactical Military AAA HUD (`integration/army-aaa-hud.css`, `integration/army-aaa-hud.js`)**:
  - Dark frosted translucent panels (`backdrop-filter: blur(10px)` on GPU browsers; crisp `html[data-qa="1"]` software fallback for SwiftShader QA), olive-gold tactical accents, cinematic live-camera title screen (`title-screen`, `btn-start`), top-left operator card (`hud-rank`, `hud-hp` with delayed trail), custom dark tactical radar minimap (`hud-minimap`), collapsible Ops Drawer (`btn-menu`, `Esc`), persisted audio mute (`btn-audio-toggle`, `M`), collapsible `hud-quest`, `interior-banner`, `onomatopoeia-layer`, distance-clamped non-clipping NPC sprites, pulled-back camera, zero-drift mobile thumbstick (`touch-controls`, `touch-joystick`), and standardized `window.__GAME_QA__` bridge with prototype-key-safe `Map` lookups.
- **Boot & CI Hardening (`integration/army-real.js`, `integration/build.mjs`, `scripts/qa_browser.py`, `.github/workflows/stage-preview.yml`)**:
  - Bounded forest canvas speckle iterations in `army-real.js` (`LOW ? 600 : 2400` with area-matched scaling) for faster boot without visual loss.
  - Rewrote `scripts/qa_browser.py` for deterministic ~100s desktop + mobile real-browser verification with RGB stddev checks, HUD overlap detection, WASD + CDP touch zero-drift checks, prototype-key rejection, all 4 interior enter/exit checks, and audio persistence checks.

### Empirical Verification
- `node gameplay-tests/smoke.mjs`: **PASS** (exit `0`, all 20 pure suites green including 135 incident assertions, 32 wardrobe checks, 48 NPC lines, 38 caption layout checks).
- Dual-template `_site` build + `node --check` on every staged JS module:
  - Local `/home/antigravity/yj-yu/world-rpg-template` HEAD: **PASS** (`27 buildings, 25921 terrain samples`).
  - Pinned CI SHA `0aebf794102e2a358e3320d9f48f64188c7e3ca5`: **PASS** (`27 buildings, 25921 terrain samples`).
- `timeout 180 python3 -u scripts/qa_browser.py _site .qa-screenshots`: **PASS** (exit `0` in `97.8s`, `0` console/page/HTTP errors):
  - Desktop `1280×720`: `drawCalls: 89`, `triangles: 323584`, `pbrRealistic: true`, `celShaded: false`, `toneMapping: "ACESFilmic"`, `riggedAvatarCount: 2`, `minimap_std: 24.97`, WASD `9.78m` with `0.0m` drift, all 4 interiors enter/exit PASS, Ops drawer & `Esc` PASS, audio mute reload persistence & `M` hotkey PASS, suspended `AudioContext.resume()` rejection guard PASS (`resumeCalls: 5`, `unhandled: 0`), 0 HUD overlaps.
  - Mobile `390×844` (`has_touch=True, is_mobile=True, dpr=2`): `drawCalls: 57`, `triangles: 297196`, `pbrRealistic: true`, `celShaded: false`, `riggedAvatarCount: 2`, CDP touch drag `4.33m` with `0.0m` drift, 0 HUD overlaps, 0 horizontal overflow.
  - All 6 screenshots visually audited (`01-title-desktop.png`..`06-gameplay-mobile.png`, RGB stddev `31.2`–`47.8`, center stddev `22.95`–`49.64`): confirmed unobstructed elevated panoramic title view over 제404 생활대대, Photorealistic PBR 3D lighting/shadows/water/interiors, rigged Quaternius GLB combat-uniform soldier, and sleek zero-overlap desktop & mobile tactical HUD.
- **Iteration 2 Hardening**: Wrapped all `AudioContext.resume()` calls (`army-aaa-hud.js`, `army-routine.js`, `army-rollcall.js`) in `Promise.resolve(...).catch(() => {})` with automated QA regression check; elevated title orbit camera above tree canopies; guarded `ROUTINE_KEY` JSON parsing; hoisted `waterSkyTint` out of `K.onFrame` in `army-pbr.js`; cleaned unused imports in `qa_browser.py`.

---

## Day 1 (2026-12-05 PST) — [RETIRED] Milestone M1: 3D Cartoon Cel-Shaded Experiment
### Summary
*(Retired in Priority #0 in favor of restoring the full realistic `97f494e` 제404 생활대대 world and upgrading it to Photorealistic PBR 3D.)*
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
