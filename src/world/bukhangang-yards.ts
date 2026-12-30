import type { Pace } from '../core/pace';
import * as THREE from 'three';
import { lerp, rng, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { boulders, rockMaterial } from './cliffs';
import { BUKHANGANG_YARDS } from '../core/bukhangang-at';
import { YARDS, type YardMat } from '../sections/bukhangang.yards';
import type { SectionData, SectionDef, WaysideDef } from '../sections/types';
import { roadWidth } from '../core/road-width';
import { FAR_CLEAR } from './bukhangang-far';
import { SOLAR_CLEAR } from './bukhangang-solar';
import type { CropLook } from './crops';
import { Strands } from './bukhangang-strand';
import { atEnd } from './bukhangang-end';

/** 북한강 길가의 마당과 골목, 주차장. 자료(sections/bukhangang.yards.ts)는 모두 지도 좌표라 노선을 다듬어도 자리가 바뀌지 않는다.
 *  나무와 덤불처럼 노선 거리로 심는 것은 조각을 불러올 때 그때의 노선으로 거리를 잰다(yardRows) */
type Pt = [number, number];
const pairs = (p: readonly number[]) => { const o: Pt[] = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const inside = (p: readonly number[], x: number, z: number) => { let on = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) on = !on; return on; };
/** 조각의 노선에서 r 안에 있는 자료만 고른다 */
const nearBy = (route: Route, p: readonly number[], r = 330) => { for (let i = 0; i < p.length; i += 8) if (route.nearest(p[i], p[i + 1], r)) return true; return false; };

/** 나무와 덤불 띠를 조각의 노선 거리로 바꾼다. 마당에 걸친 줄나무와 덤불은 workCover 가 비운다 */
export function yardRows(def: SectionDef, course: Route): SectionDef {
  if (def.id !== 'bukhangang') return def; const add: WaysideDef[] = [], length = course.length + (atEnd(course) ? 116 : 0);
  // 노선이 끝난 뒤(신매대교 앞)의 나무는 끝에서 곧게 늘인 거리로 적는다. 심는 쪽(canal-east.ts 의 reach)도 같은 식으로 편다
  const route = { length, nearest: (x: number, z: number, far: number) => { const h = course.nearest(x, z, far); if (!h || length === course.length || h.s < course.length - 0.5) return h; const e = course.at(course.length), dx = x - e.x, dz = z - e.z, k = dx * e.tx + dz * e.tz; return k > 0 ? { ...h, s: course.length + k, lateral: dz * e.tx - dx * e.tz } : h; } };
  /** 가평역 앞마당은 노선에서 260~340m 떨어져 있다. 그 네모 안의 나무만 멀리서도 심는다 */ const far = (x: number, z: number, d: number) => (x > 17690 && x < 17840 && z > -30690 && z < -30560 ? 380 : d);
  for (const [belt, list] of [[false, YARDS.trees], [true, YARDS.belts]] as const) for (const [species, size, ...p] of list) for (const [x, z] of pairs(p)) { const h = route.nearest(x, z, far(x, z, 200)); if (h && h.s > 0.5 && h.s < route.length - 0.5 && (belt || !(def.wayside ?? []).some((w) => w.kind === 'trees' && h.s > w.from - 3 && h.s < w.to + 3 && Math.abs(w.lat - h.lateral) < 3.5))) add.push({ kind: 'trees', from: h.s, to: h.s + 1, lat: h.lateral, gap: 8, size, species, ...(belt ? { belt } : {}) }); }
  for (const [leaf, w, high, ...p] of YARDS.hedges) { const q = pairs(p); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < n; k++) {
    const m = route.nearest(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), 120), o = route.nearest(lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n), 120); if (!m || !o || m.s < 0.5 || o.s > route.length - 0.5) continue;
    let s0 = Math.min(m.s, o.s), s1 = Math.max(m.s, o.s), l0 = Math.min(m.lateral, o.lateral) - w / 2, l1 = Math.max(m.lateral, o.lateral) + w / 2; if (s1 - s0 > 9) continue; // 굽이 안쪽에서 거리가 건너뛴 자리
    if (s1 - s0 < w * 0.7) { const c = (s0 + s1) / 2; s0 = c - w * 0.35; s1 = c + w * 0.35; } else if (l1 - l0 > w * 1.4) { const c = (l0 + l1) / 2; l0 = c - w * 0.7; l1 = c + w * 0.7; }
    add.push({ kind: 'green', from: s0, to: s1, lat: [l0, l1], h: high, leaf });
  } } }
  for (const [look, ...p] of YARDS.crops ?? []) add.push(...cropRows(def, course, look, p));
  return add.length ? { ...def, wayside: [...(def.wayside ?? []), ...add] } : def;
}
/** 좌표로 적은 밭 하나를 노선을 따라 3m 마다 자른 단면으로 재고, 양 끝이 곧은 동안 한 띠로 잇는다. 이미 있는 밭과 겹치는 곳은 뺀다 */
function cropRows(def: SectionDef, route: Route, look: CropLook, p: readonly number[]): WaysideDef[] {
  const v = pairs(p).map(([x, z]) => route.nearest(x, z, 200)); if (!v.some((h) => h && h.s > 0.5 && h.s < route.length - 0.5)) return [];
  const hit = v.filter((h) => h !== null), s0 = Math.max(0, Math.min(...hit.map((h) => h.s)) - 20), s1 = Math.min(route.length, Math.max(...hit.map((h) => h.s)) + 20), ls = hit.map((h) => h.lateral), l0 = Math.min(...ls) - 8, l1 = Math.max(...ls) + 8, D = 3, F = 0.5;
  const old = (def.wayside ?? []).filter((w): w is Extract<WaysideDef, { kind: 'crop' }> => w.kind === 'crop' && w.to > s0 && w.from < s1), cuts: ([number, number] | null)[] = [], out: WaysideDef[] = [];
  for (let s = s0; s <= s1; s += D) {
    let a = NaN, b = NaN, best: [number, number] | null = null;
    for (let l = l0; l <= l1 + F; l += F) {
      const q = route.offset(s, l), on = l <= l1 && Math.abs(l) > 4.2 && Math.abs(l) < 105 && inside(p, q.x, q.z) && !old.some((w) => s > w.from - 1 && s < w.to + 1 && l > Math.min(...w.lat) - 1 && l < Math.max(...w.lat) + 1) && (Math.abs(l) < 25 || Math.abs((route.nearest(q.x, q.z, 120)?.s ?? -99) - s) < 4);
      if (on) { if (Number.isNaN(a)) a = l; b = l; } else if (!Number.isNaN(a)) { if (b - a > (best ? best[1] - best[0] : 2)) best = [a, b]; a = NaN; }
    }
    cuts.push(best);
  }
  const near = (i: number, j: number) => { const a = cuts[i], b = cuts[j]; return !!a && !!b && Math.abs(a[0] - b[0]) < 9 && Math.abs(a[1] - b[1]) < 9; };
  for (let i = 0; i < cuts.length - 1; ) {
    if (!near(i, i + 1)) { i++; continue; }
    const a = cuts[i]!; let j = i + 1;
    while (j + 1 < cuts.length && near(j, j + 1)) { const b = cuts[j + 1]!; let ok = true; for (let k = i + 1; k <= j && ok; k++) { const u = (k - i) / (j + 1 - i), c = cuts[k]!; ok = Math.abs(lerp(a[0], b[0], u) - c[0]) < 0.8 && Math.abs(lerp(a[1], b[1], u) - c[1]) < 0.8; } if (!ok) break; j++; }
    const b = cuts[j]!; out.push({ kind: 'crop', from: s0 + i * D, to: s0 + j * D, lat: [...a], lat2: [...b], join: [i > 0 && near(i - 1, i), j + 1 < cuts.length && near(j, j + 1)], look, near: 14, ...(look === 'rice' ? { tone: [1.35, 1.25, 1] as [number, number, number] } : {}) }); i = j;
  }
  return out;
}

