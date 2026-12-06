# 군대 RPG (`army-rpg`) — 7-Day Roadmap

**제404 병맛생활대대 (404th Comedy Battalion)** — 3D 카툰 오픈존 코믹 액션 RPG

## Day 1 (M1) — Cel-Shaded 3D Cartoon Foundation ✅ COMPLETED
- Standalone **Vite 6 + TypeScript 5 + Three.js ESM + Vitest** build (`base: './'`, `dist/`, offline-deterministic, zero CDN dependencies).
- Preserved verified CC0 & original GLB assets (`cat.glb`, `bed_bunk.glb`, `bench_park.glb`, `desk.glb`, `chair_wood.glb`, `bookcase.glb`, `olive_locker.glb`, `olive_container.glb`, `fitness_*.glb`) + license manifests under `public/models/`.
- 4-band cel-shading (`MeshToonMaterial` + rim light + subtle Ben-Day shadow halftone) + distance-clamped inverted-hull bold ink outlines (`OutlineHelper` + `applyComicStyleToGLB`).
- Dense ~180×180m cel-shaded open-zone camp (`parade_ground`, `barracks`, `px`, `canteen`, `hq`, `snow_yard`, `guard_post` + `짬타이거 쉼터`) with bold Korean comic signage.
- Chunky cartoon soldier rigs + 6-expression procedural canvas faces (`neutral`, `angry`, `shocked`, `smug`, `sweat`, `dizzy`) + cast (**행보관**, **김말년**, **최초심**, **이냉동**, **오셰프**, **짬타이거**).
- Snappy desktop + mobile controls (`maxTouchPoints > 0 || (pointer: coarse) || width <= 900`, zero-drift joystick), 60ms hitstop, trauma camera shake, 3D-projected Korean comic onomatopoeia (`"충성!"`, `"퍽!"`), autoplay-safe procedural Web Audio BGM & SFX, and `window.__GAME_QA__` contract.
- Modernized `.github/workflows/stage-preview.yml` (Node 22, `ubuntu-24.04`, `dist/` GitHub Pages deploy).

## Day 2 (M2) — Slapstick Physics, Manga Cutscene Director & 5-Tier Rank System
- Parabolic knockback arcs, spin-tumble ragdoll-lite, ground/wall bounce, 행보관 megaphone shockwave pushback.
- `ComicCutscene` Director: extreme close-up Dutch-tilt camera snap, animated Canvas 2D manga speedlines, angled ink panels, typewriter blips, advance/skip (`intro_recruit`, `haengbogwan_entry`, `locker_inspect`, `rank_malnyeon`).
- Full 5-tier rank progression (`신병 → 이등병 → 일병 → 상병 → 말년병장`) + 이등병 관등성명 QTE + versioned `localStorage` save (`army.comedy.v1`).

## Day 3 (M3) — Signature Mini-Games Wave 1
- **관물대 각 잡기 (`locker_folding`)**: precision blanket/locker alignment, live `90.0° 칼각` judge, 행보관 magnifying-glass inspection cutscene, S/A/B/F grades.
- **무한 제설작전 (`endless_snow`)**: active 3D shovel/넉가래 combos, escalating blizzard waves, hilarious upgrades, rolling snowballs, "99% 완료 → 폭설" twist.

## Day 4 (M4) — Signature Mini-Games Wave 2
- **PX 마감 30초 러시 (`px_rush`)**: 30s 3D dash grabbing 냉동/맛스타/건빵/슈넬치킨 combos while dodging patrolling seniors/행보관 to the closing shutter.
- **불침번 간부/유령 회피 (`night_guard`)**: darkened barracks stealth, flashlight beam cones, 당직사관 & hilarious barracks ghosts.

## Day 5 (M5) — 행보관 Boss Showdown & 말년병장 무적/은신 Mode
- Multi-phase comedic **행보관 (`haengbogwan`)** boss encounter with megaphone shockwaves, 관등성명 counter QTE, and 짬타이거 snack distraction.
- Unlockable **말년병장 무적/은신 모드** (golden aura, officer stealth, falling-leaf dodge gag) + 전투식량/군대리아 buff crafting & open-zone quest chain.

## Day 6 (M6) — Full 4-Track Audio, Visual Atmosphere & Mobile Polish Blitz
- Full 4-track procedural BGM sequencer (Barracks March, PX Rush Turbo, Night Guard Spooky-Comic, Boss Brass) + expanded comedy SFX palette.
- Interior/lighting polish, draw-call optimization, and mobile ergonomics pass.

## Day 7 (M7) — Full E2E Certification, Adversarial Hardening & Release
- Pass 100% opaque-box Tiers 1–4 E2E + Tier 5 white-box adversarial hardening, final visual screenshot certification, docs finalization, and GitHub Pages release.
