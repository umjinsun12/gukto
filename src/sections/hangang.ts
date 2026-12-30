import type { HanCover, HanCoverDef, HangangDef, HanLampDef, HanLineDef, HanMarkDef, HanShelfDef, HanWallDef, HanPaint, HanPropDef, HanRail, HanRailDef, HanStripDef, Hue } from './hangang-parts';
import { MODEL_HEIGHT } from '../core/tree-height';
import { GROVE5, HEM5 } from './hangang-grove5';
import { CONES5, LANE5_GREEN, LANE5_LINES, LANE5_MARKS, LANE5_PATHS, LANE5_STRIPS, WOODS5 } from './hangang-lane5';
import { hangangEast } from './hangang-east';
import { hangangHanam } from './hangang-hanam';
import { hangangMid } from './hangang-mid';
import { HAN_REBASE } from './hangang-rebase';
import { BANPO_BENCHES, BANPO_LINES, BANPO_MARKS, BANPO_PATHS, BANPO_SIDE, BANPO_STRIPS, BANPO_TREES, BANPO_YOUNG, BANPO_YARDS, inBanpo, offBanpo } from './hangang-banpo';
import { pulled } from './hangang-pull';
import { inSinsa, offSinsa, SINSA_MARKS, SINSA_PATHS, SINSA_SIDE, SINSA_TREES, SINSA_YARDS } from './hangang-sinsa';
import { JAMWON_HILL, JAMWON_MARKS, JAMWON_PROPS, JAMWON_SIDE, JAMWON_STRIPS, JAMWON_TREES, JAMWON_YARDS } from './hangang-jamwon';
import { DONGJAK_MARKS, DONGJAK_PATHS, DONGJAK_PROPS, DONGJAK_RELIEF, DONGJAK_SIDE, DONGJAK_STRIPS, DONGJAK_TREES, DONGJAK_YARDS, inDongjak, offDongjak } from './hangang-dongjak';
import { HAN_TRACE } from './hangang-trace';
import { SKY_YEOUIDO } from './hangang-sky-yeouido';
import { SKY_AMSA, SKY_AMSA2 } from './hangang-sky-amsa';
import { shoreRelief } from './hangang-sky';
import { SKY_GODUK } from './hangang-sky-goduk';
import { SKY_TTUKSEOM } from './hangang-sky-ttukseom';
import { NORYANG, NORYANG_COVERS, NORYANG_FLATS, NORYANG_GRADES, NORYANG_LAMPS, NORYANG_WALLS } from './hangang-noryang';
import { CHEONGDAM, CHEONGDAM_LAMPS, CHEONGDAM_WALLS } from './hangang-cheongdam';
import { HYEONCHUNG, HYEONCHUNG_LAMPS, HYEONCHUNG_WALLS } from './hangang-hyeonchung';
import { GWANGNARU, GWANGNARU_LAMPS } from './hangang-gwangnaru';
import { LAYERS, MISA_CUT } from './hangang-misa';
import { MORE, MORE_BANKS, MORE_BARE, MORE_BEDS, MORE_CUT, MORE_FLATS, MORE_GAPS, MORE_LAMPS, MORE_NUDGE, MORE_PATHS } from './hangang-sky-more';
import { BANKS, ROCKS, TEN, TEN_BARE, TEN_CUT, TEN_LAYERS, TEN_OPEN, TEN_ROADS } from './hangang-sky-ten';
import { JAMSIL, JAMSIL_LAMPS, JAMSIL_WALLS } from './hangang-jamsil';
import { HEUKSEOK, HEUKSEOK_GRADES, HEUKSEOK_WALLS } from './hangang-heukseok';
import { inSeorae, offSeorae, SEORAE_MARKS, SEORAE_PATHS, SEORAE_SIDE, SEORAE_STRIPS, SEORAE_YARDS } from './hangang-seorae';
import { outside, RECENT, refit, refitRail, gone, YEOUI, YEOUI_GREEN, YEOUI_LINES, YEOUI_MARKS, YEOUI_PATHS, YEOUI_RELIEF, YEOUI_STRIPS, YEOUI_YARDS } from './hangang-yeoui';
import { YEOUI_HEM, YEOUI_WOODS } from './hangang-yeoui-woods';
import { lookHan } from './hangang-r38';
import { sweepHan } from './hangang-sweep';
import { LANE_PATHS, LIFTS, RING_PATHS, RINGS, YARDS } from './hangang-yards';
import { overlayPaths, rebaseDef } from './rebase';
import type { FenceDef, PathDef, ReliefDef, SectionDef, WaysideDef } from './types';
import { SPOT_CLEAR, SPOT_GREEN, SPOT_ROADS, SPOT_YARDS } from './hangang-spots';
import { HAN_CREEKS, PARK_WALKS } from './hangang-creeks';

/** 한강 자전거길(서울) 전체(아라한강갑문~팔당대교 52.4km, 광나루 쪽 본선).
 *  이 파일의 거리는 모두 받은 노선(지점의 거리)에서 잰 값이다. 회전교차로와 일방통행에 맞춰 옮긴 노선의 거리로는
 *  맨 끝에서 표 하나(hangang-rebase.ts)로 바꾼다. 새 거리로 적는 것은 hangang-yards.ts 뿐이다.
 *
 *  근거: 참고 자료조사(02_한강_서울)의 구간 44개와 참고 자료 205장. seen 은 제자리에서 확인한 지점 번호이고, 없는 토막은 이웃 지점으로 이은 추정이다.
 *  올림픽대로 위, 주차장, 공사 중에 찍힌 지점(62 63 69~71 97 98 102 133 134 156~169 등)은 쓰지 않았다. 봄에 찍힌 곳은 구조만 보고 여름으로 그린다. */
type W = WaysideDef;
const m = (km: number) => Math.round(km * 1000);

// ---------------------------------------------------------------- 단면
const LANE = 1.72;
type Opt = Partial<Omit<PathDef, 'from' | 'to' | 'han' | 'seen'>> & { walkW?: number };
/** 차로 색/가장자리 줄, 왼쪽에 붙은 보행로 색 */
const P = (from: number, to: number, base: Hue, edge: HanPaint['edge'], walk: Hue | null, seen: number[] = [], o: Opt & { plain?: boolean; dark?: boolean } = {}): PathDef => {
  const { walkW = 2, plain, dark, ...rest } = o, r = o.r ?? LANE;
  return { from: m(from), to: m(to), look: walk ? 'joint' : 'lone', l: walk ? -r - walkW : -r, r, han: { base, edge, ...(walk ? { walk } : {}), ...(plain ? { plain } : {}), ...(dark ? { dark } : {}) }, ...(seen.length ? { seen } : {}), ...rest };
};
/** 가양·염창 물가길: 참고 자료의 화소로 잰 폭(자전거길 4.2m, 보행로 2.1m)과 바로 붙은 비탈 */
const gayang: Opt = { r: 2.1, walkW: 2.1, flatL: 5.3, flatR: 5 };
const paths: PathDef[] = [
  P(-0.02, 0.034, 'asphalt', 'none', null, [1], { r: 1.7, flatL: 12, flatR: 16, plain: true, dark: true }),
  P(0.034, 0.22, 'asphalt', 'none', null, [], { r: 1.8, flatL: 5, flatR: 14, plain: true }),
  P(0.22, 0.335, 'beige', 'none', null, [2], { r: 2, flatL: 4, flatR: 6, plain: true }), P(0.335, 0.368, 'brown', 'none', null, [2], { r: 2, plain: true }),
  P(0.368, 1.124, 'concrete', 'none', null, [3, 4], { r: 2.1, flatL: 5, flatR: 5, plain: true }), /* 지금 참고 자료의 아스팔트 */ ...([[1.124, 1.135, 5, 5], [1.135, 1.36, 13, 9]] as const).map(([a, b, flatL, flatR]) => P(a, b, 'asphalt', 'none', null, [5], { r: 2.1, flatL, flatR, plain: true, dark: true })),
  // 네 줄만 있는 아스팔트: 흰 가장자리, 흰 줄, 노란 줄, 흰 가장자리. 줄은 lines 에 적는다
  { ...P(1.36, 2.6, 'asphalt', 'none', null, [6, 7, 8, 9], { r: 4.35, flatL: 5.5, flatR: 8, plain: true }), l: -1.45 },
  P(2.6, 3.12, 'asphalt', 'white', null, [10, 11], { r: 1.8, flatL: 14, flatR: 12 }),
  P(3.12, 4.0, 'asphalt', 'sky', null, [12, 13, 14], { r: 2.2, flatL: 7, flatR: 5 }),
  P(4.0, 4.142, 'asphalt', 'sky', null, [15], { r: 2.1, flatL: 7, flatR: 5 }),
  P(4.142, 7.6, 'asphalt', 'sky', 'orange', [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26], gayang),
  P(7.6, 7.9, 'brown', 'white', 'red', [27], gayang),
  P(7.9, 8.2, 'asphalt', 'white', 'orange', [28], { r: 3.05, walkW: 1.75, flatL: 5.6, flatR: 5 }),
  P(8.2, 8.8, 'asphalt', 'white', 'orange', [29, 30], { r: 2.4, walkW: 2.1, flatL: 5.6, flatR: 5 }),
  P(8.8, 9.12, 'asphalt', 'white', 'orange', [31], { r: 1.6, walkW: 1.4, flatL: 4, flatR: 3.4 }),
  P(9.12, 9.36, 'asphalt', 'sky', 'orange', [32], { r: 1.6, walkW: 2.2, flatL: 8, flatR: 7.4 }),
  P(9.36, 10.12, 'asphalt', 'sky', 'asphalt', [33, 34, 35], { r: 2.05, walkW: 0.45, flatL: 6.2, flatR: 5 }),
  P(10.12, 10.5, 'asphalt', 'sky', 'orange', [36], { r: 2.05, walkW: 2.1, flatL: 5.6, flatR: 3.6 }),
  P(10.5, 10.82, 'asphalt', 'sky', null, [37], { r: 1.9, flatL: 5.2, flatR: 8 }),
  // 38번: 칠 없는 흙빛 콘크리트 길. 참고 자료의 작은 지도를 두 갈림길로 맞추면 이 노선 위다(2015년)
  /* 참고 자료 38 은 나란한 콘크리트 산책로에서 찍혔다. 참고 자료의 자전거길은 앞뒤와 같은 아스팔트에 왼쪽 주황 보도다 */ P(10.82, 11.06, 'asphalt', 'sky', 'orange', [38], { r: 2.25, walkW: 1.1, flatL: 5.2, flatR: 8 }),
  P(11.06, 11.42, 'asphalt', 'sky', 'orange', [39], { r: 2.25, walkW: 1.1, flatL: 5, flatR: 4 }),
  P(11.42, 11.79, 'asphalt', 'sky', 'orange', [40], { r: 2.3, walkW: 1.6, flatL: 5, flatR: 4 }), P(11.79, 11.98, 'asphalt', 'none', 'orange', [41], { r: 2.3, walkW: 1.6, flatL: 5, flatR: 4, dark: true }),
  // 당산철교 밑: 회색 보행 마당이 차로에 붙어 있고 하늘색 줄은 차로 왼쪽에만 있다
  P(11.98, 12.085, 'asphalt', 'none', 'asphalt', [], { r: 2.2, walkW: 6.4, flatL: 10, flatR: 4, dark: true }), P(12.085, 12.129, 'asphalt', 'none', 'asphalt', [42], { r: 2.2, walkW: 14.6, flatL: 17.4, flatR: 4, dark: true }), P(12.129, 12.24, 'asphalt', 'none', 'asphalt', [], { r: 2.2, walkW: 6.4, flatL: 17.2, flatR: 4 }),
  P(12.24, 12.6, 'asphalt', 'sky', null, [43], { r: 2.2, flatL: 5.4, flatR: 3.4 }),
  P(12.6, 12.83, 'asphalt', 'sky', 'asphalt', [44], { r: 2, walkW: 3.4, flatL: 7, flatR: 4 }),
  P(12.83, 13.07, 'asphalt', 'sky', 'asphalt', [45], { r: 2.3, walkW: 1.9, flatL: 6, flatR: 3.6 }),
  P(13.07, 13.22, 'asphalt', 'sky', 'asphalt', [46], { r: 1.45, walkW: 10.2, flatL: 13.4, flatR: 5, plain: true, dark: true }),
  P(13.22, 13.6, 'asphalt', 'none', 'asphalt', [47], { r: 2.9, walkW: 0.7, flatL: 16.8, flatR: 5, dark: true }),
  P(13.6, 13.98, 'asphalt', 'none', 'asphalt', [48], { r: 2.9, walkW: 2.25, flatL: 13, flatR: 5, dark: true }),
  P(13.98, 14.2, 'asphalt', 'sky', null, [49], { r: 2.95, flatL: 12, flatR: 10 }),
];

