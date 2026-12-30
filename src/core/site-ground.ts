import { clamp, lerp, smoothstep } from './math';
import type { Route } from './route';

/** 고도 자료(약 30m 간격)로는 나오지 않는 자리의 땅 모양. 지금은 아라 7.4km 건물 둘레뿐이다.
 *  좌표는 건물 모형과 같다: x 는 길 오른쪽, z 는 앞으로 간 거리, y 는 길에서 잰 높이(m).
 *  치수는 지점 26 의 세 사진에서 푼 카메라로 되짚었다. 옹벽 뒤, 건물 뒤, 양 끝에서 원래 땅으로 이어지는 곳은 어림이다 */
export const AT = 7406.1, Z0 = 36, WALL = 19;
/** 건물과 옹벽을 실제보다 바깥으로 밀어 둔 거리(m), 그리고 이 앞에서 격자 배수로 바깥 끝의 옆 거리(m).
 *  길을 사진에 맞췄으므로 OUT 은 0, FOOT 은 새 배수로 끝이다.
 *  건물, 옹벽, 진입로, 땅, 부딪힘이 모두 이 두 값을 따라가고 모형은 다시 만들지 않아도 된다 */
export const OUT = 0, FOOT = 4.15;
/** 모형이 만들어진 OUT */
const BAKED = 1.05;
/** 굽은 선: [길에서 먼 정도, z] */
type Line = [number, number][];
const on = (l: Line, x: number) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
/** 진입로 양쪽 턱(scripts/assets/buildings.py 의 EAST, WEST 와 같다) */
export const EAST: Line = [[5.5, 7.8], [6.2, 7.25], [7.2, 6.8], [8.3, 6.62], [10, 6.65], [12, 6.88], [14.5, 7.4], [16.9, 8.1], [19, 9.05]], WEST: Line = [[5.5, -0.7], [5.8, 0.3], [6.3, 1.2], [7, 1.9], [8, 2.4], [9.5, 2.75], [13, 3.1], [19, 3.4]];
/** 건물 서쪽 면 앞의 비탈 높이, 통로 서쪽에서 옹벽을 따라 멀어질수록 높아지는 비탈 */
const FACE: Line = [[5.5, 0], [6.4, 0.12], [8.2, 0.85], [9.1, 1.15], [11.2, 2.15], [13.2, 3.25], [15.5, 4.4], [17.6, 5], [19, 5.1]], RISE: Line = [[0, 0], [0.5, 0.25], [2.2, 0.95], [4.6, 2.15], [7, 3.6], [9, 5.1], [10.1, 5.95], [13.5, 7.5], [19, 9]];
const smin = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };

