# 공용 캐릭터 묶음 사본 / Shared character kit copy

- 원본 / Source: yj-yu/univ-rpg-template @ 8ca2254d4f9887eae423183192f448e67bed2a7c (campus-avatar.js, campus-style.js, avatar-assets/)
- 공통 수정은 검증된 원본에서 복사한다. / Copy shared fixes from a verified source.
- 2026-12-09: `campus-avatar.js` copied verbatim from WILD `cc591fa2273b99295cc29a1b55f3c60737e32afe` (blob `353acb2291dfd6b7162a826c0a8c3755b3ee66d1`), whose previous blob matched ARMY exactly. WILD browser/Pages run 48114744712 succeeded. Only crowd loading cooldown and late-attach/frame lifecycle guards differ from the previous kit; MMU 8edd23a5 is the upstream fix. ARMY clothing settings, assets and template pin remain unchanged.
- 이 세계의 옷차림, 소품, NPC 모습은 이 폴더 밖의 설정 파일이 SCHOOL.avatar, SCHOOL.style 고리로 넣는다. / World-specific outfits come from the config file outside this folder via SCHOOL.avatar and SCHOOL.style.
- 모델: Quaternius Ultimate Modular Men/Women (CC0, avatar-assets/LICENSE-Quaternius.txt). 로더: three.js r160 GLTFLoader (MIT, avatar-assets/LICENSE-THREE.txt).
