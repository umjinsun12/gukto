import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { RoadBed } from '../core/road-bed';
import type { Route } from '../core/route';
import { CREEKS, SPANS, WEIRS } from '../sections/bukhangang.links';
import { LINK_LANES } from '../sections/bukhangang-links.lots';
import { BROOK_OLD, BROOK_WEIRS, MAP_SIGNALS } from '../sections/bukhangang.brook12';
import type { SectionData, SectionVector } from '../sections/types';
import { buildJojong, buildJojongFoot } from './bukhangang-jojong';
import { brookSkin } from './bukhangang-spots3';
import { beamMatrix, merge, tint } from './geo';

/** 북한강 28~48km 의 물줄기와 옆길의 작은 다리. 자료(sections/bukhangang.links.ts)는 모두 세계 좌표다 */
const CELL = 16, key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
type Seg = [ax: number, az: number, bx: number, bz: number, wa: number, wb: number, ya: number, yb: number];
/** 토막을 16m 칸에 나누어 담는다 */
function hash(list: Seg[], reach: number) {
  const g = new Map<number, number[]>();
  list.forEach((q, n) => { const r = Math.max(q[4], q[5]) + reach; for (let i = Math.floor((Math.min(q[0], q[2]) - r) / CELL); i <= Math.floor((Math.max(q[0], q[2]) + r) / CELL); i++) for (let j = Math.floor((Math.min(q[1], q[3]) - r) / CELL); j <= Math.floor((Math.max(q[1], q[3]) + r) / CELL); j++) { const k = key(i, j), c = g.get(k); if (c) c.push(n); else g.set(k, [n]); } });
  return g;
}
const REACH = 12, segs: Seg[] = CREEKS.flatMap((p) => { const o: Seg[] = []; for (let i = 4; i < p.length; i += 4) o.push([p[i - 4], p[i - 3], p[i], p[i + 1], p[i - 2], p[i + 2], p[i - 1], p[i + 3]]); return o; });
let creeks: Map<number, number[]> | undefined, lanes: { list: Seg[]; grid: Map<number, number[]> } | undefined;
/** 물가에서 떨어진 거리(물 안은 음수)와 물 너비의 절반, 물 높이. 12m 밖이면 null */
export function creekAt(x: number, z: number): { e: number; w: number; y: number } | null {
  const c = (creeks ??= hash(segs, REACH)).get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!c) return null; let best: { e: number; w: number; y: number } | null = null;
  for (const n of c) { const q = segs[n], u = q[2] - q[0], v = q[3] - q[1], t = clamp(((x - q[0]) * u + (z - q[1]) * v) / (u * u + v * v || 1), 0, 1), w = lerp(q[4], q[5], t), e = Math.hypot(x - q[0] - u * t, z - q[1] - v * t) - w; if (e < REACH && (!best || e < best.e)) best = { e, w, y: lerp(q[6], q[7], t) }; }
  return best;
}
/** 옆길 가장자리까지의 거리(길 위는 음수). 10m 밖이면 99 */
export function laneAt(x: number, z: number) {
  if (!lanes) { const list = LINK_LANES.flatMap(([w, ...p]) => { const o: Seg[] = []; for (let i = 2; i < p.length; i += 2) o.push([p[i - 2], p[i - 1], p[i], p[i + 1], w / 2, w / 2, 0, 0]); return o; }); lanes = { list, grid: hash(list, 10) }; }
  const c = lanes.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); let best = 99; if (!c) return best;
  for (const n of c) { const q = lanes.list[n], u = q[2] - q[0], v = q[3] - q[1], t = clamp(((x - q[0]) * u + (z - q[1]) * v) / (u * u + v * v || 1), 0, 1); best = Math.min(best, Math.hypot(x - q[0] - u * t, z - q[1] - v * t) - q[4]); }
  return best;
}

