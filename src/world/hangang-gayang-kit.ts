import * as THREE from 'three';
import { box, cyl, T, tint } from './geo';

/** 4.38~6.24km 의 나들목과 물가 시설. 자리와 크기는 참고 자료(2026-12-28 에 봄), 겉모습은 참고 자료(2015-06)를 따랐다. 높이와 가려진 면은 어림이다.
 *  원점은 노선 위의 점이고 x 는 오른쪽, z 는 되돌아보는 쪽이라 노선 거리 s 는 z = 기준 - s 다. 간판과 안내판의 글은 적지 않는다 */
type G = THREE.BufferGeometry;
type P2 = [number, number];
/** 두 점을 잇는 벽이나 판. 양 끝의 아래와 위 높이를 따로 적는다 */
const slab = (a: P2, b: P2, ya: P2, yb: P2, w: number, c: string): G => {
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, k = p.getZ(i) * w, lo = ya[0] + (yb[0] - ya[0]) * u, hi = ya[1] + (yb[1] - ya[1]) * u; p.setXYZ(i, a[0] + (b[0] - a[0]) * u - nx * k, lo + (hi - lo) * v, a[1] + (b[1] - a[1]) * u - nz * k); }
  g.computeVertexNormals(); return tint(g, c);
};
/** 세로살 난간. y 는 양 끝의 바닥 높이 */
const fence = (a: P2, b: P2, c: string, y: P2 = [0, 0], h = 1.1, gap = 0.24): G[] => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)), o = [slab(a, b, [y[0] + h - 0.07, y[0] + h], [y[1] + h - 0.07, y[1] + h], 0.07, c), slab(a, b, [y[0] + 0.08, y[0] + 0.13], [y[1] + 0.08, y[1] + 0.13], 0.04, c)]; for (let i = 0; i <= n; i++) { const u = i / n, k = i % 8 ? 0.028 : 0.07; o.push(box(k, h - 0.05, k, c, T(a[0] + (b[0] - a[0]) * u, y[0] + (y[1] - y[0]) * u + h / 2, a[1] + (b[1] - a[1]) * u))); } return o; };
/** 비탈에 층층이 놓인 콘크리트 앉음 계단. hole 은 그 옆 거리에서 비울 [z0, z1] */
const terraces = (z0: number, z1: number, l0: number, l1: number, h: number, hole?: (l: number) => P2 | null, c = ['#aaa596', '#a39e8f']): G[] => {
  const n = Math.round(h / 0.42), d = (l1 - l0) / n, g: G[] = [];
  for (let i = 0; i < n; i++) { const l = l0 + i * d, y = ((i + 1) * h) / n, q = hole?.(l + d) ?? null; for (const [a, b] of q ? [[z0, q[0]], [q[1], z1]] : [[z0, z1]]) if (b - a > 0.3) g.push(box(d + 0.03, 1.7, b - a, c[(i + 1) % 2], T(l + d / 2, y - 0.86, (a + b) / 2)), box(0.1, 0.05, b - a + 0.01, '#c4bfb0', T(l + 0.05, y - 0.005, (a + b) / 2))); }
  return g;
};
/** 비탈을 세모꼴로 판 나들목 어귀: 넓은 앞(z0~z1, l0)에서 좁은 안(y0~y1, l1)으로 모이는 두 벽과 안쪽의 컴컴한 문. 벽 높이는 비탈을 따른다 */
const mouth = (z0: number, z1: number, y0: number, y1: number, l0: number, l1: number, h0: number, h1: number, c: string, rail: string): G[] => {
  const g: G[] = []; for (const [a, b] of [[z0, y0], [z1, y1]]) g.push(slab([l0, a], [l1, b], [-0.4, h0], [-0.4, h1], 0.34, c), slab([l0, a], [l1, b], [h0, h0 + 0.09], [h1, h1 + 0.09], 0.42, '#c9c6bc'), ...fence([l0, a], [l1, b], rail, [h0 + 0.09, h1 + 0.09], 1, 0.5));
  const e = l1 - 1.4, W = Math.abs(y1 - y0) + Math.abs(z1 - z0 - y1 + y0) * 0.14; // 비탈의 흙이 비어져 나오지 않게 문은 벽 끝보다 앞에 세운다
  g.push(box(0.4, h1 + 0.4, W, c, T(e + 0.2, h1 / 2 - 0.2, (y0 + y1) / 2)), box(0.12, 2.5, W - 1.1, '#15181a', T(e - 0.02, 1.25, (y0 + y1) / 2)), box(0.3, 0.28, W - 0.4, '#bdbab0', T(e - 0.1, 2.62, (y0 + y1) / 2))); return g;
};
const bench = (x: number, z: number, L: number): G[] => [box(1.1, 0.36, L, '#6d4c39', T(x, 0.26, z)), box(1.0, 0.1, L - 0.1, '#4a352a', T(x, 0.06, z))];
const WOOD = '#6b5142', PALE = '#c9ccca';

