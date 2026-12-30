import { mid } from './ara-road';
import type { SectionDef, StreetPlan, WaysideDef } from './types';

// 정서진로의 3.0km 갈림길과 5.5km 들머리. 자리는 최근 참고 자료를 노선에 맞춰 펴서 읽었다(오차 약 0.5m). 찻길 폭은 앞뒤로 이어지는 지도 찻길(6.7m)에 맞춰 실제(약 8m)보다 좁다.
// 남쪽 길은 참고 자료에서 본 데까지만 그린다. 안내 기둥과 신호의 글자는 넣지 않는다
type Lat = [number, number][];
type Row = NonNullable<StreetPlan['rows']>[number];
const H = 3.35, none = { areas: [], lines: [], zebra: [], kerbs: [], fence: [], level: [] };
const row = (c: Row['c'], w: number, from: number, to: number, d: number): Row => ({ c, w, from, to, at: along(from, to, d) });
const along = (a: number, b: number, d: number): Lat => { const n = Math.max(1, Math.ceil((b - a) / 5)); return Array.from({ length: n + 1 }, (_, i) => { const s = a + ((b - a) * i) / n; return [s, mid(s) + d]; }); };
const road = (from: number, to: number) => ({ m: 'asphalt' as const, from, to, a: along(from, to, -H), b: along(from, to, H) });
const seg = (l: Lat): [number, number, number, number][] => l.slice(1).map(([s, v], i) => [l[i][0], l[i][1], s, v]);
/** 꺾은선을 옆으로 d 만큼 옮긴 것 */
const beside = (l: Lat, d: number): Lat => l.map(([s, v], i) => { const [a, u] = l[Math.max(0, i - 1)], [b, w] = l[Math.min(l.length - 1, i + 1)], h = Math.hypot(b - a, w - u); return [s - ((w - u) * d) / h, v + ((b - a) * d) / h]; });
const strip = (l: Lat, d: number): Lat => [...l, ...beside(l, d).reverse()];
const twin = (l: Lat) => [...seg(beside(l, -0.15)), ...seg(beside(l, 0.15))];
const tail = (from: number, to: number): Row[] => [row('b', 0.46, from, to, -3.12), row('b', 0.46, from, to, 3.12), row('y', 0.12, from, to, -2.73), row('y', 0.12, from, to, 2.73), row('y', 0.12, from, to, -0.15), row('y', 0.12, from, to, 0.15)];