/** 이 조각에 걸친 물줄기가 있으면 땅을 파는 식을 돌려준다. 길과 옆길의 바닥은 건드리지 않는다 */
export function creekGround(route: Route, roads: RoadBed, height: (x: number, z: number) => number, lake: number): ((x: number, z: number, y: number) => number) | null {
  if (!CREEKS.some((p) => { for (let i = 0; i < p.length; i += 40) if (route.nearest(p[i], p[i + 1], 330)) return true; return false; })) return null;
  const decks = SPANS.filter((q) => q[1] !== 'stones' && route.nearest((q[2] + q[4]) / 2, (q[3] + q[5]) / 2, 330)).map((q) => ({ q, line: null as [number, number] | null })); let busy = false;
  /** 다리 밑의 땅은 상판보다 낮다 */
  const under = (x: number, z: number, y: number) => {
    if (busy) return y;
    for (const o of decks) {
      const [w, kind, ax, az, bx, bz] = o.q, L = Math.hypot(bx - ax, bz - az), u = (bx - ax) / L, v = (bz - az) / L, t = (x - ax) * u + (z - az) * v, l = Math.abs((z - az) * u - (x - ax) * v), half = (kind === 'road' ? 7 : w) / 2 + 1.2; if (l > half || t < 0.3 || t > L - 0.3) continue;
      if (!o.line) { busy = true; const e = (px: number, pz: number) => { const n = roads.nearestWay(px, pz, 6); return n && n.d < roads.ways[n.id].half + 0.5 ? n.y : height(px, pz); }; o.line = [e(ax - u * 1.2, az - v * 1.2), e(bx + u * 1.2, bz + v * 1.2)]; busy = false; }
      y = Math.min(y, lerp(o.line[0], o.line[1], t / L) - (kind === 'road' ? 1 : 0.6));
    }
    return y;
  };
  return (x, z, y0) => {
    const y = decks.length ? under(x, z, y0) : y0, c = creekAt(x, z); if (!c) return y; const { w, y: L } = c, e = c.e - Math.max(0, 2.2 - w), steep = w > 2.4 ? 0.5 : 0.7; // 좁은 도랑은 땅 그물의 한 칸보다 가늘어서 바닥을 조금 넓게 판다
    let v = e <= 0 ? Math.min(y, L - (w > 2.2 ? 0.4 : 0.24) - 0.5 * clamp(-e / 3, 0, 1)) : clamp(y, L < lake + 0.3 ? -99 : L + 0.12 - Math.max(0, e - 3) * 0.4, L + 0.1 + e * steep); if (v === y) return y;
    const h = route.nearest(x, z, 12); if (h && !h.bridge) { const [l, r] = route.edge(h.s), room = Math.max(l - h.lateral, h.lateral - r); v = lerp(y, v, smoothstep(0.9, 3.4, room)); }
    const o = roads.nearestWay(x, z, 12); if (o) v = lerp(y, v, smoothstep(0.6, 3, o.d - roads.ways[o.id].half));
    if (e > 0.2) { const d = laneAt(x, z); if (d < 1.6) v = lerp(y, v, smoothstep(0.1, 1.6, d)); }
    return v;
  };
}
/** 지도의 물줄기 줄 가운데 여기서 다시 그리는 구간(28~48.8km)을 지운다. 강바닥으로 끊긴 찻길 한 토막도 뺀다 */
const cleaned = new WeakSet<object>();
export function cleanStreams(v: SectionVector, route: Route, off: number) {
  // 12.74km: 못(bukhangang.brook12.ts)으로 다시 지은 자리의 가는 줄을 뺀다
  if (!cleaned.has(v) && off < 13000 && off + route.length > 12500) { cleaned.add(v); v.spots = v.spots?.filter(([k, x, z]) => !(k === 'signal' && MAP_SIGNALS.some(([a, b]) => Math.hypot(a - x, b - z) < 2))); const [x0, z0, x1, z1] = BROOK_OLD; v.streams = v.streams.flatMap((p) => { const o: number[][] = [[]]; for (let i = 0; i < p.length; i += 2) if (p[i] > x0 && p[i] < x1 && p[i + 1] > z0 && p[i + 1] < z1) o.push([]); else o[o.length - 1].push(p[i], p[i + 1]); return o.filter((q) => q.length > 2); }); return; }
  if (cleaned.has(v) || off + route.length < 27800 || off > 48900) return; cleaned.add(v); const out: number[][] = [];
  for (const p of v.streams) { let run: number[] = []; const flush = () => { if (run.length > 2) out.push(run); run = []; }; for (let i = 0; i < p.length; i += 2) { const h = route.nearest(p[i], p[i + 1], 330), s = h ? h.s + off : 0; if (s > 27800 && s < 48900) flush(); else run.push(p[i], p[i + 1]); } flush(); }
  v.streams = out;
  // 37.0km: 지도는 달전천을 건너는 다리를 적었지만 참고 자료에는 다리가 없고 길이 남쪽 물가를 따라간다
  for (const r of v.roads) { if (Math.hypot(r.p[0] - 15904, r.p[1] + 29440) < 3 && r.p.length > 4) r.p = r.p.slice(2); else if (Math.hypot(r.p[r.p.length - 2] - 15904, r.p[r.p.length - 1] + 29440) < 3 && r.p.length > 4 && !r.b) r.p = r.p.slice(0, -2); }
}

