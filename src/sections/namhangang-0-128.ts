import type { WorkDef } from '../world/namhangang-works';
import line from './namhangang-0-128-line.json';
import { SPLITS } from './namhangang-distance';
import { look46 } from './namhangang-38-46';
import type { SectionDef, WaysideDef } from './types';

/** 0~30km 와 107~128km 를 약 1km 마다 최근 참고 자료에 견주어 고친 것(2026-12-27). 거리는 모두 지금 거리다.
 *  옆 거리는 참고 자료의 날짜 뒤에 참고 자료로 재었고, 높이와 고치는 자리의 처음과 끝은 어림이다. 북한강철교 앞 건널목(9.05km)과 양수리 쪽 쉼터(10.95km)는 neungnae-yangsu.wayside.ts 에 있다 */
type E = Extract<WorkDef, { type: 'east' }>;
const E = (look: E['look'], from: number, to: number, lat: number, more: Partial<E> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf']): WaysideDef => ({ kind: 'green', from, to, lat, h, leaf, over: false });
const stripe = (from: number, to: number, lat: number, w: number, color: string): WorkDef => ({ type: 'stripe', from, to, lat, w, color });
const every = (a: number, b: number, d: number) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);
const WHITE = '#cfcdc4', YELLOW = '#c9a13a', BLOCKS = ['#b8322c', '#465f96', '#5f8fae', '#c9602f'];

