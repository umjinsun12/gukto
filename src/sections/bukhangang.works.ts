/** 북한강 자전거길의 낱낱 시설 자료. 거리는 밝은광장에서 잰 m, 옆 거리는 진행 방향 오른쪽이 +.
 *  1·52·144·190·205번 자료의 화소에서 카메라 높이 1.85m(205번은 길 폭 3m 에 맞는 1.65m)로 재었다. 길 가까운 것은 0.2m, 20m 넘게 떨어진 것은 1~2m 안의 어림이다.
 *  같은 난간과 줄이 이어지는 범위는 각 지점 참고 자료에 그 모습이 보이는 곳만 적었다. 그리는 코드는 world/bukhangang-works.ts */

import { UIAM_DECKS, UIAM_PATHS, UIAM_PLAIN, UIAM_POLES, UIAM_RAILS, UIAM_ROADS, UIAM_WALLS } from './bukhangang.uiam';
import { LAKE_DECKS, LAKE_PATHS, LAKE_PLAIN, LAKE_POLES, LAKE_RAILS, LAKE_ROADS, LAKE_SHORES, LAKE_WALLS } from './bukhangang.lake';
import { SEO_DECKS, SEO_PATHS, SEO_PATHS2, SEO_PLAIN, SEO_RAILS, SEO_ROADS } from './bukhangang.seomyeon';
import { NEAR_DECKS, NEAR_LAMPS, NEAR_LINES, NEAR_RAILS, NEAR_ROADS, NEAR_ROCKS, NEAR_WALLS } from './bukhangang-0-28-look';
import { LOOK_DECKS, LOOK_LAMPS, LOOK_POLES, LOOK_RAILS, LOOK_WALLS } from './bukhangang-28-57-look';
import { LOW_DECKS } from './bukhangang.low';
import { SKY_DECKS } from './bukhangang.sky';
import { MID_BANKS, MID_BLOCKS, MID_DECKS, MID_LAMPS, MID_PATHS, MID_PATHS2, MID_PLAIN, MID_RAILS, MID_ROCKS, MID_SIGNS, MID_SPANS, MID_WALLS } from './bukhangang.mid';
import { CHON_DECKS, CHON_PATHS, CHON_PLAIN, CHON_RAILS, CHON_ROADS } from './bukhangang.chon';
import { GANG_DECKS, GANG_LAMPS, GANG_PATHS, GANG_PLAIN, GANG_POLES, GANG_RAILS, GANG_ROADS, GANG_WALLS } from './bukhangang.gang';
import { UP_BANKS, UP_DECKS, UP_LAMPS, UP_PATHS, UP_PATHS2, UP_PATHS3, UP_PLAIN, UP_POLES, UP_RAILS, UP_SIGNS, UP_WALLS } from './bukhangang.up';

/** 난간. twin 기둥이 둘씩 붙은 갈회색 판 난간(52), road 짙은 기둥에 은색 관 셋(144 왼쪽), deck 진회색 손잡이와 가는 관 다섯(144 오른쪽),
 *  lake 은색 기둥에 노란 띠, 갈색 손잡이, 파란 골판 가로대(205. bars 는 가로대 수), wire 네모 기둥에 강선 넷(190), low 찻길 옆 흰 가드레일,
 *  flex 흰 띠를 두른 붉은 시선유도봉(22·29·40·45·49), bollard 회갈색 낮은 말뚝(37), pipe 카키색 기둥에 가는 관 다섯(28), two 짙은 기둥에 관 둘(22 왼쪽), guard 은색 골판 가드레일(25~27·32), strand 짙은 기둥에 가는 줄 다섯(37·44·26), arc 안쪽에 노란 띠를 댄 휜 흰 기둥에 가는 흰 관 아홉과 주황 손잡이(33·34),
 *  cable 노란 띠를 두른 흰 기둥에 가는 관 셋(2), bow 바깥으로 둥글게 휜 기둥에 은색 관 일곱(4), log 갓을 씌운 갈색 네모 기둥에 둥근 가로대 넷(11) */
export interface RailWork { /** 가드레일(guard)을 두 줄로 하고 바깥에 초록 관을 댄다(180~185번) */ two?: true; from: number; to: number; lat: number; kind: /** 54.5km 강촌교: 청록 골판과 하늘색 손잡이 */ 'sea' | /** 검은 바탕에 노란 띠를 두른 시선봉 */ 'baton' | /** 담 위에 얹은 굽은 흰 관 */ 'hoop' | /** 백양리역 밑 나무다리의 붉은 갈색 각재 난간 */ 'plank' | /** 157·180번: 노란 띠를 두른 은색 기둥, 갈색 손잡이, 은색 관 둘 */ 'tan' | /** 47.0km: 가드레일 위에 덧댄 초록 관 */ 'greencap' | /** 186번 강촌교: 옅은 옥색 쇠 난간 */ 'jade' | 'twin' | 'road' | 'deck' | 'lake' | 'wire' | /** 41.0km: 짙은 나무 기둥 사이를 물결처럼 굽은 가로대 */ 'wave' | 'low' | 'cable' | 'bow' | 'log' | 'flex' | 'bollard' | 'pipe' | 'two' | 'guard' | 'strand' | /** 10.47km 자전거 다리: 회갈색 납작한 기둥에 가는 줄 일곱 */ 'creek' | /** 35번: 굵은 검은 기둥에 가는 줄 여섯 */ 'black' | 'arc' | 'moss' | 'vinewire' | 'fan' | 'chain' | 'curbrail' | /** 16.0km: 초록 철망 울타리 */ 'mesh' | /** 102번: 짙은 갈색의 가는 통나무 가로대 둘 */ 'twig' | /** 120·123번: 짙은 네모 기둥에 네모 가로대 넷 */ 'slat' | /** 109~130번: 짙은 네모 기둥에 가는 관 다섯과 손잡이 */ 'slim' | /** 찻길 옆의 색칠한 콘크리트 턱 */ 'edge' | /** 111번 다리: 콘크리트 기둥에 노란 가로대 */ 'amber'; /** 짙은 회색의 낮은 철망(chain) */ low?: true; bars?: 2 | 3; /** edge 의 색 */ tone?: 'sky' | 'orange'; /** flex 의 기둥 간격(m) */ gap?: number; /** 어두운 회갈색 관(32번) */ dark?: true; /** 희게 칠한 쇠(road, 16.4km) */ white?: true; /** 이 줄을 따라 굽는다 [거리, 옆]. 있으면 lat 은 이 줄에서 벗어난 만큼 */ via?: [number, number][]; /** 길에서 이만큼(m) 높은 담 위에 세운다(hoop) */ up?: number; /** 땅 높이를 따라 세운다(guard) */ ground?: true | number }
/** 기둥 간격(m). 참고 자료에서 이웃한 기둥 셋의 자리로 재었다 */
export const RAIL_GAP: Record<RailWork['kind'], number> = { sea: 2, baton: 9, hoop: 2, plank: 2, tan: 2, greencap: 4, jade: 2.4, twin: 2, road: 2, deck: 1.5, lake: 2, wire: 10, low: 2, cable: 2.5, bow: 2.5, log: 1.5, flex: 2.4, bollard: 2.6, pipe: 2, two: 2.4, guard: 4, strand: 2.2, wave: 2.6, creek: 2, black: 2.5, arc: 2, moss: 2, vinewire: 2.5, fan: 4, chain: 2.5, mesh: 2.5, curbrail: 2, twig: 2.4, slat: 2, slim: 2.4, edge: 2, amber: 2.4 };
const r = (from: number, to: number, lat: number, kind: RailWork['kind'], bars?: 2 | 3): RailWork => ({ from, to, lat, kind, bars });
/** 22·28~31·36~49번 찻길 옆 */
const ROADSIDE_RAILS: RailWork[] = [
  { ...r(5985, 6150, -1.6, 'flex'), gap: 1.5 }, { ...r(6137, 6193, -1.6, 'flex'), gap: 1.5 }, /* 건물 앞은 왼쪽 차로가 둘이라 난간이 물러나 있다 */ r(5950, 6004, -16.4, 'two'), r(6110, 6205, -12.7, 'two'),
  r(7880, 7982, -1.85, 'pipe'), { ...r(8270, 8398, -1.7, 'flex'), gap: 2.5 },
  r(12696, 12776, -1.62, 'strand'), r(12696, 12776, 1.75, 'strand'), r(12672, 12707, -11.3, 'guard'), r(12737, 12780, -11.3, 'guard'), r(10619, 10719, 3.3, 'strand'), /* 12.55km 솔숲 앞 가드레일(2025년 11월 참고 자료) */ { ...r(12538, 12600, -11.3, 'guard'), two: true, ground: true },
  { ...r(10647, 10679, -1.65, 'bollard') }, { ...r(11520, 11690, -1.5, 'flex'), gap: 2.3 }, { ...r(13027, 13051, -1.5, 'flex'), gap: 2.3 }, /* 붉은 칠이 없는 곳의 시선유도봉(2025년 참고 자료, 간격은 어림) */ ...[[13080, 13104], [13140, 13190], [13220, 13244], [13276, 13312], [13445, 13576], [13690, 13718], [13792, 13830], [13888, 13934], [14092, 14140]].map(([a, b]) => ({ ...r(a, b, -1.62, 'flex'), gap: 9 })), { ...r(14205, 14290, -1.55, 'flex'), gap: 2.4 },
];
/** 27번 옆 찻길의 가운데 가드레일. 참고 자료 화소와 OSM 찻길로 풀었다 */
const BEND: [number, number][] = [[7600, -11.9], [7622, -13], [7642, -14.9], [7662, -16.2], [7682, -17.8], [7702, -19], [7720, -20.8], [7740, -22.4], [7755, -23], [7775, -21.5], [7800, -17.6], [7822, -15.2], [7842, -12.9], [7862, -10.8], [7880, -9.5]];
/** 25~34번 옆 찻길의 노란 가운데 줄: 최근 참고 자료에서 20m 마다 따라가며 잰 값 */
const MID25: [number, number][] = [[6922, -9.3], [6972, -9.3], [7012, -10.4], [7072, -9.9], [7132, -10.9], [7172, -10.9], [7192, -10.3], [7252, -10.2], [7292, -8.5], [7317, -7.5], [7352, -7.5], [7392, -8.9], [7432, -8.8], [7452, -8.3], [7472, -8.8], [7492, -10], [7510, -10.6], [7514, -10.6], [7518, -10.6], [7522, -10.5], [7526, -10.3], [7530, -8.9], [7534, -7.0], [7538, -6.4], [7542, -6.7], [7546, -7.2], [7550, -7.7], [7554, -8.0], [7558, -8.1], [7562, -8.3], [7566, -8.5], [7570, -8.8], [7574, -9.3], [7578, -9.7], [7582, -10.3], [7586, -10.8], [7590, -11.3], [7594, -11.8], [7598, -12.2], [7600, -11.9]];
const MID28: [number, number][] = [[7880, -9.5], [7902, -7.1], [7942, -5.7], [8002, -5.9], [8130, -5.5], [8148, -7.4], [8165, -8.9], [8225, -8.6], [8262, -6.2], [8572, -6.1], [8602, -7.6], [8642, -9.4], [8765, -9.4], [8802, -8], [8842, -6.4], [8902, -5.8], [8965, -5.6], [8985, -6.4], [9000, -7.9]];
const MID32: [number, number][] = [[9000, -7.9], [9122, -8.3], [9242, -8.5], [9282, -9.3], [9342, -10.5], [9382, -9], [9462, -9], [9502, -9.3], [9542, -10.8], [9612, -10.8], [9662, -9.8], [9742, -9.3], [9802, -9.9], [9862, -10.5], [9902, -11.7], [9950, -12], [9980, -10.5], [10000, -8.6], [10025, -7], [10050, -5.8], [10090, -5.3]];
const beside_ = (m: [number, number][], d: number): [number, number][] => m.map(([s, l]) => [s, l + d]);
export const RAIL_WORKS: RailWork[] = [
  r(10447, 10493, -2.1, 'creek'), r(10447, 10491, 1.9, 'creek'), { ...r(10495, 10531, -1.95, 'flex'), gap: 6 }, // 10.47km 자전거 다리의 난간과 건너편의 붉은 봉(2025년 11월 참고 자료)
  r(196.65, 408, -1.72, 'cable'), r(815, 907.5, -2.1, 'bow'), r(815, 907.5, 2.1, 'bow'), r(2818.7, 2946, -1.88, 'log'), r(2818.7, 2946, 1.86, 'log'), // 2·4·11번. 양 끝은 다리 자료와 화면에서 어림
  { ...r(51560, 51850, 3, 'moss'), ground: true }, ...ROADSIDE_RAILS, // 51.56~51.85km 찻길 옆 가드레일(2015년 8월 참고 자료, 줄 자리는 참고 자료). 두 끝은 어림
  ...MID_RAILS, ...UP_RAILS, ...GANG_RAILS, ...CHON_RAILS, ...LOOK_RAILS, ...NEAR_RAILS,
  r(28661, 28746, -2.1, 'slim'), r(28661, 28697, 3.3, 'slim'), { ...r(7000, 7110, 0, 'guard'), via: beside_(MID25, 4.6) }, { ...r(7180, 7518, 0, 'guard'), via: beside_(MID25, 4.6) }, r(7300, 7518, 1.75, 'strand'), /* 27번: 2025년 11월 참고 자료에서는 가운데가 붉은 막대 줄이고, 옆으로 빠지는 차로 사이에 가드레일이 있다 */ r(7604, 7755, -2.1, 'pipe'), { ...r(7560, 7870, 0, 'flex'), gap: 5, via: [...MID25.filter(([s]) => s > 7555), ...BEND.slice(1)] }, { ...r(7716, 7846, 0, 'guard'), via: beside_(BEND, 4.5) }, { ...r(8990, 9172, -1.78, 'pipe'), dark: true }, { ...r(8990, 9225, 1.78, 'pipe'), dark: true }, { ...r(9012, 9600, 0, 'guard'), via: beside_(MID32, 4.6) }, { ...r(8604, 8798, 0, 'guard'), via: beside_(MID28, 4.6) }, r(8604, 8798, 1.75, 'pipe'), r(9306, 9902, 2.0, 'arc'), { ...r(9604, 9902, -5.8, 'guard'), ground: true }, r(10022, 10111, 1.65, 'black'),
  r(14850.37, 15409, -2.25, 'twin'), r(14850, 15409, 3.34, 'twin'), // 52~53번
  // 가평2교(141·142번)와 경강교(144번)
  r(41280, 41593, -2.02, 'road'), r(41280, 41593, -1.72, 'low'), r(41280, 41593, 1.5, 'deck'),
  r(41628, 42282, -2.02, 'road'), r(41628, 42282, -1.72, 'low'), r(41629.02, 42282, 1.5, 'deck'),
  r(54608, 54836, 2.8, 'wire'), ...UIAM_RAILS, ...LAKE_RAILS, ...SEO_RAILS, // 187~244번
];