// ---------------------------------------------------------------- 난간
/** 찻길 가장자리: [거리, 옆 거리, 길에서 잰 높이]. 39 와 45 는 화소로, 사이는 OSM 의 도로 자리로 이었다 */
const ROAD39: [number, number, number][] = [[11130, 34, 4], [11160, 18, 3.6], [11190, 14.2, 3.5], [11250, 13.6, 3.4], [11370, 13.4, 3], [11490, 10.9, 2.4], [11550, 8.8, 2.2], [11610, 7.8, 2.1], [11670, 8.6, 2], [11740, 10.5, 1.8]];
const ROAD45: [number, number, number][] = [[12850, 13, 2.4], [12880, 9.6, 2.5], [12930, 9.5, 2.5], [12990, 11.5, 2.4], [13030, 15, 2.2]];
const R = (from: number, to: number, lat: number, style: HanRail, h?: number): HanRailDef => ({ from: m(from), to: m(to), lat, style, h });
const rails: HanRailDef[] = [
  R(4.142, 7.6, -4.32, 'rope'), R(7.6, 7.9, -4.35, 'black'), R(4.02, 6.03, 2.9, 'curb'), R(6.38, 7.6, 2.48, 'curb'), R(7.6, 7.9, 3.0, 'curb'), R(7.9, 8.2, 4.05, 'curb'), R(8.46, 8.8, 3.0, 'curb'), R(7.9, 8.8, -4.75, 'gate'), R(8.8, 8.845, -3.15, 'green-rope'), R(8.8, 8.845, 2.75, 'green-rope'), R(8.8, 8.845, -3.15, 'curb'), R(8.8, 8.845, 2.75, 'curb'), R(8.879, 9.05, -3.15, 'green-rope'), R(8.868, 9.05, 2.75, 'green-rope'), R(8.879, 9.05, -3.15, 'curb'), R(8.868, 9.05, 2.75, 'curb'), R(9.17, 9.36, -12.3, 'gate'), R(9.12, 9.37, -2.3, 'low-rope'),
  R(9.38, 10.12, -5.05, 'wire'), R(9.38, 10.12, -2.42, 'curb'), R(9.36, 9.95, 2.7, 'curb'), R(9.95, 10.1, 2.5, 'lowwall'), R(10.12, 10.166, -4.45, 'gate'), /* 물로 나간 콘크리트 마당 앞은 트였다 */ R(10.208, 10.5, -4.45, 'gate'),
  R(2.62, 2.7, 19, 'metal'), R(12.25, 12.6, -4.7, 'rope'), R(12.665, 12.735, -5.55, 'curb'), R(10.775, 10.95, -24.4, 'white-rope'), R(13.075, 13.215, 2.6, 'stopper'), R(11.838, 11.88, 3.1, 'stub'), R(11.5, 11.6, 3.1, 'low-rope'),
  // 올림픽대로와 여의서로의 가드레일(39, 40, 45). 옆 거리는 OSM 가운데선에서 9m, 5.5m
  { ...R(11.13, 11.74, 0, 'guard'), edge: ROAD39.map(([s, l]) => [s, l - 0.4]) }, { ...R(12.85, 13.03, 0, 'guard'), edge: ROAD45.map(([s, l]) => [s, l - 0.4]) },
];
const F = (from: number, to: number, lat: number, style: FenceDef['style']): FenceDef => ({ from: m(from), to: m(to), side: lat < 0 ? -1 : 1, lat, style });
const fences: FenceDef[] = [F(0.0, 0.2, -11.5, 'wood'), F(0.335, 0.368, -2.25, 'wood'), F(0.335, 0.368, 2.25, 'wood')];

// ---------------------------------------------------------------- 나란한 길
const S = (from: number, to: number, a: number, b: number, hue: Hue, o: Partial<HanStripDef> = {}): HanStripDef => ({ from: m(from), to: m(to), lat: [a, b], hue, ...o });
const strips: HanStripDef[] = [
  S(3.14, 4.142, -5.9, -4.0, 'beige'), S(9.38, 10.12, -4.95, -2.5, 'beige', { up: 0.13, skin: 'faded' }), S(2.6, 2.9, -12, -1.8, 'red', { skin: 'brick' }), /* 초가 그늘막 뒤 울타리 자리는 비워 떨기가 자라게 한다 */ S(2.6, 2.666, 1.8, 13.5, 'red', { skin: 'brick' }), S(2.666, 2.672, 1.8, 9.4, 'red', { skin: 'brick' }), S(2.672, 2.682, 1.8, 6.7, 'red', { skin: 'brick' }), S(2.682, 2.76, 1.8, 5.7, 'red', { skin: 'brick' }), S(2.9, 3.1, -26, -1.8, 'beige', { skin: 'paver' }), S(8.8, 8.846, 3.2, 5, 'beige', { skin: 'dirt' }), 
  S(9.38, 9.95, 2.08, 2.64, 'concrete'), S(12.25, 12.6, -4.5, -2.2, 'brown', { skin: 'rust' }), S(12.62, 12.735, -13.2, -9.8, 'red'), S(12.83, 13.05, -5.6, -4.3, 'beige', { skin: 'dirt' }),
  // 46: 왼쪽의 넓은 회색 길과 오른쪽 주차장, 47·48: 풀밭 사이의 흙 산책로 둘
  // 37번 양화한강공원: 왼쪽 콘크리트 보도와 블록 띠, 물가의 낮은 길, 오른쪽 얼룩 블록 마당. 마당의 뒤쪽 끝은 어림
  S(8.2, 8.46, 2.95, 4.35, 'concrete', { up: 0.05 }), S(11.1, 11.2375, 2.25, 2.55, 'beige', { skin: 'dirt', up: -0.03 }), S(10.6, 10.82, -4.15, -2.06, 'concrete'), S(10.6, 10.82, -4.7, -4.15, 'beige', { skin: 'paver' }), S(10.774, 10.95, -24, -20.4, 'beige', { skin: 'dirt' }), S(10.744, 10.7955, 1.78, 1.98, 'concrete'), S(10.744, 10.7955, 1.98, 7.4, 'beige', { skin: 'speck' }), S(10.8015, 10.84, 2.3, 4.2, 'concrete'),
  // 46번 뒤 주차장: 참고 자료와 OSM 윤곽 그대로 벽돌 한 장
  S(13.062, 13.414, 3.6, 60, 'asphalt', { skin: 'tarmac', tint: '#b3b1ab', bounds: [[13062, 14, 22.7], [13090, 8.4, 34], [13104, 3.6, 39.5], [13215, 3.6, 85], [13254, 6.1, 101], [13280, 8.3, 111.5], [13291, 9.1, 110.6], [13318, 23.2, 108], [13348, 42.5, 105], [13402, 64.7, 99], [13414, 96, 98]] }),
  S(13.24, 13.6, -7.2, -4.7, 'beige', { skin: 'dirt' }), S(13.6, 13.98, -6.8, -5.75, 'beige', { skin: 'dirt' }), S(13.506, 13.98, -12.4, -10.7, 'beige', { skin: 'dirt' }),
  // 49번: 왼쪽 가장자리의 흙 띠, 오른쪽 풀 띠 너머의 붉은 벽돌 보도(값은 참고 자료 화소로 쟀다)
  S(13.985, 14.2, -4.9, -2.98, 'beige', { skin: 'dirt' }), S(13.985, 14.2, 6.6, 9.7, 'orange', { skin: 'brick' }),


];

