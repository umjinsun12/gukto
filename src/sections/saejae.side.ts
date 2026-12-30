/** 새재 길가 시설의 자리(world/saejae-side.ts 가 그린다). 거리는 충주탄금대에서 잰 m, 전체 노선 거리다.
 *  참고 자료에 보이는 지점만 적었고, 이웃 지점까지 이은 길이와 바깥 끝은 어림이다. side 는 진행 방향 오른쪽이 1 */
export type SideDef =
  /** 난간과 울타리. off 는 포장 끝에서 바깥으로 잰 거리(기본 0.42), up 은 받침 턱의 높이. guard 는 바로 뒤에 겹친 가드레일 */
  | { kind: 'chain' | /** 갈색 살대 난간(159번) */ 'picket' | /** 흰 골철판 가림막(4번), h 높이 */ 'sheet' | /** 골이 가로로 난 철판 가림막(89.0km), h 높이 */ 'slat' | 'logs' | 'punched' | 'fan' | 'black' | 'bent' | 'three' | /** 은색 물결 가드레일, 눈부심 막이 철망이 선 두 겹 분리대, 흰빛 강관 난간 */ 'beam' | 'glare' | 'pipes' | /** 검은 기둥 둘에 은색 물결 가로대(99번) */ 'wave' | /** 30~55km: 말굽 난간(124), 흰 외줄 난간(158), 파이프 반원 터널(177), 화분 난간(178), 노랑·검정 중앙 난간(186), X 자 나무 난간(153), 절개지 그물(152), 연석, 버스 정류장 한 채(world/saejae-pass.ts) */ 'hoop' | 'onebar' | 'arbor' | 'planters' | 'crank' | 'xrail' | 'drape' | 'edging' | 'stop'; from: number; to: number; side: 1 | -1; off?: number; up?: number; guard?: boolean; tone?: [number, number, number] } & Rest
  /** 시선유도봉을 꽂은 노랑·검정 토막: off 는 포장 끝에서 안쪽으로 잰 거리 */
  | { kind: 'blocks'; from: number; to: number; side: 1 | -1; off: number; gap: number } & Rest
  /** poles 는 가로대와 전깃줄이 있는 전봇대. look 이 plain 이면 노랑·검정 띠가 없다(71번) */
  | { kind: 'lamps' | 'poles' | /** 검은 바탕에 흰 띠 시선유도봉 */ 'studs' | /** 주황 시선유도봉 */ 'flex' | /** 키 h 의 원뿔꼴 측백·어린 침엽수 */ 'thuja'; from: number; to: number; side: 1 | -1; off?: number; gap: number } & Rest
  /** 자연석을 쌓은 낮은 돌담과 벽. h 높이 */
  | { kind: 'rocks' | 'wall'; from: number; to: number; side: 1 | -1; h: number; look?: 'concrete' | /** 네모 거푸집 줄과 세로 물때가 있는 높은 옹벽(231번) */ 'form' | /** 열십자 콘크리트 판을 엇물려 쌓은 보강토 옹벽 */ 'hexa' | 'stone' | 'moss' | /** 때 타 어두운 돌무늬 벽(47번) */ 'worn' | /** 줄지은 거친 블록(122·183번) */ 'block' } & Rest
  /** 노면 그림: 색 띠(lat2 를 적으면 끝에서 그리로 옮겨 간다), 빗금(gap 마다), 노랑·흰 줄무늬 과속방지턱, 국토종주 새재 글자(look 이 bike 이면 자전거 그림만). lat 은 가운데 */
  | { kind: 'band' | 'hatch' | 'hump' | 'words'; from: number; to: number; lat: number; w: number } & Rest
  /** 다리 밑 들보. w 는 가로지르는 길이, h 는 길에서 잰 높이 */
  | { kind: 'girders'; from: number; to: number; gap: number; w: number; h: number } & Rest
  /** 길가에 하나만 서는 것. mast 는 가로 팔에 감시 카메라를 단 기둥(20번), slow 는 노란 30 감속 입간판(9번), lane 은 파란 자전거 표지(142번), bend 는 노란 굽은 길 화살표(153번) */
  | { kind: 'mast' | 'slow' | 'lane' | 'bend'; from: number; to: number; lat: number } & Rest
  /** 다리 양 끝(from, to)의 S 자 돌 네 개 */
  | { kind: 'stone'; from: number; to: number } & Rest
  /** 콘크리트 턱(plinth 는 다리 위까지), 낙엽 띠. off 는 포장 끝에서 띠 가운데까지 */
  | { kind: 'kerb' | 'plinth' | 'litter'; from: number; to: number; side: 1 | -1; off: number; w: number; h?: number } & Rest
  /** 띄엄띄엄 놓은 콘크리트 토막: w 길이, gap 간격, tone 색. lat2 를 적으면 끝에서 그리로 옮겨 간다. look: bale 둥근 곤포, ring 물 위의 고리 콘크리트(w 폭, h 높이의 배율) */
  | { kind: 'lumps'; from: number; to: number; side: 1 | -1; off: number; gap: number; w: number; h: number } & Rest
  /** 수로와 갈아 놓은 밭. off 는 길 가운데에서 잰 옆 거리 */
  /** 다리 밑 둥근 교각. w 지름, h 머리 밑까지의 높이 */
  | { kind: 'column'; from: number; to: number; side: 1 | -1; off: number; w: number; h: number } & Rest
  /** 보 아래의 흰 여울. pts 는 물마루의 [거리, 옆 거리] 줄, run 은 흐르는 쪽과 거리, up 은 노선에서 잰 물 높이 */
  | { kind: 'foam'; from: number; to: number; pts: [number, number][]; run: [number, number] } & Rest
  | { kind: 'ditch'; from: number; to: number; side: 1 | -1; off: number; w: number; h?: number } & Rest
  /** 밭과 논: plough 갈아 놓은 흙, rice 누런 벼, green 9월의 덜 익은 벼, stubble 벼를 벤 논, leafy 배추, sparse 잎이 노르스름하고 성긴 이랑(71·75번), herb 낮은 풀 같은 푸른 작물(69번), beans 누렇게 마르는 콩밭, mulch 검은 비닐을 덮은 이랑(131번), shade·shadeB 인삼밭의 검은·파란 차광막(참고 자료로 자리를 잡았다) */
  | { kind: 'field'; from: number; to: number; side: 1 | -1; off: number; w: number; look?: 'plough' | 'rice' | 'green' | 'ripe' | /** 9월(55km 뒤): 노랑연두 벼, 푸른 콩밭 */ 'sept' | 'soy' | 'stubble' | 'leafy' | 'sparse' | 'herb' | 'beans' | 'shade' | 'shadeB' | /** 흰 해가림(22.0km) */ 'shadeW' | 'mulch'; /** 먼 끝이 앞으로 밀린 거리(m). 옆이 기운 밭 */ lean?: number; /** 노선과 나란하지 않은 밭의 네 귀(world/crops.ts 의 CropRun.quad). 심는 작물에만 쓴다 */ quad?: [number, number][] } & Omit<Rest, 'look'>
  /** 길과 나란하지 않은 띠와 턱(95번). from 자리(옆 거리 lat)의 길 방향에서 turn 도 오른쪽으로 돈 쪽이 앞, pts 는 그 자리에서 잰 [앞, 오른쪽] m. h 를 적으면 그만큼 솟은 턱 */
  | { kind: 'trace'; from: number; to: number; turn: number; pts: [number, number][]; /** pts 대신 쓰는 세계 좌표 줄 [x, z] */ xz?: [number, number][]; w: number; h?: number } & Rest
  /** 인삼밭 해가림: 낮은 말뚝 위에 한쪽으로 기운 막이 gap 마다 한 줄씩 서고 사이로 밭이 보인다. tone 은 막, h 는 높은 쪽 높이 */
  | { kind: 'shades'; from: number; to: number; poly: [number, number][]; row: [number, number]; gap: number; h: number } & Rest;
