# 군대 RPG (`army-rpg`) — 7-Day Photorealistic PBR 3D Roadmap

**제404 생활대대 (404th Life Battalion)** — 실사 PBR 3D 오픈월드 병영 라이프 & 코미디 액션 RPG  
*(Photorealistic / Cinematic PBR 3D Open-World Military Comedy RPG — "Like a Dragon / 용과 같이" contrast: lush realistic 3D visuals + full-throttle Korean military comedy!)*

> **Art & Engine Lock**: **ZERO cel-shading, ZERO cartoon ink outlines, ZERO voxel/Minecraft cube characters.**  
> 100% lossless preservation of the rich pre-Day-1 `97f494e` 제404 생활대대 world (27 buildings, village, mountains, lake, river, futsal, gym, 4 walkable interiors, 4 story arcs, weather, snow clearing, flora, props, photo gallery, and rigged Quaternius GLB skeletal soldier avatars), upgraded continuously with Photorealistic PBR 3D rendering, Sleek Tactical Military AAA HUD, 100% enterable buildings, and signature Korean comedy mini-games.

---

## Priority #0 (P0) — 100% World Restoration, Photorealistic PBR Wave 1, Sleek AAA HUD & Fast Green CI ✅ VERIFIED
- **100% Lossless World Restoration**: Restored full `97f494e` world (`integration/build.mjs` staging `_site/` with 27 buildings, 25,921 terrain height samples, village, lake/river, 4 interiors, 4 stories, futsal, gym, snow, vehicles/props, and rigged Quaternius GLB soldier avatars); cleanly retired Day 1 cartoon voxel rewrite.
- **Photorealistic PBR Wave 1 (`integration/army-pbr.js`)**: `THREE.ACESFilmicToneMapping`, calibrated sRGB exposure (`~1.08`), `2048×2048` (`1024×1024` + `dpr=1` in QA/SwiftShader/mobile) texel-snapped player-following `PCFSoftShadowMap`, procedural `PMREMGenerator` sky/ground `scene.environment`, `MeshStandardMaterial`/`MeshPhysicalMaterial` upgrades across terrain/buildings/water/streetlamps/interiors (+ 2 secondary fill `PointLight`s per room)/rigged Quaternius GLB soldiers (preserving `army-camo-1`), and live non-hardcoded `auditMaterials()`.
- **Sleek Tactical Military AAA HUD (`integration/army-aaa-hud.css` + `integration/army-aaa-hud.js`)**: Dark frosted translucent panels (`backdrop-filter: blur`), olive-gold/amber tactical accents, cinematic live-camera title screen (`title-screen`, `btn-start`), top-left tactical operator card (`hud-rank`, `hud-hp` with delayed damage trail), custom dark tactical radar minimap (`hud-minimap`), collapsible Ops Drawer (`btn-menu`, `Esc`), persisted audio mute (`btn-audio-toggle`, `M`), collapsible quest tracker (`hud-quest`), `interior-banner`, `onomatopoeia-layer`, distance-clamped non-clipping NPC labels, bulletproof zero-drift mobile controls (`touch-controls`, `touch-joystick`), and standardized `window.__GAME_QA__` bridge.
- **Fast Deterministic Browser QA & Green Pages CI**: Rewrote `scripts/qa_browser.py` (~100s vs 30m legacy timeout) and updated `.github/workflows/stage-preview.yml` for reliable green GitHub Pages deployments.

## Day 2 (M2) — 100% Enterable PBR Interiors, Cutscenes, Slapstick, 5-Tier Rank, Zero-Flicker 92.8% Clean HUD & 6-Tab Online System Menu ✅ VERIFIED
- **ZERO Sealed Dummy Buildings (12/12 Enterable PBR Interiors, `integration/army-interiors.js`, `map/room.mjs`)**: Preserved & upgraded `barracks`, `px`, `canteen`, `gym` AND made all 8 remaining base & village buildings 100% enterable (`hq` 행정반, `guard_post` 위병소, `supply_shed` 보급·제설장비고, `washroom` 화장실·세면장, `ammo_depot` 탄약고/창고, `parade_podium` 연병장 단상, `village_shop` 마을 상점/면회실, `village_hall` 마을 회관) with pooled SwiftShader-friendly interior PBR lighting, custom props, and 5 rigged Quaternius GLB interior NPCs.
- **Like-a-Dragon Comedy Cutscenes & Slapstick Physics (`integration/army-cutscene.js`, `integration/army-slapstick.js`)**: Dramatic camera freeze-frame zoom/Dutch-tilt splashes (`intro_recruit`, `haengbogwan_entry`, `locker_inspect`, `rank_malnyeon`) with clean FOV/camera restore; finite-guarded parabolic knockbacks, capped wall/ground bounces, domino knockdowns, hitstop (`45–110ms`), trauma shake, PBR shockwave rings, and Korean impact callouts (`"충성!"`, `"퍽!"`, `"콰앙!"`, `"정신차려!"`).
- **5-Tier Rank Progression & 이등병 관등성명 QTE (`integration/army-rank.js`)**: `신병 → 이등병 → 일병 → 상병 → 말년병장` promotions with live insignia, perks, comedic 관등성명 QTE, and `army.comedy.v1` persistence (corrupt-JSON & `SecurityError` safe).
- **Zero-Flicker 92.8% Unobstructed 3-Element Live HUD & 6-Tab Online-Game System Menu (`integration/army-aaa-hud.js`, `integration/army-system-menu.js`, `integration/army-system-menu.css`)**: Dedicated flicker-free `<canvas id="army-tactical-radar">` (10-frame anti-flicker verified), hidden legacy `#mini`/`#hint`/`#gk-time` clutter, 92.8% clear 3D viewport, sleek `[1][2][3][4]` Quick-Slot Hotbar (`냉동만두`/`맛스타`/`건빵`/`전투식량`), and full 6-Tab Online System Menu (`캐릭터·이병 생활지표 / 가방 / 퀘스트·3D 목표 비컨 / 월드맵·빠른 이동 / 조작법 / 시스템 설정`).

