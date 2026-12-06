# ACTIVE WORK — ARMY RPG (`군대 RPG: 제404 병맛생활대대`)

- **Current Milestone**: Day 1 (M1) — 3D Cartoon Open-Zone Comic Action RPG Foundation **HARDENED (Iteration 2) & BROWSER-VERIFIED** (merged to main; foundation gate only).
- **Verified Checks (Iteration 2)**:
  - `npm run typecheck` (`tsc --noEmit`): PASS (0 errors)
  - `npm test` (`vitest run`): PASS (4 suites, 18/18 unit tests — including zone prototype-safety, outline add/remove, VFX caps/caching, SoundEngine clamp/unlock/buffer cache, and dual-finger joystick guard)
  - `npm run build` (`vite build`, `base: './'`, `dist/`): PASS
  - `python3 scripts/qa_browser.py` (Playwright SwiftShader WebGL2 under `/army-rpg/?qa=1`, desktop `1280×720` + mobile `390×844`): PASS (`0` console/page/network errors, `268` active ink outlines returning to exact baseline after dust expiry, `0.0` desktop & mobile post-release drift, updated screenshots visually inspected via `view_file`).
- **Next Action**: P0 release parity and legacy browser gate; new standalone features are staged separately, not promoted until parity is proven.
- **Boundaries**: `/home/antigravity/yj-yu/world-rpg-template` and `/home/antigravity/yj-yu/wild-rpg` remain strictly untouched; all CC0/original asset manifests preserved under `public/models/`.


## R04 / P0 cook desktop regression repair candidate — 2026-12-06 KST
- Baseline game/main `2c5b61a751fa0b321abb9952b2e33651a693f429`, [47636782257](https://github.com/yj-yu/army-rpg/actions/runs/47636782257): actual legacy-build and mobile 146041771355 passed; mobile cook live role/approach/resume and 376.40m synthetic-weather round trip passed. Desktop 146041771318 passed prior tests through clerk role, then timed out at integration/smoke.cjs:483 waiting 45s for cook's stationary rendered Interact clip. Package/deploy skipped. Last successful Pages `65df0ccabe46bbd8f3df46c074774b662679d77e`, run 47631045554; do not treat the candidate as released.
- Candidate: reuse existing bounded swept-step wall-time recovery for nearby role local loops (not far/non-role actors); preserve original speed at normal frame rate and all browser assertions/time limits. At 1fps the old .1s cap can miss the 45s role window after a 2.2m outbound/return loop; actual extracted helper simulation reproduces and repairs this timing risk (115 preflight assertions, runtime/browser JS syntax parsed). Not proof this was the exact desktop failure; add actual actor/clip/position/FPS diagnostics and screenshot on timeout, then rethrow. No assertion weakened.
- Next one task: verify exact candidate build + both viewport jobs, inspect desktop cook clip and timeout state if needed, then Pages. R04 stays unchecked. No content expansion, engine/save/hub/other repo/schedule changes. Local GitHub clone DNS failure, no local full browser or artifact visual inspection. Independent live Pages/hub and physical device/coop remain unverified. If failure recurs, use new diagnostic evidence rather than increasing timeout.
