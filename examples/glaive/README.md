# 양날창 도트 캐릭터

횡스크롤용 검은 실루엣과 컬러 동작을 비교할 수 있는 예시입니다. 저장소를 내려받았다면 이 폴더의 HTML 파일을 브라우저에서 바로 여세요. 재생에는 서버나 패키지 설치가 필요 없습니다.

| 미리보기 | 확인할 수 있는 내용 |
| --- | --- |
| [black.html](black.html) | 검은 실루엣. 배경, 공격 궤적, 좌우 방향을 각각 전환합니다. |
| [run.html](run.html) | 컬러 캐릭터의 달리기, 달리면서 점프, 연속 공격을 선택합니다. |
| [glaive.html](glaive.html) | 연속 공격만 반복합니다. 스페이스바로 일시정지하고 좌우 방향키로 한 프레임씩 넘깁니다. |

| 달리기 | 점프 | 연속 공격 |
| --- | --- | --- |
| ![달리기](run.gif) | ![점프](jump.gif) | ![연속 공격](glaive.gif) |

## 게임에 검은 실루엣 넣기

각 PNG는 배경이 투명한 스프라이트 시트입니다. 한 칸은 **288 × 176 px**이고, 왼쪽 위에서부터 오른쪽으로 한 줄씩 읽습니다. 오른쪽을 보는 캐릭터의 지면 기준점은 각 칸의 왼쪽 위에서 **(144, 124)**입니다. 초당 25프레임으로 재생하면 한 프레임은 40ms입니다.

| 파일 | 열 × 행 | 프레임 | 재생 시간 |
| --- | --- | ---: | ---: |
| [달리기](black-run.png) | 4 × 4 | 16 | 0.64초 |
| [달리면서 점프](black-jump.png) | 8 × 6 | 48 | 1.92초 |
| [연속 공격](black-attack.png) | 12 × 10 | 120 | 4.8초 |
| [공격 궤적과 타격 효과](black-attack_fx.png) | 12 × 10 | 120 | 4.8초 |

달리기 한 주기는 16프레임입니다. [배경이 있는 GIF](black-run.gif)는 세 주기를 이어서 보여줍니다. 게임에서는 캐릭터의 가로 위치를 직접 움직이세요. 점프 시트에는 공중으로 올라갔다 내려오는 높이 변화가 포함돼 있습니다.

공격 효과는 캐릭터와 같은 프레임 번호와 기준점에 겹칩니다. 효과가 없는 구간에는 투명한 칸이 있으므로 건너뛰지 마세요. 아래 예시는 Canvas 2D에서 이미지 두 장을 미리 로드한 경우입니다.

```js
function drawAttack(ctx, actor, fx, elapsedMs, x, y, left = false) {
  const frame = Math.floor(elapsedMs / 40) % 120
  const sx = (frame % 12) * 288
  const sy = Math.floor(frame / 12) * 176
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (left) ctx.scale(-1, 1)
  ctx.imageSmoothingEnabled = false
  for (const image of [actor, fx]) {
    ctx.drawImage(image, sx, sy, 288, 176, -144, -124, 288, 176)
  }
  ctx.restore()
}
```

## 관절 편집기에서 참고하기

[편집기](../../index.html)에서 **참고 이미지 → 이미지 불러오기**를 선택하면 [기본 자세](stance.png), [교차 베기](cross.png), [올려베기](rising.png), [탑다운 공격](topdown.png)을 겹쳐 볼 수 있습니다. 투명도와 크기를 조절한 뒤 관절점을 움직여 자세를 맞추세요.

[black-frames.json](black-frames.json)은 시트의 파일명, 격자, 재생 속도와 기준점을 담고 있습니다. 편집기의 **JSON 적용**은 관절 좌표 배열을 읽으므로 이 파일로는 자세를 불러올 수 없습니다. 예시의 픽셀 모양과 동작은 아래 소스에서 수정합니다.

## 파일 다시 만들기

Node.js 22.2 이상에서 저장소 루트를 기준으로 필요한 명령만 실행하세요. 각 명령은 같은 폴더의 해당 결과물을 덮어씁니다. 편집기 엔진을 다시 빌드할 필요는 없습니다.

```sh
node examples/glaive/black.mjs   # 실루엣 PNG 4장, 시트 정보 JSON, 달리기 GIF, 실루엣 플레이어
node examples/glaive/run.mjs     # 컬러 달리기와 점프 GIF, 동작 선택 플레이어
node examples/glaive/glaive.mjs  # 컬러 연속 공격 GIF와 전용 플레이어
node examples/glaive/dots.mjs    # 참고용 정지 이미지 4장
```

각 스크립트가 독립적으로 그림을 생성합니다. 예를 들어 세 플레이어의 공격 타이밍을 함께 바꾸려면 `black.mjs`, `run.mjs`, `glaive.mjs`의 `track`을 모두 수정한 뒤 각각 실행하세요.