const m30 = mid(3017), W30: Lat = [[3005, m30 + H], [3009, 33], [3011.6, 35], [3013.6, 38], [3014.8, 41.5], [3015.1, 46], [3014.7, 55], [3013.8, 68], [3013.4, 74]], E30: Lat = [[3030, m30 + H], [3026.8, 33.2], [3024.6, 35.2], [3023, 38.4], [3022.2, 42], [3022, 48], [3021.8, 68], [3021.6, 74]];
const cross30: StreetPlan = {
  ...none, bands: [road(2990, 3044)], fields: [{ m: 'asphalt', p: [...W30, ...[...E30].reverse()] }, { m: 'walk', p: strip(E30.slice(1), -1.5) }, { m: 'walk', p: strip(W30.slice(1), 0.7) }],
  rows: [...tail(2990, 3005), ...tail(3030, 3044), row('b', 0.46, 3005, 3030, -3.12), row('y', 0.12, 3005, 3030, -2.73)],
  bars: [{ c: 'y', w: 0.12, l: [...seg(beside(W30, -0.4)), ...seg(beside(E30, 0.4)), ...twin([[3018.5, 43.2], [3018.4, 56], [3017.8, 68], [3017.5, 74]]), ...seg(along(3026.6, 3030, -0.15)), ...seg(along(3026.6, 3030, 0.15))] }, { c: 'w', w: 0.4, l: [[3005.2, m30 + 0.3, 3005.2, m30 + 2.6], [3026.8, m30 - 2.6, 3026.8, m30 - 0.3], [3018.8, 42.8, 3021.7, 43]] }],
  marks: [{ k: 'straight', s: 2999, lat: mid(2999) + 1.5 }, { k: 'straight', s: 3032, lat: mid(3032) - 1.5, back: true }],
};
const m55 = mid(5478), W55: Lat = [[5462, m55 + H], [5467, 35.4], [5470.6, 37.6], [5473.4, 41], [5474.6, 45], [5474.8, 55], [5474.5, 66], [5474.3, 72]], E55: Lat = [[5492, m55 + H], [5487.6, 35], [5484.6, 37], [5482.6, 40.2], [5481.6, 44], [5481.2, 55], [5480.8, 66], [5480.6, 72]];
const TABLE = [5426.2, 5526.4].map((s): [number, number] => [s, s + 3.8]);
const cross55: StreetPlan = {
  ...none, bands: [road(5414, 5426.2), road(5430, 5526.4), road(5530.2, 5542), ...TABLE.map(([from, to]) => ({ m: 'walk' as const, from, to, a: along(from, to, -H), b: along(from, to, H) }))],
  fields: [{ m: 'asphalt', p: [...W55, ...[...E55].reverse()] }, { m: 'walk', p: [[5463, 34.4], [5467, 35.5], [5470.6, 37.7], [5473.4, 41.1], [5474.6, 45], [5474.8, 55], [5474.5, 66], [5474.3, 72], [5471, 72], [5471.2, 50], [5470.8, 45], [5468.4, 41]] }, { m: 'walk', p: [[5491.5, 34.5], [5487.6, 35.1], [5484.6, 37.1], [5482.7, 40.3], [5484.6, 41], [5487, 40.4]] }, { m: 'walk', p: [[5481.5, 47], [5481.2, 55], [5480.8, 66], [5480.6, 72], [5484, 72], [5484.6, 55], [5484.4, 47]] }],
  rows: [...tail(5414, 5426), ...tail(5430.2, 5462), ...tail(5492, 5526.2), ...tail(5530.4, 5542), row('b', 0.46, 5462, 5492, -3.12), row('y', 0.12, 5462, 5492, -2.73)],
  bars: [
    { c: 'y', w: 0.12, l: [...seg(beside(W55, -0.4)), ...seg(beside(E55, 0.4)), ...twin(along(5462, 5467.6, 0)), ...twin(along(5488.4, 5492, 0)), ...twin([[5478, 47], [5478, 55], [5477.7, 72]])] },
    { c: 'w', w: 0.4, l: [[5467.8, m55 + 0.4, 5467.8, m55 + 2.7], [5493, m55 - 2.6, 5493, m55 - 0.3], [5478.4, 45.6, 5481.2, 45.7]] },
    // 방지턱의 흰 줄, 왼쪽으로 도는 안내 점선
    { c: 'w', w: 0.22, l: TABLE.flatMap(([a, b]) => Array.from({ length: 9 }, (_, i): [number, number, number, number] => { const d = -3 + i * 0.75; return [a + 0.15, mid(a) + d, b - 0.15, mid(b) + d]; })) },
    { c: 'w', w: 0.14, l: [[5468.6, 30.9, 5469.5, 31.1], [5470.6, 31.5, 5471.5, 31.9], [5472.5, 32.5, 5473.3, 33.1], [5474.2, 33.8, 5474.9, 34.6], [5475.7, 35.6, 5476.3, 36.5]] },
  ],
  cross: [{ q: [[5481.4, m55 - 2.9], [5487.8, m55 - 2.9], [5487.8, m55 + 3.1], [5481.4, m55 + 3.1]], n: 7, split: true }, { q: [[5474.6, 38], [5474.6, 42], [5482, 42], [5482, 38]], n: 8, split: false }],
  marks: [{ k: 'straight', s: 5500, lat: mid(5500) - 1.5, back: true }],
  // 들머리의 신호 둘. 자리는 참고 자료 방위로 어림했다
  gantry: [{ k: 'signal', p: [-4446.4, 461.2], dir: [-0.996, 0.094], arm: 3.6, bare: true }, { k: 'signal', p: [-4475.3, 452.9], dir: [-0.996, 0.094], arm: -3.8, bare: true }],
};
export const roadCross: [number, number, StreetPlan][] = [[2990, 3044, cross30], [5414, 5542, cross55]];
/** 위의 두 곳에서 지도로 그리는 찻길을 뺀다 */
export const crossDrop: NonNullable<SectionDef['dropRoads']> = [{ from: 2996, to: 3038, lat: [18, 40], names: ['정서진로'] }, { from: 5420, to: 5536, lat: [18, 40], names: ['정서진로'] }];
const guard = (list: [number, number][], d: number): WaysideDef[] => list.map(([a, b]) => ({ kind: 'prop', type: 'guard-rail', s: a, lat: 0, to: b, text: along(a, b, d).map(([s, l]) => `${+(s - a).toFixed(1)},${l.toFixed(2)}`).join(' ') }) as WaysideDef);
export const crossWayside: WaysideDef[] = [
  ...guard([[2993, 3041]], -H - 0.55), ...guard([[2993, 3003], [3036, 3041], [5417, 5461], [5506, 5539]], H + 0.55),
  // 5.5km 들머리의 소나무와 붉은 벽돌 낮은 건물(바닥꼴은 참고 자료, 높이는 어림)
  { kind: 'prop', type: 'pine-grove', s: 5452, lat: 0, to: 5453, text: '0|0,41.5 5,44 9.5,40 13,46 33.5,43.5 36,47|' } as WaysideDef,
  { kind: 'house', from: 5464.6, to: 5470.6, lat: [53.6, 60], h: 3, wall: '#94614c', roof: '#cfd0ca', look: 'plain' },
];