interface Rest { /** 길과 나란하지 않은 난간과 전봇대: [거리, 옆 거리] 줄. from, to 는 이 줄을 감싸는 거리 */ line?: [number, number][]; /** shades: 밭의 귀 [x, z], 줄의 방향 [x, z], 길 쪽에 늘어뜨린 검은 막의 줄 */ poly?: [number, number][]; row?: [number, number]; skirt?: [number, number][];  /** 덧댄 자리(soft)의 가장자리 색 */ edge?: [number, number, number]; /** 옆 거리를 바로 적는다(off 대신) */ lat?: number; lat2?: number; vee?: boolean; look?: string; side?: 1 | -1; off?: number; up?: number; gap?: number; w?: number; h?: number; guard?: boolean; tone?: [number, number, number] }

type Line = 'beam' | 'glare' | 'pipes' | 'chain' | 'logs' | 'punched' | 'black' | 'bent' | 'three';
const rail = (from: number, to: number, side: 1 | -1, kind: Line, o: Rest = {}): SideDef => ({ kind, from, to, side, ...o }) as SideDef;
const strip = (from: number, to: number, side: 1 | -1, kind: 'kerb' | 'plinth' | 'litter', off: number, w: number, h?: number): SideDef => ({ kind, from, to, side, off, w, h });

