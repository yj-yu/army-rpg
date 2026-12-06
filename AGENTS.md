# ARMY RPG agent guide
Read README.md and HANDOFF.md before changes. Fictional non-combat Korean military-life comedy; never reconstruct real military facility layouts, access/security procedures or operations. Original characters and episodes; link to cultural works without copying protected assets. Respect privacy and avoid humiliation, hazing or discrimination rewards. Keep Korean and English accessible, preserve save IDs, validate before main, no force push. Coordinate parallel work: content.json/stories.json and content/ (culture), map/ and scenery/ (environment), gameplay/ and gameplay-tests/ (play), integration and release (maintainer). Read the latest main before writes.

## Ralph development protocol
For scheduled or requested Ralph iterations, read PROMPT_build.md and IMPLEMENTATION_PLAN.md. Work on one testable item per loop; persist actual progress and blockers, verify previous candidate CI before marking complete. Keep all safety and collaboration constraints above.

- Branch and PR hygiene (owner rule 2026-12-06): delete a work branch from the remote as soon as it is in main, and close a PR as soon as it is applied or abandoned. Leave open-PR branches and branches another session is still using. Cloud sessions get HTTP 403 on branch deletion through the proxy; list such branches in `/mnt/project-files/branch-cleanup/pending.tsv` (repo, branch, SHA) and tell the owner.
- Keep handoff docs short for the next AI: remove finished tasks and move old logs to `docs/archive/` as you go; HANDOFF.md and ACTIVE-WORK.md hold only current state, rules and next steps.