/** 2.82km 개울: 지도의 물줄기는 참고 자료의 물길보다 10m 북쪽이고 끊겨 있다. 고도 자료에 파인 옛 골을 메우고 CREEKS 로 다시 판다 */
const refilled = new WeakSet<object>();
export function clearSongchon(data: SectionData) {
  const v = data.vector, g = v.grid; if (refilled.has(v)) return; refilled.add(v); if (g.x0 > 1080 || g.x0 + g.w * g.cell < 1300 || g.z0 > -3960 || g.z0 + g.h * g.cell < -3800) return;
  for (let j = Math.ceil((-3965 - g.z0) / g.cell); g.z0 + j * g.cell < -3815; j++) for (let i = Math.ceil((1080 - g.x0) / g.cell); g.x0 + i * g.cell < 1278; i++) { const k = j * g.w + i; if (data.height[k] < 267) data.height[k] = 267; if (data.cover[k] === 6) data.cover[k] = 0; }
  v.streams = v.streams.flatMap((p) => { const out: number[][] = []; let q: number[] = []; for (let i = 0; i < p.length; i += 2) { if (p[i] > 1080 && p[i] < 1330 && p[i + 1] > -3965 && p[i + 1] < -3800) { if (q.length > 2) out.push(q); q = []; } else q.push(p[i], p[i + 1]); } if (q.length > 2) out.push(q); return out; });
}

/** 송촌교 양 끝의 찻길 밑 땅은 길 높이까지 채우고, 상판 옆과 밑의 땅은 상판보다 낮춘다. t 는 남쪽 끝에서 다리를 따라 잰 거리, e 는 가운데에서 옆으로 잰 거리 */
export function songchonGround(x: number, z: number, y: number) {
  const X = x - 1285.3, Z = z + 3825.2; if (X < -20 || X > 32 || Z > 20 || Z < -50) return y; const t = X * 0.3725 - Z * 0.928, e = Math.abs(X * 0.928 + Z * 0.3725);
  if (t > 3.5 && t < 27.7) return e < 9 ? Math.min(y, 25.7 + Math.max(0, e - 6.5) * 0.5) : y;
  const w = 5.6 + Math.min(1, Math.max(0, (t - 37) / 4)) * 3.4; /* 북쪽 둑 위에서는 찻길과 자전거길 사이가 움푹하지 않게 넓힌다 */ return t > -13 && t < 46 && e < w + 2.4 ? Math.max(y, 27.02 - Math.max(0, e - w) * 1.4) : y;
}