/** 자전거길과 같은 높이로 붙어 가는 찻길(북한강로). mid 는 노란 가운데 줄의 옆 거리를 [거리, 옆] 으로 이은 선이고, 참고 자료에서 잰 값은 lanes 의 두 끝(흰 줄)까지다.
 *  카메라 높이는 찻길 차로 폭 3.25m 에 맞춰 약 2.4m 로 풀었다. 범위의 양 끝은 OSM 찻길의 자리로 이어진다 */
export interface RoadWork { from: number; to: number; mid: [number, number][]; lanes: { to: number; l: number; r: number; /** 점선: 왼쪽, 오른쪽 */ dash?: 'l' | 'r' | 'lr'; /** 왼쪽 차로가 둘 */ two?: true; /** 왼쪽 갓길 폭 */ side?: number; /** 길섶 줄이 노란색이다(0.5km) */ gold?: true; /** 네거리처럼 긋지 않는 줄: 왼쪽 l, 가운데 c, 오른쪽 r */ bare?: string }[]; /** 아스팔트 오른쪽 끝(적지 않으면 자전거길까지) */ edge?: number | [number, number][]; /** 가운데 가드레일을 두고 양쪽에 노란 줄 */ split?: true; /** 콘크리트 상판(SPAN_WORKS)이 바닥이라 아스팔트를 깔지 않는다 */ slab?: true; /** mid 의 점 사이를 곧게 잇는다 */ poly?: true; /** 굽이에서 넓어지는 차로 [거리, 왼쪽에 더할 폭, 오른쪽에 더할 폭] */ wide?: [number, number, number][]; /** 두 차로를 붉게 칠한 토막 */ red?: [number, number]; /** 자전거길보다 높은 곳의 높이 [거리, 높이] */ up?: [number, number][]; /** 지도 찻길을 지우는 옆 거리 */ drop?: [number, number]; /** 지도 찻길을 이만큼(m) 늦게 지워 시작하는 자리에서 겹치게 한다 */ late?: number }
export const ROAD_WORKS: RoadWork[] = [
  /* 6.24km 뒤로는 자전거길만 오른쪽으로 꺾이고 찻길은 곧게 가므로 지도 찻길이 그린다 */ { from: 5945, to: 6238.9, mid: [[5945, -8], [5970, -8], [5990, -7.2], [6010, -5.8], [6090, -5.9], [6120, -5.3], [6200, -5.3], [6226, -5.2], [6236, -5.05], [6240, -5.2]], lanes: [{ to: 6006, l: 3.4, r: 3.4, two: true, side: 1 }, { to: 6108, l: 3.2, r: 3.2, dash: 'l', side: 5 }, { to: 6238.9, l: 3.3, r: 3.2, side: 1 }] },
  { from: 6922, to: 7600, edge: beside_(MID25, 4.4), poly: true, mid: MID25, lanes: [{ to: 7020, l: 3.2, r: 3.2 }, { to: 7085, l: 3.1, r: 3.25, two: true, side: 0.6 }, { to: 7518, l: 3.2, r: 3.1, dash: 'r', side: 0.8 }, { to: 7600, l: 3.4, r: 3.4, side: 1.2 }] },
  { from: 7600, to: 7880, edge: [[7600, -5.6], [7650, -5.6], [7700, -5.2], [7755, -4.8], [7800, -3.6], [7880, -3]], split: true, poly: true, drop: [-34, 4], mid: BEND, lanes: [{ to: 7880, l: 4, r: 4, side: 1 }] },
  { from: 7880, to: 9000, edge: [[7880, -3], [7925, -1.3], [8590, -1.3], [8630, -4.6], [8770, -4.8], [8815, -1.9], [8840, -1.3], [8965, -1.3], [9000, -3.5]], poly: true, mid: MID28, lanes: [{ to: 8130, l: 3.1, r: 3.3, dash: 'l' }, { to: 8390, l: 3.2, r: 3.25, two: true, side: 0.4 }, { to: 8700, l: 3.2, r: 3.2, dash: 'lr' }, { to: 9000, l: 3, r: 3.25, dash: 'r', side: 0.5 }] },
  { from: 9000, to: 10090, edge: [...beside_(MID32, 4.4).filter(([s]) => s < 10020), [10025, -2.4], [10090, -2]], poly: true, mid: MID32, up: [[9000, 0], [9628, 0], [9631.5, 0.27], [9635, 0.85], [9638.5, 1.43], [9642, 1.7], [9900, 1.7], [9903.5, 1.43], [9907, 0.85], [9910.5, 0.27], [9914, 0], [10090, 0]], lanes: [{ to: 9306, l: 3.1, r: 3.2, side: 0.9 }, { to: 10090, l: 3.2, r: 3.2, side: 0.9 }] },
  { from: 10090, to: 10446.5, mid: [[10090, -5.3], [10130, -5], [10400, -5.05], [10420, -6.2], [10430, -7.3], [10440, -8.3], [10446.5, -8.8]], poly: true, lanes: [{ to: 10400, l: 3.1, r: 3.15, dash: 'lr' }, { to: 10446.5, l: 3.1, r: 3.15, bare: 'l' }] }, /* 10.47km 찻길 다리: 자전거 다리와 1.6m 떨어져 있다(참고 자료 2026-12). 바닥은 MID_SPANS */ { from: 10446.5, to: 10487.5, slab: true, edge: -3.8, mid: [[10446.5, -8.8], [10487.5, -8.8]], poly: true, lanes: [{ to: 10487.5, l: 3.1, r: 3.15 }] },
  { from: 10487.5, to: 14470, mid: [[10487.5, -8.8], [10500, -7.5], [10515, -6.1], [10555, -5.6], [10600, -4.8], [10800, -4.8], [10950, -5.1], [12600, -5.1], [12690, -7], [12770, -7], [12860, -5.1], [14430, -5.1], [14470, -4.2]], lanes: [{ to: 10500, l: 3.1, r: 3.15, dash: 'lr' }, { to: 10800, l: 3.1, r: 3, dash: 'l' }, { to: 11385, l: 3.1, r: 3.15, dash: 'r' }, { to: 11690, l: 3.1, r: 3.2, dash: 'l', side: 0.5 }, { to: 12290, l: 3.1, r: 3.2, dash: 'lr' }, { to: 12304, l: 3.1, r: 3.2, dash: 'lr' }, /* 왼쪽 갈래 길의 어귀에는 길섶 줄이 없다 */ { to: 12368, l: 3.1, r: 3.2, dash: 'r', bare: 'l' }, { to: 12580, l: 3.1, r: 3.2, dash: 'lr' }, { to: 12712, l: 3.1, r: 3.1 }, { to: 12733, l: 3.1, r: 3.1, bare: 'l' }, { to: 12900, l: 3.1, r: 3.1 }, { to: 12908, l: 3.2, r: 3 }, { to: 13002, l: 3.2, r: 3, bare: 'l' }, { to: 13190, l: 3.2, r: 3 }, { to: 13500, l: 3.1, r: 3.2, dash: 'r' }, { to: 13790, l: 3.1, r: 2.8, dash: 'l' }, { to: 14090, l: 3, r: 3.2, dash: 'r' }, { to: 14470, l: 3.1, r: 3.2, dash: 'l' }] },
  ...NEAR_ROADS, ...GANG_ROADS, ...CHON_ROADS, ...UIAM_ROADS, ...LAKE_ROADS, ...SEO_ROADS,
];
export const roadMid = (q: Pick<RoadWork, 'mid' | 'poly'>, s: number) => { const m = q.mid; let i = 1; while (i < m.length - 1 && m[i][0] < s) i++; const [a, u] = m[i - 1], [b, v] = m[i], t = Math.min(1, Math.max(0, (s - a) / (b - a))); return u + (v - u) * (q.poly ? t : t * t * (3 - 2 * t)); };
/** 비탈에 박힌 큰 돌 [처음, 끝, 밑의 옆 거리, 단 수, 돌 크기, 단 사이(m), 돌 사이를 비우는 정도]: 34번은 띄엄띄엄, 50번은 허리 높이로 쌓였다 */
/** 비스듬히 선 뾰족한 바위들이 한 덩어리로 붙은 인공 바위벽 [처음, 끝, 밑단의 옆 자리, 높이]. 62.0km 왼쪽(2025년 4월 참고 자료, 높이는 어림) */
export const CRAG_WORKS: [number, number, number, number][] = [[61990, 62064, -16.2, 8]];
export const ROCK_WORKS: [number, number, number, number, number, number, number, /** 돌 빛: 갈색, 결이 있는 회색(60.5km), 짙은 회갈색 */ ('brown' | 'dark' | 'slate')?][] = [/* 53.5km 오른쪽 덤불 비탈의 바위(2025년 4월 참고 자료) */ [53476, 53600, 12.4, 5, 0.62, -0.95, 0.7], [9640, 9902, -2.5, 3, 0.78, 0.9, 0.8], /* 64.0km 산울타리 밑의 돌 */ [63984, 64036, 3.6, 1, 0.55, 0.3, 0], [14516, 14537, -3.3, 4, 0.52, 0.44, 0], /* 60.5km 왼쪽 축대 북쪽 비탈과 마당 앞 화단의 막돌(2025년 4월 참고 자료) */ [60505, 60517, -20.6, 5, 0.6, -0.75, 0.7, 'slate'], /* 길가 비탈의 크고 허연 회색 바위 다섯 줄 */ [60522, 60564, -14.6, 5, 0.82, 0.85, 0.5, 'slate'], /* 43.0km 흙 비탈의 돌조각 */ [42952, 43018, 4.6, 7, 0.36, -1.5, 3, 'brown'], /* 41.0km 오른쪽 나무 밑의 막돌(2026년 8월 참고 자료) */ [40908, 41048, 2.35, 2, 0.62, -0.55, 0.25, 'slate'], ...NEAR_ROCKS, ...MID_ROCKS];
/** 길 왼쪽을 찻길 높이까지 돋운 비탈 [처음, 끝, 밑과 위의 옆 거리, 높이]: 34번. 찻길이 자전거길보다 높다 */
export const SPAN_WORKS = MID_SPANS;
export const BANK_WORKS: [number, number, number, number, number][] = [[9628, 9914, -2.15, -5.5, 1.7], [14504, 14547, -2.95, -5.1, 0.95], ...MID_BANKS, ...UP_BANKS];
/** 지도에는 있으나 참고 자료에 보이지 않아 그리지 않는 건물 자리 [거리, 옆]: 43번 길 끝의 90m 폭 네모 */
export const DROP_BUILDINGS: [number, number][] = [[12582, 57], [24870.7, -18.65], [24990.2, -59.65], [49344, 51.2], [54016, -16.2]];
/** 붉은 자전거길 노면의 흰 그림. bars 는 가로 막대 줄, 나머지는 한 장 */
export const MARK_WORKS: { s: number; lat: number; kind: 'bike' | 'arrow' | 'back' | 'diamond' | 'bars' | 'slow'; to?: number; w?: number; yellow?: true }[] = [ /* 10.44km 다리 앞 */ { s: 10437.3, lat: -6.9, kind: 'diamond' },
  { s: 243.5, lat: 0.25, kind: 'bike' }, { s: 249.5, lat: 0.25, kind: 'arrow' },
  { s: 6181.5, lat: 0, kind: 'diamond', yellow: true }, { s: 6199, lat: 0, kind: 'diamond', yellow: true },
  { s: 8280, to: 8328, lat: -0.1, kind: 'bars', w: 1.5 }, { s: 8573, to: 8597, lat: -0.2, kind: 'bars', w: 1.6 },
  { s: 8861, to: 8910, lat: -0.95, kind: 'bars', w: 1.15 }, { s: 8876, lat: 0.95, kind: 'arrow' },
  { s: 5882.6, lat: -0.55, kind: 'bike' }, { s: 5879.6, lat: -0.55, kind: 'back' }, { s: 14534, lat: 0.95, kind: 'arrow' }, { s: 14534, lat: -0.9, kind: 'back' },
  { s: 8266.5, lat: -4.2, kind: 'slow', w: 2.6 }, { s: 8272.5, lat: -4.2, kind: 'arrow', w: 0.7 },
  { s: 13084, lat: 0.4, kind: 'bike' }, { s: 13643, lat: 0.4, kind: 'bike' }, { s: 14230.4, lat: 0.1, kind: 'bike' },
];

