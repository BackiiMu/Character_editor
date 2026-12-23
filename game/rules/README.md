# 맵 규칙 (정의만 — 구현은 아직 없음)

방 틀(`game/rooms/`)을 어떻게 뽑고 어떻게 매번 다르게 만들지를 데이터로 정의한 것이다. 게임에는 연결되어 있지 않다. 값은 시작점이며 플레이 테스트로 조정한다.

| 파일 | 내용 |
|---|---|
| `chapter_graph.json` | 한 챕터의 방 개수, 종류별 수, 갈림길, 제약 |
| `template_pool.json` | 종류별로 뽑을 틀과 가중치, 최근에 쓴 틀 피하기 |
| `variants.json` | 같은 틀을 다르게 보이게 하는 변주(반전, 옵션 그룹, 함정, 장식) |
| `modifiers.json` | 방 효과 10개(어둠, 안개, 약한 중력, 독 바닥, 터지는 몹 등) |
| `elite_affixes.json` | 정예 변이 속성 7개(분열, 단단함, 질주, 불꽃, 기생, 증식, 과열) |
| `encounters.json` | 몹 목록과 비용, 예산, 파도, 자리 배치 규칙 |
| `rewards.json` | 보상 종류, 문 위 아이콘, 방 효과 보상 배율, 보정 규칙 |
| `chapter2_living_dungeon.json` | 2장(살아있는 소화관): 살아있다는 규칙 8개, 방 효과 5개, 몹 7종, 방 틀 재사용 규칙, 보스(위) 3단계 |

## 방 하나가 만들어지는 순서 (의사코드)

```
graph    = makeGraph(chapter_graph)                  // 방 종류와 연결을 먼저 정한다
for node in graph:
  tpl    = pickTemplate(template_pool, node.type, node.depth, 최근 방)
  tpl    = applyVariants(tpl, variants, seed)        // 반전, 옵션 그룹, 함정 그룹, 금 간 발판
  mod    = rollModifier(modifiers, node.type, node.depth)   // 0~1개
  if node.type in [combat, elite]:
    budget = encounters.budget(node.depth, tpl.size)
    waves  = splitWaves(budget, encounters.waves)
    spawns = place(waves, tpl.spawns, encounters.placement)
    elite  = rollElite(encounters.elite, node)       // 0~1마리
    affix  = rollAffixes(elite_affixes, node.depth)
  reward = rollReward(rewards, node.type, mod, elite)
  door icons = rewards.door_icons                    // 다음 방 종류 아이콘
```

## 설계 의도

- 틀(지형)은 고정하고 싸움을 매번 바꾼다. 같은 방이 매번 같은 싸움이 되지 않게 하는 것이 핵심이다.
- 한 방에서 판정에 영향을 주는 변주는 3개까지, 방 효과는 1개까지, 정예 변이는 1~2개까지로 제한해 어수선해지지 않게 한다.
- 모든 옵션 그룹은 켜도 꺼도 닿을 수 있음이 `tools/mkrooms.mjs`로 검증된다.
- 규칙 파일끼리 서로 참조하는 id(틀, 몹, 방 효과, 보상, 아이콘)가 맞는지 `node tools/mkrooms.mjs`가 같이 검사한다.
- 문 위 아이콘은 다음 방의 종류를 보여 주고, 15%는 `미지`로 숨긴다.