/** 건물의 바닥꼴을 사방 1.2m 넓힌 네모. 줄나무가 지붕을 뚫지 않게 비운다 */
const FEET = BUKHANGANG_YARDS.flatMap((q) => (q.feet ?? []).map(([e, n, a, w, l]) => { const c = Math.cos((a * Math.PI) / 180), k = Math.sin((a * Math.PI) / 180); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => { const u = i * (w / 2 + 1.2), v = j * (l / 2 + 1.2); return [q.at![0] + e + u * c + v * k, q.at![1] - n + u * k - v * c]; }); }));
/** 저절로 나는 풀과 나무를 비울 자리: 바닥과 비움 자리 */
export function yardsClear(route: Route, data?: SectionData): (x: number, z: number) => boolean {
  // 0~28km 에서 자전거길로 들어오는 샛길: 길섶 풀이 덮지 않게 포장 폭만큼 비운다. 나란히 가는 길은 참고 자료대로 심은 풀이 있어 그대로 둔다
  const links: number[][] = []; for (const r of data?.vector.roads ?? []) if (!r.b) for (let i = 2; i < r.p.length; i += 2) {
    const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 8); if (!n || az < -23330 || ax > 11300) continue; const w = roadWidth(r.k) / 2 + 0.2, u = (-(bz - az) / L) * w, v = ((bx - ax) / L) * w;
    for (let k = 0; k < n; k++) { const [x, z, X, Z] = [lerp(ax, bx, k / n), lerp(az, bz, k / n), lerp(ax, bx, (k + 1) / n), lerp(az, bz, (k + 1) / n)], h = route.nearest((x + X) / 2, (z + Z) / 2, 34); if (!h) continue; const t = route.at(h.s); if (Math.abs(((bx - ax) * t.tz - (bz - az) * t.tx) / L) > 0.4) links.push([x + u, z + v, x - u, z - v, X - u, Z - v, X + u, Z + v]); }
  }
  for (const w of data?.def.wayside ?? []) if (w.kind === 'path') for (let i = 1; i < w.pts.length; i++) {
    const a = route.offset(...w.pts[i - 1]), b = route.offset(...w.pts[i]), L = Math.hypot(b.x - a.x, b.z - a.z); if (!L || a.z < -23330 || a.x > 11300) continue; const u = (-(b.z - a.z) / L) * (w.w / 2 + 0.25), v = ((b.x - a.x) / L) * (w.w / 2 + 0.25); links.push([a.x + u, a.z + v, a.x - u, a.z - v, b.x - u, b.z - v, b.x + u, b.z + v]);
  }
  const list = [...links, ...YARDS.lots.filter((q) => q[0] !== 'grass').map(([, , ...p]) => p), ...YARDS.clear, ...SOLAR_CLEAR, ...FAR_CLEAR, ...FEET].filter((p) => nearBy(route, p)).map((p) => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2 === 1); return { p, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }; });
  // 풀잎마다 묻는 물음이라 16m 칸에 나누어 담는다
  const cells = new Map<number, typeof list>(), key = (x: number, z: number) => (Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096;
  for (const q of list) for (let i = Math.floor(q.a / 16); i <= Math.floor(q.b / 16); i++) for (let j = Math.floor(q.c / 16); j <= Math.floor(q.d / 16); j++) { const k = key(i * 16, j * 16), c = cells.get(k); if (c) c.push(q); else cells.set(k, [q]); }
  const bars = data ? Strands.of(data) : null;
  return (x, z) => (bars?.clear(x, z) || !!cells.get(key(x, z))?.some((q) => x > q.a && x < q.b && z > q.c && z < q.d && inside(q.p, x, z)));
}

