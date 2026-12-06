# 군대 RPG: 제404 병맛생활대대 | ARMY RPG

**3D 카툰 오픈존 코믹 액션 RPG** — 완전히 가상의 **제404 병맛생활대대 (404th Comedy Battalion)**를 무대로 한 3D 셀셰이딩 생활 코미디 액션 RPG입니다. 실존 부대나 군사 시설을 재현하지 않는 100% 창작 코미디 세계관입니다.

> A fictional 3D cartoon cel-shaded open-zone military life comedy action RPG set in the imaginary **404th Comedy Battalion**. Original characters, witty situational humor, verified CC0 & original 3D assets, and zero real-world military replication.

- **Live Preview (GitHub Pages)**: [https://yj-yu.github.io/army-rpg/](https://yj-yu.github.io/army-rpg/) *(requires CI push to `main`)*
- **Roadmap & Devlog**: [ROADMAP.md](ROADMAP.md) · [DEVLOG.md](DEVLOG.md) · [HANDOFF.md](HANDOFF.md)

## Features (Day 1 Vertical Slice)
- **Comic Cel-Shading 3D + Bold Ink Outlines**: 4-band `MeshToonMaterial` with cartoon rim highlight, subtle Ben-Day shadow halftone dots, and distance-clamped inverted-hull ink outlines across all characters, landmarks, and toon-restyled CC0/original GLBs.
- **Dense Cartoon Battalion Open-Zone (~180×180m)**: 7 canonical zones — 연병장 (`parade_ground`), 생활관 (`barracks`), PX 황금마차 (`px`), 병영식당 (`canteen`), 행정반 (`hq`), 제설구역 (`snow_yard`), 위병소 (`guard_post`) + 짬타이거 쉼터.
- **Expressive Cartoon Cast**: Oversized-head procedural soldier rigs with 6 dynamic canvas expressions (`neutral`, `angry`, `shocked`, `smug`, `sweat`, `dizzy`) — **행보관**, **김말년**, **최초심**, **이냉동 (PX)**, **오셰프**, and animated toon-outlined **짬타이거 (`cat.glb`)**.
- **Comic Action Juice & Procedural Web Audio**: 60ms hitstop, trauma camera shake, floating 3D-projected Korean comic onomatopoeia (`"충성!"`, `"퍽!"`, `"각 잡혔다!"`), expanding shockwaves, and procedural Barracks March BGM + comedy SFX (`M` mute toggle).
- **Desktop & Mobile Ready**:
  - **Desktop**: `WASD` / Arrows move, `Shift` sprint, `Space` jump, `J` / Left Click salute-bonk, `K` / Right Click `"충성!"` shout shockwave, `E` interact, Mouse drag camera orbit, `M` mute, `Esc` menu/quick-warp.
  - **Mobile**: Responsive virtual joystick (zero drift) + thumb-friendly comic action buttons (`충성!`, `퍽!`, `대화`, `점프`).

## Development & Verification
```bash
npm install
npm run dev        # Local dev server
npm run typecheck  # Strict TypeScript check
npm test           # Vitest unit tests
npm run build      # Static production build into dist/ (base: './')
npm run qa:browser # Real-browser WebGL2 desktop (1280x720) + mobile (390x844) QA
```

## Asset Attribution & Safety
- **CC0-1.0 GLB Assets** (`public/models/cc0/lib/`, manifest in `public/models/asset-import.json`):
  - `cat.glb` — Quaternius (Animated Animals)
  - `bed_bunk.glb`, `desk.glb`, `bookcase.glb` — Kenney (Furniture Kit)
  - `bench_park.glb`, `chair_wood.glb` — Kay Lousberg / KayKit
- **Original Procedural GLB Assets** (`public/models/original/`, manifest in `public/models/original/manifest.json`):
  - `olive_locker.glb`, `olive_container.glb`, `fitness_pullup.glb`, `fitness_parallel.glb`, `fitness_bench.glb`
- **Audio & Textures**: 100% procedurally generated via Web Audio API and HTML5 Canvas (zero external CDN or copyrighted media).