/** 칠한 줄. w 는 폭 */
export interface LineWork { from: number; to: number; lat: number; w: number; color: 'sky' | 'white' | 'yellow' | 'blue' | 'red'; /** 이 줄을 따라 굽는다 [거리, 옆]. 있으면 lat 은 이 줄에서 벗어난 만큼 */ bend?: [number, number][]; /** 점선의 칠한 길이와 빈 길이 */ dash?: [number, number] }
const line = (from: number, to: number, lat: number, w: number, color: LineWork['color']): LineWork => ({ from, to, lat, w, color });
const edges = (from: number, to: number, l = -1.42, r_ = 1.4): LineWork[] => [line(from, to, l, 0.12, 'sky'), line(from, to, r_, 0.12, 'sky')];
const dash = (from: number, to: number, lat: number): LineWork => ({ ...line(from, to, lat, 0.12, 'yellow'), dash: [0.9, 0.9] });
/** 분홍 자전거길 + 살구색 보행로 구간(7~10번, 12~20번) */
const PINK: [number, number][] = [[1557, 2818], [2946, 4442], [4543, 5730]];
/** 두 길 사이에 풀띠가 끼는 곳: 12·13·15·17~19번. 바뀌는 자리는 지점 사이의 가운데로 어림 */
export const VERGE: [number, number][] = [[2946, 3420], [3420, 3643], [3941, 4239], [4538, 5434]];
const outVerge = (a: number, b: number): [number, number][] => { const out: [number, number][] = []; let s = a; for (const [f, t] of VERGE) { if (t <= a || f >= b) continue; if (f > s) out.push([s, f]); s = t; } if (s < b) out.push([s, b]); return out; };
/** 찻길 옆 자전거길 토막. 바닥 색, 반폭, 줄 */
type Street = { from: number; to: number; deck: 'cedar' | 'bark' | 'pewter' | 'clay' | 'brick' | 'maroon' | 'scarlet' | 'ash' | 'dust' | 'pink' | 'cream' | 'rose' | 'sandy' | 'shell' | 'peel' | 'blush' | 'peach' | 'mauve' | 'tar' | 'tarmac' | 'apricot' | 'coral' | 'worn' | 'oxide' | 'drab' | 'taupe' | 'putty' | 'umber' | 'fawn' | 'ashen'; w: [number, number]; lines: (a: number, b: number) => LineWork[] };
const dots = (from: number, to: number, lat: number, on: number, off: number, color: LineWork['color'] = 'white', w = 0.12): LineWork => ({ ...line(from, to, lat, w, color), dash: [on, off] });
const RED13: [number, number][] = [[13008, 13030], [13057, 13075], [13193, 13215], [13247, 13270], [13317, 13440], [13580, 13596], [13611, 13685], [13722, 13742], [13759, 13790], [13817, 13859], [13938, 13985], [14022, 14045], [14075, 14088]];
const lane13: Street['lines'] = (a, b) => [line(a, b, -1.42, 0.13, 'white'), dots(a, b, 0, 1.4, 1.8, 'yellow'), line(a, b, 1.45, 0.12, 'white')];
export const STREETS: Street[] = [
  ...([[5730, 5751, 'pink'], [5751, 5801, 'maroon'], [5801, 5889, 'pink']] as const).map(([from, to, deck]): Street => ({ from, to, deck, w: [-1.7, 1.7], lines: (a, b) => [dots(a, b, 0, 1, 1, 'yellow')] })), { from: 5889, to: 5945, deck: 'cream', w: [-1.7, 1.7], lines: () => [] },
  { from: 7030, to: 7090, deck: 'rose', w: [-1.5, 1.5], lines: () => [] }, /* 참고 자료에서 밝은 콘크리트다 */ { from: 6922, to: 7030, deck: 'cream', w: [-1.5, 1.5], lines: () => [] }, { from: 7090, to: 7518, deck: 'cream', w: [-1.5, 1.5], lines: () => [] },
  { from: 9012, to: 9306, deck: 'cream', w: [-1.62, 1.62], lines: (a, b) => [line(a, b, -1.4, 0.09, 'white'), line(a, b, 1.4, 0.09, 'white'), dots(a, b, 0, 1, 2.6, 'yellow', 0.07)] },
  { from: 9306, to: 9604, deck: 'cream', w: [-1.6, 1.6], lines: (a, b) => [dots(a, b, 0.05, 1.6, 1.8)] }, { from: 9604, to: 9902, deck: 'sandy', w: [-1.75, 1.75], lines: (a, b) => [dots(a, b, 0.05, 1.7, 1.7, 'white', 0.13)] },
  ...([[9902, 10020, 'cream'], [10020, 10090, 'tarmac']] as const).map(([from, to, deck]): Street => ({ from, to, deck, w: [-1.3, 1.2], lines: (a, b) => [line(a, b, -1.2, 0.13, 'white'), dots(a, b, 0.05, 1.1, 1.3, 'white', 0.09)] })),
  { from: 5945, to: 6286, deck: 'maroon', w: [-1.42, 1.5], lines: (a, b) => [dots(a, b, 1.42, 1, 0.8), dots(a, b, 0, 1, 2.4, 'yellow', 0.08)] },
  { from: 7880, to: 7982, deck: 'ash', w: [-1.75, 1.6], lines: (a, b) => [line(a, b, 1.45, 0.12, 'white'), line(a, b, -1.6, 0.1, 'white')] },
  { from: 7982, to: 8002, deck: 'maroon', w: [-1.75, 1.6], lines: () => [] },
  { from: 8002, to: 8272, deck: 'ash', w: [-1.45, 1.25], lines: (a, b) => [dots(a, b, -1.15, 2, 1.4), dots(a, b, 0, 1.4, 1.8, 'yellow'), line(a, b, 1.1, 0.12, 'white')] },
  { from: 8272, to: 8400, deck: 'maroon', w: [-1.45, 1.25], lines: (a, b) => [line(a, b, -1.3, 0.12, 'white'), line(a, b, 1.1, 0.12, 'white')] },
  { from: 8598, to: 8800, deck: 'cream', w: [-1.5, 1.5], lines: () => [] },
  { from: 8400, to: 8598, deck: 'maroon', w: [-1.38, 1.45], lines: (a, b) => [dots(a, b, -1.38, 1.3, 1.1), dots(a, b, 1.38, 1.3, 1.1), dots(a, b, -0.15, 1.1, 1.9, 'yellow', 0.08)] },
  { from: 8800, to: 9012, deck: 'maroon', w: [-1.75, 1.75], lines: (a, b) => [line(a, b, -1.7, 0.14, 'white'), line(a, b, 1.7, 0.12, 'white'), dots(a, b, -0.3, 1, 2.4, 'yellow', 0.07)] },
  { from: 10090, to: 10448, deck: 'ash', w: [-1.7, 1.7], lines: (a, b) => [dots(a, b, -1.45, 1.2, 1.2), dots(a, b, 0, 1.2, 1.6, 'yellow', 0.1), dots(a, b, 1.5, 1.2, 1.3)] },
  // 10.47km: 찻길 다리와 따로 선 자전거 다리의 빛바랜 붉은 기의 바닥, 건너편 어귀의 붉은 칠(참고 자료 2026-12, 참고 자료 2025-11)
  { from: 10448, to: 10487.5, deck: 'mauve', w: [-1.9, 1.75], lines: () => [] }, { from: 10487.5, to: 10494, deck: 'coral', w: [-1.45, 1.75], lines: () => [] },
  { from: 10494, to: 10500, deck: 'ash', w: [-1.7, 1.7], lines: (a, b) => [dots(a, b, -1.45, 1.2, 1.2), dots(a, b, 0, 1.2, 1.6, 'yellow', 0.1), dots(a, b, 1.5, 1.2, 1.3)] },
  { from: 10500, to: 10800, deck: 'dust', w: [-1.7, 1.8], lines: () => [] },
  { from: 11385, to: 11690, deck: 'dust', w: [-1.3, 1.5], lines: () => [] },
  { from: 11990, to: 12290, deck: 'ash', w: [-1.5, 1.6], lines: (a, b) => [dots(a, b, 0, 1.2, 2, 'yellow', 0.1), dots(a, b, 1.5, 1.3, 1.1)] },
  { from: 12580, to: 12900, deck: 'dust', w: [-1.6, 1.5], lines: () => [] },
  /* 12.9~14.47km: 바닥은 회색이고 어귀마다 붉게 칠했다(2025년 11월 참고 자료로 20~50m 마다 봄. 토막의 처음과 끝은 5m 쯤 어림) */
  ...RED13.flatMap(([a, b], i): Street[] => [{ from: i ? RED13[i - 1][1] : 12900, to: a, deck: 'ash', w: [-1.5, 1.55], lines: lane13 }, { from: a, to: b, deck: 'scarlet', w: [-1.45, 1.5], lines: lane13 }]),
  { from: RED13[RED13.length - 1][1], to: 14470, deck: 'ash', w: [-1.5, 1.6], lines: lane13 },
  ...[...MID_PATHS, ...MID_PATHS2, ...UP_PATHS, ...UP_PATHS2, ...UP_PATHS3, ...GANG_PATHS, ...CHON_PATHS, ...UIAM_PATHS, ...LAKE_PATHS, ...SEO_PATHS, ...SEO_PATHS2].flatMap((q) => (q.deck ? [{ from: q.from, to: q.to, deck: q.deck, w: [q.l + 0.03, q.deckR ?? q.r - 0.03] as [number, number], lines: () => q.lines ?? [] }] : [])),
];
export const LINE_WORKS: LineWork[] = [
  line(26.3, 29.1, 0.0, 0.12, 'yellow'), // 1번 땜질 위로 이어지는 가운데 줄
  line(120, 525, -0.5, 0.07, 'yellow'), line(120, 525, -0.32, 0.07, 'yellow'), line(120, 525, -1.42, 0.1, 'white'), line(120, 525, 0.92, 0.07, 'white'), line(120, 290, -2.75, 0.13, 'white'), line(290, 362, -3.7, 0.13, 'yellow'), line(120, 362, -7, 0.14, 'yellow'), line(120, 290, -10.2, 0.13, 'white'), line(290, 362, -10.3, 0.13, 'yellow'), // 뒤의 셋은 2번 옆 찻길
  dash(525, 813.2, 0.05), dash(815, 1557, 0.12), dash(2818, 2946, 0.04),
  ...PINK.flatMap(([a, b]) => [line(a, b, 0, 0.13, 'yellow'), line(a, b, -1.43, 0.11, 'white'), line(a, b, 1.43, 0.11, 'white')]),
  ...STREETS.flatMap((q) => q.lines(q.from, q.to)), ...NEAR_LINES,
  line(41280, 41593, 0, 0.11, 'sky'), line(41628, 42282, 0, 0.11, 'sky'),
  ...[[41280, 41593], [41628, 42282]].flatMap(([a, b]) => [line(a, b, -1.52, 0.1, 'white'), line(a, b, 1.36, 0.1, 'white')]),
  ...edges(54608, 56700), line(59329, 59931, -0.07, 0.12, 'yellow'), line(59329, 59931, -1.66, 0.14, 'sky'), line(59329, 59931, 1.45, 0.14, 'sky'),
  ...edges(59931, 60658),
];

