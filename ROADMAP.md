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

## Day 2 (M2) — 100% Enterable PBR Interiors + Like-a-Dragon Cutscenes, Slapstick Physics & 5-Tier Rank
- **ZERO Sealed Dummy Buildings**: Keep & upgrade `barracks`, `px`, `canteen`, `gym` AND make **every remaining base & village building 100% enterable** (`hq` 행정반, `guard_post` 위병소, `supply_shed` 보급·제설장비고, `washroom` 화장실·세면장, `ammo_depot` 탄약고/창고, `parade_podium` 연병장 단상, `village_shop`, `village_hall`, etc.) with realistic PBR interiors, lighting, and NPCs.
- **Like-a-Dragon Comedy Cutscenes & Slapstick Physics**: Dramatic camera freeze-frame zoom/Dutch-tilt splashes (`intro_recruit`, `haengbogwan_entry`, `locker_inspect`, `rank_malnyeon`), parabolic knockback arcs, ragdoll/tumble comedy reactions, hitstop & camera punch.
- **5-Tier Rank Progression & 이등병 관등성명 QTE**: `신병 → 이등병 → 일병 → 상병 → 말년병장` promotions with insignia, perks, and comedic timing QTE.

## Day 3 (M3) — Signature Mini-Games Wave 1 (Inside Real Spaces)
- **관물대 각 잡기 (`locker_folding`)** inside realistic 생활관: `90.0° 칼각` blanket/locker precision folding, 행보관 magnifying inspection reaction, S/A/B/F grades.
- **무한 제설작전 (`endless_snow`)** on 연병장 + 제설장비고: active 3D shoveling combos, escalating realistic blizzard waves, upgrades (황금 넉가래, 눈송풍기, 말년 호출), rolling snowballs, and the classic "99% 완료 → 폭설" twist.

## Day 4 (M4) — Signature Mini-Games Wave 2 (Inside Real Spaces)
- **PX 마감 30초 러시 (`px_rush`)** inside realistic PX: 30s dash grabbing 냉동/맛스타/건빵/슈넬치킨 combos while dodging patrolling seniors/행보관 to the closing shutter.
- **불침번 간부/유령 회피 (`night_guard`)** at 위병소 & 생활관 복도: night lighting stealth comedy-horror with realistic flashlight cones, dodging 당직사관 & hilarious barracks ghosts.

## Day 5 (M5) — 행보관 Boss Showdown, 말년병장 무적/은신 Mode & Story/Activity Polish
- Multi-phase comedic **행보관 (`haengbogwan`)** boss encounter (megaphone shockwaves, 관등성명 counter QTE, 짬타이거 assist).
- Unlockable **말년병장 무적/은신 모드** + 전투식량/짬밥 buffs + enhanced futsal, gym puzzles, village life, and all 4 preserved story arcs.

## Day 6 (M6) — Full 4-Track Procedural Web Audio BGM/SFX, Cinematic PBR Atmosphere & Mobile Perfection
- Expanded procedural Web Audio engine building on `army-routine.js` PA/bugle audio with dynamic 4-track BGM + slapstick/cinematic SFX.
- Deepened PBR materials, dynamic golden-hour/dusk/night atmosphere, realistic precipitation, draw-call optimization, and mobile UX polish.

## Day 7 (M7) — Full 4-Tier E2E Pass, Tier 5 Adversarial Hardening & Release Certification
- Pass 100% opaque-box Tiers 1–4 E2E (`comedy-rpg-e2e`) + Tier 5 white-box Challenger hardening, whole-project forensic audit, final visual screenshot certification, and live GitHub Pages release.
