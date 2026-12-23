# Character editor

pixelfx의 관절 캐릭터를 점을 끌어서 편집하는 브라우저 도구입니다. 서버 없이 `index.html`만으로 동작합니다.

- 손·발·발끝·팔꿈치·무릎·골반·가슴·머리·무기 끝을 끌어서 자세를 만듭니다.
- 프레임을 추가해 동작을 만들고 재생, JSON/PNG로 내보내고, JSON을 붙여넣어 불러옵니다.
- 참고 이미지를 겹쳐 볼 수 있습니다(투명도, 크기, 위치).
- 예시: 달리기, 검 휘두르기, 창 휘두르기, 주먹 지르기.

## 열기

GitHub Pages로 올라가 있으면 휴대폰 브라우저에서 바로 열립니다.
`https://backiimu.github.io/Character_editor/`

로컬에서는 이 폴더에서 `python3 -m http.server 8000` 후 `http://localhost:8000`.

## 대검 도트 애니메이션

편집기 상단에서 **대검 끌며 달리기**를 누르면 검끝으로 바닥을 긁으며 달립니다. 재생 화면에서 검을 앞에 들고 달리는 동작과 2연격으로 바꿔 볼 수 있습니다.

![대검을 뒤로 끌며 달리기](examples/greatsword/greatsword-drag.gif)

[대검 예시와 사용법](examples/greatsword/README.md)에서 투명 PNG 시트와 프레임별 검끝 좌표를 확인할 수 있습니다.

## 양날창 도트 애니메이션

편집기 상단의 **양날창 실루엣** 또는 **양날창 컬러 모션**을 누르면 새 탭에서 달리기, 점프, 연속 공격을 재생합니다. 속도를 낮추거나 한 프레임씩 넘기며 동작을 비교할 수 있습니다.

![횡스크롤 양날창 달리기](examples/glaive/black-run.gif)

[예시 파일과 사용법](examples/glaive/README.md)에 투명 PNG 시트 규격, 공격 효과를 겹치는 방법, 소스에서 파일을 다시 만드는 명령을 정리했습니다.

## 임시 게임

`game/` 폴더에 이 에디터의 프리셋 모션으로 움직이는 횡스크롤 로그라이크 프로토타입(`game/game.html`)과 맵 시안(`map_mock.html`, `town_mock.html`)이 있습니다. 자세한 내용은 `game/README.md`를 보세요.

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 화면(HTML+CSS) |
| `app.js` | 편집기 동작(점 끌기, 프레임, 재생, 내보내기). **고칠 때 주로 여기** |
| `rig.bundle.js` | 캐릭터 관절/그리기 엔진(빌드 결과, 직접 고치지 않음) |
| `src/rig.js` | 엔진 원본(굵기, 팔꿈치·무릎·발끝 조정, 바닥 잘라내기 제거를 추가한 pixelfx 수정본) |

엔진(`src/`)을 고쳤다면 `npm i && npm run build`로 `rig.bundle.js`를 다시 만들고, `index.html`의 `rig.bundle.js?v=` 숫자를 올립니다.

## pixelfx 스킬

`.claude/skills/pixelfx/SKILL.md`에 pixelfx 스킬을 넣어 두었습니다. 이 폴더에서 Claude Code를 열면 스킬이 자동으로 잡힙니다.
스킬이 쓰는 도구와 이펙트 라이브러리 전체(`tools/render.mjs` 등)는 용량 때문에 포함하지 않았고, 필요할 때 `git clone https://github.com/patch-gg/pixelfx`로 받아 씁니다.
이 저장소의 `src/vendor`와 `src/rig.js`는 pixelfx 코어에서 캐릭터 관절에 필요한 부분만 가져온 것입니다.

## 폰에서 고치고 바로 보기

GitHub 앱이나 github.com에서 `app.js`/`index.html`을 열어 연필(편집) 버튼으로 수정하고 커밋하면, 1~2분 뒤 Pages 주소에 반영됩니다(새로고침 필요).

## 라이선스

캐릭터 엔진은 [pixelfx](https://github.com/patch-gg/pixelfx)(MIT)에서 가져와 수정했습니다. `LICENSE`, `NOTICE-pixelfx.md` 참고.

## 모션 검사

```sh
node tools/check.mjs
```

예시 모션 전체를 검사합니다: 몸이 바닥 아래로 내려가는지, 무기가 바닥 6px 아래로 들어가는지, 캔버스 밖으로 나가는지, 손이 무기에 닿는지, 타격 프레임에서 칼끝 경로가 호로 맞춰지는지, 무기 길이가 키(38px) 대비 얼마인지.

모든 프레임을 한 장으로 보려면 `index.html?p=great&sheet=1&per=8&top=250`처럼 `sheet=1`을 붙여 엽니다.