/** 찻길 옆 가게 앞마당과 갓길 [처음, 끝, 옆 거리 둘, 바닥]. 건물 앞마당 자료(2025년 11월 참고 자료)를 노선 자리로 옮기고 길과 겹치는 곳은 길을 남겼다.
 *  36·38·39·41번은 참고 자료에서 바로 어림했다. 땅 높이를 따라 깐다 */
export const YARD_WORKS: [number, number, number, number, 'lot' | /** 아스팔트가 아닌 콘크리트와 자갈 마당 */ 'bare' | 'granite' | 'block' | 'earth' | 'maroon' | 'bluepaint' | 'kerb'][] = [
  [6110, 6205, -12.5, -9.7, 'block'], [6076, 6108, -19, -13.8, 'lot'], [6070, 6150, 2.15, 15, 'bare'], [6284, 6440, 2.2, 9, 'lot'], [25645, 25665, -20, -6.4, 'bare'], [25697, 25722, -9.5, -6.4, 'bare'], [6150, 6204, 2.15, 15, 'granite'], [6204, 6240, 2.15, 9, 'granite'], [8021, 8050, -19, -9.9, 'lot'], [8262, 8299, 6.4, 21, 'lot'], [8540, 8640, 1.45, 14.5, 'lot'], [8845, 8915, 1.8, 11.5, 'block'],
  // 25~46번 건물 앞마당(네모를 길 좌표로 옮김)
  [7036, 7180, 1.9, 5, 'earth'], [7112, 7133, -34, -12, 'bare'], [7154, 7186, -27, -10.8, 'lot'], [7405, 7438, -30, -17, 'earth'], [7395, 7409, -17, -9.8, 'lot'], [10350, 10408, 9.5, 40, 'lot'], [10947, 11022, 4, 29, 'lot'], [10950, 10970, -29, -15, 'earth'], [11240, 11292, 9, 31, 'bare'], [11283, 11300, -37, -21, 'bare'], [11226, 11283, -26, -8.4, 'lot'], [11838, 11880, 10, 40, 'lot'], [11843, 11868, -16, -8.8, 'bare'], [13400, 13415, 4.6, 24, 'lot'],
  [7702, 7748, -13, -5.4, 'block'], [7950, 8012, 9, 34, 'lot'], [7984, 8021, -30, -9.9, 'lot'], [8542, 8604, -24, -9.8, 'lot'],
  [10340, 10376, -26, -8.4, 'lot'], /* 10.45~10.49km 는 냇물 위의 다리 */ [10240, 10256, 1.7, 7.5, 'lot'], [10256, 10376, 1.7, 4, 'lot'], [10376, 10446, 1.7, 7.5, 'lot'], /* 다리 앞 찻길의 붉은 띠 둘 */ [10434.8, 10436.2, -8.4, -5.3, 'maroon'], [10443, 10444.2, -8.6, -5.6, 'maroon'], [10600, 10700, -11.4, -8.4, 'earth'], [10800, 11385, -1.6, 9, 'lot'], [10920, 10975, -13, -8.9, 'earth'], 
  [11520, 11690, 1.5, 3.6, 'earth'], [11597, 11649, -24, -12.4, 'lot'], [11690, 11733, -1.6, 10, 'lot'], [11733, 11773, -1.6, 4.4, 'lot'], [11773, 11990, -1.6, 10, 'lot'], [12118, 12157, 1.6, 15.5, 'lot'], [12157, 12172, 1.6, 15.5, 'bare'], [12100, 12170, -12.6, -9.1, 'block'], [12290, 12580, -1.6, 5, 'lot'], [12420, 12490, 5, 14, 'lot'], [12425, 12475, -14, -9, 'earth'],
  [13000, 13020, 1.55, 20, 'bare'], [13094, 13130, 1.55, 4.5, 'bare'], [13215, 13310, 1.55, 4.5, 'bare'], [13400, 13450, 1.55, 4, 'bare'], [13685, 13714, 1.55, 5, 'lot'], [13020, 13094, 1.55, 20, 'bare'], [13332, 13369, -9.6, -8, 'earth'], [13310, 13400, 1.5, 4.6, 'earth'], [13310, 13400, 4.6, 24, 'lot'], [13600, 13672, 1.5, 16, 'lot'], [13616, 13668, -25, -8.4, 'lot'], [13935, 13990, 1.5, 21, 'lot'], [14222, 14250, 1.6, 8, 'earth'],
];
/** 찻길 위의 칠 [처음, 끝, 옆 거리 둘, 색]: 36번 앞의 붉은 띠와 푸른 칠, 42번 왼쪽 차로의 붉은 어린이 보호구역 칠 */
export const PAINT_WORKS: [number, number, number, number, 'maroon' | 'bluepaint' | 'umber'][] = [/* 25.0km 오른쪽 넓은 벽돌 보도 */ [24757, 25047, -1.05, 2.4, 'umber'], [25047, 25186, -1.05, 2.4, 'maroon'], [10366, 10372, -5, -1.9, 'maroon'], [10368, 10375, -0.4, 5.6, 'bluepaint'], [12100, 12143, -8.1, -5.2, 'maroon'], [12161, 12243, -8.1, -5.2, 'maroon']];

