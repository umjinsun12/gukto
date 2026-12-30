import { clamp, lerp, rng, smoothstep } from './math';
import type { Route } from './route';

/** 이화령 고갯마루(새재 45.28~45.48km)의 땅. 모형(scripts/assets/ihwaryeong.py)과 같은 좌표를 쓴다:
 *  기준점(36.75205, 128.032112)에서 잰 동쪽 E 와 북쪽 N(m), 높이는 해발 529.2m 에서 위.
 *  자리는 참고 자료(괴산 쪽 2024-09-02, 문경 쪽 2024-09-27)에서 쟀고, 벽 뒤와 터널 위 흙의 높이는 벽 윗선에 맞춘 어림이다 */
export const IHWA = { x: -4271.95, y: 529.2, z: -1337.41, from: 45276, to: 45480 };
/** 터널: 괴산 쪽 앞벽 가운데, 축 방향, 앞벽이 보는 방향, 길이, 앞벽 반폭, 앞벽 윗높이 */
export const BORE = { c: [14.9, -12.9], ax: [0.919, -0.394], up: [0.394, 0.919], len: 48, half: 8.75, wall: 6.1, top: 11 } as const;
/** 길 가운데 선 [E, N, 높이]. 4m 간격이고 saejae.ts 의 nudge 를 적용한 노선과 같다 */
const ROAD: readonly (readonly [number, number, number])[] = [[-34.07, 62.24, -3.58], [-30.61, 60.19, -3.31], [-27.07, 57.98, -3.04], [-23.99, 55.39, -2.8], [-20.99, 52.71, -2.55], [-18.2, 49.3, -2.3], [-16.57, 45.63, -2.07], [-14.94, 41.73, -1.84], [-13.68, 37.94, -1.62], [-12.26, 34.19, -1.42], [-10.87, 30.44, -1.23], [-9.49, 26.68, -1.04], [-8.14, 22.91, -0.84], [-6.81, 19.14, -0.65], [-5.5, 15.42, -0.47], [-4.03, 11.7, -0.32], [-2.44, 8.02, -0.16], [-1.05, 4.27, -0.01], [0.71, 1.71, 0.1], [3.09, -1.56, 0.21], [5.68, -4.62, 0.31], [8.49, -7.47, 0.42], [11.62, -10, 0.53], [15.01, -12.28, 0.63], [17.91, -13.38, 0.71], [21.71, -14.66, 0.75], [25.45, -16.09, 0.8], [29.17, -17.55, 0.84], [32.92, -18.96, 0.89], [36.68, -20.35, 0.94], [40.42, -21.8, 0.93], [44.11, -23.34, 0.92], [47.76, -24.98, 0.91], [51.35, -26.75, 0.9], [54.85, -28.74, 0.89], [57.92, -30.88, 0.87], [61.35, -33.4, 0.82], [64.72, -36.11, 0.77], [66.82, -38.02, 0.71], [68.77, -41.54, 0.63], [70.88, -44.97, 0.55], [72.61, -48.58, 0.46], [74.11, -52.29, 0.38], [75.11, -56.09, 0.27], [75.95, -60.01, 0.16], [76.67, -63.97, 0.04], [77.42, -68.16, -0.08], [78.47, -72.07, -0.23], [79.66, -75.91, -0.38], [81.1, -79.64, -0.53], [82.68, -83.31, -0.68], [84.36, -86.95, -0.82], [86.36, -90.64, -0.99], [88.52, -94.02, -1.17], [90.68, -97.41, -1.36]];
/** 고른 터의 둘레 [E, N, 바로 밖 땅의 높이]. 셋째 값이 있는 꼭짓점끼리 이은 변은 벽이고 그 뒤는 흙으로 메운다 */
type Corner = readonly [number, number, number?];
const BASE: readonly Corner[] = [
  [-36.3, 66.1], [-26, 48], [-24.5, 40], [-27.6, 30.8], [-30.6, 14], [-33, 9.6], [-35.9, -10.7], [-39.2, -23.4], [-42, -30], [-43.5, -40], [-46, -44], [-52.5, -45.2], [-62.5, -58], [-45, -72.6], [-38, -73.4], [-24.5, -62], [-27.5, -54.5, 2.2],
  // 마당 동쪽 돌 축대, 문경 쪽으로 난 오른쪽 날개벽
  [-22.8, -47, 2.7], [-15.8, -38.6, 3.4], [-9.2, -30.6, 3.9], [-4.6, -24.4, 6.2], [-2.6, -21.9, 6.35], [0.2, -20.6, 6.45], [3.6, -20.2, 6.9], [7.4, -20.5, 8.9], [11.45, -20.95, 10.9],
  [55.56, -39.85, 10.9], [59.4, -43.4, 7.9], [63.5, -48.4, 5.3], [66.8, -53.4, 3.3], [69, -57.4, 1.4], [70.4, -63], [71.9, -70], [73.8, -78], [77, -87], [86.9, -99.8],
  [94.5, -95], [92, -72], [88.6, -58], [87, -47], [86, -34.6], [82, -22.2], [81.4, -10.2], [74.6, -9, 3], [67, -13.4, 7], [61.4, -17.6, 10.2], [63, -19.6, 10.4], [63.2, -21.7, 10.8], [62.46, -23.78, 11],
  // 괴산 쪽 왼쪽 날개벽과 그 끝의 막돌
  [18.35, -4.86, 10.8], [12.6, 0.6, 7.8], [8.2, 4.8, 4.9], [3.6, 9, 1.9], [0.2, 12.4, 1.45], [-2, 17.5, 1.1], [-3.3, 23.5], [-5.5, 31], [-8.6, 39], [-13, 48], [-21, 57], [-31.8, 70],
];
const E0 = Math.min(...BASE.map((p) => p[0])), E1 = Math.max(...BASE.map((p) => p[0])), N0 = Math.min(...BASE.map((p) => p[1])), N1 = Math.max(...BASE.map((p) => p[1]));
/** 이 높이보다 밖이 높으면 벽으로 본다. 벽에서 SKIP 안쪽의 땅은 2.5m 그물이 벽 앞으로 비어져 나오지 않게 낮춰 두고, 따로 그린 흙(world/saejae-ihwa.ts)이 덮는다 */
const STEP = 0.45, SKIP = 3.6;
export const COVER_OUT = 7.6;

