# ARMY RPG | 군대 RPG — 제404 생활대대 (404th Life Battalion)

ETAVERSE 마을 카테고리의 독립 **실사 PBR 3D 오픈월드 병영 라이프 & 코미디 RPG**입니다. 완전히 가상의 **제404 생활대대**와 주변 마을, 겨울 산, 호수, 강을 리깅된 Quaternius GLB 전투복 아바타로 탐험하며 4개 실내 공간(생활관·PX·병영식당·체력단련실), 4개 병영 이야기, 풋살, 제설, 점호, 6개 생활 이벤트를 즐길 수 있습니다. 실존 부대 재현이나 전투 게임이 아닙니다.

An independent **Photorealistic PBR 3D Open-World Military Life Comedy RPG** set in the completely fictional **404th Life Battalion (제404 생활대대)**, surrounded by a rural village, mountains, reservoir lake, and river. Explore with rigged Quaternius GLB skeletal soldier avatars across 27 buildings, 4 walkable interiors (Barracks, PX, Dining Hall, Fitness Gym), 4 playable story arcs, futsal, snow clearing, roll call, and 6 barracks-life errands. Non-combat, original fictional ensemble comedy.

## Key Features / 주요 특징
- **Photorealistic PBR 3D Wave 1 (`integration/army-pbr.js`)**: `THREE.ACESFilmicToneMapping`, calibrated sRGB lighting, `2048×2048` (`1024×1024` on mobile/QA) texel-snapped `PCFSoftShadowMap`, procedural `PMREMGenerator` environment reflections, `MeshStandardMaterial` / `MeshPhysicalMaterial` tuning across terrain/buildings/water/interiors/soldiers (ZERO cel-shading, ZERO cartoon outlines).
- **Rigged Quaternius GLB Human Avatars (`integration/avatar/`, `integration/army-avatar.js`)**: Skeletal animated soldier avatars with 8 everyday fictional uniform presets and procedural camo shading (`?avatar=classic` fallback preserved).
- **Sleek Tactical Military AAA HUD (`integration/army-aaa-hud.css`, `integration/army-aaa-hud.js`)**: Dark frosted tactical panels with olive-gold accents, live-camera cinematic title screen, top-left operator card (`HP`, `기력`, rank/D-Day, elevation), custom dark tactical radar minimap, collapsible Ops Drawer (`Esc`), persisted audio mute (`M`), collapsible mission tracker, interior location banner, distance-clamped NPC labels, and zero-drift mobile thumbstick & action cluster.
- **Preserved Full 제404 생활대대 World**: 27 buildings, 25,921 terrain height samples, 4 walkable interiors (`barracks`, `px`, `canteen`, `gym`), 4 story arcs (16 stages, 230 XP), 12 collectible relics, 6 barracks-life errands, futsal, gym symbol puzzles, winter snow clearing, roll call, and photo gallery.

## Build & Verification / 빌드 및 검증
```bash
# 1. Pure gameplay, geometry, NPC & save smoke tests
node gameplay-tests/smoke.mjs

# 2. Stage _site/ against world-rpg-template (pinned CI SHA: 0aebf794102e2a358e3320d9f48f64188c7e3ca5)
node integration/build.mjs ../world-rpg-template _site
find _site -maxdepth 1 -name '*.js' -print0 | xargs -0 -n1 node --check

# 3. Real-browser Chromium SwiftShader desktop + mobile visual QA
python3 scripts/qa_browser.py _site .qa-screenshots
```

**Status:** Priority #0 Photorealistic PBR 3D Recovery & Sleek Tactical AAA HUD verified locally on desktop (`1280×720`) and mobile (`390×844`). [Play preview](https://yj-yu.github.io/army-rpg/) · See [ROADMAP.md](ROADMAP.md), [DEVLOG.md](DEVLOG.md), [HANDOFF.md](HANDOFF.md), and [ACTIVE-WORK.md](ACTIVE-WORK.md).