/** 가로로 깐 널 바닥(144번: 분홍빛 갈색, 널 폭 약 0.14m)과 붉은 칠(205번) */
export const DECK_WORKS: { from: number; to: number; lat: [number, number]; kind: 'cedar' | 'bark' | 'pewter' | 'fawn' | 'ashen' | /** 밭을 덮은 검은 비닐 */ 'film' | /** 232·233번 청록 보행로 */ 'mint' | /** 43.0km 붉은 흙비탈 */ 'rust' | 'slate' | 'sky' | 'soil' | 'clod' | 'oxide' | 'drab' | 'taupe' | 'putty' | /** 풀이 난 잔디 블록 */ 'sod' | 'coral' | 'worn' | 'shell' | 'peel' | 'blush' | 'peach' | 'mauve' | 'cream' | 'rose' | 'sandy' | 'earth' | 'bluepaint' | 'maroon' | 'scarlet' | 'ash' | /** 마른 모래빛 흙마당 */ 'ecru' | 'pebbly' | 'dust' | 'grate' | 'drain' | 'block' | 'paver' | 'umber' | 'herring' | 'redpave' | 'granite' | 'lot' | 'bare' | 'plank' | 'red' | 'pink' | 'apricot' | 'brick' | 'stone' | 'kerb' | 'gravel' | 'tar' | 'tarmac' | 'loam' | 'shingle' | 'teal' | 'clay' | /** 흙물이 든 콘크리트 */ 'dun' | /** 다리 밑 흙바닥 */ 'silt' | /** 풀이 성긴 회색 돌비탈 */ 'scree'; /** 땅 높이를 따라 깐다 */ flow?: true; /** 고르지 않은 땅이 비치지 않게 더 띄우는 높이(m) */ /** 이 옆 거리 안은 땅이 아니라 길 높이에 둔다(기본 8) */ near?: number; rise?: number; /** 다른 바닥 위에 한 겹 더 얹는다 */ top?: true; /** 바깥·안쪽 가장자리의 꺾은선 [거리, 옆]. 있으면 lat 대신 쓴다 */ out?: [number, number][]; inn?: [number, number][] }[] = [
  { from: 120, to: 362, lat: [-10.4, -1.9], kind: 'tar' }, { from: 120, to: 525, lat: [-1.62, 0.96], kind: 'brick' }, { from: 120, to: 525, lat: [0.96, 2.2], kind: 'stone' }, { from: 120, to: 525, lat: [2.2, 2.4], kind: 'kerb' }, { from: 120, to: 525, lat: [-1.92, -1.62], kind: 'kerb' },
  { from: 525, to: 818.3, lat: [-1.72, 1.72], kind: 'pink' }, /* 4번 다리: 참고 자료의 짙은 회색 바닥 */ { from: 818.3, to: 896, lat: [-1.72, 1.72], kind: 'ash' }, { from: 896, to: 905, lat: [-1.72, 1.72], kind: 'pink' }, { from: 905, to: 1557, lat: [-1.6, 1.6], kind: 'pink' }, ...[-1, 1].flatMap((e) => [[525, 818.3, 1.72], [905, 1557, 1.6]].map(([from, to, w]) => ({ from, to, lat: (e < 0 ? [-w - 0.14, -w] : [w, w + 0.14]) as [number, number], kind: 'kerb' as const }))),
  { from: 2818, to: 2946, lat: [-1.95, 1.95], kind: 'plank' },
  ...PINK.flatMap(([from, to]) => [{ from, to, lat: [-1.62, 1.6] as [number, number], kind: 'pink' as const }, { from, to, lat: [-1.76, -1.62] as [number, number], kind: 'kerb' as const }, { from, to, lat: [1.6, 1.76] as [number, number], kind: 'kerb' as const }, ...outVerge(from === 1557 ? 1702 : from, to).map(([a, b]) => ({ from: a, to: b, lat: [1.76, 3.0] as [number, number], kind: 'apricot' as const }))]),
  ...VERGE.map(([from, to]) => ({ from: from === 2946 ? 3090 : from, to, lat: (from === 3420 ? [5.3, 6.9] : [2.12, 3.45]) as [number, number], kind: 'apricot' as const })), { from: 3420, to: 3643, lat: [1.8, 5.2], kind: 'earth' }, { from: 4860, to: 5120, lat: [-19.5, -4.4], kind: 'soil' }, { from: 4860, to: 5120, lat: [5.3, 10.4], kind: 'soil' },
  ...LOW_DECKS, ...SKY_DECKS, /* 98·99번 오른쪽 나란한 농로 */ { from: 28656, to: 29032, lat: [5.3, 7.7], kind: 'shell', flow: true },
  // 22·28~31·36~49번: 자전거길 바닥, 배수로, 오른쪽 마당
  ...STREETS.map((q) => ({ from: q.from, to: q.to, lat: q.w, kind: q.deck })),
  /* 84번 왼쪽: 청평교 반대 차로 */ { from: 24590, to: 24714, lat: [-8.3, -3.1], kind: 'tar' },
  ...MID_DECKS, ...UP_DECKS, ...GANG_DECKS, ...CHON_DECKS, ...LOOK_DECKS, ...NEAR_DECKS, ...UIAM_DECKS, ...LAKE_DECKS, ...SEO_DECKS, { from: 5990, to: 6240, lat: [1.55, 2.15], kind: 'grate' }, ...YARD_WORKS.map(([from, to, a, b, kind]) => ({ from, to, lat: [a, b] as [number, number], kind })),
  { from: 8240, to: 8272, lat: [-1.9, -1.5], kind: 'kerb' },
  { from: 13500, to: 13790, lat: [-2.2, -1.45], kind: 'ash' }, { from: 7667, to: 7712, lat: [-2.1, 2.4], kind: 'cream' }, { from: 6440, to: 6560, lat: [-2.25, -1.55], kind: 'grate' }, /* 66.38~66.44km 왼쪽 배수 덮개: 2015년 8월 참고 자료, 두 끝은 어림 */ { from: 66378, to: 66436, lat: [-2.05, -1.62], kind: 'grate' }, { from: 14505, to: 14560, lat: [-2.95, -2.1], kind: 'grate' }, { from: 10010, to: 10090, lat: [-2.4, -1.3], kind: 'tar' }, { from: 14510, to: 14640, lat: [2.05, 2.9], kind: 'ash' },
  { from: 14850, to: 15409, lat: [2.68, 3.2], kind: 'gravel' }, // 52번 오른쪽 자갈 갓길
  { from: 41280, to: 41593, lat: [-1.52, 1.4], kind: 'plank' }, { from: 41628, to: 42282, lat: [-1.52, 1.4], kind: 'plank' }, { from: 59329, to: 59931, lat: [-1.62, 1.42], kind: 'red' },
];
/** 회색 바닥 가운데 뚜렷이 새것이거나 낡은 토막. 적지 않으면 구간의 값(used) */
export const ROAD_AGE: [number, number, 'fresh' | 'used' | 'old'][] = [];
/** 노란 콘크리트 토막 줄(189~194번) */
export const BLOCK_WORKS: { from: number; to: number; lat: number; gap: number; pale?: boolean }[] = [/* 2015년 8월 참고 자료 54.7km·54.85km: 강촌대교 밑을 나서면서부터 이어진다 */ { from: 54692, to: 56664, lat: 1.8, gap: 1.0 }, ...MID_BLOCKS];
/** 가로등. 52번 앞의 두 등과 53번 등의 자리를 재니 간격이 37.7m 였다. arms 는 144번 찻길 가운데의 두 팔 등 */
export const LAMP_WORKS: { s: number[]; lat: number; kind: /** 54.2km 짙은 회색 기둥에 휜 팔 둘 */ 'lily' | 'arm' | 'arms' | 'spin' | /** 강가 산책로의 흰 장식 기둥 */ 'crown' | /** 가평제방길의 은색 등. 밑동이 초록이다 */ 'town'; /** 팔이 길 쪽으로 뻗는다(왼쪽에 선 등도) */ inward?: true }[] = [
  { s: Array.from({ length: 15 }, (_, i) => 14864.4 + i * 37.68), lat: 4.7, kind: 'arm' }, ...MID_LAMPS, ...UP_LAMPS, ...GANG_LAMPS, ...LOOK_LAMPS, ...NEAR_LAMPS,
  { s: [41288, 41331, 41376, 41421, 41466, 41511, 41556, 41664, 41709, 41754, 41799, 41844, 41889, 41934, 41979, 42024, 42069, 42114, 42159, 42204], lat: -12.9, kind: 'arms' },
  // 끝에 바람개비 꼴이 달린 은색 기둥: 144번에서 보이는 하나만 세운다
  { s: [41898.6], lat: 2.15, kind: 'spin' },
];
/** 나란한 찻길 다리 위의 줄과 분리대(141·142·144번). 높이는 다리 자료(along)와 같다 */
export const ROAD_DECKS = [{ from: 41288, to: 42280 }];
/** 41.6km 섬 위: 두 다리 사이 땅을 지나는 네 차로. 콘크리트 분리대와 바깥 난간은 여기서 끊기고, 참고 자료에는 두 찻길 사이에 두 면 가드레일이 선다. joints 는 다리 이음매의 [거리, 옆 범위] */
export const ISLAND_ROAD = { from: 41587, to: 41653, lat: [-23.6, -2.1] as [number, number], median: [41588.5, 41636] as [number, number], outer: [41589, 41643] as [number, number], joints: [[41586.8, -23, -2.2], [41637.2, -12.6, -2.2], [41646.5, -23, -13.4]] as [number, number, number][] };

