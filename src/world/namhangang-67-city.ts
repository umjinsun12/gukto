import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BLOCKS_67, BOLLARDS, CROSSING, HUMPS, JUNAE, LOW_WALLS, MEDIAN, RIVER_SPAN, RIVERWAY, ROUND, SHELF, STEPS, TENTS, FLARE, PATH_LEFT, SPLIT, YEOYANG, ZEBRA, type Block, type Lane } from '../sections/namhangang-67-city';
import { HALF } from '../core/route';
import { BeamBatch } from './geo';
import { NAM_LOOK } from './namhangang-tunnel';
import { weathered } from './weather';

/** 여주 시내의 큰 찻길(여양로, 상동사거리, 주내로), 세종대교 옆 콘크리트 다리, 층마다 창을 맞춘 건물. 자리와 근거는 sections/namhangang-67-city.ts */
type P2 = [number, number];
type V3 = [number, number, number];
interface Spot { x: number; z: number; tx: number; tz: number; s: number; v: number[] }
const REACH = 330;
const near = (field: TerrainField, x: number, z: number, d = REACH) => !!field.route.nearest(x, z, d);

/** 고운 곡선으로 이은 줄. 셋째 값부터는 자리마다 이어 준다 */
export function track(pts: readonly number[][], step: number): Spot[] {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); c.arcLengthDivisions = pts.length * 60; const L = c.getLength(), n = Math.max(2, Math.round(L / step));
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = c.getPointAt(u), t = c.getTangentAt(u), k = c.getUtoTmapping(u, 0) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), f = k - j; return { x: a.x, z: a.z, tx: t.x, tz: t.z, s: u * L, v: pts[j].slice(2).map((q, m) => q + (pts[j + 1][m + 2] - q) * f) }; });
}
/** 자전거길 가장자리에서 찻길이 시작하게 왼쪽 끝을 맞춘다 */
function fit(field: TerrainField, S: Spot[]) {
  for (const p of S) { const x = p.x - p.tz * p.v[0], z = p.z + p.tx * p.v[0], h = field.route.nearest(x, z, 8); if (!h || Math.abs(h.lateral - 1.6) > 2.2) continue; p.v[0] += 1.6 - h.lateral; }
  for (let k = 0; k < 3; k++) { const o = S.map((p) => p.v[0]); S.forEach((p, i) => { p.v[0] = Math.max(o[i], (o[Math.max(0, i - 1)] + o[i] + o[Math.min(S.length - 1, i + 1)]) / 3); }); }
  return S;
}
export const streets = (field: TerrainField): Spot[][] => ([YEOYANG, JUNAE] as Lane[][]).map((q) => fit(field, track(q, 2)));

class Skin { pos: number[] = []; col: number[] = []; uv: number[] = []; lk: number[] = []; idx: number[] = []; }

