import type { WorkDef } from '../world/namhangang-works';
import { every } from './namhangang-67-kit';
import { green, mown } from './namhangang.wayside';
import { plants } from './namhangang-chungju-kit';
import type { Line, Wood } from './namhangang-85-106-woods';
import type { PathDef, WaysideDef } from './types';

/** 남한강 85~107km 를 적는 짧은 말(namhangang-85-106*.ts 가 함께 쓴다) */
export const WHITE = '#cfcdc4', YELLOW = '#c9a13a', BLUE = '#7fa3bd', HUMP = '#a8977c';
export const R = (look: Extract<WorkDef, { type: 'reach85' }>['look'], from: number, to: number, lat: number, more: { w?: number; e?: number; c?: string; edge?: -1 | 0 | 1; pts?: [number, number, number][] } = {}): WorkDef => ({ type: 'reach85', look, from, to, lat, ...more });
/** 왼쪽 물가의 옆 거리(86,150m 부터 50m 마다, 게임의 물 윤곽). -999 는 160m 안에 물이 없는 곳. 물가 숲을 물에 심지 않으려고 쓴다 */
const SHORE = [-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-102,-104,-104,-112,-104,-94,-78,-86,-98,-80,-86,-68,-72,-74,-80,-80,-80,-76,-74,-78,-90,-108,-114,-112,-118,-90,-56,-42,-44,-44,-40,-36,-40,-44,-40,-36,-38,-999,-60,-64,-92,-116,-120,-118,-44,-30,-30,-26,-20,-22,-96,-86,-26,-20,-22,-32,-26,-18,-18,-42,-38,-24,-18,-16,-16,-16,-16,-36,-36,-28,-20,-20,-18,-18,-22,-28,-66,-84,-92,-92,-84,-78,-68,-58,-44,-32,-24,-34,-46,-62,-70,-74,-82,-88,-82,-74,-82,-112,-136,-999,-999,-999,-132,-92,-34,-34,-32,-32,-28,-32,-30,-32,-34,-42,-42,-28,-26,-38,-60,-110,-132,-999,-144,-156,-999,-999,-999,-999,-999,-999,-999,-152,-128,-108,-96,-84,-76,-72,-78,-74,-70,-74,-74,-74,-78,-90,-92,-78,-68,-58,-38,-26,-24,-24,-24,-22,-26,-20,-22,-22,-22,-26,-24,-30,-34,-28,-22,-22,-32,-26,-24,-30,-32,-32,-40,-52,-64,-74,-66,-74,-84,-94,-114,-128,-106,-96,-122,-148,-154,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-136,-102,-100,-112,-124,-126,-999,-106,-94,-86,-74,-82,-106,-126,-126,-126,-110,-108,-102,-88,-72,-60,-50,-38,-42,-92,-134,-138,-142,-144,-999,-106,-88,-86,-104,-134,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-138,-124,-122,-128,-132,-136,-134,-138,-140,-142,-150,-999,-999,-999,-999,-999,-999,-999,-999,-999,-999,-120,-104,-96,-94,-84,-78,-80,-84,-86,-90,-100,-112,-118,-116,-116,-114,-122,-128,-130,-136,-136,-134,-140,-144,-140,-146,-148,-999,-999,-999,-136,-150,-999,-122,-106,-112,-112,-104,-104,-104,-94,-90,-74,-62,-66,-80,-76,-58,-54,-42,-24,-22,-22,-28,-50,-66,-70];
/** 이 표는 107,150m 에서 끝난다. 그 뒤는 물이 없는 것으로 본다 */
export const shoreAt = (s: number) => { if (s > 107150) return -999; const k = (s - 86150) / 50, i = Math.min(SHORE.length - 2, Math.max(0, Math.floor(k))); return Math.max(SHORE[i], SHORE[i + 1]); };
/** 물가를 따라 선 나무: 물에서 a ~ b m 안쪽, 키 h 부터 */
export const waterside = (from: number, to: number, gap: number, a: number, b: number, h: number): WaysideDef[] => every(from, to, gap).flatMap((s, i) => { const l = shoreAt(s) + a + (((i * 7) % 5) / 4) * (b - a); return l < -150 || l > -7.5 ? [] : [plants(s, l, h + ((i * 5) % 7) * 0.5, i % 3 ? 'river-tree' : 'river-wide')]; });
/** 비탈 숲: 가장자리에는 낮은 떨기, 그 뒤로 큰키나무 줄 */
export const wood = (from: number, to: number, edge: (s: number) => number, rowsN: number): WaysideDef[] => [...every(from, to, 5).map((s, i) => plants(s, edge(s) + ((i * 3) % 4) * 0.5, 3 + ((i * 7) % 5) * 0.4, 'spread-tree')), ...every(from, to, 7.5).flatMap((s, i) => Array.from({ length: rowsN }, (_, j) => plants(s + ((i * 5 + j * 3) % 7) - 3, edge(s) + 4 + j * 7 + ((i * 3 + j * 5) % 5) - 2, 8.5 + ((i * 7 + j * 4) % 9) * 0.55, 'broad-tree')))];
/** 과수원의 어린 나무: 줄 간격 gap, 줄 [옆 거리] */
export const orchard = (from: number, to: number, gap: number, lats: number[]): WaysideDef[] => lats.flatMap((l, j) => every(from + (j % 2) * gap * 0.4, to, gap).map((s, i) => plants(s, l + ((i * 5) % 3) * 0.25, 2.5 + ((i * 7 + j * 3) % 5) * 0.14, 'sapling-cherry')));