/** 호수로 내민 데크 옆의 땅: 왼쪽 돌축대의 아래와 위 [옆 거리], 찻길 가운데, 바위 비탈이 시작하는 자리와 높이, 오른쪽 물가 */
export interface Shelf { from: number; to: number; wall: [number, number]; road: { name: string; lat: number }; cliff: number; rise: number; water: number; /** 벽처럼 선 비탈을 떨기가 자랄 만큼 눕힌 토막 */ ease?: [number, number]; /** 바위가 드러난 범위와 앞에서 뒤로 고르게 나눈 높이(m, 참고 자료의 눈높이에서 푼 어림) */ rock: [number, number, number[]][] }
/** 난간 바로 밑이 물인 구간(24·32번)의 오른쪽 물가 자리. 지도의 물가는 더 멀다 */
export const COVES: { from: number; to: number; water: number | [number, number][]; /** 지도의 물가가 참고 자료보다 가까워 밀어내는 구간(13번: 산책로 바깥이 물가) */ push?: true; /** 이 옆 거리까지 물로 바꾼다(지도에 물이 빠진 댐 위쪽). 없으면 45m */ reach?: number; /** 물이 길 왼쪽에 있다 */ left?: true }[] = [{ from: 47116, to: 47886, left: true, water: [[47116, 13.5], [47176, 12.5], [47216, 14], [47256, 12], [47296, 9.4], [47326, 8.8], [47366, 10.6], [47396, 10.4], [47436, 12.4], [47476, 9.8], [47536, 12], [47596, 12], [47676, 11], [47716, 13.5], [47776, 12.4], [47826, 14], [47886, 17]] }, /* 45.8km 서사천 어귀: 붉은 다리 바로 앞까지 강물이 들어온다 */ { from: 45752, to: 45940, left: true, reach: 120, water: [[45752, 62], [45768, 48], [45794, 35.5], [45812, 24], [45824, 18], [45838, 11], [45846, 7], [45878, 7], [45884, 12], [45892, 15], [45906, 20], [45940, 26]] }, { from: 3426, to: 3640, water: 9.5, push: true }, { from: 6160, to: 6240, water: 26, push: true }, { from: 6715, to: 6918, water: 2.6 }, { from: 9045, to: 9300, water: 3.4 }, { from: 9310, to: 9898, water: 3.8 }, ...LAKE_SHORES.map((p) => ({ from: p[0][0] - 10, to: p[p.length - 1][0] + 10, water: p, reach: p[0][0] === 59188 ? 230 : p[0][0] === 63780 ? 110 : p[0][0] === 67438 ? 90 : undefined })), /* 237·239번 데크 왼쪽: 숲 비탈이 난간까지 온다 */ { from: 69136, to: 70036, left: true, push: true, water: 40 }];
export const SHELVES: Shelf[] = [{ from: 59326, to: 59934, wall: [2.3, 2.9], road: { name: '박사로', lat: -7.8 }, cliff: 11.8, rise: 12, water: 1.95, ease: [59800, 59942], rock: [[59478, 59560, [1.6, 3.2, 4.2, 4, 3.4, 4, 3.2, 1.6]], [59590, 59636, [1.8, 4, 4.6, 4.2, 3, 1.6]], [59674, 59706, [1.4, 2.6, 3, 1.6]], [59743, 59810, [1.4, 2.8, 3.4, 2.8, 3.2, 1.6]]] }];

