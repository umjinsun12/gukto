import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { SUANTOWN, type TownQuad } from '../sections/saejae.suantown';
import { box, cyl, merge, T, tint } from './geo';
import { weathered } from './weather';

/** 수안보온천 인증센터에서 읍내 쪽으로 보이는 건물들. 자리와 근거는 sections/saejae.suantown.ts. 글자와 상표는 넣지 않는다 */
export function buildSuanTown(field: TerrainField, land?: (x: number, z: number) => number | undefined) {
  const group = new THREE.Group(); if (!field.route.nearest(-8066, -12074.4, 30)) return group;
  const O = new THREE.Vector3(-8000, field.height(-8000, -12000), -12000); group.position.copy(O);
  const Y = (x: number, z: number) => { const h = field.height(x, z); return Math.max(h, land?.(x, z) ?? h) - O.y; }, bits: THREE.BufferGeometry[] = [];
  const GLASS = '#2f3d46', FRAME = '#dcdcd6';
  /** 네 귀에서 반듯한 네모를 잡는다. x 는 북서→남동, z 는 남서쪽이 + */
  const frame = (q: TownQuad, lift = 0) => {
    const [a, b, c, d] = q, m = (p: number[], r: number[]) => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], s = m(a, b), e = m(c, d), L = Math.hypot(e[0] - s[0], e[1] - s[1]), w = (Math.hypot(a[0] - b[0], a[1] - b[1]) + Math.hypot(c[0] - d[0], c[1] - d[1])) / 2, cx = (s[0] + e[0]) / 2, cz = (s[1] + e[1]) / 2;
    const y = Math.max(...q.map(([x, z]) => Y(x, z)), Y(cx, cz)) + 0.12 + lift, M = T(cx - O.x, y, cz - O.z, Math.atan2(-(e[1] - s[1]), e[0] - s[0]));
    return { L, W: w, put: (...g: THREE.BufferGeometry[]) => { bits.push(...g.map((k) => k.applyMatrix4(M))); } };
  };
  type F = ReturnType<typeof frame>;
  const slab = (f: F, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, color: string) => f.put(box(x1 - x0, y1 - y0, z1 - z0, color, T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
  /** 한 층의 창: 네 면에 고르게. 틀은 벽에서 4cm, 유리는 5cm 나온다 */
  const panes = (f: F, x0: number, x1: number, z0: number, z1: number, y: number, h: number, pitch: number, width: number, sides = 'nsew', trim = FRAME) => {
    for (const [k, a, b, at] of [['s', x0, x1, z1], ['n', x0, x1, z0], ['e', z0, z1, x1], ['w', z0, z1, x0]] as const) {
      if (!sides.includes(k)) continue; const n = Math.max(1, Math.floor((b - a - 0.6) / pitch)), step = (b - a) / n, out = k === 's' || k === 'e' ? 1 : -1, long = k === 's' || k === 'n';
      for (let i = 0; i < n; i++) { const u = a + step * (i + 0.5); for (const [w, t, c, d] of [[width + 0.16, h + 0.16, trim, 0.02], [width, h, GLASS, 0.03]] as const) f.put(long ? box(w, t, 0.05, c, T(u, y + h / 2, at + out * d)) : box(0.05, t, w, c, T(at + out * d, y + h / 2, u))); f.put(long ? box(0.05, h, 0.07, trim, T(u, y + h / 2, at + out * 0.04)) : box(0.07, h, 0.05, trim, T(at + out * 0.04, y + h / 2, u))); }
    }
  };
  /** 평지붕: 낮은 난간벽과 회색 바닥 */
  const flat = (f: F, x0: number, x1: number, z0: number, z1: number, y: number, wall: string, roof: string, rim = 0.5, cap = '#c9c8c2') => { slab(f, x0, x1, z0, z1, y, y + 0.08, roof); for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.18], [x0, x1, z1 - 0.18, z1], [x0, x0 + 0.18, z0 + 0.18, z1 - 0.18], [x1 - 0.18, x1, z0 + 0.18, z1 - 0.18]]) { slab(f, a, b, c, d, y, y + rim, wall); slab(f, a - 0.04, b + 0.04, c - 0.04, d + 0.04, y + rim, y + rim + 0.07, cap); } };
  /** 푸른 기와 처마띠: 흰 테 위에 바깥으로 기운 기와 */
  const giwa = (f: F, x0: number, x1: number, z0: number, z1: number, y: number, out = 0.95, high = 0.8) => {
    for (const [a, b, c, d] of [[x0 - out, x1 + out, z0 - out, z0], [x0 - out, x1 + out, z1, z1 + out], [x0 - out, x0, z0, z1], [x1, x1 + out, z0, z1]]) slab(f, a, b, c, d, y - 0.34, y, '#e4e4de');
    const IN = 0.35, pos: number[] = [], rim = [[x0 - out, z0 - out], [x1 + out, z0 - out], [x1 + out, z1 + out], [x0 - out, z1 + out]], top = [[x0 + IN, z0 + IN], [x1 - IN, z0 + IN], [x1 - IN, z1 - IN], [x0 + IN, z1 - IN]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [a, b, c, d] = [[rim[i][0], y + 0.03, rim[i][1]], [rim[j][0], y + 0.03, rim[j][1]], [top[j][0], y + high, top[j][1]], [top[i][0], y + high, top[i][1]]]; pos.push(...a, ...c, ...b, ...a, ...d, ...c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); f.put(tint(g, '#2f63b4'));
    const run = out + IN, len = Math.hypot(run, high), tilt = Math.atan2(high, run);
    for (const [k, a, b, at] of [['s', x0, x1, z1], ['n', x0, x1, z0], ['e', z0, z1, x1], ['w', z0, z1, x0]] as const) { const n = Math.round((b - a) / 0.36), sg = k === 's' || k === 'e' ? 1 : -1, mid = at + sg * (out - run / 2), h = y + 0.05 + high / 2; for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.put(k === 's' || k === 'n' ? box(0.15, 0.11, len, i % 2 ? '#3a73c8' : '#3468bc', T(u, h, mid, 0, sg * tilt, 0)) : box(len, 0.11, 0.15, i % 2 ? '#3a73c8' : '#3468bc', T(mid, h, u, 0, 0, -sg * tilt))); } }
    for (const [a, b, c, d] of [[x0, x1, z0 + IN, z0 + IN], [x0, x1, z1 - IN, z1 - IN], [x0 + IN, x0 + IN, z0, z1], [x1 - IN, x1 - IN, z0, z1]]) f.put(box(Math.max(0.3, b - a), 0.24, Math.max(0.3, d - c), '#274f92', T((a + b) / 2, y + high + 0.06, (c + d) / 2)));
  };
  { // 붉은 벽돌 3층. 1층은 희고 넓으며 위에 화분 놓인 난간, 3층 북서쪽은 트인 흰 틀
    const f = frame(SUANTOWN.brick), x = f.L / 2, z = f.W / 2, B = '#68402f';
    slab(f, -x - 1.6, x, -z - 0.2, z + 1.3, -1.5, 3.1, '#d9d8d0'); slab(f, -x - 2, x + 0.1, -z - 0.4, z + 1.7, 3.1, 3.3, '#bdbcb4'); for (const [a, b, c, d] of [[-x - 2, x + 0.1, z + 1.5, z + 1.7], [-x - 2, -x - 1.8, -z - 0.4, z + 1.7]]) slab(f, a, b, c, d, 3.3, 3.95, '#cfcec5');
    panes(f, -x - 1.6, x, -z - 0.2, z + 1.3, 0.9, 1.3, 3.2, 1.5, 'swn'); slab(f, x - 5, x - 3.9, z + 1.3, z + 1.36, 0, 2.2, '#59605f'); slab(f, -x - 0.2, -x + 1, z + 1.3, z + 1.36, 0, 2.2, '#4c5151');
    slab(f, -x, x, -z, z, 3.3, 6.1, B); panes(f, -x, x, -z, z, 4.1, 1.35, 3.4, 2, 'nsew'); giwa(f, -x, x, -z, z, 6.15);
    slab(f, -x + 4.6, x, -z, z, 6.1, 8.9, B); panes(f, -x + 4.6, x, -z, z, 7, 1.3, 3.2, 1.9, 'nsew');
    for (const u of [-x + 0.25, -x + 4.4]) for (const v of [-z + 0.25, z - 0.25]) f.put(box(0.4, 2.4, 0.4, '#e4e3dc', T(u, 7.7, v))); for (let i = 1; i < 4; i++) { f.put(box(0.16, 0.3, f.W, '#dedcd3', T(-x + i * 1.15, 8.75, 0))); f.put(box(4.6, 0.3, 0.16, '#dedcd3', T(-x + 2.3, 8.75, -z + (i * f.W) / 4))); }
    giwa(f, -x, x, -z, z, 8.95); slab(f, -x + 4.6, x - 0.4, -z + 0.4, z - 0.4, 8.9, 9.2, '#9a9a94');
    for (const [u, v, h] of [[-x - 1.3, z + 0.9, 2.4], [-x + 2, z + 1.1, 1], [-x + 3.4, z + 1.1, 1.1], [-x - 1.4, -z + 1.2, 1.9]]) { const g = new THREE.ConeGeometry(h * 0.34, h, 9); f.put(tint(g, '#40562e', T(u, 3.5 + h / 2, v))); }
  }
  { // 주유소 지붕: 붉은 테가 길 쪽에서 주황으로 바뀐다
    const f = frame(SUANTOWN.canopy), x = f.L / 2 + 0.3, z = f.W / 2 + 0.6; slab(f, -x, x, -z, z, 4.3, 4.5, '#e9e8e2'); slab(f, -x + 0.1, x - 0.1, -z + 0.1, z - 0.1, 5.1, 5.18, '#5b5e60');
    for (const [a, b, c, d] of [[-x, x, z - 0.1, z], [-x, x, -z, -z + 0.1], [-x, -x + 0.1, -z, z], [x - 0.1, x, -z, z]]) { const along = b - a > d - c, m = along ? (a + b) / 2 : (c + d) / 2; slab(f, a, along ? m : b, c, along ? d : m, 4.42, 5.2, along ? '#b32a30' : '#b32a30'); slab(f, along ? m : a, b, along ? c : m, d, 4.42, 5.2, '#d9682a'); slab(f, a - 0.02, b + 0.02, c - 0.02, d + 0.02, 4.3, 4.42, '#eeeeea'); }
    for (const v of [-1.4, 1.6]) { f.put(box(0.55, 4.4, 0.4, '#767c80', T(0.6, 2.2, v)), box(1.7, 0.18, 1, '#b9b8b0', T(0.6, 0.06, v)), box(0.6, 1.7, 0.45, '#b9bec1', T(-0.1, 0.95, v)), box(0.5, 0.4, 0.47, '#2b3236', T(-0.1, 1.5, v))); }
  }
  /** 층 있는 네모 건물 */
  const block = (q: TownQuad, floors: number, H: number, wall: string, roof: string, o: { first?: string; pitch?: number; win?: number; rim?: number; cap?: string; shop?: 's' | 'n' } = {}) => {
    const f = frame(q), x = f.L / 2, z = f.W / 2; slab(f, -x, x, -z, z, -1.5, H, o.first ?? wall); slab(f, -x - 0.03, x + 0.03, -z - 0.03, z + 0.03, H, H * floors, wall); flat(f, -x - 0.03, x + 0.03, -z - 0.03, z + 0.03, H * floors, wall, roof, o.rim ?? 0.6, o.cap);
    for (let i = o.shop ? 1 : 0; i < floors; i++) panes(f, -x - 0.03, x + 0.03, -z - 0.03, z + 0.03, H * i + 0.95, H - 1.75, o.pitch ?? 3.4, o.win ?? 1.8);
    if (o.shop) { const s = o.shop === 's' ? 1 : -1, n = Math.max(2, Math.round(f.L / 5)); for (let i = 0; i < n; i++) { const u = -x + (f.L * (i + 0.5)) / n, w = f.L / n - 0.7; f.put(box(w, 2.3, 0.06, GLASS, T(u, 1.2, s * (z + 0.03)))); for (let k = 0; k <= 3; k++) f.put(box(0.06, 2.3, 0.09, '#b9bcba', T(u - w / 2 + (w * k) / 3, 1.2, s * (z + 0.04)))); } panes(f, -x, x, -z, z, 0.95, 1.2, 4.2, 1.4, o.shop === 's' ? 'new' : 'sew'); }
    return { ...f, x, z, top: H * floors };
  };
  { block(SUANTOWN.store, 1, 3.2, '#d5d3ca', '#2c55a6', { rim: 0.12, cap: '#2c55a6' }); }
  { const f = block(SUANTOWN.shed, 1, 3.3, '#c8c4b8', '#7d7e7a', { rim: 0.25, shop: 's' }); f.put(box(f.L, 0.5, 0.12, '#b9b6ab', T(0, 3, f.z + 0.1))); }
  { // 긴 상가: 앞면에 초록 차양 둘, 위층은 옅은 주황 벽
    const f = block(SUANTOWN.mall, 2, 3.5, '#d2a27c', '#8f918c', { first: '#dcdad0', pitch: 3.6, win: 2.2, shop: 's' }); for (const [u, w] of [[-f.x + 2.6, 5.4], [f.x - 6, 6]]) f.put(box(w, 0.1, 2.6, '#1f9a63', T(u, 3, f.z + 1.2, 0, 0.16, 0)), box(w, 0.34, 0.05, '#178353', T(u, 2.66, f.z + 2.46)), ...[-1, 1].map((e) => box(0.07, 2.7, 0.07, '#d5d6d2', T(u + e * (w / 2 - 0.2), 1.35, f.z + 2.35))));
    slab(f, -f.x, f.x, f.z + 0.03, f.z + 0.13, 3.25, 4.1, '#e8e6de'); f.put(box(3.4, 2.4, 3, '#cbc7bb', T(3, 8.2, -0.6)), box(1.7, 1.4, 1.7, '#d9c34a', T(-6, 8, 0)));
  }
  { // 파란 골판 지붕 단층
    const f = frame(SUANTOWN.blue), x = f.L / 2, z = f.W / 2; slab(f, -x + 0.3, x - 0.3, -z + 0.3, z - 0.3, -1.5, 3.8, '#d6d5cd'); const a = 0.17, w = z / Math.cos(a) + 0.1; for (const s of [-1, 1]) { f.put(box(f.L + 0.3, 0.1, w, '#2f68ad', T(0, 3.8 + (Math.tan(a) * z) / 2 + 0.05, (s * z) / 2, 0, s * a, 0))); for (let i = 0; i <= f.L / 0.6; i++) f.put(box(0.06, 0.06, w, '#3f79bf', T(-x + i * 0.6, 3.8 + (Math.tan(a) * z) / 2 + 0.12, (s * z) / 2, 0, s * a, 0))); f.put(box(0.12, Math.tan(a) * z, f.W * 0.6, '#d6d5cd', T(s * (x - 0.35), 3.8 + Math.tan(a) * z * 0.3, 0))); }
    panes(f, -x + 0.3, x - 0.3, -z + 0.3, z - 0.3, 0.3, 2.3, 4.2, 3, 's'); panes(f, -x + 0.3, x - 0.3, -z + 0.3, z - 0.3, 1.1, 1.2, 3.8, 1.5, 'new');
  }
  { const f = block(SUANTOWN.solar, 2, 3.3, '#e0dfd8', '#5f8a68', { pitch: 2.8, win: 1.5 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) f.put(box(1.5, 0.06, 1.7, '#2a3a58', T(-f.x + 3 + i * 1.6, 7.6 + j * 0.28, 1.9 - j * 1.75, 0, 0.16, 0))); }
  { const f = block(SUANTOWN.green, 2, 3.4, '#d9d6ca', '#2d8a4c', { first: '#cfcbbd', cap: '#d4d3cc', shop: 'n' }); f.put(box(4.6, 1.5, 3.4, '#a9bfae', T(1, 7.6, 0.4)), box(2.4, 1.6, 2.4, '#eceae4', T(-f.x + 1.6, 7.6, f.z - 1.6))); }
  { // 흰 3층과 분홍 벽돌 모서리
    const f = block(SUANTOWN.white, 3, 3.3, '#e6e5df', '#c9cbc6', { pitch: 4.4, win: 1.6, shop: 's' }); slab(f, -f.x - 0.12, -f.x + 3.6, f.z - 3.8, f.z + 0.12, 3.3, 12.2, '#ad7868'); slab(f, -f.x - 0.2, -f.x + 3.7, f.z - 3.9, f.z + 0.2, 12.2, 12.4, '#a83a32'); panes(f, -f.x - 0.12, -f.x + 3.6, f.z - 3.8, f.z + 0.12, 4.4, 1.5, 3, 1.3, 'sw'); panes(f, -f.x - 0.12, -f.x + 3.6, f.z - 3.8, f.z + 0.12, 7.7, 1.5, 3, 1.3, 'sw');
  }
  block(SUANTOWN.red, 3, 3.3, '#cdbfae', '#8b8d88', { first: '#d8d3c8', cap: '#b3382f', rim: 0.9, shop: 'n' });
  for (const [x, z] of SUANTOWN.poles) { const m = T(x - O.x, Y(x, z), z - O.z, 0.86); bits.push(...[cyl(0.13, 0.19, 10.4, 9, '#a5a49c', T(0, 5.2, 0)), box(0.09, 0.09, 2, '#6d6f6c', T(0, 9.8, 0)), box(0.09, 0.09, 1.5, '#6d6f6c', T(0, 9.1, 0)), cyl(0.24, 0.24, 0.8, 10, '#8f9492', T(0.35, 8, 0)), ...[-0.9, 0, 0.9].map((k) => cyl(0.05, 0.07, 0.22, 6, '#d8d4c8', T(0, 9.95, k)))].map((g) => g.applyMatrix4(m))); }
  const mesh = new THREE.Mesh(merge(bits), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.02 }), 0.5)); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  return group;
}
