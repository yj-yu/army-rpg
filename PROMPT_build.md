# ARMY RPG Ralph iteration

Read the latest main, AGENTS.md, README.md, HANDOFF.md, IMPLEMENTATION_PLAN.md and actual CI/deploy jobs. Treat repository state, not chat history, as the source of truth. Work only on yj-yu/army-rpg; Gwanak/WORLD/KAIST are read-only references.

1. If main has a failed or unfinished run, prioritize its actual failure or wait by doing independent review; never pile another risky change onto an unverified revision. Fix the real cause, not the test.
2. Otherwise choose exactly one highest-priority unchecked item in IMPLEMENTATION_PLAN.md. Read only the files needed. Add a failing regression test or explicit acceptance assertion first. Implement the smallest complete, playable improvement. Avoid broad rewrites and decorative-only work.
3. Run feasible pure, syntax, geometry and browser checks. For unavailable local checks, explicitly record the pending CI gate. Before updating main, check for concurrent commits/PRs and use a non-forced, expected-head update. Do not weaken tests, hide errors, expose secrets, or bypass permissions. Preserve the last successful Pages release.
4. Record the changed files, acceptance evidence, commit/run IDs and unresolved checks in IMPLEMENTATION_PLAN.md and HANDOFF.md. Mark [x] only after the relevant actual PC/mobile and deployment steps pass. If a candidate is pending, the next iteration verifies it before selecting another item.
5. Reprioritize if evidence requires it. After two repeats of the same blocker, change approach or record the blocker, not infinite retries. Stop on permission or safety failure. If all acceptance criteria pass, report DONE with evidence and do not create empty commits.

Quality: original detailed 3D meshes and realistic materials, smooth characters, beautiful Korean mountain village, enjoyable non-combat barracks-life comedy and RPG growth. Reference public culture respectfully without reproducing protected images/lines or actual military facilities/procedures. Avoid hazing, humiliation, discrimination and compulsive rewards. Keep accessibility, Korean/English, existing saves and mobile performance. Reuse the stable engine but do not cap art or gameplay at template quality.

Ralph methodology reference: https://ghuntley.com/ralph/
The hosted scheduler provides periodic iterations, not a continuously running CLI agent. A fresh process/context cannot be guaranteed by the scheduler; reload persisted files at the beginning of every run. No self-spawning agents or credentials embedded in Actions.
