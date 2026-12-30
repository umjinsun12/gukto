import type { WaysideDef } from './types';

/** 길 끝 바로 밖에 심은 풀이 길 안으로 휘어 들어오던 왼쪽 자리: [부터, 까지, 뿌리를 두는 가장 가까운 옆 거리]. 옮긴 노선의 거리(m)이고 scripts/check-overgrow.mjs 로 잰 깊이만큼 물렸다 */
export const PULL: [number, number, number][] = [[11640, 11800, -5.6], [21490, 21585, -3.5], [26460, 26710, -8.7], [27110, 27180, -5.7], [30640, 31000, -6.2], [31000, 31580, -5.7], [33915, 34360, -3.55], [36360, 36385, -2.9], [36385, 37560, -2.5], [42225, 42700, -4.2], [47925, 48010, -3.05], [48250, 48275, -2.5], [49700, 49755, -2.9]];

/** 나란한 옆길 위에 심기던 풀을 비우는 칸(보이지 않는 포장으로 막는다): [부터, 까지, 왼쪽 끝, 오른쪽 끝] */
export const CLEAR: [number, number, number, number][] = [[1210, 1238, -16, -8.2], [1256, 1266, -14.8, -12.8], [9190, 9248, -13.2, -9.6], [9220, 9240, -3.8, -2.6], [9268, 9314, -3.8, -1.9], [12092, 12122, -19, -14.8], [12420, 12448, -11.6, -8.2], [12424, 12484, -10.2, -5.8], [12440, 12456, -15.6, -13.6], [12586, 12618, -13.2, -10.8]];
const cleared = (w: WaysideDef): WaysideDef[] => CLEAR.reduce<WaysideDef[]>((list, [a, b, l, r]) => list.flatMap((g): WaysideDef[] => {
  if (g.kind !== 'green' || g.to <= a || g.from >= b || g.lat[0] >= r || g.lat[1] <= l) return [g];
  const out: WaysideDef[] = [], from = Math.max(g.from, a), to = Math.min(g.to, b);
  if (g.from < a) out.push({ ...g, to: a }); if (g.to > b) out.push({ ...g, from: b });
  if (l - g.lat[0] > 0.6) out.push({ ...g, from, to, lat: [g.lat[0], l] }); if (g.lat[1] - r > 0.6) out.push({ ...g, from, to, lat: [r, g.lat[1]] });
  return out;
}), [w]);

/** 광나루 장미길(125·127번): 난간(-1.6m)과 붉은 보행로의 턱(-2.68m) 사이가 1m 뿐이라 바깥으로 물리면 보행로 위에 선다. 화단 가운데로만 좁힌다 */
const bed = (w: WaysideDef & { kind: 'green' }, s: number): [number, number] | null => (s >= 36200 && s < 37560 && w.lat[0] > -2.5 && w.lat[1] > -2.3 ? [-2.36, -2.16] : null);

/** 왼쪽 풀 띠를 위 표에 걸린 토막만 바깥으로 물린다. 남는 폭이 0.6m 보다 좁으면 그만큼 바깥으로 민다 */
export const pulled = (list: WaysideDef[]): WaysideDef[] => [...list, ...CLEAR.map(([from, to, l, r]): WaysideDef => ({ kind: 'pave', from, to, lat: [l, r], mat: 'concrete', hidden: true }))].flatMap(cleared).flatMap((w): WaysideDef[] => {
  if (w.kind !== 'green' || w.lat[1] > 0) return [w];
  const [lo, hi] = w.lat, cuts = PULL.filter(([a, b, l]) => a < w.to && b > w.from && hi > l); if (!cuts.length) return [w];
  const out: WaysideDef[] = []; let s = w.from;
  for (const [a, b, l] of cuts) { const p = Math.max(s, a), q = Math.min(w.to, b); if (p > s) out.push({ ...w, from: s, to: p }); if (q > p && !(b === 36385 && bed(w, p))) /* 36.36~36.385km 는 길이 3.3m 에서 1.8m 로 좁아지는 자리라 화단이 아직 포장이다 */ out.push({ ...w, from: p, to: q, lat: bed(w, p) ?? [Math.min(lo, l - 0.6), l] }); s = Math.max(s, q); }
  return s < w.to ? [...out, { ...w, from: s }] : out;
});
