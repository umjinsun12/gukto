import { replaced } from '../core/house-sites';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { DAM_TURN, damBody } from './bukhangang-dambody';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, gable, T, tint } from './geo';
import { canvasTexture } from './textures';

type Part = THREE.BufferGeometry;
type Pt = [number, number];

/** 220번 찻길 건너 층진 바위의 밑선. 64.28km 자리(옆 -5m)에서 동쪽 x, 남쪽 z 로 잰 m */
const CUT: Pt[] = [[-49.5, 13], [-37.5, 9], [-25.5, 3], [-13.5, -4], [-3.5, -12], [4.5, -19.5]];
/** 바위를 깎은 자리의 땅을 바위 면 뒤로 물린다 */
export function cutGround(route: Route, off: number): ((x: number, z: number, y: number) => number) | null {
  if (64276 < off || 64276 > off + route.length) return null; const c = route.offset(64276 - off, -5);
  return (x, z, y) => {
    const X = x - c.x, Z = z - c.z; if (X < -66 || X > 10 || Z < -42 || Z > 14) return y; let best = 1e9, side = 0, end = 0;
    for (let i = 1; i < CUT.length; i++) { const [a, b] = CUT[i - 1], u = CUT[i][0] - a, v = CUT[i][1] - b, L = Math.hypot(u, v), t = clamp(((X - a) * u + (Z - b) * v) / (L * L), 0, 1), d = Math.hypot(X - a - u * t, Z - b - v * t); if (d < best) { best = d; side = (X - a) * v - (Z - b) * u; end = (i - 1 + t) / (CUT.length - 1); } }
    if (side < 0) return best < 4 ? Math.min(y, c.y - 0.05) : y; const tall = 0.25 + 0.75 * Math.sin(Math.min(1, Math.min(end, 1 - end) * 4) * (Math.PI / 2));
    return lerp(Math.min(y, c.y - 1 + best * 0.72 * tall), y, smoothstep(12, 20, best));
  };
}

/** 54~71km 둘레의 건물, 의암댐, 물가 전망 자리. 바닥꼴과 지붕 색은 2026년 12월에 본 참고 자료에서 쟀고, 벽 색은 참고 자료(2015년 8월·2025년 4월)에 보이는 것만 맞췄다.
 *  높이와 안 보이는 벽은 어림이다. 간판의 글은 넣지 않는다 */
