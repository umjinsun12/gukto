import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import { box, cyl, T, tint } from './geo';

/** 한강 86번(압구정 나루)의 물결 지붕 쉼터, 유람선, 물에 뜬 선착장. 치수는 참고 자료에서 잰 어림이다. 상호와 글자는 넣지 않는다.
 *  셋 다 길가 소품 하나로 놓는다. 좌표는 +x 가 길 오른쪽, -z 가 가는 쪽이고 바닥은 y = 0 이다. w 는 그 자리에서 본 물 높이(m) */
type G = THREE.BufferGeometry[];
const WHITE = '#eef0ee', DARK = '#23292d', RAIL = '#e6e8e6', STEEL = '#6b7277';

/** 격자 (i, j) 를 이은 면. 뒤집으면 반대쪽을 본다 */
function sheet(nu: number, nv: number, at: (u: number, v: number) => [number, number, number], color: string, flip = false) {
  const p: number[] = [], idx: number[] = [], k = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...at(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * k + j; if (flip) idx.push(a, a + 1, a + k, a + 1, a + k + 1, a + k); else idx.push(a, a + k, a + 1, a + 1, a + k, a + k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return tint(g, color);
}
/** (가로, 높이) 모양을 두께 d 로 밀어 낸 판. m 은 놓는 자리 */
const plate = (pts: [number, number][], d: number, color: string, m: THREE.Matrix4, holes: [number, number][][] = []) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return tint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), color, m);
};
/** 빛이 비쳐 드는 천의 밑면. 법선을 위로 뒤집어 천 위의 하늘빛을 받게 한다(밑면은 weathered 가 회색으로 가라앉힌다) */
const glow = (g: THREE.BufferGeometry, r: number, gr: number, b: number) => { const c = g.attributes.color as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < c.count; i++) { c.setXYZ(i, r, gr, b); n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } return g; };
/** 두 점을 잇는 각재 */
const bar = (a: [number, number, number], b: [number, number, number], w: number, h: number, color: string) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.BoxGeometry(w, h, d), q = new THREE.Object3D(); q.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); q.lookAt(b[0], b[1], b[2]); q.updateMatrix(); return tint(g, color, q.matrix);
};

/** 물결 지붕 쉼터: 칸마다 앞뒤 기둥 사이로 둥근 활이 솟고 흰 천이 덮인다. 칸은 길 방향 13.3m, 앞뒤 6.2m. 아래에 등받이 없는 긴 의자 */
export function waveShelter(bays = 3): G {
  const g: G = [], L = 13.3, D = 6.2, H = 3.15, UP = 1.95, n = 14, z0 = (-bays * L) / 2;
  const arch = (u: number) => UP * (1 - Math.abs(2 * u - 1) ** 2.1), roof = (v: number) => 0.32 * Math.sin(Math.PI * v);
  for (let b = 0; b <= bays; b++) for (const x of [-D / 2, D / 2]) g.push(box(0.34, H, 0.34, STEEL, T(x, H / 2, z0 + b * L)), box(0.52, 0.16, 0.52, STEEL, T(x, H + 0.05, z0 + b * L)));
  for (let b = 0; b < bays; b++) {
    const z = (u: number) => z0 + (b + u) * L, y = (u: number, v: number) => H + 0.12 + arch(u) * (1 + 0.1 * Math.sin(Math.PI * v)) + roof(v) * Math.sin(Math.PI * u), X = (v: number) => (v - 0.5) * (D + 0.5);
    g.push(sheet(n, 6, (u, v) => [X(v), y(u, v) + 0.09, z(u)], '#e2e2dc', false), glow(sheet(n, 6, (u, v) => [X(v), y(u, v) - 0.05, z(u)], WHITE, true), 0.42, 0.31, 0.11));
    // 앞뒤 끝의 굵은 회색 활과 천 밑의 가는 갈빗대
    for (const [v, w, h, c, dy] of [[0, 0.16, 0.4, '#777b7b', -0.04], [1, 0.16, 0.4, '#777b7b', -0.04], [0.33, 0.1, 0.14, '#6c6046', -0.12], [0.67, 0.1, 0.14, '#6c6046', -0.12]] as const)
      for (let i = 0; i < n; i++) { const a = i / n, e = (i + 1) / n; g.push(bar([X(v), y(a, v) + dy, z(a)], [X(v), y(e, v) + dy, z(e)], w, h, c)); }
    for (const v of [0.02, 0.98]) for (const u of [0.28, 0.72]) {
      const x = X(v) * 0.42, zc = z(u); g.push(box(0.42, 0.07, 3.1, '#4c443c', T(x, 0.46, zc)));
      for (const k of [-1.05, 1.05]) g.push(box(0.34, 0.05, 0.05, '#35373a', T(x, 0.05, zc + k)), ...[-0.16, 0.16].map((q) => box(0.05, 0.42, 0.07, '#35373a', T(x + q, 0.23, zc + k))));
    }
  }
  return g;
}