const wayside: WaysideDef[] = [
  // 4.0km 오른쪽: 난간 없이 이어지는 나무 빈터의 마른 흙과 그 뒤의 나무(2015-06, 자리는 참고 자료). 두 갈래 길 사이의 옛 철길 토막
  { kind: 'patch', mat: 'dirt', from: 3936, to: 4000, xz: [[-3225.9, 771.6, -3200.8, 786.2, -3172.2, 802.6, -3171.7, 805.8, -3178.4, 805.4, -3187.8, 801.7, -3198.2, 795.7, -3207.9, 788.4, -3218.5, 782.9, -3227.7, 774.7]] },
  { kind: 'patch', mat: 'gravel', from: 3945, to: 4008, up: 0.17, xz: [[-3215.8, 772.1, -3198.5, 782.1, -3181.2, 792.1, -3161.2, 803.4, -3161.9, 804.8, -3181.9, 793.4, -3199.2, 783.4, -3216.6, 773.4]] }, { kind: 'trees', from: 4004, to: 4050, lat: 5.6, gap: 11, size: 5, species: 'spread-tree' }, { kind: 'trees', from: 3990, to: 3990.4, lat: 6.4, gap: 1, size: 0.46, species: 'redpine' },
  // 40.01km 왼쪽 짙은 회색 건물 둘레의 아스팔트 주차장, 44.5km 왼쪽 두 층 가게 앞에서 찻길까지 이어진 밝은 콘크리트 주차장
  { kind: 'patch', mat: 'asphalt', from: 39985, to: 40035, xz: [[19659, 11684, 19662, 11700, 19708, 11705, 19708, 11682]] }, { kind: 'patch', mat: 'namCream', from: 44485, to: 44515, xz: [[20727, 14758, 20739, 14751, 20753, 14772, 20740, 14784, 20736, 14787]] },
  // 118.95km 왼쪽: 흙길 너머의 낮은 잎채소 밭(2026-10, 네 귀는 참고 자료)
  { kind: 'crop', from: 118900, to: 118985, lat: [-7, -48], look: 'soy', tall: 0.55, tone: [1.25, 1.2, 0.8], quad: [[50713, 59986], [50739, 59966], [50744, 60013], [50777, 60013]] },
  // 4.0km 왼쪽: 콘크리트 턱 위 철망 뒤로 물러난 비탈의 덤불(2015-06)
  green(2811, 3940, [-8.2, -3.1], 4.2, 'bluff'), green(3940, 4054, [-8.6, -5.6], 3, 'bluff'), green(4054, 4431, [-8.2, -3.1], 4.2, 'bluff'),
  // 17.0km 세거리: 마을로 들어가는 찻길과 큰길 갓길까지 이어진 아스팔트(2026-09, 자리는 참고 자료)
  { kind: 'patch', mat: 'asphalt', from: 16838, to: 17060, xz: [[5526.4, 1556.8, 5538.4, 1575.0, 5561.2, 1607.9, 5583.8, 1640.8, 5599.9, 1661.2, 5604.4, 1665.3, 5609.5, 1667.3, 5613.0, 1666.6, 5619.4, 1666.6, 5626, 1662, 5633.7, 1657.5, 5645, 1653, 5658, 1648.5, 5659, 1656, 5646, 1660.5, 5634, 1666, 5627.5, 1672.5, 5622.3, 1680.1, 5621.4, 1683.5, 5620.9, 1687.7, 5621.7, 1691.8, 5625.3, 1698.5, 5633.9, 1714.2, 5645.7, 1730.8, 5651.8, 1739.2, 5647.5, 1743.5, 5629.4, 1716.6, 5615.3, 1692.0, 5588.8, 1662.8, 5553.1, 1613.4, 5518.3, 1560.5]] },
  green(16998, 17312, [-8, -3.1], 0.9, 'rank'), green(17000, 17060, [2.4, 4.6], 0.7, 'thicket'), green(17060, 17312, [4.9, 9], 0.9, 'thicket'),
  // 20.0km: 철길 둑을 고르게 덮은 칡, 오른쪽 논(2026-09, 논의 자리는 참고 자료)
  green(19920, 20067, [-16, -3.3], 0.5, 'kudzu-even'),
  { kind: 'crop', from: 19945, to: 19985, lat: [8, 40], look: 'rice', quad: [[7401, 2597], [7424, 2591], [7445, 2612], [7443, 2625]] }, { kind: 'crop', from: 20022, to: 20050, lat: [8, 60], look: 'rice', quad: [[7473, 2580], [7491, 2583], [7500, 2645], [7470, 2612]] },
  // 21.0km 왼쪽: 철길 철망 앞의 낮은 풀(2026-09)
  green(20902, 21044, [-4.2, -2.2], 0.45, 'rank'),
  // 28.05km 왼쪽: 콘크리트 진입로(2026-09)
  { kind: 'pave', from: 28040, to: 28054, lat: [-14, -1.6], mat: 'namCream' },
  // 112.95km 오른쪽: 찻길에서 턱 없이 이어지는 주차장(2026-10)
  { kind: 'pave', from: 112947, to: 112967, lat: [1.8, 5.2], mat: 'asphalt' }, { kind: 'pave', from: 112984, to: 113002, lat: [1.8, 5.2], mat: 'asphalt' },
];
const works: WorkDef[] = [
  // 4.0km 왼쪽: 콘크리트 턱과 위가 꺾인 낙석 철망(2015-06, 끝은 참고 자료)
  { type: 'low-wall', from: 3941, to: 4052, lat: -4.8, h: 0.55, color: '#b7b3a7' }, { type: 'rockfall', from: 3941, to: 4052, lat: -4.9, h: 2.6 },
  // 4.0km 두 갈래 길 사이: 옛 철길의 레일, 노란 빗금, 주황 봉(2015-06)
  E('wall', 3945, 4008, -2.1, { h: 0.24, w: 0.08, color: '#4a3d35' }), E('wall', 3945, 4008, -0.7, { h: 0.24, w: 0.08, color: '#4a3d35' }), E('marks', 3944, 4062, 0, { mid: [-3151.0, 809.8], lines: [["#c9a13a", 0.12, 0, [[-63.9, -37.3], [-57.0, -33.3], [-50.0, -29.3], [-43.1, -25.3], [-36.2, -21.3], [-29.2, -17.3], [-22.3, -13.3], [-15.3, -9.4], [-8.4, -5.5], [23.0, 12.0], [35.5, 18.2]]], ["#c9a13a", 0.12, 0, [[-64.8, -35.7], [-57.9, -31.7], [-50.9, -27.7], [-44.0, -23.8], [-37.1, -19.8], [-30.1, -15.8], [-23.2, -11.8], [-16.2, -7.8], [-9.3, -4.0], [22.9, 12.2], [35.4, 18.5]]], ["#c9a13a", 0.12, 0, [[-9.3, -5.9], [-8.7, -3.7]]], ["#c9a13a", 0.12, 0, [[-6.7, -4.5], [-6.0, -2.4]]], ["#c9a13a", 0.12, 0, [[-4.1, -3.0], [-3.4, -1.0]]], ["#c9a13a", 0.12, 0, [[-1.5, -1.5], [-0.7, 0.4]]], ["#c9a13a", 0.12, 0, [[1.1, 0.0], [2.0, 1.7]]], ["#c9a13a", 0.12, 0, [[3.7, 1.5], [4.7, 3.1]]], ["#c9a13a", 0.12, 0, [[6.3, 2.9], [7.3, 4.5]]], ["#c9a13a", 0.12, 0, [[9.0, 4.4], [10.0, 5.8]]], ["#c9a13a", 0.12, 0, [[11.6, 5.8], [12.7, 7.2]]], ["#c9a13a", 0.12, 0, [[14.2, 7.3], [15.4, 8.5]]], ["#c9a13a", 0.12, 0, [[16.8, 8.7], [18.1, 9.8]]], ["#c9a13a", 0.12, 0, [[19.5, 10.2], [20.8, 11.1]]]] }), E('flex', 4008, 4016, 0, { xz: [[-3159.6, 804.6], [-3160.0, 805.4], [-3156.3, 807.0]] }),
  // 17.0km: 붉은 건널목, 왼쪽 난간(2026-09)
  E('paint', 16982.4, 16990.6, 0, { w: 3.1, color: '#8f4b43' }), stripe(16982.4, 16990.6, 0, 0.12, YELLOW), E('brownpost', 16999, 17034, -2),
  E('blue-sign', 16996, 16996, -2.7), E('pole', 16999, 16999, 2.6, { h: 9 }), E('pole', 17003, 17003, 3.3, { h: 9 }),
  // 21.0km: 철길을 막은 초록 철망(2026-09)
  E('net', 20902, 21044, -4.4),
  // 112.95km 오른쪽 끊은 흰 줄(2026-10)
  ...every(112948, 113001, 3).map((s) => stripe(s, s + 1.8, 1.55, 0.12, WHITE)),
  // 117.0km: 하늘색 왼쪽 끝줄, 바랜 노란 가운데 줄(2020-05)
  stripe(116954, 117252, -3, 0.1, '#7fa6b8'), ...every(116956, 117248, 5).map((s) => stripe(s, s + 2.6, -0.8, 0.1, '#c8b679')),
  // 121.0km: 노란 두 줄, 오른쪽 가드레일은 샛길 어귀(121,066~121,077m)에서만 끊긴다(2026-10)
  stripe(120992, 121042, -1.74, 0.12, YELLOW), stripe(121042, 121092, -2.14, 0.12, YELLOW), stripe(121092, 121152, -1.64, 0.12, YELLOW), E('beam', 121079, 121150, 3.4),
  // 121.98km 오른쪽 끊은 흰 줄(2026-10)
  ...every(121962, 121982, 3).map((s) => stripe(s, s + 1.8, 1.35, 0.12, WHITE)),
  // 121.05km 오른쪽: 옥수수 한 줄, 돌담, 태양광 지붕 집(2026-10)
  { type: 'place', look: 'farm121', from: 121050, to: 121050 },
  // 124.0km: 찻길과 자전거길 사이의 빨강, 파랑, 주황 방호 블록과 짙은 붉은 난간(2026-10)
  ...every(123992, 124114, 2.05).map((s, i) => E('wall', s, s + 1.8, -0.62, { h: 0.85, w: 0.4, color: BLOCKS[(i * 3 + (i % 5)) % 4] })),
];
/** 새로 적은 것이 대신하는 옛 덤불의 [시작, 끝, 가까운 쪽 옆 거리] */
const gone = new Set(['2811,4431,-3.1', '16987,17312,-2.7', '16987,17312,4.9', '19920,20067,-4.4', '19920,20067,-3.3', '19904,20067,-5.5', '19922,20067,-4.6', '20902,21044,-4', '20902,21044,-4.9', '20902,21044,-2.2']);
const near = (l: [number, number]) => (Math.abs(l[0]) < Math.abs(l[1]) ? l[0] : l[1]);
/** 두 줄로 적힌 옛 샛길(2.95~3.0km): 참고 자료에는 한 길뿐이다 */
const twin = (w: WaysideDef) => (w.kind === 'path' && Math.abs(w.pts[0][0] - 2950.2) < 0.1) || (w.kind === 'mown' && Math.abs(w.from - 2950.2) < 0.1);

