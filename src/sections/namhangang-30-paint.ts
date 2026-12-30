/** 30.0km 양근교 네거리의 노면 줄. 다리 한가운데에서 [앞(남동), 오른쪽(남서)] m. 땅 위의 줄은 sections/namhangang-e30-r31.ts 가, 다리 위의 줄은 world/namhangang-30-70.ts 가 그린다 */
type P2 = [number, number];
export type Mark = [string, number, number, P2[]];
const W = '#d8d8d2', Y = '#c9a24a', PINK = '#c98d8c';
/** 찻길의 줄: [앞, 오른쪽] 으로 적는다 */
const paint = (): Mark[] => {
  const out: Mark[] = [], L = (c: string, w: number, ...p: P2[]) => { out.push([c, w, 0, p]); };
  for (let i = 0; i < 6; i++) { const u = -22.5 + i * 9.4; for (const v of [-6.4, -3.1]) L(W, 0.15, [u, v], [u + 3.7, v]); }
  L(W, 0.15, [-48.7, -3.2], [-28.5, -3.2]); for (const v of [4.6, 8]) { for (let u = -37; u < 14; u += 9) L(W, 0.15, [u, v], [u + 3.6, v]); L(W, 0.15, [16, v - 0.2], [24.7, v - 0.4]); }
  for (const v of [-9.8, 11.4]) L(W, 0.15, [-27, v], [25, v]);
  L(PINK, 0.4, [-56.3, 6], [-24.3, 6.4]); L(PINK, 0.4, [-16.2, 6.3], [-2.4, 6.3]); L(PINK, 0.4, [-53.2, 2.4], [-23.4, 2.6]); L(PINK, 0.4, [-16.2, 2.6], [-2.4, 2.6]);
  // 노란 빗금 띠
  for (const v of [0, 1.35]) L(Y, 0.15, [-35, v], [24.6, v]); for (let u = -34; u < 23.5; u += 2.1) L(Y, 0.28, [u, 0.1], [u + 1, 1.25]);
  L(W, 0.5, [24.9, 0.9], [24.7, 11]); L(W, 0.5, [-36.9, -10], [-37.4, -6.4]);
  for (const [u, v] of [[-12, -8.1], [-12, -4.8], [-12, -1.5], [0.9, 2.9], [0.9, 6.3], [0.9, 9.8]]) L(W, 0.18, [u - 2.2, v], [u, v - 0.62], [u + 2.2, v], [u, v + 0.62], [u - 2.2, v]);
  const arrow = (u: number, v: number, e: number) => { L(W, 0.16, [u - e * 2.2, v], [u + e * 1.2, v]); L(W, 0.34, [u + e * 0.7, v - 0.32], [u + e * 2, v]); L(W, 0.34, [u + e * 0.7, v + 0.32], [u + e * 2, v]); };
  for (const [u, v, e] of [[-20, 3, 1], [-20, 6.4, 1], [-19.5, 10.2, 1], [20.5, 2.6, 1], [20.5, 5.9, 1], [20.5, 9.4, 1], [-31.5, -8.2, -1], [3, -8.2, -1], [17.5, -8.6, -1], [17.5, -4.8, -1], [17.5, -1.5, -1], [28.5, -8.5, -1]]) arrow(u, v, e);
  // 남쪽 네거리
  for (let v = -6.1; v < 10.4; v += 1.06) { L(W, 0.52, [56.3, v], [59.3, v]); L(W, 0.52, [59.4, v + 0.5], [62.6, v + 0.5]); }
  for (let u = 30.2; u < 54; u += 0.98) L(W, 0.5, [u, 14.7], [u + 0.1, 17.8]); for (let u = 42.1; u < 47.8; u += 0.98) L(W, 0.5, [u, -13.9], [u, -11.2]);
  for (const v of [-3.4, 0.3, 3.8]) for (let u = 26; u < 55; u += 2.6) L(W, 0.14, [u, v], [u + 1.3, v]);
  for (const v of [-0.25, 0.05]) L(Y, 0.13, [63, v], [81, v], [104, v + 1.6]); L(W, 0.5, [66.6, -6.2], [66.6, -0.5]);
  L(W, 0.14, [67, -3.4], [73.5, -3.4]); for (let u = 78.5; u < 102; u += 8) L(W, 0.14, [u, -3.4 + (u - 78) * 0.05], [u + 3, -3.4 + (u - 75) * 0.05]); for (let u = 70.5; u < 102; u += 8) L(W, 0.14, [u, 3.5 + Math.max(0, u - 81) * 0.06], [u + 3.2, 3.5 + Math.max(0, u - 78) * 0.06]);
  for (let u = 83.3; u < 86.6; u += 0.9) for (let v = 0.9; v < 9.8; v += 1.1) L('#d3b47c', 0.34, [u, v], [u + 0.45, v + 0.55]); arrow(70.5, 1.8, 1); arrow(78.5, 1.6, 1); arrow(78, 7.2, 1); arrow(71, -5, -1); arrow(71, -1.7, -1);
  L('#8d4038', 4.2, [98.8, 8], [104, 8.3]);
  return out;
};
const SPAN = 30;
/** 다리 안쪽(on)이나 바깥의 토막만 남긴다 */
export const cross30 = (on: boolean): Mark[] => paint().flatMap(([c, w, d, p]) => {
  const parts: P2[][] = []; let run: P2[] = [];
  const keep = (q: P2) => (Math.abs(q[0]) < SPAN) === on;
  for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], ts = [0, 1]; for (const k of [-SPAN, SPAN]) { const t = (k - a[0]) / (b[0] - a[0]); if (t > 0 && t < 1) ts.push(t); } ts.sort((x, y) => x - y); const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k + 1 < ts.length; k++) if (keep(at((ts[k] + ts[k + 1]) / 2))) { if (!run.length) run = [at(ts[k])]; run.push(at(ts[k + 1])); } else if (run.length) { parts.push(run); run = []; } }
  if (run.length) parts.push(run); return parts.map((q): Mark => [c, w, d, q]);
});