/** 난간: 점을 이은 줄마다 세로 막대와 가로대 셋. mesh 를 주면 그 색 그물판을 댄다 */
function rail(g: G, pts: [number, number, number][], h = 1.05, step = 1.5, mesh?: string) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(len / step)), up = (p: [number, number, number], y: number): [number, number, number] => [p[0], p[1] + y, p[2]];
    for (const y of [h, h * 0.68, h * 0.36]) g.push(bar(up(a, y), up(b, y), y === h ? 0.07 : 0.035, y === h ? 0.07 : 0.035, RAIL));
    for (let k = i ? 1 : 0; k <= n; k++) g.push(box(0.05, h, 0.05, RAIL, T(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n) + h / 2, lerp(a[2], b[2], k / n))));
    if (mesh) g.push(bar(up(a, h * 0.34), up(b, h * 0.34), 0.02, h * 0.56, mesh));
  }
}
/** 배의 절반 폭(갑판 높이). t 는 뱃고물 0, 뱃머리 1 */
const beam = (t: number) => lerp(4.7, 5.6, smoothstep(0, 0.25, t)) * (1 - clamp((t - 0.6) / 0.4, 0, 1) ** 2.2);

/** 유람선: 길이 62m. 막힌 흰 고물, 활꼴 창이 이어진 두 층, 뒤로 누운 굴뚝, 나팔꼴 돛대. 고물이 +z(오는 사람 쪽)를 본다 */
export function cruiseShip(w = 0): G {
  const g: G = [], LEN = 62, Z = (t: number) => LEN / 2 - t * LEN, D1 = 1.7, D2 = 4.2, D3 = 6.7, N = 26;
  const hull = (t: number, y: number) => { const f = clamp((y + 0.6) / 2.3, 0, 1), bow = smoothstep(0.6, 1, t); return beam(t) * lerp(lerp(0.9, 0.35, bow), 1, f ** 0.8); };
  const nose = (t: number, y: number) => Z(t) + (t > 0.7 ? (1 - clamp((y + 0.6) / 2.3, 0, 1)) * 4.2 * ((t - 0.7) / 0.3) ** 2 : 0);
  for (const s of [-1, 1]) for (const [a, b, c] of [[-0.6, 0.18, '#1f2326'], [0.18, D1, WHITE]] as const) g.push(sheet(N, 4, (u, v) => { const y = lerp(a, b, v); return [s * hull(u, y), y, nose(u, y)]; }, c, s < 0));
  g.push(sheet(1, 4, (u, v) => { const y = lerp(-0.6, D1, v); return [lerp(-1, 1, u) * hull(0, y), y, Z(0)]; }, WHITE));
  // 갑판: 폭을 따라가는 판과 흰 테
  const deck = (y: number, a: number, b: number, c: string) => { const f = (u: number) => lerp(a, b, u); g.push(sheet(N, 1, (u, v) => [lerp(-1, 1, v) * beam(f(u)), y, Z(f(u))], c, false), sheet(N, 1, (u, v) => [lerp(-1, 1, v) * beam(f(u)), y - 0.2, Z(f(u))], '#c9cdcc', true));
    for (const s of [-1, 1]) g.push(sheet(N, 1, (u, v) => [s * (beam(f(u)) + 0.04), y - 0.24 + v * 0.3, Z(f(u))], WHITE, s < 0)); g.push(box(2 * beam(b), 0.3, 0.08, WHITE, T(0, y - 0.09, Z(b)))); };
  deck(D1, 0, 0.995, '#8f9592'); deck(D2, 0, 0.93, '#a9afac'); deck(D3, 0, 0.86, '#b4b9b6');
  // 고물 끝은 두 층이 막힌 흰 벽
  const S0 = 0.12; for (const s of [-1, 1]) g.push(sheet(6, 1, (u, v) => { const t = u * S0; return [s * (beam(t) + 0.02), lerp(D1, D3, v), Z(t) + v * 0.5 * (1 - u)]; }, WHITE, s < 0), sheet(6, 1, (u, v) => { const t = u * (S0 + 0.02); return [s * (beam(t) + 0.05), 1.42 + v * 0.16, Z(t)]; }, '#3f55a0', s < 0), sheet(18, 1, (u, v) => { const t = lerp(S0 + 0.02, 0.9, u); return [s * (beam(t) + 0.06), 1.5 + v * 0.14, Z(t)]; }, '#3a4046', s < 0));
  g.push(sheet(1, 1, (u, v) => [lerp(-1, 1, u) * beam(0), lerp(D1, D3, v), Z(0) + v * 0.5], WHITE));
  // 안쪽 선실: 조금 들어간 회청색 벽, 어두운 창과 둥근 창
  const cabin = (y: number, h: number, a: number, b: number, inset: number) => { for (const s of [-1, 1]) g.push(sheet(10, 1, (u, v) => { const t = lerp(a, b, u); return [s * Math.max(0.3, beam(t) - inset), y + v * h, Z(t)]; }, '#7f8b92', s < 0)); };
  cabin(D1, 2.3, S0, 0.86, 1.7); cabin(D2, 2.3, S0, 0.82, 1.7);
  for (const s of [-1, 1]) for (const [y, ts] of [[D1 + 1.45, [0.155, 0.19, 0.225]], [D2 + 1.45, [0.165, 0.215, 0.31]]] as const) for (const t of ts) g.push(cyl(0.3, 0.3, 0.06, 12, DARK, T(s * (beam(t) - 1.68), y, Z(t), 0, 0, Math.PI / 2)));
  // 난간 쪽 기둥과 활꼴 창틀. 창틀 하나는 폭 2.3m
  const frame = (y: number, t: number, s: number, W = 2.3, low = 0.1) => {
    const r = W * 0.38, top = 2.24, hole: [number, number][] = [[-r, low], [r, low]]; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; hole.push([Math.cos(a) * r, top - r * 0.8 + Math.sin(a) * r * 0.8]); }
    const dt = W / LEN, x0 = beam(t), x1 = beam(t + dt), zc = (Z(t) + Z(t + dt)) / 2; g.push(plate([[-W / 2, 0], [W / 2, 0], [W / 2, 2.5], [-W / 2, 2.5]], 0.1, WHITE, T(s * ((x0 + x1) / 2 - 0.06), y, zc, Math.PI / 2 + s * Math.atan2(x0 - x1, W)), [hole]));
  };
  for (const s of [-1, 1]) {
    for (const y of [D1, D2]) { const [a, b] = [S0, 0.255]; for (const [t0, t1] of [[a, a + 0.012], [b, b + 0.016]]) g.push(bar([s * beam(t0), y, Z(t0)], [s * beam(t1), y + 2.4, Z(t1)], 0.1, 0.42, WHITE)); }
    g.push(plate([[-1.6, 0], [0.2, 0], [1.6, 2.45], [0.4, 2.45]], 0.1, WHITE, T(s * (beam(0.26) - 0.05), D2, Z(0.255), -Math.PI / 2)));
    for (let t = 0.288; t < 0.84; t += 2.3 / LEN) frame(D2, t, s); for (let t = 0.67; t < 0.84; t += 2.3 / LEN) frame(D1, t, s);
    for (let t = 0.29; t < 0.66; t += 2.3 / LEN) { g.push(box(0.14, 2.3, 0.14, WHITE, T(s * (beam(t) - 0.08), D1 + 1.15, Z(t)))); g.push(box(0.05, 1.5, 1.7, DARK, T(s * (beam(t) - 1.67), D1 + 1.3, Z(t + 0.018)))); }
    const line = (y: number, a: number, b: number): [number, number, number][] => Array.from({ length: 13 }, (_, i) => { const t = lerp(a, b, i / 12); return [s * (beam(t) - 0.08), y, Z(t)]; });
    rail(g, line(D1, S0, 0.66)); rail(g, line(D1, 0.85, 0.985)); rail(g, line(D2, S0, 0.92)); rail(g, line(D3, 0.02, 0.855));
    for (let t = 0.62; t < 0.8; t += 0.032) g.push(cyl(0.17, 0.17, 0.05, 10, DARK, T(s * (hull(t, 0.95) + 0.01), 0.95, Z(t), 0, 0, Math.PI / 2)));
  }
  // 굴뚝: 뒤로 누운 큰 덩어리에 뚫린 창
  const fun: [number, number][] = [[-27, D3], [-15.6, D3], [-19.6, 10.5], [-27, 10.9], [-27.9, 10.5]], win: [number, number][] = [[-24.6, 7.4], [-18.7, 7.4], [-20.8, 9.4], [-25.6, 9.4]];
  for (const x of [-3, 3]) g.push(plate(fun, 0.4, WHITE, T(x, 0, 0, Math.PI / 2), [win])); g.push(box(5, 3.4, 6.2, '#84929b', T(0, D3 + 1.7, 22.6)), box(5.8, 0.3, 7.4, WHITE, T(0, 10.6, 23.4)), box(5.8, 4, 0.3, WHITE, T(0, 8.7, 27.3, 0, 0.2)), bar([0, 10.5, 19.7], [0, D3 + 0.1, 15.7], 5.8, 0.25, WHITE));
  for (let i = 0; i < 5; i++) g.push(cyl(0.05, 0.05, 1.1 + (i % 2) * 0.7, 5, RAIL, T(-2.2 + i * 1.1, 11.2, 21 + (i % 3) * 2)));
  // 조타실: 아래 상자, 위로 좁아지는 지붕방의 어두운 창
  g.push(box(7.6, 2.2, 11, WHITE, T(0, D3 + 1.1, 0)), box(7.7, 1, 9.6, '#46525a', T(0, D3 + 1.35, 0)), box(8.4, 0.16, 12, WHITE, T(0, D3 + 2.28, 0)));
  const top = (x: number, z: number, y: number, hx: number, hz: number, h: number, c: string) => g.push(tint(new THREE.CylinderGeometry(Math.SQRT1_2, 1, h, 4).rotateY(Math.PI / 4), c, T(x, y + h / 2, z, 0, 0, 0, hx * Math.SQRT2, 1, hz * Math.SQRT2)));
  top(0, 0, D3 + 2.36, 3.3, 5, 1.6, WHITE); for (const s of [-1, 1]) for (const z of [-2.2, 1.5]) g.push(box(0.06, 0.75, 2.5, DARK, T(s * 2.86, D3 + 3.2, z, 0, 0, s * 0.51)));
  const mast = (z: number, y: number, k: number) => { g.push(cyl(0.55 * k, 0.95 * k, 4.2 * k, 14, WHITE, T(0, y + 2.1 * k, z)), cyl(1.9 * k, 0.55 * k, 1 * k, 14, WHITE, T(0, y + 4.7 * k, z)), cyl(1.9 * k, 1.9 * k, 0.16 * k, 14, WHITE, T(0, y + 5.25 * k, z)), box(6 * k, 0.12 * k, 0.6 * k, WHITE, T(0, y + 3.4 * k, z)), cyl(0.05, 0.09 * k, 4.4 * k, 6, RAIL, T(0, y + 7.4 * k, z)), cyl(0.03, 0.03, 2.4 * k, 5, RAIL, T(1.1 * k, y + 6.4 * k, z))); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.push(box(0.05, 0.7 * k, 0.05, RAIL, T(Math.cos(a) * 1.8 * k, y + 5.65 * k, z + Math.sin(a) * 1.8 * k))); } g.push(tint(new THREE.TorusGeometry(1.8 * k, 0.035, 4, 14).rotateX(Math.PI / 2), RAIL, T(0, y + 6 * k, z))); };
  mast(0.6, D3 + 3.7, 1); mast(-14.5, D3 + 2.3, 0.62);
  // 앞쪽 작은 선실과 글자 없는 어두운 판
  g.push(box(6.4, 2.1, 9, '#a9b3b8', T(0, D3 + 1.05, -13.5)), box(7.6, 0.16, 10, WHITE, T(0, D3 + 2.2, -13.5))); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(plate([[-1.1, 0], [1.1, 0], [1.1, 2.15], [-1.1, 2.15]], 0.08, WHITE, T(s * 3.6, D3, -16.9 + i * 2.25, Math.PI / 2), [[[-0.75, 0.75], [0.75, 0.75], [0.75, 1.4], [0.5, 1.75], [0, 1.9], [-0.5, 1.75], [-0.75, 1.4]]]));
  g.push(box(0.5, 2.6, 1.8, WHITE, T(4.2, D3 + 1.3, -7.2)), box(0.3, 1.1, 4.4, '#20262d', T(4.2, D3 + 3.1, -7.2)));
  for (const q of g) q.translate(0, w + 0.05, 0); return g;
}