/** 21.88~29.5km: 노선을 참고 자료의 길 가운데로 옮긴다(2026-12-27, 옆 찻길과 농로는 참고 자료와 0.5m 안에서 맞고 자전거길만 어긋났다).
 *  옛 노선에서 잰 옆 거리 가운데 길에서 떨어진 것(9m 밖은 모두, 3m 안은 그대로)은 옮긴 만큼 되돌려 제자리에 둔다. 길을 따라 길게 이어지는 것은 길과 함께 간다 */
const MOVED = (line as unknown as [number, number][][]).find((q) => q[0][0] === 21880)!;
const shift = (s: number) => MOVED[Math.round((s - 21880) / 4)]?.[1] ?? 0;
const keep = (s: number, l: number) => +(l - shift(s) * Math.min(1, Math.max(0, (Math.abs(l) - 3) / 6))).toFixed(2);
const still = (d: SectionDef): SectionDef => ({
  ...d,
  wayside: d.wayside?.map((w): WaysideDef => {
    if (w.kind === 'path') return w.pts.some(([s]) => shift(s)) && !w.pts.every(([, l]) => Math.abs(l) < 3) ? { ...w, pts: w.pts.map(([s, l]) => [s, keep(s, l)]) } : w;
    if (!('from' in w) || !('lat' in w) || w.to - w.from > 60 || !shift((w.from + w.to) / 2)) return w;
    const m = (w.from + w.to) / 2, l = w.lat as number | [number, number];
    return { ...w, lat: typeof l === 'number' ? keep(m, l) : [keep(m, l[0]), keep(m, l[1])] } as WaysideDef;
  }),
  works: d.works?.map((w): WorkDef => (w.type === 'east' && Math.abs(w.lat) > 6 && shift((w.from + w.to) / 2) ? { ...w, lat: keep((w.from + w.to) / 2, w.lat) } : w)),
});

