// 냇물이나 농수로를 건너는 짧은 다리를 땅에 깔린 길로 바꾼다(새재 0~55km).
//   node scripts/routes/low-bridges.mjs [끝 m]
// 60m 가 안 되고 자전거길을 가로지르지 않는 다리는 world/viaducts.ts 가 그리지 않아 찻길이 끊겨 보인다.
// 다른 찻길 위로 지나가는 다리와 큰길(trunk, motorway)은 그대로 둔다. 바꾼 다리에는 low: 1 을 적는다
import fs from 'node:fs';
const DIR = 'public/data/saejae', f = JSON.parse(fs.readFileSync(`${DIR}/route.json`)), end = +(process.argv[2] ?? 55000), P = f.p, pts = []; let s = 0;
for (let i = 0; i < P.length; i += 3) { if (i) s += Math.hypot(P[i] - P[i - 3], P[i + 2] - P[i - 1]); pts.push([P[i], P[i + 2], s]); }
const near = (x, z) => { let d = 1e9, at = 0; for (const p of pts) { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; at = p[2]; } } return [d, at]; };
const pairs = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), len = (p) => p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const meets = (p, q) => p.slice(1).some((b, i) => q.slice(1).some((d, j) => cross(p[i], b, q[j], d)));
const keep = new Set(); // 한 조각에서라도 길 위로 지나는 다리로 드러나면 모든 조각에서 남긴다
for (const look of [true, false]) for (const part of f.parts) if (part.span[0] < end) {
  const file = `${DIR}/${part.dir}/vector.json`, d = JSON.parse(fs.readFileSync(file)), done = [], path = pts.filter((p) => p[2] > part.span[0] - 200 && p[2] < part.span[1] + 200), B = d.roads.filter((r) => r.b);
  for (const r of B) {
    const p = pairs(r.p), chain = B.filter((q) => q !== r && q.n === r.n && q.k === r.k && pairs(q.p).some((a) => p.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1))), L = len(p) + chain.reduce((t, q) => t + len(pairs(q.p)), 0);
    if (L >= 60 || /trunk|motorway/.test(r.k)) continue; const [away, at] = near(...p[p.length >> 1]); if (away > 320 || away < 5 || at > end || meets(p, path) || keep.has(`${r.n}|${at}`)) continue;
    if ([...d.roads.filter((q) => q !== r && !q.b), ...d.rails].some((q) => meets(p, pairs(q.p)))) { keep.add(`${r.n}|${at}`); console.log(`${part.dir} 남김(길 위) ${Math.round(at)}m ${r.k} ${r.n ?? ''}`); continue; }
    done.push([r, Math.round(at), Math.round(away), Math.round(L)]);
  }
  if (look) continue;
  for (const [r, at, away, L] of done) { delete r.b; r.low = 1; console.log(`${part.dir} ${at}m 옆 ${away}m 길이 ${L}m ${r.k} ${r.n ?? ''}`); }
  if (done.length) fs.writeFileSync(file, JSON.stringify(d));
}
