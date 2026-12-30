import * as THREE from 'three';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import type { RoadBed } from '../core/road-bed';
import type { Route } from '../core/route';
import type { SectionData } from '../sections/types';
import { JOJONG, JOJONG_EYOTS, JOJONG_FOOT, JOJONG_ISLES, JOJONG_SILLS, JOJONG_TAILS } from '../sections/bukhangang.jojong';
import { beamMatrix, box, cyl, merge, tint } from './geo';

/** 조종천 23.1~24.65km: 물가 두 줄로 두른 물과 그 바닥. 자료(sections/bukhangang.jojong.ts)는 세계 좌표다 */
const CELL = 16, REACH = 24, /** 물가의 기울기 */ SLOPE = 0.42, key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
/** 물 한 토막: 네 귀(바깥 위, 바깥 아래, 안쪽 아래, 안쪽 위)와 물 높이 둘. end 는 다른 물과 만나는 끝 */
interface Bit { p: number[]; ya: number; yb: number; end: boolean; /** 호수에 잠긴 물길 */ tail: boolean; /** 여울 위의 고인 물 */ pool: boolean; /** 위쪽과 아래쪽 끝의 물 짙기. 다른 물빛과 만나는 자리에서 서서히 옅어진다 */ fade: [number, number] }
/** 둘째 줄은 위 끝에서, 섬 양쪽 여울은 호수에 드는 끝에서 옅어진다 */
function fade(c: number, k: number, n: number) { return c === 1 ? Math.min(1, k / 4) : c > 2 ? clamp((n - 1 - JOJONG_TAILS[c] - k) / 2, 0, 1) : 1; }
const bits: Bit[] = JOJONG.flatMap((q, c) => { const o: Bit[] = []; for (let i = 5; i < q.length; i += 5) o.push({ p: [q[i - 5], q[i - 4], q[i], q[i + 1], q[i + 2], q[i + 3], q[i - 3], q[i - 2]], ya: q[i - 1], yb: q[i + 4], end: c === 0 ? i < 10 : c !== 2 && i > q.length - 15, tail: i / 5 >= q.length / 5 - JOJONG_TAILS[c], pool: c === 0, fade: [fade(c, i / 5 - 1, q.length / 5), fade(c, i / 5, q.length / 5)] }); return o; });
let grid: Map<number, number[]> | undefined;
const cells = () => {
  const g = new Map<number, number[]>();
  bits.forEach(({ p }, n) => { const X = [p[0], p[2], p[4], p[6]], Z = [p[1], p[3], p[5], p[7]]; for (let i = Math.floor((Math.min(...X) - REACH) / CELL); i <= Math.floor((Math.max(...X) + REACH) / CELL); i++) for (let j = Math.floor((Math.min(...Z) - REACH) / CELL); j <= Math.floor((Math.max(...Z) + REACH) / CELL); j++) { const k = key(i, j), c = g.get(k); if (c) c.push(n); else g.set(k, [n]); } });
  return g;
};
const off = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const u = bx - ax, v = bz - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v || 1), 0, 1); return Math.hypot(x - ax - u * t, z - az - v * t); };
/** 꼴이 있는 섬(JOJONG_ISLES) 안쪽으로 들어온 거리. 밖은 음수 */
const isles = JOJONG_ISLES.map((p) => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2 === 1); return { p, a: Math.min(...X) - 6, b: Math.max(...X) + 6, c: Math.min(...Z) - 6, d: Math.max(...Z) + 6 }; });
function within(p: number[], x: number, z: number) { let on = false, d = 99; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) on = !on; d = Math.min(d, off(x, z, p[j], p[j + 1], p[i], p[i + 1])); } return on ? d : -d; }
/** 물가에서 떨어진 거리(물 안은 음수)와 물 높이. 물에서 24m 밖이면 null */
export function jojongAt(x: number, z: number): { e: number; y: number; end: boolean; tail: boolean; /** 물 위로 나온 갈대 무더기 */ eyot?: boolean } | null {
  const c = (grid ??= cells()).get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!c) return null; let d = REACH, y = 0, wet = false, end = false, tail = false;
  for (const n of c) {
    const { p, ya, yb, end: tip, tail: low } = bits[n]; let on = false; for (let i = 0, j = 6; i < 8; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) on = !on;
    const near = Math.min(off(x, z, p[0], p[1], p[2], p[3]), off(x, z, p[6], p[7], p[4], p[5])); if (!on && (wet || near >= d)) { d = Math.min(d, wet ? near : d); continue; }
    const ax = (p[0] + p[6]) / 2, az = (p[1] + p[7]) / 2, u = (p[2] + p[4]) / 2 - ax, v = (p[3] + p[5]) / 2 - az; y = lerp(ya, yb, clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1)); d = on && !wet ? Math.min(near, d) : Math.min(d, near); wet ||= on; end = tip; tail = low;
  }
  if (!wet) return d < REACH ? { e: d, y, end, tail } : null;
  let e = -d; for (const [a, b, r] of JOJONG_EYOTS) e = Math.max(e, Math.min(2.6, r - Math.hypot(x - a, z - b))); for (const q of isles) if (x > q.a && x < q.b && z > q.c && z < q.d) e = Math.max(e, Math.min(2.6, within(q.p, x, z))); return { e, y, end, tail, eyot: e > 0 };
}
/** 호수로 드는 두 여울: 15m 칸의 물가 자료를 물가 줄에 맞춘다. 물빛이 이 자료로 짙어진다 */
export function jojongShore({ vector: { grid: { x0, z0, cell, w, h } }, shore, cover }: SectionData) {
  const I = (x: number) => clamp(Math.round((x - x0) / cell), 0, w - 1), J = (z: number) => clamp(Math.round((z - z0) / cell), 0, h - 1);
  for (let j = J(-20830); j <= J(-20600); j++) for (let i = I(8840); i <= I(9010); i++) {
    const c = jojongAt(x0 + i * cell, z0 + j * cell), k = j * w + i; if (!c || c.end || c.y > 25.1) continue; const v = shore[k] - 128;
    shore[k] = 128 + Math.round(c.e < 0 ? Math.min(v, c.e - 2) : Math.max(v, Math.min(c.e, 12))); if (cover) cover[k] = c.e < 0 ? 6 : cover[k] === 6 ? 0 : cover[k];
  }
}
/** 이 조각에 조종천이 걸치면 강바닥을 파는 식. 자전거길과 찻길의 바닥은 건드리지 않는다 */
export function jojongGround(route: Route, roads: RoadBed): ((x: number, z: number, y: number) => number) | null {
  if (!JOJONG.some((q) => { for (let i = 0; i < q.length; i += 25) if (route.nearest(q[i], q[i + 1], 330)) return true; return false; })) return null;
  return (x, z, y) => {
    const c = jojongAt(x, z); if (!c) return y; const { e, y: L } = c;
    /* 물가 줄에서 물 높이와 같게 두고 양쪽으로 고르게 기울인다. 턱을 두면 2.5m 땅 그물의 칸마다 물가가 톱니가 된다 */ let v = e <= 0 ? !c.end && L < 25.1 ? /* 호수로 드는 물길: 깊은 땅은 canopy.ts 가 5m 네모로 지워 물에 네모난 얼룩이 비친다. 지워지지 않는 1.1m 까지만 판다 */ L + Math.max(-1.1, e * SLOPE) : Math.min(c.end ? y : /* 자료의 바닥이 깊은 곳도 물가에서는 같은 기울기로 내려간다 */ Math.max(y, L + e * SLOPE), L + Math.max(-1.15, e * SLOPE)) : lerp(clamp(y, c.end ? -99 : L + Math.min(c.tail ? 1.6 : 0.3, e * SLOPE) - (c.tail ? 0 : Math.max(0, e - 3) * 0.4), L + e * SLOPE), y, smoothstep(12, REACH, e)); if (v === y) return y;
    const h = route.nearest(x, z, 12); if (h && !h.bridge) { const [l, r] = route.edge(h.s); v = lerp(y, v, smoothstep(0.9, 3.4, Math.max(l - h.lateral, h.lateral - r))); }
    const o = roads.nearestWay(x, z, 12); return o ? lerp(y, v, smoothstep(0.6, 3, o.d - roads.ways[o.id].half)) : v;
  };
}
/** 물 면과, 물에 거의 잠긴 돌 턱 */
export function buildJojong(route: Route, water: (pool: boolean) => THREE.Material, mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh, solid: THREE.Material) {
  const pools: number[] = [], runs: number[] = [], thin: number[] = [], tone: number[] = [];
  for (const { p, ya, yb, pool, fade: [fa, fb] } of bits) { if (fa + fb === 0) continue; const soft = fa < 1 || fb < 1, pos = pool ? pools : soft ? thin : runs;
    if (!route.nearest(p[0], p[1], 330) && !route.nearest(p[6], p[7], 330)) continue;
    // 물가 밖으로 1.6m 넓게 깔고 땅이 가린다
    const rim = (ax: number, az: number, bx: number, bz: number) => { const l = Math.hypot(ax - bx, az - bz) || 1, u = ((ax - bx) / l) * 1.6, v = ((az - bz) / l) * 1.6; return [ax + u, az + v, bx - u, bz - v]; };
    const a = rim(p[0], p[1], p[6], p[7]), b = rim(p[2], p[3], p[4], p[5]), n = 4, at = (q: number[], y: number, t: number) => [lerp(q[0], q[2], t), y, lerp(q[1], q[3], t)];
    for (let i = 0; i < n; i++) { const A = at(a, ya, i / n), B = at(a, ya, (i + 1) / n), C = at(b, yb, i / n), D = at(b, yb, (i + 1) / n); pos.push(...A, ...C, ...B, ...B, ...C, ...D); if (soft) for (const f of [fa, fb, fa, fa, fb, fb]) tone.push(1, 1, 1, f); }
  }
  for (const pos of [pools, runs, thin]) if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const m = water(pos === pools); if (pos === thin) { g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); m.vertexColors = m.transparent = true; m.depthWrite = false; } const o = mesh(g, m); if (pos === thin) o.renderOrder = 9; // 호수 면(8) 뒤에 그린다
  }
  for (const [x, z, X, Z, y, n] of JOJONG_SILLS) if (route.nearest((x + X) / 2, (z + Z) / 2, 330)) {
    const r = rng(n * 7), list: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const k = (i + r() * 0.9) / n, w = 0.28 + r() * 0.5, h = 0.16 + r() * 0.12; list.push(tint(new THREE.IcosahedronGeometry(1, 1), ['#3f4239', '#494b42', '#383b33'][i % 3], new THREE.Matrix4().makeRotationY(r() * 3).scale(new THREE.Vector3(w, h, w * (0.6 + r() * 0.3))).setPosition(lerp(x, X, k) + (r() - 0.5) * 1.6, y - h - 0.02 + r() * 0.07, lerp(z, Z, k)))); }
    mesh(merge(list), solid);
  }
}

