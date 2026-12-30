import { plants } from './namhangang-chungju-kit';
import type { SectionDef, WaysideDef } from './types';

/** 남한강 43~107km 를 참고 자료에 견주어 고친 것(세 번째). look32 바깥에서 감싼다.
 *  53.7km 오른쪽의 콘크리트 길은 2021-04 참고 자료에만 있다. 53.86km 건널목의 집과 큰 나무가 2021-04 에는 있고 2026-09 참고 자료에는 없어,
 *  참고 자료가 더 최근 모습이라고 보고 길 대신 떨기 띠를 두었다 */
export type Work = NonNullable<SectionDef['works']>[number];
export type P2 = [number, number];
type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
type Tree = Parameters<typeof plants>[3];
export const green = (from: number, to: number, a: number, b: number, h: number, leaf: Leaf): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
export const grow = (species: Tree, ...l: [number, number, number][]): WaysideDef[] => l.map(([s, lat, h]) => plants(s, lat, h, species));
export const east = (w: Record<string, unknown>) => ({ type: 'east', ...w }) as unknown as Work;
export const spot = (look: string, s: number, lat: number, o: Record<string, unknown> = {}) => east({ look, from: s, to: s, lat, ...o });
export const near = (s: number, a: number, d = 1) => Math.abs(s - a) < d;
export const WHITE = '#d6d5cc';
/** 굽은 길에서 줄이 곧게 질러가지 않도록 점 사이를 6m 아래로 나눈다 */
export const soft = (pts: P2[]): P2[] => pts.flatMap((p, i) => { if (!i) return [p]; const a = pts[i - 1], n = Math.max(1, Math.ceil((p[0] - a[0]) / 6)); return Array.from({ length: n }, (_, k): P2 => [a[0] + ((p[0] - a[0]) * (k + 1)) / n, a[1] + ((p[1] - a[1]) * (k + 1)) / n]); });
/** [노선 거리, 옆 거리] 점을 따라 긋는 줄 */
export const line = (pts: P2[], w = 0.12, color = WHITE, dash?: P2) => east({ look: 'lane', from: pts[0][0], to: pts[pts.length - 1][0], lat: pts[0][1], pts: soft(pts).map(([s, l]) => [s - pts[0][0], l]), w, color, ...(dash ? { dash } : {}) });