/** 싯계교 난간의 처음과 끝. 이음매와 끝돌이 49번 자료의 카메라(14,281m) 바로 옆이라 처음은 확인한 자리, 끝은 50번 자료의 끝돌 자리다 */
const SING = [14279, 14572] as const;
/** 참고 자료에서 통나무 난간의 색: 이화령 오르막은 짙은 풀빛 갈색, 내리막은 조금 밝다 */
const DOWN: [number, number, number] = [1.25, 1.22, 1.1];

/** 2번 찻길 위 초록 띠 */
const MINT: [number, number, number] = [0.03, 0.17, 0.115];
export const SAE_SIDE: SideDef[] = [
  // 3~4번: 갓길을 나누는 시선유도봉, 4번 앞의 노랑·흰 과속방지 횡단보도
  { kind: 'studs', from: 578, to: 889, side: -1, off: -1.35, gap: 9 }, /* 0.69~0.72km 는 체육관 주차장 어귀 */ { kind: 'rocks', from: 542, to: 687, side: -1, lat: -4.62, h: 0.95 }, { kind: 'rocks', from: 723, to: 800, side: -1, lat: -4.62, h: 0.95 }, { kind: 'rocks', from: 800, to: 884, side: -1, lat: -4.62, h: 0.5 }, { kind: 'hump', from: 879, to: 883.4, lat: -0.1, w: 5 }, { kind: 'studs', from: 840, to: 889, side: 1, off: -1.1, gap: 9 }, 
  // 4번: 오른쪽 흰 골철판 가림막과 그 뒤에 한 겹 더 선 가림막(뒤쪽 것의 자리와 높이는 어림). 9번: 노란 30 입간판. 20번: 감시 카메라 기둥
  { kind: 'sheet', from: 830, to: 889, side: 1, lat: 4.5, h: 1.9, tone: [1.2, 1.2, 1.22] }, { kind: 'sheet', from: 834, to: 889, side: 1, lat: 9, h: 2.25, tone: [1.2, 1.2, 1.22] }, { kind: 'slow', from: 2336.8, to: 2337.8, lat: 3.5 }, { kind: 'mast', from: 5620, to: 5621, lat: 3.3 },
  // 1번: 붉은 길의 흰 글자와 자전거, 오른쪽 분홍빛 바닥의 옅은 네모 무늬. 2번: 찻길 위의 초록 띠
  { kind: 'words', from: 2, to: 6.2, lat: -0.05, w: 2.5 },
  { kind: 'band', from: 263, to: 303, lat: -8.7, w: 0.8, up: 0.09, tone: MINT }, { kind: 'band', from: 303, to: 326, lat: -8.7, lat2: -2.6, w: 0.8, up: 0.09, tone: MINT }, { kind: 'band', from: 263, to: 322, lat: -1.72, w: 0.14, up: 0.1, tone: [0.6, 0.38, 0.05] },
  ...Array.from({ length: 12 }, (_, i): SideDef => ({ kind: 'band', from: 299, to: 303, lat: -12.9 + i, w: 0.5, up: 0.1 })), ...Array.from({ length: 19 }, (_, i) => [-7.4, -10.5].map((lat): SideDef => ({ kind: 'band', from: 266 + i * 8, to: 269 + i * 8, lat, w: 0.14, up: 0.1 }))).flat().filter((q) => q.to < 296 || q.from > 306),
  // 새 찻길의 노란 가운데 줄, 흰 가장자리 줄, 횡단보도 셋과 그 옆 자전거 띠
  { kind: 'band', from: 122, to: 262, lat: -5.7, w: 0.14, up: 0.12, tone: [0.6, 0.38, 0.05] }, ...[-2.1, -9.3].map((lat): SideDef => ({ kind: 'band', from: 122, to: 262, lat, w: 0.14, up: 0.12 })), ...[121, 186, 262].flatMap((s) => Array.from({ length: 8 }, (_, i): SideDef => ({ kind: 'band', from: s, to: s + 4, lat: -9.2 + i, w: 0.5, up: 0.13 }))), { kind: 'band', from: 183.6, to: 185.4, lat: -5.7, w: 7.8, up: 0.13, tone: [0.2, 0.045, 0.035] },
  // 25~30번 가운데: 노란 빗금과 두 줄 시선유도봉(25~26번), 눈부심 막이가 선 은색 분리대(27~28번), 다시 빗금(29번), 30번 앞의 분리대 끝과 빗금
  { kind: 'hatch', from: 7070, to: 7404, lat: -13.05, w: 1.5, gap: 2.5, vee: true }, { kind: 'studs', from: 7070, to: 7404, side: -1, lat: -12.35, gap: 2.8 }, { kind: 'studs', from: 7071.7, to: 7404, side: -1, lat: -13.75, gap: 2.8 },
  { kind: 'hatch', from: 7416, to: 7490, lat: -13.05, w: 1.5, gap: 3 }, { kind: 'glare', from: 7500, to: 8150, side: -1, lat: -13.05 }, { kind: 'hatch', from: 8152, to: 8470, lat: -13.05, w: 1.5, gap: 2 }, { kind: 'studs', from: 8152, to: 8470, side: -1, lat: -13.05, gap: 3.2 },
  { kind: 'glare', from: 8480, to: 8597, side: -1, lat: -13.05 }, { kind: 'hatch', from: 8599, to: 8640, lat: -13.05, w: 1.5, gap: 2.4 }, { kind: 'studs', from: 8600, to: 8640, side: -1, lat: -13.4, gap: 3 },
  // 16번 달천교 밑: 둥근 교각과 넓은 머리
  { kind: 'column', from: 4425, to: 4426, side: -1, off: 6, w: 2.6, h: 3.6 }, { kind: 'girders', from: 4406, to: 4431, gap: 2.4, w: 60, h: 5.05 },
  // 6번 하방교: 오른쪽 흰 난간, 왼쪽 가로 철선 난간. 7~15번 하방천변길: 양쪽 낮은 연석, 왼쪽 낙엽 띠, 왼쪽 전봇대(14번은 오른쪽)
  rail(1428, 1561, 1, 'three', { off: 0.4, up: 0.2 }), rail(1428, 1561, -1, 'black', { off: 1.7, up: 0.2, tone: [1.6, 2, 3.4] }), strip(1428, 1561, 1, 'plinth', 0.4, 0.36, 0.2), strip(1428, 1561, -1, 'plinth', 1.7, 0.36, 0.2), strip(1428, 1561, -1, 'plinth', 0.75, 1.5, 0.14), strip(1561, 2200, -1, 'kerb', 0.12, 0.16, 0.06), strip(1561, 4246, 1, 'kerb', 0.1, 0.16, 0.05), strip(1603.3, 1870, -1, 'litter', 1.2, 2), { kind: 'poles', from: 1862, to: 2110, side: -1, off: 1.1, gap: 44.6 }, { kind: 'poles', from: 2358, to: 3780, side: -1, off: 1.1, gap: 47 }, { kind: 'poles', from: 3832, to: 4230, side: 1, off: 1.4, gap: 48 },
  // 17·19번 길섶의 낙엽, 21~22번 오른쪽 전봇대, 23~24번 왼쪽 가로등과 오른쪽 가드레일
  // 10번 하우스 앞의 갈아 놓은 흙
  { kind: 'field', from: 2612, to: 2640, side: -1, off: 8.8, w: 3.1 }, { kind: 'field', from: 2640, to: 2706, side: -1, off: 8.8, w: 5.9 },
  strip(4640, 4860, -1, 'litter', 0.4, 0.8), strip(5165, 5460, 1, 'litter', 0.5, 0.8), { kind: 'poles', from: 5760, to: 6340, side: 1, off: 1.5, gap: 50 }, { kind: 'lamps', from: 6370, to: 6720, side: -1, off: 0.9, gap: 38, tone: [0.18, 0.18, 0.19] },
  // 25~30번: 길과 큰길 사이 보도의 은색 외팔 가로등
  { kind: 'lamps', from: 7130, to: 7400, side: -1, off: 2.2, gap: 42 }, { kind: 'lamps', from: 7520, to: 8180, side: -1, off: 20.6, gap: 44 }, { kind: 'lamps', from: 8307, to: 8640, side: -1, off: 2.2, gap: 42 }, { kind: 'poles', from: 7300, to: 8430, side: -1, off: 24, gap: 48 },
  // 31번: 왼쪽 낡은 콘크리트 턱. 32번과 34~37번: 왼쪽 낙석 울타리
  strip(8780, 9088, -1, 'kerb', 0.1, 0.3, 0.16), rail(9100, 9300, -1, 'chain', { off: 0.5, h: 2 }), rail(9960, 10330, -1, 'bent', { off: 0.8 }), rail(10560, 10880, -1, 'chain', { off: 1.0, up: 0.3, h: 2 }), strip(10560, 10880, -1, 'kerb', 1.0, 0.3, 0.32), strip(9660, 10900, -1, 'litter', 0.5, 0.9), strip(9660, 9980, 1, 'litter', 0.7, 1.2), strip(9660, 9980, 1, 'kerb', 1.5, 0.36, 0.26), strip(9980, 10480, 1, 'litter', 0.3, 0.6),
  // 32~33번: 오른쪽 낙엽 띠와 낮은 콘크리트 턱, 왼쪽 낙엽 띠
  strip(9088, 9660, 1, 'litter', 0.75, 1.3), strip(9088, 9660, 1, 'kerb', 1.6, 0.36, 0.26), strip(9300, 9660, -1, 'litter', 0.55, 1.5),
  // 49번 싯계교: 양쪽 턱 위의 부챗살 난간, 토막과 시선유도봉, 어긋나게 선 가로등
  ...([-1, 1] as const).flatMap((side): SideDef[] => [
    strip(SING[0], SING[1], side, 'plinth', 0.42, 0.4, 0.27), { kind: 'fan', from: SING[0], to: SING[1], side, up: 0.27 }, { kind: 'blocks', from: SING[0] + 2, to: SING[1] - 1, side, off: 0.95, gap: 1.45 }, strip(SING[0] + 1, SING[1], side, 'litter', -0.1, 0.3),
  ]),
  { kind: 'lamps', from: SING[0] + 5.5, to: SING[1], side: 1, off: 0.78, gap: 36 }, { kind: 'lamps', from: SING[0] + 23, to: SING[1], side: -1, off: 0.78, gap: 34 }, { kind: 'stone', from: SING[0], to: SING[1] },
  // 142~154번 이화령 오르막: 오른쪽 통나무 난간은 지점마다 보여 이어 두고, 왼쪽 철망은 보이는 지점의 둘레만
  rail(41209, 44822, 1, 'logs', { off: 0.95 }), strip(41209, 44822, 1, 'litter', 0.45, 0.8),
  rail(41790, 41910, -1, 'chain', { off: 1.1, up: 0.22 }), strip(41790, 41910, -1, 'kerb', 1.0, 0.24, 0.24), rail(42664, 43075, -1, 'chain', { off: 1.1, up: 0.22 }), strip(42664, 43075, -1, 'kerb', 1.0, 0.24, 0.24),
  // 162~171번 이화령 내리막: 왼쪽 통나무 난간과 바로 뒤의 가드레일, 오른쪽 구멍 철판 울타리(162·173번)와 철망(165·166번)
  rail(46960, 48276, -1, 'logs', { off: 0.75, guard: true, tone: DOWN }), rail(49305, 49713, -1, 'logs', { off: 0.75, tone: [1.7, 1.6, 1.35] }), rail(46960, 47180, 1, 'punched', { off: 0.95 }), rail(47180, 47820, 1, 'chain', { off: 0.95, tone: [0.7, 0.72, 0.72] }), rail(50110, 50236, 1, 'punched', { off: 0.95 }), rail(47820, 48276, 1, 'chain', { off: 0.95, tone: [0.7, 0.72, 0.72] }),
  strip(46960, 48276, 1, 'kerb', 0.2, 0.2, 0.1), strip(46960, 48276, 1, 'litter', 0.55, 0.6),
];
/** 여기서 맡은 난간과 겹치는 예전 난간(saejae.wayside.ts)은 그리지 않는다 */
export const covered = (from: number, to: number, side: number) => SAE_SIDE.some((q) => (q.kind === 'chain' || q.kind === 'logs' || q.kind === 'punched' || q.kind === 'fan' || q.kind === 'black' || q.kind === 'bent' || q.kind === 'three' || q.kind === 'beam' || q.kind === 'pipes') && q.side === side && from < q.to - 3 && to > q.from + 3);
