# ARMY RPG implementation plan — Ralph loop

Baseline: `0a5be9a2bf82c4f79eac6e2e1007ddcc2798a98a`; successful workflow [47478500324](https://github.com/yj-yu/army-rpg/actions/runs/47478500324). Prior incident and free-roam workflows also succeeded. Public live URL is not independently verified from the previous execution environment. Mark a task complete only with its actual acceptance evidence.

## Priority queue (one item per iteration)
- [x] R01 — PC/mobile regression coverage: reload restores story, exploration, incident and fitness saves; no duplicate XP/claims; real walking through a room exit. Add assertions and verify actual CI/Pages steps.
- [ ] R02 — Validate all six incident routes: each can spawn four reachable objects, accept near-only pickup, reject distant return, save/restore partial progress, finish once and replay without extra XP. Browser or deterministic plus targeted browser evidence.
- [ ] R03 — Character identity: original smooth head/hair variants and role-specific silhouettes; existing gait, jump and collisions stay unchanged; verify player and seven NPCs render on PC/mobile.
- [ ] R04 — Natural NPC animation: short safe walks and expressive idle gestures with no wall/water penetration; maintain dialogue and quest reachability, no teleport in camera view if feasible.
- [ ] R05 — RPG unified progress: display story, incident, fitness and exploration achievements in one clear HUD/journal; existing save keys migrate safely, no repeated reward duplication; give new players a short first objective.
- [ ] R06 — Actual movement-based minigame: a fictional futsal dribble/goal game with touch and keyboard, visible ball, scoring, restart and saved personal best. Non-combat; no forced exercise.
- [ ] R07 — Friendly NPC relationship and original recurring dialogue choices, with distinct roles and non-punitive progress; save across reload, new content unlocked by interactions.
- [ ] R08 — Detailed civilian village/living-quarter exterior geometry: door frames, modeled window reveals, eaves, material variation and weathering; preserve collision and entrances. Capture before/after PC and mobile images; no claim of photographic realism without review.
- [ ] R09 — Lake/river/forest art pass: varied shoreline vegetation, gentle water reflection/highlight, no obstruction of walkable quest points; tiered cost; review screenshots.
- [ ] R10 — Add one original walkable communal interior (laundry, library or lounge) with detailed custom furniture, lighting, interactable activity and real doorway tests.
- [ ] R11 — Rotating in-game-time community events and meaningful repeatable rewards without streak penalties; validate deterministic schedule and one-time claims.
- [ ] R12 — Inventory/crafting/snack interactions: benign original items, resource conservation and saved ownership; no real money.
- [ ] R13 — Shared engine compatible social/coop prototype only if supported backend and permission exist; verify join/leave/reconnect. Do not fake multiplayer.
- [ ] R14 — Release review: high/mid/low graphics, actual mobile input and regression, public Pages reachability if accessible, hub entry verification. Record objective limitations and remaining visual/gameplay targets.

## Iteration record
- R00: created persistent acceptance-driven queue and agent prompt; confirmed baseline Actions successful. No game runtime changed in this setup commit.
- R01 candidate: added physical barracks exit on keyboard and CDP touch, actual browser reload with four saved-state comparisons, incident replay/no extra XP and relic no duplicate reward. Existing tests retained. Pending new CI/Pages evidence; do not mark complete yet. Next iteration verifies the candidate, repairs failure if any, then proceeds to R02.

- R01 verified: actual PC/mobile and deploy jobs succeeded in 47479963127 at bdba6157. User reported insufficient fun, so prioritize R06 ahead of R02–R05. R06 candidate: visible ball, player-driven dribble, E/touch kick, moving practice goalkeeper, goal/outcome physics, five attempts, personal best, goal/net model; 24 pure checks passed; PC/mobile candidate CI pending. Do not mark R06 complete yet.

- R06 gate: `731f6238` [47481683145](https://github.com/yj-yu/army-rpg/actions/runs/47481683145) passed actual desktop/mobile and Pages logs. Acceptance remains open: test-only candidate `5d2966bf` adds physical input dribble, earned positive record, restart and actual reload comparison. Syntax compiled; [47487238977](https://github.com/yj-yu/army-rpg/actions/runs/47487238977) in progress, no completion check until real results and screenshot review. Upstream RIG-005 browser installation failed; no avatar propagation.


## R06 mobile input repair candidate (2026-12-05)
Run [47487238977](https://github.com/yj-yu/army-rpg/actions/runs/47487238977) on `5d2966bf`: pure tests, build, syntax and desktop physical dribble/positive record/restart/reload passed; mobile dribble wait timed out at smoke.cjs:26–27; preview failed and deploy skipped. Last successful Pages remains `731f6238bd471f5744084d250c7ae68ca3b19a49` (47481683145). Main baseline `7e24f1cf` is docs-only. Reproduced the HUD intercepting the right joystick touch in an isolated Chromium DOM fixture at 390×844; not a full game replay. Moved pitch HUD above touch controls (184px bottom vs 92px), made only its buttons pointer targets, added actual browser hit-target and bounds assertions plus failure diagnostics without weakening the dribble/score/reload tests. Fixture hit-test passed at 390×844, 320×568 and 844×390; both JS files parsed. Full game candidate CI and actual screenshot review pending. R06 stays unchecked; no new features. RIG upstream requires explicit avatar visual/compatibility evidence before copy. No other repositories modified.
