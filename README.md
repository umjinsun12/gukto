# 국토종주 미리 달리기

국토종주 자전거길을 떠나기 전에 거리와 시간을 계산하고, 길을 3D로 미리 달려 보는 웹 사이트입니다. 브라우저에서 바로 열립니다.

**https://gukto.vercel.app/**

개발은 마쳤고, 앞으로 더 고칠 계획은 없습니다.

- **3D 주행**: 지도나 목록에서 노선을 고르고, 원하는 지점에서 출발합니다. 속도(10~40km/h)와 빨리 감기(1~20배)를 정할 수 있고 자동 주행도 됩니다. 오르막에서는 실제처럼 느려집니다.
- **종주 계획**: 인천 아라서해갑문에서 부산 낙동강하굿둑까지 속도, 하루 주행 시간, 휴식을 넣으면 날마다 어디에 도착하는지 나옵니다. 주소 끝에 `#plan`을 붙이면 바로 열립니다.
- **노선 안내와 도장 수첩**: 인증센터, 갈림길, 조심할 곳을 보여 주고 인증센터에 도착하면 도장이 찍힙니다.
- **같이 달리기(선택)**: 서버를 켜면 다른 사람이 달리는 모습이 보이고 채팅할 수 있습니다.

## 3D로 달릴 수 있는 구간

| 노선 | 구간 | 거리 |
|---|---|---:|
| 아라 자전거길 | 아라서해갑문 ~ 아라한강갑문 | 20.5km |
| 한강 자전거길(서울) | 아라한강갑문 ~ 팔당대교 | 52.4km |
| 남한강 자전거길 | 팔당대교 ~ 충주탄금대 | 128.4km |
| 새재 자전거길 | 충주탄금대 ~ 이화령 ~ 상주상풍교 | 97.9km |
| 북한강 자전거길 | 밝은광장 ~ 신매대교 | 71.4km |
| 낙동강하굿둑 | 하단동 강변대로 ~ 낙동강하굿둑 인증센터 | 3km |

낙동강의 나머지 구간은 만들지 않았습니다. 종주 계획에는 전체 노선이 들어 있습니다.

실제 길과 똑같지는 않습니다. 건물과 시설의 높이와 보이지 않는 벽, 나무 한 그루마다의 자리와 종류는 어림이 많고, 지금 모습과 다른 곳이 있습니다. 실제 주행의 길 안내로 쓰지 마세요.

## 실행

Node.js 20.19 이상이 필요합니다.

```sh
git clone https://github.com/umjinsun12/gukto.git
cd gukto
npm ci
npm run dev         # 개발 서버
```

```sh
npm run typecheck   # 타입 검사
npm test            # 테스트
npm run build       # 타입 검사와 배포용 빌드(dist/)
npm run preview     # 빌드 결과 보기
```

`dist/`는 정적 파일이라 어느 정적 서버에나 올릴 수 있습니다. 설정할 것은 없습니다. 선택 기능의 환경 변수는 [.env.example](.env.example)에 있습니다.

## 조작법

| | PC | 휴대전화 |
|---|---|---|
| 달리기, 방향 | WASD 또는 방향키. Shift로 빠르게 | 왼쪽 동그라미 |
| 둘러보기 | 마우스 끌기 | 화면 밀기 |
| 가까이, 멀리 | 휠 | 두 손가락 |
| 평지 속도 | 화면의 − +, 또는 − 와 + 키. Shift와 함께 누르면 5km/h씩 | 화면의 − + |
| 자동 주행 | E 또는 화면의 단추 | 화면의 단추 |
| 빨리 감기(자동 주행 중) | 화면의 − +, 또는 [ 와 ] | 화면의 − + |
| 지점 바로가기 | 숫자 키 또는 메뉴 | 메뉴 |

화질은 기기에 맞춰 스스로 조절합니다. 주소에 `?tier=low`나 `?tier=high`를 붙이면 고정되고, `?route=ara`처럼 노선을 붙이면 그 노선으로 바로 엽니다.

## 폴더 구조

화면은 React 같은 틀 없이 TypeScript와 [Three.js](https://threejs.org)로 그립니다.

```
src/core/       노선, 지형 높이, 주행 계산
src/plan/       시간과 일정 계산, 전체 노선 자료 형식
src/routes/     첫 화면의 노선 목록
src/sections/   구간마다의 길, 다리, 건물, 나무 자리
src/world/      구간 자료로 3D 세계를 만드는 코드
src/render/     하늘, 대기, 후처리, 화질 단계
src/avatar/     달리는 사람과 자전거
src/input/ ui/  입력과 화면
src/together/   같이 달리기(브라우저 쪽)
public/data/    노선, 지형, 지도 가공 자료와 노선 안내
public/models/ tex/ photos/ stamps/   모형, 재질, 사진, 도장
server/         같이 달리기 서버(선택)
scripts/        자료와 모형을 만드는 도구, 화면 점검 도구
tests/          테스트
docs/           새 노선을 만드는 순서, 노면 번호 표
```

시간 계산식은 `src/plan/model.ts`에 있고 화면의 '계산식과 가정'에서도 볼 수 있습니다. 계수는 일반적인 값을 고른 가정입니다. 새 노선을 더하는 순서는 [docs/new-route.md](docs/new-route.md)에 있습니다.

## 같이 달리기 서버 켜기

없어도 혼자 달리기는 그대로 됩니다. 이 컴퓨터에서 켜려면:

```sh
(cd server && npm ci)
VITE_TOGETHER_URL=/together npx vite build --outDir /tmp/gukto-dist
node server/main.mjs                          # 터미널 1
node server/local.mjs 4181 /tmp/gukto-dist    # 터미널 2
```

http://localhost:4181 을 엽니다. 다른 서버에 올리는 법, 환경 변수, 채팅 관리는 [server/README.md](server/README.md)에 있습니다.

## 라이선스와 출처

직접 쓴 코드는 [MIT](LICENSE)입니다. **지도 자료, 사진, 도장 그림, 일부 모형은 저마다 다른 조건을 따릅니다.** 다시 쓰기 전에 [NOTICE.md](NOTICE.md)를 확인하세요.

- 지도 자료 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). `public/data/`의 가공 자료도 ODbL 1.0을 따릅니다.
- 지형과 위성 자료: Terrain Tiles(Mapzen), Copernicus DEM GLO-30, Copernicus Sentinel-2, ESA WorldCover(CC BY 4.0), Meta·WRI Canopy Height Maps(CC BY 4.0)
- 현장 사진 7장: 위키미디어 공용, CC BY 또는 CC BY-SA
- 인증센터 도장 그림: 행정안전부 자전거행복나눔. MIT로 허락하는 자료가 아닙니다.
- 길가 시설과 건물의 배치와 모양은 공개 지도와 여러 참고 자료를 눈으로 보고 새로 만든 것입니다. 참고 자료의 이용 조건을 모두 확인하지는 못했으므로, 다시 쓰기 전에 직접 확인해야 합니다.
- 사람 모형: Microsoft Rocketbox(MIT). 재질: Poly Haven, ambientCG(CC0). 글꼴: IBM Plex Sans KR(OFL 1.1)