/** 길게 이어진 바닥과 풀을 a~b 에서 끊고, 그 사이는 near(가까운 쪽 옆 거리) 밖으로 물린다. near 가 없으면 비운다 */
const cut = <W extends { from: number; to: number; lat: [number, number] }>(w: W, a: number, b: number, near?: number): W[] => (w.from >= b || w.to <= a ? [w] : [
  ...(w.from < a ? [{ ...w, to: a }] : []), ...(near === undefined ? [] : [{ ...w, from: Math.max(a, w.from), to: Math.min(b, w.to), lat: (near < 0 ? [w.lat[0], near] : [near, w.lat[1]]) as [number, number] }]), ...(w.to > b ? [{ ...w, from: b }] : [])]);
/** 4.0km: 두 갈래 길(3,943~4,062m)이 옛 측구와 풀 자리까지 넓고, 오른쪽 빈터(3,936~4,000m)에는 덩굴이 없다 */
const fork = (w: WaysideDef): WaysideDef[] => (w.kind === 'mown' && w.from > 2506 && w.from < 2507 && w.lat[1] < 0 ? cut(w, 3943, 4062, -4.7) : w.kind === 'pave' && w.from > 3871 && w.from < 3872 ? cut(w, 3943, 4062) : w.kind === 'green' && w.leaf === 'creeper' && w.from > 2506 && w.from < 2507 && w.lat[0] === 4 ? cut(w, 3936, 4000) : [w]);

/** 두 줄로 나뉜 2.51km, 2.82km, 2.94km, 3.58km: 비탈 덤불을 왼쪽 줄의 포장 밖으로 물린다 */
const beyond = (w: WaysideDef): WaysideDef[] => {
  if (w.kind !== 'green' || w.leaf !== 'bluff' || w.lat[1] < -4) return [w];
  const q = SPLITS.find((x) => w.to > x.from && w.from < x.to); if (!q) return [w];
  const a = Math.max(w.from, q.from), b = Math.min(w.to, q.to), n = Math.ceil((b - a) / 4), at = (i: number) => a + ((b - a) * i) / n;
  return [...(w.from < a ? [{ ...w, to: a }] : []), ...Array.from({ length: n }, (_, i): WaysideDef => { const rim = Math.min(q.rim(at(i)), q.rim(at(i + 1))); return { ...w, from: at(i), to: at(i + 1), lat: [Math.min(w.lat[0], rim - 3.6), Math.min(w.lat[1], rim - 0.8)] }; }), ...(w.to > b ? beyond({ ...w, from: b }) : [])];
};

