# 대검을 쓰는 횡스크롤 캐릭터

![대검을 뒤로 끌며 달리기](greatsword-drag.gif)

[greatsword-drag.html](greatsword-drag.html)을 내려받아 브라우저에서 열면 바로 재생됩니다. 동작 메뉴에서 달리기 두 가지와 2연격을 골라 보세요. **궤적·불꽃**을 끄면 검끝이 땅에 닿는 위치를 한 프레임씩 확인할 수 있습니다.

| 검을 앞에 들고 달리기 | 대검 2연격 |
| --- | --- |
| ![앞으로 들고 달리기](greatsword-run.gif) | ![대검 2연격](greatsword.gif) |

## 게임에서 쓰기

투명 PNG를 288 × 176픽셀씩 자르고 왼쪽 위부터 가로로 읽습니다. 기준점은 각 칸의 왼쪽 위에서 오른쪽 144픽셀, 아래 124픽셀입니다. 오른쪽을 바라보며 초당 25프레임으로 재생합니다.

| 동작 | 시트 | 열 × 행 | 프레임 |
| --- | --- | --- | --- |
| 뒤로 끌며 달리기 | [black-sword_drag.png](black-sword_drag.png) | 4 × 4 | 16 반복 |
| 앞에 들고 달리기 | [black-sword_run.png](black-sword_run.png) | 4 × 4 | 16 반복 |
| 2연격 | [black-sword.png](black-sword.png) | 10 × 8 | 80 |
| 2연격 궤적 | [black-sword_fx.png](black-sword_fx.png) | 10 × 8 | 80 |

[black-sword.json](black-sword.json)은 게임에서 시트를 읽기 위한 데이터입니다. 프레임 번호는 0부터 시작합니다.

- 달리기는 한 프레임에 6픽셀씩 이동하면 발이 지면과 맞습니다. 불꽃은 미리보기에만 표시합니다. 게임에서는 `animations.sword_drag.tip`에 기록된 각 칸 안의 검끝 좌표에서 불꽃을 생성할 수 있습니다.
- 공격 시 `rootX`는 시작점에서의 가로 이동량입니다. 궤적을 캐릭터와 같은 위치에 같은 프레임으로 겹칩니다. 두 타격은 26번과 44번 프레임에 들어갑니다.

## 다시 만들기

Node.js 22.2 이상에서 저장소 루트 기준으로 아래 명령을 실행하면 이 폴더의 PNG, JSON, GIF, HTML을 다시 생성합니다.

```sh
node examples/greatsword/greatsword.mjs
```