/** 물에 뜬 선착장: 흰 바지 위의 어두운 유리 건물, 지붕 가장자리의 초록 그물 난간. 길이 40m, 폭 9m */
export function ferryPier(w = 0): G {
  const g: G = [], L = 40, B = 4.5; g.push(box(2 * B + 2.4, 0.9, L, WHITE, T(0, 0.35, 0)), box(2 * B + 2.5, 0.12, L + 0.1, '#6c7375', T(0, 0.82, 0)), box(2 * B + 2.2, 0.3, L - 0.2, '#1f2326', T(0, -0.2, 0)));
  for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) g.push(box(0.18, 1.1, 0.3, '#24292c', T(s * (B + 1.26), 0.35, -L / 2 + 0.3 + i * 3.94)));
  g.push(box(2 * B - 0.6, 2.7, L - 1.4, '#2e383d', T(0, 2.2, 0)), box(2 * B + 0.7, 0.42, L - 0.4, WHITE, T(0, 3.72, 0)), box(2 * B + 0.2, 0.06, L - 0.9, '#8c9390', T(0, 3.95, 0)));
  for (const s of [-1, 1]) { for (let i = 0; i <= 8; i++) g.push(box(0.26, 2.7, 0.26, WHITE, T(s * (B - 0.1), 2.2, -L / 2 + 0.7 + i * 4.82))); g.push(box(0.1, 0.7, L * 0.55, '#c9cecb', T(s * (B - 0.26), 1.25, -L * 0.2)), box(0.1, 0.12, L - 1.6, '#aeb5b3', T(s * (B - 0.26), 2.6, 0)));
    rail(g, [[s * (B + 1.05), 0.88, L / 2 - 0.2], [s * (B + 1.05), 0.88, -L / 2 + 0.2]], 1.05, 1); rail(g, [[s * (B + 0.2), 3.95, L / 2 - 0.4], [s * (B + 0.2), 3.95, -L / 2 + 0.4]], 1.1, 1.3, '#86ad97'); }
  for (const z of [L / 2 - 0.4, -L / 2 + 0.4]) rail(g, [[-B - 0.2, 3.95, z], [B + 0.2, 3.95, z]], 1.1, 1.3, '#86ad97');
  for (const q of g) q.translate(0, w, 0); return g;
}