export function buildCity67(field: TerrainField, paving: THREE.Material, flat: THREE.Material) {
  const group = new THREE.Group(), c = new THREE.Color(), paved = new Map<string, Skin>(), paint = new Map<string, Skin>(), CELL = 400;
  const pick = (m: Map<string, Skin>, x: number, z: number) => { const k = `${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`; let s = m.get(k); if (!s) m.set(k, (s = new Skin())); return s; };
  const Y = (x: number, z: number, up: number) => field.height(x, z) + up;
  /** 띠: 자리마다 왼쪽·오른쪽 끝. hex 를 적으면 칠, 아니면 노면 그림 */
  const ribbon = (S: Spot[], l: (p: Spot) => number, r: (p: Spot) => number, up: number, look: number | string, m = 1, y?: (p: Spot, x: number, z: number) => number) => {
    if (S.length < 2) return; const col = typeof look === 'string'; if (col) c.set(look);
    for (let a = 0; a < S.length - 1; a += 60) { const part = S.slice(a, a + 61), k = pick(col ? paint : paved, part[0].x, part[0].z), o = k.pos.length / 3;
      part.forEach((p, i) => { for (let j = 0; j <= m; j++) { const e = l(p) + ((r(p) - l(p)) * j) / m, x = p.x - p.tz * e, z = p.z + p.tx * e; k.pos.push(x, y ? y(p, x, z) + up : Y(x, z, up), z); if (col) k.col.push(c.r, c.g, c.b); else { k.uv.push(e + 40, p.s); k.lk.push(look as number); } if (i && j) { const q = o + i * (m + 1) + j; k.idx.push(q - 1, q - m - 2, q, q - m - 2, q - m - 1, q); } } }); }
  };
  const cutTrack = (S: Spot[], a: number, b: number): Spot[] => { const at = (s: number): Spot => { const i = Math.max(1, S.findIndex((p) => p.s >= s)), p = S[i - 1], q = S[i], f = Math.min(1, Math.max(0, (s - p.s) / (q.s - p.s))), m = (u: number, v: number) => u + (v - u) * f; return { x: m(p.x, q.x), z: m(p.z, q.z), tx: m(p.tx, q.tx), tz: m(p.tz, q.tz), s, v: p.v.map((u, j) => m(u, q.v[j])) }; }; return [at(a), ...S.filter((p) => p.s > a + 0.05 && p.s < b - 0.05), at(b)]; };
  const solid = (S: Spot[], at: (p: Spot) => number, w: number, hex: string, up = LINE, y?: (p: Spot) => number) => ribbon(S, (p) => at(p) - w / 2, (p) => at(p) + w / 2, up, hex, 1, y);
  const dashes = (S: Spot[], at: number, hex: string, ok: (p: Spot) => boolean, on = 3, gap = 5) => { const L = S[S.length - 1].s; for (let s = 2; s + on < L; s += on + gap) { const q = cutTrack(S, s, s + on); if (ok(q[0])) solid(q, () => at, 0.14, hex); } };
  /** 다각형 바닥: 3m 칸으로 잘라 땅에 붙인다 */
  const field_ = (P: P2[], up: number, look: number | string, y?: (x: number, z: number) => number) => {
    const G = 3, col = typeof look === 'string', xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); if (col) c.set(look); const k = pick(col ? paint : paved, xs[0], zs[0]);
    const cut = (Q: P2[], ax: 0 | 1, v: number, sg: number) => { const o: P2[] = []; Q.forEach((b, i) => { const e = Q[(i + 1) % Q.length], db = (b[ax] - v) * sg, de = (e[ax] - v) * sg; if (db >= 0) o.push(b); if (db * de < 0) { const t = db / (db - de); o.push([b[0] + (e[0] - b[0]) * t, b[1] + (e[1] - b[1]) * t]); } }); return o; };
    for (let x = Math.floor(Math.min(...xs) / G) * G; x < Math.max(...xs); x += G) { const A = cut(cut(P, 0, x, 1), 0, x + G, -1); if (A.length < 3) continue; for (let z = Math.floor(Math.min(...zs) / G) * G; z < Math.max(...zs); z += G) { const Q = cut(cut(A, 1, z, 1), 1, z + G, -1); if (Q.length < 3) continue; const o = k.pos.length / 3;
      for (const [u, v] of Q) { k.pos.push(u, y ? y(u, v) + up : Y(u, v, up), v); if (col) k.col.push(c.r, c.g, c.b); else { k.uv.push(u - xs[0] + 40, v - zs[0]); k.lk.push(look as number); } }
      for (const [i, j, w] of THREE.ShapeUtils.triangulateShape(Q.map(([u, v]) => new THREE.Vector2(u, v)), [])) { const [b, d, e] = [Q[i], Q[j], Q[w]], flip = (d[0] - b[0]) * (e[1] - b[1]) - (d[1] - b[1]) * (e[0] - b[0]) > 0; k.idx.push(o + i, o + (flip ? w : j), o + (flip ? j : w)); } } }
  };
  const beams = new Map<string, BeamBatch>(), rod = (hex: string, x: number, z: number) => { const k = `${hex}|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`; let b = beams.get(k); if (!b) beams.set(k, (b = new BeamBatch())); return b; }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  if (near(field, 29740, 27000) || near(field, 30000, 27175)) {
    const [N, E] = streets(field), YELLOW = '#c99a34', WHITE = '#cfcfca', grey = NAM_LOOK.grey;
    field_(CROSSING, 0.075, grey);
    for (const S of [N, E]) {
      ribbon(S, (p) => p.v[0], (p) => p.v[1], 0.09, grey, 10);
      const no = (p: Spot) => (S === N ? p.z > 27030 : (p.x > 29783 && p.x < 29818) || (p.x > 30131 && p.x < 30148) || p.x < 29712), runs: Spot[][] = [[]]; for (const p of S) if (no(p)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
      for (const q of runs) { for (const e of [-1, 1]) solid(q, () => e * 0.42, 0.13, YELLOW); solid(q, (p) => p.v[0] + 0.45, 0.14, WHITE); solid(q, (p) => p.v[1] - 0.45, 0.14, WHITE); }
      for (const e of [-1, 1]) for (let k = 1; k < 4; k++) dashes(S, e * (0.5 + 3.25 * k), WHITE, (p) => !no(p) && Math.abs(e < 0 ? p.v[0] : p.v[1]) > 0.5 + 3.25 * k + 1.9);
      // 길가의 콘크리트 턱
      ribbon(S, (p) => p.v[1], (p) => p.v[1] + 0.25, 0.2, '#b3afa5'); ribbon(S, (p) => p.v[1] + 0.25, (p) => p.v[1] + 2.2, 0.19, '#8f7f74');
      // 가운데 난간: 회색 판과 기둥
      for (const [a, b] of S === N ? MEDIAN.yeoyang : MEDIAN.junae) { const q = S.filter((p) => (S === N ? p.z : p.x) >= a && (S === N ? p.z : p.x) <= b); q.forEach((p, i) => { const y = Y(p.x, p.z, 0.08), dark = S !== N && p.x > 30010 /* 63.44km 뒤는 검은 기둥에 노란 띠, 검은 가로대 셋(2026-09) */, R = rod(dark ? '#2a2c2e' : '#a9aeae', p.x, p.z); if (dark) for (const h of [0.5, 0.66]) rod(YELLOW, p.x, p.z).add(V(p.x, y + h, p.z), V(p.x, y + h + 0.07, p.z), 0.125); R.add(V(p.x, y, p.z), V(p.x, y + 0.78, p.z), 0.11); if (i) { const o = q[i - 1], y0 = Y(o.x, o.z, 0.08); if (dark) for (const h of [0.26, 0.46, 0.68]) R.add(V(o.x, y0 + h, o.z), V(p.x, y + h, p.z), 0.05); else R.add(V(o.x, y0 + 0.62, o.z), V(p.x, y + 0.62, p.z), 0.07, 0.3); } }); }
    }
    for (const [a, b, w] of ZEBRA) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let s = 0.25; s < L; s += 1) { const x = a[0] + ux * s, z = a[1] + uz * s, S: Spot[] = [-1, 0, 1].map((e) => ({ x: x - (uz * e * w) / 2, z: z + (ux * e * w) / 2, tx: -uz, tz: ux, s: 0, v: [] })); ribbon(S, () => -0.25, () => 0.25, LINE + 0.03, WHITE); } }
    for (const x of HUMPS) { const i = E.findIndex((p) => p.x >= x), s = E[i].s, q = cutTrack(E, s - 1.9, s + 1.9); ribbon(q, (p) => p.v[0] + 0.5, (p) => p.v[1] - 0.5, LINE + 0.03, '#77715f', 10); for (let k = 0; k < 4; k++) { const a = cutTrack(E, s - 1.7 + k * 0.95, s - 1.25 + k * 0.95); ribbon(a, (p) => p.v[0] + 0.7, (p) => p.v[1] - 0.7, LINE + 0.05, '#a3925f', 10); } }
    // 여양로의 돌 말뚝
    const stone = new THREE.CylinderGeometry(0.2, 0.23, 0.72, 12), list: THREE.Matrix4[] = []; for (const L of BOLLARDS) for (const q of track(L, 3.5)) { const h = field.route.nearest(q.x, q.z, 6); if (!h) continue; const p = field.route.offset(h.s, 1.75); list.push(new THREE.Matrix4().makeTranslation(p.x, p.y + 0.33, p.z)); }
    if (list.length) { const m = new THREE.InstancedMesh(stone, weathered(new THREE.MeshStandardMaterial({ color: '#a7a399', roughness: 0.9 }), 0.8), list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; group.add(m); }
  }

  if (near(field, 27285, 26000)) riverway();
  function riverway() {
    /** 땅은 살짝 낮춰 두고 바닥은 옆 자전거길의 높이에 맞춘다. 길에서 멀어지면 땅을 따른다 */
    const level = (x: number, z: number) => { const h = field.route.nearest(x, z, 22); if (!h) return Y(x, z, 0.1); const q = Math.min(1, Math.max(0, (Math.abs(h.lateral) - 13) / 8)), a = field.route.at(h.s).y + 0.03; return Math.max(Y(x, z, 0.03), a + (Y(x, z, 0.1) - a) * q); };
    const S = track(RIVERWAY, 1.5), [z0, z1] = RIVER_SPAN, i0 = S.findIndex((p) => p.z >= z0), i1 = S.findIndex((p) => p.z >= z1), s0 = S[i0].s, s1 = S[i1].s, h0 = Math.max(Y(S[i0].x, S[i0].z, 0.1), field.water + 4), h1 = level(S[i1 + 4].x, S[i1 + 4].z);
    const y = (p: Spot, x: number, z: number) => { if (p.s >= s1) { const t = Math.min(1, (p.s - s1) / 7), g = level(x, z), m = level(p.x, p.z); return Math.max(Y(x, z, 0.03), h1 + (g + (m - g) * (1 - t) - h1) * t); } if (p.s <= s0) return Math.max(Y(x, z, 0.1), h0 - (s0 - p.s) * 0.08); const t = (p.s - s0) / (s1 - s0); return h0 + (h1 - h0) * t + Math.sin(t * Math.PI) * 0.45; };
    const cream = NAM_LOOK.namCement, red = NAM_LOOK.brickPlain;
    const S2 = S.map((p) => ({ ...p, v: [3.3] })); for (const p of S2) if (p.z > 26005) { const ease = Math.min(1, (p.z - 26005) / 16); const h = field.route.nearest(p.x - p.tz * 3.3, p.z + p.tx * 3.3, 9); if (h) p.v[0] += Math.max(-1, Math.min(2.5, -2.15 - h.lateral)) * ease; } // 오른쪽 끝을 자전거길에 맞댄다
    const curb = '#d3d1c8', centre = '#cfb183', side = (p: Spot, l: number): P2 => [p.x - p.tz * l, p.z + p.tx * l], JOIN = 25977, on2 = S.filter((p) => p.z <= JOIN), last = on2[on2.length - 1];
    /** 붉은 바닥이 자전거길 왼쪽 끝에서 둥글게 벌어져 다리 쪽 붉은 띠의 바깥 끝에 닿는 줄 */
    const flare = track([...FLARE, side(last, 6.4), side(on2[on2.length - 4], 6.4)], 0.5).filter((p) => p.z > side(last, 6.4)[1] - 0.01 || p.x < side(last, 6.4)[0]);
    const inner = S2.filter((p) => p.z > JOIN && p.z < 26026).map((p) => side(p, p.v[0] - 0.05));
    ribbon(S2, () => -3.3, (p) => p.v[0], 0, cream, 6, y); ribbon(S, () => -5.4, () => -3.3, 0.012, red, 2, y); ribbon(on2, () => 3.3, () => 6.4, 0.012, red, 3, y);
    field_([...flare.map((p): P2 => [p.x, p.z]), side(last, 3.3), ...inner, ...PATH_LEFT], -0.012, red, level);
    // 흰 테두리: 콘크리트 양옆과 붉은 바닥 바깥 끝을 끊김 없이 두른다
    ribbon(S, () => -3.48, () => -3.32, 0.055, curb, 1, y); ribbon(S2, (p) => p.v[0] - 0.14, (p) => p.v[0] + 0.02, 0.055, curb, 1, y); ribbon(on2, () => 6.26, () => 6.4, 0.055, curb, 1, y);
    const flat_ = (_: Spot, x: number, z: number) => level(x, z); ribbon(flare, () => 0, () => 0.14, 0.055, curb, 1, flat_);
    // 가운뎃줄은 붉은 띠에서 갈라져 하나는 둥근 끝을, 하나는 콘크리트 옆을 따라 자전거길 가운데로 들어간다
    ribbon(on2, () => 4.8, () => 4.9, 0.055, centre, 1, y); for (const q of SPLIT) ribbon(track([side(last, 4.85), ...q], 0.5), () => -0.05, () => 0.05, 0.055, centre, 1, flat_);
    // 다리 몸통: 옆면과 밑면, 교각, 양쪽 난간
    const deck = S.slice(i0, i1 + 1), body = new Skin(), hexes = ['#a9a598', '#8b887e', '#9d998d'];
    const edge: P2[] = [[-5.75, 0.14], [-5.75, -0.55], [-4.2, -1.55], [5.2, -1.55], [6.75, -0.55], [6.75, 0.14]];
    deck.forEach((p, i) => { const h = y(p, p.x, p.z); edge.slice(0, -1).forEach(([l, d], j) => { const [l2, d2] = edge[j + 1], o = body.pos.length / 3; for (const [e, f] of [[l, d], [l2, d2]]) body.pos.push(p.x - p.tz * e, h + f, p.z + p.tx * e); c.set(hexes[j % 3]); for (let q = 0; q < 2; q++) body.col.push(c.r, c.g, c.b); if (i) { const b = o - (edge.length - 1) * 2; body.idx.push(b, b + 1, o, b + 1, o + 1, o); } }); });
    const g = geometry(body, false), m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.9)); m.castShadow = m.receiveShadow = true; group.add(m);
    const L = s1 - s0; for (const f of [0.26, 0.5, 0.74]) { const p = cutTrack(S, s0 + L * f, s0 + L * f + 1)[0], h = y(p, p.x, p.z) - 1.5, a = field.water - 3; for (const e of [-2.6, 3.6]) rod('#a19d91', p.x, p.z).add(V(p.x - p.tz * e, a, p.z + p.tx * e), V(p.x - p.tz * e, h, p.z + p.tx * e), 1.3, 1.3); rod('#a19d91', p.x, p.z).add(V(p.x + p.tz * 4.6, h - 0.3, p.z - p.tx * 4.6), V(p.x - p.tz * 5.6, h - 0.3, p.z + p.tx * 5.6), 1.5, 1); }
    for (const e of [-5.55, 6.55]) { const q = S.filter((_, i) => i >= i0 - 2 && i <= i1 + (e < 0 ? 12 : 3)), at = (p: Spot, d: number) => { const x = p.x - p.tz * e, z = p.z + p.tx * e; return V(x, y(p, x, z) + d, z); }; q.forEach((p, i) => { const R = rod('#8f9596', p.x, p.z); R.add(at(p, -0.1), at(p, 1.15), 0.07); if (i) for (const d of [0.25, 0.5, 0.75, 1.13]) R.add(at(q[i - 1], d), at(p, d), d > 1 ? 0.08 : 0.045); }); }
    const disc = (r: number): P2[] => Array.from({ length: 40 }, (_, i) => [ROUND.x + Math.cos((i * Math.PI) / 20) * r, ROUND.z + Math.sin((i * Math.PI) / 20) * r]); field_(disc(ROUND.r), 0.08, cream); field_(disc(ROUND.island), 0.13, '#6e7a4c');
  }

  // 214번: 내민 바닥과 나무 계단
  if (near(field, 29080, 26630)) {
    const R = field.route, at = (s: number, l: number) => R.offset(s, l), q: { x: number; y: number; z: number }[][] = [];
    for (const w of track(SHELF.line, 4)) { const h = R.nearest(w.x, w.z, 6); if (!h) continue; const s = h.s; q.push([at(s, SHELF.out), at(s, SHELF.out + 1.8), at(s, SHELF.in)]); }
    const up = SHELF.up, K = new Skin(), quad = (P: V3[], hex: string) => { const o = K.pos.length / 3; c.set(hex); for (const p of P) { K.pos.push(...p); K.col.push(c.r, c.g, c.b); } K.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }, v = (p: { x: number; y: number; z: number }, d: number): V3 => [p.x, p.y + up + d, p.z];
    q.forEach(([a, b, e], i) => { const w = rod('#8d8b84', a.x, a.z), k = rod('#4a3a31', a.x, a.z); if (i % 2 === 0) for (const f of [0.35, 0.8]) { const x = a.x + (e.x - a.x) * f, z = a.z + (e.z - a.z) * f; w.add(V(x, field.height(x, z) - 0.5, z), V(x, a.y + up - 0.4, z), 0.42); } k.add(V(...v(a, 0)), V(...v(a, 1.1)), 0.13); if (!i) return; const [a0, b0, e0] = q[i - 1]; quad([v(a0, 0), v(b0, 0), v(b, 0), v(a, 0)], '#456f65'); quad([v(b0, 0), v(e0, 0), v(e, 0), v(b, 0)], '#8d8c86'); quad([v(a0, 0.05), v(a, 0.05), v(a, -0.55), v(a0, -0.55)], '#a39f95'); quad([v(a0, -0.5), v(a, -0.5), v(e, -0.5), v(e0, -0.5)], '#77746c');
      const m = { x: (a0.x + a.x) / 2, y: (a0.y + a.y) / 2, z: (a0.z + a.z) / 2 }; k.add(V(...v(m, 0)), V(...v(m, 1.1)), 0.13); for (const [p, r] of [[a0, m], [m, a]]) { k.add(V(...v(p, 1.05)), V(...v(r, 1.05)), 0.09); k.add(V(...v(p, 0.2)), V(...v(r, 0.2)), 0.07); k.add(V(...v(p, 0.2)), V(...v(r, 1.02)), 0.055); k.add(V(...v(p, 1.02)), V(...v(r, 0.2)), 0.055); } });
    if (K.idx.length) { const m = new THREE.Mesh(geometry(K, false), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.9)); m.castShadow = m.receiveShadow = m.userData.floor = true; group.add(m); }
    const [f, t] = [STEPS.from, STEPS.to], L = Math.hypot(t[0] - f[0], t[1] - f[1]), ux = (t[0] - f[0]) / L, uz = (t[1] - f[1]) / L, h = R.nearest(t[0], t[1], 30);
    if (h) { const y0 = field.height(f[0], f[1]) + 0.1, y1 = R.at(h.s).y + up, n = Math.round((y1 - y0) / 0.17), W = STEPS.w / 2, wood = rod('#5c4636', f[0], f[1]), dark = rod('#43352b', f[0], f[1]), P = (k: number, l: number, d: number) => V(f[0] + (ux * L * k) / n - uz * l, y0 + ((y1 - y0) * k) / n + d, f[1] + (uz * L * k) / n + ux * l);
      for (let k = 1; k <= n; k++) wood.add(P(k - 0.5, -W, 0), P(k - 0.5, W, 0), (L / n) * 0.96, 0.06); for (const e of [-1, 1]) { dark.add(P(0, e * W, -0.1), P(n, e * W, -0.1), 0.1, 0.26); for (const d of [0.55, 1]) dark.add(P(0, e * W, d), P(n, e * W, d), 0.08, 0.09); for (let k = 0; k <= n; k += 4) dark.add(P(k, e * W, -0.15), P(k, e * W, 1.02), 0.1); for (let k = 4; k < n; k += 8) { const a = P(k, e * W, -0.2); dark.add(V(a.x, field.height(a.x, a.z) - 0.3, a.z), a, 0.14); } } }
  }
  // 낮은 담과 흰 그늘막
  for (const { p, h, wall, cap } of LOW_WALLS) if (near(field, ...p[0])) for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < n; k++) { const at = (f: number, d: number) => { const x = a[0] + ((b[0] - a[0]) * f) / n, z = a[1] + ((b[1] - a[1]) * f) / n; return V(x, Y(x, z, d), z); }; rod(wall, ...a).add(at(k, h / 2 - 0.2), at(k + 1, h / 2 - 0.2), 0.2, h + 0.4); rod(cap, ...a).add(at(k, h + 0.04), at(k + 1, h + 0.04), 0.3, 0.1); } }
  if (near(field, ...TENTS.from)) { const { from: a, to: b, n, d } = TENTS, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, w = L / (n - 1), T = new Skin(); for (let i = 0; i < n; i++) { const x = a[0] + ux * i * w, z = a[1] + uz * i * w, y = Y(x, z, 0), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]): V3 => [x + (ux * p * w) / 2 - (uz * r * d) / 2, y + 2.5, z + (uz * p * w) / 2 + (ux * r * d) / 2]), mid = q.map((p): V3 => [x + (p[0] - x) * 0.35, y + 3.15, z + (p[2] - z) * 0.35]); c.set('#e9e8e2'); q.forEach((p, k) => { const e = q[(k + 1) % 4], m = mid[k], m2 = mid[(k + 1) % 4], o = T.pos.length / 3; T.pos.push(...p, ...e, ...m2, ...m, x, y + 4.3, z, p[0], p[1] - 0.35, p[2], e[0], e[1] - 0.35, e[2]); for (let j = 0; j < 7; j++) T.col.push(c.r, c.g, c.b); T.idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4, o + 5, o + 6, o + 1, o + 5, o + 1, o); rod('#c9cbc9', x, z).add(V(p[0], y - 0.1, p[2]), V(p[0], y + 2.5, p[2]), 0.08); }); }
    const m = new THREE.Mesh(geometry(T, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; group.add(m); }

  blocks(field, group);
  for (const [m, mat, p] of [[paved, paving, true], [paint, flat, false]] as const) for (const s of m.values()) { const g = geometry(s, p), o = new THREE.Mesh(g, mat); o.receiveShadow = o.userData.floor = true; group.add(o); }
  for (const [k, b] of beams) { const m = b.build(weathered(new THREE.MeshStandardMaterial({ color: k.split('|')[0], roughness: 0.78 }), 0.7)); m.computeBoundingSphere(); group.add(m); }
  return group;
}
/** 줄이 땅에서 뜬 높이 */
const LINE = 0.112;
function geometry(s: Skin, paved: boolean) {
  const g = new THREE.BufferGeometry(), set = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); set('position', s.pos, 3); g.setIndex(s.idx);
  if (paved) { set('uv', s.uv, 2); set('lk', s.lk, 1); set('wr', s.lk.flatMap(() => [0, 0, 900]), 3); set('hw', s.lk.map(() => HALF), 1); } else set('color', s.col, 3);
  const f = paved ? g : g.toNonIndexed(); f.computeVertexNormals(); f.computeBoundingSphere(); return f;
}