export const look128 = (q: SectionDef): SectionDef => look46(look(still(q)));
const look = (d: SectionDef): SectionDef => ({
  ...d, noThicket: [...(d.noThicket ?? []), [16974, 17000]], noGuard: [...(d.noGuard ?? []), [16966, 17004]],
  // 20.0km 왼쪽: 철길이 얹힌 둑의 비탈(2026-09, 높이는 어림)
  relief: [...(d.relief ?? []), { from: 19938, to: 20044, lat: [-15, -2.9], dy: 4, cut: [3, 0.5], ramp: 20 }, /* 121.05km 돌담 앞 밭은 찻길보다 낮다(2026-10, 깊이는 어림) */ { from: 121004, to: 121062, lat: [13, 26], dy: -1.4, ramp: 6 }], nudge: [...(d.nudge ?? []), ...(line as unknown as [number, number][][])],
  fences: d.fences && { ...d.fences, known: d.fences.known.flatMap((q) => (q.side === 1 && q.style === 'rail' && q.from > 3932 && q.from < 3933 ? [{ ...q, from: 4046 }] : [q])) },
  paths: d.paths?.filter((q) => !(q.from > 2950 && q.to < 3002 && (q.from > 2987.9 || q.tone !== 'grey'))).flatMap((q) => {
    // 4.0km: 옛 철길 토막을 사이에 둔 두 갈래 길. 참고 자료로 7m 폭이다(2015-06)
    if (q.from > 3001 && q.from < 3002) return [{ ...q, from: 2988 }];
    if (q.from === 3631) return [{ ...q, to: 3943 }, { ...q, from: 3943, to: 4062, tone: 'mono' as const, l: -4.6, r: 2.5, lane: -4.4, laneR: 2.3, flatL: 7.2 }, { ...q, from: 4062 }];
    if (q.to > 2954 && q.to < 2955) return [{ ...q, to: 3001.3 }];
    // 20.0km, 20.7~21.05km: 밝은 콘크리트 농로(2026-09). 24.79~25.39km: 밝은 바닥에 노란 가운데 줄(2015-07)
    if (q.from === 19917 || q.from === 20672) return [{ ...q, tone: 'namCement' as const }];
    if (q.from === 24755) return [{ ...q, to: 24788 }, { ...q, from: 24788, tone: 'beton' as const }];
    if (q.from === 25290) return [{ ...q, to: 25388, tone: 'beton' as const }, { ...q, from: 25388 }];
    return [q];
  }),
  wayside: [...(d.wayside ?? []).filter((w) => !twin(w) && !(w.kind === 'green' && gone.has(`${Math.round(w.from)},${Math.round(w.to)},${near(w.lat)}`)) && !(w.kind === 'pave' && w.from === 28036 && w.to === 28054)).map((w): WaysideDef => {
    // 119.0km 왼쪽의 나란한 길은 흙길, 121.97km 샛길 어귀는 민무늬 콘크리트다(2026-10)
    if (w.kind === 'path' && w.mat === 'cream' && w.pts[0][0] > 118660 && w.pts[0][0] < 118892) return { ...w, mat: 'dirt' };
    if (w.kind === 'path' && w.mat === 'cream' && (w.pts[0][0] === 121972 || w.pts[0][0] === 121832)) return { ...w, mat: 'concrete', w: w.pts[0][0] === 121972 ? 5 : w.w };
    // 28.02~28.04km 가게 앞마당은 민무늬 콘크리트다
    if (w.kind === 'patch' && w.mat === 'cream' && w.from > 28010 && w.from < 28035) return { ...w, mat: 'namCream' };
    return w.kind === 'mown' && w.from === 16987 && w.to === 17312 ? { ...w, from: 16999 } : w;
  }).flatMap(fork), ...wayside].flatMap(beyond),
  works: [...(d.works ?? []).filter((w) => {
    if (w.type === 'stripe') return !(w.color === '#66564b' && w.from > 123990 && w.from < 124040) && !(w.lat === -0.62 && w.from > 123990 && w.from < 124118);
    return !(w.type === 'east' && w.look === 'bollards' && ((w.lat === -0.62 && w.from > 123990 && w.from < 124118) || (w.lat === -0.8 && w.from > 122988 && w.from < 123090)));
  }).flatMap((w): WorkDef[] => {
    if (w.type === 'east' && w.look === 'cedar' && w.from === 123992) return [{ ...w, look: 'umber' }];
    if (w.type === 'litter' && w.from > 3871 && w.from < 4002) return cut(w, 3943, 4062);
    if (w.type === 'litter' && w.from === 16987) return [{ ...w, from: 17000 }];
    // 붉은 건널목과 끊은 흰 줄 자리에서 이어진 흰 줄을 비운다
    if (w.type === 'stripe' && w.lat > 1.5 && w.lat < 1.6 && w.from > 112542 && w.from < 112543) return [{ ...w, to: 112947 }, { ...w, from: 113002 }];
    if (w.type === 'stripe' && w.lat === 1.35 && w.from === 121832) return [{ ...w, to: 121961 }, { ...w, from: 121984 }];
    // 28.05km 붉은 건널목은 바랜 붉은빛이다(2026-09)
    return w.type === 'east' && w.look === 'paint' && w.from === 28042 ? [{ ...w, color: '#97514a' }] : [w];
  }), ...works],
});
