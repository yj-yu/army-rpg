# ARMY RPG | 군대 RPG — 제404 생활대대 (404th Life Battalion)

ETAVERSE 마을 카테고리의 독립 **실사 PBR 3D 오픈월드 병영 라이프 & 코미디 RPG**입니다. 완전히 가상의 **제404 생활대대**와 주변 마을, 겨울 산, 호수, 강을 리깅된 Quaternius GLB 전투복 아바타로 탐험하며 **12개 전 건물·공간 100% 실내 진입**, 용과 같이 스타일 코믹 컷신, 물리 슬랩스틱, 5단계 계급 진급(`신병→말년병장`)·관등성명 QTE, 6-탭 온라인 게임 시스템 메뉴, 4개 병영 이야기, 풋살, 제설, 점호, 6개 생활 이벤트를 즐길 수 있습니다. 실존 부대 재현이나 전투 게임이 아닙니다.

An independent **Photorealistic PBR 3D Open-World Military Life Comedy RPG** set in the completely fictional **404th Life Battalion (제404 생활대대)**, surrounded by a rural village, mountains, reservoir lake, and river. Explore with rigged Quaternius GLB skeletal soldier avatars across 27 buildings, **all 12/12 enterable PBR interiors**, Like-a-Dragon comedy cutscenes, slapstick physics, 5-tier rank progression, a 6-tab Online-Game System Menu, 4 playable story arcs, futsal, snow clearing, roll call, and 6 barracks-life errands. Non-combat, original fictional ensemble comedy.

## Key Features / 주요 특징
- **Photorealistic PBR 3D (`integration/army-pbr.js`)**: `THREE.ACESFilmicToneMapping`, calibrated sRGB lighting, `2048×2048` (`1024×1024` on mobile/QA) texel-snapped `PCFSoftShadowMap`, procedural `PMREMGenerator` environment reflections, `MeshStandardMaterial` / `MeshPhysicalMaterial` tuning across terrain/buildings/water/interiors/soldiers (ZERO cel-shading, ZERO cartoon outlines).
- **12/12 Enterable PBR Interiors (`integration/army-interiors.js`, `map/room.mjs`)**: ZERO sealed dummy buildings — enter `barracks` (생활관), `px` (충성클럽), `canteen` (병영식당), `gym` (체력단련실), `hq` (행정반), `guard_post` (위병소), `supply_shed` (보급·제설장비고), `washroom` (화장실·세면장), `ammo_depot` (탄약고), `parade_podium` (연병장 단상), `village_shop` (마을 상점·면회실), and `village_hall` (마을 회관) with pooled interior lighting and rigged Quaternius GLB NPCs.
- **Like-a-Dragon Cutscenes, Slapstick Physics & 5-Tier Rank (`army-cutscene.js`, `army-slapstick.js`, `army-rank.js`)**: Dramatic freeze-frame boss splashes (`intro_recruit`, `haengbogwan_entry`, `locker_inspect`, `rank_malnyeon`), finite-guarded knockbacks/hitstop/Korean impact callouts (`"충성!"`, `"퍽!"`, `"콰앙!"`), `신병 → 이등병 → 일병 → 상병 → 말년병장` progression & 이등병 관등성명 QTE.
- **Zero-Flicker 92.8% Clean 3-Element Live HUD & 6-Tab Online-Game System Menu (`army-aaa-hud.js/.css`, `army-system-menu.js/.css`)**: Dedicated flicker-free `<canvas id="army-tactical-radar">` (legacy `#mini`/`#hint`/`#gk-time` hidden), slim top-left status, `[1][2][3][4]` Quick-Slot Hotbar, zero-drift mobile thumbstick & action cluster, and a full 6-Tab `[ESC]` Command System Menu (`캐릭터·이병 생활지표 / 가방 / 퀘스트·3D 목표 비컨 / 월드맵·빠른 이동 / 조작법 / 설정`).
- **Rigged Quaternius GLB Human Avatars & Preserved Full World**: Skeletal animated soldier avatars with live 3D costume/equipment presets, 27 buildings, 25,921 terrain height samples, 4 story arcs (16 stages, 230 XP), 12 collectible relics, 6 barracks-life errands, futsal, gym symbol puzzles, winter snow clearing, roll call, and photo gallery.

## Build & Verification / 빌드 및 검증
```bash
# 1. Pure gameplay, geometry, interior, rank, slapstick, menu & save smoke tests (25/25)
node gameplay-tests/smoke.mjs

# 2. Stage _site/ against world-rpg-template (pinned CI SHA: 0aebf794102e2a358e3320d9f48f64188c7e3ca5)
node integration/build.mjs ../world-rpg-template _site
find _site -maxdepth 1 -name '*.js' -print0 | xargs -0 -n1 node --check

# 3. Real-browser Chromium SwiftShader desktop + mobile visual & 10-frame anti-flicker QA
python3 scripts/qa_browser.py _site .qa-screenshots
```

**Status:** Day 2 (M2) verified (`25/25` unit tests, `qa_browser.py` desktop `1280×720` + mobile `390×844` with `92.8%` clear viewport & 10-frame anti-flicker PASS, `24/24` certified opaque-box M2 E2E PASS). [Play preview](https://yj-yu.github.io/army-rpg/) · See [ROADMAP.md](ROADMAP.md), [DEVLOG.md](DEVLOG.md), [HANDOFF.md](HANDOFF.md), and [ACTIVE-WORK.md](ACTIVE-WORK.md).
