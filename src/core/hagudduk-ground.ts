import type { SectionData, SectionVector } from '../sections/types';
import { clamp, lerp, smoothstep } from './math';
import { nearRoad, pruneRoad, roadCovers, roadGround, roadUnder } from './gangbyeon';
import type { Route } from './route';

/** 낙동강하굿둑의 땅과 부딪힘. 고도 자료(약 30m 간격)에는 둑과 옹벽, 굴다리, 갑문이 없어 자리마다 높이를 적는다.
 *  좌표는 모형(scripts/assets/hagudduk_*.py)과 같다: u 는 5번 수문탑에서 둑을 따라 동쪽, w 는 바다 쪽, 높이는 둑 찻길(해발 10.4m, 어림)에서 잰다.
 *  자리와 폭은 참고 자료에서, 1233번길의 높이(-5.8m)는 2025-11-05 참고 자료에서 쟀다. 광장, 주차장, 갑문 마당, 공원의 높이는 어림이다 */
export const DAM = { x: -97.59, z: 208.604, ax: 0.984508, az: 0.175339, y: 10.4, /** 모형을 둘 때의 회전(y축) */ turn: -Math.atan2(0.175339, 0.984508) };
export const toDam = (x: number, z: number): [number, number] => { const dx = x - DAM.x, dz = z - DAM.z; return [dx * DAM.ax + dz * DAM.az, dz * DAM.ax - dx * DAM.az]; };
export const fromDam = (u: number, w: number): [number, number] => [DAM.x + u * DAM.ax - w * DAM.az, DAM.z + u * DAM.az + w * DAM.ax];

