/** 19.55km 철길 위 다리(world/bukhangang-overrail.ts)의 양쪽 땅 위 찻길에 칠한 줄. 지도 찻길 두 줄의 가운데(x, z)에서 잰다.
 *  방향마다 두 차로: 가운데는 흰 점선, 바깥은 흰 줄, 중앙분리대 쪽은 노란 줄(참고 자료 2026-12, 참고 자료 2026년 8월). 줄 간격은 다리 상판의 줄에 맞춘 어림이다 */
type Pt = readonly [number, number];
const NORTH_E: Pt[] = [[6800, -18089.1], [6811.5, -18099.3], [6831.7, -18124.7], [6880, -18201.7]], SOUTH_E: Pt[] = [[6800, -18078.3], [6807.7, -18083.8], [6824.7, -18101.9], [6840.3, -18123.2], [6880, -18187.1]];
const NORTH_W: Pt[] = [[6700, -18022.7], [6702.7, -18025], [6731, -18043.7]], SOUTH_W: Pt[] = [[6700, -18012.1], [6707.7, -18019.1], [6731, -18033.2]];
const RISE = 0.15, OUT = 3.55;
/** 찻길 가운데에서 진행 방향(서쪽에서 동쪽) 오른쪽으로 o 만큼 옮긴 줄 */
const shift = (l: Pt[], o: number) => l.flatMap((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], k = o / Math.hypot(u, v); return [p[0] - v * k, p[1] + u * k]; });
/** 3.2m 칠하고 3.8m 비우는 점선 */
const dashes = (l: Pt[]) => { const out: number[][] = []; let left = 2; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (d: number) => [a[0] + ((b[0] - a[0]) * d) / L, a[1] + ((b[1] - a[1]) * d) / L]; let d = left; for (; d + 3.2 < L; d += 7) out.push([...at(d), ...at(d + 3.2)]); left = Math.max(0, d - L); } return out; };
export const OVERRAIL_LINES: [string, number, number, ...number[]][] = [[NORTH_E, SOUTH_E], [NORTH_W, SOUTH_W]].flatMap(([n, s]) => [
  ...[...dashes(n), ...dashes(s)].map((p): [string, number, number, ...number[]] => ['#dcdcd6', 0.14, RISE, ...p]),
  ['#dcdcd6', 0.14, RISE, ...shift(n, -OUT)], ['#dcdcd6', 0.14, RISE, ...shift(s, OUT)], ['#c99a34', 0.14, RISE, ...shift(n, OUT)], ['#c99a34', 0.14, RISE, ...shift(s, -OUT)],
] as [string, number, number, ...number[]][]);