/** 27.5km 의 두 선착장: 물에 뜬 플랫폼 둘과 뭍에서 건너는 다리(2026-12-27 에 봄). 자리와 크기는 참고 자료에서 읽었고 높이와 창은 어림이다. 배와 상호는 두지 않는다.
 *  놓는 자리는 앞 것(part 1)이 27483m, 뒤 것(part 2)이 27534m, 옆 -8m 이고 그 자리에서 잰 [옆 거리, 노선 거리] 로 적는다 */
export function twinPier(w = -3, part = 1): G {
  const g: G = [], X = (l: number) => l + 8, Z = (s: number) => (part === 2 ? 27534 : 27483) - s, D = w + 1.05;
  /** 바닥이 y0 인 상자: 거리와 옆 거리의 두 끝 */
  const slab = (s0: number, s1: number, l0: number, l1: number, y0: number, h: number, c: string) => g.push(box(l1 - l0, h, s1 - s0, c, T(X((l0 + l1) / 2), y0 + h / 2, Z((s0 + s1) / 2))));
  const hall = (s0: number, s1: number, l0: number, l1: number, h: number, roof: string) => { slab(s0 + 0.35, s1 - 0.35, l0 + 0.35, l1 - 0.35, D, h, '#dfe2e0'); slab(s0 + 0.3, s1 - 0.3, l0 + 0.3, l1 - 0.3, D + 0.75, h - 1.5, '#47555c'); slab(s0, s1, l0, l1, D + h, 0.28, roof);
    for (let s = s0 + 0.4; s < s1 - 0.2; s += 2.4) for (const l of [l0 + 0.3, l1 - 0.3]) slab(s, s + 0.14, l - 0.05, l + 0.05, D, h, '#e6e8e6'); };
  const fence = (pts: [number, number][]) => rail(g, pts.map(([s, l]): [number, number, number] => [X(l), D, Z(s)]), 1.05, 2.4);
  const bridge = (s: number, half: number, l0: number, l1: number, y0: number, floor: string, side: string) => { const a: [number, number, number] = [X(l0), y0, Z(s)], b: [number, number, number] = [X(l1), D + 0.12, Z(s)]; g.push(bar(a, b, half * 2, 0.16, floor)); for (const e of [-half, half]) { const v = ([x, y, z]: [number, number, number], u: number): [number, number, number] => [x, y + u, z + e]; g.push(bar(v(a, -0.05), v(b, -0.05), 0.16, 0.42, side)); rail(g, [v(a, 0.1), v(b, 0.1)], 1.1, 1.6); } };
  if (part !== 2) {
  // 앞: 흰 지붕 세 채가 안마당을 둘러싼 플랫폼
  slab(27466.2, 27500.2, -43, -27, w - 0.7, 1.75, '#6f7473'); slab(27466.1, 27500.3, -43.1, -26.9, w + 0.35, 0.4, '#2b3033'); slab(27466.4, 27500, -42.8, -27.2, D, 0.05, '#8f8b84');
  hall(27467.6, 27480, -40.3, -27.9, 3.3, '#eceeec'); hall(27485.6, 27492.4, -34.2, -27.9, 3.3, '#eceeec'); hall(27492.2, 27498.2, -40.3, -27.9, 3.3, '#e6e8e6'); slab(27480, 27485.6, -31.3, -28, D + 2.9, 0.12, '#9fb4bb'); for (const s of [27480.2, 27485.3]) slab(s, s + 0.14, -31.2, -31.06, D, 2.9, '#c9cdca');
  fence([[27482.2, -27.3], [27466.5, -27.3], [27466.5, -42.7], [27499.9, -42.7], [27499.9, -27.3], [27485, -27.3]]); bridge(27483.6, 1.45, -11.2, -27.3, 0.08, '#55704f', '#dfe3e2');
  return g; }
  // 뒤: 잿빛 평지붕 한 채와 둘레의 뜬 디딤판
  slab(27519.8, 27548.4, -40.4, -25.2, w - 0.7, 1.75, '#6f7473'); slab(27519.7, 27548.5, -40.5, -25.1, w + 0.35, 0.4, '#2b3033'); hall(27520.4, 27547.4, -39.2, -26, 3.4, '#a9adac'); for (const [s0, s1, l0, l1] of [[27520.4, 27547.4, -39.2, -39], [27520.4, 27547.4, -26.2, -26], [27520.4, 27520.6, -39.2, -26], [27547.2, 27547.4, -39.2, -26]]) slab(s0, s1, l0, l1, D + 3.6, 0.5, '#c4c8c6');
  slab(27531, 27541.6, -29.4, -26.2, D + 3.68, 0.3, '#7d5f52'); slab(27531.4, 27536, -29, -26.6, D + 3.9, 0.12, '#8b979b');
  for (const [s0, s1, l0, l1, c] of [[27507.4, 27519.6, -28, -25.4, '#4a4f8f'], [27517, 27519.6, -35, -28, '#2f4f97'], [27507.4, 27519.6, -37.2, -35.3, '#a7aaa4'], [27537, 27549.4, -42.4, -40.6, '#2f5fb0'], [27548.8, 27551, -40, -30.8, '#a7aaa4']] as const) slab(s0, s1, l0, l1, w - 0.15, 0.6, c);
  bridge(27533.8, 1.2, -13.9, -25.3, 0.06, '#8d9192', '#7b8081');
  return g;
}