type Line = [number, number][];
/** 둑 바다 쪽의 물: 큰 물길과 갑문 뱃길. 자료에는 바다가 빠져 있어(OSM 해안선) 참고 자료의 물가에서 읽었다. 물 깊이는 어림이다 */
const SEA: Line[] = [
  [[-309, 47], [-315, 80], [-357, 126], [-371, 229], [-383, 342], [-381, 494], [-370, 1200], [330, 1200], [285, 389], [261, 190], [239, 82], [206, 69], [200, 47], [200, -40], [-309, -40]],
  [[-470, 81], [-374, 80], [-376, 130], [-388, 229], [-400, 342], [-396, 494], [-390, 1200], [-600, 1200], [-513, 515], [-492, 300]],
];
/** 물가에서 물 쪽으로 들어온 거리(m). 뭍이면 음수 */
const wet = (u: number, w: number) => { let best = -1e9; for (const l of SEA) { let on = false, d = 1e9; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, e] = l[j]; if (b > w !== e > w && u < ((c - a) * (w - b)) / (e - b) + a) on = !on; const t = clamp(((u - a) * (c - a) + (w - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = Math.min(d, Math.hypot(u - lerp(a, c, t), w - lerp(b, e, t))); } best = Math.max(best, on ? d : -d); } return best; };
const on = (l: Line, x: number) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const a = l[i - 1], b = l[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
/** OSM 노선은 둑 위에서 실제 자전거길보다 약 4.7m 북쪽이다. 노선을 두고 둑을 그만큼 당겼고, 서쪽 뭍에서 제자리로 돌아온다(모형의 shift 와 같다) */
const SHIFT: Line = [[-600, 0], [-556, -0.6], [-514, -2.1], [-464, -2.6], [-414, -3.6], [-364, -4.7]];
export const damShift = (u: number) => on(SHIFT, u);
const PLAZA = -1.1, LANE0 = -5.8, LOT = -2.6, YARD = -2.5, PARK = -1, DEEP = -14;
/** 굴다리 벽 */
export const PASS = [-511.7, -498.1] as const;
/** 갑문 뱃길 */
export const LOCK = [-424.4, -413.2] as const;
/** 주차장으로 내려가는 찻길의 가운데 [u, w, 높이] */
const DOWN: [number, number, number][] = [[-365, 7.7, 0], [-363.5, 2.3, -0.15], [-358, -4.7, -0.9], [-352, -10.7, -1.8], [-349, -17.7, -2.5], [-349, -23.7, -2.55]];
/** 강과 뭍의 경계: 11번 앞 옹벽, 나루쉼터의 강널말뚝 벽 */
const WEST_WALL: Line = [[-60, -322], [-56.7, -320], [-49.7, -316], [-40.7, -311], [-28.7, -309.6], [9, -309.6]];
const EAST_WALL: [number, number][] = [[202.6, 4], [203, -8], [203.5, -25], [206, -38], [212, -47], [222, -51.5], [234, -53], [247, -54.5]];
/** 남쪽으로 내려가는 붉은 길 */
const SOUTH: [number, number, number][] = [[208.2, 36.5, 0], [222, 38.8, -0.1], [234, 43.2, -0.5], [243, 51.2, -1.2], [250, 61.4, -2]];
const near = (l: [number, number, number][], u: number, w: number) => { let d = 1e9, y = 0; for (let i = 1; i < l.length; i++) { const [a, b, p] = l[i - 1], [c, e, q] = l[i], t = clamp(((u - a) * (c - a) + (w - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1), k = Math.hypot(u - lerp(a, c, t), w - lerp(b, e, t)); if (k < d) { d = k; y = lerp(p, q, t); } } return [d, y]; };

/** 모형이 서 있는 네모. 풀과 나무를 두지 않고 부딪힌다: [u0, u1, w0, w1] */
const BLOCKS: [number, number, number, number][] = [
  [-626.5, -598, -41, -7.5], [-607.3, -598, -8, 1], [-598, -592, -35, 1], [-592, -580, -26.5, 1], [-628, -598.5, -59.8, -42], [-530.5, -519.5, -53.5, -31.5], [-538, -512.2, -113, -80], [-535, -527, -123, -113],
  [-390.4, -364.2, -22.5, -19.4], [-364.8, -358.6, -14.8, -11.9], [-437, -425, -16.2, -4], [-412.5, -406, -16.2, -4],
  ...Array.from({ length: 10 }, (_, i): [number, number, number, number] => [208.36 - 52.09 * i - 2.9, 208.36 - 52.09 * i + 2.9, -6.5, 3.6]), [-322, -304, -7.5, 3.4],
];
interface Rect { u0: number; u1: number; w0: number; w1: number; step: number; us: number[]; ws: number[] }
/** 촘촘한 땅을 그리는 두 자리와, 벽이 서는 줄에 맞춘 칸 */
export const RECTS: Rect[] = [
  { u0: -702, u1: -309.4, w0: -152, w1: 66, step: 1.7, us: [-516.8, -511.75, -511.65, -498.15, -498.05, -441, -424.5, -424.3, -413.3, -413.1, -378], ws: [-29.2, -29.1] },
  { u0: 199.5, u1: 334, w0: -66, w1: 66, step: 1.5, us: [208.3, 266.02, 266.1, 267.55, 267.65, 297.9, 298], ws: [7.86, 7.96] },
];

export class DamGround {
  readonly local = toDam;
  constructor(private readonly route: Route) {}
  inside(u: number, w: number) { const m = this.dam(u, w); return m > 0 || !nearRoad(this.route, ...fromDam(u, w)) ? m : 1; }
  private dam(u: number, w: number) { let m = -1; for (const r of RECTS) m = Math.max(m, Math.min(u - r.u0, r.u1 - u, w - r.w0, r.w1 - w)); return m; }

  /** 둑 찻길에서 잰 높이. h 는 고도 자료의 높이(같은 기준) */
  private west(u: number, w: number, h: number) {
    const wr = w - damShift(u), road = wr < 7.4 ? 7.4 - wr : wr > 43.6 ? wr - 43.6 : 0;
    if (u > LOCK[0] && u < LOCK[1] && w > -31) return DEEP;
    // 1233번길과 굴다리
    const pass = u > PASS[0] && u < PASS[1], LANE = LANE0 - 1.75 * clamp((w - 46) / 20, 0, 1); if (pass) return LANE - 0.15;
    let y = h;
    if (u < PASS[0]) {
      const far = Math.max(-640 - u, 0, w - 7, -140 - w); y = lerp(PLAZA - 0.1, h, smoothstep(0, 26, far));
      if (w > 7) y = lerp(y, Math.min(h, PLAZA), smoothstep(40, 60, w));
      if (u < -566) y = lerp(y, Math.max(y, -0.12), smoothstep(-566, -573, u) * smoothstep(-16, -5, w)); // 문화관 앞은 찻길과 나란하다
      y = Math.min(y, LANE - 0.1 + clamp((PASS[0] - u) / 5.2, 0, 1) * (y - LANE + 0.1)); // 길가 비탈
    } else if (u > PASS[1] && u < -441) y = Math.min(Math.max(h, LANE + 0.2), LANE - 0.1 + (u - PASS[1]) * 0.62, lerp(LANE + 0.6, YARD, smoothstep(-490, -441, u)) + 1.4); // 굴다리와 갑문 사이의 풀밭
    else if (u >= -441 && u <= -378) y = w < -24.5 ? DEEP : YARD - 0.12;
    else { y = LOT - 0.05; const edge = on(WEST_WALL, w); if (u > edge) return DEEP; if (u < -372 && w < -45) y = lerp(DEEP, y, smoothstep(-380, -370, u)); if (w < -48) y = lerp(y, Math.min(h, -8), smoothstep(-48, -62, w)); if (w > 40) y = lerp(y, -7.2, smoothstep(42, 66, w)); }
    // 굴다리 날개벽 뒤의 흙
    for (const [e, x] of [[-1, PASS[0]], [1, PASS[1]]] as const) { const k = wr < 8.4 ? (8.4 - wr) / 17.4 : wr > 43.6 ? (wr - 43.6) / 18.4 : 0, back = (u - (x + e * 3.2 * k)) * e; if (k < 1 && back > 0.4 && back < 26) y = Math.max(y, lerp(-0.2, LANE + 0.8, k) - Math.max(0, back - 2) / 2.2); if (k > 0 && k < 1 && back <= 0 && (u - x) * e >= 0) return LANE - 0.1; }
    // 둑길의 둑
    if (road < 24) { const low = u > -548 && u < -481 && wr < 12 ? -0.45 : -0.12; y = Math.max(low < -0.2 && !road ? low : y, low - road / 1.8 + (road ? 0.05 : 0)); } // 광장 어귀에서는 길이 16cm 낮다
    const [d, q] = near(DOWN, u, w); if (d < 7) y = d < 3.3 ? q - 0.12 : lerp(q - 0.12, y, smoothstep(3.3, 7, d));
    return y;
  }
  private east(u: number, w: number, x: number, z: number, h: number) {
    const m = w > 7.9 && w < 38.4, r = this.route.nearest(x, z, 60), under = u > 266.06 && u < 297.95;
    if (under && w > 5 && w < 39.5) return -5.95;
    // 물가 벽 바깥
    let wall = -1e9; for (let i = 1; i < EAST_WALL.length; i++) { const [a, b] = EAST_WALL[i - 1], [c, e] = EAST_WALL[i], t = clamp(((u - a) * (c - a) + (w - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1), d = Math.hypot(u - lerp(a, c, t), w - lerp(b, e, t)); if (d < Math.abs(wall)) wall = ((c - a) * (w - b) - (e - b) * (u - a) > 0 ? 1 : -1) * d; }
    if (w < 4 && u < 247 && wall < 0) return DEEP;
    if (u < 207 && w < 8) return w > 0.6 && u > 201.6 ? -0.05 : u > 202.6 ? PARK - 0.05 : DEEP; // 1번 탑 옆 돌사자 자리
    let y = h;
    if (r) {
      const q = r.y - DAM.y - 0.14, l = r.lateral;
      if (l > -9.2 && l < 1.6) y = q;
      else if (l >= 1.6) y = w > 5 ? h : w < -56 ? lerp(PARK - 0.05, h, smoothstep(-56, -64, w)) : lerp(q, Math.min(q, PARK - 0.05), clamp((l - 1.6) / 2.5, 0, 1));
      else y = u > 267.6 ? -5.95 : Math.max(Math.min(q - (-9.2 - l) / 2.2, w < 8 ? 1e9 : -0.2), -3.7);
    }
    if (u >= 267.6 && u < 300 && w > -66) y = Math.min(y, -5.95);
    if (m) y = Math.max(y, -0.12);
    const out = w >= 38.4 ? w - 38.4 : 0; if (out && !under) y = Math.max(Math.min(h, -0.2), u < 266 || u > 298 ? -0.12 - out / 1.8 : -99);
    const [d, k] = near(SOUTH, u, w); if (d < 6 && w > 34) y = d < 1.9 ? k - 0.12 : lerp(k - 0.12, y, smoothstep(1.9, 6, d));
    return y;
  }
  shape(x: number, z: number, h: number) {
    const [u, w] = toDam(x, z), m = this.dam(u, w); if (m <= 0 && w < -45) return roadGround(this.route, x, z, h);
    if (m <= 0) { if (u < -620 || u > 340 || w < -45 || w > 1210) return h; const k = wet(u, w); return k <= 0 ? h : Math.min(h, u > -311 && u < 201 && w < 76 ? DAM.y + DEEP : lerp(DAM.y - 9, DAM.y + DEEP, clamp(k / 14, 0, 1))); } // 고도 자료는 둑과 얕은 바다를 뭍으로 적는다
    const y = DAM.y + (u < 0 ? this.west(u, w, h - DAM.y) : this.east(u, w, x, z, h - DAM.y)); return (u > -340 && u < 260) || (u > PASS[0] && u < PASS[1] && w > 0) ? y : lerp(h, y, smoothstep(0, 9, Math.min(m, 9)));
  }
  /** 물가 거리와 땅 쓰임 자료에 바다를 적는다. 물 빛과 갈대가 이 자료를 따른다 */
  static flood(data: SectionData) {
    const { x0, z0, cell, w: n, h: m } = data.vector.grid;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [u, w] = toDam(x0 + i * cell, z0 + j * cell); if (u < -620 || u > 345 || w < -45 || w > 1210) continue; const k = wet(u, w); if (k > 0) { data.shore[j * n + i] = Math.min(data.shore[j * n + i], Math.max(0, 128 - k)); data.cover[j * n + i] = 6; } }
  }
  /** 촘촘한 땅 밑의 성긴 땅 */
  under(x: number, z: number, h: number) { const [u, w] = toDam(x, z), m = this.dam(u, w); if (m <= 0 && w < -45) return h - roadUnder(this.route, x, z); return u > PASS[0] - 9 && u < PASS[1] + 9 && w > 40 ? h - (m < -9 ? 0 : 2.5) : m < 1 ? h : m < 8 ? h - 0.5 : h - 9; }
  /** 풀과 나무를 두지 않는 자리: 포장과 모형 */
  covered(x: number, z: number) {
    const [u, w] = toDam(x, z); if (roadCovers(this.route, x, z)) return true; if (this.dam(u, w) <= 0) { const r = u > 200 ? this.route.nearest(x, z, 14) : null; return (u > -320 && u < 215 && w > -8 && w < 45) || (!!r && r.s > 2014 && r.lateral > -9.6 && r.lateral < 2.2); }
    if (BLOCKS.some(([a, b, c, d]) => u > a - 1 && u < b + 1 && w > c - 1 && w < d + 1)) return true;
    if (u > 0) { const r = this.route.nearest(x, z, 14); return (w > 7 && w < 39.5) || (!!r && r.lateral > -9.6 && r.lateral < 2.2) || Math.hypot(u - 224, w + 41) < 5.5 || Math.hypot(u - 218, w + 32) < 4.6 || (u > 267 && u < 300) || near(SOUTH, u, w)[0] < 2.2 || w > 34; }
    const wr = w - damShift(u); if (wr > 8 && wr < 43) return true;
    if (u > PASS[0] - (w > -126 && w < 4 ? 5.6 : 0.4) && u < PASS[1] + (w < 4 ? 8.5 : 0.6)) return true; // 비탈의 관목과 돌은 모형에 있다
    if (u < -574 && u > -645 && w > 0) return true; // 문화관 앞 보도
    if (u > -441 && u < -309) return u > -350 || w > -30 || u < -372;
    if (u < PASS[0] && Math.abs((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) < 0.45) return true; // 광장의 잔디는 짧고 성기다
    if (u < PASS[0]) {
      if (Math.hypot(u + 539.2, w + 22.2) < 18.4 || Math.hypot(u + 564.8, w + 57.8) < 7 || Math.hypot(u + 564.8, w + 9.6) < 5.4 || Math.hypot(u + 565, w + 41.5) < 6.5 || Math.hypot(u + 607, w + 105) < 10) return true;
      if (w < -30 && w > -81 && u < -559 && u > -620 && !(u > -584 && u < -569 && w < -46 && w > -66)) return u < -581 || w < -44;
      if (w > -76 && w < -38 && u > -548 && u < -517) return true;
      const r = this.route.nearest(x, z, 4); return !!r || (u > -572 && u < -547 && w > -76 && w < -43 && Math.abs((u + 560) * 0.62 + (w + 52) * 0.78) < 7);
    }
    return false;
  }
  solid(x: number, z: number) {
    const [u, w] = toDam(x, z); let hit: { nx: number; nz: number; depth: number } | null = null; if (w < -125 || w > 8) return hit;
    for (const [a, b, c, e] of BLOCKS) {
      const l = u - a + 0.8, r = b + 0.8 - u, n = w - c + 0.8, f = e + 0.8 - w, d = Math.min(l, r, n, f); if (d <= 0 || (hit && hit.depth > d)) continue;
      const [p, q] = d === l ? [-1, 0] : d === r ? [1, 0] : d === n ? [0, -1] : [0, 1]; hit = { nx: DAM.ax * p - DAM.az * q, nz: DAM.az * p + DAM.ax * q, depth: d };
    }
    return hit;
  }
}

/** 모형이 대신하는 OSM 도로 토막과 건물 윤곽을 뺀다. 강변대로와 둘레의 다른 길은 남긴다 */
export function pruneDam(v: SectionVector, route: Route) {
  pruneRoad(v, route);
  const mine = (x: number, z: number, k: string) => {
    const [u, w] = toDam(x, z), wr = w - (u < 0 ? damShift(u) : -4.7), r = u > 200 ? route.nearest(x, z, 20) : null;
    if (u > -700 && u < 332 && wr > 4 && wr < 45 && !(u > 266 && u < 300 && k !== 'trunk' && k !== 'primary')) return true;
    if (r && r.s > 2025 && r.lateral > -12 && r.lateral < 4) return true;
    if (u > -640 && u < -497 && w > -150 && w < (u > -516 ? 57 : 66)) return true;
    return u > -441 && u < -308 && w > -60 && w < 60;
  };
  v.roads = v.roads.flatMap((r) => {
    const pts: [number, number][] = []; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i], z = r.p[i + 1], a = pts[pts.length - 1]; if (a) { const n = Math.floor(Math.hypot(x - a[0], z - a[1]) / 6); for (let j = 1; j < n; j++) pts.push([lerp(a[0], x, j / n), lerp(a[1], z, j / n)]); } pts.push([x, z]); }
    if (!pts.some(([x, z]) => mine(x, z, r.k))) return [r];
    const runs: [number, number][][] = [[]]; for (const p of pts) if (mine(...p, r.k)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
    return runs.filter((q) => q.length > 2).map((q) => ({ ...r, p: q.flat() }));
  });
  v.buildings = v.buildings.filter((b) => { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } const [u, w] = toDam((x * 2) / b.p.length, (z * 2) / b.p.length); return !((u > -640 && u < -308 && w > -126 && w < 60) || (u > -330 && u < 262 && w > -58 && w < 60)); });
}