/** 전봇대 줄. 참고 자료에서 가까운 기둥의 자리를 재고 같은 간격으로 앞뒤에 이었다(어림). lamp 는 찻길 쪽으로 뻗은 가로등 팔, plain 은 전선 없는 기둥 */
const row = (from: number, n: number, gap = 40) => Array.from({ length: n }, (_, i) => from + i * gap);
export const POLE_WORKS: { s: number[]; lat: number; /** 기둥마다 다른 옆 거리 */ lats?: number[]; h: number; lamp?: 1 | -1; plain?: true; steel?: true }[] = [
  { s: [15061, 15097, 15133, 15169, 15205], lat: -13.6, h: 12.2 },
  { s: row(6137, 4), lat: 2.75, h: 12 }, { s: row(6167, 3), lat: -13.5, h: 10 }, { s: row(7056, 5), lat: 4.4, h: 12 }, { s: row(7345, 5), lat: -2.1, h: 12.5, lamp: -1 }, { s: row(7676, 2), lat: 3.6, h: 11 }, { s: [9980], lat: -15.6, h: 12 }, { s: row(10020, 3), lat: -13.4, h: 12 }, { s: row(7978, 11, 41.6), lat: 2.6, h: 12 }, { s: row(8502, 3, 41.86), lat: -11, h: 12.5 }, { s: row(8627.6, 5, 41.86), lat: -14.6, h: 12.5 }, { s: row(8836.9, 4, 41.86), lat: -11, h: 12.5 },
  ...GANG_POLES, ...UP_POLES, ...LOOK_POLES, ...UIAM_POLES, ...LAKE_POLES, { s: [15904.4], lat: 4.6, h: 9 }, { s: [28618, 28658], lat: -3.4, h: 8.5 }, { s: [25454.6, 25494], lat: -4.3, h: 9.5 },
  { s: row(10330, 3), lat: -23, h: 11 }, { s: row(10322, 4), lat: 6.2, h: 14, lamp: -1 }, { s: row(10628, 3), lat: -10.8, h: 11.5 }, { s: row(10636, 4), lat: 6.6, h: 12.5 }, { s: row(10919, 3), lat: 9.6, h: 13 }, { s: [10960, 10962.2, 10964.6], lat: -11.7, h: 8.4, plain: true },
  { s: row(11210.6, 3), lat: -12.8, h: 12.5 }, { s: row(11244, 4), lat: 4.2, h: 12.5 }, { s: row(11543, 4), lat: -15.4, h: 12 }, { s: row(11592, 3), lat: 3.9, h: 12 }, { s: row(11820, 4), lat: 3.6, h: 13 }, { s: row(11871, 2), lat: -11.2, h: 11 },
  { s: row(12179, 3), lat: -13.2, h: 12 }, { s: row(12194, 2), lat: 3.2, h: 12 }, { s: row(12411, 3), lat: 2.9, h: 13.5 }, { s: row(12451, 3), lat: -12.8, h: 12.5 }, { s: row(12766, 3), lat: 4.4, h: 12.5 }, { s: row(12774, 2), lat: -15, h: 11.5 },
  { s: row(13055, 3), lat: -10.9, h: 12.5 }, { s: row(13039.5, 3), lat: 2.3, h: 12.5 }, { s: row(13339.5, 3), lat: -10.2, h: 11 }, { s: row(13342, 2), lat: 5.2, h: 13 }, { s: row(13634, 2), lat: -12, h: 9.5, lamp: 1 }, { s: row(13619, 4), lat: 3.4, h: 12.5 },
  { s: row(13909, 3), lat: 4.4, h: 12.5 }, { s: row(14201, 4), lat: -10.1, h: 13 },
];
/** 담과 축대 [처음, 끝, 두 끝의 옆 거리, 높이, 두께, 겉]. rail 은 위에 얹은 주황 난간. 25번 사암 블록 담, 29번 콘크리트 담과 돌쌓기, 31번 흰 담, 32번 돌 축대, 44번 낮은 다리 턱, 48번 낮은 담, 49번 막돌 담 */
export const WALL_WORKS: { from: number; to: number; a: number; b: number; h: number; w: number; kind: /** 53.5km: 판 이음마다 검은 물때가 흘러내린 콘크리트 */ 'grime' | /** 28.2km: 녹슨 기둥에 물결 철판 */ 'tin' | /** 158번: 검은 돌을 켜켜이 붙인 옹벽 */ 'slate' | /** 35.1km: 깎아 낸 짙은 바위 벼랑 */ 'crag' | 'sand' | 'conc' | 'rubble' | 'white' | 'red' | 'rib' | 'orange' | 'ashlar' | /** 세로 홈 블록 */ 'flute' | 'timber' | 'lime' | 'stain' | 'brick' | 'grey' | 'old' | 'gabion' | 'setstone' | 'setpale' | 'umber' | 'mural' | /** 검은 그물을 친 담 */ 'soot' | /** 둥근 돌무늬를 찍은 콘크리트(215·216번) */ 'moulded'; ivy?: number; rail?: true; /** 양 끝을 막는다 */ cap?: true; /** 위에 짙은 회색 세로살 난간 */ bars?: true; /** red 앞에 쇠기둥을 세우지 않는다 */ plain?: true; /** 위에 초록 그물 울타리(35번). hook 은 머리가 꺾인 회색 기둥에 철선을 건 낙석 울타리(204·209~219번) */ net?: true | 'hook' }[] = [
  ...MID_WALLS, ...UP_WALLS, ...GANG_WALLS, ...LOOK_WALLS, ...NEAR_WALLS, ...UIAM_WALLS, ...LAKE_WALLS,
  /* 6.01~6.07km 왼쪽 연수원 마당을 받친 벽돌 옹벽(2025년 11월 참고 자료, 자리는 참고 자료, 높이는 어림) */ { from: 6006.5, to: 6009, a: -20, b: -14.3, h: 4.2, w: 0.4, kind: 'sand', bars: true }, { from: 6009, to: 6068, a: -14.3, b: -14.3, h: 4.2, w: 0.4, kind: 'sand', bars: true }, { from: 6068, to: 6075, a: -14.3, b: -21, h: 4.2, w: 0.4, kind: 'sand', bars: true },
  { from: 7036, to: 7084, a: -14, b: -13.6, h: 1.9, w: 0.5, kind: 'sand', rail: true }, { from: 8230, to: 8275, a: 2.6, b: 3.6, h: 1.5, w: 0.3, kind: 'conc' }, { from: 8275, to: 8298, a: 3.6, b: 4.2, h: 0.8, w: 0.8, kind: 'rubble' },
  { from: 8850, to: 8870, a: 6.4, b: 6.2, h: 1.3, w: 0.2, kind: 'white' }, { from: 9120, to: 9225, a: -14.5, b: -14.5, h: 2.3, w: 0.5, kind: 'rubble' }, ...BEND.slice(0, 9).map(([s, l], i) => ({ from: s, to: BEND[i + 1][0], a: l - 5.6, b: BEND[i + 1][1] - 5.6, h: 0.75, w: 0.35, kind: 'conc' as const, net: true as const })), ...[[9560, 9612], [9612, 9662], [9662, 9742], [9742, 9802], [9802, 9862], [9862, 9902]].map(([a, b]) => ({ from: a, to: b, a: roadMid({ mid: MID32, poly: true }, a) - 5, b: roadMid({ mid: MID32, poly: true }, b) - 5, h: a > 9612 ? 2.5 : 1, w: 0.35, kind: 'conc' as const, net: true as const })),
  { from: 9990, to: 10050, a: -13.9, b: -10.4, h: 1.5, w: 0.5, kind: 'ashlar', net: true }, { from: 10050, to: 10110, a: -10.4, b: -10.2, h: 1.5, w: 0.5, kind: 'ashlar', net: true }, { from: 11266, to: 11300, a: -11.6, b: -11.6, h: 0.95, w: 0.07, kind: 'white' }, { from: 11848, to: 11880, a: -11.4, b: -11.4, h: 0.95, w: 0.07, kind: 'white' }, { from: 12694, to: 12778, a: -1.95, b: -1.95, h: 0.55, w: 0.28, kind: 'conc' }, { from: 12742, to: 12756, a: -11.35, b: -11.35, h: 0.95, w: 0.3, kind: 'conc' }, { from: 13921, to: 13942, a: -9.9, b: -9.9, h: 0.85, w: 0.12, kind: 'orange' }, { from: 14229.5, to: 14239.5, a: 2.5, b: 2.5, h: 1.05, w: 0.45, kind: 'rubble' },
];
/** 가게 간판과 표지. 글은 옮기지 않고 판의 크기와 색만 둔다. up 은 판 밑의 높이, bar 는 판 위쪽 색 띠 */
export const SIGN_WORKS: { s: number; lat: number; w: number; h: number; up: number; face: string; post?: string; one?: true; bar?: string; turn?: number; /** 옆 전봇대에 매단 도로 표지의 뒷면 */ hung?: true; mark?: 'chev' | 'text' }[] = [
  ...MID_SIGNS, ...UP_SIGNS,
  { s: 7083, lat: 3.6, w: 0.9, h: 1.1, up: 1.1, face: '#e4e2da' }, { s: 10360.5, lat: -14, w: 2.2, h: 1.9, up: 0.9, face: '#e8e7e1', post: '#d9d8d2' },
  { s: 10960, lat: 4.4, w: 1.5, h: 3.4, up: 0.5, face: '#dfe4ec', bar: '#c5597f' }, { s: 10964, lat: 9, w: 2.1, h: 2.1, up: 4.6, face: '#6d6b6b', post: '#8b8d8c', one: true },
  { s: 11250.6, lat: -15.2, w: 3.2, h: 4.4, up: 0.2, face: '#1c1d1f', bar: '#cfcf48' }, { s: 11270, lat: 5.2, w: 1.1, h: 3.1, up: 0.3, face: '#8fa9b8', post: '#4c4f50' }, { s: 11861, lat: 7.8, w: 3.2, h: 2.4, up: 3, face: '#d9b545', bar: '#34559a', post: '#2f4f98' },
  { s: 12452.5, lat: 5.2, w: 2.9, h: 2, up: 2, face: '#d7dbe6', post: '#d9d8d0', one: true }, { s: 12759, lat: 7, w: 2.7, h: 2, up: 3, face: '#dfe3e2', post: '#6d6f70' }, { s: 13039.4, lat: 4.2, w: 1.3, h: 1.4, up: 0.9, face: '#e7e4d6', bar: '#d8b41f', post: '#8d8f8e' },
  { s: 13339.3, lat: -8, w: 3.9, h: 2.5, up: 5, face: '#6c7376', post: '#80878a', hung: true }, ...[0, 1, 2, 3, 4].map((i) => ({ s: 13645, lat: -25.4 + i * 2.6, w: 2.4, h: 3.5, up: 0.9, face: '#74352f', post: '#5b4a3e', bar: '#8a4a40' })), { s: 13642.5, lat: -10.4, w: 1.8, h: 2.6, up: 0.9, face: '#e2e1db' },
  { s: 13948, lat: -10.8, w: 0.95, h: 4.4, up: 0.2, face: '#dcdbd6', bar: '#c22a2a' }, { s: 14242, lat: -14.5, w: 1.1, h: 3.4, up: 0.2, face: '#a9adb0', post: '#55585a' },
];
/** 주차선 [처음, 끝, 옆 거리 둘, 칸 폭] */
export const BAY_WORKS: [number, number, number, number, number][] = [[8569, 8597, 1.75, 6.6, 2.5], [10950, 10968, 5, 9, 2.6], [13648, 13670, 3.6, 8.2, 2.5]];
/** 저절로 서는 전봇대, 가드레일, 버스 정류장을 두지 않는 범위 */
export const PLAIN_WORKS: [number, number, number, number][] = [
  [41560, 41680, -23.7, -2], [26365.5, 26379, -4.6, -1.2], [51157.4, 51160.6, -3.6, -1.6], [51173.4, 51177.2, -3.6, -1.6], [51274.8, 51277.6, -3.6, -1.6], [51373.8, 51376.3, -3.6, -1.6], [51579.7, 51582.3, -3.6, -1.6], [51793.7, 51796.4, -3.6, -1.6], // 41.6km 섬 위 찻길, 길섶에 붙는 콘크리트 길의 어귀
  [120, 530, -20, 4], [5945, 6265, -30, 20], [5730, 5945, -30, 20], [6265, 6922, -30, 20], [6922, 10090, -36, 25], [10090, 14470, -30, 25], ...MID_PLAIN, ...UP_PLAIN, ...GANG_PLAIN, ...CHON_PLAIN, ...UIAM_PLAIN, ...LAKE_PLAIN, ...SEO_PLAIN];