/** 26.11km 조종천을 건너는 흰 난간의 보행 다리와 가운데의 둥근 마당. 자리와 폭은 참고 자료, 교각과 난간의 살과 높이는 어림이다 */
export function buildJojongFoot(route: Route, height: (x: number, z: number) => number, mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh, solid: THREE.Material) {
  const { from, to, mid, ring, wide } = JOJONG_FOOT; if (!route.nearest(mid[0], mid[1], 330)) return; const near = route.nearest(from[0], from[1], 20), y0 = near ? near.y - 0.01 : height(...from) + 0.1, y1 = height(...to) + 0.12;
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), u = (to[0] - from[0]) / L, v = (to[1] - from[1]) / L, W = wide / 2, white = '#e4e5e1', g: THREE.BufferGeometry[] = [], one = new THREE.BoxGeometry(1, 1, 1);
  const V = (d: number, l: number, h: number) => new THREE.Vector3(from[0] + u * d - v * l, lerp(y0, y1, d / L) + h, from[1] + v * d + u * l), bar = (c: string, a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) => g.push(tint(one, c, beamMatrix(a, b, w, h)));
  const c = (mid[0] - from[0]) * u + (mid[1] - from[1]) * v, side = (mid[0] - from[0]) * -v + (mid[1] - from[1]) * u, edge = Math.sqrt(ring ** 2 - W ** 2), step = 6;
  for (const [a, b] of [[0, c - edge], [c + edge, L]]) {
    const n = Math.ceil((b - a) / step), at = (i: number) => a + ((b - a) * i) / n; for (let i = 0; i < n; i++) { bar('#7d6656', V(at(i), 0, -0.05), V(at(i + 1), 0, -0.05), wide - 0.3, 0.1); bar('#b9bab4', V(at(i), 0, -0.35), V(at(i + 1), 0, -0.35), wide - 0.8, 0.5); for (const e of [-W, W]) bar(white, V(at(i), e, -0.12), V(at(i + 1), e, -0.12), 0.3, 0.42); }
    const m = Math.round((b - a) / 2); for (const e of [-W, W]) { for (let i = 0; i <= m; i++) { const d = a + ((b - a) * i) / m; bar(white, V(d, e, 0), V(d, e, 1.12), 0.09); } for (const h of [0.3, 0.56, 0.82]) bar(white, V(a, e, h), V(b, e, h), 0.045); bar(white, V(a, e, 1.14), V(b, e, 1.14), 0.1, 0.07); }
  }
  const O = V(c, side, 0), rim = (t: number, h: number, r = ring) => new THREE.Vector3(O.x + Math.cos(t) * r, O.y + h, O.z + Math.sin(t) * r), put = (x: THREE.Vector3, h: number) => new THREE.Matrix4().setPosition(x.x, x.y + h, x.z);
  g.push(cyl(ring - 0.1, ring - 0.1, 0.1, 40, '#7d6656', put(O, -0.052)), cyl(ring, ring - 0.9, 0.7, 40, '#c9cac4', put(O, -0.46)));
  const way = Math.atan2(v, u), gap = Math.asin(W / ring), n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, open = [0, Math.PI].some((k) => Math.abs(Math.atan2(Math.sin((a + b) / 2 - way - k), Math.cos((a + b) / 2 - way - k))) < gap); bar(white, rim(a, -0.12), rim(b, -0.12), 0.3, 0.42); if (open) continue; bar(white, rim(a, 0), rim(a, 1.12), 0.09); for (const h of [0.3, 0.56, 0.82]) bar(white, rim(a, h), rim(b, h), 0.045); bar(white, rim(a, 1.14), rim(b, 1.14), 0.1, 0.07); }
  for (const d of [0.4, L - 0.4]) g.push(box(wide - 0.4, 2.2, 1.4, '#b9bab4', new THREE.Matrix4().makeRotationY(Math.atan2(u, v)).setPosition(V(d, 0, -1.25)))); // 두 끝의 받침
  // 교각: 둥근 마당 밑은 굵은 기둥 하나, 나머지는 약 15m 마다 기둥 둘
  const leg = (p: THREE.Vector3, r: number, top: number) => { const low = height(p.x, p.z) - 1.2, h = p.y + top - low; if (h > 1.6) g.push(cyl(r, r, h, 20, '#c3c2ba', new THREE.Matrix4().setPosition(p.x, low + h / 2, p.z))); };
  leg(O, 1.1, -0.75); for (const d of [15.5, 30, 60.5, 75]) { for (const e of [-1, 1]) leg(V(d, e, 0), 0.32, -0.6); bar('#c3c2ba', V(d, -W + 0.2, -0.75), V(d, W - 0.2, -0.75), 0.7, 0.4); }
  mesh(merge(g), solid, true);
}