/** 28.37km 마루의 유리 승강 시설: 유리로 두른 네모 승강기 통과 그 뒤 비스듬히 붙은 격자 유리 지붕. 높이와 살은 어림이다. 앞이 -z, 길 쪽이 -x */
export function deckLift(h = 8.4): G {
  const g: G = [], W = 3.8, L = 5, F = '#c3c8c9', deck = h - 3;
  g.push(box(W - 0.2, h, L - 0.2, '#7d9ba1', T(0, h / 2, 0)), box(W + 0.5, 0.16, L + 0.5, '#a9bfc3', T(0, h + 0.08, 0)), box(W + 0.55, 0.2, 0.14, F, T(0, h + 0.08, L / 2 + 0.22)), box(W + 0.55, 0.2, 0.14, F, T(0, h + 0.08, -L / 2 - 0.22)));
  for (let y = 1.4; y < h; y += 1.4) g.push(box(W, 0.1, L, F, T(0, y, 0)));
  for (const x of [-W / 2, 0, W / 2]) for (const z of [-L / 2, L / 2]) g.push(box(0.14, h, 0.14, F, T(x, h / 2, z)));
  for (const z of [-L / 6, L / 6]) for (const x of [-W / 2, W / 2]) g.push(box(0.12, h, 0.12, F, T(x, h / 2, z)));
  // 뒤쪽 지붕: 길에서 7.6~14m, 앞으로 4.5m 어긋나 있다
  const x0 = 4.7, z0 = -4.6; g.push(box(6.4, 0.1, 9.4, '#b9c8ca', T(x0, h + 0.55, z0))); for (let i = 0; i <= 6; i++) g.push(box(6.5, 0.16, 0.09, '#dfe3e3', T(x0, h + 0.58, z0 - 4.65 + i * 1.55))); for (let i = 0; i <= 4; i++) g.push(box(0.09, 0.16, 9.5, '#dfe3e3', T(x0 - 3.15 + i * 1.575, h + 0.58, z0)));
  for (const x of [-3, 3]) for (const z of [-4.4, 0, 4.4]) g.push(box(0.16, 3.5, 0.16, F, T(x0 + x, deck + 1.8, z0 + z)));
  return g;
}