// ---------------------------------------------------------------- 올림픽대로 쪽 비탈
/** 옆 거리는 OSM 의 도로 자리, 높이는 참고 자료의 화소로 쟀다(22~26번). */
const C = (from: number, to: number, a: number, b: number, look: HanCover, h: number): HanCoverDef => ({ from: m(from), to: m(to), lat: [a, b], look, h });
/** 올림픽대로 쪽 비탈의 표: [노선 거리(m), 찻길 가장자리의 옆 거리, 비탈 끝 높이, 그 위 산울타리나 벽의 꼭대기]. 옆 거리는 OSM 가운데선에서 9m, 높이는 지점 12~21·27~30 의 화소로 쟀고 지점 사이는 곧게 이었다 */
const DAERO: [number, number, number, number][] = [
  [3130, 31, 9, 10.4], [3290, 33, 10.5, 13.6], [3400, 24.8, 8, 11], [3480, 17, 5.6, 7.6], [3550, 14.9, 5.1, 6.9], [3640, 14.7, 5.4, 7], [3720, 16.7, 6, 7.3], [3850, 17.6, 6.5, 7.6], [4130, 17.6, 6.4, 7.9], [4450, 17.3, 6.4, 7.8], [4600, 17.4, 6.6, 8.2], [4680, 18.9, 6.6, 8.5], [4740, 18.5, 6.6, 8.6], [4840, 15.9, 6.2, 8.5],
  [5035, 17, 6, 8.5], [5200, 17.5, 5.6, 8.6], [5270, 11, 3.6, 7], [5333, 10, 3.4, 6.6], [5336, 11, 3.4, 8.9], [5460, 13.5, 4.4, 8.9], [5560, 16, 5.4, 9], [5625, 16.9, 5.6, 9], [5750, 18, 6, 9.2], [5850, 18.5, 8, 8.8], [5990, 18.8, 8, 9], [6030, 19, 5.9, 9.9],
];
const DAERO2: [number, number, number, number][] = [[7600, 18.5, 6, 10.7], [7640, 19.5, 5, 12.4], [7800, 21, 5, 12.4], [7850, 22, 7.5, 11.6], [7990, 24.6, 8.7, 11.8], [8130, 25, 8.2, 11.4], [8290, 25.2, 8.2, 10.4], [8440, 27, 8.2, 11], [8580, 26, 8.5, 11.8], [8720, 24.5, 8.5, 11.4], [8790, 25, 7.6, 9.6], [8830, 24.5, 8.4, 10.6], [8866, 20, 8.6, 11.4]];
const T3 = (t: [number, number, number, number][]) => t.map(([s, l, , h]) => [s, l, h] as [number, number, number]), E2 = (t: [number, number, number, number][]) => t.map(([s, l]) => [s, l] as [number, number]);
/** 비탈의 아래에서 위까지(0~1) 가운데 a~b 를 덮는다 */
const B = (t: [number, number, number, number][], from: number, to: number, a: number, b: number, look: HanCover, h: number): HanCoverDef => ({ from: m(from), to: m(to), lat: [a, b], look, h, edge: E2(t) });
const covers0: HanCoverDef[] = [
  // 3·4 길가의 베어 마른 풀, 6~9 둑 위쪽의 짙은 관목
  C(0.372, 0.96, -4.3, -2.2, 'dry', 0.1), C(0.372, 0.96, 2.2, 4.2, 'dry', 0.1), C(2.3, 2.54, 22, 28, 'shrub', 0.8), C(2.3, 2.54, 8.2, 22.6, 'cut', 0.25),
  // 양화한강공원(39~41): 다듬은 산울타리, 주황 꽃밭, 찻길 비탈의 마른 관목
  C(11.06, 11.243, -5.5, -3.75, 'hedge', 1.1), C(11.252, 11.42, -5.5, -4.0, 'hedge', 1.1), C(11.42, 11.44, -6.2, -4.6, 'hedge', 1.1), C(11.44, 11.7, -6.6, -4.15, 'hedge', 1.5), C(11.7, 11.78, -5.8, -4.6, 'hedge', 1.0), C(11.78, 11.852, -8.2, -3.95, 'cosmos', 0.95), C(11.8265, 11.92, -12.1, -10.3, 'hedge', 1.65),
  C(10.8026, 10.8038, 13.6, 30, 'hedge', 0.95), C(11.13, 11.2365, 3.1, 6.2, 'bush', 0.95), C(11.13, 11.2445, 5.9, 13, 'bush', 0.95), C(11.26, 11.5, 3.2, 5.8, 'bush', 1.1), C(11.26, 11.5, 5.5, 8.4, 'bush', 1.1), C(11.5, 11.62, 2.95, 7.4, 'cosmos', 0.9), C(11.62, 11.74, 3.6, 8, 'ground', 0.3), C(11.8255, 11.836, 3.2, 5.0, 'bush', 1.1), C(11.826, 11.9, 17, 19.5, 'hedge', 2.2),
  // 43 돌벽 위 비탈, 44 산울타리, 45 찻길 비탈
  C(13.985, 14.2, 3.1, 6.5, 'dry', 0.12), C(14.0145, 14.018, 5.2, 6.2, 'shrub', 0.6), C(14.0205, 14.027, 5.3, 6.3, 'shrub', 0.7), C(14.031, 14.05, 5.6, 6.3, 'shrub', 0.45),
  C(12.26, 12.62, 2.75, 11, 'shrub', 0.5), { ...C(12.665, 12.7135, -7.3, -6.05, 'hedge', 0.85), loose: true }, C(12.7125, 12.732, -7.3, -5.95, 'hedge', 1.8), C(12.665, 12.732, -7.6, -5.75, 'soil', 0.05),
  B(DAERO, 3.14, 3.5, 0.02, 1.02, 'lawn', 0.2), B(DAERO, 3.5, 3.72, 0.02, 1.02, 'ground', 0.22), B(DAERO, 3.72, 4.08, 0.02, 0.5, 'dry', 0.3), B(DAERO, 3.72, 4.08, 0.46, 1.02, 'ground', 0.25), B(DAERO, 4.08, 4.66, 0.01, 0.09, 'soil', 0.06), B(DAERO, 4.08, 4.66, 0.045, 1.04, 'bush', 1.9), B(DAERO, 4.66, 5.27, 0.02, 1.02, 'lawn', 0.13), B(DAERO, 5.27, 5.46, 0.04, 1, 'lawn', 0.13), B(DAERO, 5.46, 5.76, 0.02, 1.02, 'lawn', 0.13), B(DAERO, 5.76, 6.03, 0.02, 1.02, 'ground', 0.34),
  B(DAERO2, 7.6, 7.84, 0.02, 0.4, 'ground', 0.3), { ...B(DAERO2, 7.6, 7.84, 0.34, 0.98, 'bush', 1.3), bloom: true }, B(DAERO2, 7.84, 8.16, 0.02, 0.14, 'dry', 0.12), B(DAERO2, 7.84, 8.16, 0.1, 0.86, 'lawn', 0.15), B(DAERO2, 7.84, 8.16, 0.82, 1.03, 'shrub', 0.8), B(DAERO2, 8.16, 8.42, 0.14, 0.42, 'lawn', 0.14), B(DAERO2, 8.16, 8.42, 0.38, 1.02, 'shrub', 0.7), B(DAERO2, 8.42, 8.8, 0.02, 1.02, 'lawn', 0.13),
  C(9.42, 9.86, 2.9, 5.2, 'dry', 0.34), C(9.42, 9.86, 4.4, 12.6, 'dry', 0.62), C(9.86, 10.16, 3.6, 6.4, 'dry', 0.75), C(9.86, 10.16, 2.75, 4.2, 'dry', 0.2), C(9.86, 10.16, 5.6, 15, 'bush', 1.7), C(8.8, 8.846, 5.15, 15, 'lawn', 0.14), C(8.838, 8.846, 5.2, 6.4, 'bush', 1), C(9.474, 9.488, 3.2, 6.4, 'bush', 2.6),
  C(2.6, 2.86, 15, 42, 'dry', 0.35), C(2.9, 2.99, 1.95, 13, 'soil', 0.04), C(2.6625, 2.666, 14.5, 19, 'bush', 1.7), C(2.666, 2.672, 9.5, 16, 'bush', 1.8), C(2.672, 2.682, 6.8, 12.5, 'bush', 1.8), C(2.682, 2.76, 5.8, 11, 'bush', 1.8), 
  C(6.03, 6.38, 2.6, 19.2, 'lawn', 0.12), C(6.38, 6.68, 2.6, 11.8, 'ground', 0.28), C(6.68, 6.94, 2.6, 12, 'dark', 0.5), C(6.68, 6.94, 11.6, 21.5, 'ground', 0.25),
  C(6.94, 7.27, 2.6, 12.9, 'dark', 0.9), C(7.27, 7.6, 2.6, 9.4, 'shrub', 0.55), C(7.27, 7.6, 9, 18.7, 'ground', 0.22),
];
const wallAt = (from: number, to: number, lat: number, h: number, o: Partial<HanWallDef> = {}): HanWallDef => ({ from: m(from), to: m(to), lat, h, ...o });
const lineWall = (t: [number, number, number, number][], from: number, to: number, o: Partial<HanWallDef>): HanWallDef => ({ ...wallAt(from, to, 18, 9, o), line: T3(t) });
const walls: HanWallDef[] = [
  lineWall(DAERO, 3.2, 3.74, { hedge: true, ivy: 1, top: 0.9 }), lineWall(DAERO, 3.74, 5.21, { hedge: true, ivy: 1, top: 1 }), lineWall(DAERO, 5.24, 5.334, { face: 'slab', ivy: 0.55, top: 0.8 }), lineWall(DAERO, 5.336, 5.47, { face: 'slab', ivy: 0.05 }), lineWall(DAERO, 5.5, 5.8, { hedge: true, ivy: 1, top: 1.1 }),
  lineWall(DAERO2, 7.86, 8.16, { hedge: true, ivy: 1, top: 0.9 }), lineWall(DAERO2, 8.42, 8.78, { hedge: true, ivy: 1, top: 1 }), wallAt(9.095, 9.385, 2.35, 4.5, { hedge: true, ivy: 1, top: 1.25, rough: true }), /* 성산대교 밑의 비탈 뒤로 선 돌벽과 그 위의 관 난간(참고 자료 2015-06). 높이는 어림이다 */ { from: 10210, to: 10250, lat: 9.7, h: 8, face: 'stone', cap: 0.6, bars: 'pipe', line: [[10210, 9.9, 8.2], [10240, 9.7, 8], [10250, 9.4, 7.4]] }, /* 성산대교 밑까지는 옹벽이 아니라 풀비탈 앞의 콘크리트 턱이다(hangang-sky-ten.ts) */ wallAt(10.242, 10.5, 2.75, 3.3, { face: 'slab', ivy: 0.8, shade: 0.62, hang: 0.72, wiry: true, top: 0.5, rough: true }),
  wallAt(12.26, 12.62, 2.35, 1.72, { face: 'rubble', shade: 0.5 }), wallAt(6.03, 6.38, 19, 9.9, { ivy: 0.95, bloom: true, top: 0.7 }), wallAt(6.38, 6.67, 11.6, 10.6, { ivy: 0.3 }), wallAt(6.68, 6.94, 21.3, 9.4, { hedge: true, ivy: 1, top: 1.2 }),
  wallAt(6.94, 7.27, 12.7, 9.9, { ivy: 0.12 }), wallAt(7.27, 7.62, 18.5, 10.7, { ivy: 0.5, bloom: true, top: 1 }),
];
/** 길 위로 내민 올림픽대로 상판(33, 34, 36). 옆 거리는 OSM 가운데선에서 8m, 높이는 화소로 쟀다 */
const shelves: HanShelfDef[] = [
  { from: 9420, to: 9705, line: [[9420, 15.5], [9470, 14.6], [9500, 12.9], [9560, 9], [9640, 5.9], [9705, 6]].map(([s, l], i) => [s, l, [11, 10.6, 9.8, 9.2, 8.6, 8.2][i]] as [number, number, number]), thick: 0.6, lip: 0.5, back: 2.4, post: 3.7 },
  { from: 9705, to: 9860, line: [[9705, 6, 8.2], [9760, 9.5, 7.8], [9860, 12.6, 7.8]], thick: 0.6, lip: 0.5, back: 2.6 },
  /* 고가는 성산대교를 지나서 시작한다(참고 자료 2015-06) */ { from: 10244, to: 10500, line: [[10244, 4.5, 8.8], [10276, 2.4, 8.8], [10440, 2.4, 8.8], [10500, 4.5, 8.6]], thick: 1.2, back: 2.3, post: 3.2, wide: 12 },
];
const lines: HanLineDef[] = [/* 1.3~2.65km 의 줄은 hangang-lane5.ts */
  // 2번은 닳아 거의 사라진 줄, 3번은 두 줄이 드문드문 남았다. 4번은 가운데 한 줄
  { from: 222, to: 334, lat: -0.32, color: 'yellow', w: 0.1, fade: 0.3, dash: [2.2, 2.6] }, { from: 224, to: 334, lat: 0.12, color: 'yellow', w: 0.08, fade: 0.16, dash: [1.6, 4.4] }, { from: 370, to: 820, lat: -0.26, color: 'yellow', w: 0.12, fade: 0.62, dash: [2.6, 1.7] }, { from: 370, to: 820, lat: 0.22, color: 'yellow', w: 0.12, fade: 0.72 }, { from: 820, to: 1135, lat: 0.1, color: 'yellow', w: 0.14, fade: 0.8 },
  { from: 9096, to: 9384, lat: -1.36, color: 'yellow', w: 0.1, dash: [3, 1.4] }, { from: 9096, to: 9384, lat: 0, color: 'white', w: 0.1, dash: [3, 3] }, { from: 9096, to: 9384, lat: 1.36, color: 'sky', w: 0.1 },
  { from: 11980, to: 12240, lat: -3.7, color: 'sky', w: 0.15 }, { from: 12600, to: 12830, lat: -5.25, color: 'sky', w: 0.15 }, { from: 12600, to: 12750, lat: -3.7, color: 'worn', w: 1.15 }, { from: 12830, to: 13070, lat: -4.05, color: 'sky', w: 0.13 },
  { from: 10758, to: 10793.4, lat: 8.6, color: 'white', w: 0.13 }, { from: 13082, to: 13208, lat: -4.05, color: 'yellow', w: 0.13 }, { from: 13082, to: 13208, lat: -5.0, color: 'yellow', w: 0.13 }, { from: 13082, to: 13208, lat: -1.93, color: 'yellow', w: 0.13 },
  { from: 11790, to: 11980, lat: -2.14, color: 'sky', w: 0.15 }, { from: 12085, to: 12140, lat: 2.05, color: 'white', w: 0.1 }, { from: 13220, to: 13600, lat: -3.46, color: 'sky', w: 0.15 }, { from: 13600, to: 13980, lat: -5.0, color: 'sky', w: 0.15 }, { from: 13220, to: 13980, lat: 2.75, color: 'sky', w: 0.15 }];
/** 노면 글씨. 닳아 읽히지 않는 것은 남은 모양으로 짐작했다 */
const K = (text: string, s: number, lat: number, w: number, l: number, turn: 0 | 180 = 0, wear = 0.35, color?: string): HanMarkDef => ({ text, s, lat, w, l, turn, wear, ...(color ? { color } : {}) });
/** 건널목의 세로 막대 */
const zebra = (s: number, a: number, b: number, l: number): HanMarkDef[] => Array.from({ length: Math.floor((b - a) / 0.82) + 1 }, (_, i) => K('=', s, a + 0.2 + i * 0.82, 0.44, l, 0, 0.12));
const marks: HanMarkDef[] = [
  ...zebra(11247, -3.1, 2.1, 3.2), ...zebra(13441.8, -2.9, 2.7, 1.9), ...zebra(13444.1, -3.3, 2.4, 1.9),
  K('20', 5324, -1, 1.5, 2.4, 180), K('20', 9172.4, -6.4, 1.5, 2.2, 180),
  // 4번: 짙은 바탕의 흰 글씨. 둘째 줄의 앞 두 글자는 화면 밖이라 인증센터 이름으로 채웠고, 거리 숫자는 보이지 않아 km 만 둔다
  { ...K('=', 888.1, -1.1, 1.75, 2.3, 0, 0.1, '#77766a') }, K('인증센터', 887.3, -1.05, 1.2, 0.46, 180, 0.12), K('아라한강갑문', 887.85, -1.05, 1.5, 0.42, 180, 0.12), K('km', 888.65, -0.62, 0.52, 0.34, 180, 0.12),
  K('서행', 11233.6, -1.15, 1.35, 3.6, 180, 0.3), K('^', 11234.4, 1.15, 0.8, 3.4, 0, 0.25), K('=', 11241.5, 1.1, 2.0, 0.3), K('M5', 11823.6, -3.2, 0.42, 0.42, 0, 0.1), K('보행', 11828.5, -3.15, 0.6, 1.6, 180, 0.2),
  K('^\n14km\n=\n김포갑문', 11826, -1.2, 1.2, 2.6, 180, 0.75), K('^\n2.0km\n=\n여의도', 11826, 1.15, 1.2, 2.6, 0, 0.8),
  // 37번 노면 글씨: 마주 오는 쪽에서 읽는 닳은 글씨라 뜻을 다 읽지 못했다. 보이는 획과 자리만 따른다(먼 두 줄은 어림)
  K('=', 10786.6, -0.95, 0.44, 3, 0, 0.6), K('=', 10786.6, -0.06, 0.44, 3, 0, 0.6), K('=', 10786.6, 0.83, 0.44, 3, 0, 0.6), K('ㅌ', 10789, 0.75, 0.8, 1.8, 180, 0.5), K('ㅐ', 10789, -0.12, 0.5, 1.8, 180, 0.5), K('ㄹ', 10789, -1.02, 0.8, 1.8, 180, 0.5), K('=', 10790.5, -1.0, 1.6, 0.34, 0, 0.5), K('O', 10790.5, 0, 0.5, 0.7, 0, 0.4), K('^', 10792.6, 0.65, 0.6, 4.9, 0, 0.5), K('▶', 10792, 1.1, 0.5, 1.8, 0, 0.5), K('X', 10793.5, -0.15, 1.1, 0.9, 0, 0.5), K('▼', 10792.3, -0.1, 0.6, 1.0, 0, 0.5), K('자전거', 10796.6, -0.12, 2.7, 3.2, 180, 0.7), K('천천히', 10800.6, -0.12, 2.7, 3.7, 180, 0.7),
  ...[10759, 10761.6, 10764.2, 10766.8, 10769.4, 10772, 10774.6, 10777.2, 10779.8, 10782.4, 10785, 10787.6, 10790.2, 10792.8].map((s) => K('=', s, 11.2, 5.2, 0.14, 0, 0.3)),
  K('자전\n거', 12120.8, 1.06, 1.54, 4.6, 0, 0.45), K('자전거', 12130, -1.6, 1.6, 3.2, 180, 0.5), K('보행', 12934, -3.2, 1.0, 3.2, 180, 0.7), K('^', 13137, 0, 0.42, 3, 0, 0.3),
  K('<>', 13437, -1.9, 1.0, 2.4, 0, 0.15), K('=', 13439, 1.45, 2.4, 0.4, 0, 0.1), K('자전거', 13738, 1.3, 1.5, 3.4, 0, 0.6), K('자전거', 13743, -2, 1.5, 3.4, 180, 0.6),
];