## Day 3 (M3) — Signature Mini-Games Wave 1, Extreme Private Second Class (이병) Morning Routine (06:00~11:30) & Parade/Road PBR Upgrade
- **관물대 각 잡기 (`locker_folding`)** inside realistic 생활관: `06:00` 기상나팔 → `90.0° 칼각` blanket/locker precision folding → 아침 점호, 행보관 inspection reaction, S/A/B/F grades.
- **무한 제설작전 (`endless_snow`)** on 연병장 + 제설장비고 (`08:30` 오전 일과): active 3D shoveling combos, escalating realistic blizzard waves, upgrades (황금 넉가래, 눈송풍기, 말년 호출), rolling snowballs, and the classic "99% 완료 → 폭설" twist.
- **이병 Living Routine & PX Economy**: `07:00` 병영식당 배식 짬밥, real-time Senior Salute (`충성!`) & 눈치 reflex, living needs (`피로도/배고픔/눈치/군기`), PX 포인트/나라사랑카드 real shops, and multi-scale procedural PBR dirt/gravel/asphalt + crisp chalk/lane markings on parade ground & roads.

## Day 4 (M4) — Signature Mini-Games Wave 2, Afternoon/Evening/02:00 Guard Routine & Cinematic Lighting
- **PX 마감 30초 러시 (`px_rush`)** inside realistic PX (`12:00` 점심/PX 눈치싸움): 30s dash grabbing 냉동/맛스타/건빵/슈넬치킨 combos while dodging patrolling seniors/행보관 to the closing shutter.
- **불침번 간부/유령 회피 (`night_guard`)** at 위병소 & 생활관 복도 (`02:00` 새벽 불침번): dark realistic night lighting stealth comedy-horror with flashlight beam, 당직사관 reports, snoring 말년병장, 짬타이거 & hilarious barracks ghosts.
- **Afternoon/Evening Routine & Lighting**: `13:30` 체력단련/풋살, `17:30~21:00` 개인정비(공중전화/세면장 빨래/침상 정자세 TV), `21:30` 저녁 점호 관등성명 QTE, warmer golden-hour/night dynamic lighting, dodge-roll & impact sparks.

## Day 5 (M5) — 행보관 Boss Showdown, Full 말년병장 Rank-Shift Privileges & Complete 24h Military Life Loop
- Multi-phase comedic **행보관 (`haengbogwan`)** boss encounter with overhead HP bar (megaphone shockwaves, 관등성명 counter QTE, 짬타이거 assist).
- Unlockable **말년병장 무적/은신 모드** & full rank-driven NPC attitude shifts (`이병→일병→상병→말년병장`, bunk lounging, senior salutes, 행보관 avoidance), denser realistic base props, 전투식량/짬밥 buffs, and enhanced futsal, gym puzzles, village life & 4 preserved story arcs.

## Day 6 (M6) — Animated Reflective Water/Foliage/Bloom, Full 4-Track Procedural Web Audio BGM/SFX & Mobile Perfection
- Expanded procedural Web Audio engine building on `army-routine.js` PA/bugle audio with dynamic 4-track BGM + slapstick/cinematic/living-needs SFX (기상/취침나팔, stomach growl, heartbeat).
- Animated reflective water shader on lake/river, swaying foliage, dynamic ToD glowing windows/streetlamps + GPU-scaled subtle bloom, smooth GLB skeletal blending, draw-call optimization, and mobile UX polish.

## Day 7 (M7) — Full 4-Tier E2E Pass, Tier 5 Adversarial Hardening & Release Certification
- Pass 100% opaque-box Tiers 1–4 E2E (`comedy-rpg-e2e`) + Tier 5 white-box Challenger hardening, whole-project forensic audit, final visual screenshot certification, and live GitHub Pages release.
