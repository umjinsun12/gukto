# 같이 달리기 서버

달리는 자리와 채팅을 주고받는 작은 WebSocket 서버다. 게임 파일을 내보내는 정적 서버와 따로 돌아서, 이것이 꺼져도 게임은 그대로 열린다.

```
브라우저 ── 정적 서버 ── relay.mjs ── together(127.0.0.1:4184)
```

| 파일 | 하는 일 |
| --- | --- |
| `rules.mjs` | 글과 별명의 규칙: 욕설 가리기, 링크와 전화번호 막기, 길이 |
| `hub.mjs` | 누가 어디를 달리는지, 채팅, 도배 막기, 한도(`LIMIT`) |
| `main.mjs` | 소켓을 받고 관리 명령을 듣는다 |
| `relay.mjs` | 정적 서버에 붙이는 이음매. 외부 꾸러미가 없다 |
| `ctl.mjs` | 관리 명령 |
| `local.mjs`, `load.mjs` | 이 컴퓨터에서만 쓰는 시험용 정적 서버와 부하 시험 |

## 이 컴퓨터에서 켜기

저장소 맨 위에서 한다.

```sh
(cd server && npm ci)
VITE_TOGETHER_URL=/together npx vite build --outDir /tmp/gukto-dist
node server/main.mjs                          # 터미널 1
node server/local.mjs 4181 /tmp/gukto-dist    # 터미널 2
```

http://localhost:4181 을 창 둘에서 연다. 한 창은 시크릿 창으로 열어야 다른 사람이 된다.

## 다른 서버에 올리기

1. `server/` 를 서버에 두고 그 안에서 `npm ci --omit=dev` 를 한다. `node main.mjs` 를 프로세스 관리자로 계속 켜 둔다.
2. Node 로 만든 정적 서버에 이음매를 붙인다: `const shared = relay(server);`, 요청을 다루는 함수 맨 앞에서 `if (shared(req, res)) return;`. `local.mjs` 가 본보기다.
3. `TOGETHER_ORIGINS` 에 사이트 주소를 적는다. 기본값은 이 컴퓨터(localhost)만 받는다.
4. `VITE_TOGETHER_URL=https://<서버 주소>/together` 로 빌드한 판을 올린다.

되돌리려면 `VITE_TOGETHER_URL` 없이 빌드한 판을 올린다. 서버만 꺼도 화면에서 단추가 사라지고 혼자 달리기가 된다.

## 환경 변수

| 이름 | 기본값 | 뜻 |
| --- | --- | --- |
| `TOGETHER_PORT` | `4184` | 듣는 포트 |
| `TOGETHER_HOST` | `127.0.0.1` | 듣는 주소 |
| `TOGETHER_ORIGINS` | `http://localhost:*,http://127.0.0.1:*` | 받아 줄 사이트 주소. 쉼표로 나눈다 |
| `TOGETHER_IP_HEADER` | `x-forwarded-for` | 손님 주소가 적힌 머리글. 모두 같은 주소로 보이는 서버에서는 `none` |
| `TOGETHER_SOCKETS` | `300` | 모두 합친 연결 수 |
| `TOGETHER_MB` | `220` | 메모리가 이만큼 넘으면 스스로 끝낸다. 프로세스 관리자가 다시 켜야 한다 |
| `TOGETHER_DATA` | `server/data` | 저장하는 폴더 |

## 관리 명령

서버를 켠 컴퓨터의 같은 사용자만 쓸 수 있다. `server/` 안에서 한다.

```
node ctl.mjs status           연결 수, 노선마다 사람 수, 메모리
node ctl.mjs lines 20         최근 글. 앞의 수가 글 번호, 그 뒤가 이름표
node ctl.mjs rm 123           글 하나 지우기(보고 있는 화면에서도 사라진다)
node ctl.mjs rmall <이름표>    한 사람의 글 모두 지우기
node ctl.mjs mute <이름표> 60  60분 동안 말하지 못하게 하기
node ctl.mjs chat off         채팅 전체 끄기. 켜기는 chat on. 서버를 다시 켜도 그대로다
```

## 무엇을 저장하나

`data/` 에 채팅을 껐는지와 이름표를 만드는 소금만 적는다. 자리와 글은 메모리에만 있고, 글은 최근 100개까지, 길어도 24시간만 둔다. 서버를 다시 켜면 글은 모두 사라진다. 접속 주소는 연결 수를 세는 데만 쓰고, 켤 때마다 바뀌는 소금을 섞은 값으로만 들고 있으며 어디에도 적거나 보내지 않는다.

## 한도

모두 300명, 새 연결은 모두 합쳐 1분에 600개, 한 기기에서 4개, 받는 글 2048바이트다. 정적 서버의 `maxConnections` 는 이 300명을 더한 만큼 커야 한다.

손님의 진짜 주소가 보이는 서버에서는 한 주소에서 20개, 1분에 새로 40개, 15초에 글 15줄까지로 더 막는다. `TOGETHER_IP_HEADER=none` 이면 이름표(기기의 비밀 값)로만 가리므로, 비밀 값을 바꿔 가며 들어오는 사람을 막는 힘이 약하다. 그때는 모두 합친 한도(10초에 30줄, 같은 긴 글 2분에 3번)만 남는다. 심하면 `chat off` 로 끈다.
