/** 화면에 그려진 바닥의 높이. 포장은 땅보다 10~15cm 위에, 땅은 2.5m 넘는 그물로 그려져서
 *  계산으로 구한 땅 높이(TerrainField.height)와 다르다. 바퀴가 잠기거나 뜨지 않게 그린 면을 그대로 찾아 준다. */
const CELL = 4;
export interface FloorMesh { position: ArrayLike<number>; index: ArrayLike<number> | null }

export class Floor {
  private readonly tris: number[] = [];
  private readonly cells = new Map<number, number[]>();
  private readonly low = new Map<number, number[]>();
  /** 위 광장과 아래 땅을 잇는 넓은 계단의 디딤판. 밑에 깔린 땅에서 2.6m 위까지 밟는다 */
  readonly stairs = new Map<number, number[]>();
  /** 땅 타일 위에 따로 그린 촘촘한 땅(깎은 비탈)의 면 */
  readonly skin = new Map<number, number[]>();
  private readonly tiles = new Map<number, { x: number; z: number; step: number; n: number; h: Float32Array }[]>();
  private key(i: number, j: number) { return (i + 65536) * 131072 + j + 65536; }

  /** 포장 한 장. keep 이 거짓을 돌려주는 자리(노선에서 먼 곳)는 버린다 */
  pave(m: FloorMesh, keep: (x: number, z: number) => boolean, cells = this.cells) {
    const P = m.position, n = m.index ? m.index.length : P.length / 3, near = new Map<number, boolean>();
    for (let t = 0; t < n; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (m.index ? m.index[t + k] : t + k) * 3), ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2];
      const ux = bx - ax, uy = P[b + 1] - P[a + 1], uz = bz - az, vx = cx - ax, vy = P[c + 1] - P[a + 1], vz = cz - az, ny = uz * vx - ux * vz, L = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      if (Math.abs(ny) < L * 0.6 || L < 1e-6) continue; // 옆면은 바닥이 아니다
      const k = this.key(Math.floor(ax / 64), Math.floor(az / 64)); let ok = near.get(k); if (ok === undefined) near.set(k, (ok = keep(ax, az))); if (!ok) continue;
      const id = this.tris.length; this.tris.push(ax, P[a + 1], az, bx, P[b + 1], bz, cx, P[c + 1], cz);
      for (let i = Math.floor(Math.min(ax, bx, cx) / CELL); i <= Math.floor(Math.max(ax, bx, cx) / CELL); i++) for (let j = Math.floor(Math.min(az, bz, cz) / CELL); j <= Math.floor(Math.max(az, bz, cz) / CELL); j++) { const q = this.key(i, j), list = cells.get(q); if (list) list.push(id); else cells.set(q, [id]); }
    }
  }
  /** 깎은 비탈의 띠를 모은다. pave 와 달리 가파른 면도 넣는다 */
  skirt(m: FloorMesh) {
    const P = m.position, I = m.index!; for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], id = this.tris.length, X = [P[a], P[b], P[c]], Z = [P[a + 2], P[b + 2], P[c + 2]]; if (Math.abs((X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0])) < 1e-7) continue;
      this.tris.push(X[0], P[a + 1], Z[0], X[1], P[b + 1], Z[1], X[2], P[c + 1], Z[2]);
      for (let i = Math.floor(Math.min(...X) / CELL); i <= Math.floor(Math.max(...X) / CELL); i++) for (let j = Math.floor(Math.min(...Z) / CELL); j <= Math.floor(Math.max(...Z) / CELL); j++) { const k = this.key(i, j), list = this.skin.get(k); if (list) list.push(id); else this.skin.set(k, [id]); }
    }
  }
  /** 시설 가운데 낮고 넓은 단(정자 바닥, 승강장, 화분). 1㎡ 넘는 윗면을 모아 두고, 설 때 바닥에서 32cm 안에 있는 것만 밟는다 */
  steps(m: FloorMesh, low: (x: number, z: number) => number) {
    const P = m.position, n = m.index ? m.index.length : P.length / 3, out: number[] = [];
    for (let t = 0; t < n; t += 3) {
      const a = (m.index ? m.index[t] : t) * 3, b = (m.index ? m.index[t + 1] : t + 1) * 3, c = (m.index ? m.index[t + 2] : t + 2) * 3; if (Math.abs((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2])) < 2) continue;
      if ([a, b, c].some((k) => { const up = P[k + 1] - low(P[k], P[k + 2]); return up > -0.4 && up < 0.6; })) out.push(a / 3, b / 3, c / 3);
    }
    if (out.length) this.pave({ position: P, index: out }, () => true, this.low);
  }
  /** 땅 타일 하나. h 는 한 변이 n 인 꼭짓점 높이 */
  tile(x: number, z: number, step: number, n: number, h: Float32Array) {
    const t = { x, z, step, n, h }, L = step * (n - 1); for (let i = Math.floor(x / 80); i * 80 < x + L; i++) for (let j = Math.floor(z / 80); j * 80 < z + L; j++) { const k = this.key(i, j), list = this.tiles.get(k); if (list) list.push(t); else this.tiles.set(k, [t]); }
  }
  /** 타일 위에 따로 그린 촘촘한 땅의 높이. 그 밖이면 undefined */
  over?: (x: number, z: number) => number | undefined;
  /** 그린 땅의 높이. 타일의 삼각형 나눔(terrain.ts)과 같다 */
  land(x: number, z: number): number | undefined {
    const o = this.over?.(x, z), t = this.tileAt(x, z); return o === undefined ? t : t === undefined ? o : Math.max(o, t);
  }
  private tileAt(x: number, z: number): number | undefined {
    let y: number | undefined; // 두 타일이 맞닿은 금 위에서는 화면에 보이는 높은 쪽을 쓴다
    for (const t of this.tiles.get(this.key(Math.floor(x / 80), Math.floor(z / 80))) ?? []) {
      const u = (x - t.x) / t.step, v = (z - t.z) / t.step; if (u < 0 || v < 0 || u > t.n - 1 || v > t.n - 1) continue;
      const i = Math.min(t.n - 2, Math.floor(u)), j = Math.min(t.n - 2, Math.floor(v)), a = u - i, b = v - j, k = j * t.n + i, h = t.h;
      const w = a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + t.n] - h[k]) * b : h[k + t.n + 1] + (h[k + t.n] - h[k + t.n + 1]) * (1 - a) + (h[k + 1] - h[k + t.n + 1]) * (1 - b);
      if (u > 1e-3 && v > 1e-3 && u < t.n - 1.001 && v < t.n - 1.001) return w; y = Math.max(y ?? w, w);
    }
    return y;
  }
  /** 이 자리에 그린 포장 가운데 가장 높은 면. base 위아래 near(m) 안의 것만 본다 */
  paved(x: number, z: number, base: number, near: number, cells = this.cells): number | undefined {
    let y: number | undefined; const T = this.tris;
    for (const i of cells.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const ax = T[i], az = T[i + 2], bx = T[i + 3], bz = T[i + 5], cx = T[i + 6], cz = T[i + 8], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const h = u * T[i + 1] + v * T[i + 4] + (1 - u - v) * T[i + 7]; if (h > (y ?? -Infinity) && Math.abs(h - base) < near) y = h;
    }
    return y;
  }
  /** 이 자리에서 보이는 가장 높은 바닥. base 는 계산한 땅 높이이고, 그 위아래 0.9m 안의 포장만 본다(고가 밑을 지날 때 상판에 오르지 않게) */
  top(x: number, z: number, base: number) { const l = this.land(x, z) ?? base, y = Math.max(l, this.paved(x, z, base, 0.9) ?? l, this.stairs.size ? this.paved(x, z, l, 2.6, this.stairs) ?? l : l); return Math.max(y, this.paved(x, z, y, 0.32, this.low) ?? y); }
}