/** 4.36~4.41km: 자전거길 위로 건너와 물가에서 끝나는 전망 다리의 끝, 둥근 승강기 탑, 비탈을 도는 계단. 기준 4380 */
export const magokDeck = (): G[] => {
  const z = (s: number) => 4380 - s, H = 10.5, g: G[] = [], rim: P2[] = [[9, z(4377.6)], [-5.2, z(4372.3)], [-7, z(4379.8)], [9, z(4383.4)]];
  const s = new THREE.Shape(rim.map(([x, y]) => new THREE.Vector2(x, -y))), e = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false }); e.rotateX(-Math.PI / 2); g.push(tint(e.index ? e.toNonIndexed() : e, '#d5d6d2', T(0, H - 0.84, 0)));
  const top = new THREE.ShapeGeometry(s); top.rotateX(-Math.PI / 2); g.push(tint(top.toNonIndexed(), WOOD, T(0, H + 0.01, 0)));
  for (let i = 0; i < 3; i++) g.push(slab(rim[i], rim[i + 1], [H - 0.9, H + 0.25], [H - 0.9, H + 0.25], 0.24, '#dfe0dc'), ...fence(rim[i], rim[i + 1], PALE, [H + 0.2, H + 0.2], 1, 0.5));
  for (const [a, b] of [[[-1, z(4375.4)], [6, z(4377.6)]], [[-1.2, z(4377.2)], [5.8, z(4379.4)]]] as [P2, P2][]) g.push(slab(a, b, [H, H + 1], [H, H + 1], 0.2, '#e3e4e0'));
  for (const [x, s0] of [[-5.5, 4376.2], [4.3, 4379.4]]) g.push(cyl(0.5, 0.5, H - 0.8, 18, '#b9b8b0', T(x, (H - 0.8) / 2, z(s0))), box(1.4, 0.6, 4.4, '#b9b8b0', T(x, H - 1.1, z(s0))));
  // 둥근 탑
  g.push(cyl(2, 2, H + 3, 28, '#a9bcbd', T(5.5, (H + 3) / 2, z(4386))), cyl(2.75, 2.75, 0.4, 30, '#e4e3dc', T(5.5, H + 3.2, z(4386))), box(2.6, 0.5, 4.6, '#d5d6d2', T(5.5, H - 0.25, z(4383.6)))); for (let y = 1.4; y < H + 3; y += 1.5) g.push(cyl(2.05, 2.05, 0.12, 28, '#dfe5e4', T(5.5, y, z(4386)))); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.push(box(0.1, H + 3, 0.1, '#dfe5e4', T(5.5 + Math.cos(a) * 2.03, (H + 3) / 2, z(4386) + Math.sin(a) * 2.03, -a))); }
  // 돌아 오르는 계단
  const w: [number, number, number][] = [[3.9, z(4389.4), 0], [3.9, z(4396.4), 2.6], [13.8, z(4396.4), 6.4], [13.8, z(4384.6), H]];
  for (let i = 1; i < w.length; i++) { const [a, b] = [w[i - 1], w[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.34), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, along = Math.abs(ux) > 0.5;
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; g.push(box(along ? 0.36 : 1.6, 0.16, along ? 1.6 : 0.36, k % 2 ? WOOD : '#745a4a', T(a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u + 0.04, a[1] + (b[1] - a[1]) * u))); }
    for (const e of [-0.85, 0.85]) { const A: P2 = [a[0] - uz * e, a[1] + ux * e], B: P2 = [b[0] - uz * e, b[1] + ux * e]; g.push(slab(A, B, [a[2] - 0.3, a[2] + 0.18], [b[2] - 0.3, b[2] + 0.18], 0.1, '#dcdcd6'), ...fence(A, B, '#d5d8d6', [a[2] + 0.1, b[2] + 0.1], 1, 0.6)); }
    g.push(box(1.8, 0.2, 1.8, WOOD, T(b[0], b[2] - 0.03, b[1])), cyl(0.16, 0.16, b[2] + 0.5, 12, '#b9b8b0', T(b[0], b[2] / 2 - 0.3, b[1]))); }
  // 물가 마루의 난간과 긴 의자
  g.push(...fence([-8.5, z(4364)], [-8.5, z(4404)], '#8a7768'), ...fence([-8.5, z(4364)], [-4.5, z(4364)], '#8a7768'), ...fence([-8.5, z(4404)], [-4.5, z(4404)], '#8a7768')); for (const s0 of [4368.6, 4370.6, 4388.6, 4397.4, 4399.6]) g.push(...bench(-6.9, z(s0), 1.4));
  return g;
};
/** 4.69~4.73km: 물가 마루와 비탈을 판 나들목, 그 안쪽을 덮은 푸른 유리 지붕. 기준 4714 */
export const magokGate = (): G[] => {
  const z = (s: number) => 4714 - s, g: G[] = mouth(z(4703.4), z(4724.6), z(4709.8), z(4718.2), 2.9, 10, 0.35, 2.7, '#a9a79f', '#c5c8c6'), a = z(4718.2), b = z(4709.8);
  for (let i = 0; i <= 4; i++) { const k = a + ((b - a) * i) / 4; g.push(slab([9.9, k], [17.4, k], [3.4, 3.56], [6.4, 6.56], 0.12, '#dfe3e2')); } for (let i = 0; i <= 3; i++) { const u = i / 3, x = 9.9 + 7.5 * u; g.push(box(0.12, 0.16, b - a, '#dfe3e2', T(x, 3.5 + 3 * u, (a + b) / 2)), ...[a, b].map((k) => box(0.12, 3.5 + 3 * u, 0.12, '#d3d7d6', T(x, (3.5 + 3 * u) / 2, k)))); }
  g.push(slab([9.9, (a + b) / 2], [17.4, (a + b) / 2], [3.42, 3.5], [6.42, 6.5], b - a - 0.1, '#79aeb9')); for (const k of [a, b]) g.push(slab([9.9, k], [17.4, k], [1.9, 3.45], [5.6, 6.45], 0.05, '#8dbac2'));
  g.push(...fence([-8.7, z(4692.6)], [-8.7, z(4727)], '#8a7768'), ...fence([-8.7, z(4692.6)], [-4.5, z(4692.6)], '#8a7768'), ...fence([-8.7, z(4727)], [-4.5, z(4727)], '#8a7768')); for (const s0 of [4699, 4701.6, 4710.4, 4713, 4723.4, 4726]) g.push(...bench(-6.9, z(s0), 1.9));
  return g;
};
/** 5.25~5.34km: 물에 뜬 건물과 건너가는 다리 둘, 물가 마루, 양산이 놓인 앉음 계단과 나들목. 기준 5312. w 는 물 높이 */
export const gayangGate = (w: number): G[] => {
  const z = (s: number) => 5312 - s, l0 = 3.2, l1 = 14.2, h = 5.7, g: G[] = [];
  const hole = (l: number): P2 | null => { const u = Math.min(1, (l - 3.2) / 9.8); return l > 13.3 ? null : [z(5327 - 9.6 * u) - 0.2, z(5307 + 7 * u) + 0.2]; };
  g.push(...terraces(z(5339.4), z(5286), l0, l1, h, hole), ...mouth(z(5307), z(5327), z(5314), z(5317.4), l0, 13, 0.5, 5.1, '#c6c5bf', '#d3d6d4').filter(Boolean));
  // 계단 위의 긴 지붕과 살 벽
  g.push(box(3, 0.22, 43, '#8d9290', T(15.4, 8.3, z(5312.5), 0, 0, 0.1)), box(0.16, 2.5, 42.6, '#b3b8b6', T(16.4, 6.9, z(5312.5)))); for (let i = 0; i <= 70; i++) g.push(box(0.12, 2.5, 0.08, '#cdd1cf', T(16.28, 6.9, z(5291.4) - i * 0.603)));
  for (const [s, l, c] of [[5292, 12, 0], [5295.6, 10, 0], [5299.4, 12, 1], [5303, 10, 0], [5306.5, 12, 0], [5327, 10, 0], [5330.6, 12, 1], [5334.2, 10, 0]]) { const y = ((l - l0) / (l1 - l0)) * h + 0.3, k = new THREE.ConeGeometry(2.55, 0.85, 6).toNonIndexed(); k.computeVertexNormals(); g.push(tint(k, c ? '#d8c7ae' : '#ecebe6', T(l, y + 2.7, z(s))), cyl(0.05, 0.05, 2.5, 8, '#9a9d9b', T(l, y + 1.25, z(s))), cyl(0.5, 0.5, 0.06, 16, '#8f7a63', T(l, y + 0.72, z(s)))); }
  // 물가 마루
  g.push(...fence([-7.2, z(5302)], [-7.2, z(5324.4)], '#a79c92'), ...fence([-7.2, z(5324.4)], [-4.5, z(5324.4)], '#a79c92')); for (const s0 of [5304.6, 5308.6, 5312.4, 5316, 5319.6, 5322.6]) g.push(...bench(-5.9, z(s0), 1.8));
  // 물 위의 이음 다리
  const walk = (a: P2, b: P2, W: number, ya: number, yb: number, c: string, r: string) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; g.push(slab(a, b, [ya - 0.28, ya], [yb - 0.28, yb], W, c)); for (const e of [-W / 2, W / 2]) g.push(...fence([a[0] + nx * e, a[1] + nz * e], [b[0] + nx * e, b[1] + nz * e], r, [ya, yb], 1.05, 0.5)); };
  const f = w + 1.2; walk([-6.2, z(5257.6)], [-12.8, z(5264.6)], 1.9, 0, -0.4, '#777a76', '#c5c9c7'); walk([-12.6, z(5264.6)], [-12.6, z(5288)], 2.1, -0.4, -0.4, '#777a76', '#c5c9c7'); walk([-12.8, z(5287)], [-5.6, z(5298.4)], 1.9, -0.4, 0, '#777a76', '#c5c9c7');
  walk([-13.4, z(5266.8)], [-37, z(5266.8)], 1.9, -0.4, f, '#8b7355', '#b9b3a4'); walk([-13.4, z(5285.2)], [-37, z(5285.2)], 2.5, -0.4, f, '#a9bdbb', '#d3dcda');
  for (const s0 of [5267, 5285]) g.push(box(3.6, 1.2, 1.6, '#c3c1b6', T(-9.6, -1.1, z(s0))), cyl(0.45, 0.45, 9, 14, '#8f928e', T(-14.6, -4.9, z(s0))), cyl(0.3, 0.3, f - w + 3.4, 12, '#6f7c80', T(-25, (w + f) / 2 - 0.4, z(s0 + 2.4))));
  // 뜬 건물: 흰 테를 두른 평지붕, 뒤쪽의 넓은 나무 바닥
  g.push(box(14.6, 1.5, 41, '#59605f', T(-44, w + 0.45, z(5277.4))), box(16.4, 1.3, 32.4, '#59605f', T(-59.4, w + 0.4, z(5279.4))), box(16.2, 0.06, 32.2, '#6a5138', T(-59.4, w + 1.08, z(5279.4))), box(12.4, 5.6, 33, '#7e9296', T(-44, f + 2.8, z(5277.6))), box(13.6, 0.8, 35.2, '#e6e7e3', T(-44, f + 5.9, z(5277.6))), box(11.6, 0.06, 32.6, '#40504a', T(-44.2, f + 6.33, z(5277.6))));
  for (let i = 0; i <= 11; i++) g.push(box(0.14, 5.6, 0.14, '#d7dad6', T(-37.7, f + 2.8, z(5261.2) - i * 2.98))); g.push(box(0.1, 0.3, 33, '#d7dad6', T(-37.7, f + 2.8, z(5277.6))));
  return g;
};
/** 6.17~6.24km: 길 위를 덮은 구멍 난 금속 지붕, 물가 마루, 앉음 계단 셋과 짙은 돌벽의 나들목. 기준 6210 */
export const yangGate = (): G[] => {
  const z = (s: number) => 6210 - s, g: G[] = [...terraces(z(6207.3), z(6173.6), 4.3, 17.8, 6.9, undefined, ['#a8916f', '#9a8564']), ...terraces(z(6238.4), z(6229), 4.3, 17.8, 6.9, undefined, ['#a8916f', '#9a8564']), ...mouth(z(6209), z(6227.4), z(6214.4), z(6219.6), 3.4, 15.8, 0.5, 6, '#6d6f6d', '#c5c8c6')];
  // 지붕: 두 방향의 살로 엮어 구멍이 규칙 있게 뚫린다
  const y = 7.9, x0 = -4, x1 = 19, a = z(6196.2), b = z(6181.2); for (let i = 0; i <= 25; i++) g.push(box(0.56, 0.06, b - a, '#bdbcb2', T(x0 + ((x1 - x0) * i) / 25, y, (a + b) / 2))); for (let i = 0; i <= 16; i++) g.push(box(x1 - x0, 0.06, 0.56, '#c6c5bb', T((x0 + x1) / 2, y + 0.02, a + ((b - a) * i) / 16)));
  for (const k of [a, b]) g.push(box(x1 - x0 + 0.5, 0.3, 0.14, '#a2a49f', T((x0 + x1) / 2, y - 0.05, k))); for (const k of [x0, x1]) g.push(box(0.14, 0.3, b - a, '#a2a49f', T(k, y - 0.05, (a + b) / 2)));
  for (const x of [-4.9 + 0.95, 4.6, 11.4, 18.4]) for (const k of [a + 0.5, (a + b) / 2, b - 0.5]) g.push(cyl(0.11, 0.11, y, 12, '#9a9d9b', T(x, y / 2, k)));
  g.push(...fence([-7.7, z(6173)], [-7.7, z(6238.4)], '#d2d4d0'), ...fence([-7.7, z(6173)], [-4.6, z(6173)], '#d2d4d0'), ...fence([-7.7, z(6238.4)], [-4.6, z(6238.4)], '#d2d4d0')); for (const s0 of [6176.2, 6187.6, 6191.2, 6198, 6203.4, 6224.6, 6229, 6234]) g.push(...bench(-6, z(s0), 1.9));
  for (const [s0, l] of [[6212, 3.2], [6215.4, 3.2], [6219.6, 3.2], [6223.6, 3.2]]) g.push(cyl(0.26, 0.3, 0.62, 18, '#7c7d7a', T(l, 0.31, z(s0))));
  return g;
};
