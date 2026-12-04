# ARMY RPG handoff
2026-12-05: Imported content.json and stories.json from yj-yu/world-rpg-template (content blob 5c9ad70542af5d5a74e79f8b3366ad3950a2658c, story blob d548d2fb50e442c2383ae56d2e4c61eb148e0311). 15 zones, 8 NPCs, 16 standalone quest seeds, 4 story arcs with 16 stages, 6 ambient events. JSON parsed and stage NPC/zone references checked. No runtime, rendered scene, playtest or Pages deployment yet. Keep source links, original dialogue and fictional geography. Next: independent 3D runtime and verified mobile/desktop gameplay; register as explicitly fictional development project, not a verified real place.

## 2026-12-05 copy-first integration candidate
Pinned WORLD template 0aebf794102e2a358e3320d9f48f64188c7e3ca5. New staging assembler copies existing world, player, joystick, sky, clock, weather, nature, lamps, minimap and place UI; no replacement renderer. Fictional map conversion checked in JavaScript: 7 building footprints, 8 areas and 25,921 finite terrain samples. Existing CC0 cat and bench wired to loader; actual rendering and desktop/mobile browser tests pending Actions. No live deployment yet. Interiors, quests, vehicles and multiplayer remain unconnected; do not promote to hub play button yet. Existing upstream general code redistribution terms require review before a public release. See scenery/REUSE.md. No fabricated OSM or survey data.

## CI repair
Run 47376543840 failed before assembly: three culture glossary source IDs missing from content.json. Added official law references, verified glossary/NPC/zone references; title patch now targets distinct title and loading header anchors. New Actions result pending. No test removed and no Pages claim.

## Army life candidate
Stage run 47379028381 passed build, PC/mobile movement and asset smoke tests. Added shared KRPG character/clock/action-card integration for seven human NPCs and the CC0 camp cat, period-based relocation, near-NPC dialogue and source-linked culture journal. Relocation is not continuous pathfinding; cat remains at lake. Extended desktop/mobile QA; new browser run pending. Interiors, quests, vehicles and multiplayer remain unconnected.
