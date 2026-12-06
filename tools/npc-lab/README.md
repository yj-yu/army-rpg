# NPC lab — camp cat pilot
The live social-exchange candidate is still running full browser QA (47596601986); no runtime or default release changes in this commit. Prior contextual NPC dialogue passed run 47592920290. This isolated development pilot provides bounded, deterministic local cat walking and rest, smooth facing, player proximity greeting with hysteresis, pause during dialogue/modal and far-distance suspension. It reuses the existing CC0 cat and normal NPC interaction, does not alter saves or quest state, does not claim skeletal animation or actual sleep pose. No terrain or actual cat position validation has yet been done in a browser.
    
    node tools/npc-lab/test.mjs
    node integration/build.mjs /path/to/pinned-template _site_npc_lab
    node tools/npc-lab/stage.mjs _site_npc_lab
    python -m http.server 8765 --directory _site_npc_lab

Open index-npc-lab.html, not the default index. Observe the actual lakeside cat walking, stopping when approached, responding to E/touch, resuming after the card closes and player moves away. Check all existing cat quest/incident interactions, camera visibility, actual ground height, no foot sliding/rotation error, and no overlap with nearby scenery or trees; current route check uses existing player collision and water query, not a separate cat rig collision system. Exposed K.armyCatLab.snapshot for measurements. Do not deploy the experimental directory. Promotion only after prior social gate is green and actual PC/mobile targeted + full regression. V8 preflight 4802 synthetic state assertions and classic runtime syntax compiled; Node tests, real browser and screenshots pending. No AI GPU model or other repo changes.