// ---------------------------------------------------------------- 길가
const pave = (from: number, to: number, a: number, b: number, mat: Extract<W, { kind: 'pave' }>['mat']): W => ({ kind: 'pave', from: m(from), to: m(to), lat: [a, b], mat });
/** 바닥은 그리지 않고 풀만 비운다 */
const hush = (from: number, to: number, a: number, b: number): W => ({ kind: 'pave', from: m(from), to: m(to), lat: [a, b], mat: 'concrete', hidden: true });
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<W, { kind: 'green' }>['leaf']): W => ({ kind: 'green', from: m(from), to: m(to), lat: [a, b], h, leaf });
const mown = (from: number, to: number, a: number, b: number): W => ({ kind: 'mown', from: m(from), to: m(to), lat: [a, b] });
type Tree = Exclude<Extract<W, { kind: 'trees' }>['species'], 'sapling'>;
/** tall 은 나무의 키(m) */
const BIG_TREE: Partial<Record<string, 'broad-tree' | 'spread-tree' | 'weeping'>> = { zelkova: 'broad-tree', green: 'spread-tree', cherry: 'broad-tree', willow: 'weeping' };
const trees = (from: number, to: number, lat: number, gap: number, tall: number, species: Tree): W => ({ kind: 'trees', from: m(from), to: m(to), lat, gap, size: tall / MODEL_HEIGHT[species], species });
/** 참고 자료에서 자리를 잰 나무 한 그루 */
const one = (km: number, lat: number, tall: number, species: Tree): W => ({ kind: 'trees', from: m(km), to: m(km) + 0.5, lat, gap: 5, size: tall / MODEL_HEIGHT[species], species });
const prop = (type: Extract<W, { kind: 'prop' }>['type'], s: number, lat: number, to?: number, text?: string): W => ({ kind: 'prop', type, s, lat, to, text });

type Leaf = Extract<W, { kind: 'green' }>['leaf'];
const at0 = (e: [number, number][], s: number) => { for (let i = 0; i < e.length - 1; i++) if (s <= e[i + 1][0]) { const [a, b] = [e[i], e[i + 1]], u = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * u; } return e[e.length - 1][1]; };
/** 비탈 끝이 바뀌는 덮개를 12m 토막의 풀띠로 */
const band = (q: HanCoverDef, leaf: Leaf, h: number, f0 = q.lat[0], f1 = q.lat[1]): W[] => { if (!q.edge) return [{ kind: 'green', from: q.from, to: q.to, lat: [f0, f1], h, leaf }]; const out: W[] = []; for (let s = q.from; s < q.to; s += 12) { const e = at0(q.edge, Math.min(q.to, s + 6)) - 2.6; out.push({ kind: 'green', from: s, to: Math.min(q.to, s + 12), lat: [2.6 + e * f0, 2.6 + e * f1], h, leaf }); } return out; };
const NEW = (q: HanCoverDef): W[] | null => {
  if (q.from > 12000) return null;
  if (q.edge && (q.look === 'lawn' || (q.look === 'ground' && q.lat[0] < 0.1)) ) return q.lat[1] > 0.95 ? [...band(q, 'sward', 0.32, q.lat[0], 0.9), ...band(q, 'brow', 1.5, 0.88, 1.06)] : band(q, 'sward', 0.32);
  if (q.edge && (q.look === 'shrub' || q.look === 'ground')) return band(q, 'brow', 1.5);
  if (q.edge && q.look === 'dry') return q.lat[1] > 0.3 ? band(q, 'heath', 0.55) : band(q, 'hay', 0.2);
  if (q.look === 'lawn' || q.look === 'ground') return band(q, 'sward', 0.32);
  if (q.look === 'dry' && q.from > 9400 && q.from < 9560 && q.h < 0.7) return q.lat[0] < 3 ? band(q, 'hay', 0.25) : band(q, 'rank', 0.8);
  if (q.look === 'dry' && q.h <= 0.2) return band(q, 'hay', 0.2);
  if (q.look === 'hedge') return band(q, q.from > 11400 && q.from < 11720 ? 'dense' : 'clipped', q.h * 1.05);
  if (q.look === 'cosmos') return band(q, 'cosmos', 0.9);
  if (q.look === 'bush' && q.from > 11000 && q.from < 11300) return q.lat[0] < 5 ? band(q, 'dense', 1.0) : band(q, 'scrub', 0.7);
  return null;
};
const covers = covers0.filter((q) => !NEW(q));
const wayside: W[] = ([
  ...covers0.flatMap((q) => NEW(q) ?? []),
  // 잔디와 관목을 따로 덮는 비탈에는 공용 풀을 두지 않는다
  ...covers.filter((q) => q.look !== 'bush').map((q): W => ({ kind: 'pave', from: q.from, to: q.to, lat: q.edge ? [2.7, Math.min(...q.edge.filter((_, i) => (q.edge![i + 1]?.[0] ?? 1e9) > q.from && (q.edge![i - 1]?.[0] ?? -1e9) < q.to).map(([, l]) => l)) + 1.5] : [q.lat[0] + 0.3, q.lat[1] - 0.3], mat: 'concrete', hidden: true })),
  // 큰 관목이 덮은 비탈: 바닥은 낮은 덮개, 위는 공용 관목 모형
  ...covers.filter((q) => q.look === 'bush').map((q): W => { const w = q.edge ? q.edge.filter((_, i) => (q.edge![i + 1]?.[0] ?? 1e9) > q.from && (q.edge![i - 1]?.[0] ?? -1e9) < q.to).map(([, l]) => l) : []; const top = w.length ? Math.min(...w) : 0; return { kind: 'green', from: q.from, to: q.to, lat: q.edge ? [2.6 + (top - 2.6) * q.lat[0], 2.6 + (top - 2.6) * q.lat[1]] : q.lat, h: q.h * 1.15, leaf: 'dark', sure: true }; }),
  // 10번 자료의 비탈에는 큰 나무가 없다(위성 나무 키 지도에는 있다)
  { kind: 'pave', from: 2630, to: 2740, lat: [42, 62], mat: 'concrete', hidden: true },
  // 나란한 길 밑에는 풀과 덤불을 두지 않는다
  ...strips.filter((q) => q.bounds).flatMap((q) => q.bounds!.slice(1).map(([s, l, h], i): W => { const [s0, l0, h0] = q.bounds![i]; return { kind: 'pave', from: s0, to: s, lat: [Math.max(l, l0), Math.max(Math.min(h, h0), Math.max(l, l0) + 0.5)], mat: 'concrete', hidden: true }; })),
  ...strips.filter((q) => !q.bounds).map((q): W => ({ kind: 'pave', from: q.from, to: q.to, lat: q.lat, mat: 'concrete', hidden: !!q.skin })),
  // 아라한강갑문 앞 광장과 들판(1~4)
  one(0.0098, -8.3, 4.2, 'young-zelkova'), one(0.0117, -9, 4.6, 'young-zelkova'), { ...green(0.004, 0.2, 9.6, 34, 0.7, 'daisy'), sure: true } as W, { ...green(0.03, 0.2, 2.6, 4.6, 0.5, 'daisy'), sure: true } as W, { ...green(0.012, 0.05, -7.6, -4.6, 0.9, 'hedge') }, green(0.05, 0.22, -7, -2.6, 0.8, 'daisy'),
  { ...green(0.225, 0.334, 2.7, 13, 0.75, 'daisy'), sure: true } as W, { ...green(0.225, 0.334, -13, -2.9, 0.7, 'daisy'), sure: true } as W, { ...green(0.37, 0.82, 4.4, 15, 0.8, 'daisy'), sure: true } as W, { ...green(0.37, 0.82, -16, -4.3, 0.8, 'daisy'), sure: true } as W, { ...green(0.82, 1.06, 4.4, 13, 0.6, 'daisy'), sure: true } as W, { ...green(0.82, 1.06, -18, -8.5, 0.6, 'daisy'), sure: true } as W, mown(0.368, 1.08, -4.5, 4.4), mown(0.82, 1.08, -8.6, 4.4),
  { ...one(0.8919, -5.2, 7.9, 'slim'), stake: true } as W, one(0.65, 5.4, 6.4, 'zelkova'),
  // 1번 마당과 회전교차로 앞의 자투리: 마당 바닥을 뚫는 길가 풀을 비운다. 2·3번 들판은 낮은 풀 위의 흰 꽃밭
  hush(-0.01, 0.008, -13, 4), hush(0.008, 0.014, -13, 5.6), hush(0.014, 0.022, -7, 7.6), hush(0.022, 0.03, -3, 8.8), hush(0.03, 0.11, 1.5, 4.4), mown(-0.01, 1.08, -40, 40), { ...green(1.45, 1.7, -17, -5.4, 0.8, 'daisy'), sure: true } as W, mown(1.36, 1.72, -20, -1),
  one(0.336, -21, 9.5, 'willow'), one(0.338, -12, 9.5, 'zelkova'), one(0.341, -15.5, 8, 'zelkova'), one(0.313, 20, 7.5, 'cherry'), one(0.322, 17, 6, 'cherry'), one(0.345, 16, 5, 'cherry'), { ...one(0.5924, -9.8, 9.4, 'slim'), tint: [0.42, 0.5, 0.5] } as W, { ...one(0.5974, -14.7, 6.9, 'slim'), tint: [0.42, 0.5, 0.5] } as W, one(0.62, 8.3, 6.8, 'young-zelkova'),
  // 둑 밑의 풀밭(6~9)
  // 6번 왼쪽: 화면 끝에 걸린 큰 나무, 풀밭의 떨기 둘과 어린 나무, 그 뒤의 나무들. 12번 오른쪽: 비탈 앞의 짙은 덤불과 위쪽 나무 줄(거리와 키는 참고 자료의 화소로 잰 어림)
  one(1.4815, -18.5, 10.5, 'zelkova'), one(1.498, -27, 3.2, 'cherry'), one(1.513, -28, 3, 'cherry'), { ...one(1.494, -6.9, 5.4, 'poplar'), stake: 'thin' } as W, one(1.524, -6.6, 6.6, 'willow'), one(1.533, -5.6, 6.2, 'zelkova'),
  { ...green(3.2555, 3.2635, 13, 19, 3.2, 'dense'), sure: true } as W, one(3.2575, 17, 4.2, 'cherry'), trees(3.294, 3.33, 26.5, 9, 4.6, 'cherry'), trees(3.334, 3.4, 21.5, 9, 4.4, 'cherry'),
  // 5번: 갈림목의 낮은 풀과 오른쪽 버드나무 둘(마당은 hangang-yards.ts)
  one(1.2105, 19.5, 12, 'willow'), one(1.22, 18, 8.4, 'willow'), { ...green(1.1853, 1.2, 3, 11, 0.55, 'daisy'), sure: true } as W, hush(1.128, 1.186, 1.5, 5.5), hush(1.165, 1.35, -14, -2.15), mown(1.08, 1.36, -30, 30), { ...green(1.06, 1.142, 4.4, 13, 0.45, 'daisy'), sure: true } as W, { ...green(1.06, 1.168, -18, -4.4, 0.45, 'daisy'), sure: true } as W,
  /* 한강갑문 부스 뒤 느티나무(2015-06 참고 자료) */ one(0.001, -16.6, 5, 'zelkova'), one(0.0045, -17.4, 5.4, 'zelkova'), trees(1.5, 2.6, 32, 9, 8, 'zelkova'), green(1.45, 2.3, 18, 27, 1.2, 'brow'), green(2.3, 2.54, 21.6, 25, 1.5, 'brow'), green(1.8, 2.1, -15, -7.6, 1.9, 'rank'), green(2.1, 2.58, -8.6, -5.8, 2.3, 'dense'), green(1.45, 2.1, -7.8, -2.6, 0.2, 'hay'), green(2.1, 2.58, -5.9, -2.6, 0.2, 'hay'), { ...one(1.78, -4.4, 5.6, 'poplar'), stake: 'thin' } as W, { ...one(1.791, -3.6, 4.4, 'poplar'), stake: 'thin' } as W, one(2.075, -5.6, 7, 'young-zelkova'), one(2.0745, -12.5, 9.5, 'zelkova'), one(2.096, -5.7, 9.2, 'young-zelkova'), one(2.369, -6.4, 9.6, 'zelkova'), one(2.386, -6.6, 8, 'zelkova'),
  // 방화대교 아래 광장(10, 11)
   prop('racks', 2976, -16, 2992), prop('racks', 2984, -22, 3000), one(2.681, -13, 7.4, 'willow'), one(2.672, -14, 7, 'willow'), one(2.704, -8.4, 6.6, 'zelkova'), mown(2.76, 2.9, 1.9, 14), mown(2.99, 3.1, 1.9, 14), green(2.72, 2.88, -20, -13, 1.6, 'tall'),
  pave(3.2, 3.5, 2.3, 3.1, 'grate'), { kind: 'trees', from: 3551, to: 4080, lat: -3.4, gap: 7.375, size: 5.9, species: 'young-zelkova', stake: 'thin' }, trees(3.24, 3.42, -23, 12, 9.4, 'zelkova'), trees(3.5, 3.7, -13, 7, 9, 'green'), trees(3.504, 3.7, -17, 8, 9.6, 'zelkova'), trees(3.704, 4.0, -12.5, 8.5, 5.6, 'zelkova'), green(3.5, 3.72, -13.2, -11.6, 1.1, 'dense'), green(3.75, 3.82, -10, -8, 1.9, 'dense'), green(3.85, 3.9, -9.8, -8.2, 1.2, 'dense'), green(3.93, 4.1, -10, -8, 1.7, 'dense'), mown(3.14, 3.5, -30, -6), mown(3.5, 4.142, -9, -2.2),
  // 한강 바로 옆 둑길(15~36)
  { ...green(3.72, 4.08, 2.9, 7, 0.5, 'sedge'), sure: true } as W, green(4.1452, 4.149, -10, -7, 1.9, 'dark'), green(5.92, 5.9225, -6.4, -4.8, 1.3, 'dark'), green(4.08, 4.142, -3.9, -2.3, 0.7, 'daisy'), green(4.2, 5.3, -5.4, -4.4, 0.6, 'sedge'), one(4.148, 8.7, 8, 'zelkova'), one(5.331, 5, 4.4, 'cherry'), trees(4.76, 4.95, 54, 9, 12, 'green'), trees(7.93, 8.1, 30, 7, 8, 'green'), trees(9.87, 10.16, 9.5, 5.5, 5.6, 'zelkova'), trees(9.872, 10.16, 13.5, 6, 6.4, 'green'), green(5.45, 5.75, -5.2, -4.4, 0.45, 'sedge'), green(6.22, 6.68, -5.3, -4.4, 0.6, 'sedge'), green(6.98, 7.6, -5.3, -4.4, 0.6, 'sedge'), mown(4.0, 9.15, -9, -3.9), mown(4.55, 9.15, 1.9, 30), mown(9.15, 10.5, -8, 1),
  mown(9.45, 10.15, 1.9, 24), mown(9.1, 9.38, -3.9, -1.5), green(9.13, 9.35, -3.3, -1.75, 0.32, 'sedge'),
  pave(7.9, 8.2, 3.12, 3.86, 'grate'),
  // 38번: 짧은 잔디와 참고 자료에 보이는 나무만. 오른쪽 안은 농구장 바닥
  mown(10.85, 11.11, 1.9, 40), mown(10.85, 10.95, -44, -1.9), one(10.9407, -5.2, 4.5, 'young-zelkova'), one(10.9422, -5.6, 3.3, 'young-zelkova'), one(10.9552, -9.2, 4.9, 'zelkova'), one(10.9585, -8, 4, 'zelkova'), one(10.9658, -3.9, 4.8, 'young-zelkova'), one(10.9412, 7.8, 3.9, 'cherry'), one(10.9482, 7.7, 5.8, 'zelkova'), one(10.9615, 11, 6, 'zelkova'), green(10.965, 10.969, 9, 11.4, 1.1, 'dense'), pave(10.94, 10.975, 18, 34, 'concrete'),
  // 양화한강공원(39~42)
  mown(10.95, 12.0, -40, 16), pave(11.2375, 11.262, 2.2, 5.6, 'concrete'), one(11.2335, -19.5, 11, 'zelkova'), one(11.254, -22, 10.2, 'zelkova'), trees(11.266, 11.43, -13.5, 19, 9, 'zelkova'), one(11.2493, 13.2, 9.4, 'zelkova'), trees(11.272, 11.42, 8.2, 19, 8.4, 'zelkova'),
  one(11.535, -9.6, 9, 'zelkova'), one(11.5365, -20, 9.4, 'zelkova'), trees(11.556, 11.7, -10, 18, 8.4, 'zelkova'), one(11.542, 9.4, 8.6, 'zelkova'), trees(11.559, 11.7, 9.2, 17, 8.4, 'zelkova'), { ...green(11.5, 11.62, 7.2, 9.2, 1.3, 'tall'), sure: true } as W,
  { ...one(11.8252, -8.9, 6, 'cherry'), stake: true } as W, one(11.8335, -13.2, 6.6, 'cherry'), trees(11.83, 11.95, 24, 5.2, 6.8, 'zelkova'), trees(11.832, 11.95, 28, 5.6, 7.8, 'green'), trees(11.846, 11.95, 21.6, 7, 5.2, 'cherry'), pave(11.874, 11.926, 8.4, 15.6, 'asphalt'), 
  // 당산철교 밑과 돌벽 길(42, 43). 봄 참고 자료의 마른 억새는 여름 풀로 바꾼다
  { ...green(12.06, 12.127, 2.6, 7, 0.95, 'tall'), sure: true } as W, { ...green(12.0, 12.08, -26, -10, 0.9, 'tall'), sure: true } as W, { ...green(12.085, 12.128, -27, -17.6, 0.7, 'sedge'), sure: true } as W, { ...green(12.129, 12.24, -30, -16.4, 0.7, 'sedge'), sure: true } as W, one(12.156, 6, 5, 'zelkova'), one(12.17, 9, 5, 'zelkova'), one(12.184, 5.6, 5, 'zelkova'), one(12.139, -21, 5.6, 'cherry'), one(12.158, -20, 5, 'cherry'), one(12.166, -24, 5, 'cherry'),
  mown(12.2, 12.62, -11, 0),
  { ...green(12.26, 12.6, -11, -7.6, 0.85, 'tall'), sure: true } as W, { ...green(12.26, 12.6, -7.8, -5.1, 0.85, 'sedge'), sure: true } as W, trees(12.262, 12.62, 10.4, 7.2, 6.2, 'cherry'),
  // 여의도한강공원(44~56)
  // 37번: 낮은 풀밭의 큰 나무, 길가 덤불, 진입로(아스팔트)와 주차장, 운동장 앞 산울타리와 나무
  mown(10.76, 10.95, -44, -4.7), one(10.793, -7.9, 5.4, 'zelkova'), one(10.7945, -10.4, 4.9, 'zelkova'), one(10.7965, -6.4, 4.4, 'zelkova'), one(10.8015, -8.2, 5, 'zelkova'), one(10.8125, -7.4, 4.2, 'zelkova'), green(10.7985, 10.85, -9, -5.1, 1.7, 'hedge'), pave(10.7955, 10.8012, 2.0, 24, 'asphalt'), pave(10.744, 10.7955, 7.6, 24, 'asphalt'), one(10.7895, 14.4, 6.9, 'cherry'), one(10.807, 17.5, 8.6, 'zelkova'), one(10.819, 8.4, 6.8, 'zelkova'), one(10.806, 33, 6.4, 'cherry'), mown(10.8, 10.86, 2, 14),
  mown(12.6, 14.2, -24, 24), mown(13.24, 13.98, -90, -24), mown(13.62, 13.86, 24, 60), trees(12.86, 13.05, 24, 9, 7, 'cherry'), pave(13.08, 13.21, 3.1, 3.58, 'grate'), pave(13.438, 13.448, -14, -3.95, 'concrete'), { ...green(13.434, 13.4375, -9.2, -7.6, 0.8, 'sedge'), sure: true } as W, { ...green(13.7275, 13.741, -9.6, -8.5, 0.8, 'sedge'), sure: true } as W, { ...green(13.26, 13.7, -30, -18.5, 0.8, 'tall') }, one(13.455, 12.5, 4.6, 'cherry'), one(13.5, -8.6, 4.8, 'slim'), one(13.739, -9.6, 5.1, 'slim'), one(13.7465, -9.4, 5.4, 'cherry'),
  // 49번: 앞쪽 큰 나무 둘과 작은 나무 하나, 보도 앞 낮은 덤불. 큰 나무의 키는 참고 자료 밖으로 나가 어림이다
  one(14.0191, -5.6, 9, 'young-zelkova'), one(14.0197, 5.2, 7, 'young-zelkova'), one(14.0279, -5.5, 3.4, 'slim'), mown(13.985, 14.2, -40, 6.5),
  // 2번 왼쪽 멀리: 참고 자료에 보이는 나무(난수 순서를 바꾸지 않게 끝에 둔다)
  one(0.3195, -22.4, 9.6, 'zelkova'), one(0.3195, -33.5, 9.6, 'zelkova'), one(0.319, -45.1, 8, 'zelkova'), one(0.303, -50.3, 6, 'zelkova'),
] as W[]).map((w) => {
  if (w.kind === 'green' && w.leaf === 'daisy' && w.from < 1800) return { ...w, leaf: 'fleabane' as const, h: 0.95 };
  // 0~14.5km 의 가까운 큰 나무: 키와 자리는 그대로 두고 새 모형으로 바꾼다. 느티나무는 둥근 것, 비탈 위와 넓게 퍼진 것은 옆으로 퍼진 것
  if (w.kind === 'trees' && w.from < 14500 && BIG_TREE[w.species]) return { ...w, size: w.size * MODEL_HEIGHT[w.species], species: w.species === 'zelkova' && w.lat > 0 && w.from < 3000 ? 'spread-tree' as const : BIG_TREE[w.species]! };
  return w;
});