export interface LinksKit { water: THREE.Material; solid: THREE.Material; mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh; height: (x: number, z: number) => number; roads: RoadBed; /** 강물 높이 */ lake: number }
export function buildLinks(route: Route, kit: LinksKit) {
  // ---- 물 ----
  const cells = new Map<string, number[]>();
  for (const p of CREEKS) {
    const n = p.length / 4, rim = (i: number) => { const a = Math.max(0, i - 1) * 4, b = Math.min(n - 1, i + 1) * 4, u = p[b] - p[a], v = p[b + 1] - p[a + 1], l = Math.hypot(u, v) || 1, w = p[i * 4 + 2] + (p[i * 4 + 2] > 2.4 ? 1.4 : 0.35); return [p[i * 4] - (v / l) * w, p[i * 4 + 1] + (u / l) * w, p[i * 4] + (v / l) * w, p[i * 4 + 1] - (u / l) * w, p[i * 4 + 3] < kit.lake + 0.12 ? kit.lake - 0.05 : p[i * 4 + 3]]; }; // 강 어귀에서는 강물 밑으로 넣어 물색이 갈라지지 않게 한다
    for (let i = 1; i < n; i++) {
      if (!route.nearest(p[i * 4], p[i * 4 + 1], 330)) continue; const a = rim(i - 1), b = rim(i), k = `${Math.floor(p[i * 4] / 300)}|${Math.floor(p[i * 4 + 1] / 300)}`, c = cells.get(k) ?? []; cells.set(k, c);
      const A = [a[0], a[4], a[1]], B = [a[2], a[4], a[3]], C = [b[0], b[4], b[1]], D = [b[2], b[4], b[3]]; c.push(...A, ...C, ...B, ...B, ...C, ...D);
    }
  }
  for (const pos of cells.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); kit.mesh(g, kit.water); }
  buildJojong(route, (pool) => (pool ? brookSkin('#26342f', false, true) : brookSkin('#2c3327', true)), kit.mesh, kit.solid); buildJojongFoot(route, kit.height, kit.mesh, kit.solid);
  // ---- 다리와 보 ----
  const parts: THREE.BufferGeometry[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), one = new THREE.BoxGeometry(1, 1, 1), bar = (c: string, a: THREE.Vector3, b: THREE.Vector3, w: number, h: number) => { if (a.distanceToSquared(b) > 1e-4) parts.push(tint(one.clone(), c, beamMatrix(a, b, w, h))); };
  for (const [w0, kind, x, z, X, Z, look] of SPANS) {
    if (!route.nearest((x + X) / 2, (z + Z) / 2, 330)) continue; const L = Math.hypot(X - x, Z - z), u = (X - x) / L, v = (Z - z) / L, road = kind === 'road', wide = road ? 2 : kind === 'plank' ? 0.4 : 1.2, free = (px: number, pz: number) => { const h = route.nearest(px, pz, 8); if (!h) return true; const [l, r] = route.edge(h.s); return h.lateral < l - 0.5 || h.lateral > r + 0.5; };
    // 자전거길에 닿는 끝은 길 위로 내밀지 않는다
    const out0 = free(x - u * wide, z - v * wide) ? wide : 0.1, out1 = free(X + u * wide, Z + v * wide) ? wide : 0.1;
    const end = (px: number, pz: number, k: number) => { const o = kit.roads.nearestWay(px + u * k, pz + v * k, 6); return { y: (o && o.d < kit.roads.ways[o.id].half + 0.5 ? o.y : kit.height(px + u * k, pz + v * k)) + 0.09, half: o ? kit.roads.ways[o.id].half : 0 }; };
    const e0 = end(x, z, -Math.max(out0, 0.6)), e1 = end(X, Z, Math.max(out1, 0.6)); if (look) for (const e of [e0, e1]) e.y = Math.max(e.y, 27.15); /* songchonGround 이 채운 길 높이 */ const w = road ? Math.max(e0.half, e1.half, 3) * 2 + 1.2 : w0, a = V(x - u * out0, e0.y, z - v * out0), b = V(X + u * out1, e1.y, Z + v * out1), low = creekAt((x + X) / 2, (z + Z) / 2)?.y ?? Math.min(a.y, b.y) - 1.4;
    const at = (t: number, s: number, dy: number) => a.clone().lerp(b, t).add(V(-v * s, dy, u * s)), T = L + out0 + out1;
    if (kind === 'stones') { const m = Math.max(2, Math.floor(L / 0.95)); for (let i = 0; i <= m; i++) { const px = lerp(x, X, i / m), pz = lerp(z, Z, i / m), c = creekAt(px, pz); if (c && c.e < 0.6) bar('#8f908a', V(px - u * 0.32, c.y + 0.02, pz - v * 0.32), V(px + u * 0.32, c.y + 0.02, pz + v * 0.32), 0.9, 0.7); } continue; }
    if (kind === 'plank') { // 널은 산책로 포장보다 조금 높다
      const up = 0.13, n = Math.round(T / 0.2); for (const s of [-0.36, 0.36]) bar('#6a5442', at(0, s * w, up - 0.2), at(1, s * w, up - 0.2), 0.16, 0.26); for (let i = 0; i < n; i++) bar(i % 3 ? '#8a7058' : '#7d644e', at((i + 0.5) / n, -w / 2, up - 0.035), at((i + 0.5) / n, w / 2, up - 0.035), T / n - 0.015, 0.07);
      for (const s of [-1, 1]) bar('#75604b', at(0, s * (w / 2 - 0.07), up + 0.07), at(1, s * (w / 2 - 0.07), up + 0.07), 0.14, 0.14); continue;
    }
    const t = road ? 0.9 : 0.42; bar(look ? '#a5a298' : road ? '#5d5f61' : '#918f86', at(0, 0, -t / 2), at(1, 0, -t / 2), w, t); if (road) bar('#9b9a92', at(0, 0, -t / 2 - 0.1), at(1, 0, -t / 2 - 0.1), w + 0.3, t);
    if (look) {
      for (const k of [0.02, 0.98]) bar('#96938a', at(k, -w / 2, -2.6), at(k, w / 2, -2.6), 0.7, 3.6); // 교대
      // 노란 가운데 줄, 흰 가장자리 줄, 낮은 턱 위의 흰 두 줄 난간, 네 귀의 콘크리트 판
      bar('#c79a35', at(0, 0, 0.005), at(1, 0, 0.005), 0.16, 0.04); for (const s of [-1, 1]) { const o = s * (w / 2 - 0.2), n = Math.round(T / 2); bar('#dcdcd6', at(0, s * 3.2, 0.005), at(1, s * 3.2, 0.005), 0.14, 0.04); bar('#a19e94', at(0, o, 0.1), at(1, o, 0.1), 0.4, 0.3); for (let i = 0; i <= n; i++) bar('#cfd2d0', at(i / n, o, 0.2), at(i / n, o, 0.95), 0.16, 0.16); for (const h of [0.55, 0.95]) bar('#d6d9d7', at(0, o, h), at(1, o, h), 0.12, 0.17); for (const k of [0, 1]) { const m = at(k, o, 0.5), d = k ? 1.7 : -1.7; bar('#a8a59b', m, m.clone().add(V(u * d, 0, v * d)), 0.3, 1.15); } }
    } else for (const s of [-1, 1]) {
      if (kind === 'none') continue; const side = s * (w / 2 - 0.12); bar('#a3a199', at(0, side, road ? 0.36 : 0.1), at(1, side, road ? 0.36 : 0.1), 0.24, road ? 0.75 : 0.32);
      if (kind === 'rail') { const n = Math.max(2, Math.round(T / 2)); for (let i = 0; i <= n; i++) bar('#7f868a', at(i / n, side, 0.2), at(i / n, side, 1.12), 0.07, 0.07); for (const h of [0.55, 0.82, 1.1]) bar('#8d9498', at(0, side, h), at(1, side, h), 0.055, 0.055); }
    }
    // 양 끝의 받침벽과 가운데 기둥
    for (const k of [0.4 / T, 1 - 0.4 / T]) bar('#96948b', at(k, 0, -t + 0.05), V(at(k, 0, 0).x, Math.min(low - 0.8, a.y - 1.4), at(k, 0, 0).z), w * 0.98, 0.7);
    const n = Math.floor(L / (road ? 15 : 9)); for (let i = 1; i <= n; i++) { const m = at(i / (n + 1), 0, -t + 0.05); bar('#96948b', m, V(m.x, low - 1, m.z), w * 0.86, road ? 1 : 0.5); }
  }
  for (const [t, top, x, z, X, Z] of [...BROOK_WEIRS, ...WEIRS]) if (route.nearest((x + X) / 2, (z + Z) / 2, 330)) bar('#8d8b82', V(x, top - 1.1, z), V(X, top - 1.1, Z), t, 2.2);
  if (parts.length) kit.mesh(merge(parts), kit.solid, true);
}