export class SiteGround {
  readonly o: { x: number; y: number; z: number; tx: number; tz: number };
  private readonly foot: Line = [];
  static for(id: string, route: Route, off: number) { const s = AT - off; return id === 'ara' && s > 60 && s < route.length - 100 ? new SiteGround(route, s) : null; }
  private constructor(route: Route, s: number) {
    const p = route.at(s), d = OUT - BAKED; this.o = { x: p.x - p.tz * d, y: p.y, z: p.z + p.tx * d, tx: p.tx, tz: p.tz };
    for (let q = s - 90; q <= s + 98; q += 1) { const p = route.offset(clamp(q, 0, route.length), FOOT), [x, z] = this.local(p.x, p.z); this.foot.push([z, x]); }
  }
  local(x: number, z: number): [number, number] { const { o } = this, dx = x - o.x, dz = z - o.z; return [dz * o.tx - dx * o.tz, Z0 + dx * o.tx + dz * o.tz]; }
  world(x: number, z: number): [number, number] { const { o } = this, d = z - Z0; return [o.x + o.tx * d - o.tz * x, o.z + o.tz * d + o.tx * x]; }
  /** 격자 배수로 바깥 끝. 앱의 길은 건물 앞에서 굽어서 사진보다 서쪽이 길 쪽으로 넓다 */
  edge(z: number) { return on(this.foot, z); }
  /** 사진에서 잰 옆 거리. 옹벽 앞의 너비 차이를 고르게 나눈다 */
  measured(x: number, z: number) { const e = this.edge(z); return x < WALL ? 5.5 + ((x - e) * (WALL - 5.5)) / (WALL - e) : x; }
  /** measured 의 반대. 모형의 진입로와 배수로는 사진에서 잰 옆 거리로 만들어 두고 여기서 앱의 길에 맞춘다 */
  placed(u: number, z: number) { const e = this.edge(z); return u < WALL ? e + ((u - 5.5) * (WALL - e)) / (WALL - 5.5) : u; }
  level(x: number, z: number) {
    const u = this.measured(x, z), high = smin(5.75 + 0.33 * (x - WALL - 0.4), lerp(9.3, 7.9, smoothstep(6, 19, z)), 1.5), east = smin(0.51 * (u - 5.6), 7.8, 1.6);
    if (z > 57.45) return Math.max(0, east) * (x < 7.3 ? smoothstep(58.6, 61, z) : lerp(1, smoothstep(57, 60, z), smoothstep(8.6, 7.3, x))); // 바깥 계단 발치는 비운다
    if (z > 18.87) return x > 19.9 ? lerp(high, Math.max(high, east), smoothstep(48, 57, z)) : 0;
    const w = on(WEST, Math.min(u, WALL)), west = z < w ? Math.max(0, smin(0.5 * (u - 5.5), on(RISE, w - z), 0.7)) : 0;
    if (x > WALL + 0.2) return Math.max(high, west);
    const e = on(EAST, u); return z > e ? on(FACE, u) * clamp((z - e) / (18.2 - e), 0, 1) : west;
  }
  /** 자리 안쪽으로 들어온 거리(m). 음수면 밖 */
  inside(x: number, z: number) { return Math.min(72 - x, z + 38, 128 - z, z > -38 && z < 128 ? x - this.edge(z) : -1); }
  shape(x: number, z: number, h: number) {
    const dx = x - this.o.x, dz = z - this.o.z; if (dx * dx + dz * dz > 14000) return h;
    const [a, b] = this.local(x, z), m = this.inside(a, b); if (m <= 0) return h;
    return lerp(h, this.o.y - 0.1 + this.level(a, b), smoothstep(0, 0.5, a - this.edge(b)) * (1 - smoothstep(46, 71, a)) * smoothstep(-37, -14, b) * (1 - smoothstep(98, 127, b)));
  }
  /** 촘촘한 땅(world/site-mesh.ts)을 따로 그리는 자리에서 성긴 땅의 높이. 촘촘한 땅과 통로 안으로 비집고 나오지 않게 내린다 */
  under(x: number, z: number, h: number) {
    const dx = x - this.o.x, dz = z - this.o.z; if (dx * dx + dz * dz > 14000) return h; const [a, b] = this.local(x, z), m = this.inside(a, b);
    return m < 0.3 ? h : m >= 3.8 ? this.o.y - 8 : a - this.edge(b) < 3.8 ? Math.min(h, this.o.y - 0.14) - 0.3 : h - 0.3;
  }
  /** 풀을 두지 않는 자리: 건물, 옹벽, 진입로와 통로, 비탈 배수로 */
  covered(x: number, z: number) {
    const dx = x - this.o.x, dz = z - this.o.z; if (dx * dx + dz * dz > 3600) return false; const [a, b] = this.local(x, z); if (a < this.edge(b) - 0.1) return false;
    if (b > 17.7 && b < 58.5) return a > 7.2 && a < 31.5;
    if (a > WALL - 0.15 && a < WALL + 0.6 && b > -7 && b < 19) return true;
    const u = this.measured(a, b); return a < WALL && ((b > on(WEST, u) - 0.15 && b < on(EAST, u) + 0.15) || Math.abs(b - drain(u)) < 0.35);
  }
  /** 부딪히는 자리: 건물과 옹벽(통로 입구도 막는다. 안쪽은 언덕 속이라 서 있을 높이가 없다). 밀려날 방향과 깊이 */
  solid(x: number, z: number) {
    const [a, b] = this.local(x, z); let hit: { nx: number; nz: number; depth: number } | null = null;
    for (const [x0, x1, z0, z1] of [[7.3, 31.3, 17.8, 58.4], [WALL, WALL + 1, -7, 19]]) {
      const l = a - x0 + 0.8, r = x1 + 0.8 - a, n = b - z0 + 0.8, f = z1 + 0.8 - b, d = Math.min(l, r, n, f); if (d <= 0 || (hit && hit.depth > d)) continue;
      const [p, q] = d === l ? [-1, 0] : d === r ? [1, 0] : d === n ? [0, -1] : [0, 1]; hit = { nx: this.o.tx * q - this.o.tz * p, nz: this.o.tz * q + this.o.tx * p, depth: d };
    }
    return hit;
  }
}
/** 비탈을 따라 오르는 콘크리트 배수로의 z(buildings.py 와 같다) */
export const drain = (u: number) => (u > 5.5 && u < 18.2 ? 15.4 + (u - 5.7) * 0.2 : -999);