const L = (from: number, to: number, lat: number, gap = 36): HanLampDef => ({ from: m(from), to: m(to), lat, gap });
const lamps: HanLampDef[] = [
  L(1.6546, 2.6, -2.55, 60), L(3.254, 3.5, -3.1, 60), L(3.558, 3.95, 2.9, 50.2), L(4.192, 5.6, 3.2, 48), L(5.61, 6.7, 3.2, 48), L(6.8005, 6.805, 3.9, 48), { ...L(5.56, 6.37, 20.6, 46), road: 8.9 }, { ...L(7.28, 7.74, 20, 48), road: 9.7 }, L(7.1595, 7.58, 3.4, 48), L(7.7, 7.9, -4.7, 48), L(7.98, 8.8, 3.6, 48), L(9.2, 9.4, -2.6, 48), { ...L(9.47, 9.93, 4.2, 48), h: 8, bands: true }, L(10.353, 10.5, 2.4, 48), { ...L(3.16, 3.5, 33, 48), road: 11 }, { ...L(3.52, 5.2, 19.5, 48), road: 6.8 }, { ...L(5.5, 5.55, 19, 48), road: 7 }, { ...L(8.0, 8.75, 27, 48), road: 9 }, { ...L(11.194, 11.5, 14.2, 49), road: 3.4 }, { ...L(11.5425, 11.75, 10.7, 49), road: 2.4 }, { ...L(11.829, 11.98, 2.75, 48), h: 8.4, out: true }, { ...L(12.14, 12.24, 2.75, 44), h: 7.6 }, { ...L(12.28, 12.6, 4.4, 48), h: 8 }, { ...L(12.87, 13.03, 10.4, 40), road: 2.6 }, L(14.004, 14.5, 3.5, 40), 
  { ...L(10.812, 10.87, 2.7, 45), h: 8.2 }, { ...L(10.9585, 10.97, 4.5, 45), h: 5.8 },
];
const O = (type: HanPropDef['type'], s: number, lat: number, turn = 0): HanPropDef => ({ type, s, lat, turn });
const props: HanPropDef[] = [
  O('walk-bike', 4164, 2.75), { ...O('chevron', 299.5, -3.25, 4), h: 1.1 }, { ...O('chevron', 306, -2.9, 0), h: 1.1 }, { ...O('chevron', 313, -2.8, -4), h: 1.1 }, { ...O('bike-post', 307, -5.1, 40), k: 1.3 }, O('tri-sign', 333, 2.8), O('blue-post', 8839, 3.8), { ...O('chevron', 909, 3.6, 0), h: 1.1, color: 'left' }, { ...O('brown-guide', 885.9, -2.5, 60), h: 2.5 }, O('straw-shade', 2664, 9.1), O('straw-shade', 2669, 6), O('straw-shade', 2674, 4.2), O('straw-shade', 2684, 4), O('bench', 2664.5, 7.6, -30), O('bench', 2669.5, 4.9, -30), O('bench', 2675, 3.4, -30), O('flower-pot', 2666, 10.4), O('flower-pot', 2670.5, 7.6), O('flower-pot', 2672.5, 7), O('flower-pot', 2674.5, 6.4), O('blue-board', 2700, -7.4), O('blue-post', 3259.3, 4.4), O('blue-board', 4145, -6, 90), O('blue-board', 4146.6, -6, 90), O('blue-board', 2703, -8.2), O('bike20', 10051.6, 2.25), O('blue-post', 6210.3, 4.3), O('warn-lamp', 7399.5, 3.4), 
  // 37번 양화한강공원: 매점, 볼라드, 주차 칸(자리는 참고 자료 화소로 잰 값. 매점 상표와 천막 글씨는 뺐다)
  O('park-store', 10803, 0), O('bollard', 10795.0, 6.3), O('bollard', 10794.4, 7.6), O('bollard', 10794.6, 8.9), ...[9.5, 11, 12.5, 14].map((l) => O('wheel-stop', 10794.2, l)), O('wood-post', 10797.4, -4.3), O('wood-post', 10802, -4.45), { ...O('transmission', 11014, -193.6, 20), h: 113 },
  O('walk-bike', 11856, -5.0), O('blue-board', 11853, -5.3), O('lot-sign', 11828.85, 2.75), O('park-booth', 11846, 9.4),
  O('round-pier', 12126.2, -10.7), O('round-pier', 12118.9, -12.3), O('rail-pier', 12138.5, 23.5), O('planter', 12156, 6), O('planter', 12170, 9), O('planter', 12184, 5.6), O('mirror', 12421, -4.95),
  { ...O('globe-lamp', 12944, -7), h: 6.5 }, O('plate-lamp', 13104.5, -11.7), O('plate-lamp', 13150.3, -11.7), O('plate-lamp', 13196.4, -15.2), O('spike-pole', 13126.4, 2.1), O('spike-pole', 13154.7, 2.0), O('spike-pole', 13191.7, 2.0), ...[13439.2, 13491, 13541, 13591, 13641, 13691, 13775, 13825, 13875, 13925].map((s): HanPropDef => ({ ...O('globe-lamp', s, s < 13440 ? -12.7 : s < 13600 ? -11.2 : -13.4), h: 6.3 })),
  O('blue-board', 13453.5, -17.5, 20), O('hydrant', 13432.2, -4.8),
  O('sails', 13428, 0),
  
  O('river-sign', 43640, 5),
];
const hangangParts: HangangDef = { meet: ['염창교', '청담1교'], /* 8.87km 오른쪽: 참고 자료의 상판 이음매는 지도의 다리 끝보다 60m 서쪽에서 시작한다. 참고 자료에도 그 밑이 비어 있다 */ beds: MORE_BEDS, /* 4.38km: 지도의 건너는 다리는 참고 자료보다 5m 서쪽이고 물가 전망대와 어긋나 있다 */ slide: [{ at: [-16339.8, -3195.7], by: [4.8, 2.2], drop: 2, end: [-16335.4, -3185.5], w: 5.2 }], redraw: SPOT_ROADS, stretch: [{ n: '염창교', at: [-12744.1, -459], pts: [[-12763.2, 16.6, -476.3], [-12779, 16.6, -490.5], [-12793, 16.6, -503.2]] }, /* 19.85km: 노량대교 동쪽 끝과 땅 위 찻길 사이. 찻길이 자전거길 옆에서 낮은 땅으로 꺼지던 곳을 상판으로 잇는다. 내려가는 기울기는 두 끝의 높이를 고르게 나눈 어림이다 */ { n: '노량대교', at: [-4111.2, 4834], pts: [[-4097.6, 16.7, 4845.5], [-4084, 16, 4857], [-4070.4, 15.2, 4868.4], [-4056.8, 14.4, 4879.9], [-4043.4, 13.6, 4890.3], [-4030, 12.7, 4900.7], [-4020, 12.35, 4908.5]] }, /* 16.66km 샛강 다리 옆 진입로: 자전거길에 붙어 비워 둔 찻길을 상판으로 잇는다. 높이는 어림이다 */ { n: '', at: [-6904, 3583.9], pts: [[-6898, 9.2, 3593.2], [-6891.3, 9.2, 3600], [-6884, 9.2, 3605]] }, { n: '', at: [-6919, 3557.5], pts: [[-6925, 9.35, 3547.6], [-6929.6, 9.35, 3538], [-6932, 9.35, 3532.5]] }], rails, strips, lamps, props, covers, walls, shelves, lines, marks };

