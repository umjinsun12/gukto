import { E, lone, off, paint, rows, type Stretch } from './namhangang-chungju-kit';
import { green, mown, pave } from './namhangang.wayside';
import { PALDANG_YARDS } from './namhangang-paldang-houses';
import type { SectionDef, WaysideDef } from './types';

/** 0.52~0.91km: 제2팔당대교 공사장을 강 쪽으로 돌아가는 길.
 *  받은 노선과 4번 자료(2015년)는 공사 전의 곧은 길이라, 최근 참고 자료와 참고 지도의 자전거길대로 바꿨다(scripts/routes/namhangang-bends.json, 2026-12-27). 노선의 길이가 같아 뒤쪽 거리는 그대로다.
 *  포장의 폭과 흰 줄 셋, 방호벽의 자리는 참고 자료에서 재고, 방호벽, 울타리, 빈터, 다리의 모습은 경강로에서 본 2026년 6월 참고 자료를 따랐다. 울타리 높이와 길의 높이는 어림이다(길 높이는 namhangang-heights.ts). 거리는 지금 거리다 */
const FROM = 522.8, TO = 908, WHITE = '#d6d6cf';
/** 붉은색과 흰색을 번갈아 세운 플라스틱 방호벽. pts 는 [거리, 옆] */
const barrier = (from: number, to: number, pts: [number, number][]): Stretch['works'] => Array.from({ length: Math.floor((to - from) / 1.9) }, (_, i) => {
  const s = from + i * 1.9 + 0.9, k = Math.max(1, pts.findIndex(([a]) => a >= s)), [a, x] = pts[k - 1], [b, y] = pts[k]; return E('wall', s - 0.88, s + 0.88, +(x + ((y - x) * (s - a)) / (b - a)).toFixed(2), { h: 0.82, w: 0.42, color: i % 2 ? '#dcdad2' : '#b23a2c' });
});
const works: Stretch['works'] = [
  ...rows(528, 904, [[-1.5, 0.11, WHITE], [1.5, 0.11, WHITE]]), paint(567, 904, 0, 0.11, WHITE), ...off(528, 567, 5, 0, 0.12, 2.4, '#d0a93c'),
  paint(574.6, 577.2, 0, 3, '#c9bd95'), paint(650.4, 652.6, 0, 3, '#c9bd95'),
  ...barrier(566, 645, [[566, -2.7], [645, -2.7]]), ...barrier(532, 592, [[532, 4.1], [592, 4.1]]), ...barrier(634, 815, [[634, 3.9], [660, 4.3], [680, 5.4], [692, 4.6], [815, 4.2]]), ...barrier(822, 905, [[822, 5.6], [905, 5.6]]),
  // 공사장과 길 사이의 회색 판 울타리, 강 쪽 공사장을 막은 짙은 회색 판 울타리
  E('hoarding', 654, 892, -2.75, { h: 2, color: '#7d868a' }), E('hoarding', 540, 570, 18.5, { h: 2, w: 6.6, color: '#5d6266' }), E('hoarding', 570, 580, 6.6, { h: 2, w: 4.6, color: '#5d6266' }), E('hoarding', 580, 633, 4.6, { h: 2, color: '#5d6266' }), E('hoarding', 588, 620, -2.42, { h: 1.5, color: '#6fb3a4' }),
  { type: 'pylon', from: 520, to: 520, lat: 12.2, h: 92 }, { type: 'place', look: 'ramps', from: 640, to: 640 }, { type: 'place', look: 'poles18', from: 1820, to: 1990 },
];
const patch = (mat: Extract<WaysideDef, { kind: 'patch' }>['mat'], at: number, xz: number[]): WaysideDef => ({ kind: 'patch', mat, from: at, to: at + 10, xz: [xz] });
const wayside: WaysideDef[] = [
  // 램프 밑의 모래 덮인 바닥, 오른쪽에 새로 붙인 콘크리트 띠
  pave(633, 646, -2.2, 3.4, 'cream'), pave(822, 905, 3, 5.3, 'cream'),
  // 울타리 너머의 흙 빈터와 길 어귀의 흙바닥
  patch('sandy', 700, [-5953, -906.5, -5937, -910, -5925, -908, -5908, -897.5, -5875, -876, -5839, -850, -5838, -834, -5868, -846, -5905, -861.5, -5932, -873, -5945.5, -883.5, -5949.5, -896]),
  patch('sandy', 590, [-6009.6, -952.6, -6009.4, -954, -6008, -955, -6005.6, -955, -6002, -953.8, -5996, -951, -5985, -944, -5976.5, -936.5, -5976.3, -934, -5979, -931.5, -5996, -942.5, -6006, -949.2]),
  // 경강로 두 방향을 한 장으로 덮는 포장(차로 줄은 world/namhangang-ramps.ts)과, 경강로와 팔당로 사이 램프 밑의 모래 띠
  patch('asphalt', 740, [-6156, -1121.4, -6146, -1109.5, -6135, -1097.7, -6118, -1081.4, -6096, -1060.2, -6073, -1039.8, -6040, -1011.8, -5985, -966.4, -5950, -939.4, -5920, -916.2, -5880, -886.5, -5840, -856.9, -5810, -836.3, -5790, -823.3, -5768, -809, -5768, -831.1, -5790, -845.3, -5810, -858.7, -5840, -881.6, -5880, -912.2, -5920, -942.9, -5950, -966, -5985, -994.5, -6040, -1039.3, -6073, -1066.5, -6096, -1088.2, -6118, -1109.7, -6135, -1129, -6146, -1141.5, -6156, -1154.8]),
  // 경강로로 드는 옆 찻길: 땅의 이음매가 포장 위로 비치던 자리를 덮는다
  patch('asphalt', 480, [-6078, -1034.5, -6051, -1012.5, -6047, -1018, -6073, -1040]),
  patch('sandy', 740, [-5916, -939.9, -5902.3, -929.3, -5888.5, -918.8, -5874.8, -908.3, -5861, -897.8, -5847.3, -887.3, -5833.5, -876.7, -5819.8, -866.2, -5806, -855.7, -5806, -873.7, -5819.8, -881.4, -5833.5, -892.7, -5847.3, -903.6, -5861, -913.5, -5874.8, -922.7, -5888.5, -930.9, -5902.3, -940.8, -5916, -950.2]),
  mown(FROM, 660, -9, 9), mown(660, TO, -2.7, 9), green(660, 815, 4.9, 9, 0.7, 'rank'), green(655, 880, 7.5, 20, 3.2, 'thicket'), green(590, 632, 5, 8, 0.5, 'rank'), green(526, 560, -5, -2.6, 0.6, 'rank'), green(826, TO, 6.2, 12, 1, 'rank'), green(880, TO, -7, -3.4, 0.9, 'thicket'),
  // 팔당로 북쪽의 가로수와 낮은 나무 띠
  { kind: 'trees', from: 728, to: 800, lat: -79, gap: 5.5, size: 0.85, species: 'green' }, { kind: 'trees', from: 731, to: 800, lat: -86, gap: 8, size: 0.8, species: 'redpine' }, green(728, 800, -83, -76.5, 1.5, 'thicket'),
  { kind: 'trees', from: 556, to: 574, lat: -14, gap: 6, size: 0.8, species: 'green' }, { kind: 'trees', from: 606, to: 632, lat: -20, gap: 6, size: 0.7, species: 'green' }, { kind: 'trees', from: 668, to: 884, lat: 13.5, gap: 4.6, size: 0.92, species: 'green' }, { kind: 'trees', from: 662, to: 884, lat: 19, gap: 4.8, size: 1.15, species: 'green' },
];
/** 1.80~1.94km 팔당역 앞 네거리: 붉은 자전거길이 횡단도를 건너 고가 밑으로 이어진다(2025년 11월 참고 자료의 1,858~1,885m 횡단도). 줄의 폭은 어림이다 */
const YELLOW = '#d0a02c', RED = '#6e303a', GREEN = '#2e5e50', crossing: Stretch['works'] = [
  // 횡단도 앞: 붉은 길과 옅은 옆 띠, 노랗고 흰 턱, 찻길 쪽의 은색 고리 난간
  ...rows(1811, 1847.5, [[-0.68, 1.16, '#8e4043'], [0.68, 1.16, '#8e4043'], [-1.62, 0.24, '#93a5a6'], [1.62, 0.24, '#93a5a6']]), ...rows(1847.8, 1850.6, [[-1.2, 0.6, YELLOW], [-0.6, 0.6, WHITE], [0, 0.6, YELLOW], [0.6, 0.6, WHITE], [1.2, 0.6, YELLOW]]), E('hoops', 1826, 1857, -1.78),
  // 반 칸씩 어긋난 두 줄(자전거와 사람)
  ...off(1858.6, 1885.6, 0.95, -0.2, 2.45, 0.5, WHITE), ...off(1859.05, 1885.6, 0.95, 2.4, 2.45, 0.5, WHITE), E('bollards', 1888, 1897, -1.8, { w: 4, color: '#c2472f' }), paint(1888, 1936, 0.68, 1.16, RED), paint(1888, 1936, 2.2, 1.3, GREEN), paint(1888, 1936, 2.92, 0.1, WHITE),
  E('bollards', 1890, 1914, 3.15, { w: 5, color: '#2f6b52' }),
];
const CROSS = [1858, 1886.5];
export function paldang(d: SectionDef): SectionDef {
  const trim = <T extends { from: number; to: number }>(l: T[]) => l.flatMap((q) => (q.to <= FROM || q.from >= TO ? [q] : [...(q.from < FROM ? [{ ...q, to: FROM }] : []), ...(q.to > TO ? [{ ...q, from: TO }] : [])]));
  return {
    ...d, paths: [...trim(d.paths ?? []).flatMap((p) => (p.from < CROSS[0] && p.to > CROSS[1] ? [{ ...p, to: CROSS[0] }, lone(CROSS[0], CROSS[1], 'grey', -1.5, 1.5, [], { lane: -9, laneR: 9, cut: '횡단도: 자전거길의 줄이 끊긴다' }), { ...p, from: CROSS[1], seen: [], cut: '횡단도를 건너 줄이 다시 시작한다' }] : [p])), lone(FROM, 815, 'grey', -2, 3.5, [], { lane: -9, laneR: 9, flatL: 3.4, flatR: 5.2 }), lone(815, TO, 'grey', -1.7, 3, [], { lane: -9, laneR: 9, flatL: 3.2, flatR: 6.4 })].sort((a, b) => a.from - b.from),
    relief: [...(d.relief ?? []), { from: 655, to: 745, lat: [-18, -3], dy: 0.1, ramp: 14 }, { from: 745, to: 815, lat: [-8, -3], dy: 0.1, ramp: 14 }],
    works: [...(d.works ?? []), ...works, ...crossing], dropRoads: [...(d.dropRoads ?? []), { from: 1795, to: 1852, lat: [-14, -3], names: [''] }, { from: 1870, to: 1910, lat: [2, 20], names: ['정류장'] }, { from: 1910, to: 1965, lat: [30, 56], names: ['정류장'] }], wayside: [...(d.wayside ?? []), ...wayside, pave(1900, 1937, 1.48, 3.3, 'asphalt'), ...PALDANG_YARDS], fences: { ...d.fences!, known: [...trim(d.fences?.known ?? [])].filter((q) => q.to - q.from > 1) },
    noGuard: [...(d.noGuard ?? []), [440, 870]], noLone: [...(d.noLone ?? []), [540, TO]], noThicket: [...(d.noThicket ?? []), [500, TO]],
  };
}