/** 층마다 창을 줄 맞춘 건물 */
const plan = ({ r, p }: Block): P2[] => { if (p) return Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]); const [x, z, w, d, t] = r!, a = (t * Math.PI) / 180, u = Math.cos(a), v = Math.sin(a); return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P2[]).map(([e, f]) => [x + (u * e * w) / 2 - (v * f * d) / 2, z + (v * e * w) / 2 + (u * f * d) / 2]); };
const PLANS = BLOCKS_67.map(plan), area = (P: P2[]) => P.reduce((s, [x, z], i) => { const [a, b] = P[(i + 1) % P.length]; return s + x * b - a * z; }, 0);
function blocks(field: TerrainField, group: THREE.Group) {
  const c = new THREE.Color();
  BLOCKS_67.forEach((B, n) => {
    let P = PLANS[n]; const mx = P.reduce((s, p) => s + p[0], 0) / P.length, mz = P.reduce((s, p) => s + p[1], 0) / P.length; if (!near(field, mx, mz)) return; if (area(P) < 0) P = [...P].reverse(); // 바깥이 진행의 오른쪽
    const S = new Skin(), G = new Skin(), H = P.map(([x, z]) => field.height(x, z)), y0 = Math.min(...H) - 0.5, base = B.level ?? (Math.max(...H) + Math.min(...H)) / 2 + 0.15 + (B.up ?? 0), f = B.f ?? 3.3, top = base + B.floors * f, cap = top + 0.95, trim = B.trim ?? B.wall;
    const quad = (Q: V3[], hex: string, k = 1, glass = false) => { const s = glass ? G : S, o = s.pos.length / 3; c.set(hex).multiplyScalar(k); for (const q of Q) { s.pos.push(...q); s.col.push(c.r, c.g, c.b); } for (let i = 1; i < Q.length - 1; i++) s.idx.push(o, o + i, o + i + 1); };
    P.forEach(([ax, az], e) => {
      const [bx, bz] = P[(e + 1) % P.length], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, shade = 0.93 + 0.07 * Math.abs(ux), at = (u: number, y: number, o = 0): V3 => [ax + ux * u + nx * o, y, az + uz * u + nz * o];
      const face = (u0: number, u1: number, ya: number, yb: number, o: number, hex: string, k = 1, glass = false) => quad([at(u0, ya, o), at(u0, yb, o), at(u1, yb, o), at(u1, ya, o)], hex, k * shade, glass);
      /** 벽에서 내민 상자: 앞면과 위아래, 양옆 */
      const out = (u0: number, u1: number, ya: number, yb: number, o: number, hex: string) => { face(u0, u1, ya, yb, o, hex); quad([at(u0, yb, 0), at(u1, yb, 0), at(u1, yb, o), at(u0, yb, o)], hex, 1.02); quad([at(u0, ya, o), at(u1, ya, o), at(u1, ya, 0), at(u0, ya, 0)], hex, 0.7); quad([at(u0, ya, 0), at(u0, yb, 0), at(u0, yb, o), at(u0, ya, o)], hex, 0.85); quad([at(u1, ya, o), at(u1, yb, o), at(u1, yb, 0), at(u1, ya, 0)], hex, 0.85); };
      face(0, L, y0, cap, 0, B.wall); quad([at(0, cap, -0.25), at(L, cap, -0.25), at(L, cap, 0.06), at(0, cap, 0.06)], trim); face(0, L, cap - 0.28, cap, 0.06, trim); quad([at(0, top, -0.25), at(L, top, -0.25), at(L, cap, -0.25), at(0, cap, -0.25)], B.wall, 0.8);
      if (L < 3 || B.look === 'blank') return;
      const bays = Math.max(1, Math.round((L - 0.8) / (B.look === 'glass' ? 3.4 : B.look === 'strip' ? 4.1 : B.look === 'inn' ? 3.8 : 3.5))), bw = (L - 0.8) / bays, U = (i: number) => 0.4 + i * bw, GLASS = '#33444d', FRAME = '#dfdeda';
      for (let l = 0; l < B.floors; l++) { const y = base + l * f, gf = l === 0;
        if (B.look === 'glass') { // 층마다 짙은 유리와 층 사이 띠, 흰 세로 기둥
          face(0.3, L - 0.3, y + (gf ? 0.2 : 0.75), y + f - 0.18, 0.04, gf ? '#39464a' : '#3d5866', 1, true); if (!gf) face(0.3, L - 0.3, y - 0.18, y + 0.75, 0.05, '#7f929a'); for (let i = 0; i < bays; i++) for (const q of [0.5]) out(U(i + q) - 0.04, U(i + q) + 0.04, y + 0.2, y + f - 0.18, 0.08, '#aeb6b8');
          continue; }
        if (B.look === 'strip') { const ya = y + (gf ? 1 : 0.95), yb = y + f - 0.75; for (let i = 0; i < bays; i++) { const a = U(i) + 0.28, b = U(i + 1) - 0.28; face(a - 0.08, b + 0.08, ya - 0.08, yb + 0.08, 0.02, FRAME); face(a, b, ya, yb, 0.04, GLASS, 1, true); for (const q of [0.25, 0.5, 0.75]) { const u = a + (b - a) * q; face(u - 0.035, u + 0.035, ya, yb, 0.06, FRAME); } face(a, b, ya + (yb - ya) * 0.68, ya + (yb - ya) * 0.68 + 0.06, 0.06, FRAME); }
          out(0, L, y + f - 0.3, y + f - 0.12, 0.14, trim); if (gf) face(0, L, y0, y + 0.35, 0.03, '#8c8982'); continue; }
        if (B.look === 'inn') { if (gf) { face(0.4, L - 0.4, y + 0.2, y + f - 0.4, 0.04, GLASS, 1, true); out(0, L, y + f - 0.35, y + f, 0.5, trim); continue; }
          for (let i = 0; i < bays; i++) { const a = U(i) + 0.35, b = U(i + 1) - 0.35; face(a, b, y + 0.12, y + f - 0.55, 0.03, GLASS, 1, true); face((a + b) / 2 - 0.04, (a + b) / 2 + 0.04, y + 0.12, y + f - 0.55, 0.05, FRAME); if (L > 6) { out(a - 0.2, b + 0.2, y - 0.02, y + 0.12, 0.95, trim); quad([at(a - 0.2, y + 0.12, 0.93), at(a - 0.2, y + 1.05, 0.93), at(b + 0.2, y + 1.05, 0.93), at(b + 0.2, y + 0.12, 0.93)], '#8b9698', 1, true); } } continue; }
        if (gf && B.look === 'grid' && B.fascia) { for (let i = 0; i < bays; i++) { face(U(i) + 0.15, U(i + 1) - 0.15, y + 0.15, y + f - 0.85, 0.03, '#36444a', 1, true); face(U(i + 0.5) - 0.04, U(i + 0.5) + 0.04, y + 0.15, y + f - 0.85, 0.05, FRAME); } out(0.1, L - 0.1, y + f - 0.75, y + f - 0.1, 0.35, B.fascia); continue; }
        for (let i = 0; i < bays; i++) { const m = U(i + 0.5), w = Math.min(1, bw * 0.3), ya = y + 0.95, yb = y + f - 0.75; face(m - w - 0.08, m + w + 0.08, ya - 0.08, yb + 0.08, 0.02, FRAME); face(m - w, m + w, ya, yb, 0.04, GLASS, 1, true); face(m - 0.035, m + 0.035, ya, yb, 0.06, FRAME); out(m - w - 0.14, m + w + 0.14, ya - 0.2, ya - 0.08, 0.12, trim); if (B.look === 'stone' && !gf && i % 2 === 0) { out(m - w - 0.25, m + w + 0.25, y + 0.35, y + 0.5, 0.75, '#8d7f6e'); for (const q of [-1, 1]) out(m + q * (w + 0.2) - 0.04, m + q * (w + 0.2) + 0.04, y + 0.5, y + 1.25, 0.74, '#5d564c'); face(m - w - 0.24, m + w + 0.24, y + 1.18, y + 1.27, 0.74, '#5d564c'); for (let q = 1; q < 7; q++) { const u = m - w - 0.2 + ((2 * w + 0.4) * q) / 7; face(u - 0.02, u + 0.02, y + 0.5, y + 1.2, 0.74, '#5d564c'); } } } }
      if (B.look === 'glass') { for (let i = 0; i <= bays; i++) out(Math.max(0, U(i) - 0.24), Math.min(L, U(i) + 0.24), y0, top + 0.2, 0.3, B.wall); if (B.fascia) out(0, L, base + f - 0.55, base + f + 0.25, 0.55, B.fascia); }
      if (B.look === 'stone') for (let k = 0; k * 0.42 < top - y0; k++) for (let i = 0; i < L / 0.95 - 1; i++) { const h = Math.abs(Math.sin(k * 12.9898 + i * 78.233 + e * 3.1) * 43758.5453) % 1; if (h > 0.55) continue; const u = i * 0.95 + (k % 2) * 0.45, y = y0 + k * 0.42; face(u + 0.02, Math.min(L, u + 0.93), y + 0.02, y + 0.4, 0.008, ['#887a6b', '#a89a87', '#7b6e62', '#b2a591'][Math.floor(h * 7.2) % 4]); }
    });
    // 옥상과 계단실
    const o = S.pos.length / 3; c.set(B.roof); for (const [x, z] of P) { S.pos.push(x, top, z); S.col.push(c.r, c.g, c.b); } for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), [])) S.idx.push(o + i, o + k, o + j);
    const t = B.r ? (B.r[4] * Math.PI) / 180 : 1.13, u = Math.cos(t), v = Math.sin(t); for (const [p, q, w, d, h] of B.hut ?? []) { const at = (a: number, b: number, y: number): V3 => [mx + u * (p + a) - v * (q + b), y, mz + v * (p + a) + u * (q + b)], C: P2[] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; C.forEach(([a, b], i) => { const [a2, b2] = C[(i + 1) % 4]; quad([at(a, b, top), at(a, b, top + h), at(a2, b2, top + h), at(a2, b2, top)], B.wall, 0.88 + (i % 2) * 0.08); }); quad(C.map(([a, b]) => at(a, b, top + h)), B.roof, 0.95); }
    for (const q of B.solar ?? []) { const Q = Array.from({ length: 4 }, (_, i): P2 => [q[i * 2], q[i * 2 + 1]]), at = (a: number, b: number, o: number): V3 => { const m = (i: 0 | 1) => (Q[0][i] * (1 - a) + Q[1][i] * a) * (1 - b) + (Q[3][i] * (1 - a) + Q[2][i] * a) * b; return [m(0), top + 0.9 + o + b * 0.5, m(1)]; }, k = (a: number, b: number) => Math.max(2, Math.round(Math.hypot(Q[b][0] - Q[a][0], Q[b][1] - Q[a][1]) / 1.15)), nu = k(0, 1), nv = k(1, 2); quad([at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0)], '#b4bcc2'); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) quad([at((i + 0.06) / nu, (j + 0.06) / nv, 0.03), at((i + 0.94) / nu, (j + 0.06) / nv, 0.03), at((i + 0.94) / nu, (j + 0.94) / nv, 0.03), at((i + 0.06) / nu, (j + 0.94) / nv, 0.03)], '#3a4c66', 1, true); }
    const wall = new THREE.Mesh(geometry(S, false), WALLS), glass = G.idx.length ? new THREE.Mesh(geometry(G, false), PANES) : null; wall.castShadow = wall.receiveShadow = true; group.add(wall); if (glass) { glass.receiveShadow = true; group.add(glass); }
  });
}
const WALLS = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }), 0.7), PANES = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.25, side: THREE.DoubleSide });

