import type { StreetPlan } from '../sections/types';
import type { Route } from './route';
import { smoothstep } from './math';

const CELL = 4, FADE = 12;
export type Lat = [number, number][];
/** 노선 거리에 따른 옆 거리: 적은 점 사이를 곧게 잇는다 */
export function latAt(l: Lat, s: number) { if (s <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (s < l[i][0]) { const [a, u] = l[i - 1], [b, v] = l[i]; return u + ((v - u) * (s - a)) / (b - a); } return l[l.length - 1][1]; }

/** 따로 그린 찻길과 교차로(SectionDef.streets)의 터. 4m 칸마다 노선 높이와 섞는 몫을 미리 적어 두고 사이는 부드럽게 잇는다 */
export class StreetGround {
  private readonly x0: number; private readonly z0: number; private readonly w: number; private readonly h: number;
  private readonly y: Float32Array; private readonly k: Float32Array;
  /** 포장이 놓인 칸(1m): 풀과 나무를 두지 않는다 */
  private readonly laid = new Set<number>();
  constructor(plan: StreetPlan, route: Route, off: number) {
    const seg = plan.level.map((q) => [...q]), at = (s: number, l: number) => { const p = route.offset(s - off, l); return [p.x, p.z]; };
    for (const f of plan.flat ?? []) for (let s = f.from; s < f.to; s += 20) { const e = Math.min(f.to, s + 20); seg.push([...at(s, latAt(f.at, s)), ...at(e, latAt(f.at, e)), f.half]); }
    const R = FADE + CELL * 2; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [a, b, c, d, r] of seg) { x0 = Math.min(x0, a - r - R, c - r - R); x1 = Math.max(x1, a + r + R, c + r + R); z0 = Math.min(z0, b - r - R, d - r - R); z1 = Math.max(z1, b + r + R, d + r + R); }
    this.x0 = x0; this.z0 = z0; this.w = Math.ceil((x1 - x0) / CELL) + 1; this.h = Math.ceil((z1 - z0) / CELL) + 1;
    const D = new Float32Array(this.w * this.h).fill(1e9); this.y = new Float32Array(D.length); this.k = new Float32Array(D.length);
    for (const [a, b, c, d, r] of seg) {
      const i0 = Math.floor((Math.min(a, c) - r - R - x0) / CELL), i1 = Math.ceil((Math.max(a, c) + r + R - x0) / CELL), j0 = Math.floor((Math.min(b, d) - r - R - z0) / CELL), j1 = Math.ceil((Math.max(b, d) + r + R - z0) / CELL), L = (c - a) ** 2 + (d - b) ** 2 || 1;
      for (let j = Math.max(0, j0); j < Math.min(this.h, j1); j++) for (let i = Math.max(0, i0); i < Math.min(this.w, i1); i++) { const x = x0 + i * CELL, z = z0 + j * CELL, t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / L)), e = Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) - r, q = j * this.w + i; if (e < D[q]) D[q] = e; }
    }
    let last = route.at(Math.min(route.length, 1700 - off)).y;
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const q = j * this.w + i; if (D[q] > FADE + CELL) { this.y[q] = last - 0.14; continue; } this.k[q] = 1 - smoothstep(0, FADE, D[q]); this.y[q] = (last = route.nearest(x0 + i * CELL, z0 + j * CELL, 400)?.y ?? last) - 0.14; }
    // 포장 칸
    const mark = (x: number, z: number) => this.laid.add(this.key(x, z));
    for (const { p, hole } of plan.areas) { fill(p, 1, mark); if (hole) fill(hole, 1, (x, z) => this.laid.delete(this.key(x, z))); } for (const { p } of plan.fields ?? []) fill(p.flatMap(([s, l]) => at(s, l)), 0.8, mark);
    for (const b of plan.bands ?? []) for (let s = b.from; s <= b.to; s += 0.8) for (let l = latAt(b.a, s), e = latAt(b.b, s); l <= e; l += 0.8) { const [x, z] = at(s, l); mark(x, z); }
  }
  private key(x: number, z: number) { return (Math.floor(x) + 40000) * 80000 + Math.floor(z) + 40000; }
  paved(x: number, z: number) { return this.laid.has(this.key(x, z)); }
  shape(x: number, z: number, h: number) {
    const u = (x - this.x0) / CELL, v = (z - this.z0) / CELL, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= this.w - 1 || j >= this.h - 1) return h;
    const a = u - i, b = v - j, q = j * this.w + i, mix = (t: Float32Array) => (t[q] * (1 - a) + t[q + 1] * a) * (1 - b) + (t[q + this.w] * (1 - a) + t[q + this.w + 1] * a) * b, k = mix(this.k);
    return k > 0 ? h + (mix(this.y) - h) * k : h;
  }
}
/** 다각형 안의 점을 step 간격으로 훑는다 */
function fill(p: number[], step: number, hit: (x: number, z: number) => void) {
  let z0 = Infinity, z1 = -Infinity; for (let i = 1; i < p.length; i += 2) { z0 = Math.min(z0, p[i]); z1 = Math.max(z1, p[i]); }
  for (let z = Math.floor(z0) + 0.5; z < z1; z += step) { const c: number[] = []; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const az = p[j + 1], bz = p[i + 1]; if (az > z !== bz > z) c.push(p[j] + ((p[i] - p[j]) * (z - az)) / (bz - az)); } c.sort((a, b) => a - b); for (let i = 0; i + 1 < c.length; i += 2) for (let x = Math.floor(c[i]) + 0.5; x < c[i + 1]; x += step) hit(x, z); }
}