/** 풀 사이에 드러난 흙. 가장자리가 들쭉날쭉하다 */
export const DIRT_WORKS: { from: number; to: number; lat: [number, number]; /** 오른쪽 끝이 자전거길 포장에 바로 붙는다 */ tight?: true }[] = [{ from: 54964, to: 55746, lat: [-9.4, -1.56], tight: true }, { from: 55746, to: 56286, lat: [-7.4, -2.1] }];
/** 노면 색을 참고 자료 쪽으로 당기는 곱하기 색 */
export const TONE_WORKS = [{ from: 14850, to: 15409, lat: [-2.05, 2.7] as [number, number], color: '#ece3db' }, { from: 15409, to: 15762, lat: [-1.95, 1.95] as [number, number], color: '#ece3db' }];

/** 밝은광장 자료의 거리 0 이 노선에서 놓인 곳. 노선 앞을 남한강길 쪽으로 늘여 23.4m 밀렸다 */
export const PLAZA_AT = 23.4;
/** 1번: 밝은광장. 거리는 PLAZA_AT 에서 잰다 */
export const PLAZA = {
  /** 판석, 붉은갈색 데크, 회색 데크, 잔디, 흙 [처음, 끝, 옆 거리 둘] */
  stone: [-0.6, 33, 3.35, 27] as const, deck: [-21, -0.6, 3.35, 11] as const, back: [-21, -0.6, 11, 27] as const, boards: [9.4, 42, -9.5, -3.45] as const, dirt: [-10, 2.3, -4.7, -3.3] as const,
  sign: [1.87, 3.4] as const, aed: [4.2, -3.6] as const, tower: [33.3, 10.6] as const,
  /** 앞 참고 자료에서 둘레를 잰 땜질 자국 [거리, 옆]: 어두운 띠, 매끈한 땜질, 낙엽 낀 빗물받이 */
  band: [[4.45, -3], [4.3, -1.58], [3.8, -0.06], [3.7, 2.46], [3.6, 3.05], [3.1, 3.05], [3.1, 2.34], [3.1, 0.05], [3.1, -0.85], [3.2, -1.51], [3.4, -3]] as const,
  patch: [[4.0, -1.62], [4.7, -1.03], [5.4, -0.74], [5.55, -0.5], [5.45, -0.32], [4.9, -0.12], [4.1, -0.09], [3.8, 0.03], [3.62, 0.53], [3.5, 0.31], [3.55, 0.06], [3.45, -0.31], [3.45, -0.58], [3.5, -0.96], [3.65, -1.3]] as const, grate: [[4.12, -2.3], [4.0, -1.6], [3.68, -1.42], [3.75, -2.2]] as const,
  racks: [[1.95, 5.1], [2.0, 6.7], [2.05, 8.3]] as const, cones: [[13.5, -5.4], [18, -5.2], [23, -5]] as const, bench: [30, -5.3] as const,
  fence: [[33, 25.7], [30.6, 17.2], [33, 7.6], [43, 5]] as const,
};
/** 27번 위쪽 도로 표지: 기둥에서 왼쪽으로 뻗은 팔에 흰 판(주의 세모)과 파란 판이 붙어 있다. 자리는 참고 자료 화소로 풀었다 */
export const SLOW_SIGN = { s: 7683, post: 1.75, lat: -1.1, w: 3.1, h: 1.6, up: 5.2 };
/** 52번: 왼쪽 경춘로의 문형 안내판. 읽히는 글만 옮겼다 */
export const GANTRY = { s: 15086.5, post: -13.6, far: -33, top: 8.1 };
/** 풀과 나무를 두지 않을 네모 [처음, 끝, 옆 거리 둘] */
const ROOM: Partial<Record<(typeof DECK_WORKS)[number]['kind'], true>> = { lot: true, bare: true, granite: true, block: true, paver: true, earth: true, soil: true };
export const CLEAR: (readonly [number, number, number, number])[] = [
  [40903, 41062, -12.4, 3.1], [39988, 40236, -10.6, -2.6], [40236, 40570, -12.6, -0.7], [39988, 40236, 2.6, 6.7], // 41.0km 와 40.0km 의 옆 찻길, 보도, 턱
  [24552, 24594, -12, 24], // 84번 네거리(world/bukhangang-yard.ts)
  [40846, 40903, 1.4, 26], [40570, 40633, -36, 8], [40618, 40683, -46, -4.4], // 자라섬 원형 교차로와 카페 옆 주차장(world/bukhangang-spots4.ts)
  [51639, 51754.6, -21, -1.65], // 177번 뒤 쉼터 마당(world/bukhangang-spots8.ts)
  [24728, 25218, -14.4, 2.4], // 85·86번: 노선이 오른쪽 보도를 지나는 동안 왼쪽 찻길
  ...ROAD_WORKS.filter((q) => Array.isArray(q.edge)).flatMap((q) => Array.from({ length: Math.ceil((q.to - q.from) / 20) }, (_, i) => { const s = q.from + i * 20, m = roadMid(q, s + 10), w = q.lanes.find((x) => s + 10 <= x.to) ?? q.lanes[q.lanes.length - 1]; return [s, Math.min(q.to, s + 20), m - w.l * (w.two ? 2 : 1) - (w.side ?? 1) - 0.6 - (q.wide ? roadMid({ mid: q.wide.map(([a, b]): [number, number] => [a, b]), poly: true }, s + 10) : 0), roadMid({ mid: q.edge as [number, number][], poly: true }, s + 10) + 0.3] as const; })),
  ...ROAD_WORKS.filter((q) => !Array.isArray(q.edge)).flatMap((q) => q.lanes.map((w, i) => [i ? q.lanes[i - 1].to : q.from, w.to, -5.6 - w.l * (w.two ? 2 : 1) - (w.side ?? 1), 1.9] as const)), ...DECK_WORKS.filter((q) => ROOM[q.kind] || q.flow).map((q) => [q.from, q.to, q.lat[0], q.lat[1]] as const),
  [120, 452, -10.5, -1.9], ...([PLAZA.stone, [-22, 2.4, 3.2, 27], [28, 33, 27, 30], PLAZA.boards, PLAZA.dirt, [2.3, 9.4, -7, -3.2], [28, 44, 5, 27], [-34, 0, -3.6, 3.6]] as const).map(([a, b, c, d]) => [a + PLAZA_AT, b + PLAZA_AT, c, d] as const)];

/** 자작나무 줄(9번). 나무 자리는 wayside 의 줄기 가는 나무와 같다 */
export const BIRCH = { from: 2303, to: 2402, gap: 3.3, lat: [-6.4, -9.6] as const };
/** 흰 개망초가 피는 띠(3·5~10·12번). 범위는 풀 띠(wayside)와 같고, 무리는 화면에 보이는 만큼의 어림이다 */
export const BLOOM_WORKS: { from: number; to: number; lat: [number, number]; h: number }[] = [
  /* 54.14km 오른쪽 길가 꽃밭(2015-08 참고 자료) */ { from: 54124, to: 54157, lat: [1.65, 2.6], h: 0.55 },
  { from: 512, to: 552, lat: [-6.5, -3.4], h: 0.4 }, { from: 940, to: 1557, lat: [-2.8, -2.2], h: 0.42 }, /* 1.74~3.4m 는 새로 붙은 회색 산책로 */ { from: 940, to: 1557, lat: [3.9, 5.6], h: 0.55 }, { from: 940, to: 1557, lat: [-8, -5], h: 0.4 },
  { from: 3643, to: 3950, lat: [3.15, 4.9], h: 0.62 }, { from: 3806, to: 3830, lat: [-12, -3.6], h: 0.35 }, { from: 4392, to: 4430, lat: [5, 7.4], h: 0.35 }, { from: 4690, to: 4702, lat: [-4.8, -3.6], h: 0.95 }, { from: 4682, to: 4705, lat: [4, 9], h: 0.32 }, { from: 5284, to: 5294, lat: [-5.4, -3.2], h: 0.95 }, { from: 5284, to: 5310, lat: [4, 8], h: 0.32 },
  { from: 1690, to: 1800, lat: [3.9, 9], h: 0.38 }, { from: 1990, to: 2060, lat: [-4.3, -2.25], h: 0.5 }, { from: 2290, to: 2400, lat: [-4.6, -2.2], h: 0.35 }, { from: 2606, to: 2700, lat: [-4.4, -2.1], h: 0.5 }, { from: 2560, to: 2700, lat: [3.6, 6.8], h: 0.5 }, { from: 3170, to: 3300, lat: [3.9, 6], h: 0.4 },
];