/** 둑과 옹벽: 30m 간격 고도 자료가 뭉갠 올림픽대로 쪽 비탈을 세운다(높이는 참고 자료를 보고 어림) */
/** 길가에서 곧게 오르는 비탈과 그 위 찻길 높이의 땅. rise 는 벽 발치, top 은 찻길 */
const slope = (from: number, to: number, lat: number, rise: number, top: number): ReliefDef[] => [{ from: m(from), to: m(to), lat: [lat, lat + 1.5], dy: rise, slope: 5.4, ramp: 6 }, { from: m(from), to: m(to), lat: [lat + 4, lat + 30], dy: top, slope: lat + 1.6, ramp: 6 }];
const daero = (t: [number, number, number, number][], from: number, to: number, slope = 5.2): ReliefDef => ({ from: m(from), to: m(to), lat: [5, 60], dy: 0, slope, ramp: 4, line: t.map(([s, l, a, h]) => [s, l, a, Math.max(a, h - 1.2)]) });
const relief: ReliefDef[] = [
  { from: 14000, to: 14110, lat: [3, 34], dy: 0, ramp: 14 },
  { from: 0, to: 215, lat: [6, 60], dy: -0.1, ramp: 20 },
  { from: 10746, to: 10812, lat: [22, 40], dy: 0.25, slope: 7.5, ramp: 10 },
  { from: 13095, to: 13260, lat: [30, 36], dy: 1.0, slope: 5, ramp: 25 },
  daero(DAERO, 3.14, 6.03), { from: 2600, to: 2850, lat: [5, 60], dy: 0, slope: 15, ramp: 20, line: [[2600, 36, 6, 7], [2850, 40, 5.5, 6.5]] }, { from: 8820, to: 9060, lat: [6, 34], dy: -1.2, ramp: 14 }, daero(DAERO2, 7.6, 8.796), daero(DAERO2, 8.8, 8.82, 7), { from: m(9.42), to: m(10.16), lat: [5, 60], dy: 0, slope: 5.2, ramp: 8, lip: 16, line: [[9420, 17, 5, 10], [9500, 15.4, 4.6, 9], [9560, 11.4, 4.2, 8.6], [9640, 8.4, 3, 8], [9705, 8.4, 3, 7.6], [9760, 12.1, 4, 7.4], [9860, 15.2, 4.6, 7.4], [9880, 15, 5, 7.4], [10160, 15, 5.4, 8]] },
  { from: m(10.17), to: m(10.5), lat: [2.9, 60], dy: 0, slope: 2.9, ramp: 4, lip: 14, line: [[10170, 3.4, 2.4, 8], [10500, 3.4, 2.4, 8]] }, { from: m(1.45), to: m(2.58), lat: [5, 60], dy: 0, slope: 9, ramp: 20, line: [[1450, 31, 6.4, 7], [1773, 31, 6.6, 7.4], [2080, 29.1, 5.8, 6.6], [2364, 28.4, 6, 7], [2580, 27, 5, 6]] },
  ...slope(6.03, 6.38, 19, 5.9, 8.9), ...slope(6.38, 6.68, 11.6, 3.2, 9.4), ...slope(6.68, 6.94, 21.3, 7.9, 8.2), ...slope(6.94, 7.27, 12.7, 6.6, 8.9), ...slope(7.27, 7.6, 18.5, 6, 9.7),
  // 양화한강공원 옆 올림픽대로(39, 40), 43 돌벽 위 비탈(꼭대기는 화소로 어림), 45 여의서로와 왼쪽 풀 둔덕
  { from: 11130, to: 11790, lat: [5, 60], dy: 0, slope: 5.2, ramp: 10, line: ROAD39.map(([s, l, h]) => [s, l, h, h + 0.1]) }, { from: 12262, to: 12618, lat: [5, 60], dy: 0, slope: 3.2, ramp: 4, line: [[12262, 11, 8.4, 8.6], [12618, 11, 8.4, 8.6]] },
  { from: 12085, to: 12240, lat: [-60, -18.4], dy: 0.5, slope: 17.4, ramp: 6 }, { from: 12085, to: 12135, lat: [6, 44], dy: 0.5, slope: 4.2, ramp: 6 }, { from: 13690, to: 13800, lat: [-60, -20], dy: -4.2, slope: 13.6, ramp: 12 }, { from: 12665, to: 12790, lat: [15, 60], dy: 2.3, slope: 4.4, ramp: 10 }, { from: 12842, to: 13045, lat: [5, 60], dy: 0, slope: 3.6, ramp: 12, /* 고가 둘이 샛강을 건너는 12.92km 까지는 상판보다 낮고, 고가 끝에서 45번 자료의 높이로 오른다 */ line: [[12850, 13, -0.2, -1.2], [12918, 9.6, -0.2, -1.2], [12936, 9.5, 0.7, 0.7], [12962, 10.3, 1.5, 1.6], [12990, 11.5, 1.95, 2.1], [13030, 15, 2.2, 2.4]] }, { from: 12870, to: 13040, lat: [-32, -11], dy: 2, ramp: 16 },
];

/** 14.2~30.18km 는 hangang-mid.ts, 그 뒤로 40.84km 까지는 hangang-east.ts, 팔당대교까지는 hangang-hanam.ts 에 있다 */
const kit = { P, R, F, S, O, mark: K, pave, hush, green, mown, trees, one, prop, wallAt };
export type HanKit = typeof kit;
const joinParts = (a: ReturnType<typeof hangangMid>, b: ReturnType<typeof hangangMid>) => ({ paths: [...a.paths, ...b.paths], wayside: [...a.wayside, ...b.wayside], relief: [...a.relief, ...b.relief], fences: [...a.fences, ...b.fences], han: Object.fromEntries(Object.entries(a.han).map(([k, v]) => [k, [...v, ...b.han[k as keyof typeof b.han]]])) as unknown as typeof a.han });
const mid = joinParts(joinParts(hangangMid(kit), hangangEast(kit)), hangangHanam(kit)), join = <T,>(a: T[] | undefined, b: T[]) => [...(a ?? []), ...b];

