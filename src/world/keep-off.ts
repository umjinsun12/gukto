import type { TerrainField } from '../core/terrain-field';

type Shape = { attributes: Record<string, { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }> };
/** 새재: 심은 풀과 나무의 잎이 달리는 포장 위로 넘어오면 넘은 만큼만 옆으로 물린다. 심는 수와 난수의 순서는 건드리지 않아 다른 식물의 모습은 그대로다.
 *  돌려주는 함수는 행렬 e(원점 ox, oz 를 뺀 자리)를 고쳐 쓴다. 남한강은 심은 나무와 떨기의 잎이 loose(m)보다 깊이 들어왔을 때만 물린다. 다른 노선은 null */
export function keepOff(field: TerrainField, ground: (x: number, z: number) => number = (x, z) => field.height(x, z), loose = 0) {
  if (field.data.def.id !== 'saejae' && !loose) return null;
  const from = field.data.part?.from ?? 0, { route } = field, dots = new WeakMap<Shape, { p: number[]; /** 옆으로 가장 먼 잎과 가장 높은 잎 */ r: number; h: number }>();
  const dotsOf = (g: Shape) => {
    let q = dots.get(g); if (q) return q; const P = g.attributes.position, step = Math.max(1, Math.floor(P.count / 160)), p: number[] = []; let r = 0, h = 0;
    for (let i = 0; i < P.count; i += step) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); p.push(x, y, z); r = Math.max(r, Math.hypot(x, z)); h = Math.max(h, Math.abs(y)); }
    dots.set(g, (q = { p, r, h })); return q;
  };
  /** shapes 는 가까이에서 쓰는 단계의 모형들(단계마다 잎 폭이 조금씩 다르다). s 는 심은 자리의 노선 거리. 주면 노선이 굽어 다른 데의 길 위에 떨어진 것을 가려낸다. most(m)보다 멀리 옮겨야 하면 제자리에 둔다(큰 나무) */
  return (shapes: Shape[], e: number[] | Float32Array, ox = 0, oy = 0, oz = 0, s?: number, most = Infinity) => {
    const sets = shapes.map(dotsOf), x0 = e[12] + ox, y0 = e[13], z0 = e[14] + oz, wide = Math.max(Math.hypot(e[0], e[2]), Math.hypot(e[8], e[10])), tilt = Math.hypot(e[4], e[6]); let far = 0; for (const q of sets) far = Math.max(far, q.r * wide * 1.42 + q.h * tilt);
    // 옮긴 자리가 되돌아온 길에 다시 걸릴 수 있어 몇 번 되풀이한다
    for (let n = 0; n < 8; n++) {
      const x = e[12] + ox, z = e[14] + oz, h = route.nearest(x, z, 24); if (!h) break; /* 남한강 37·38번 자료의 다리 들머리는 덩굴과 떨기가 정말 길 위로 넘어와 있다 */ if (loose && h.s + from > 10250 && h.s + from < 10380) break;
      const [L, R] = route.edge(h.s), side = h.lateral - L < R - h.lateral ? -1 : 1, inside = side * ((side < 0 ? L : R) - h.lateral);
      // 넓은 광장이나 분리대에 일부러 심은 것(포장 안 1m 넘게, 폭 9m 넘는 곳)은 그대로 둔다. 노선이 굽어 다른 데의 길 위에 떨어진 것은 어디서나 물린다
      if (inside < -far - 0.6 || (inside > 1 && !n && R - L > 9 && (s === undefined || Math.abs(h.s - s) < 3))) break; const m = route.at(h.s); let deep = 0;
      for (const { p } of sets) for (let i = 0; i < p.length; i += 3) { const y = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13] + oy - m.y; if (y < 0 || y > 2.5) continue; const dx = e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2], dz = e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2]; const out = side * (dz * m.tx - dx * m.tz); if (inside - out < deep - 0.6) continue; /* 폭이 바뀌는 곳이 있어 잎이 있는 자리의 포장 끝으로 잰다 */ deep = Math.max(deep, side * (route.edge(h.s + dx * m.tx + dz * m.tz)[side < 0 ? 0 : 1] - h.lateral) - out); }
      if (deep <= (n ? 0.05 : Math.max(0.05, loose))) break; const k = side * (deep + (inside > 1 ? inside : 0)), nx = x - m.tz * k, nz = z + m.tx * k;
      if (!h.bridge) e[13] += ground(nx, nz) - ground(x, z); e[12] = nx - ox; e[14] = nz - oz;
    }
    if (Math.hypot(e[12] + ox - x0, e[14] + oz - z0) > most) { e[12] = x0 - ox; e[13] = y0; e[14] = z0 - oz; }
  };
}
