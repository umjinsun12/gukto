import * as THREE from 'three';
import { BRIDGE, NORTH, ROUND, SHOPS } from '../core/bukhangang-halls';
import { OVERPASS } from '../sections/bukhangang.cross';
import type { Route } from '../core/route';
import { box, merge, T, tint } from './geo';

type Pt = [number, number];
type Part = THREE.BufferGeometry;

/** 66.4km 전시관 두 채와 53.4·60.2·67.4km 의 가게들. 바닥꼴과 지붕 색은 참고 자료(2026-12), 물가 쪽 벽과 높이의 비는 2015년 8월(가게는 2025년 4월) 참고 자료에서 보이는 대로다.
 *  높이는 참고 자료의 눈높이에서 푼 어림이고, 참고 자료에 안 보이는 벽은 창 없이 둔다. 벽의 그림, 간판, 글은 넣지 않는다 */
export function buildHalls(route: Route, height: (x: number, z: number) => number, mesh: (g: THREE.BufferGeometry, cast: boolean) => THREE.Mesh) {
  const { x: X, z: Z, a: RA, b: RB } = ROUND.drum;
  const quads = (pos: number[], color: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return tint(g, color); };
  /** 이어진 벽 띠. 위에서 보아 p 의 왼쪽이 바깥이 되도록 flip 으로 맞추고, out 만큼 내민다 */
  const strip = (g: Part[], p: Pt[], y0: number, y1: number, color: string, out = 0, flip = 1) => {
    const n = p.map((_, i): Pt => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [((b[1] - a[1]) / L) * -flip * out, ((b[0] - a[0]) / L) * flip * out]; }), pos: number[] = [];
    for (let i = 1; i < p.length; i++) { const [a, b] = [i - 1, i].map((k) => [p[k][0] + n[k][0], p[k][1] + n[k][1]]), v = [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]] as [number[], number][]; for (const [q, y] of flip > 0 ? v : [v[0], v[2], v[1], v[3], v[5], v[4]]) pos.push(q[0], y, q[1]); }
    g.push(quads(pos, color));
  };
  /** 바닥꼴을 세운 덩이: 벽과 평지붕, 지붕 가의 턱 */
  const block = (g: Part[], poly: Pt[], y0: number, y1: number, wall: string, roof: string, rim = 0.5) => {
    const v = poly.map((q) => new THREE.Vector2(...q)), p = THREE.ShapeUtils.area(v) > 0 ? [...poly].reverse() : poly, w = p.map((q) => new THREE.Vector2(...q)), ring = [...p, p[0]], pos: number[] = [];
    for (let i = 1; i < ring.length; i++) strip(g, [ring[i - 1], ring[i]], y0, y1 + rim, wall, 0, 1);
    for (let i = 1; rim && i < ring.length; i++) strip(g, [ring[i - 1], ring[i]], y1, y1 + rim, wall, 0, -1);
    for (const t of THREE.ShapeUtils.triangulateShape(w, [])) { const q = t.map((i) => w[i]), s = (q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x); for (const k of s > 0 ? [q[0], q[2], q[1]] : q) pos.push(k.x, y1, k.y); }
    g.push(quads(pos, roof));
  };
  /** 벽을 따라 고르게 놓는 상자: 창, 창살, 기둥. t 는 벽 길이의 비율 */
  const along = (p: Pt[], t: number): [number, number, number] => { const L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), all = L.reduce((a, b) => a + b, 0); let d = t * all, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const k = d / L[i]; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k, Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])]; };
  const cut = (p: Pt[], a: number, b: number): Pt[] => Array.from({ length: 9 }, (_, i) => { const q = along(p, a + ((b - a) * i) / 8); return [q[0], q[1]]; });
  const pane = (g: Part[], p: Pt[], t: number, y: number, w: number, h: number, color: string, d = 0.12) => { const [x, z, a] = along(p, t); g.push(box(d, h, w, color, T(x, y, z, a))); };
  const floor = (p: Pt[]) => p.reduce((s, q) => s + height(q[0], q[1]), 0) / p.length;
  const STEEL = '#b9bdbd', PANEL = '#a9adae', TEAL = '#4f8d92', DEEP = '#33585c', CLAY = '#b8694a', BONE = '#b3a48c', PALE = '#d6d8d6';

  const done = (g: Part[]) => { mesh(merge(g), true).geometry.computeBoundingSphere(); }, near = (p: Pt[]) => !!route.nearest(p[0][0], p[0][1], 200);
  /** 네모 a b c d 위의 기울어진 지붕. ab 와 cd 가 긴 쪽이고, inset 만큼 용마루 끝을 안으로 들인다(0 이면 박공) */
  const pitch = (g: Part[], q: Pt[], y: number, rise: number, color: string, inset: number, gable: string, eave = 0.6) => {
    const mx = q.reduce((s, p) => s + p[0], 0) / 4, mz = q.reduce((s, p) => s + p[1], 0) / 4, k = q.map(([x, z]): Pt => { const L = Math.hypot(x - mx, z - mz); return [x + ((x - mx) / L) * eave * 1.3, z + ((z - mz) / L) * eave * 1.3]; }), h = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const e = h(k[0], k[3]), f = h(k[1], k[2]), L = Math.hypot(f[0] - e[0], f[1] - e[1]), u = [(f[0] - e[0]) / L, (f[1] - e[1]) / L], E: Pt = [e[0] + u[0] * inset, e[1] + u[1] * inset], F: Pt = [f[0] - u[0] * inset, f[1] - u[1] * inset];
    const tri = (c: string, ...v: [Pt, number][]) => { for (const o of [v, [v[0], v[2], v[1]]]) g.push(quads(o.flatMap(([p, yy]) => [p[0], yy, p[1]]), c)); }, top = y + rise;
    tri(color, [k[0], y], [k[1], y], [F, top]); tri(color, [k[0], y], [F, top], [E, top]); tri(color, [k[2], y], [k[3], y], [E, top]); tri(color, [k[2], y], [E, top], [F, top]); tri(inset ? color : gable, [k[1], y], [k[2], y], [F, top]); tri(inset ? color : gable, [k[3], y], [k[0], y], [E, top]);
  };
  if (near(OVERPASS.deck)) { // 54.6km 세거리의 푸른 육교(2025년 4월 참고 자료, 자리는 참고 자료). 상판 높이 5.4m 는 어림
    const g: Part[] = [], BLUE = '#4d86bd', { deck, west, east, north } = OVERPASS, base = Math.max(height(...deck[0]), height(...deck[1])), top = base + 5.4;
    const span = ([a, b]: Pt[], ya: number, yb: number, w: number) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / L) * (w / 2), ((b[0] - a[0]) / L) * (w / 2)], at = (t: number, e: number, y: number) => [a[0] + (b[0] - a[0]) * t + n[0] * e, ya + (yb - ya) * t + y, a[1] + (b[1] - a[1]) * t + n[1] * e];
      const face = (c: string, A: number[], B: number[], C: number[], D: number[]) => g.push(quads([A, B, C, A, C, D, A, C, B, A, D, C].flat(), c));
      face('#9a9c99', at(0, -1, 0), at(1, -1, 0), at(1, 1, 0), at(0, 1, 0)); face('#6f7d88', at(0, -1, -0.5), at(1, -1, -0.5), at(1, 1, -0.5), at(0, 1, -0.5));
      for (const e of [-1, 1]) { face(BLUE, at(0, e, -0.55), at(1, e, -0.55), at(1, e, 0.12), at(0, e, 0.12)); for (const [y, h] of [[0.35, 0.05], [0.6, 0.05], [0.85, 0.05], [1.12, 0.09]]) face(BLUE, at(0, e, y), at(1, e, y), at(1, e, y + h), at(0, e, y + h)); const k = Math.max(2, Math.round(L / 1.6)); for (let i = 0; i <= k; i++) { const p = at(i / k, e, 0.6); g.push(box(0.08, 1.2, 0.08, BLUE, T(p[0], p[1], p[2]))); } }
    };
    span(deck, top, top, 2.7); for (const [q, w] of [[west, 2.6], [east, 2.6], [north, 2.2]] as [Pt[], number][]) span(q, top, height(...q[1]) + 0.1, w);
    for (const [x, z] of [...deck, ...[west, east].map(([a, b]): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])]) { const y = height(x, z), h = (deck.some((q) => q[0] === x) ? top : (top + y) / 2) - y - 0.4; g.push(box(0.55, h + 0.6, 0.55, BLUE, T(x, y + h / 2 - 0.3, z))); }
    done(g);
  }
  if (near(SHOPS.tile)) { // 강촌 삼거리: 짙은 기와지붕, 갈색 벽. 찻길 높이에 바닥을 맞춘다
    const g: Part[] = [], [a, b, c, d] = SHOPS.tile, y = height((b[0] + c[0]) / 2 + 4, (b[1] + c[1]) / 2 - 7), WALL = '#8f7763', face: Pt[] = [b, c], up: Pt[] = [SHOPS.porch[1], SHOPS.porch[2]];
    block(g, SHOPS.tile, y - 7, y + 3.3, WALL, '#2f3236', 0); pitch(g, [b, c, d, a], y + 3.3, 2.4, '#2f3236', 2.6, WALL, 0.9); block(g, SHOPS.porch, y, y + 4.9, WALL, '#2f3236', 0); { const p = SHOPS.porch; pitch(g, [p[1], p[2], p[3], p[0]], y + 4.9, 0.9, '#2f3236', 1, WALL, 0.5); }
    for (const t of [0.08, 0.2, 0.32, 0.78, 0.92]) pane(g, face, t, y + 1.5, 2.7, 2, '#2f4a4a', 0.2); for (const t of [0.17, 0.5, 0.83]) { pane(g, up, t, y + 4, 2.6, 0.95, '#2a2f31', 0.2); pane(g, up, t, y + 1.4, 2.7, 2.2, '#35504f', 0.2); }
    { const [x0, z0] = b, [x1, z1] = c, L = Math.hypot(x1 - x0, z1 - z0), n: Pt = [(z1 - z0) / L, -(x1 - x0) / L]; for (let i = 0; i <= 14; i++) { const s = i / 14, x = x0 + (x1 - x0) * s + n[0] * 5, z = z0 + (z1 - z0) * s + n[1] * 5; g.push(box(0.12, 1, 0.12, '#26282a', T(x, height(x, z) + 0.5, z))); if (i < 14) { const X1 = x0 + (x1 - x0) * (s + 1 / 14) + n[0] * 5, Z1 = z0 + (z1 - z0) * (s + 1 / 14) + n[1] * 5; for (const h of [0.3, 0.9]) g.push(box(0.05, 0.05, L / 14, '#26282a', T((x + X1) / 2, (height(x, z) + height(X1, Z1)) / 2 + h, (z + Z1) / 2, Math.atan2(X1 - x, Z1 - z)))); } } }
    done(g);
  }
  if (near(SHOPS.cafe)) { // 67.4km 찻길 건너. 2025년 4월 참고 자료의 차례대로: 짙은 갈색 2층, 파란 기와 단층, 베이지 3층
    const g: Part[] = [], [a, b, c, d] = SHOPS.cafe, y = floor(SHOPS.cafe), road: Pt[] = [d, c], IRON = '#4b423c', DARK = '#34353a', mix = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    block(g, SHOPS.cafe, y - 1, y + 7.2, IRON, '#d3d5d4', 0.5); block(g, [d, mix(d, c, 0.14), mix(a, b, 0.14), a], y, y + 9.6, IRON, '#4b4d50', 0.3); strip(g, cut(road, 0.15, 0.99), y + 0.3, y + 3, '#39454a', 0.1); strip(g, cut(road, 0.15, 0.99), y + 3.9, y + 6.3, '#9aa7ab', 0.1);
    for (let i = 0; i <= 8; i++) for (const h of [1.6, 5.1]) pane(g, road, 0.15 + i * 0.105, y + h, 0.22, 2.8, IRON, 0.36); for (const h of [4.9, 8.3]) pane(g, road, 0.07, y + h, 1.8, 1.9, '#3a464c', 0.16);
    for (const [u, v] of [[0.62, 0.35], [0.86, 0.3], [0.3, 0.62]]) { const q = mix(mix(a, b, u), mix(d, c, u), v); g.push(box(5.6, 0.1, 3.6, '#28344a', T(q[0], y + 8.6, q[1], Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2, 0.3))); }
    const t = SHOPS.tarp, y1 = floor(t), front: Pt[] = [t[3], t[2]]; block(g, t, y1 - 1, y1 + 2.8, '#d5cfc2', '#1f5fb0', 0); pitch(g, t, y1 + 2.8, 1.9, '#1f5fb0', 2, '#1f5fb0', 0.9); for (const u of [0.2, 0.5, 0.78]) pane(g, front, u, y1 + 1.5, 2.1, 1.7, '#4d6a66', 0.16);
    const s = SHOPS.seven, y3 = floor(s), [w, n, e, r] = s, FRONT = y3 + 9.6, BACK = y3 + 7.2, face: Pt[] = [r, e]; // 지붕이 뒤로 갈수록 낮다
    const quad = (p: [Pt, number][], color: string) => { for (const o of [p, [...p].reverse()]) g.push(quads([o[0], o[1], o[2], o[0], o[2], o[3]].flatMap(([q, h]) => [q[0], h, q[1]]), color)); };
    quad([[r, y3 - 1], [e, y3 - 1], [e, FRONT], [r, FRONT]], '#cfc3a3'); quad([[w, y3 - 1], [n, y3 - 1], [n, BACK], [w, BACK]], '#cfc3a3'); quad([[r, y3 - 1], [w, y3 - 1], [w, BACK], [r, FRONT]], '#c4b99b'); quad([[e, y3 - 1], [n, y3 - 1], [n, BACK], [e, FRONT]], '#c4b99b'); quad([[r, FRONT], [e, FRONT], [n, BACK], [w, BACK]], '#54575a');
    for (const u of [0.02, 0.98]) pane(g, face, u, y3 + 4.7, 0.45, 9.8, DARK, 0.3); strip(g, face, FRONT - 0.45, FRONT + 0.1, DARK, 0.14); strip(g, cut(face, 0.06, 0.94), y3 + 0.2, y3 + 2.7, '#3b4145', 0.12); for (const u of [0.28, 0.5, 0.72]) pane(g, face, u, y3 + 1.4, 0.24, 2.7, DARK, 0.3);
    for (const [u, h, l, k] of [[0.34, 5.1, 3, 1.5], [0.78, 5.3, 1.8, 1.2], [0.36, 8, 2.9, 0.8], [0.78, 8, 1.8, 0.8]]) { pane(g, face, u, y3 + h, l + 0.16, k + 0.16, '#e3e2dc', 0.12); pane(g, face, u, y3 + h, l, k, '#4f8a88', 0.18); } for (const [u, h] of [[0.3, 7], [0.55, 4.6]]) pane(g, [w, r], u, y3 + h, 1.5, 1, '#4d5c60', 0.14);
    g.push(box(2.4, 2.5, 2.4, '#dcdad2', T(e[0] + 0.9, y3 + 1.2, e[1] - 1.6, Math.atan2(e[0] - r[0], e[1] - r[1]))));
    const q = SHOPS.blue, y2 = floor(q); block(g, q, y2 - 1, y2 + 8.6, '#234a8c', '#8b9496', 0.4); for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) for (const h of [4.3, 7]) for (const u of [0.3, 0.7]) { pane(g, [q[i], q[j]], u, y2 + h, 1.5, 1.2, '#c9a63a', 0.16); pane(g, [q[i], q[j]], u, y2 + h, 1.1, 0.8, '#39454d', 0.22); }
    done(g);
  }
  if (near(BRIDGE.wing)) { // 66.6km 다리 앞 3층: 회색 판벽, 동쪽 벽의 넓은 띠창(2015년 8월), 남쪽 벽의 세로 창(2025년 4월)
    const g: Part[] = [], y = floor(BRIDGE.wing), WALL = '#b3b5b6', H = 13.2, [a, b, c, d] = BRIDGE.wing, m = BRIDGE.mid;
    for (const p of [BRIDGE.wing, BRIDGE.mid, BRIDGE.stub, BRIDGE.north]) block(g, p, y - 1, y + H, WALL, '#c9cac6', 0.6);
    for (const h of [6.6, 11]) { pane(g, [b, c], 0.5, y + h, 8.4, 1.9, '#4f6f7c', 0.14); for (let i = 1; i < 6; i++) pane(g, [b, c], 0.16 + i * 0.115, y + h, 0.1, 1.9, '#8b9294', 0.2); }
    for (const [p, n] of [[[c, d], 9], [[m[7], m[6]], 7], [[a, b], 9], [[BRIDGE.stub[3], BRIDGE.stub[2]], 2]] as [Pt[], number][]) for (let i = 0; i < n; i++) for (const h of [2.2, 6.6, 10.8]) pane(g, p, (i + 0.5) / n, y + h, 2.1, h < 3 ? 1.9 : 2.3, '#45545c', 0.12);
    pane(g, [c, d], 0.36, y + 6.9, 17, 4.6, '#25282c', 0.5); g.push(box(9, 0.5, 4.4, '#c3bfb6', T(c[0] - 27, y + 3.9, c[1] + 2.2)));
    done(g);
  }
  if (near(BRIDGE.arc.slice(4))) { // 다리 건너 물방울꼴 건물: 흰 판벽, 1층의 이어진 푸른 유리 띠, 2층의 모서리 둥근 큰 창
    const g: Part[] = [], { arc, back, inner, arm } = BRIDGE, y = Math.max(floor(arc), floor(back)), x0 = arc[0][0], x1 = arc[arc.length - 1][0], H = (p: Pt) => { const u = Math.min(1, Math.max(0, (p[0] - x0) / (x1 - x0))); return 5.8 + 6.6 * Math.min(1, u * 1.45); }, WHITE = '#d9dbdb', GLASS = '#5c93b8', DEEP = '#3f7096';
    const loft = (poly: Pt[], roof: string) => { const w = poly.map((q) => new THREE.Vector2(...q)), pos: number[] = [], p = THREE.ShapeUtils.area(w) > 0 ? [...poly].reverse() : poly; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; pos.push(a[0], y - 2, a[1], b[0], y - 2, b[1], b[0], y + H(b) + 0.7, b[1], a[0], y - 2, a[1], b[0], y + H(b) + 0.7, b[1], a[0], y + H(a) + 0.7, a[1], b[0], y + H(b), b[1], a[0], y + H(a), a[1], a[0], y + H(a) + 0.7, a[1], b[0], y + H(b), b[1], a[0], y + H(a) + 0.7, a[1], b[0], y + H(b) + 0.7, b[1]); } g.push(quads(pos, WHITE)); const top: number[] = []; for (const t of THREE.ShapeUtils.triangulateShape(w, [])) { const q = t.map((i) => w[i]), s = (q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x); for (const k of s > 0 ? [q[0], q[2], q[1]] : q) top.push(k.x, y + H([k.x, k.y]), k.y); } g.push(quads(top, roof)); };
    loft([...arc, ...back, ...inner], '#a8a79f'); block(g, arm, y - 1, y + 4.2, WHITE, '#a19f97', 0.5);
    /** 둥근 벽에 붙는 창. 양 끝을 둥글리고, 위아래 높이는 벽 높이의 비율 */
    const bay = (line: Pt[], t0: number, t1: number, lo: [number, number], hi: [number, number], color: string, out: number, round = 0.18) => { const n = 32, q = Array.from({ length: n + 1 }, (_, i) => along(line, t0 + ((t1 - t0) * i) / n)), pos: number[] = [], e = (i: number) => { const u = i / n, k = round ? Math.min(u, 1 - u) / round : 1; return k >= 1 ? 0 : 1 - Math.sqrt(1 - (1 - k) ** 2); }; const row = q.map(([x, z], i) => { const u = i / n, A = y + lo[0] + (lo[1] - lo[0]) * u, B = y + hi[0] + (hi[1] - hi[0]) * u, k = ((B - A) / 2) * e(i) * 0.8, j = Math.min(n, i + 1), h = Math.max(0, j - 1), dx = q[j][0] - q[h][0], dz = q[j][1] - q[h][1], L = Math.hypot(dx, dz); return { x: x - (dz / L) * out, z: z + (dx / L) * out, a: A + k, b: B - k }; }); for (let i = 0; i < n; i++) { const a = row[i], b = row[i + 1]; for (const f of [0, 1]) pos.push(...(f ? [a.x, a.a, a.z, b.x, b.b, b.z, b.x, b.a, b.z, a.x, a.a, a.z, a.x, a.b, a.z, b.x, b.b, b.z] : [a.x, a.a, a.z, b.x, b.a, b.z, b.x, b.b, b.z, a.x, a.a, a.z, b.x, b.b, b.z, a.x, a.b, a.z])); } g.push(quads(pos, color)); };
    for (const [line, w, sign] of [[arc, [[0.16, 0.3], [0.33, 0.51], [0.54, 0.74], [0.77, 0.9]], 1], [back, [[0.3, 0.5], [0.54, 0.76]], 1]] as [Pt[], [number, number][], number][]) {
      for (let i = 0; i < 6; i++) { const a = 0.12 + i * 0.14; bay(line, a, a + 0.128, [1.3, 1.3], [3.7, 3.7], i % 2 ? GLASS : DEEP, 0.12 * sign, 0); }
      for (const [a, b] of w) { const h = (t: number) => { const q = along(line, t); return H([q[0], q[1]]); }; bay(line, a, b, [5.2, 5.2], [Math.max(6.2, h(a) - 1.6), Math.max(6.4, h(b) - 1.4)], GLASS, 0.14 * sign); }
    }
    done(g);
  }
  if (near(SHOPS.tunnel)) { // 60.2km 찻길 옆의 좁고 긴 비닐하우스
    const [a, b] = SHOPS.tunnel, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 12, g: Part[] = [], r = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = height(x, z); g.push(tint(new THREE.CylinderGeometry(1.3, 1.3, L / n, 12, 1, false, 0, Math.PI), i % 2 ? '#b9c1c3' : '#c1c9ca', T(x, y - 0.1, z, r).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1.35, 1, 1)))); }
    done(g);
  }
  if (!route.nearest(X, Z, 200)) return;
  { // 둥근 전시관
    const g: Part[] = [], y = floor(ROUND.arc), at = (a: number, b: number) => [y + a, y + b] as const, { arc } = ROUND, east = arc.slice(1); // east: 회색 덩이의 동쪽 모서리부터
    block(g, ROUND.hall, ...at(-1.2, 13.4), STEEL, '#54585b'); block(g, ROUND.side, ...at(-1.2, 8), PANEL, '#8d9294'); block(g, ROUND.mid, ...at(-1.2, 9), PANEL, '#4c6a4a', 1); block(g, ROUND.room, ...at(9, 12), PALE, '#567450', 0.3);
    block(g, ROUND.east, ...at(-1.2, 12.4), PANEL, '#c2c5c5'); block(g, ROUND.porch, ...at(-1.2, 7.4), PANEL, '#567450');
    // 바깥 둥근 벽: 위는 청록 유리 띠, 아래는 주황 벽 · 회색 벽 · 짙은 벽 · 유리. 나뉘는 자리는 참고 자료의 방향으로 풀었다
    const glass = (a: number, b: number, y0: number, y1: number, out = 0.12, c = TEAL) => { const p = cut(east, a, b); strip(g, p, y + y0, y + y1, c, out); for (let h = y0; h <= y1 + 0.01; h += (y1 - y0) / Math.max(1, Math.round((y1 - y0) / 0.95))) strip(g, p, y + h - 0.04, y + h + 0.04, '#8fb3b3', out + 0.03); const L = (b - a) * 52, n = Math.round(L / 1.9); for (let i = 0; i <= n; i++) { const [x, z, t] = along(p, i / n); g.push(box(0.09, y1 - y0, 0.07, '#8fb3b3', T(x - Math.cos(t) * -out, y + (y0 + y1) / 2, z + Math.sin(t) * -out, t))); } };
    glass(0, 0.98, 7.9, 10); glass(0, 0.36, 6.1, 7.9); glass(0.36, 0.52, 3.6, 7.9); glass(0.64, 0.98, 5.4, 7.9, 0.12, DEEP);
    strip(g, cut(east, 0.64, 0.79), y - 1, y + 5.4, '#202325', 0.14); glass(0.79, 0.98, 0, 5.4, 0.12, DEEP);
    for (const t of [0.555, 0.615]) for (const h of [2.6, 7]) { pane(g, east, t, y + h, 1.7, 1.5, '#d8dad8', 0.2); pane(g, east, t, y + h, 1.5, 1.3, '#3f5358', 0.28); }
    for (const t of [0.44, 0.46]) pane(g, east, t, y + 1.9, 0.35, 1.7, '#7f999c', 0.2);
    const low = [arc[0], ...cut(east, 0, 0.36)]; strip(g, low, y - 1.2, y + 6.1, CLAY, 0.5); for (let i = 1; i < low.length; i++) { const [a, b] = [low[i - 1], low[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); g.push(box(0.75, 0.12, L + 0.1, '#a45c40', T((a[0] + b[0]) / 2, y + 6.12, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1])))); }
    for (const t of [0.3, 0.325, 0.35]) pane(g, low, t + 0.28, y + 2.3, 0.4, 2.4, '#4a4f50', 1.15);
    // 지붕 위로 둥글게 도는 흰 차양과 기둥
    for (let i = 0; i < 26; i++) { const a = along(east, i / 26), b = along(east, (i + 1) / 26), L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[0] - a[0], b[1] - a[1]); g.push(box(2.7, 0.4, L + 0.12, '#d9dbd8', T((a[0] + b[0]) / 2 - Math.cos(t) * 1, y + 13, (a[1] + b[1]) / 2 + Math.sin(t) * 1, t))); }
    for (const t of [0.12, 0.27, 0.42, 0.57, 0.72, 0.87]) { const [x, z] = along(east, t); g.push(box(0.35, 3, 0.35, '#c4c7c5', T(x, y + 11.4, z))); }
    // 위로 갈수록 벌어지는 타원 탑: 베이지 벽, 유리 띠, 갈색 테, 흰 지붕
    const ring = (y0: number, y1: number, k0: number, k1: number, c: string, n = 40) => { const pos: number[] = [], P = (i: number, k: number): Pt => [X + Math.cos((i / n) * 2 * Math.PI) * RA * k, Z + Math.sin((i / n) * 2 * Math.PI) * RB * k]; for (let i = 0; i < n; i++) { const a = P(i, k0), b = P(i + 1, k0), d = P(i + 1, k1), e = P(i, k1); for (const [q, h] of [[a, y0], [d, y1], [b, y0], [a, y0], [e, y1], [d, y1]] as [Pt, number][]) pos.push(q[0], y + h, q[1]); } g.push(quads(pos, c)); };
    ring(-1.2, 10.4, 0.87, 1, BONE); ring(10.4, 14.7, 0.985, 1, '#6f9a9d'); ring(14.7, 16.2, 1.02, 1.03, '#775a50'); ring(16.2, 16.21, 1.03, 0.001, '#c6c9c9'); ring(10.3, 10.6, 1.01, 1.01, '#c9bda8');
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI; g.push(box(0.08, 4.2, 0.1, '#a9bfc0', T(X + Math.cos(a) * RA * 1.0, y + 12.5, Z + Math.sin(a) * RB * 1.0, -a))); }
    for (const d of [50, 62, 74]) { const a = (d * Math.PI) / 180; g.push(box(0.5, 2, 0.45, '#3a4346', T(X + Math.cos(a) * RA * 0.955, y + 7.2, Z + Math.sin(a) * RB * 0.955, -a))); }
    done(g);
  }
  { // 북쪽 전시관: 흰 판벽
    const g: Part[] = [], y = floor(NORTH.fan), WHITE = '#c6c9c8', b = (p: Pt[], h: number, wall: string, roof: string) => block(g, p, y - 1.2, y + h, wall, roof);
    b(NORTH.fan, 10.2, WHITE, '#646d6e'); b(NORTH.mid, 10.2, WHITE, '#bfc3c4'); b(NORTH.strip, 9, WHITE, '#868d8f'); b(NORTH.front, 7, PANEL, '#59605f'); b(NORTH.top, 10.2, WHITE, '#bfc3c4'); b(NORTH.back, 7.6, WHITE, '#8f9a96'); b(NORTH.sheds, 3.6, PANEL, '#6f6468'); b(NORTH.deck, 4, PANEL, '#75564c');
    const wall: Pt[] = [NORTH.fan[2], NORTH.fan[1]], front: Pt[] = [NORTH.mid[2], NORTH.mid[1]];
    for (let h = 1; h < 10.6; h += 1.2) { strip(g, wall, y + h - 0.03, y + h + 0.03, '#9fa4a4', 0.03, 1); }
    for (const h of [3, 7]) { for (const t of [0.08, 0.13, 0.36, 0.42]) pane(g, front, t, y + h, 0.8, 1.5, '#39474b'); for (const t of [0.68, 0.88]) pane(g, front, t, y + h, 3.6, 1.4, '#39474b'); }
    done(g);
  }
}
