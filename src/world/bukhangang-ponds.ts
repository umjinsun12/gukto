import { clamp, lerp, smoothstep } from '../core/math';
import { ISLES, MARSHES, POOLS } from '../sections/bukhangang.ponds';
import type { SectionData } from '../sections/types';
import { damLevel } from './bukhangang-dam';

/** 65.2~68.5km 의 못과 늪, 시내. 땅을 물 밑으로 낮추면 호수의 물이 그대로 비친다. 자료는 세계 좌표라 노선을 다듬어도 자리가 바뀌지 않는다 */
interface Shape { p: number[]; a: number; b: number; c: number; d: number }
const shape = (p: number[]): Shape => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2 === 1); return { p, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }; };
const near = (q: Shape, x: number, z: number, r: number) => x > q.a - r && x < q.b + r && z > q.c - r && z < q.d + r;
/** 테두리까지의 거리. 안쪽이 음수 */
function gap({ p }: Shape, x: number, z: number) {
  let on = false, m = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const x0 = p[j], z0 = p[j + 1], x1 = p[i], z1 = p[i + 1], u = x1 - x0, v = z1 - z0, t = clamp(((x - x0) * u + (z - z0) * v) / (u * u + v * v || 1), 0, 1); m = Math.min(m, (x - x0 - u * t) ** 2 + (z - z0 - v * t) ** 2);
    if (z1 > z !== z0 > z && x < (u * (z - z1)) / v + x1) on = !on;
  }
  return on ? -Math.sqrt(m) : Math.sqrt(m);
}
const BANK = 4;
/** wet: 물가까지(물이 음수). marsh: 늪 가장자리까지. isle: 섬 가장자리까지 */
export interface PondAt { wet: number; marsh: number; isle: number }
export class Ponds {
  private constructor(private readonly pools: Shape[], private readonly isles: Shape[], private readonly marshes: Shape[]) {}
  static of(data: SectionData): Ponds | null {
    const { x0, z0, cell, w, h } = data.vector.grid, all = [POOLS, ISLES, MARSHES].map((l) => l.map(shape).filter((q) => q.b > x0 && q.a < x0 + w * cell && q.d > z0 && q.c < z0 + h * cell));
    return all[0].length || all[1].length ? new Ponds(all[0], all[1], all[2]) : null;
  }
  at(x: number, z: number, r = 16): PondAt | null {
    let wet = Infinity, marsh = Infinity, isle = Infinity;
    for (const q of this.pools) if (near(q, x, z, r)) wet = Math.min(wet, gap(q, x, z));
    for (const q of this.isles) if (near(q, x, z, r)) isle = Math.min(isle, gap(q, x, z));
    for (const q of this.marshes) if (near(q, x, z, r)) marsh = Math.min(marsh, gap(q, x, z));
    if (Math.min(wet, marsh, isle) > r) return null; return { wet: Math.max(wet, -isle), marsh, isle };
  }
  ground(q: PondAt, x: number, z: number, y: number, water: number) {
    if (q.wet < 0) return Math.min(y, water - 0.15 - Math.min(2, -q.wet * 0.45));
    if (q.isle < 0) return Math.max(y, water + Math.min(0.7, -q.isle * 0.35)); // 호수로 되어 있던 자리는 돋운다
    // 늪: 물보다 조금 높은 땅에 물웅덩이가 드문드문 비친다
    if (q.marsh < 1) y = lerp(y, water + 0.14 + 0.26 * Math.sin(x * 0.31 + Math.sin(z * 0.19) * 1.7) * Math.cos(z * 0.27 + 1.1), smoothstep(1, -4, q.marsh));
    return q.wet < BANK ? lerp(Math.min(y, water + 0.1), y, smoothstep(0, BANK, q.wet)) : y;
  }
  shore(q: PondAt, v: number) { return q.wet < 0 ? Math.min(v, q.wet) : q.isle < 0 || q.marsh < 0 ? Math.max(1.6, Math.min(v, q.wet)) : Math.min(v, q.wet); }
  /** 15m 칸의 물가 그림도 맞춘다. 물의 색과 물가의 자갈이 이것을 본다 */
  grid(data: SectionData) {
    if (Ponds.done.has(data.vector)) return; Ponds.done.add(data.vector); const { x0, z0, cell, w, h } = data.vector.grid;
    for (const l of [this.pools, this.isles, this.marshes]) for (const s of l) for (let j = Math.max(0, Math.floor((s.c - 16 - z0) / cell)); j <= Math.min(h - 1, Math.ceil((s.d + 16 - z0) / cell)); j++) for (let i = Math.max(0, Math.floor((s.a - 16 - x0) / cell)); i <= Math.min(w - 1, Math.ceil((s.b + 16 - x0) / cell)); i++) {
      const q = this.at(x0 + i * cell, z0 + j * cell), c = j * w + i; if (!q || damLevel(x0 + i * cell, z0 + j * cell, data.vector.waterLevel) !== data.vector.waterLevel) continue; data.shore[c] = clamp(Math.round(128 + this.shore(q, data.shore[c] - 128)), 0, 255); if (q.wet < 0 && data.cover) data.cover[c] = 6;
    }
  }
  private static readonly done = new WeakSet<object>();
}