/** 벽을 따라간 꺾은선들. 마주 이은 [E, N] 의 줄 */
export const WALLS = BASE.map((p, i) => [p, BASE[(i + 1) % BASE.length]] as const).filter(([a, b]) => a[2] !== undefined && b[2] !== undefined);

export class IhwaGround {
  static for(id: string, route: Route, off: number) { return id === 'saejae' && IHWA.to > off + 4 && IHWA.from < off + route.length - 4 ? new IhwaGround() : null; }
  local(x: number, z: number): [number, number] { return [x - IHWA.x, IHWA.z - z]; }
  world(e: number, n: number): [number, number] { return [e + IHWA.x, IHWA.z - n]; }
  /** 터널 좌표: 괴산 쪽 앞벽에서 안으로 t, 왼쪽(북쪽)이 + 인 l */
  bore(e: number, n: number): [number, number] { const a = e - BORE.c[0], b = n - BORE.c[1]; return [a * BORE.ax[0] + b * BORE.ax[1], a * BORE.up[0] + b * BORE.up[1]]; }
  /** 터널 안에 서면 바깥은 양쪽 입구로만 보인다. 그 자리에서 반지름 r 인 것이 보일 수 있는지 가리는 셈을 돌려준다(바깥이거나 터널 위면 없음).
   *  그림자가 보이는 땅에 떨어질 수 있는 것은 남기도록 넉넉히 잡는다 */
  sight(x: number, y: number, z: number): ((x: number, z: number, r?: number) => boolean) | undefined {
    const [t, l] = this.bore(...this.local(x, z)); if (t < 0.6 || t > BORE.len - 0.6 || Math.abs(l) > BORE.wall || y > IHWA.y + BORE.top) return undefined;
    return (px, pz, r = 14) => { const [q, m] = this.bore(...this.local(px, pz)), near = q < t ? 0 : BORE.len, k = Math.abs((t - near) / (Math.abs(q - t) + 1e-6)); if (k >= 1) return Math.abs(q - near) < r || Math.abs(m) < BORE.wall + 1; return Math.abs(l + (m - l) * k) < BORE.wall + r * k; };
  }
  /** sight 의 네모 판: 땅과 숲의 큰 토막이 입구 너머로 보일 수 있는지 본다. (dx, dz) 는 보는 방향이라 등 뒤의 입구는 뺀다 */
  view(x: number, y: number, z: number, dx: number, dz: number): { side: number; seen(x0: number, x1: number, z0: number, z1: number): boolean } | undefined {
    if (!this.sight(x, y, z)) return undefined;
    const [t, l] = this.bore(...this.local(x, z)), ahead = dx * BORE.ax[0] - dz * BORE.ax[1], ends = [0, BORE.len].filter((n) => (n > t ? ahead : -ahead) > -0.55), pad = 12;
    return { side: ends.reduce((s, n) => s + (n ? 2 : 1), 0), seen: (x0, x1, z0, z1) => ends.some((n) => { const w = BORE.wall + 0.5, d = Math.abs(t - n); let front = false, left = true, right = true;
      for (const px of [x0 - pad, x1 + pad]) for (const pz of [z0 - pad, z1 + pad]) { const [q, m] = this.bore(...this.local(px, pz)), f = n > t ? q - t : t - q; if (f > 0) front = true; if (m - l < ((w - l) / d) * f) left = false; if (m - l > ((-w - l) / d) * f) right = false; }
      return front && !left && !right; }) };
  }
  /** 가장 가까운 길 자리의 노선 거리(m). ROAD 는 IHWA.from 부터 4m 간격이다 */
  along(e: number, n: number) {
    let best = Infinity, s = 0; for (let i = 0; i < ROAD.length - 1; i++) { const [ax, ay] = ROAD[i], [bx, by] = ROAD[i + 1], ux = bx - ax, uy = by - ay, t = clamp(((e - ax) * ux + (n - ay) * uy) / (ux * ux + uy * uy), 0, 1), d = (e - ax - ux * t) ** 2 + (n - ay - uy * t) ** 2; if (d < best) { best = d; s = (i + t) * 4; } } return IHWA.from + s;
  }
  /** 가장 가까운 길 자리의 거리와 길 높이. 고른 터는 ROAD 의 앞뒤 끝보다 조금 넓으므로, 끝에서는 같은 기울기로 이어 본다(높이가 멈추면 땅이 앞뒤 포장 위로 솟는다) */
  private road(e: number, n: number) {
    let best = Infinity, y = 0; for (let i = 0; i < ROAD.length - 1; i++) { const [ax, ay, h] = ROAD[i], [bx, by, k] = ROAD[i + 1], ux = bx - ax, uy = by - ay, t = clamp(((e - ax) * ux + (n - ay) * uy) / (ux * ux + uy * uy), i ? 0 : -2.5, i < ROAD.length - 2 ? 1 : 2), d = (e - ax - ux * t) ** 2 + (n - ay - uy * t) ** 2; if (d < best) { best = d; y = h + (k - h) * t; } }
    return [Math.sqrt(best), y] as const;
  }
  /** 고른 바닥의 높이(529.2m 에서). 길 가까이는 길 높이, 휴게소 마당은 0, 문경 쪽 전망 자리는 0.5 */
  bed(e: number, n: number) {
    const [d, y] = this.road(e, n);
    if (e < 6 && n < 34) return lerp(y, 0, smoothstep(4, 14, d) * smoothstep(34, 14, n));
    return e > 56 && n > -66 ? lerp(y, 0.5, smoothstep(4.5, 9, d) * smoothstep(-66, -50, n)) : y;
  }
  /** 둘레까지의 거리(안쪽이 음수), 가장 가까운 변이 벽이면 그 윗높이, 그 자리의 바닥 높이, 밖으로 향하는 방향 */
  private rim(e: number, n: number) {
    let best = Infinity, inside = false, wall = NaN, qx = 0, qy = 0;
    for (let i = 0, j = BASE.length - 1; i < BASE.length; j = i++) {
      const [ax, ay, ah] = BASE[j], [bx, by, bh] = BASE[i], ux = bx - ax, uy = by - ay; if (ay > n !== by > n && e < (ux * (n - ay)) / uy + ax) inside = !inside;
      const t = clamp(((e - ax) * ux + (n - ay) * uy) / (ux * ux + uy * uy), 0, 1), px = ax + ux * t, py = ay + uy * t, d = (e - px) ** 2 + (n - py) ** 2;
      if (d < best - 1e-9) { best = d; qx = px; qy = py; wall = ah !== undefined && bh !== undefined ? ah + (bh - ah) * t : NaN; }
    }
    const d = Math.sqrt(best); return { d: inside ? -d : d, wall, qx, qy };
  }
  private near(e: number, n: number, m: number) { return e > E0 - m && e < E1 + m && n > N0 - m && n < N1 + m; }
  /** 메운 흙의 윗면(529.2m 에서). 터널 위와 벽 뒤. h 는 다듬기 전의 땅 */
  crown(e: number, n: number, h: number) {
    const [t, l] = this.bore(e, n); if (t > -0.5 && t < BORE.len + 0.5 && Math.abs(l) < BORE.half) return BORE.top - 0.1 + 0.8 * Math.sin((Math.PI * clamp(t, 0, BORE.len)) / BORE.len) * (1 - (l / BORE.half) ** 2);
    const r = this.rim(e, n), d = Math.max(0, r.d); if (!(r.wall > -9)) { const b = this.bed(r.qx, r.qy) - 0.14; return clamp(h, b - d / 1.7, b + d / 1.5); } return clamp(h, r.wall - 0.15 - Math.max(0, d - 9) / 1.7, r.wall - 0.1 + Math.max(0, d - 1) / 1.5);
  }
  shape(x: number, z: number, h: number) {
    const [e, n] = this.local(x, z); if (!this.near(e, n, 60)) return h;
    const r = this.rim(e, n), bed = this.bed(r.d < 0 ? e : r.qx, r.d < 0 ? n : r.qy) - 0.14; if (r.d <= 0.25) return IHWA.y + bed;
    if (r.wall > bed + STEP) return r.d < SKIP ? IHWA.y + bed : IHWA.y + this.crown(e, n, h - IHWA.y);
    return clamp(h, IHWA.y + bed - (r.d - 0.25) / 1.7, IHWA.y + bed + r.d / 1.5);
  }
  /** 풀과 나무가 서는 높이가 땅 높이와 다른 자리(터널 위와 벽 뒤에 따로 그린 흙). 아니면 null */
  top(x: number, z: number, h: () => number) {
    const [e, n] = this.local(x, z); if (!this.near(e, n, 8)) return null;
    const [t, l] = this.bore(e, n); if (t > 1.2 && t < BORE.len - 1.2 && Math.abs(l) <= BORE.half) return IHWA.y + this.crown(e, n, 0);
    const r = this.rim(e, n); return r.d > 0.7 && r.d < SKIP + 2.6 && r.wall > this.bed(r.qx, r.qy) + STEP ? IHWA.y + this.crown(e, n, h() - IHWA.y) : null;
  }
  /** 풀을 두지 않는 자리: 고른 터 안과, 따로 그린 흙이 덮는 벽 뒤 */
  covered(x: number, z: number) { const [e, n] = this.local(x, z); if (!this.near(e, n, 6)) return false; const r = this.rim(e, n); return r.d < 0.3 || (r.d < SKIP + 2.6 && r.wall > this.bed(r.qx, r.qy) + STEP); }
  /** 숲을 woods 가 맡는 자리. 산을 덮는 숲(world/forest.ts)은 비켜 간다 */
  grove(x: number, z: number) { const [e, n] = this.local(x, z); if (!this.near(e, n, 20)) return false; const r = this.rim(e, n); return r.d < 3 || (r.d < 18 && r.wall > this.bed(r.qx, r.qy) + STEP); }
  /** 고른 터의 가장자리에서 숲 쪽으로 떨어진 거리(m). 멀리 벗어난 자리는 0 */
  behind(x: number, z: number) { const [e, n] = this.local(x, z); return this.near(e, n, 45) ? this.rim(e, n).d : 0; }
  /** 휴게소 마당의 서쪽 난간 너머는 먼 산까지 트여 있다(2024년 참고 자료). 그 비탈에 선 숲의 윗선이 넘지 못하는 높이(해발 m). 다른 곳은 Infinity.
   *  난간에서 멀어질수록 조금씩 낮추고, 양 끝에서는 차츰 풀어 숲이 끊겨 보이지 않게 한다. 사진에 있는 소나무는 이 선을 따르지 않는다 */
  lid(x: number, z: number) {
    const [e, n] = this.local(x, z); if (e > -20 || !this.near(e, n, 95)) return Infinity;
    const r = this.rim(e, n); if (r.d < 0 || r.d > 90 || r.qx > -23 || r.wall > -9) return Infinity;
    const loose = Math.max(smoothstep(38, 58, r.qy), smoothstep(-56, -66, n)); return loose >= 1 ? Infinity : IHWA.y + this.bed(r.qx, r.qy) - 0.35 - 0.07 * r.d + 9 * loose;
  }
  /** 벽 뒤와 터널 위의 숲: 벽 윗선에 붙은 떨기, 그 뒤의 나무. 자리와 키는 참고 자료의 숲 덮임과 참고 자료의 윗선에 맞춘 어림이다. h 는 나무의 키(m), 떨기는 배율 */
  woods() {
    const r = rng(4531), out: { x: number; z: number; kind: 'tree' | 'pine' | 'fir' | 'shrub'; h: number; lit: number }[] = [], add = (e: number, n: number, kind: 'tree' | 'pine' | 'fir' | 'shrub', h: number, lit = 0.8) => { const [x, z] = this.world(e, n); out.push({ x, z, kind, h, lit }); };
    for (const [st, tree] of [[1.2, false], [4.3, true]] as const) for (let e = E0 - 20; e < E1 + 20; e += st) for (let n = N0 - 20; n < N1 + 20; n += st) {
      const a = e + r() * st * 0.9, b = n + r() * st * 0.9, pick = r(), size = r(), [t, l] = this.bore(a, b), cap = t > 1.4 && t < BORE.len - 1.4 && Math.abs(l) <= BORE.half, q = this.rim(a, b), wall = q.wall > this.bed(q.qx, q.qy) + STEP, edge = cap ? Math.min(t, BORE.len - t) : q.d;
      if (!cap && !(wall && q.d > 0.8 && q.d < 19)) continue;
      if (tree) { if (edge > 1.6 && pick < (cap ? 0.8 : 0.92)) add(a, b, pick < 0.24 ? 'pine' : 'tree', cap ? 2.4 + size * 2.6 : (3.6 + size * 3) * (0.8 + 0.45 * smoothstep(3, 14, q.d))); }
      else if (edge < 3 || pick < 0.7) add(a, b, 'shrub', (edge < 1.6 ? 0.5 : 0.8) + size * 0.5);
    }
    // 사진에서 자리를 잰 나무: 마당 동쪽 축대 앞의 소나무 줄, 문경 쪽 앞벽 옆의 큰 바늘잎나무와 떨기
    for (const [e, n, h] of [[-7.6, -25.6, 8.2], [-10.3, -29.6, 9], [-13.2, -33.6, 8.6], [-16.3, -37.6, 9.2], [-19.6, -41.6, 8.4], [-22.8, -45.4, 8.8], [-25.2, -50, 8.6]]) add(e, n, 'pine', h, 1.5);
    // 부스 뒤 큰 소나무(sections/saejae.pass.ts)의 오른쪽으로 이어지는 낮은 솔. 어림
    for (const [e, n, h] of [[-51.5, -39.5, 8], [-52, -34.5, 7.4], /* 안내판 뒤로 꼭대기만 보이는 소나무. 참고 자료 두 장의 방위를 엇갈려 자리를 쟀다 */ [-49.7, -19.6, 9.6]]) add(e, n, 'pine', h, 1.3);
    for (const [e, n, h] of [[73.6, -18, 15.5], [77.5, -12.2, 7]]) add(e, n, 'fir', h, 1.2);
    for (const [e, n, h] of [[76.4, -16.6, 10], [79.4, -17.8, 7.5], [70.6, -13.8, 8], [81.9, -58.4, 8.6], [84.8, -52.6, 6.5]]) add(e, n, 'tree', h, 0.9);
    // 막돌 축대가 끝난 북쪽 길섶의 풀숲
    for (let k = 0; k < 22; k++) add(-1.1 - k * 0.33 + (k % 2) * 1.1, 24.6 + k * 0.82, 'shrub', 0.7 + (k % 3) * 0.14);
    // 전망 자리 뒤의 우산꼴 소나무
    for (const [e, n, h] of [[84.7, -33.3, 10], [83.2, -30.9, 9.2], [85.6, -35.6, 9.4], [87.4, -28.3, 10], [86.2, -21.8, 7], [89.5, -42.5, 9], [88.4, -47.5, 8.4], [87.5, -36.8, 8.4]]) add(e, n, 'pine', h, 1.15);
    // 돌 축대 앞, 솔 밑의 떨기 줄
    for (let k = 0; k < 11; k++) add(-6.2 - k * 1.55, -23.4 - k * 2.05, 'shrub', 0.95 + (k % 3) * 0.18);
    for (const [e, n] of [[64.2, -19.8], [65.8, -18.6], [67.8, -17.6], [70, -16.6], [72.4, -15.8], [74.6, -14.4], [77, -14.2], [79.4, -13.6], [80.6, -16.4], [82.4, -18.6], [84.6, -20.4], [85.6, -24.4], [86.4, -29.6], [86.6, -34.2]]) add(e, n, 'shrub', 0.75);
    return out;
  }
  /** 부딪히는 자리: 벽과 터널 안쪽 벽. 밀려날 방향과 깊이 */
  solid(x: number, z: number) {
    const [e, n] = this.local(x, z); if (!this.near(e, n, 3)) return null;
    const [t, l] = this.bore(e, n); if (t > -0.4 && t < BORE.len + 0.4 && Math.abs(l) < BORE.half) { const k = Math.sign(l), deep = Math.abs(l) - BORE.wall; return deep > 0 ? { nx: -k * BORE.up[0], nz: k * BORE.up[1], depth: deep } : null; }
    const r = this.rim(e, n); if (r.d < -0.8 || r.d > 2.5 || !(r.wall > this.bed(r.qx, r.qy) + STEP)) return null;
    const s = Math.sign(r.d) || 1, m = Math.max(1e-6, Math.abs(r.d)), ox = (s * (e - r.qx)) / m, oy = (s * (n - r.qy)) / m; return { nx: -ox, nz: oy, depth: r.d + 0.8 };
  }
}
