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

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 화면(HTML+CSS) |
| `app.js` | 편집기 동작(점 끌기, 프레임, 재생, 내보내기). **고칠 때 주로 여기** |
| `rig.bundle.js` | 캐릭터 관절/그리기 엔진(빌드 결과, 직접 고치지 않음) |
| `src/rig.js` | 엔진 원본(굵기, 팔꿈치·무릎·발끝 조정, 바닥 잘라내기 제거를 추가한 pixelfx 수정본) |

엔진(`src/`)을 고쳤다면 `npm i && npm run build`로 `rig.bundle.js`를 다시 만들고, `index.html`의 `rig.bundle.js?v=` 숫자를 올립니다.

## 폰에서 고치고 바로 보기

GitHub 앱이나 github.com에서 `app.js`/`index.html`을 열어 연필(편집) 버튼으로 수정하고 커밋하면, 1~2분 뒤 Pages 주소에 반영됩니다(새로고침 필요).

## 라이선스

캐릭터 엔진은 [pixelfx](https://github.com/patch-gg/pixelfx)(MIT)에서 가져와 수정했습니다. `LICENSE`, `NOTICE-pixelfx.md` 참고.
