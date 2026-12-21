# Character editor

브라우저에서 pixelfx 관절 캐릭터를 편집하는 도구입니다. 구조와 사용법은 README.md를 보세요.

- 편집 동작은 `app.js`, 화면은 `index.html`, 엔진 원본은 `src/rig.js`(pixelfx 수정본)입니다.
- `src/`를 고치면 `npm i && npm run build`로 `rig.bundle.js`를 다시 만듭니다.
- pixelfx 스킬은 `.claude/skills/pixelfx/SKILL.md`에 있습니다. 이펙트·스프라이트 작업이 필요하면 그 스킬을 따르세요. 스킬이 쓰는 도구(`tools/render.mjs`)는 이 저장소에 없으므로, 필요할 때 스킬 안내대로 `git clone https://github.com/patch-gg/pixelfx`로 받아 쓰세요.