const asGiven: SectionDef = {
  id: 'hangang', title: '한강 자전거길', subtitle: '아라한강갑문에서 팔당대교까지', evenWoods: 1, woodsThin: 900, asphalt: 'used', season: 'summer', long: true, dataPath: 'data/hangang', startLabel: '아라뱃길 방면', endLabel: '팔당·남한강 방면', startS: 8, guide: 'hangang.json', railOnGround: true,
  noThicket: [[0, 52200]], noPoles: [[0, 52200]], noLone: [[0, 52200]], /* 113·115·120번: 참고 자료에서 강과 빈 터가 보인다 */ noForest: [[41400, 42500, -160, -8], [32920, 33330, -160, -8], [33500, 33760, -70, -8], [35020, 35300, -110, -8], [36850, 37360, 3, 46], [38480, 38720, -46, 14]], noScrub: [[0, 52200]], dropRoads: [{ from: 0, to: 135, lat: [2, 34], names: ['', '아라 자전거길'] }, /* 회전교차로 옆에서 토막으로 끊겨 보이던 옛 둔치길 */ { from: 1170, to: 1400, lat: [-30, 30], names: [''] }], turf: [[1360, 10500, 0.62]],
  paths: join(paths, mid.paths).sort((p, q) => p.from - q.from), wayside: join(wayside, mid.wayside), relief: join(relief, mid.relief), fences: { border: 0, known: join(fences, mid.fences) },
  hangang: { ...hangangParts, ...Object.fromEntries(Object.entries(mid.han).map(([k, v]) => [k, join(hangangParts[k as keyof typeof mid.han] as unknown[], v)])) } as HangangDef,
  pois: [
    { id: 'gate', name: '아라한강갑문', short: '한강갑문', s: 30, side: 1, noSign: true, text: '아라 자전거길이 끝나고 한강 자전거길이 시작되는 곳입니다. 여기서 팔당대교까지 한강 남쪽 물가를 따라갑니다.' },
    { id: 'banghwa', name: '방화대교', short: '방화대교', s: 2960, side: 1, noSign: true, text: '붉은 아치 트러스가 얹힌 다리입니다. 다리 밑 광장에 쉬어 가는 자전거가 많습니다.', approx: '트러스의 칸 수와 높이는 어림한 것입니다.' },
    { id: 'seongsan', name: '성산대교', short: '성산대교', s: 10220, side: 1, noSign: true, text: '반달 모양 붉은 트러스가 이어지는 다리입니다.', approx: '트러스의 모양은 어림한 것입니다.' },
    { id: 'yeouido', name: '여의도한강공원', short: '여의도', s: 13130, side: 1, text: '국회의사당 뒤로 넓은 잔디밭이 이어집니다. 여의도 인증센터가 이 근처에 있습니다.' },
    { id: 'bldg63', name: '63빌딩', short: '63빌딩', s: 16050, side: 1, text: '금빛 유리를 두른 높이 249m의 건물입니다.', approx: '창과 마감은 단순하게 만들었습니다.' },
    { id: 'railbridge', name: '한강철교', short: '한강철교', s: 17250, side: 1, text: '1900년에 처음 놓인, 한강에서 가장 오래된 다리입니다.', approx: '트러스는 하나의 모양으로 단순하게 만들었습니다.' },
    { id: 'banpo', name: '반포대교와 세빛섬', short: '반포대교', s: 22225, side: 1, text: '위는 반포대교, 아래는 큰물이 지면 잠기는 잠수교입니다. 물 위에 세빛섬이 떠 있습니다.', approx: '세빛섬은 단순한 모양입니다.' },
    { id: 'jamsil', noSign: true, name: '잠실한강공원', short: '잠실', s: 31260, side: 1, text: '탄천을 건너면 종합운동장이 가깝고, 앞쪽에 555m 높이의 롯데월드타워가 보입니다.' },
    { id: 'gwangnaru', name: '광나루자전거공원', short: '광나루', s: 36510, side: 1, text: '길가에 장미와 키 큰 포플러가 이어집니다. 광나루자전거공원 인증센터가 있습니다.' },
    { id: 'amsa', name: '암사고개', short: '암사고개', s: 39910, side: 1, text: '한강 자전거길에서 가장 높은 고개입니다. 물가에서 약 40m를 올라갑니다.' },
    { id: 'misa', name: '미사한강공원', short: '미사', s: 45045, side: 1, text: '서울을 벗어나 하남으로 들어왔습니다. 푸른 보행로와 붉은 자전거길이 곧게 이어집니다.' },
    { id: 'paldang', name: '팔당대교', short: '팔당대교', s: 52100, side: 1, text: '한강 자전거길의 끝입니다. 다리를 건너면 남한강 자전거길로 이어집니다.' },
  ],
  farLabels: [{ name: '남산', lat: 37.5512, lon: 126.9882, lift: 240 }, { name: '관악산', lat: 37.4454, lon: 126.9637, lift: 30 }, { name: '북한산', lat: 37.6587, lon: 126.9779, lift: 30 }, { name: '검단산', lat: 37.5158, lon: 127.2567, lift: 25 }, { name: '예봉산', lat: 37.5559, lon: 127.2737, lift: 25 }, { name: '롯데월드타워', lat: 37.51255, lon: 127.10255, lift: 560 }],
  landmarks: [], bridgeStyles: [{ from: 8800, to: 9080, style: 'girder', bare: true, /* 안양천 새 다리(hangang-sky-more.ts) */ span: [-6.75, 2.75], gap: 36 }, /* 탄천: 양쪽 쇠사슬 난간은 hangang-mid.ts 가 세운다 */ { from: 30000, to: 30190, style: 'girder', bare: true }, /* 성내천: 살 난간은 hangang-east.ts 가 세운다 */ { from: 33330, to: 33470, style: 'girder', bare: true }, /* 끝의 약 49m 는 팔당대교 상판 위의 보도다(world/hangang-paldang.ts) */ { from: 51900, to: 52400, style: 'girder', tail: 49 }],
  // 177번 자료: 얕고 탁한 회녹색 물(새 노선의 거리)
  water: [[51560, 52400, 'murk']],
};
const moved = rebaseDef(asGiven, HAN_REBASE);
/** 회색 길의 낡은 정도. 참고 자료의 햇볕 받는 자리 밝기로 나눴다: 175 이상은 바랜 낡은 길, 120 아래는 새로 깐 길, 나머지는 보통. 그늘에서 찍힌 지점(65 90 137 142 143 146)은 보통으로 둔다 */
const OLD = new Set([31, 32, 33, 34, 35, 66, 68, 74, 112, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 147, 148]), FRESH = new Set([42, 43, 48, 50, 54, 55, 56, 58, 130, 131, 135, 136]);
const tarred = (list: PathDef[]) => list.map((q): PathDef => (q.han?.base !== 'asphalt' || !q.seen?.length ? q : q.seen.some((n) => OLD.has(n)) ? { ...q, asphalt: 'old' } : q.seen.some((n) => FRESH.has(n)) ? { ...q, asphalt: 'fresh' } : q));
/** 확인한 지점이 없는 짧은 회색 토막(회전교차로, 진입로 어귀)은 앞뒤에서 확인한 두 길의 낡은 정도가 같으면 그것을 따른다. 사이에서 한 번 짙어졌다 돌아오지 않게 한다 */
const joined = (list: PathDef[]) => list.map((q, i): PathDef => { if (q.han?.base !== 'asphalt' || q.asphalt || q.seen?.length) return q; const near = (d: 1 | -1) => { for (let k = i + d; list[k] && Math.abs(k - i) < 7; k += d) if (list[k].seen?.length || list[k].asphalt || list[k].han?.base !== 'asphalt') return list[k]; }, a = near(-1), b = near(1); return a?.asphalt && a.asphalt === b?.asphalt ? { ...q, asphalt: a.asphalt } : q; });
/** 옛 참고 자료와 달라진 바닥색과 줄 색(hangang-yeoui.ts 의 RECENT) */
const recent = (q: PathDef): PathDef => { const m = (q.from + q.to) / 2, e = RECENT.find((r) => m > r.from && m < r.to); const white = q.han?.edge === 'sky' && q.from > 3000 && !(q.from >= 13615 && q.to <= 14125); return white ? recent({ ...q, han: { ...q.han!, edge: 'white' } }) : e && q.han ? { ...q, ...(q.han.base !== 'asphalt' && e.base === 'asphalt' ? { asphalt: undefined } : {}), han: { ...q.han, ...(e.base ? { base: e.base } : {}), ...(e.walk && q.han.walk ? { walk: e.walk } : {}), ...(e.edge ? { edge: e.edge } : {}) } } : q; };
/** 여의도 앞은 단면과 줄을 통째로 새로 적었다. 옛 자료에서 노면 위와 바로 옆(왼쪽 9m, 오른쪽 9m 안)의 띠와 낮은 시설을 뺀다. 넓은 바닥(bounds)은 남긴다 */
const beside = (q: { from: number; to: number; lat: number | [number, number] }) => { const [a, b] = typeof q.lat === 'number' ? [q.lat, q.lat] : q.lat; return !outside(q) && a > -9 && b < 9.9; }, inYeoui = (s: number) => s > YEOUI[0] && s < YEOUI[1];
/** 참고 자료에서 사라진 것: 다리 앞뒤의 두 겹 노란 줄 가운데 왼쪽 것, 22.46~22.82km 의 와인색 띠와 그 앞 토막 오른쪽의 블록 */
const stale = (q: { from: number; to: number; lat: number | [number, number]; hue?: Hue }) => (typeof q.lat === 'number' ? (q.lat === -0.32 && q.from === 222) || (q.lat === -0.26 && q.from === 370) : q.hue === 'wine' && q.from > 22460 && q.to < 22820 || q.lat[0] === 3.2 && q.from > 22460 && q.to < 22665);
/** 옛 줄은 새로 적은 범위를 비우고 앞뒤만 남긴다 */
const cutLine = <T extends { from: number; to: number }>(q: T): T[] => (outside(q) ? [q] : [...(q.from < YEOUI[0] ? [{ ...q, to: YEOUI[0] }] : []), ...(q.to > YEOUI[1] ? [{ ...q, from: YEOUI[1] }] : [])]);
/** 참고 자료로 통째로 새로 깐 구간들(hangang-sky.ts). 옛 자료는 그 범위에서 비우고, 멀리 있는 숲과 비탈, 가로등은 남긴다 */
const SKY = [NORYANG, HYEONCHUNG, JAMSIL, GWANGNARU, HEUKSEOK, CHEONGDAM, SKY_YEOUIDO, SKY_TTUKSEOM, SKY_AMSA, SKY_AMSA2, SKY_GODUK, ...TEN], inSky = (s: number) => SKY.some((q) => s > q.from && s < q.to);
/** 참고 자료에서 풀밭인 자리에 서 있던 옛 나무 줄을 그 토막만 비운다 */
const cutTrees = (q: W): W[] => (q.kind !== 'trees' ? [q] : MISA_CUT.reduce<W[]>((o, [a, b, l, r]) => o.flatMap((e): W[] => { const f = e as Extract<W, { kind: 'trees' }>; return f.to <= a || f.from >= b || f.lat < l || f.lat > r ? [e] : [...(f.from < a ? [{ ...f, to: a }] : []), ...(f.to > b ? [{ ...f, from: b }] : [])]; }), [q]));
/** 옛 자료를 지우지 않고 얹기만 하는 층(hangang-misa.ts)까지 */
const ALL = [...SKY, ...LAYERS, ...TEN_LAYERS, ...MORE];
/** 훑어 고친 열 곳(hangang-sky-ten.ts)에서 비울 옛 나무, 덤불, 비탈 덮개, 벽 */
const cutTen = (q: W): W[] => (q.kind !== 'trees' && q.kind !== 'green' ? [q] : [...TEN_CUT, ...MORE_CUT].reduce<W[]>((o, [a, b, l, r]) => o.flatMap((e): W[] => { const f = e as Extract<W, { kind: 'trees' | 'green' }>, m = typeof f.lat === 'number' ? f.lat : (f.lat[0] + f.lat[1]) / 2; return f.to <= a || f.from >= b || m < l || m > r ? [e] : [...(f.from < a ? [{ ...f, to: a }] : []), ...(f.to > b ? [{ ...f, from: b }] : [])] as W[]; }), [q]));
const bareTen = <T extends { from: number; to: number }>(q: T): T[] => [...TEN_BARE, ...MORE_BARE].reduce<T[]>((l, [a, b]) => l.flatMap((e): T[] => (e.to <= a || e.from >= b ? [e] : [...(e.from < a ? [{ ...e, to: a }] : []), ...(e.to > b ? [{ ...e, from: b }] : [])])), [q]);
const openTen = <T extends { from: number; to: number }>(q: T): T[] => TEN_OPEN.reduce<T[]>((l, [a, b]) => l.flatMap((e): T[] => (e.to <= a || e.from >= b ? [e] : [...(e.from < a ? [{ ...e, to: a }] : []), ...(e.to > b ? [{ ...e, from: b }] : [])])), [q]);
/** 마루와 나들목 앞의 밧줄 난간, 턱 */
const gapMore = <T extends { from: number; to: number; lat: number }>(q: T): T[] => MORE_GAPS.reduce<T[]>((l, [a, b, k]) => l.flatMap((e): T[] => (e.lat * k < 0 || e.to <= a || e.from >= b ? [e] : [...(e.from < a ? [{ ...e, to: a }] : []), ...(e.to > b ? [{ ...e, from: b }] : [])])), [q]);
const offSky = <T extends { from: number; to: number }>(q: T): T[] => SKY.reduce<T[]>((l, k) => l.flatMap((e): T[] => (e.to <= k.from || e.from >= k.to ? [e] : [...(e.from < k.from ? [{ ...e, to: k.from }] : []), ...(e.to > k.to ? [{ ...e, from: k.to }] : [])])), [q]);
const offSkySide = (q: W): W[] => ('from' in q && 'lat' in q && ['pave', 'mown', 'green', 'trees'].includes(q.kind) ? SKY.reduce<W[]>((l, k) => l.flatMap((e): W[] => { const f = e as W & { from: number; to: number; lat: number | [number, number] }, [a, b] = typeof f.lat === 'number' ? [f.lat, f.lat] : f.lat; return f.to <= k.from || f.from >= k.to || a > k.clear[1] - 1 || b < k.clear[0] + 1 ? [e] : [...(f.from < k.from ? [{ ...f, to: k.from }] : []), ...(f.to > k.to ? [{ ...f, from: k.to }] : [])] as W[]; }), [q]) : [q]);
/** 노량대교 앞뒤(hangang-noryang.ts)와 흑석동(hangang-heukseok.ts)은 벽과 비탈, 가로등까지 새로 적었다 */
const offNoryang = <T extends { from: number; to: number }>(q: T): T[] => [NORYANG, HYEONCHUNG, HEUKSEOK, CHEONGDAM, JAMSIL, GWANGNARU].reduce<T[]>((l, k) => l.flatMap((e): T[] => (e.to <= k.from || e.from >= k.to ? [e] : [...(e.from < k.from ? [{ ...e, to: k.from }] : []), ...(e.to > k.to ? [{ ...e, from: k.to }] : [])])), [q]);
export const hangang: SectionDef = sweepHan(lookHan({ ...moved, streams: HAN_CREEKS, /* 지도에 정자로 적힌 점 아홉 개가 참고 자료(2026-12-27 에 봄)에는 없다 */ noGazebo: [[36900, 37000]], nudge: [...HAN_TRACE, ...MORE_NUDGE], grades: [NORYANG_GRADES, HEUKSEOK_GRADES], yards: [...NORYANG_FLATS, ...MORE_FLATS], /* 105~109번: 물가에는 무릎 아래의 낮은 풀뿐이고 갈대가 없다 */ turf: [/* 60번 뒤: 물가는 낮은 잡풀과 돌이다 */ [17700, 17800, 0.4], [18941, 19890, 0.5], [29300, 29720, 0.5], [30600, 32720, 0.6], /* 157·160번: 아래 길 난간 밖은 낮은 잡풀이다 */ [45800, 47600, 0.55]], dropRoads: [...moved.dropRoads!, ...TEN_ROADS, /* 참고 자료 자리에 새로 깐 올림픽대로 진입로(hangang-sky-ten.ts) */ { from: 10030, to: 10212, lat: [3, 17.5], names: [''] }, /* 노선이 옮겨 가며 드러난 옛 자전거길 */ { from: 2500, to: 2668, lat: [2, 12], names: [''] }, /* 98번: 옹벽이 끝나는 곳에서 비탈을 깎고 드러나던 지도 길 토막 */ { from: 28596, to: 28640, lat: [3, 16], names: [''] }, /* 새로 그린 갈림길(hangang-yeoui.ts 의 YEOUI_YARDS)과 겹치는 지도 길 */ { from: 12735, to: 12870, lat: [-26, 3], names: [''] }, { from: 12860, to: 12895, lat: [-5, 5], names: [''] }, { from: 12015, to: 12240, lat: [-22, 34], names: [''] }, { from: 13205, to: 13345, lat: [-46, -3], names: [''] }, { from: 22326, to: 22850, lat: [-24, 4], names: [''] }, /* 잠원 주차장 안: 바닥을 참고 자료대로 다시 깔았다(hangang-jamwon.ts) */ { from: 22800, to: 22985, lat: [4, 74], names: [''] }, { from: 23140, to: 23540, lat: [-14, 24], names: [''] }, /* 잠원 나들목 동쪽 주차장 어귀(hangang-sinsa.ts) */ { from: 23560, to: 23742, lat: [-32, 30], names: [''] }, /* 동작대교 남단에서 서래섬 앞까지(hangang-dongjak.ts) */ { from: 20556, to: 21170, lat: [-16, 14], names: [''] }, { from: 21150, to: 21345, lat: [-24, 5], names: [''] }, { from: 21345, to: 21500, lat: [-24, 11], names: [''] }, ...SKY.map((q) => ({ from: q.from, to: q.to, lat: q.clear, names: [''], /* 옛 길을 비우다 큰길의 진입로까지 지우지 않게. 28km 뒤와, 진입로를 새로 그린 26.9~27.5km 는 전처럼 둔다 */ ...(q.to < 26000 ? { big: 4 } : {}) }))], paths: joined(tarred(overlayPaths(overlayPaths(moved.paths!, [...RING_PATHS, ...LANE_PATHS, ...LANE5_PATHS, ...YEOUI_PATHS]).map(recent), [...DONGJAK_PATHS, ...SEORAE_PATHS, ...BANPO_PATHS, ...SINSA_PATHS, ...MORE_PATHS, ...ALL.flatMap((q) => q.paths)]))), relief: [JAMWON_HILL, ...moved.relief!.flatMap(offNoryang).flatMap(openTen).flatMap((q) => (q.sheer === undefined ? [q] : [...SKY, ...BANKS, ...MORE_BANKS].reduce((l, k) => (k.shore ? l.flatMap((e) => { const [a, b] = [k.shore![0][0], k.shore![k.shore!.length - 1][0]]; return e.to <= a || e.from >= b ? [e] : [...(e.from < a ? [{ ...e, to: a }] : []), ...(e.to > b ? [{ ...e, from: b }] : [])]; }) : l), [q]))), ...[...SKY, ...BANKS, ...MORE_BANKS].flatMap(shoreRelief), ...YEOUI_RELIEF, ...DONGJAK_RELIEF, ...ALL.flatMap((q) => q.relief), /* 주차장 어귀의 바닥은 길과 같은 높이다 */ { from: 13136, to: 13215, lat: [7, 62], dy: 0, ramp: 26 }], wayside: pulled([...ALL.flatMap((q) => q.side), ...moved.wayside!.flatMap(cutTrees).flatMap(cutTen).flatMap(offSkySide).flatMap((q): W[] => ('from' in q && 'lat' in q && ['pave', 'mown', 'green', 'trees'].includes(q.kind) && Math.min(...[q.lat].flat().map(Math.abs)) < 19 ? (offDongjak(q as W & { from: number; to: number }) as W[]) : [q])).flatMap((q): W[] => ('from' in q && !(q.kind === 'mown' && q.lat[1] < -12) ? offBanpo(q).flatMap((e) => (e.kind === 'trees' && e.lat === 9 && e.gap === 31 ? /* 옮긴 노선에서는 주차장 안이다 */ [] : offSeorae(e as W & { from: number; to: number; lat: [number, number] }).flatMap(offSinsa) as W[])) as W[] : 's' in q && inBanpo(q.s) ? [] : [q])).filter((q) => !(/* 참고 자료대로 새로 세운 숲 */ q.kind === 'trees' && q.from > 11950 && q.from < 13660)).filter((q) => (q.kind !== 'green' && q.kind !== 'pave') || !(gone(q) || (q.from > 22460 && q.to < 22820 && q.lat[0] === 1))).map(refit), ...YEOUI_GREEN, ...BANPO_SIDE, ...SEORAE_SIDE, ...JAMWON_SIDE, ...SINSA_SIDE, ...DONGJAK_SIDE, ...[...JAMWON_TREES, ...SINSA_TREES, ...DONGJAK_TREES].map(([s, l, h, back], i) => ({ ...one(s / 1000, l, h, h > 6.4 ? (i % 3 ? 'river-wide' : 'river-tree') : h > 5 ? 'broad-tree' : 'young-zelkova'), ...(back && h > 6.4 ? { back: true } : {}) }) as W), /* 2.6km 오른쪽: 찻길 가장자리에서 옆 도로까지 찬 숲. 키는 어림이다 */ ...Array.from({ length: 24 }, (_, i) => one((2607 + (i % 8) * 5.4 + ((i * 7) % 5) * 0.7) / 1000, [11.6, 16, 20.4][Math.floor(i / 8)] + ((i * 5) % 7) * 0.4, [7.2, 9.4, 11, 8.2, 10.2][(i * 3) % 5], i % 3 ? 'river-wide' : 'river-tree')).map((q) => ({ ...q, back: true }) as W), ...BANPO_YOUNG.map(([s, l, h]) => one(s / 1000, l, h, h > 6.4 ? 'broad-tree' : 'young-zelkova')), ...BANPO_TREES.map(([s, l, h], i) => one(s / 1000, l, h, h < 5.1 || i % 3 ? 'river-wide' : 'river-tree')), /* 고리와 섬 위에는 길가 풀 포기를 두지 않는다 */ ...RINGS.map((q): W => ({ kind: 'pave', from: q.from - 4, to: q.to + 4, lat: [-q.r * 2 - q.half - 0.6, -1], mat: 'concrete', hidden: true })),
  /* 여의도 앞의 숲(hangang-yeoui-woods.ts) */
  ...YEOUI_WOODS.filter(([s, l], i) => s < 12240 || Math.abs(l) < 26 || i % 3).map(([s, l, h], i): W => ({ ...one(s / 1000, l, h, h < 10.3 ? (i % 3 ? 'river-wide' : 'river-tree') : i % 4 ? 'river-tall' : 'river-tree'), back: Math.abs(l) > 9 }) as W), ...YEOUI_HEM.filter(([s, a]) => (s < 13000 || s > 13330) && /* 옆길 위로 잎이 넘어오는 자리 */ !(a > 0 && s > 13396 && s < 13428) && !(a < 0 && s > 12630 && s < 12644)).map(([s, a, b]): W => ({ kind: 'green', from: s - 3, to: s + 3, lat: [a, b], h: 1.6, leaf: 'dense', sure: true })),
  { kind: 'pave', from: RINGS[0].from, to: RINGS[0].to, lat: [1, 9], mat: 'concrete', hidden: true } as W,
  /* 옆길 위로 넘어오던 키 큰 풀을 비운 자리: 여의도 샛길 옆 */
  ...SPOT_CLEAR, ...SPOT_GREEN,
  { kind: 'pave', from: 12548, to: 12580, lat: [-13.6, -7.8], mat: 'concrete', hidden: true } as W,
  /* 5번 동쪽 숲(새 노선의 거리). 참고 자료에서는 가장자리까지 잎이 내려와 있어 바깥 줄은 낮고 둥근 나무로, 그 밑은 덤불로 채운다 */
  ...GROVE5.map(([km, l, h], i) => one(km, l, h, h < 10.5 ? (i % 3 ? 'river-wide' : 'river-tree') : i % 4 ? 'river-tall' : 'river-tree')),
  ...HEM5.filter(([s]) => /* 굽은 안쪽에서 옆길을 덮는 세 칸 */ s !== 1250 && s !== 1256 && s !== 1262).map(([s, a, b]): W => ({ kind: 'green', from: s - 3, to: s + 3, lat: [a, b], h: 1.7, leaf: 'dense', sure: true })),
  /* 회전교차로 뒤 양쪽의 숲과 화단(hangang-lane5.ts) */
  ...WOODS5.map(([km, l, h], i) => one(km, l, h, h < 10.3 ? (i % 3 ? 'river-wide' : 'river-tree') : i % 4 ? 'river-tall' : 'river-tree')), ...CONES5.map(([km, l, h]) => one(km, l, h, 'layer-pine')), ...LANE5_GREEN] as W[]), rings: RINGS.map((q) => ({ x: q.x, z: -q.north, r: q.r, from: q.from, to: q.to })), hangang: { ...moved.hangang!, lines: [...moved.hangang!.lines!.filter((q) => !stale(q)).flatMap(offDongjak).flatMap(offSky).flatMap(cutLine).flatMap(offBanpo).flatMap(offSeorae).map((q) => (q.color === 'sky' && q.from > 3000 ? { ...q, color: 'white' as const } : q)), ...ALL.flatMap((q) => q.lines), ...LANE5_LINES, ...YEOUI_LINES, ...BANPO_LINES, /* 105번: 참고 자료의 붉은 줄무늬 칠 */ { from: 30594, to: 30680, lat: 0, color: 'maroon', w: 3.4, dash: [1.4, 1.1] }], rails: [...ALL.flatMap((q) => q.rails), ...moved.hangang!.rails.flatMap(openTen).flatMap(gapMore).flatMap(offDongjak).flatMap(offSky).flatMap(refitRail).flatMap(offSinsa)], lamps: [...MORE_LAMPS, ...NORYANG_LAMPS, ...CHEONGDAM_LAMPS, ...HYEONCHUNG_LAMPS, ...JAMSIL_LAMPS, ...GWANGNARU_LAMPS, ...moved.hangang!.lamps.filter((q) => /* 96번: 옹벽 위 올림픽대로의 등을 길가로 읽었던 것(MORE_LAMPS 로 바꿈) */ !(q.lat === 2.6 && q.from > 27960 && q.from < 28000)).flatMap(offNoryang)].flatMap((q) => (q.from < 23740 && q.to > 23540 && q.lat === 5 ? (q.from > 23590 ? [] : [q]) : [q])), props: [...JAMWON_PROPS.map((q) => ({ ...q }) as HanPropDef), ...DONGJAK_PROPS, ...BANPO_BENCHES.map(([s, lat]) => O('bench', s, lat, 90)), ...ALL.flatMap((q) => q.props), ...moved.hangang!.props.filter((q) => !(q.s > JAMSIL.from && q.s < GWANGNARU.to && !['clock-tower', 'glass-lift', 'end-pylon', 'blue-pylon', 'lamp-clock'].includes(q.type)) && !(['field-stone', 'water-steps', 'tent'].includes(q.type) && inSky(q.s)))].filter((q) => !(q.s > 2648 && q.s < 2860 && q.lat < -1.8)).map((q) => (q.type === 'spike-pole' && q.s > 13165 && q.s < 13300 ? { ...q, lat: 3.6 } : /* 넓어진 포장 바깥으로 물린 차 */ q.s > 13270 && q.s < 13340 && q.lat > 6.5 && q.lat < 7.2 ? { ...q, lat: 9 } : q)), strips: [...DONGJAK_STRIPS, ...ALL.flatMap((q) => q.strips), ...moved.hangang!.strips.flatMap(offSky).flatMap((q) => (q.bounds && q.from > 20000 && q.from < 20600 ? [] : offDongjak(q))).filter((q) => (q.bounds || !gone(q)) && !stale(q) && /* 27.12~27.92km 의 옛 물가 턱. 새 자리는 hangang-sky-ten.ts */ !(q.to === 27925 && q.lat[0] < -7)).map((q) => (/* 방화대교 광장 왼쪽은 습지 풀밭이다 */ q.from === 2648 && q.to === 2948 ? { ...q, lat: [-2.5, -1.8] as [number, number] } : q)).flatMap((q) => (!q.bounds && beside(q) ? cutLine(q) : /* 서강대교 밑은 콘크리트 광장이다 */ !q.bounds && q.from === 13602 && q.to === 14076 ? [{ ...q, to: 13985 }] : [q])).flatMap((q) => (q.bounds ? [q] : offBanpo(q).flatMap(offSeorae).flatMap(offSinsa))), ...SEORAE_STRIPS, ...LANE5_STRIPS, ...YEOUI_STRIPS, ...BANPO_STRIPS, ...JAMWON_STRIPS], marks: [...moved.hangang!.marks!.filter((q) => !inYeoui(q.s) || Math.abs(q.lat) > 9).filter((q) => !inBanpo(q.s) && !inSeorae(q.s) && !inSinsa(q.s) && !inDongjak(q.s) && !inSky(q.s)), ...ALL.flatMap((q) => q.marks), ...SEORAE_MARKS, ...LANE5_MARKS, ...YEOUI_MARKS, ...BANPO_MARKS, ...JAMWON_MARKS, ...SINSA_MARKS, ...DONGJAK_MARKS], shelves: [...(moved.hangang!.shelves ?? []).flatMap(offNoryang), ...ALL.flatMap((q) => q.shelves)], yards: [...ALL.flatMap((q) => q.yards), ...YARDS, ...PARK_WALKS, ...SPOT_YARDS, ...YEOUI_YARDS, ...BANPO_YARDS, ...SEORAE_YARDS, ...JAMWON_YARDS, ...SINSA_YARDS, ...DONGJAK_YARDS], walls: [...NORYANG_WALLS, ...HEUKSEOK_WALLS, ...CHEONGDAM_WALLS, ...HYEONCHUNG_WALLS, ...JAMSIL_WALLS, ...(moved.hangang!.walls ?? []).map((q) => (/* 5.29~5.38km: 참고 자료에는 옛 옹벽 자리에 앉음 계단과 나들목이 있고 찻길 가장자리는 그 뒤에 있다 */ q.from === 5288 ? { ...q, line: q.line!.map(([s, l, h]): [number, number, number] => [s, Math.max(l, 16.6), h]) } : /* 9.19~9.21km: 참고 자료에서는 주차장 길이 큰길로 나오는 어귀라 덩굴 벽을 그 뒤에서 시작한다 */ Math.abs(q.from - 9186.6) < 1 ? { ...q, from: 9212 } : /* 28.33km 차가 서는 자리를 돌아 물러난 벽 */ q.from === 28285 ? { ...q, line: [[28285, 4.7, 5.2], [28313, 4.7, 5.2], [28319, 8.4, 5.2], [28343, 8.4, 5.2], [28348, 4.7, 5.2], [28600, 4.7, 5.2]] as [number, number, number][] } : q)).flatMap(offNoryang).flatMap(openTen)].map((q) => (/* 넓힌 길 바깥으로 물린 돌벽 */ q.from === 12356 && q.lat === 2.35 ? { ...q, lat: 2.75 } : q)), covers: [...NORYANG_COVERS, ...(moved.hangang!.covers ?? []).flatMap(offNoryang).flatMap(bareTen)].filter((q) => q.edge || !gone(q)), rocks: ROCKS, lifts: LIFTS, /* 98번: 영동대교 보도에서 되돌아 내려오는 파란 경사로. 자리는 참고 자료, 높이는 1/12 기울기로 잡은 어림이다 */ ramps: [{ pts: [[28750, 9.1, 10.6], [28738, 9.1, 10.2], [28714, 9.1, 9.6], [28710.2, 8.7, 9.5], [28708.4, 7.7, 9.45], [28708.2, 6.6, 9.4], [28709.6, 5.6, 9.3], [28712.4, 5.1, 9.1], [28740, 4.9, 6.9], [28780, 4.6, 3.6], [28822, 4.3, 0.1]], w: 2.6, color: '#2b4d70', posts: [[28711, 7.2, 0.45], [28736, 7, 0.4], [28762, 4.8, 0.3]] }], /* 샛강을 나란히 건너는 두 찻길(12.85~12.93km 오른쪽) */ joins: [[-9663.6, 1863.4], [-9730.4, 1861.1]] } }));