export function buildSpots9({ has, V, put, bar, mesh }: SpotKit) {
  /** 처음·끝 거리, 옆 거리 둘(오른쪽 +). 지역 좌표는 x 가 길 쪽(+), z 는 길과 나란하다 */
  const house = (s0: number, s1: number, a: number, b: number, draw: (g: Part[], W: number, L: number) => void, turn = 0, y?: number) => {
    const s = (s0 + s1) / 2, l = (a + b) / 2; if (!has(s)) return; const g: Part[] = [], near = Math.abs(a) < Math.abs(b) ? a : b, o = V(s, l, 0); if (replaced('bukhangang', o.x, o.z)) return; draw(g, Math.abs(b - a), s1 - s0); put(s, l, g, turn + (l < 0 ? Math.PI : 0), y ?? V(s, near, 0, true).y);
  };
  const hole = (g: Part[], W: number, L: number, side: 'r' | 'e', u: number, y: number, w: number, h: number, c = '#3d484d') => {
    if (side === 'r') g.push(box(0.08, h + 0.16, w + 0.16, '#d5d6d1', T(W / 2, y, u)), box(0.12, h, w, c, T(W / 2, y, u)));
    else for (const e of [-1, 1]) g.push(box(w + 0.16, h + 0.16, 0.08, '#d5d6d1', T(u, y, (e * L) / 2)), box(w, h, 0.12, c, T(u, y, (e * L) / 2)));
  };
  const walls = (W: number, L: number, h: number, c: string) => box(W, h + 1.2, L, c, T(0, h / 2 - 0.6, 0));
  const windows = (g: Part[], W: number, L: number, h: number) => { const n = Math.max(1, Math.round(L / 4)), m = Math.max(1, Math.round(W / 5)); for (let y = 1.5; y < h - 0.6; y += 2.9) { for (let i = 0; i < n; i++) hole(g, W, L, 'r', -L / 2 + ((i + 0.5) * L) / n, y, Math.min(1.7, (L / n) * 0.5), 1.15); for (let i = 0; i < m; i++) hole(g, W, L, 'e', -W / 2 + ((i + 0.5) * W) / m, y, 1.3, 1.1); } };
  /** 박공지붕 집. along 이면 용마루가 길과 나란하다 */
  const pitched = (s0: number, s1: number, a: number, b: number, h: number, wall: string, top: string, along = s1 - s0 > Math.abs(b - a), turn = 0) => house(s0, s1, a, b, (g, W, L) => {
    const A = along ? W : L, B = along ? L : W, up = Math.min(1.7, A * 0.15), r = along ? 0 : Math.PI / 2, t = Math.atan2(up, A / 2), k = Math.hypot(up, A / 2) + 0.4, m = T(0, h, 0, r);
    g.push(walls(W, L, h, wall), gable(A, B - 0.1, up, wall, T(0, h - 0.02, 0, r))); for (const e of [-1, 1]) g.push(box(k, 0.14, B + 0.7, top, T((e * (A / 2 + 0.35 * Math.cos(t))) / 2, up / 2 - 0.17 * Math.sin(t) + 0.08, 0, 0, 0, -e * t)).applyMatrix4(m)); windows(g, W, L, h);
  }, turn);
  const flat = (s0: number, s1: number, a: number, b: number, h: number, wall: string, top: string, turn = 0) => house(s0, s1, a, b, (g, W, L) => { g.push(walls(W, L, h, wall), box(W + 0.5, 0.18, L + 0.5, top, T(0, h + 0.09, 0))); windows(g, W, L, h); }, turn);
  /** 비닐집: 둥근 지붕. 뼈대는 겉에 띠로 보인다 */
  const tunnel = (s0: number, s1: number, a: number, b: number, h: number, c = '#d3d8d6') => { const along = s1 - s0 > Math.abs(b - a); house(s0, s1, a, b, (g, W, L) => {
    const A = along ? W : L, B = along ? L : W, r = along ? 0 : Math.PI / 2, n = 10, v = (i: number, k = 0): Pt => { const t = (i / n) * Math.PI; return [Math.cos(t) * (A / 2 + k), Math.pow(Math.sin(t), 0.7) * (h + k)]; };
    const arc = (k: number) => new THREE.Shape(Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(...v(i, k)))), e = new THREE.ExtrudeGeometry(arc(0), { depth: B, bevelEnabled: false }); e.translate(0, 0, -B / 2); g.push(tint(e, c, T(0, 0, 0, r)));
    for (let z = -B / 2; z <= B / 2 + 0.1; z += 2.4) for (let i = 0; i < n; i++) { const [x0, y0] = v(i, 0.03), [x1, y1] = v(i + 1, 0.03); g.push(box(Math.hypot(x1 - x0, y1 - y0), 0.05, 0.05, '#a4a9a8', T((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0))).applyMatrix4(T(0, 0, 0, r))); }
  }); };
  const tent = (s0: number, s1: number, a: number, b: number, h: number, c: string) => house(s0, s1, a, b, (g, W, L) => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.push(cyl(0.05, 0.05, h, 6, '#c9cac6', T((x * (W - 0.4)) / 2, h / 2, (z * (L - 0.4)) / 2))); g.push(cyl(0.1, Math.SQRT1_2, 1.2, 4, c, T(0, h + 0.75, 0, Math.PI / 4)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0).scale(new THREE.Vector3(W, 1, L))), box(W, 0.3, L, c, T(0, h, 0))); });

  // ---- 물가 전망 자리: 바닥과 난간 ----
  const rail = (pts: Pt[], kind: 'lake' | 'deck') => pts.forEach((p, i) => {
    const deck = kind === 'deck', a = V(p[0], p[1], 0), up = (v: THREE.Vector3, h: number) => v.clone().add(new THREE.Vector3(0, h, 0)); if (!has(p[0])) return;
    bar(p[0], deck ? 'cap' : 'post', deck ? 'bar' : 'tube', up(a, -0.35), up(a, deck ? 1.2 : 1.12), deck ? 0.13 : 0.11); const q = pts[i + 1]; if (!q) return; const b = V(q[0], q[1], 0);
    if (deck) for (const h of [0.28, 0.55, 0.82, 1.1]) bar(p[0], 'cap', 'bar', up(a, h), up(b, h), 0.06, 0.1); else { bar(p[0], 'hand', 'tube', up(a, 1.1), up(b, 1.1), 0.08); for (const h of [0.36, 0.72]) bar(p[0], 'sky', 'bar', up(a, h), up(b, h), 0.06, 0.16); }
  });
  /** 반달꼴 자리: 가운데 거리, 길 가장자리의 옆 거리, 반지름 */
  const bay = (s: number, e: number, r: number, c: string, kind: 'lake' | 'deck') => { if (!has(s)) return; rail(Array.from({ length: 9 }, (_, i): Pt => { const t = (i / 8 - 0.5) * Math.PI; return [s + r * Math.sin(t), e + r * Math.cos(t)]; }), kind); put(s, e - 0.4, [cyl(r + 0.15, r + 0.15, 0.24, 28, c, T(0, -0.105, 0))], 0, V(s, e, 0).y - 0.012); };
  const RED = '#9a5348', DARK = '#6a615a';
  bay(59756, 1.86, 4, RED, 'lake'); bay(59913, 1.86, 3.6, RED, 'lake');
  const EDGE = 1.62, BAYS: [number, number][] = [[69339, 4.4], [69666, 4.3], [69918, 4.4], [70049, 4.4]], SQUARES: [number, number, number][] = [[69170, 69181, 5], [69791, 69801, 4.5]];
  for (const [s, r] of BAYS) bay(s, EDGE, r, DARK, 'deck');
  for (const [a, b, d] of SQUARES) { rail([[a, EDGE], [a, EDGE + d / 2], [a, EDGE + d], [(a * 2 + b) / 3, EDGE + d], [(a + b * 2) / 3, EDGE + d], [b, EDGE + d], [b, EDGE + d / 2], [b, EDGE]], 'deck'); const s = (a + b) / 2; if (has(s)) put(s, EDGE + d / 2 - 0.2, [box(d + 0.4, 0.24, b - a + 0.2, DARK, T(0, -0.12, 0))], 0, V(s, EDGE, 0).y - 0.012); }
  // 237~240번 데크의 검은 나무 난간. 전망 자리와 왼쪽 계단 어귀(68722, 69478m)에서 끊긴다
  const gaps = [...BAYS.map(([s, r]): Pt => [s - r, s + r]), ...SQUARES.map(([a, b]): Pt => [a, b])].sort((p, q) => p[0] - q[0]), run = (a: number, b: number, l: number) => { const n = Math.max(1, Math.round((b - a) / 2.4)); rail(Array.from({ length: n + 1 }, (_, i): Pt => [a + ((b - a) * i) / n, l]), 'deck'); };
  let at = 69092; for (const [a, b] of [...gaps, [70192, 0] as Pt]) { run(at, a, EDGE); at = b; }
  run(69092, 69317, -EDGE); run(69319.4, 70073, -EDGE); run(70075.4, 70192, -EDGE);

  // ---- 의암댐(202~203번 오른쪽): 길 옆 마당과 초록 지붕 집 ----
  if (has(59170)) {
    const g: Part[] = [], at_ = (u: number, z: number, y: number) => T(-u, y, z); // u 는 강 건너 쪽으로 간 거리
    // 길 옆 댐 마당의 콘크리트 바닥
    g.push(box(13, 1.9, 22.3, '#aaa69c', at_(3.6, 0.65, -0.57)));
    put(59170, 5, damBody(), DAM_TURN, V(59170, 0, 0).y - 0.3); // 몸체는 bukhangang-dambody.ts
    put(59170, 5, g, 0.1, V(59170, 0, 0).y - 0.3);
  }
  if (has(59162)) { house(59159, 59164.4, 2.8, 6.6, (g, W, L) => { g.push(walls(W, L, 2.6, '#cfd0ca'), box(W + 0.5, 0.2, L + 0.5, '#4f8f6d', T(0, 2.7, 0))); hole(g, W, L, 'r', -1, 1.5, 1.1, 1); hole(g, W, L, 'e', 0, 1.5, 1.1, 1); }, 0, V(59161, 0, 0).y); put(59160, 6, [box(8.6, 0.5, 11, '#b8b4aa', T(0, -0.3, 0))], 0, V(59160, 0, 0).y); }

  // ---- 203번: 댐 앞마당과 물가를 막은 은빛 철망. 아래위 두 칸이고 머리가 두 갈래로 벌어져 가시철사 고리를 받친다(2015년 8월·2025년 4월 참고 자료에서 잰 높이) ----
  for (let s = 59147.6, i = 0; s < 59204; s += 2.4, i++) if (has(s) && has(s + 2.4)) {
    const l = 1.95, H = 3.6, up = (q: number, h: number, o = 0) => V(q, l + o, h), last = s + 2.4 >= 59204, open = i === 4 || i === 5; // 가운데 두 칸은 댐으로 드나드는 문
    for (const q of last ? [s, s + 2.4] : [s]) { bar(s, 'silver', 'tube', up(q, -0.2), up(q, H), 0.09); for (const o of [0.42, -0.34]) bar(s, 'silver', 'tube', up(q, H - 0.02), up(q, H + 0.5, o), 0.06); }
    if (s > 59180) bar(s, 'curb', 'bar', up(s, -2.55, -0.1), up(s + 2.4, -2.55, -0.1), 0.95, 5); // 물 위로 바로 선 옹벽
    for (const h of open ? [0.1, 1.66, 2.75] : [0.22, 1.84, 2, H - 0.05]) bar(s, 'silver', 'tube', up(s, h), up(s + 2.4, h), 0.05); for (const u of [0.1, 2.3]) bar(s, 'silver', 'tube', up(s + u, 0.2), up(s + u, open ? 2.75 : H - 0.05), 0.045);
    if (!open) { bar(s, 'curb', 'bar', up(s, 0.02), up(s + 2.4, 0.02), 0.24, 0.3); for (const [h, o] of [[H + 0.26, 0.22], [H + 0.48, 0.4], [H + 0.26, -0.18], [H + 0.48, -0.32]]) bar(s, 'silver', 'tube', up(s, h, o), up(s + 2.4, h, o), 0.012); const c = (k: number) => up(s + (k * 2.4) / 16, H + 0.36 + 0.24 * Math.sin((k * Math.PI) / 2.6), 0.04 + 0.24 * Math.cos((k * Math.PI) / 2.6)); for (let k = 0; k < 16; k++) bar(s, 'knit', 'tube', c(k), c(k + 1), 0.012); }
    const top = open ? 2.75 : H - 0.05, T0 = 0.2; for (let k = T0 - 2.4; k < top; k += 0.2) for (const m of [1, -1]) { const a = Math.max(T0, k), b = Math.min(top, k + 2.4), x = (u: number) => (m > 0 ? u : 2.4 - u); if (b - a > 0.05) bar(s, 'knit', 'tube', up(s + x(a - k), a), up(s + x(b - k), b), 0.009); }
  }

  // ---- 의암댐 위의 다리(59.32~59.34km 오른쪽): 상판 꼴은 참고 자료(59.30km 에서 오른쪽 110m 자리를 가운데로 동쪽 x, 남쪽 z), 두께와 교각, 난간은 어림 ----
  if (has(59316)) {
    const c = V(59296, 110, 0), top = V(59326, 1.5, 0).y - 0.03, south: Pt[] = [[-105.6, -14], [-101, -21], [-95, -27], [-89, -32], [-82, -35.6], [120, -46.4], [147, -48]], north: Pt[] = [[-105.6, -42.6], [120, -54.6], [128, -57.4], [136, -64.5], [142, -77], [147, -77]];
    const flat_ = (pts: Pt[], y: number, m: THREE.Material) => { const v = pts.map(([x, z]) => new THREE.Vector2(x, z)), pos: number[] = []; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [p, q, r] = t.map((i) => v[i]); const cw = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; for (const w of cw ? [p, r, q] : [p, q, r]) pos.push(c.x + w.x, y, c.z + w.y); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return mesh(g, m); };
    const all = [...south, ...[...north].reverse()], std = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide }); flat_(all, top, std('#77787a')).userData.floor = true; flat_(all, top - 1.5, std('#8f8d85'));
    const pos: number[] = []; all.forEach(([x, z], i) => { const [a, b] = all[(i + 1) % all.length]; if (i === all.length - 1) return; for (const [X, Y, Z] of [[x, 0.25, z], [a, 0.25, b], [a, -1.5, b], [x, 0.25, z], [a, -1.5, b], [x, -1.5, z]]) pos.push(c.x + X, top + Y, c.z + Z); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); mesh(g, std('#a9a79e'), true);
    const at3 = (x: number, z: number, h: number) => new THREE.Vector3(c.x + x, top + h, c.z + z);
    for (const line of [south, north]) for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [d, e] = line[i], n = Math.max(1, Math.round(Math.hypot(d - a, e - b) / 2.5)); for (let k = 0; k < n; k++) { const x0 = lerp(a, d, k / n), z0 = lerp(b, e, k / n), x1 = lerp(a, d, (k + 1) / n), z1 = lerp(b, e, (k + 1) / n); bar(59316, 'steel', 'tube', at3(x0, z0, 0), at3(x0, z0, 1.15), 0.08); for (const h of [0.5, 0.8, 1.12]) bar(59316, 'steel', 'tube', at3(x0, z0, h), at3(x1, z1, h), 0.06); } }
    const yellow = std('#c79a35'), pale = std('#d6d4cb'), stripe = (x0: number, z0: number, x1: number, z1: number, w: number, m: THREE.Material) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / L) * (w / 2), nz = ((x1 - x0) / L) * (w / 2); flat_([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], top + 0.015, m); };
    stripe(-100, -38.4, 120, -50.4, 0.15, yellow); stripe(-82, -36.4, 120, -47.2, 0.13, pale); stripe(-104, -41.8, 120, -53.8, 0.13, pale); stripe(-104, -36, -82, -36.4, 0.13, pale);
    const parts: Part[] = []; for (let i = 0; i < 7; i++) { const x = -73 + i * 32, z = -39.8 - (x + 82) * 0.0534; parts.push(box(1.8, 9, 7.4, '#8f8c82', T(x, -6, z)), box(2.4, 1, 9, '#9a978d', T(x, -2, z))); } const y0 = V(59296, 110, 0); if (parts.length) { const m = new THREE.Matrix4().makeTranslation(y0.x, top, y0.z); const gs = parts.map((p) => p.applyMatrix4(m)); for (const p of gs) mesh(p, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); }
  }

  // ---- 215번: 층층이 물러나는 콘크리트 옹벽(62.738~62.84km). 다섯 단과 높이는 참고 자료로 본 어림 ----
  for (let s = 62738; s < 62836; s += 7) { const m = s + 3.5; if (!has(m)) continue; const g: Part[] = [], y = V(m, -10.8, 0).y; for (let i = 0; i < 5; i++) { const a = s === 62738 ? i * 1.3 : 0, w = 7.6 - i * 1.15; if (7 - a > 0.5) g.push(box(w, 2.02, 7.02 - a, ['#beb5a0', '#b7ae99', '#c2b9a5'][(i + Math.round(s / 7)) % 3], T(-w / 2 - i * 1.15, i * 2 + 0.8, a / 2)), box(w, 0.1, 7.02 - a, '#d2cbbb', T(-w / 2 - i * 1.15 + 0.03, i * 2 + 1.84, a / 2)), box(0.05, 2, 0.05, '#8f8776', T(-i * 1.15 + 0.01, i * 2 + 0.8, -3.5 + a))); } put(m, -11.2, g, Math.PI, y); }

  // ---- 220번: 찻길 건너의 층진 바위 깎은 자리(참고 자료의 64.2~64.3km). 64.28km 자리에서 동쪽 x, 남쪽 z 로 잰 m. 높이는 어림 ----
  if (has(64276)) {
    const c = V(64276, -5, 0), foot = CUT, prof: Pt[] = [[-0.4, -1], [0.2, 1.4], [0.7, 3.2], [2.9, 3.5], [3.3, 5.2], [3.7, 6.6], [6, 6.9], [6.5, 8.4], [7, 9.8], [9.6, 10.3], [10.2, 11.8], [14, 12.6]], n = 110, r = rng(220);
    const at2 = (f: number): Pt => { const u = f * (foot.length - 1), i = Math.min(foot.length - 2, Math.floor(u)), k = u - i; return [foot[i][0] + (foot[i + 1][0] - foot[i][0]) * k, foot[i][1] + (foot[i + 1][1] - foot[i][1]) * k]; };
    const fine = prof.flatMap((p, i): Pt[] => (i ? [1, 2, 3].map((k): Pt => [lerp(prof[i - 1][0], p[0], k / 3), lerp(prof[i - 1][1], p[1], k / 3)]) : [p])), m = fine.length, pos: number[] = [], col: number[] = [], idx: number[] = [], q = new THREE.Color(), tone = ['#a9986f', '#8f7f5c', '#b9a981', '#7d7156'].map((c) => new THREE.Color(c)), moss = new THREE.Color('#66743a');
    for (let i = 0; i <= n; i++) { const f = i / n, p = at2(f), a = at2(Math.max(0, f - 0.03)), b = at2(Math.min(1, f + 0.03)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, tall = 0.25 + 0.75 * Math.sin(Math.min(1, Math.min(f, 1 - f) * 4) * (Math.PI / 2)), wave = Math.sin(f * 41) * 0.35 + Math.sin(f * 97 + 1) * 0.2;
      for (let j = 0; j < m; j++) { const [o, h] = fine[j], e = j ? 1 : 0, w = o * (0.7 + tall * 0.3) + e * (wave * Math.sin(j * 1.7 + f * 9) + (r() - 0.5) * 0.32), flat = j > 5 && h - fine[j - 1][1] < 0.18; pos.push(c.x + p[0] + nx * w, c.y + h * tall + e * (r() - 0.5) * 0.2, c.z + p[1] + nz * w); q.copy(tone[Math.floor(j / 2 + f * 13) % 4]).lerp(tone[Math.floor(r() * 4)], 0.45); if (flat) q.lerp(moss, 0.75); else if (r() < 0.12) q.multiplyScalar(0.72); col.push(q.r, q.g, q.b); if (i < n && j < m - 1) { const k = i * m + j; idx.push(k, k + m, k + m + 1, k, k + m + 1, k + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), true);
  }

  // ---- 206번: 제한 빠르기 30 표지 ----
  if (has(60075)) { const y = V(60075, 2.3, 0).y; put(60075, 2.3, [cyl(0.035, 0.035, 2.9, 8, '#b5b9b9', T(0, 1.35, 0))], 0, y); const m = mesh(new THREE.CircleGeometry(0.36, 28), new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTexture(128, 128, (g) => { g.fillStyle = '#c62f2b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(64, 64, 47, 0, 7); g.fill(); g.fillStyle = '#1e1e1e'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('30', 64, 67); }) })), p = V(60074.95, 2.3, 2.55), b = V(60073, 2.3, 2.55); m.matrixAutoUpdate = true; m.position.copy(p); m.lookAt(b); /* 뒤에서는 숫자가 비치지 않는 민판 */ m.add(new THREE.Mesh(new THREE.CircleGeometry(0.36, 28).rotateY(Math.PI).translate(0, 0, -0.01), new THREE.MeshStandardMaterial({ color: '#8f9496', roughness: 0.7 }))); }

  // ---- 219번 마을 둘레(62.2~63.5km) ----
  pitched(62340, 62349, 1.9, 5, 2.4, '#c9cbc6', '#4d7fae'); pitched(62351, 62356, 2.2, 5.6, 2.4, '#a9aca8', '#4a4e52'); pitched(62317, 62322, -40, -32, 3, '#c9c5b6', '#4b82b5'); flat(62322.4, 62328, -43, -31, 3.2, '#cfd3cd', '#5fa79c'); flat(62318.6, 62324, -30, -25, 2.8, '#dcddd8', '#e4e5e1'); flat(62324.6, 62329, -28, -20.6, 2.8, '#d8d9d4', '#e6e7e3');
  // ---- 자전거길에서 벌어진 찻길 토막(60.65km, 64.20~64.26km). s 자리에서 동쪽 x, 남쪽 z 로 잰 가운데 줄 ----
  const lane = (s: number, pts: Pt[], w: number) => { if (!has(s)) return; const c = V(s, 0, 0), curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(c.x + x, c.y, c.z + z))), n = Math.ceil(curve.getLength() / 2), part = (l: number, k: number, y: number, m: THREE.Material) => { const pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); for (const e of [l - k / 2, l + k / 2]) pos.push(p.x - t.z * e, p.y + y, p.z + t.x * e); if (i < n) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return mesh(g, m); }, skin = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide });
    part(0, w, -0.015, skin('#6b6a67')).userData.floor = true; part(0, 0.15, 0.004, skin('#cfa22a')); for (const e of [-1, 1]) part(e * (w / 2 - 0.45), 0.14, 0.004, skin('#cfcdc6')); };
  lane(60667, [[-1, 21], [-7.5, 11], [-15, 1.2], [-18, -3.8]], 7.4); lane(64196, [[-12, -7.6], [-7, -10], [3, -12.6], [15, -15.5], [26, -19.6], [35, -26], [38, -29]], 7);
  // ---- 57.88~57.91km 왼쪽 밭의 흰 비닐 이랑 다섯 줄 ----
  for (let i = 0; i < 5; i++) tunnel(57879 + i * 0.4, 57903 - i * 0.5, -34 + i * 1.9, -32.5 + i * 1.9, 0.9, '#dfe2e0');
  // ---- 60.33~60.41km 왼쪽 숲 안의 주황 지붕 집들. 벽과 높이는 어림 ----
  pitched(60399, 60407, -45, -32, 3, '#d2cbbb', '#c2602f'); pitched(60373, 60392, -51, -38, 3.4, '#b9ad9c', '#6a5146'); pitched(60337, 60352, -52, -38, 3.2, '#d6cfbf', '#c2602f'); pitched(60322, 60328, -37, -30, 2.8, '#cfc9ba', '#c46a3a');
  // ---- 60.60~60.67km 왼쪽 가게와 집들. 벽과 높이는 어림 ----
  flat(60596, 60608, -31, -20, 3.4, '#cfd2cb', '#4f9a86'); pitched(60609, 60619, -37, -31, 3, '#c4c1b6', '#8b9192'); flat(60619, 60627, -46, -40, 2.8, '#dcddd8', '#e6e7e3'); flat(60630, 60639, -49, -44, 2.8, '#dcddd8', '#e6e7e3'); pitched(60642, 60646, -28, -21, 2.8, '#b9ad9c', '#7a5a4a');
  if (has(60667)) { // 다리 어귀 건너편. 60.667km 에서 동쪽 x, 남쪽 z 로 잰 m
    const c = V(60667, 0, 0), g: Part[] = [], shop = (x: number, z: number, w: number, d: number, h: number, wall: string, top: string, turn: number) => { const m = T(x, 0, z, turn), q: Part[] = [box(w, h + 2, d, wall, T(0, h / 2 - 1, 0)), box(w + 0.5, 0.2, d + 0.5, top, T(0, h + 0.1, 0))]; windows(q, w, d, h); for (const p of q) g.push(p.applyMatrix4(m)); };
    shop(-50, 20.5, 20, 11, 6.6, '#d5d3ca', '#dfe2e2', -0.06); shop(-31.5, 19.5, 15, 9, 3.2, '#c3c5bd', '#7f9a98', -0.12); shop(-53, -25, 14, 15, 6.2, '#b7b2a6', '#4d5357', 0.3); shop(-54, 9.6, 10, 4.6, 3, '#cfd0ca', '#3f7fc0', -0.06);
    const m4 = new THREE.Matrix4().makeTranslation(c.x, c.y - 0.1, c.z), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); for (const p of g) mesh(p.applyMatrix4(m4), mat, true);
  }
  // ---- 62.25~62.32km 물 위의 나루 건물과 파란 뜬 마루. 바닥꼴과 지붕 색은 참고 자료, 벽과 높이는 어림 ----
  if (has(62271) && has(62296)) {
    const y = V(62271, 26, 0).y - 1.9, float = (s0: number, s1: number, a: number, b: number, draw: (g: Part[], W: number, L: number) => void, turn = 0) => house(s0, s1, a, b, draw, turn, y);
    float(62259, 62283, 24, 39.6, (g, W, L) => { g.push(box(W, 0.5, L, '#8d8a80', T(0, 0.1, 0))); }, 0.05);
    float(62260.6, 62282, 25, 38.6, (g, W, L) => { const h = 3.6; g.push(box(W - 1.4, h, L - 1.4, '#8b7a68', T(0, h / 2 + 0.3, 0)), box(W / 2 + 0.4, 0.16, L + 0.6, '#3f4145', T(W / 4, h + 0.95, 0, 0, 0, -0.18)), box(W / 2 + 0.4, 0.16, L + 0.6, '#8d857b', T(-W / 4, h + 0.95, 0, 0, 0, 0.18))); windows(g, W - 1.4, L - 1.4, h); }, 0.05);
    float(62252.6, 62259.4, 29, 35.4, (g, W, L) => { g.push(box(W, 0.4, L, '#8d8a80', T(0, 0.1, 0)), box(W - 0.8, 2.5, L - 0.8, '#a5a096', T(0, 1.5, 0)), box(W, 0.14, L, '#4a4c50', T(0, 2.85, 0))); });
    float(62281, 62293, 33, 42, (g, W, L) => { g.push(box(W, 0.4, L, '#2f62c0', T(0, 0.1, 0))); }); float(62293, 62310, 34, 37.4, (g, W, L) => { g.push(box(W, 0.4, L, '#2f62c0', T(0, 0.1, 0))); }); float(62306.4, 62310, 31, 38, (g, W, L) => { g.push(box(W, 0.38, L, '#2f62c0', T(0, 0.1, 0))); });
    for (const [s, l] of [[62284, 37], [62289.6, 37.4], [62283.4, 43.4], [62289, 43.2]]) float(s - 2.6, s + 2.6, l - 1, l + 1, (g, W, L) => { g.push(box(W, 0.8, L * 0.8, '#dcdedb', T(0, 0.5, -L * 0.08)), cyl(0.02, W * 0.7, L * 0.24, 4, '#dcdedb', T(0, 0.5, L * 0.42, 0, Math.PI / 2, 0)), box(W * 0.8, 0.5, 1.2, '#5b7486', T(0, 1.1, 0))); });
    for (const [s, a, b] of [[62260, 14, 25], [62274, 17, 25]]) { const p = V(s, a, 0.05, true), q = V(s, b, 0); q.y = y + 0.35; bar(s, 'steel', 'bar', p, q, 1.3, 0.1); }
  }
  // ---- 63.273~63.348km: 낙석을 막는 피암터널(이름은 지도, 자리와 흙 덮인 지붕은 참고 자료). 물가 쪽이 기둥으로 트인 꼴과 높이는 어림 ----
  if (has(63273) && has(63348)) {
    // 굽은 노선의 잔떨림을 고르게 한 마디를 이어 놓는다
    const joint = Array.from({ length: 16 }, (_, i) => { const p = new THREE.Vector3(); for (let k = -12; k <= 12; k += 2) p.add(V(63273 + i * 5 + k, -8.9, 0)); return p.multiplyScalar(1 / 13); }), r = rng(77), c = '#959a9c', all: Part[] = [];
    for (let s = 1; s < joint.length; s++) { const a = joint[s - 1], b = joint[s], L = a.distanceTo(b) + 0.06, g: Part[] = [box(10.6, 0.7, L, c, T(0, 5.35, 0)), box(0.5, 1.1, L, '#b0ab9f', T(-5.3, 5.6, 0)), box(0.6, 6.6, L, '#8f8a7f', T(5, 2.2, 0)), box(0.7, 6, 0.8, c, T(-5, 2.2, 0)), box(0.35, 0.85, L, '#aaa599', T(-5.05, 0.35, 0)), box(10.2, 0.5, L, '#59642f', T(0.2, 5.9, 0))];
      for (let i = 0; i < 9; i++) g.push(tint(new THREE.IcosahedronGeometry(0.5 + r() * 0.7, 1), ['#4f5f2a', '#5d6d31', '#435325'][Math.floor(r() * 3)], T(-4.6 + r() * 9, 6.2, (r() - 0.5) * 5, r() * 6, 0, 0, 1.3, 0.7, 1.2)));
      const m = T((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z)); for (const p of g) all.push(p.applyMatrix4(m)); }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); mesh(mergeGeometries(all.map((p) => { const q = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q; })), mat, true);
  }
  tent(62381, 62385, -20, -17, 2.3, '#4c7fb4');
  // ---- 220번 앞뒤와 223번 마을(63.75~64.26km) ----
  flat(63808, 63819, 17, 19.6, 2.6, '#dddeda', '#e6e7e3'); pitched(63803, 63807, 21, 25, 2.6, '#c6bfb2', '#8f4336'); pitched(63843, 63847, 9, 14, 2.6, '#c9cfd0', '#7db4d2'); pitched(63852, 63871, -29, -18, 3.2, '#c4c1b6', '#84898b'); flat(63893, 63902, 21, 24, 2.7, '#d8d9d4', '#e4e5e1'); flat(63863, 63870, 26, 28, 2.5, '#d8d9d4', '#d3d8d2'); pitched(63936, 63941, -21, -13, 2.9, '#cbb9a6', '#8f4638'); pitched(63946, 63960, -30, -21, 3.4, '#cfcabd', '#4b80b4');
  flat(64012, 64020, 8, 13, 2.7, '#c9d0cb', '#57a192'); pitched(64029, 64040, 14, 32, 3.8, '#cfc6b6', '#94473a'); flat(64020, 64029, 18, 32, 3.2, '#cbbfa8', '#c9b896'); flat(64052, 64069, 17, 31, 4.4, '#cfd0cb', '#c9cbc7'); pitched(64006, 64022, -28, -21, 3.2, '#d6ceb8', '#d4c9ac', true, 0.45); pitched(64046, 64055, -29, -17, 3.4, '#b9b5aa', '#4d5052');
  tent(64211, 64218, -14.5, -10, 2.5, '#e8e9e5'); tent(64220, 64228, -19, -14.5, 2.5, '#e8e9e5'); tent(64230, 64239, -19, -14.5, 2.5, '#e8e9e5'); tent(64247, 64253, -14.5, -9, 2.5, '#e8e9e5');
  // ---- 224번(65.07~65.35km) ----
  pitched(65129, 65134, -28, -18, 3, '#c9c2b4', '#8f4437'); pitched(65134.6, 65147, -28, -18, 3.4, '#c8c9c4', '#8b9092'); flat(65066, 65093, 9, 18, 3.8, '#dcddd8', '#e6e7e3'); flat(65096, 65102, 9, 17, 3, '#cdc0a6', '#cbbb9b'); flat(65104, 65110, 7.4, 13, 2.8, '#dcddd8', '#e4e5e1'); flat(65111, 65117, 14, 22, 3, '#dcddd8', '#e4e5e1'); pitched(65167, 65186, 15, 28, 4.6, '#b9bcba', '#8d9294'); flat(65201, 65206, 18, 24, 2.8, '#c9cac5', '#a8aba8'); tunnel(65336, 65346, -30, -15, 2.8);
  // ---- 225번 왼쪽의 크림색 2층 건물(운동장 옆)과 앞의 작은 창고. 바닥꼴은 참고 자료 ----
  house(65717, 65756.5, -29, -22.4, (g, W, L) => {
    const c = '#ddd5bd', h = 6.4; g.push(walls(W, L, h, c), box(W + 0.7, 0.5, L + 0.7, '#e4dfcd', T(0, h + 0.2, 0)), box(0.3, 0.35, L, '#b98662', T(W / 2 + 0.1, h - 0.7, 0)));
    for (let i = 0; i < 9; i++) { const u = -L / 2 + ((i + 0.5) * L) / 9; hole(g, W, L, 'r', u, 4.7, 2.6, 1.1); if (i % 3 !== 1) hole(g, W, L, 'r', u, 1.6, 2, 1.4); } hole(g, W, L, 'e', 0, 4.7, 2.8, 1.1); hole(g, W, L, 'e', 0, 1.6, 2, 1.4); g.push(box(0.1, 0.06, L, '#9aa0a0', T(W / 2 + 0.2, h + 1.2, 0))); for (let u = -L / 2; u <= L / 2; u += 2.2) g.push(box(0.06, 0.8, 0.06, '#9aa0a0', T(W / 2 + 0.2, h + 0.8, u)));
  }, -0.06);
  flat(65735, 65741, -21.4, -18, 2.6, '#d9d9d3', '#e2e2dc');
  // ---- 230번 마을 어귀(67.21~67.26km) ----
  pitched(67197, 67204, -37, -22, 2.8, '#dfe0da', '#7c8082', false, 0.35); pitched(67204.6, 67208.6, -33, -24, 2.6, '#cfc8b8', '#b9a98e', false, 0.35);
  pitched(67209.4, 67212.4, -22, -16, 2.6, '#cfcfc9', '#7f878b', false); flat(67213, 67216, -16, -11.4, 2.5, '#d6d7d2', '#e4e5e1'); flat(67215.6, 67218.4, -8.2, -4.8, 2.4, '#c9cac5', '#b9bab4'); pitched(67241, 67254, -23, -18, 2.9, '#b3aa9c', '#3f4147', true, 0.22); tent(67257, 67260.4, 11.8, 15.8, 2.3, '#5a93c8');
  // ---- 235~236번 둑 아래 집들과 243~244번 마을 ----
  house(68671, 68688, -15, -9, (g, W, L) => { g.push(walls(W, L, 2.9, '#cdb9a8'), box(W + 0.6, 0.5, L + 0.6, '#6f4a3c', T(0, 3.05, 0)), box(W + 0.2, 0.12, L + 0.2, '#c9cac5', T(0, 3.34, 0))); windows(g, W, L, 2.9); });
  pitched(68843, 68854, -16, -11, 3, '#bdb8ac', '#4b4e51'); pitched(68860, 68878, -20, -13, 3.2, '#c4c1b6', '#8a8f91'); tunnel(68886, 68921, -20, -14, 2.7, '#3c3f41');
  pitched(70645, 70652, -13, -9.5, 2.7, '#c9c6bb', '#4a7fb2'); pitched(70658, 70664, -12, -4.4, 2.7, '#b8b3a7', '#4c4f52'); flat(70663.6, 70668, -8.5, -5, 2.5, '#d9dad5', '#e2e3df'); pitched(70669, 70678, -8, -3.6, 2.7, '#b4ada0', '#4b4e51'); pitched(70883, 70891, -20, -12, 3, '#bcb6a9', '#4a4d50'); flat(70966, 70974, -17, -11, 2.8, '#d9dad5', '#e2e3df'); pitched(70998, 71009.6, -19, -8, 3.2, '#bdb9ae', '#53575a'); pitched(71010, 71018, -18, -10, 3, '#c9cfd0', '#7fb2ce');
  tunnel(71053, 71079, -10, -3.8, 3.1, '#cfd5d4'); pitched(71096, 71104, -12, -8, 2.7, '#c9b9a4', '#b9683d');

  // ---- 231·234번 태양광 가로등, 232번 긴 나무 의자와 흰 표지석 ----
  for (const [s, l] of [[67513, -2.2], [68434, -2.1], [70156, -2.4]]) if (has(s)) put(s, l, [cyl(0.06, 0.09, 4.6, 10, '#4b5257', T(0, 2.3, 0)), box(0.28, 0.62, 0.24, '#4b5257', T(0.14, 0.95, 0)), box(1.3, 0.05, 0.9, '#28344a', T(0.25, 4.75, 0, 0, 0.5, 0.35)), box(0.9, 0.05, 0.05, '#4b5257', T(-0.45, 3.95, 0, 0, 0, -0.25)), cyl(0.16, 0.22, 0.12, 12, '#7d8488', T(-0.98, 4.05, 0))]);
  // 66.34~66.42km 왼쪽: 태양광 판 둘과 바람개비를 인 가로등, 등받이 의자와 나무 탁자(2015년 8월 참고 자료). 지금도 있는지는 확인하지 못했고 크기와 자리는 어림
  for (const [s, l] of [[66352, -2.35], [66410, -2.6]]) if (has(s)) { const c = '#5f676b', w = '#e6e8e6'; put(s, l, [cyl(0.17, 0.2, 0.12, 14, '#8a8f90', T(0, 0.05, 0)), cyl(0.065, 0.085, 5, 12, c, T(0, 2.5, 0)), box(0.26, 0.72, 0.26, '#6f777a', T(0.27, 0.62, 0)), ...[-0.42, 0.42].flatMap((z) => [box(0.6, 0.035, 0.74, '#2b3a55', T(0, 5.02, z, 0, 0, 0.42)), box(0.64, 0.02, 0.78, '#c9cdce', T(0, 4.995, z, 0, 0, 0.42))]), box(0.05, 0.05, 1.1, c, T(0, 4.85, 0)), cyl(0.03, 0.04, 0.5, 8, w, T(0, 5.3, 0)), ...[0, 1, 2].map((k) => { const a = (k * Math.PI * 2) / 3; return box(0.03, 0.95, 0.24, w, T(Math.sin(a) * 0.2, 5.95, Math.cos(a) * 0.2, a, 0, 0.18)); }), box(1.1, 0.06, 0.06, c, T(-0.55, 4.05, 0, 0, 0, -0.2)), box(0.46, 0.09, 0.2, '#7d8488', T(-1.25, 4.2, 0)), box(0.36, 0.02, 0.15, '#dcdcd2', T(-1.25, 4.15, 0))]); }
  for (const [s, l, r] of [[66363, -11, -1.1], [66398.5, -8, -0.87]]) if (has(s)) put(s, l, [...[-0.17, 0, 0.17].map((x) => box(0.14, 0.045, 1.5, '#a9783f', T(x, 0.43, 0))), ...[0.58, 0.72, 0.86].map((y, k) => box(0.035, 0.11, 1.5, '#a9783f', T(0.27 + k * 0.03, y, 0))), ...[-0.6, 0.6].flatMap((z) => [box(0.5, 0.05, 0.06, '#2c2c2b', T(0, 0.39, z)), box(0.05, 0.42, 0.06, '#2c2c2b', T(-0.2, 0.2, z)), box(0.05, 0.92, 0.06, '#2c2c2b', T(0.25, 0.46, z))])], r);
  if (has(66397)) put(66397, -5.4, [box(0.75, 0.06, 1.8, '#54382e', T(0, 0.7, 0)), ...[-0.3, 0.3].flatMap((x) => [-0.8, 0.8].map((z) => box(0.08, 0.7, 0.08, '#4a3129', T(x, 0.35, z)))), box(0.06, 0.06, 1.6, '#4a3129', T(0, 0.15, 0))]);
  if (has(67809)) put(67809, -2.6, [box(0.42, 0.07, 3.6, '#7d5a45', T(0, 0.45, 0)), ...[-1.4, 0, 1.4].map((z) => box(0.36, 0.42, 0.08, '#5c6062', T(0, 0.21, z)))]);
  if (has(67822)) put(67822, -2.7, [cyl(0.24, 0.34, 2.3, 7, '#cfcdc4', T(0, 1.1, 0, 0, 0, 0, 1, 1, 0.6)), box(0.9, 0.2, 0.8, '#a19e95', T(0, 0.08, 0))]);
}
