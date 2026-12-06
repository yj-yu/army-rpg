# ACTIVE WORK — ARMY RPG (`군대 RPG: 제404 병맛생활대대`)

- **Current Milestone**: Day 1 (M1) — 3D Cartoon Open-Zone Comic Action RPG Foundation **HARDENED (Iteration 2) & BROWSER-VERIFIED** (uncommitted working tree ready for Iteration 2 Verification Wave & commit).
- **Verified Checks (Iteration 2)**:
  - `npm run typecheck` (`tsc --noEmit`): PASS (0 errors)
  - `npm test` (`vitest run`): PASS (4 suites, 18/18 unit tests — including zone prototype-safety, outline add/remove, VFX caps/caching, SoundEngine clamp/unlock/buffer cache, and dual-finger joystick guard)
  - `npm run build` (`vite build`, `base: './'`, `dist/`): PASS
  - `python3 scripts/qa_browser.py` (Playwright SwiftShader WebGL2 under `/army-rpg/?qa=1`, desktop `1280×720` + mobile `390×844`): PASS (`0` console/page/network errors, `268` active ink outlines returning to exact baseline after dust expiry, `0.0` desktop & mobile post-release drift, updated screenshots visually inspected via `view_file`).
- **Next Action (Day 2 / M2)**: Implement `SlapstickPhysics` (parabolic knockback arcs, tumble spin, megaphone shockwave pushback), `ComicCutscene` Director (Dutch-tilt close-up, Canvas 2D manga speedlines, angled ink panels, `intro_recruit`/`haengbogwan_entry`/`locker_inspect`/`rank_malnyeon`), 5-tier `RankProgression` (`신병 → 말년병장`), and versioned save system (`army.comedy.v1`).
- **Boundaries**: `/home/antigravity/yj-yu/world-rpg-template` and `/home/antigravity/yj-yu/wild-rpg` remain strictly untouched; all CC0/original asset manifests preserved under `public/models/`.
