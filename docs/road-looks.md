# 노면 번호 표

노면 그림의 번호(`trail.ts` 의 `LOOK`)는 모든 노선이 한 셰이더에서 함께 쓴다. 번호와 이름이 겹치면 `LOOK` 을 합칠 때 뒤에 오는 것이 앞의 것을 덮는다. `tests/looks.test.mjs` 가 겹침과 범위를 본다.

| 범위 | 쓰는 곳 | 표 | 지금 쓰는 번호 |
|---|---|---|---|
| 0~19 | 공용과 아라 | `LOOK`, `EAST_LOOK` | 0~19 (남은 자리 없음) |
| 20~1043 | 한강 (`hanLook`: 20 + 여러 값을 섞은 수) | - | 전부 |
| 1100~1109 | 남한강 0~24.7km, 북한강 | `NAM_LOOK` | mono 1100, beton 1101, deep 1102, grey 1103, lane 1104, red 1105, loess 1106 |
| 1110~1129 | 남한강 24.7~50km | `NAM_LOOK` | rust 1110, river 1111, namBlue 1112, namPlain 1113, namCement 1114, namWorn 1115, namAsh 1116 |
| 1130~1149 | 남한강 50km 뒤 | `NAM_LOOK` | brick 1130, sky 1131, brickPlain 1132, ashSky 1133, dusk 1134 |
| 1150~1199 | 북한강이 새로 만들 때 | `NAM_LOOK` | - |
| 1200~1220 | 새재 0~46km | `SAE_LOOK` | blue 1200 … twin 1219, darkR 1220 (그대로 둔다) |
| 1221~1259 | 새재 46km 뒤 | `SAE_LOOK` | redP 1221, umber 1222, peach 1223 |
| 1300~1319 | 낙동강 공용과 66~96km | `NAK_LOOK` | dike 1300, dashed 1301 |
| 1320~1339 | 낙동강 96~142km | `NAK_LOOK` | mixcon 1320, mixtar 1321, mixdash 1322, mixduo 1323, way3 1324 |
| 1340~1359 | 낙동강 222~276km | `NAK_LOOK` | blues 1340, blueL 1341, claybl 1342, bridgeblue 1343 |
| 1360~1389 | 낙동강 276km 뒤 | `NAK_LOOK` | bank 1360, bike 1361, bikegrey 1362, duotan 1363, duored 1364, graydash 1365, redline 1366, plank 1367, trio 1368, triobeige 1369 |

## 셰이더에서 견주는 값

- 남한강과 북한강: `NAM_ROAD` 는 `look >= 1100 && look < 1200` 일 때만 돈다. 안에서는 `look == 1110` 처럼 표의 수를 그대로 쓴다.
- 새재와 낙동강: `SAE_ROAD` 는 `look >= 1200` 일 때 돈다. 바탕색과 갓길 계산을 함께 쓰므로 낙동강도 이 안에 적는다. 새재의 옛 줄은 `int sae_ = look - 1180` 으로 20~43 을 견주고, 낙동강은 `look == 1300` 처럼 표의 수를 그대로 쓴다.
- 한강: `look >= 20 && look < 1100`.
- `look >= 20`, `look <= 24` 처럼 범위로 견주던 줄은 남의 번호까지 잡지 않게 위아래를 모두 적는다.

## 이름

이름도 하나뿐이어야 한다. 남한강의 `blue`, `plain`, `cement`, `worn`, `ash`, `clay` 는 새재나 아라에 같은 이름이 있어 위 표의 이름으로 바꾼다.