// --- 53.7km 갈림길 ------------------------------------------------------------
/** 왼쪽으로 갈라지는 길의 가운데. off 만큼 옆으로 민다 */
const FORK: P2[] = [[53700, -1.2], [53706, -2.3], [53711, -4], [53717, -6.1], [53725, -9], [53734, -11.9], [53744, -15.1], [53753, -17.8], [53766, -21], [53779, -24], [53792, -26.9], [53805, -30], [53817, -33.6], [53831, -38.4], [53838, -42.2], [53846, -46], [53854, -48.4]];
const fork = (off: number, i = 0, j = FORK.length): P2[] => FORK.slice(i, j).map(([s, l], k) => { const a = FORK[Math.max(0, i + k - 1)], b = FORK[Math.min(FORK.length - 1, i + k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy); return [s - (dy / n) * off, l + (dx / n) * off]; });

// --- 69~71km 비켜 서는 자리 -----------------------------------------------------
const BAY: P2[] = [[69370, 69407], [69742, 69776], [69990, 70025], [70300, 70334], [70589, 70624], [70868, 70903]];

const WAYSIDE: WaysideDef[] = [
  ...[-2.3, 2.3].map((o): WaysideDef => ({ kind: 'path', mat: 'namCream', w: 0.6, pts: fork(o, 3, 16), up: 0.1, snug: true, tip: [6, 4] })), { kind: 'path', mat: 'faded', w: 4.1, pts: [[53695, -2.2], [53700, -2.6], [53706, -3.15], [53711, -3.98], ...FORK.slice(3)], ws: [0.6, 1.6, 2.8, 4.3, ...FORK.slice(3, -2).map(() => 4.1), 5.2, 7.4], up: 0.16, snug: true },
  // 53.66~53.85km 오른쪽: 길가를 따라 이어진 떨기와 그 안의 작은 나무
  green(53662, 53676, 2.8, 8.6, 1.7, 'thicket'), green(53682, 53716, 2.8, 9, 1.8, 'thicket'), green(53716, 53731, 2.8, 10.4, 2.1, 'thicket'), green(53731, 53770, 2.8, 8.4, 1.6, 'thicket'), green(53770, 53800, 2.8, 9.6, 1.8, 'thicket'), green(53800, 53832, 2.8, 8, 1.5, 'thicket'), green(53832, 53851, 2.8, 9.6, 1.9, 'thicket'),
  ...grow('broad-tree', [53690, 7, 4.6], [53704, 7.4, 4.8], [53736, 6.6, 4.4], [53768, 6.8, 4.6], [53781, 7.2, 5], [53796, 6.8, 4.4], [53826, 6.4, 4.8], [53836, 7, 5.4], [53844, 6.8, 5], [53850, 8.6, 4.4]),
  // 75.25km: 오른쪽은 낮은 콘크리트 벽 위의 잔디밭과 다듬은 소나무
  ...grow('spread-pine', [75261, 11.5, 3.2], [75268, 12, 2.8], [75275, 12.4, 3.4], [75282, 11.8, 2.9]),
  // 76.75km: 왼쪽 찻길 가의 벚나무 줄, 오른쪽 큰 나무
  ...grow('cherry-row', [76712, -9.8, 6.4], [76722, -10, 6.8], [76733, -10.2, 6.2], [76745, -10, 6.6], [76756, -9.8, 6], [76776, -9.8, 6.5], [76787, -9.7, 6.2]),
  // 96.75, 97.0km: 오른쪽 길가까지 우거진 떨기
  green(96714, 96747, 3.4, 6.6, 2.1, 'thicket'), green(96761, 96792, 3.6, 6.6, 1.8, 'thicket'), green(96960, 97003, 3.4, 7, 1, 'thicket'), green(97013, 97062, 3.4, 7, 1.1, 'thicket'),
  ...grow('broad-tree', [96742, 6.2, 5.4], [96764, 6.4, 4.8], [97020, 6.6, 7]),
  // 99.0km: 비탈의 덩굴과 옹벽 위의 떨기
  green(98938, 98986, 3, 6.6, 1.7, 'kudzu'), green(98993, 98997, 3.35, 4.3, 2.5, 'thicket'), green(99003, 99011, 3.35, 4.2, 2.3, 'thicket'), green(99016, 99022, 3.35, 4.2, 2.4, 'thicket'),
  // 101.0km: 왼쪽 길가의 짙은 숲, 오른쪽 도랑가의 나무
  green(100984, 101022, -6, -2.6, 0.9, 'thicket'),
  ...grow('broad-tree', [100998, -6.6, 7.8], [101010, -6.3, 8.4], [101028, -6.6, 8.8], [101048, -6.4, 8.2], [101058, -6.7, 8.8], [101068, -6.5, 8], [101093, -6.4, 8.4]),
  ...grow('spread-tree', [100960, 6.6, 4.6], [100972, 7.2, 4.2], [100984, 6.4, 5], [100996, 7.4, 4.8]),
  // 101.75km: 과수원 앞의 떨기 줄
  green(101694, 101818, 2, 3, 0.7, 'hedge'),
  // 102.75km: 양쪽의 둥근 나무
  ...grow('broad-tree', [102650, -4.4, 5.8], [102703, -4.4, 5], [102714, -4.5, 5.4], [102727, -4.4, 5], [102739, -4.5, 5.3], [102790, -4.4, 5], [102682, 5.6, 6.4], [102691, 5.8, 7], [102700, 5.6, 6.6], [102710, 5.8, 7.2], [102721, 5.6, 6.6], [102732, 5.7, 7], [102776, 5.6, 6.6], [102786, 5.8, 7], [102797, 5.6, 6.2]),
  // 106.0km: 왼쪽 길가의 큰 나무
  ...grow('broad-tree', [105999, -5.4, 8], [106014, -5.6, 7.4], [106023, -5.6, 7.8]),
];
const WORKS: Work[] = [
  line([[53694, -1.62], ...fork(-1.95, 0, 16).slice(1)]), line(fork(1.95, 3, 16)), line(fork(0, 3, 16), 0.12, '#c39a2c'),
  // 표지와 전봇대
  spot('warn', 53667, 2.9), spot('chevron', 53663.5, 2.7),
  spot('pole', 53668.5, 5.6, { h: 9 }), spot('pole', 53684, 11, { h: 9 }), spot('pole', 53718, -11.6, { h: 8.5 }), spot('pole', 53795, -32.4, { h: 10 }),
  // 비켜 서는 자리: 자전거길 쪽은 끊어진 줄, 바깥은 이어진 줄
  ...BAY.flatMap(([a, b]) => [line([[a - 1, -1.4], [b + 1, -1.4]], 0.12, WHITE, [2.4, 1.6]), line([[a, -1.45], [a + 9, -3.62], [b - 11, -3.62], [b, -1.45]])]),
  // 75.25km
  east({ look: 'wall', from: 75257, to: 75293, lat: 7.6, h: 0.65, w: 0.25, color: '#8f8f89' }), east({ look: 'palings', from: 75256, to: 75282, lat: 22 }), spot('pole', 75264, -3.4),
  // 76.75km
  east({ look: 'beam', from: 76700, to: 76792, lat: -7.1 }),
  spot('pole', 96761, 3.3), spot('pole', 96789, 3.4),
  { type: 'reach85', look: 'carved', from: 98988, to: 99024, lat: 2.9, w: 1.9, c: 'small' }, { type: 'reach85', look: 'steel', from: 98989, to: 99023, lat: 3.1, up: 1.95 }, spot('pole', 98995, -5.8, { h: 9 }),
  // 101.0km
  east({ look: 'beam', from: 100950, to: 101012, lat: 2.9 }), east({ look: 'cyclone', from: 100938, to: 100982, lat: -3.8 }),
  // 101.75km
  east({ look: 'bluenet', from: 101694, to: 101733, lat: 3.6 }), east({ look: 'lownet', from: 101735, to: 101800, lat: 3.5 }), spot('pole', 101715, -3.1, { h: 9 }),
  spot('pole', 102805, 3, { h: 9 }), spot('pole', 102850, 3, { h: 9 }),
  // 103.7~105.3km: 오른쪽 길가의 붉은 봉 줄
  ...([[103702, 104106], [104962, 105302]] as P2[]).map(([from, to]) => east({ look: 'bollards', from, to, lat: 2.85, h: 0.75, w: 5, color: '#c5432c' })),
  // 106.0km: 파란 난간과 줄을 잇고, 오른쪽은 흰 살 울타리
  { type: 'reach85', look: 'navy', from: 105993, to: 106132, lat: 0.35, edge: -1 }, line([[105982, -0.25], [106020, 0.05], [106146, 0]], 0.13, '#c9a13a'), line([[105982, 1.7], [106024, 1.7], [106146, 1.3]], 0.12, '#cfcdc4'),
  east({ look: 'palings', from: 106005, to: 106050, lat: 3.8 }), east({ look: 'palings', from: 106056, to: 106095, lat: 3.7 }),
];

function tend(w: WaysideDef): WaysideDef[] {
  if (w.kind === 'trees' && typeof w.lat === 'number' && w.to - w.from < 1.5) {
    // 53.86km 왼쪽의 큰 나무 둘은 2026-09 참고 자료에 없다
    if (w.species === 'broad-tree' && w.from > 53863 && w.from < 53866 && w.lat < -7 && w.lat > -12.5) return [];
    if (w.from > 53700 && w.from < 53835 && w.lat < 0 && fork(0).some(([s, l]) => Math.hypot(s - w.from, l - (w.lat as number)) < 5.5)) return [];
  }
  // 75.25km 의 자갈 바닥은 잔디밭이다
  if (w.kind === 'patch' && w.mat === 'gravel' && w.from === 75250 && w.to === 75283) return [{ ...w, mat: 'sward' }];
  // 53.86km 건널목: 마을길의 검은 포장은 흰 길과 가운데와 폭을 맞추고, 쉼터 바닥은 붉은 길 가장자리에 곧게 맞댄다. 둘 다 붉은 길 위로는 올라오지 않는다
  if (w.kind === 'path' && w.pts.length === 3 && near(w.pts[0][0], 53853.8)) return [{ ...w, w: 4.2, pts: [[53856.9, -1.95], [53856.6, -4], [53855.1, -8], [53854.6, -14.1], [53854.7, -20.5], [53854.8, -26.5]], ws: [6.4, 5.6, 4.2, 4.2, 4.2, 4.2] }];
  if (w.kind === 'path' && w.pts.length === 3 && near(w.pts[0][0], 53858.8)) return [{ ...w, mat: 'concrete', pts: [[53867, 5.2], [53870, 6.2], [53882.79, 8.55]] }, { kind: 'lot', mat: 'concrete', from: 53853, to: 53878, up: 0.02, pts: [[25815.11, 21245.13], [25818.2, 21246.87], [25821.57, 21248.91], [25824.5, 21250.76], [25827.42, 21252.67], [25830.33, 21254.6], [25833.23, 21256.54], [25835.7, 21258.22], [25833.12, 21262.02], [25829.5, 21264], [25823.4, 21259.3], [25819.3, 21255.6], [25813.7, 21249.7], [25813.6, 21245.3]] }];
  if (w.kind === 'trees') {
    // 101.75km: 과수원의 복숭아나무는 낮고 옆으로 퍼진다 / 76.8km 오른쪽 큰 나무 / 106.0km 는 아래에 다시 적는다
    if (w.species === 'sapling-cherry' && w.from > 101690 && w.from < 101820) return [{ ...w, species: 'spread-tree', size: w.size * 0.95 }];
    if (w.species === 'broad-tree' && near(w.from, 76828) && near(w.lat, 7.1)) return [{ ...w, size: 10 }];
    if (w.lat === -5.8 && w.from > 105997 && w.from < 106026) return [];
  }
  if (w.kind === 'green') {
    // 54.05~55.2km 깎은 산울타리의 잎이 길로 넘어오지 않게 30cm 물린다
    if (w.leaf === 'clipped' && w.lat[1] === -2 && w.from > 54040 && w.from < 55210) return [{ ...w, lat: [-3.75, -2.3] }];
    // 39.6km 왼쪽 칡의 잎이 길을 덮지 않게 물린다
    if (w.leaf === 'kudzu' && w.from === 39585 && w.to === 39652) return [{ ...w, lat: [-7.4, -6.6], over: false }];
    if (w.leaf === 'thicket' && w.from === 75092 && w.to === 75296) return [{ ...w, h: 0.9 }];
    // 76.72km 오른쪽은 갈림길이 트여 있다
    if (w.leaf === 'thicket' && w.to > 76735 && w.to < 76741 && w.from > 76639 && w.from < 76647) return [{ ...w, to: 76711 }];
    if (w.leaf === 'creeper' && w.from === 42530 && w.to > 43200) return [{ ...w, to: 43052 }, { ...w, from: 43150 }];
    if (w.leaf === 'thicket' && w.from === 53700 && w.to === 53760) return []; // 위에 다시 적었다
    // 43.1km 왼쪽: 짧게 깎인 풀밭이다. 바닥의 잔디만 남긴다
    if (w.leaf === 'verge' && w.from === 43075) return [];
    // 76.72km 오른쪽은 갈림길이 트여 있다
    if (w.leaf === 'thicket' && w.to > 76735 && w.to < 76741 && w.from > 76639 && w.from < 76647) return [{ ...w, to: 76711 }];
    if (w.leaf === 'creeper' && w.from === 42530 && w.to === 43075) return [{ ...w, to: 43052 }];
  }
  return [w];
}
function build(w: Work): Work[] {
  if (w.type === 'reach85') {
    if (w.look === 'flex' && (w.from === 103852 || w.from === 104962)) return [];
    if (w.look === 'navy' && w.from === 103832) return [{ ...w, to: 103902 }];
  }
  if (w.type !== 'east') return [w];
  if (w.look === 'drab' && w.from === 76740) return [{ ...w, look: 'beam' }];
  if (w.look === 'wall' && w.from === 101012) return [{ ...w, h: 0.45 }];
  // 59.7km: 철망에 안쪽으로 꺾인 기둥
  if (w.look === 'noise' && w.from === 59690) return [{ ...w, look: 'elbow' }];
  if (w.look === 'guard2' && near(w.from, 53702) && w.to === 53760) return [];
  return [w];
}
/** 비켜 서는 자리에서는 포장에 그리던 이어진 줄을 감춘다 */
const paths = (l: NonNullable<SectionDef['paths']>) => l.flatMap((p) => {
  const mine = BAY.filter(([a, b]) => a > p.from && b < p.to); if (!mine.length) return [p]; let at = p.from; const out: typeof l = [];
  for (const [a, b] of mine) { out.push({ ...p, from: at, to: a, ...(at === p.from ? {} : { cut: '비켜 서는 자리가 끝나는 곳' }) }, { ...p, from: a, to: b, lane: -6, cut: '비켜 서는 자리 앞은 끊어진 흰 줄이다' }); at = b; }
  return [...out, { ...p, from: at, cut: '비켜 서는 자리가 끝나는 곳' }];
});

export const look33 = (d: SectionDef): SectionDef => ({ ...d, dropRoads: [...(d.dropRoads ?? []), { from: 0, to: 400392, lat: [0, 0], names: ['남한강 자전거길'], box: [25660, 21185, 25816, 21206] }], paths: d.paths && paths(d.paths), wayside: [...(d.wayside ?? []).flatMap(tend), ...WAYSIDE], works: [...(d.works ?? []).flatMap(build), ...WORKS] });