/** 집: [처음, 끝, 왼쪽, 오른쪽, 높이, 벽, 지붕, 모양] */
type House = Extract<WaysideDef, { kind: 'house' }>;
export const homes = (...list: [number, number, number, number, number, string, string, House['look']][]): WaysideDef[] => list.map(([from, to, a, b, h, wall, roof, look]) => ({ kind: 'house', from, to, lat: [a, b], h, wall, roof, look }));
/** 줄지은 나무 */
export const lines = (list: Line[], species: 'broad-tree' | 'slim' | 'cherry-row' = 'broad-tree'): WaysideDef[] => list.flatMap(([a, l, b, r, gap, h]) => { const n = Math.max(1, Math.round(Math.hypot(b - a, r - l) / gap)); return Array.from({ length: n + 1 }, (_, i) => plants(a + ((b - a) * i) / n, l + ((r - l) * i) / n + ((i % 3) - 1) * 0.15, h + ((i * 5) % 4) * 0.2, species)); });
/** 손으로 적은 숲을 엇갈린 자리에 채운다. clear 의 밭·집·길 위와 skip 안, 물 위에는 심지 않는다 */
export const woods = (list: Wood[], clear: WaysideDef[], skip: [number, number, number, number][] = [], /** 나무 사이의 가장 좁은 간격 */ least = 4.6): WaysideDef[] => {
  const box: [number, number, number, number][] = [...skip], strip: { pts: [number, number][]; w: number }[] = [];
  for (const w of clear) { if (w.kind === 'pave' || w.kind === 'house') { const e = w.kind === 'house' ? 2.5 : 0.8; box.push([w.from - e, w.to + e, w.lat[0] - e, w.lat[1] + e]); } else if (w.kind === 'vinyl') box.push([w.from - 2, w.to + 2, Math.min(w.lat, w.lat + Math.sign(w.lat) * (w.n ?? 1) * 7) - 2, Math.max(w.lat, w.lat + Math.sign(w.lat) * (w.n ?? 1) * 7) + 2]); else if (w.kind === 'path') strip.push({ pts: w.pts as [number, number][], w: w.w / 2 + 1.6 }); }
  // 그루마다 묻는다. 거리로 먼 토막을 먼저 거른다
  const legs = strip.flatMap(({ pts, w }) => pts.slice(1).map((b, i) => ({ a: pts[i], dx: b[0] - pts[i][0], dy: b[1] - pts[i][1], w, from: Math.min(pts[i][0], b[0]) - w - 0.01, to: Math.max(pts[i][0], b[0]) + w + 0.01 })));
  const onWay = (s: number, l: number) => { for (const { a, dx, dy, w, from, to } of legs) { if (s < from || s > to) continue; const u = Math.max(0, Math.min(1, ((s - a[0]) * dx + (l - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(a[0] + dx * u - s, a[1] + dy * u - l) < w) return true; } return false; };
  const inBox = (s: number, l: number) => { for (let i = 0; i < box.length; i++) { const q = box[i]; if (s > q[0] && s < q[1] && l > q[2] && l < q[3]) return true; } return false; };
  return list.flatMap(([a, b, l, r, h], k) => {
    const gap = Math.max(least, h * 0.8), rowsN = Math.max(1, Math.round((r - l) / (gap * 0.92))), n = Math.max(1, Math.round((b - a) / gap)), rnd = (q: number) => { const v = Math.sin((q + k * 31) * 12.9898) * 43758.5453; return v - Math.floor(v) - 0.5; };
    return Array.from({ length: rowsN * n }, (_, q) => {
      const j = q % rowsN, i = (q - j) / rowsN, s = a + ((b - a) * (i + 0.5 + (n > 1 ? (j % 2 ? 0.22 : -0.22) + rnd(q) * 0.42 : 0))) / n, lat = l + ((r - l) * (j + 0.5 + rnd(q + 0.37) * (r - l > 4 ? 0.5 : 0))) / rowsN;
      if (s > b || inBox(s, lat) || onWay(s, lat) || lat < shoreAt(s) + 1.5) return [];
      const tall = Math.min(Math.abs(lat) < 13 ? 10.4 : 14.2, h * (0.84 + ((i * 5 + j * 7 + k) % 6) * 0.06));
      return [plants(s, lat, tall, tall < 5.2 ? 'spread-tree' : (i * 3 + j * 5) % 7 === 0 ? 'river-wide' : 'broad-tree')];
    }).flat();
  });
};
/** 참고 자료에 나무가 없는 네모 안의 큰 나무를 뺀다(과수와 벚나무 줄은 둔다) */
export const unplant = (list: WaysideDef[], boxes: [number, number, number, number][]): WaysideDef[] => list.filter((w) => w.kind !== 'trees' || w.species === 'sapling-cherry' || w.species === 'cherry-row' || !boxes.some(([a, b, l, r]) => w.from > a && w.from < b && w.lat > l && w.lat < r));
/** 노선이 갈라지는 폭: [거리, 가운데, 폭] 을 잇고 25m 마다 토막을 낸다. 포장 면은 노선 양옆 0.8m 까지 늘 깔리므로(trail.ts paveSection) 폭을 둔 채 끝이 0.95m 안으로 들어오지 않게 옮긴다 */
export const drift = (knots: [number, number, number][], tone: PathDef['tone'], seen: (s: number) => number[], step = 25): PathDef[] => {
  const from = knots[0][0], to = knots[knots.length - 1][0], n = Math.round((to - from) / step), at = (s: number) => { const i = Math.max(0, Math.min(knots.length - 2, knots.findIndex(([a]) => a > s) - 1)), [a, b] = [knots[i], knots[i + 1]], u = (s - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  return Array.from({ length: n }, (_, i) => { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, [c0, w] = at((a + b) / 2), c = w < 1.9 ? c0 : Math.max(0.95 - w / 2, Math.min(w / 2 - 0.95, c0)), l = +(c - w / 2).toFixed(2), r = +(c + w / 2).toFixed(2); return { from: a, to: b, look: 'lone', tone, l, r, lane: l + 0.2, laneR: r - 0.2, seen: seen((a + b) / 2) }; });
};
export { green, mown };