/** 찻길과 건물, 다리 위에는 풀과 나무를 심지 않는다 */
export function cityCover(field: TerrainField): (x: number, z: number) => boolean {
  const polys: P2[][] = [...PLANS, CROSSING, [...FLARE, [27276, 25978], [27277.3, 25993], [27284.2, 26006.3], [27300, 26019.5], ...PATH_LEFT]], side = (S: Spot[], l: (p: Spot) => number, r: (p: Spot) => number) => polys.push([...S.map((p): P2 => [p.x - p.tz * l(p), p.z + p.tx * l(p)]), ...S.map((p): P2 => [p.x - p.tz * r(p), p.z + p.tx * r(p)]).reverse()]);
  if (near(field, 29740, 27000) || near(field, 30000, 27175)) for (const S of streets(field)) for (let i = 0; i < S.length - 1; i += 6) side(S.slice(i, i + 7), (p) => p.v[0], (p) => p.v[1] + 2.3);
  if (near(field, 27285, 26000)) { const S = track(RIVERWAY, 1.5); for (let i = 0; i < S.length - 1; i += 6) side(S.slice(i, i + 7), () => -5.6, (p) => (p.z < 25992 ? 6.8 : 7)); polys.push(Array.from({ length: 24 }, (_, i): P2 => [ROUND.x + Math.cos((i * Math.PI) / 12) * ROUND.r, ROUND.z + Math.sin((i * Math.PI) / 12) * ROUND.r])); }
  const B = polys.map((P) => ({ P, x0: Math.min(...P.map((p) => p[0])) - 0.3, x1: Math.max(...P.map((p) => p[0])) + 0.3, z0: Math.min(...P.map((p) => p[1])) - 0.3, z1: Math.max(...P.map((p) => p[1])) + 0.3 }));
  // 32m 칸마다 걸치는 다각형만 본다
  const SITE = 32, key = (i: number, j: number) => i * 100003 + j, cells = new Map<number, typeof B>(); for (const b of B) for (let i = Math.floor(b.x0 / SITE); i <= Math.floor(b.x1 / SITE); i++) for (let j = Math.floor(b.z0 / SITE); j <= Math.floor(b.z1 / SITE); j++) { const k = key(i, j), l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); }
  return (x, z) => !!cells.get(key(Math.floor(x / SITE), Math.floor(z / SITE)))?.some(({ P, x0, x1, z0, z1 }) => { if (x < x0 || x > x1 || z < z0 || z > z1) return false; let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) o = !o; return o; });
}
