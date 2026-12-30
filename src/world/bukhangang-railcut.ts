import type { SectionData } from '../sections/types';
import { resample } from './geo';
import { chains } from './viaducts';

/** 철길을 낸 자리를 깎는다. 높이 자료의 격자가 굵어 산기슭의 철길 턱이 잡히지 않는데, 철길(namhangang-rail.ts)은 가파를 수 없어 낮은 쪽 높이로 놓이므로 그대로 두면 땅에 묻혀 끊겨 보인다.
 *  선로의 높이는 namhangang-rail.ts 와 같은 셈이다. 노선 쪽은 턱이 선로를 가리지 않게 거의 고르게 둔다. 깎은 폭과 비탈은 어림 */
const STEP = 10, HALF = 5.5, REACH = 30, CELL = 32;
/** 굴과 굴 사이의 짧은 토막은 그대로 둔다(m) */
const SHORT = 150;
type Seg = [ax: number, az: number, ay: number, bx: number, bz: number, by: number, /** 노선이 있는 쪽(1 또는 -1) */ side: number];
export interface RailCut { /** 깎은 높이 */ cut(x: number, z: number, y: number): number; /** 선로 가운데에서의 거리(m). 멀면 99 */ near(x: number, z: number): number }

export function railCut(data: SectionData, natural: (x: number, z: number) => number, where: (x: number, z: number) => { x: number; z: number } | null): RailCut | null {
  const ways = data.vector.rails.filter((r) => !r.platform), pairs = (p: number[]) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]] as [number, number]); if (!ways.length) return null;
  const kind = (x: number, z: number) => { let d0 = 4, k = 0; for (const w of ways) for (let i = 0; i + 3 < w.p.length; i += 2) { const ax = w.p[i], az = w.p[i + 1], ux = w.p[i + 2] - ax, uz = w.p[i + 3] - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), d = (x - ax - ux * t) ** 2 + (z - az - uz * t) ** 2; if (d < d0) { d0 = d; k = w.t ? 2 : w.b ? 1 : 0; } } return k; };
  const cells = new Map<number, Seg[]>(), key = (i: number, j: number) => i * 65536 + j;
  for (const path of chains(ways.map((r) => pairs(r.p))).map((c) => resample(c, STEP))) {
    const N = path.length; if (N <= 6) continue; const K = path.map((p) => kind(p.x, p.z)), y = path.map((p) => natural(p.x, p.z) + 0.45);
    for (let i = 0; i < N; i++) if (K[i]) { let j = i; while (j < N && K[j]) j++; const a = i ? y[i - 1] : j < N ? y[j] : y[i], b = j < N ? y[j] : a; for (let k = i; k < j; k++) y[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1); i = j; }
    for (let i = 1; i < N; i++) y[i] = Math.min(y[i], y[i - 1] + STEP * 0.015); for (let i = N - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + STEP * 0.015);
    for (let q = 0; q < 12; q++) { const s = y.slice(); for (let i = 1; i < N - 1; i++) y[i] = (s[i - 1] + s[i] + s[i + 1]) / 3; }
    for (let i = 0; i < N;) {
      if (K[i] === 2) { i++; continue; } let j = i; while (j < N && K[j] !== 2) j++;
      if ((j - i) * STEP >= SHORT || (i === 0 && j === N)) for (let k = i; k + 1 < j; k++) {
        const a = path[k], b = path[k + 1]; const o = K[k] && K[k + 1] ? null : where(a.x, a.z); if (!o) continue; const s: Seg = [a.x, a.z, y[k] - 0.45, b.x, b.z, y[k + 1] - 0.45, Math.sign((b.x - a.x) * (o.z - a.z) - (b.z - a.z) * (o.x - a.x))];
        for (let u = Math.floor((Math.min(a.x, b.x) - REACH) / CELL); u <= Math.floor((Math.max(a.x, b.x) + REACH) / CELL); u++) for (let v = Math.floor((Math.min(a.z, b.z) - REACH) / CELL); v <= Math.floor((Math.max(a.z, b.z) + REACH) / CELL); v++) { const q = cells.get(key(u, v)); if (q) q.push(s); else cells.set(key(u, v), [s]); }
      }
      i = j;
    }
  }
  if (!cells.size) return null;
  const each = (x: number, z: number, f: (d: number, y: number, near: boolean) => void) => { for (const [ax, az, ay, bx, bz, by, side] of cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) { const u = bx - ax, v = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))); f(Math.hypot(x - ax - u * t, z - az - v * t), ay + (by - ay) * t, (u * (z - az) - v * (x - ax)) * side > 0); } };
  return {
    cut(x, z, y) { let v = y; each(x, z, (d, h, near) => { if (d < REACH) v = Math.min(v, h + (near ? Math.max(0, d - HALF) * 0.06 + Math.max(0, d - 17) * 0.95 : Math.max(0, d - HALF) * 0.9)); }); return v; },
    near(x, z) { let m = 99; each(x, z, (d) => { if (d < m) m = d; }); return m; },
  };
}