/** 포장 위로 번지는 풀을 비울 자리: 마당과 산책로, 그리고 0~28km 는 자전거길 포장 안쪽 */
export function spreadClear(field: { route: Route; data: SectionData }): (x: number, z: number) => boolean {
  const { route } = field, lots = yardsClear(route, field.data), off = field.data.part?.from ?? 0;
  return (x, z) => { if (lots(x, z)) return true; const h = off < 28100 ? route.nearest(x, z, 8) : null; if (!h || h.s + off > 28100) return false; const [l, r] = route.edge(h.s); return h.lateral > l - 0.2 && h.lateral < r + 0.2; };
}

export interface YardsKit { skin: (k: YardMat) => [THREE.Material, number]; mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh; line: THREE.Material; solid: THREE.Material; height: (x: number, z: number) => number; water: number }
/** 잘게 나눈 바닥은 같은 꼭짓점의 땅 높이를 예닐곱 번 묻는다. 바로 앞에 물은 자리들을 외워 둔다. 답은 그대로다 */
const recall = (f: (x: number, z: number) => number) => {
  const N = 1 << 15, X = new Float64Array(N).fill(NaN), Z = new Float64Array(N), Y = new Float64Array(N);
  return (x: number, z: number) => { const i = (Math.imul(Math.floor(x * 512), 73856093) ^ Math.imul(Math.floor(z * 512), 19349663)) >>> 17; if (X[i] === x && Z[i] === z) return Y[i]; X[i] = x; Z[i] = z; return (Y[i] = f(x, z)); };
};
export async function buildYards(pace: Pace, route: Route, base: YardsKit) {
  const kit: YardsKit = { ...base, height: recall(base.height) };
  /** 길 옆 6m 는 길 높이, 그 밖은 땅 높이 */
  const at = (x: number, z: number, rise: number, low = rise > 0 && rise < 0.01) => { const h = route.nearest(x, z, 10), g = kit.height(x, z) + 0.05; const y = h ? lerp(h.y + 0.002, Math.max(g, h.y - 0.4), smoothstep(5, 10, h.d)) : g; return (h && h.d < 3.2 ? y : Math.max(y, g, /* 0 과 0.01 사이로 적은 것은 네거리의 칠과 바닥: 지도 찻길(땅에서 0.10) 바로 위에 눕힌다 */ low ? g + 0.058 : -1e9)) + rise; };
  const over = (x: number, z: number, rise: number, mat: YardMat) => (mat === 'plank' || mat === 'coral' ? Math.max(at(x, z, rise), kit.water + 0.5) : /* 밭흙은 길보다 낮은 비탈에서도 땅에 붙는다 */ mat === 'loam' && (route.nearest(x, z, 10)?.d ?? 99) > 4.5 ? kit.height(x, z) + 0.05 + rise : at(x, z, rise));
  const geo = (pos: number[], extra?: { uv?: number[]; color?: number[] }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (extra?.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(extra.uv, 2)); if (extra?.color) g.setAttribute('color', new THREE.Float32BufferAttribute(extra.color, 3)); return g; };
  const flat = (g: THREE.BufferGeometry) => { g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g; };
  /** 같은 재질을 300m 네모마다 한 메시로 */
  const cells = <V>() => new Map<string, V>(), key = (p: readonly number[], k: string) => `${Math.floor(p[0] / 300)}|${Math.floor(p[1] / 300)}|${k}`;
  // ---- 바닥 ----
  const floors = cells<{ k: YardMat; pos: number[]; uv: number[] }>();
  for (const [mat, rise, ...p] of YARDS.lots) { if (pace.due) await pace.rest();
    if (!nearBy(route, p)) continue; const [, size] = kit.skin(mat), v = pairs(p).map(([x, z]) => new THREE.Vector2(x, z)), id = key(p, mat), c = floors.get(id) ?? { k: mat, pos: [], uv: [] }; floors.set(id, c);
    const cut = (a: THREE.Vector2, b: THREE.Vector2, d: THREE.Vector2) => {
      const e = [a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)], i = e.indexOf(Math.max(...e)), q = [a, b, d], A = q[i], B = q[(i + 1) % 3], C = q[(i + 2) % 3];
      const bulge = e[i] > 0.8 && kit.height((A.x + B.x) / 2, (A.y + B.y) / 2) - (kit.height(A.x, A.y) + kit.height(B.x, B.y)) / 2 > 0.03; // 볼록한 비탈에서는 풀밭이 뚫고 나오지 않게 더 잘게
      if (bulge || e[i] > 3.4 || (e[i] > 1.8 && route.nearest(A.x, A.y, 14))) { const M = A.clone().add(B).multiplyScalar(0.5); cut(A, M, C); cut(M, B, C); return; }
      for (const o of (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0 ? [a, d, b] : [a, b, d]) { c.pos.push(o.x, over(o.x, o.y, rise, mat), o.y); c.uv.push(o.x / size, o.y / size); }
    };
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(v, [])) cut(v[i], v[j], v[l]);
  }
  for (const c of floors.values()) { if (pace.due) await pace.rest(); kit.mesh(flat(geo(c.pos, { uv: c.uv })), kit.skin(c.k)[0]).userData.floor = true; }
  // ---- 칠한 줄과 이랑: 땅을 따라 눕힌 띠 ----
  const lines = cells<{ pos: number[]; color: number[] }>(), tone = new THREE.Color();
  const walk = (p: readonly number[], w: number, step: number, put: (a: Pt, b: Pt, c: Pt, d: Pt, end: number) => void) => { const q = pairs(p); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.ceil(L / step)), u = (-(b[1] - a[1]) / L) * (w / 2), v = ((b[0] - a[0]) / L) * (w / 2); for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), X = lerp(a[0], b[0], (k + 1) / n), Z = lerp(a[1], b[1], (k + 1) / n); put([x + u, z + v], [x - u, z - v], [X - u, Z - v], [X + u, Z + v], (i === 1 && k === 0 ? 1 : 0) + (i === q.length - 1 && k === n - 1 ? 2 : 0)); } } };
  for (const [color, w, rise, ...p] of YARDS.lines) { if (pace.due) await pace.rest();
    if (!nearBy(route, p)) continue; const id = key(p, 'l'), c = lines.get(id) ?? { pos: [], color: [] }; lines.set(id, c); tone.set(color);
    walk(p, w, 2, (a, b, d, e) => { for (const o of [a, d, b, a, e, d]) { c.pos.push(o[0], at(o[0], o[1], rise + 0.012, rise > 0 && rise < 0.01), o[1]); c.color.push(tone.r, tone.g, tone.b); } });
  }
  for (const c of lines.values()) { const g = flat(geo(c.pos, { color: c.color })), y = c.pos; for (let i = 0; i < y.length; i += 9) if ((y[i + 5] - y[i + 2]) * (y[i + 6] - y[i]) - (y[i + 3] - y[i]) * (y[i + 8] - y[i + 2]) < 0) { const P = g.attributes.position.array as Float32Array; for (let k = 0; k < 3; k++) [P[i + 3 + k], P[i + 6 + k]] = [P[i + 6 + k], P[i + 3 + k]]; } kit.mesh(g, kit.line); }
  // ---- 턱과 담 ----
  const solids = cells<{ pos: number[]; color: number[] }>();
  for (const [color, w, high, ...p] of YARDS.walls) { if (pace.due) await pace.rest();
    if (!nearBy(route, p)) continue; const id = key(p, 'w'), c = solids.get(id) ?? { pos: [], color: [] }; solids.set(id, c); tone.set(color);
    walk(p, w, 3, (a, b, d, e, end) => {
      const f = ([x, z]: Pt, y: number): [number, number, number] => [x, at(x, z, y), z], quad = (A: number[], B: number[], C: number[], D: number[], k: number) => { for (const o of [A, B, C, A, C, D]) { c.pos.push(...o); c.color.push(tone.r * k, tone.g * k, tone.b * k); } };
      const lo = -0.5; quad(f(a, high), f(e, high), f(d, high), f(b, high), 1); quad(f(a, lo), f(e, lo), f(e, high), f(a, high), 0.9); quad(f(d, lo), f(b, lo), f(b, high), f(d, high), 0.9);
      if (end & 1) quad(f(b, lo), f(a, lo), f(a, high), f(b, high), 0.86); if (end & 2) quad(f(e, lo), f(d, lo), f(d, high), f(e, high), 0.86);
    });
  }
  for (const c of solids.values()) { const g = geo(c.pos, { color: c.color }); g.computeVertexNormals(); kit.mesh(g, kit.solid, true); }
  // ---- 화단을 두른 큰 돌 ----
  const kinds = YARDS.rocks.length ? boulders().map((g) => (g.index ? g.toNonIndexed() : g)) : [], heaps = cells<{ pos: number[]; nor: number[]; color: number[]; uv: number[] }>();
  for (const [color, size, ...p] of YARDS.rocks) { if (pace.due) await pace.rest();
    if (!nearBy(route, p)) continue; const id = key(p, 'r'), c = heaps.get(id) ?? { pos: [], nor: [], color: [], uv: [] }, r = rng(Math.round(Math.abs(p[0] + p[1]))), q = pairs(p), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), turn = new THREE.Euler(); heaps.set(id, c); tone.set(color);
    let left = 0; for (let i = 1; i < q.length; i++) {
      const [a, b] = [q[i - 1], q[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), way = Math.atan2(b[0] - a[0], b[1] - a[1]); let d = left;
      while (d < L) {
        const w = size * (0.95 + r() * 0.75), h = size * (0.72 + r() * 0.36), x = lerp(a[0], b[0], d / L) + (r() - 0.5) * 0.2, z = lerp(a[1], b[1], d / L) + (r() - 0.5) * 0.2, g = kinds[Math.floor(r() * 3) % 3];
        M.makeRotationFromEuler(turn.set(0, way + (r() - 0.5) * 0.5 + (r() < 0.5 ? Math.PI : 0), 0)).scale(v.set(size * 0.75, h, w)).setPosition(x, at(x, z, h * 0.22), z); N.getNormalMatrix(M); const k = 0.86 + r() * 0.28;
        const P = g.attributes.position, O = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv;
        for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j).applyMatrix4(M); c.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(O, j).applyMatrix3(N).normalize(); c.nor.push(v.x, v.y, v.z); c.color.push(C.getX(j) * tone.r * k, C.getY(j) * tone.g * k, C.getZ(j) * tone.b * k); c.uv.push(U.getX(j) * size, U.getY(j) * size); }
        d += w * 1.12 + r() * 0.08;
      }
      left = d - L;
    }
  }
  for (const c of heaps.values()) { const g = geo(c.pos, { uv: c.uv, color: c.color }); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3)); kit.mesh(g, rockMaterial(), true); }
}
