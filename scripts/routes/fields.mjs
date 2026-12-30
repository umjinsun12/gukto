// 길가 들의 구획표(saejae-fields.txt)를 읽어 src/sections/saejae.fields.ts 를 쓴다.
//   node scripts/routes/fields.mjs [밭 푸르기.json]
// 찻길, 건물, 물, 이미 참고 자료에 맞춰 적은 밭과 마당, 표에 적은 농로를 2m 칸으로 비워 두고 남는 자리를 네모로 나눈다.
import fs from 'node:fs';
import { createServer } from 'vite';
const OUT = 'src/sections/saejae.fields.ts', HEAD = "import type { SideDef } from './saejae.side';\nimport type { WaysideDef } from './types';\n"; fs.writeFileSync(OUT, `${HEAD}export const LAND_SIDE: SideDef[] = [], LAND_WAYSIDE: WaysideDef[] = [], LAND_CLEAR: [number, number, number, number][] = [];\n`); // 앞서 만든 밭이 자리를 막지 않게 비우고 읽는다
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => v.ssrLoadModule(p);
const { SECTIONS } = await load('/src/sections/registry.ts'), { Route } = await load('/src/core/route.ts'), { nudgeRoute } = await load('/src/sections/adjust.ts'), { roadWidth } = await load('/src/core/road-width.ts');
const def = SECTIONS.find((d) => d.id === 'saejae'), f = JSON.parse(fs.readFileSync('public/data/saejae/route.json')), R = new Route(f.p, f.bridge); nudgeRoute(R, def.nudge);
const side = [...(await load('/src/sections/saejae.side.ts')).SAE_SIDE, ...(await load('/src/sections/saejae.mid.ts')).MID_SIDE, ...(await load('/src/sections/saejae.pass.ts')).PASS_SIDE];
const C = 2, W = 160, N = Math.ceil(R.length / C), M = (2 * W) / C, busy = new Uint8Array(N * M), cell = (s, l) => { const i = Math.floor(s / C), j = Math.floor((l + W) / C); return i < 0 || j < 0 || i >= N || j >= M ? -1 : i * M + j; };
const rect = (a, b, l0, l1, val = 1) => { for (let s = a + C / 2; s < b; s += C) for (let l = Math.min(l0, l1) + C / 2; l < Math.max(l0, l1); l += C) { const k = cell(s, l); if (k >= 0) busy[k] = val; } };
const near = (x, z, w) => { const h = R.nearest(x, z, W + 20); if (h) rect(h.s - w, h.s + w, h.lateral - w, h.lateral + w); };
const along = (p, w) => { for (let i = 0; i + 3 < p.length; i += 2) { const n = Math.max(1, Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 2.5)); for (let k = 0; k <= n; k++) near(p[i] + ((p[i + 2] - p[i]) * k) / n, p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / n, w); } };
for (let i = 0; i < N; i++) { const [l, r] = R.edge?.(i * C) ?? [-4, 4]; rect(i * C, i * C + C, l - 1.2, r + 1.2); }
for (const q of side) if (q.kind === 'field') rect(q.from - 1, q.to + 1, q.side * (q.off - 1), q.side * (q.off + q.w + 1));
for (const w of def.wayside) if (['pave', 'crop', 'house', 'green'].includes(w.kind) && !(w.kind === 'green' && w.h < 0.4)) rect(w.from - 1, w.to + 1, Math.min(...w.lat) - 1, Math.max(...w.lat) + 1); else if (w.kind === 'vinyl') rect(w.from - 1, w.to + 1, w.lat - (w.w ?? 6), w.lat + (w.w ?? 6)); else if (w.kind === 'path') for (let i = 0; i + 1 < w.pts.length; i++) line(w.pts[i], w.pts[i + 1], w.w / 2 + 1); else if (w.kind === 'trees' && w.size > 3) rect(w.from - 1, w.to + 1, w.lat - 2, w.lat + 2);
function line([a, l], [b, m], w) { const n = Math.max(1, Math.ceil(Math.hypot(b - a, m - l) / 1.5)); for (let k = 0; k <= n; k++) { const s = a + ((b - a) * k) / n, q = l + ((m - l) * k) / n; rect(s - w, s + w, q - w, q + w); } }
const far = +(process.env.TO ?? 56000); for (const p of f.parts) if (p.span[0] < far) { const d = JSON.parse(fs.readFileSync(`public/data/saejae/${p.dir}/vector.json`)); for (const r of d.roads) along(r.p, roadWidth(r.k) / 2 + 1.5); for (const b of d.buildings) { along([...b.p, b.p[0], b.p[1]], 1.5); let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } near((2 * x) / b.p.length, (2 * z) / b.p.length, 3); } }
// 굽은 길의 안쪽에서 두 번 나오는 자리를 비운다
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const l = j * C - W + 1; if (Math.abs(l) < 20) continue; const p = R.offset(i * C + 1, l), h = R.nearest(p.x, p.z, 170); if (h && h.d < Math.abs(l) - 4) busy[i * M + j] = 2; }
const green = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2])) : null, rows = fs.readFileSync('scripts/routes/saejae-fields.txt', 'utf8').split('\n').map((t) => t.trim()).filter((t) => t && t[0] !== '#').map((t) => t.split(/\s+/));
const lanes = rows.filter((r) => 'werhv'.includes(r[0])), plots = rows.filter((r) => !'werhv'.includes(r[0]) && +r[1] < far), out = [], yards = [], groves = [], bare = []; for (const r of lanes) { const p = r.slice(2).map((q) => q.split(',').map(Number)); for (let i = 0; i + 1 < p.length; i++) { const at = (q) => q[2] ?? +r[1], n = Math.max(1, Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 4)), mid = (k) => p[i].slice(0, 2).map((v, j) => v + ((p[i + 1][j] - v) * k) / n); for (let k = 0; k < n; k++) line(mid(k), mid(k + 1), (at(p[i]) + ((at(p[i + 1]) - at(p[i])) * (k + 0.5)) / n) / 2 + 0.6); } }
const LOOK = { p: 'green', b: 'plough', m: 'mulch', s: 'shade', t: 'shadeB', y: 'rice', j: 'soy', k: 'leafy', x: 'beans', f: 'herb', q: 'sparse' };
const crop = (key, a, l0) => { const g = green?.[key.join(',')] ?? 0.1, t = (a * 7 + Math.round(Math.abs(l0)) * 13) % 10; return g > 0.16 ? (t < 7 ? 'soy' : 'leafy') : g > 0.06 ? (t < 4 ? 'soy' : t < 8 ? 'beans' : 'sparse') : t < 6 ? 'plough' : 'mulch'; };
plots.sort((a, b) => (b.length > 5) - (a.length > 5)); // 기운 밭을 먼저 놓는다
for (const [kind, ...n] of plots) {
  if (n.length > 4) { const [a, b, l0, l1, lean] = n.map(Number), e = l0 >= 0 ? 1 : -1, off = Math.min(Math.abs(l0), Math.abs(l1)), w = l1 - l0; bare.push([Math.min(a, a + lean), Math.max(b, b + lean), l0, l1]); out.push([a, b, off, w, e, LOOK[kind] ?? crop(n.slice(0, 4), a, l0), lean]); for (let l = off; l < off + w; l += C) { const m = (lean * (l - off)) / w; rect(a + m, b + m, e * l, e * (l + C), 3); } continue; }
  if (!'ac'.includes(kind)) bare.push(n.map(Number)); if (kind === 'n') continue;
  const [a, b, l0, l1] = n.map(Number), i0 = Math.floor(a / C), i1 = Math.ceil(b / C), j0 = Math.floor((l0 + W) / C), j1 = Math.ceil((l1 + W) / C), free = (i, j) => i >= 0 && j >= 0 && i < N && j < M && !busy[i * M + j]; if (!(a < b && l0 < l1)) throw new Error(`구획이 뒤집혔다: ${kind} ${n}`);
  for (let turn = 0; turn < 5; turn++) { // 가장 큰 네모부터 떼어 낸다
    let best = [0]; const h = new Int32Array(j1 - j0);
    for (let i = i0; i < i1; i++) { for (let j = j0; j < j1; j++) h[j - j0] = free(i, j) ? h[j - j0] + 1 : 0; for (let j = 0; j < h.length; j++) { let m = 1e9; for (let q = j; q < h.length && h[q]; q++) { m = Math.min(m, h[q]); const A = m * (q - j + 1); if (A > best[0] && m * C >= 6 && (q - j + 1) * C >= 4) best = [A, i - m + 1, i + 1, j + j0, q + 1 + j0]; } } }
    if (best[0] * C * C < Math.max(60, turn ? (b - a) * (l1 - l0) * 0.08 : 0)) break; const [, p, q, u, w] = best; for (let i = p; i < q; i++) for (let j = u; j < w; j++) busy[i * M + j] = 3;
    const e = u * C - W >= 0 ? 1 : -1, R4 = [p * C + 0.4, q * C - 0.4, u * C - W + 0.4, w * C - W - 0.4].map((x) => +x.toFixed(1)); if (u * C - W < 0 && w * C - W > 0) continue;
    if ('gac'.includes(kind)) yards.push([...R4, { g: 'bar', a: 'asphalt', c: 'concrete' }[kind]]); else if (kind === 'o') groves.push(R4);
    else { const look = LOOK[kind] ?? crop([a, b, l0, l1], a, l0); out.push([R4[0], R4[1], e > 0 ? R4[2] : -R4[3], +(R4[3] - R4[2]).toFixed(1), e, look]); }
  }
}
const js = (a) => a.map((r) => `[${r.map((x) => (typeof x === 'string' ? `'${x}'` : x)).join(', ')}]`).reduce((t, r, i) => t + (i % 5 ? ' ' : '\n  ') + r + ',', '');
fs.writeFileSync(OUT, `${HEAD}
// scripts/routes/fields.mjs 가 scripts/routes/saejae-fields.txt 로 만든다. 손으로 고치지 말고 표를 고친 뒤 다시 돌린다.
// 구획의 자리는 최근 참고 자료에서 읽었고, 무엇을 심었는지는 9월 위성 영상(Sentinel-2)의 푸르기로 고른 어림이다
type Look = NonNullable<Extract<SideDef, { kind: 'field' }>['look']>;
const PLOTS: [number, number, number, number, 1 | -1, Look, number?][] = [${js(out)}
];
const YARDS: [number, number, number, number, 'bar' | 'asphalt' | 'concrete'][] = [${js(yards)}
];
/** 과수원 [처음, 끝, 옆 거리, 옆 거리] */
const GROVES: [number, number, number, number][] = [${js(groves)}
];
const LANES: ['concrete' | 'soil' | 'asphalt' | 'bar' | 'creek', number, [number, number][], number[]?][] = [${lanes.map((r) => { const p = r.slice(2).map((q) => q.split(',').map(Number)); return `\n  ['${{ w: 'concrete', e: 'soil', r: 'asphalt', h: 'bar', v: 'creek' }[r[0]]}', ${r[1]}, [${p.map((q) => `[${q[0]}, ${q[1]}]`).join(', ')}]${p.some((q) => q.length > 2) ? `, [${p.map((q) => q[2] ?? r[1]).join(', ')}]` : ''}],`; }).join('')}
];
/** 숲을 세우지 않는 자리: 밭과 과수원, 온실 */
export const LAND_CLEAR: [number, number, number, number][] = [${js(bare)}
];
export const LAND_SIDE: SideDef[] = PLOTS.map(([from, to, off, w, side, look, lean]) => ({ kind: 'field', from, to, side, off, w, look, ...(lean ? { lean } : {}) }));
/** 물길은 모래톱 위에, 농로는 흙 마당 위에 놓이게 높이를 나눈다 */
const LIFT = { bar: 0.07, creek: 0.17, concrete: 0.22, soil: 0.22, asphalt: 0.22 };
/** 과수원 나무는 줄 사이 4.8m, 나무 사이 3.1m(참고 자료에서 잰 간격. 키 2.5m 는 어림). 길에서 30m 밖은 길에서 줄이 겹쳐 보이므로 4.4m, 55m 밖은 5.8m 로 성기게 둔다 */
export const LAND_WAYSIDE: WaysideDef[] = [
  ...YARDS.map(([from, to, a, b, mat]): WaysideDef => ({ kind: 'pave', from, to, lat: [a, b], mat })), ...LANES.map(([mat, w, pts, ws]): WaysideDef => ({ kind: 'path', mat, w, pts, up: LIFT[mat], ...(ws ? { ws } : {}) })),
  ...GROVES.flatMap(([from, to, a, b]) => Array.from({ length: Math.max(1, Math.floor((b - a - 2) / 4.8) + 1) }, (_, i): WaysideDef => ({ kind: 'trees', from: from + 1, to, lat: a + 1.8 + i * 4.8, gap: Math.abs(a + 1.8 + i * 4.8) < 30 ? 3.1 : Math.abs(a + 1.8 + i * 4.8) < 55 ? 4.4 : 5.8, size: 2.5, species: 'broad-tree', dense: true }))),
];
`);
console.log(`구획 ${plots.length} → 밭 ${out.length}, 마당 ${yards.length}, 과수원 ${groves.length}, 농로 ${lanes.length}`); const n = {}; for (const r of out) n[r[5]] = (n[r[5]] ?? 0) + 1; console.log(n); await v.close();
