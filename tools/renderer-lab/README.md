# ARMY renderer lab / 렌더러 실험판

User approved major renderer/engine changes, with existing game behavior and browser access preserved. This is a separate opt-in prototype, not the default release. The prior full desktop/mobile QA retry is in progress at creation time. No replacement renderer, GPU benchmark, frame-rate claim, or visual acceptance yet.

## First experiment: chunked forest rendering
Current flora uses one large instanced mesh per species. That means a mesh spanning the entire map cannot be culled effectively at the region level. This experiment partitions identical tree instances into deterministic 128m cells, computes their per-batch bounding boxes and spheres, and enables frustum culling. Near high-tier chunks cast shadows with distance hysteresis; other trees remain present and visible when in the frustum. Medium/high uses existing bark texture as an extra bump map. Low remains without bark bump. No tree position, geometry species allocation, gameplay collisions, map or save changes. More draw calls may offset culling gains; compare before promoting.

## Run locally on a disposable staged game
Use the normal build against the pinned WORLD template; never point the experiment at a public release directory. Requires Node 20+.

    node tools/renderer-lab/test.mjs
    node integration/build.mjs /path/to/pinned/world-rpg-template _site_lab
    node tools/renderer-lab/stage.mjs _site_lab
    python -m http.server 8765 --directory _site_lab

Compare /index.html?gfx=high with /index-renderer-lab.html?gfx=high on the same local server, then low/mid and mobile. Normal index and source flora unchanged. Do not publish the experimental build directory. Read window.ArmyFlora.lab for tree, chunk and shadow instance counts; use window.__g.renderer.info.render and browser performance tooling for actual triangles, draw calls and frame time. Compare same camera position, direction, game time/weather and device, record p50/p95 frame time and visual captures near forest, village and lakeside. Check shadow transitions, sky/ground shaders, avatar, room entry and old saves. Require original full regression as well. If no measured improvement, do not adopt. V8 preflight executed 43902 assertions on synthetic trees and actual source patch anchors/syntax, not a GPU or browser benchmark. Synthetic example: 14630 trees, 224 chunks; 889 trees in 180m cell-distance region; not a measured game scene.

## Next experiments (not implemented)
1. Improved PBR exterior materials and contact shading; use photos with permission for surfaces, original props and vegetation.
2. Near/far geometry LOD and visible streaming, measured on actual devices; maintain deterministic sites.
3. Compare a modern WebGL/WebGPU renderer in a separate branch; only migrate after parity for keyboard/touch, saves, HUD, NPC and quests. Existing Three r160 addons and shaders are not automatically compatible with WebGPU. Keep stable fallback. Consider native engine only with a documented browser delivery plan.
4. Import future GPU-produced GLBs via asset-lab review. Test Gaussian splats as static visual background with separate collision meshes; do not treat them as a full game world. No generated evidence for real campus locations.
