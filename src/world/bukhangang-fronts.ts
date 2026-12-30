import * as THREE from 'three';
import type { Route } from '../core/route';
import { beamMatrix, cyl, merge, T, tint } from './geo';
import { rng } from '../core/math';
import { canvasTexture } from './textures';
import { FRONTS, STONE_HEAP, WHITE_WALL } from '../sections/bukhangang.terraces';

/** 43~46km 축대 위 건물의 앞면을 손으로 세운다. 자리는 2026년 12월에 본 참고 자료, 창과 벽은 2025년 4월 참고 자료에서 어림했다.
 *  앞에서 보아 왼쪽 아래가 원점이고 u 는 오른쪽, v 는 위, w 는 앞쪽(m)이다. 가게 이름과 간판 글은 넣지 않는다 */
export interface FrontKit { mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh; solid: THREE.Material; height: (x: number, z: number) => number }
class Front {
  readonly plain: THREE.BufferGeometry[] = []; readonly brick: THREE.BufferGeometry[] = []; readonly glass: THREE.BufferGeometry[] = []; readonly L: number; private readonly m: THREE.Matrix4;
  constructor([ax, az, bx, bz, y]: readonly number[]) { this.L = Math.hypot(bx - ax, bz - az); const u = (bx - ax) / this.L, v = (bz - az) / this.L; this.m = new THREE.Matrix4().makeBasis(new THREE.Vector3(u, 0, v), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-v, 0, u)).setPosition(ax, y, az); }
  private geo(u0: number, u1: number, v0: number, v1: number, w0: number, w1: number) { return new THREE.BoxGeometry(u1 - u0, v1 - v0, w1 - w0).translate((u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2); }
  box(c: string, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number) { this.plain.push(tint(this.geo(u0, u1, v0, v1, w0, w1), c, this.m)); }
  /** 세운 원통 */
  tube(c: string, u: number, w: number, v0: number, v1: number, r: number, top = r, n = 16) { this.plain.push(cyl(top, r, v1 - v0, n, c, this.m.clone().multiply(new THREE.Matrix4().makeTranslation(u, (v0 + v1) / 2, w)))); }
  /** 두 점 [u, v, w] 를 잇는 막대 */
  beam(c: string, a: [number, number, number], b: [number, number, number], w: number, h = w) { this.plain.push(tint(new THREE.BoxGeometry(1, 1, 1), c, this.m.clone().multiply(beamMatrix(new THREE.Vector3(...a), new THREE.Vector3(...b), w, h)))); }
  /** 벽돌 벽: 무늬는 벽을 따라 미터로 잰다 */
  wall(c: string, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number) { this.shape(c, this.geo(u0, u1, v0, v1, w0, w1), this.brick); }
  private shape(c: string, g0: THREE.BufferGeometry, to: THREE.BufferGeometry[]) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set(Math.abs(n.getY(i)) > 0.7 ? [p.getX(i), p.getZ(i)] : Math.abs(n.getX(i)) > 0.7 ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)], i * 2);
    const t = tint(g, c, this.m); t.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); to.push(t);
  }
  /** 옆에서 본 꼴 [w, v] 를 u0~u1 로 민다(비스듬한 벽머리) */
  side(c: string, u0: number, u1: number, pts: [number, number][], brick = false) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([w, v]) => new THREE.Vector2(-w, v))), { depth: u1 - u0, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(u0, 0, 0)); if (brick) this.shape(c, g, this.brick); else this.plain.push(tint(g, c, this.m)); }
  /** 위에서 본 꼴 [u, w] 을 v0~v1 로 세운다 */
  plan(c: string, pts: [number, number][], v0: number, v1: number) { this.plain.push(tint(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, w]) => new THREE.Vector2(u, -w))), { depth: v1 - v0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, v0, 0), c, this.m)); }
  /** 앞(w)을 보는 창: 세로 살 at(0~1), 가로 살 bars(0~1) */
  win(u0: number, u1: number, v0: number, v1: number, w: number, at: number[] = [], bars: number[] = [], frame = '#26292c', tone = '#6d8694', t = 0.07) {
    this.glass.push(tint(this.geo(u0, u1, v0, v1, w - 0.1, w + 0.02), tone, this.m)); const f = (a: number, b: number, c: number, d: number) => this.box(frame, a, b, c, d, w - 0.02, w + 0.07);
    f(u0 - t, u0, v0 - t, v1 + t); f(u1, u1 + t, v0 - t, v1 + t); f(u0, u1, v0 - t, v0); f(u0, u1, v1, v1 + t); for (const k of at) { const u = u0 + (u1 - u0) * k; f(u - t / 2, u + t / 2, v0, v1); } for (const k of bars) { const v = v0 + (v1 - v0) * k; f(u0, u1, v - t / 2, v + t / 2); }
  }
  /** 옆(u)을 보는 창. s: 오른쪽 벽 1, 왼쪽 벽 -1 */
  flank(s: 1 | -1, u: number, w0: number, w1: number, v0: number, v1: number, frame = '#26292c', tone = '#5e7583') { const a = (x: number, y: number) => (s > 0 ? [u + x, u + y] : [u - y, u - x]) as [number, number]; this.glass.push(tint(this.geo(...a(-0.1, 0.02), v0, v1, w0, w1), tone, this.m)); for (const [p, q, x, y] of [[v0 - 0.07, v0, w0, w1], [v1, v1 + 0.07, w0, w1], [v0 - 0.07, v1 + 0.07, w0 - 0.07, w0], [v0 - 0.07, v1 + 0.07, w1, w1 + 0.07]]) this.box(frame, ...a(-0.02, 0.07), p, q, x, y); }
  /** 유리 난간. 축은 u(앞면) 또는 w(옆면) */
  rail(axis: 'u' | 'w', a: number, b: number, k: number, v: number, h = 1, post = '#a9b0b3') { const n = Math.max(1, Math.round((b - a) / 1.5)), q = (x: number, y: number, t: number) => (axis === 'u' ? [x, y, 0, 0, k - t, k + t] : [k - t, k + t, 0, 0, x, y]); { const [x, y, , , z, w] = q(a, b, 0.012); this.glass.push(tint(this.geo(x, y, v + 0.06, v + h, z, w), '#a9c4c4', this.m)); } for (let i = 0; i <= n; i++) { const c = a + ((b - a) * i) / n, [x, y, , , z, w] = q(c - 0.025, c + 0.025, 0.035); this.box(post, x, y, v - 0.25, v + h + 0.04, z, w); } { const [x, y, , , z, w] = q(a, b, 0.025); this.box(post, x, y, v + h, v + h + 0.04, z, w); } }
}

const bricks = () => canvasTexture(512, 512, (g) => { const r = rng(1974); g.fillStyle = '#a9a7a2'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = -1; i < 4; i++) { const l = 84 + r() * 13; g.fillStyle = `hsl(36, 5%, ${Math.round(l)}%)`; g.fillRect(i * 128 + (j % 2) * 64 + 2, j * 32 + 2, 124, 28); g.fillStyle = `rgba(60,50,40,${(0.04 + r() * 0.1).toFixed(3)})`; g.fillRect(i * 128 + (j % 2) * 64 + 2, j * 32 + 24, 124, 6); } }, true);

/** 43.61km: 흰 벽돌 2층을 갈색 벽돌 1층에 얹은 두 채. 큰 창 옆마다 벽돌색 세로 띠가 있다 */
function white(f: Front, deep: number) {
  const L = f.L, m = L * 0.42, W = '#dcdad3', B = '#5e443a', R = '#94543a', D = '#23282c';
  f.wall(B, 0.15, L - 0.15, -0.5, 3.75, -deep + 0.15, -0.15); f.wall(W, 0, m, 3.75, 10.1, -deep, -0.35); f.wall(W, m, L, 3.75, 10.55, -deep, 0);
  f.box('#c9c7c0', 0, m, 10.1, 10.18, -deep, -0.33); f.box('#c9c7c0', m, L, 10.55, 10.63, -deep, 0.02); f.box('#aeb7ba', 0.4, L - 0.4, 10.12, 10.2, -deep + 0.4, -0.7);
  for (const v of [4.15, 7.4]) {
    f.win(0.12, 2.7, v, v + 2.35, -0.35, [0.68, 0.86], [], D); f.flank(-1, 0, -2.2, -0.45, v, v + 2.35, D); f.box(R, 2.78, 3.4, v - 0.05, v + 2.4, -0.4, -0.3); f.win(3.46, 4.2, v, v + 2.35, -0.35, [], [], D);
    f.win(m + 0.55, m + 3.4, v + 0.1, v + 2.3, 0, [0.22], [], D);
    f.win(L - 3.95, L - 3.2, v, v + 2.35, 0, [], [], D); f.box(R, L - 3.14, L - 2.45, v - 0.05, v + 2.4, -0.05, 0.05); f.win(L - 2.38, L - 0.12, v, v + 2.35, 0, [0.3], [], D); f.flank(1, L, -2.2, -0.1, v, v + 2.35, D);
  }
  for (const [a, b] of [[0.7, 3.4], [m - 0.6, m + 2.2], [L - 4.6, L - 1.2]]) f.win(a, b, 0.5, 2.7, -0.15, [0.33, 0.66], [], D, '#465761');
  f.box('#8a8a86', 0.15, L - 0.15, 3.68, 3.78, -0.2, 0.06);
}
/** 43.33km: 두 층이 모두 유리인 긴 건물 */
function glassHall(f: Front, deep: number) {
  const L = f.L, C = '#b3b1aa', n = 3, w = (L - 0.5) / n; f.box('#8f9291', 0.3, L - 0.3, -0.5, 7.4, -deep, -0.55); f.box('#3b4348', 0.4, L - 0.4, 0, 7, -0.6, -0.45);
  f.box(C, 0, L, 6.75, 7.75, -1, 0); f.box('#7d7872', -0.1, L + 0.1, 7.75, 7.9, -deep - 0.1, 0.12); f.box(C, 0, L, 3.1, 3.65, -1, 0); f.box(C, 0, L, -0.5, 0.08, -1, 0); for (let i = 0; i <= n; i++) f.box(C, i * w, i * w + 0.5, -0.5, 7, -1, 0);
  for (let i = 0; i < n; i++) { const a = i * w + 0.56, b = (i + 1) * w - 0.06; f.win(a, b, 3.72, 6.68, -0.2, [0.15, 0.4, 0.64, 0.87], [], '#d3d6d4', '#59666d', 0.06); f.box('#d3d6d4', a, a + (b - a) * 0.15, 5.85, 5.92, -0.2, -0.12); f.box('#d3d6d4', a + (b - a) * 0.87, b, 5.85, 5.92, -0.2, -0.12); f.win(a, b, 0.15, 3.03, -0.2, [0.3, 0.6, 0.8], [], '#c9ccca', '#39434a', 0.06); }
  // 방마다 나무 판으로 가른 마당
  for (let i = 0; i <= n; i++) { f.box('#4a352a', i * w + 0.2, i * w + 0.3, 0, 2, -0.1, 2.6); } for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) f.box('#5a4132', i * w + 0.3, (i + 1) * w + 0.2, 0.12 + k * 0.24, 0.3 + k * 0.24, 2.55, 2.62);
}
/** 43.33km 왼쪽: 회색 콘크리트 판을 붙인 동. 북쪽 끝이 한 단 높고 검은 세로창이 셋이다 */
function slotHall(f: Front, deep: number) {
  const L = f.L, C = '#b9b9b4', J = '#9c9c97', h = 8.4; f.box(C, 3.1, L, -0.5, h, -deep, 0); f.side(C, 0, 3.1, [[0.25, -0.5], [0.25, 10.6], [-deep, 9.7], [-deep, -0.5]]); f.box('#6d706f', 3.1, L + 0.05, h, h + 0.1, -deep - 0.05, 0.05);
  for (let v = 1; v < h; v += 1.2) { f.box(J, 3.1, L, v, v + 0.03, -0.02, 0.012); f.box(J, 0, 3.1, v, v + 0.03, 0.2, 0.262); f.box(J, L - 0.02, L + 0.012, v, v + 0.03, -deep, 0); } for (let u = 4.6; u < L; u += 1.9) f.box(J, u, u + 0.03, 0, h, -0.02, 0.012);
  for (const k of [0.4, 0.6, 0.78]) f.win(L * k - 0.75, L * k + 0.75, 0.3, 6.5, 0, [], [0.33, 0.66], '#1f2224', '#2f383d'); f.win(0.25, 0.95, 0.2, 9.4, 0.25, [], [0.25, 0.5, 0.75], '#1f2224', '#2f383d');
  // 두 동 사이의 낮은 검은 지붕
  f.box('#4c5357', L - 0.5, L + 5.2, 0, 3, -3.6, -1); f.box('#2e3336', L - 0.8, L + 5.4, 3, 3.22, -3.9, -0.4); f.win(L + 1.2, L + 3.6, 0.1, 2.4, -1, [0.5], [], '#cfd2d0', '#3a454b');
}
/** 43.33km: 옹벽 앞에 놓인 청회색 컨테이너 */
function container(f: Front, deep: number) {
  const L = f.L, C = '#7f8b98', D = '#6c7884'; f.box(C, 0, L, 0.12, 2.5, -deep, 0); f.box('#8f9496', -0.04, L + 0.04, 2.5, 2.62, -deep - 0.04, 0.04); f.box('#4c4f50', 0.1, L - 0.1, -0.2, 0.12, -deep + 0.1, -0.1);
  for (let u = 0.2; u < L; u += 0.3) if (!(u > L - 1.7 && u < L - 0.6)) f.box(D, u, u + 0.08, 0.2, 2.45, -0.01, 0.025); for (let w = 0.2; w < deep; w += 0.3) for (const [a, b] of [[L - 0.01, L + 0.025], [-0.025, 0.01]]) f.box(D, a, b, 0.2, 2.45, -w - 0.08, -w);
  f.win(0.5, 1.1, 1.05, 1.9, 0.02, [0.5], [], '#dcdedb', '#4d5a5e', 0.05); f.win(1.9, 2.8, 0.95, 1.95, 0.02, [0.5], [], '#dcdedb', '#4d5a5e', 0.05); f.box('#697683', L - 1.65, L - 0.7, 0.18, 2.2, 0, 0.05); f.flank(1, L, -deep + 0.7, -0.7, 0.95, 1.95, '#cfd2cf', '#4d5a5e');
}
/** 44.365km: 앞면이 들고 나는 회색 3층, 오른쪽에 높고 얇은 벽. 유리는 옥빛이다 */
function jut(f: Front) {
  const C = '#858687', D = '#4a5255', G = '#7fa3a3', back = -10.2, H = 11.4, lev = [0.08, 3.35, 6.6];
  f.side(C, 0, 4.4, [[-0.7, -0.5], [-0.7, H], [back, H - 2.6], [back, -0.5]]); f.side(C, 8.2, 12.5, [[-0.7, -0.5], [-0.7, H], [back, H - 2.6], [back, -0.5]]);
  for (const [a, b] of [[0, 4.4], [8.2, 12.5]]) f.side('#616263', a - 0.06, b + 0.06, [[-0.62, H], [-0.62, H + 0.12], [back, H - 2.48], [back, H - 2.6]]);
  f.box(C, 4.1, 8.4, -0.5, 6.7, back, 1.7); f.box('#6b6c6d', 4.05, 8.45, 6.7, 6.8, -0.6, 1.76); f.rail('u', 4.2, 8.3, 1.6, 6.8, 1.05); f.rail('w', -0.6, 1.6, 4.2, 6.8, 1.05);
  lev.forEach((v, i) => { f.win(0.6, 4.05, v, v + 2.55, -0.7, [0.78], [0.27], D, G); f.win(8.55, 12.1, v, v + 2.55, -0.7, [0.78], [0.27], D, i ? G : '#5d7577'); if (i < 2) f.win(4.65, 8.0, v, v + 2.55, 1.7, [0.76], [0.26], D, i ? G : '#5d7577'); });
  f.box('#707172', 12.5, 17.1, -0.5, 9.7, back, -4.2); for (const v of [3.0, 6.3, 9.5]) { f.box(C, 12.5, 17.1, v, v + 0.32, -4.2, -1.4); if (v < 9) f.rail('u', 12.5, 17, -1.5, v + 0.32, 1.05); } for (const v of [0.05, 3.4, 6.7]) f.win(13, 16.6, v, v + 2.3, -4.2, [0.33, 0.66], [], D, '#4f6466');
  f.side(C, 17, f.L, [[0.1, -0.5], [0.1, 13.9], [-11.4, 11.4], [-11.4, -0.5]]); f.side('#616263', 16.95, f.L + 0.05, [[0.15, 13.9], [0.15, 14.02], [-11.45, 11.52], [-11.45, 11.4]]);
  for (const u of [17.8, 18.65]) f.win(u, u + 0.32, 3.9, 12.8, 0.1, [], [0.25, 0.5, 0.75], '#565b5c', '#8fa9ad', 0.04); f.win(17.5, 18.9, 0.95, 2.1, 0.1, [0.4], [], D, '#4f6466'); f.box('#9a9692', 15.6, 17, 2.5, 2.65, -2.6, -0.5); f.box('#3f4446', 16.93, 17, 0, 2.2, -2.2, -1.1);
}
/** 44.35km 오른쪽의 유리 온실방: 검은 평지붕과 흰 창틀 */
function kiosk(f: Front, deep: number) {
  const L = f.L; f.box('#4b4f50', 0, L, -0.3, 2.65, -deep, -0.12); f.box('#2b2d2f', -0.5, L + 0.5, 2.65, 2.85, -deep - 0.4, 0.55); f.box('#55524e', -0.3, L + 0.3, 2.85, 2.98, -deep - 0.2, 0.3); f.box('#4b4f50', 0, L, 2.4, 2.65, -0.2, 0);
  for (const [a, b] of [[0.15, 1.2], [1.6, 3.6], [3.85, L - 0.15]]) f.win(a, b, 0.05, 2.35, 0, [0.5], [], '#e4e5e2', '#4a5558', 0.08); f.flank(-1, 0, -2.6, -0.4, 0.4, 2.3, '#e4e5e2'); f.flank(1, L, -2.6, -0.4, 0.4, 2.3, '#e4e5e2');
}
/** 43.97km: 베이지 벽돌. 앞으로 나온 방 두 칸의 지붕은 유리 난간을 두른 마당이고, 사이에 비스듬한 갈색 벽이 선다 */
function terraceHouse(f: Front, deep: number) {
  const L = f.L, C = '#c0ae98', K = '#8d7b69', D = '#1f2326', G = '#3a4a57', o = 4, wide = 4.7; f.wall(C, 0, L, 3.3, 7, -deep, 0); f.wall(C, 0.05, L - 0.05, -0.5, 3.4, -deep, 0); f.box('#a79a89', -0.06, L + 0.06, 7, 7.12, -deep - 0.06, 0.06); f.box('#b9b3a6', 0.3, L - 0.3, 7.05, 7.16, -deep + 0.3, -0.3);
  for (const u of [0, L - wide]) {
    f.wall(C, u, u + wide, -0.5, 3.6, -0.1, o); f.box('#d0c4b2', u - 0.04, u + wide + 0.04, 3.6, 3.68, -0.05, o + 0.04); f.box('#4a3a30', u + 0.1, u + wide - 0.1, 3.69, 3.72, 0, o - 0.1); f.win(u + 0.65, u + wide - 0.6, 0.02, 2.45, o, [0.25, 0.5, 0.75], [], D, G);
    f.rail('u', u + 0.05, u + wide - 0.05, o - 0.05, 3.7, 1.05); f.rail('w', 0.1, o - 0.05, u + 0.05, 3.7, 1.05); f.rail('w', 0.1, o - 0.05, u + wide - 0.05, 3.7, 1.05); f.win(u + 0.7, u + wide - 0.9, 3.75, 6.1, 0, [0.5], [], D, G); f.box('#2b2d2e', u + 0.95, u + 1.1, 2.75, 3, o, o + 0.14);
  }
  const m0 = wide + 0.15, m1 = L - wide - 0.15; f.win(m0 + 0.3, m1 - 0.3, 4, 5.6, 0, [0.5], [], D, G); f.box(K, m0 - 0.2, m1 + 0.2, 3.5, 3.72, 0, 1.6); f.rail('u', m0, m1, 1.5, 3.72, 1); f.win(m0 + 0.2, m1 - 0.2, 0.02, 2.4, 0.4, [0.5], [], D, G); f.wall(K, m0 - 0.2, m1 + 0.2, 2.4, 3.5, 0, 0.4);
  f.side('#5a4438', m1 + 0.02, m1 + 0.2, [[0, 0], [o + 0.35, 0], [o + 0.35, 5.6], [0, 3.3]]);
  for (const w of [-2, -5.5]) { f.flank(1, L, w - 1.1, w, 4.3, 5.5, D, G); f.flank(-1, 0, w - 1.1, w, 4.3, 5.5, D, G); }
}
/** 45.76km: 1층이 높게 트인 검은 철골 건물. 간판 자리는 글씨 없이 밝은 판으로만 둔다 */
function openHall(f: Front, deep: number) {
  const L = f.L, K = '#1d1f21', y1 = 5.4, y2 = 9.9, y3 = 12; f.box('#8f8d86', -0.2, L + 0.2, -3, 0.02, -deep - 0.2, 0.2); for (const u of [0, L - 0.35]) for (let j = 0; j < 5; j++) { const w = -((deep - 0.4) * j) / 4; f.box(K, u, u + 0.35, 0, y1, w - 0.4, w); }
  f.box('#17191a', 0, L, y1, y1 + 0.45, -deep, 0); f.box('#2a2624', 0.15, L - 0.15, y1 + 0.45, y2, -deep, -0.15); f.box(K, 0, L, y2, y2 + 0.25, -deep, 0.05); f.box('#b9ab8c', 0.3, L - 0.3, y2 + 0.24, y2 + 0.32, -deep + 0.3, -0.3); f.win(0.1, L - 0.1, y1 + 0.5, y2, -0.05, [0.25, 0.5, 0.75], [0.3], K, '#4a3f3b', 0.09); f.flank(-1, 0, -deep + 6, -0.3, y1 + 0.5, y2, K, '#4a3f3b'); f.flank(1, L, -deep + 6, -0.3, y1 + 0.5, y2, K, '#4a3f3b');
  f.box('#dcdad3', -0.05, L + 0.05, y2 + 0.1, y3, -0.18, 0.12); f.box('#dcdad3', -0.12, 0.05, y2 + 0.1, y3, -13, 0.1); for (let i = 0; i <= 22; i++) f.box(K, (L * i) / 22 - 0.02, (L * i) / 22 + 0.02, y3, y3 + 0.45, -0.06, -0.02); f.box(K, 0, L, y3 + 0.43, y3 + 0.48, -0.07, -0.01);
  // 안쪽의 막돌 축대와 쌓아 둔 짐
  const r = rng(5); f.box('#55524c', 0.4, L - 0.4, 0, 1.6, -deep + 0.5, -5.2); for (let j = 0; j < 26; j++) { const u = 0.8 + (j % 13) * 0.76, v = j < 13 ? 0 : 0.8; f.box(['#8a867d', '#77736a', '#98948b', '#6b675f'][Math.floor(r() * 4)], u, u + 0.6 + r() * 0.15, v, v + 0.72 + r() * 0.1, -5.2, -4.85 + r() * 0.2); } f.box('#2b2c2b', 0.2, L - 0.2, 1.6, y1, -deep + 0.2, -deep + 0.4);
  for (let k = 0; k < 4; k++) f.box(['#9c8a62', '#b0a07a', '#7d6f55', '#8f8467'][k], 1.5 + k * 0.3, 8 + k * 0.4, 1.65 + k * 0.12, 1.75 + k * 0.12, -6.8, -5.4); f.box('#b9b6ad', 0.2, L + 0.6, 0.02, 0.2, -0.9, -0.5); f.box('#c9a227', 2.6, 5.6, 1.62, 1.72, -5.3, -5.1);
  for (let k = 0; k < 4; k++) f.box('#2f4f86', L + 0.5 + k * 0.8, L + 1.1 + k * 0.8, 0, 0.9, -0.5 + (k % 2) * 0.5, 0.1 + (k % 2) * 0.5);
}

/** 34.0km: 검은 골판 1층 위에 흰 2층을 뒤로 물려 얹은 집. 옥상 마당에는 태양광 판, 앞에는 나무 울타리 */
function blackHouse(f: Front, deep: number) {
  const L = f.L, K = '#2b2f36', R = '#20242a', H = 3.5, W = '#d3d2cc', D = '#17191c', O = '#9a6a3e'; f.box(K, 0, L, -1.2, H, -deep, 0); f.box(R, -0.1, L + 0.1, H, H + 0.16, -deep - 0.1, 0.1);
  for (let u = 0.4; u < L; u += 0.62) if (!(u > 5 && u < 10.2) && !(u > 11.1 && u < 14.9)) f.box(R, u, u + 0.05, -0.2, H, 0, 0.05); for (let w = 0.4; w < deep; w += 0.62) for (const [a, b] of [[-0.05, 0], [L, L + 0.05]]) f.box(R, a, b, -0.2, H, -w - 0.05, -w);
  f.win(5.2, 10, 0.55, 2.8, 0.02, [0.5], [], D, '#4a5a5e', 0.1); f.win(11.3, 14.7, 0.75, 2.6, 0.02, [0.5], [], D, '#4a5a5e', 0.1);
  // 2층: 북쪽 끝은 나무 판, 지붕은 앞쪽으로 들린 얇은 검은 판
  f.box(W, 0.4, L - 3, H, 6.2, -deep + 0.2, -3); f.box(O, 0.4, 4.2, H, 6.2, -3.06, -2.9); f.side(R, -0.2, L - 2.4, [[-2.2, 6.55], [-2.2, 6.75], [-deep - 0.2, 6.2], [-deep - 0.2, 6]]); f.side(W, 0.4, L - 3, [[-3, 6.1], [-3, 6.62], [-deep + 0.2, 6.15], [-deep + 0.2, 6.1]]); f.box(O, -0.1, L - 2.5, 6.48, 6.54, -3, -2.25);
  f.win(5.4, 6.9, 4.7, 5.5, -3, [0.5], [], '#e6e6e2', '#55666c', 0.08); f.win(8.2, 11.8, H + 0.15, 5.6, -3, [0.25, 0.5, 0.75], [], '#e6e6e2', '#4d6068', 0.08); f.box('#5b6166', 0.4, 0.44, H, 6.2, -deep + 0.2, -3);
  for (let u = 0; u <= L + 0.01; u += L / 9) f.box(D, u - 0.025, u + 0.025, H, H + 1.1, -0.1, -0.05); for (let k = 1; k < 6; k++) f.box(D, 0, L, H + k * 0.2, H + k * 0.2 + 0.015, -0.085, -0.07); f.box(D, 0, L, H + 1.08, H + 1.12, -0.11, -0.04); for (let k = 1; k < 6; k++) f.box(D, L - 0.085, L - 0.07, H + k * 0.2, H + k * 0.2 + 0.015, -deep, 0);
  f.side('#27405c', 1.8, L - 0.6, [[-0.5, 5.75], [-0.5, 5.82], [-3, 6.4], [-3, 6.33]]); for (let u = 1.8; u < L; u += 2.25) f.box('#8f979b', u, u + 0.06, H, 5.76, -0.62, -0.56); for (let k = 0; k <= 8; k++) f.side('#b9c2c6', 1.8 + (k * (L - 2.42)) / 8, 1.84 + (k * (L - 2.42)) / 8, [[-0.5, 5.8], [-0.5, 5.84], [-3, 6.42], [-3, 6.38]]);
  // 앞마당 나무 울타리
  const P = '#8a5a34'; for (let u = -0.6; u <= L + 2; u += 2.2) f.box(P, u, u + 0.13, -0.8, 1.1, 1.75, 1.88); for (const v of [0.35, 1]) f.box(P, -0.6, L + 2, v, v + 0.08, 1.78, 1.85); for (let u = -0.45; u < L + 1.9; u += 0.2) f.box(P, u, u + 0.045, 0.4, 1.02, 1.8, 1.84); f.box('#6f4a2c', -0.6, L + 2, -0.5, 0.32, 1.8, 1.83);
}
/** 34.01km: 밭머리의 파란 상자(농막) */
function blueBox(f: Front, deep: number) { const L = f.L, C = '#4f8bbd'; f.box(C, 0, L, -0.8, 2.4, -deep, 0); f.box('#5f9bcc', -0.06, L + 0.06, 2.4, 2.5, -deep - 0.06, 0.06); for (let u = 0.25; u < L; u += 0.3) f.box('#457dac', u, u + 0.07, 0, 2.36, 0, 0.02); f.win(L * 0.55, L * 0.8, 1, 1.8, 0.02, [0.5], [], '#dfe2df', '#55666c', 0.05); }
/** 36.0km: 담 안의 옥빛 2층. 벽은 거의 막혀 있고 남쪽 끝에 창, 북쪽 끝에 바깥 계단이 있다 */
function blueHouse(f: Front) {
  const C = '#2b8ba3', H = 6.6, P: [number, number][] = [[0, 0], [16.5, 0], [18, -3.05], [3.27, -12.6], [-3.07, -3.4]]; f.plan(C, P, -1, H); f.plan('#dfe4e2', P.map(([u, w]) => [u * 1.004 - 0.03, w * 1.01 + 0.04]), H, H + 0.14); f.plan('#6fa08e', P.map(([u, w]) => [u * 0.96 + 0.3, w * 0.94 - 0.25]), H + 0.12, H + 0.17);
  f.win(1.2, 3.8, 4.1, 5.3, 0.02, [0.5], [], '#eceeec', '#3b484d', 0.1); f.box('#b48a4c', 11.6, 12.6, 3.2, 5.2, 0, 0.05); f.box('#247c93', 11.2, 15, 3.05, 3.17, 0, 1.2); for (let k = 0; k < 11; k++) f.box('#247c93', 11.2 - (k + 1) * 0.3, 11.2 - k * 0.3, 3.05 - (k + 1) * 0.27, 3.1 - (k + 1) * 0.27, 0.15, 1.15); for (const u of [11.2, 13.1, 14.95]) f.box('#1f7086', u, u + 0.05, 0, 4.15, 1.12, 1.17); f.box('#1f7086', 11.2, 15, 4.1, 4.15, 1.12, 1.17); f.box('#1f7086', 11.2, 15, 3.6, 3.64, 1.12, 1.17);
  for (const u of [5.6, 9.4]) f.box('#267f96', u, u + 0.03, 0, H, 0, 0.012);
}
/** 28.0km: 길가의 낮은 카페. 북쪽에 지붕을 인 나무 마당이 붙는다 */
function deckCafe(f: Front, deep: number) {
  const L = f.L, W = '#8f938c', G = '#39564a', O = '#8b5e41', D = '#2a2d2e'; f.box(W, 0, L, -1, 3.1, -deep, 0); f.box('#5b5047', 0, L, -1, 0.8, -deep, 0.04); f.side(G, -0.5, L + 0.5, [[0.6, 3.05], [0.6, 3.2], [-deep / 2, 4.7], [-deep - 0.6, 3.2], [-deep - 0.6, 3.05]]); f.win(1, 4, 0.95, 2.5, 0.02, [0.33, 0.66], [], D, '#465359'); f.win(5.4, 8.6, 0.95, 2.5, 0.02, [0.33, 0.66], [], D, '#465359');
  const a = -6.4; f.box('#6f4c36', a, 0, -1, 0.35, -deep, -1.2); for (let w = -deep; w < -1.3; w += 0.3) f.box(O, a, 0, 0.35, 0.38, w, w + 0.27); for (const w of [-1.4, -5.2, -9, -deep + 0.2]) f.box(O, a + 0.05, a + 0.2, 0.35, 2.9, w - 0.08, w + 0.08); f.side(O, a - 0.3, -3, [[-1, 2.85], [-1, 3], [-deep - 0.2, 3], [-deep - 0.2, 2.85]]); f.side('#c8a06a', a - 0.25, -3, [[-1.1, 2.8], [-1.1, 2.86], [-deep, 2.86], [-deep, 2.8]]);
  for (const v of [0.75, 1.3]) { f.box(O, a, 0, v, v + 0.07, -1.27, -1.2); f.box(O, a, a + 0.07, v, v + 0.07, -deep, -1.2); } for (let u = a; u < 0; u += 0.32) f.box(O, u, u + 0.05, 0.38, 1.32, -1.26, -1.21); for (let w = -deep; w < -1.2; w += 0.32) f.box(O, a + 0.01, a + 0.06, 0.38, 1.32, w, w + 0.05); f.flank(-1, 0, -9, -3, 0.7, 2.6, D, '#465359');
}
/** 40.0km 네거리 모퉁이의 갈색 벽돌 3층 가게(2026년 8월 참고 자료). 간판과 차양, 앞마당 가림막은 글씨 없이 색만 둔다 */
function cornerShop(f: Front, deep: number) {
  const L = f.L, K = '#6d4a40', D = '#24282b', G = '#4a5f6b', W = '#d9d9d4'; f.wall(K, 0, L, -0.5, 10.2, -deep, 0); f.box('#55504c', -0.35, L + 0.35, 10.2, 10.5, -deep - 0.35, 0.35); f.box('#8d8b85', 0.1, L - 0.1, 10.5, 10.58, -deep + 0.1, -0.1);
  f.win(0.5, 3.4, 0.35, 2.7, 0.02, [0.5], [], D, G); f.win(3.7, 5.6, 0.05, 2.7, 0.02, [0.5], [], D, G); f.win(5.9, L - 0.4, 0.35, 2.7, 0.02, [0.5], [], D, G);
  // 1층 위의 흰 띠, 2층과 3층 사이의 노란 판(앞과 두 옆)
  f.box('#e2e1db', -0.1, L + 0.1, 3.1, 4.05, -4.5, 0.3); f.box('#5b8a72', -0.12, L + 0.12, 3.3, 3.48, -4.52, 0.32); f.box('#d9c65a', -0.2, L + 0.2, 6.5, 7.6, -6, 0.35); f.box('#8f8a6a', -0.24, L + 0.24, 6.44, 6.5, -6.04, 0.39);
  for (const u of [2.3, 7]) f.win(u, u + 2, 4.5, 6, 0.02, [0.5], [0.3], W, G); f.win(0.9, 4.6, 8, 9.7, 0.02, [0.25, 0.5, 0.75], [], D, G); f.win(5.5, 6.2, 8.5, 9.4, 0.02, [], [], W, G); f.win(7.3, 9.4, 8, 9.6, 0.02, [0.5], [], D, G);
  for (const w of [-7.5, -11.5, -15.2]) for (const v of [1.2, 4.6, 8]) f.flank(1, L, w - 1.8, w, v, v + 1.5, D, G); for (const w of [-7.5, -11.5]) for (const v of [4.6, 8]) f.flank(-1, 0, w - 1.8, w, v, v + 1.5, D, G);
  // 앞마당: 짙은 지붕을 얹은 유리 칸과 풀빛 가림막
  f.box('#5a5e60', 3, L + 3.2, 2.7, 2.82, 0.05, 3.4); f.box('#4f8f86', 3, L + 3.2, 2.45, 2.7, 3.3, 3.4); for (let u = 3; u <= L + 3.2; u += 1.65) f.box('#c9ccca', u - 0.04, u + 0.04, -0.3, 2.5, 3.28, 3.36); f.win(3.2, 6.1, 0.2, 2.35, 3.3, [0.33, 0.66], [], '#c9ccca', '#56707a', 0.05);
  f.box('#2f6e5c', 6.4, L + 3.1, 0.25, 2.4, 3.28, 3.34); f.box('#3a7f6a', L + 3.1, L + 3.16, 0.25, 2.4, -4, 3.3); f.box('#5a5e60', L, L + 3.2, 2.7, 2.82, -4, 0.05); for (const w of [-4, -1.5, 1]) f.box('#c9ccca', L + 3.1, L + 3.2, -0.3, 2.7, w - 0.04, w + 0.04);
  // 지붕 위 쇠 탑
  for (const [u, w] of [[1.4, -13.5], [2.8, -13.5], [1.4, -14.9], [2.8, -14.9]]) f.box('#5d6468', u - 0.04, u + 0.04, 10.5, 14.6, w - 0.04, w + 0.04); for (const v of [11.8, 13.1, 14.5]) f.box('#5d6468', 1.36, 2.84, v, v + 0.06, -14.94, -13.46);
}
/** 34.93~35.0km 왼쪽 골재 공장: 파란 지붕 동들과 저장 통, 높은 승강기 탑, 청록 덮개를 씌운 벨트. 자리와 지붕 색은 참고 자료, 탑과 통의 모양과 높이는 2015년 8월 참고 자료에서 어림 */
function plant(f: Front) {
  const S = '#a9b0b3', R = '#8f979b', B = '#4d86c4', G = '#3f8078', X = '#5d6468', ribs = (u0: number, u1: number, v1: number, w: number) => { for (let u = u0 + 0.5; u < u1; u += 0.9) f.box(R, u, u + 0.08, 0, v1, w, w + 0.05); };
  const gable = (c: string, u0: number, u1: number, w0: number, w1: number, v: number, rise: number) => f.side(c, u0, u1, [[w1 + 0.3, v], [(w0 + w1) / 2, v + rise], [w0 - 0.3, v], [w0 - 0.3, v - 0.15], [(w0 + w1) / 2, v + rise - 0.15], [w1 + 0.3, v - 0.15]]);
  // 앞줄: 흰 지붕의 긴 헛간, 파란 지붕 큰 동, 그 앞을 지나는 청록 벨트 덮개
  f.box(S, 1.2, 18, -1.5, 3, -3, 0.2); ribs(1.2, 18, 3, 0.2); f.box('#dfe2e1', 1, 18.2, 3, 3.16, -3.3, 0.5);
  f.box(S, 19, 36, -1.5, 5, -13.4, -4.4); ribs(19, 36, 5, -4.4); f.side(S, 19, 36, [[-4.4, 5], [-8.9, 6.4], [-13.4, 5]]); gable(B, 18.7, 36.3, -13.4, -4.4, 5.05, 1.5); f.box('#50575b', 24, 28.5, 0, 3.8, -4.4, -4.3);
  f.box(G, 18.5, 49.6, 2.1, 3.7, -3.5, -1.8); for (let u = 19; u < 50; u += 3.8) for (const w of [-3.3, -2]) f.box(X, u, u + 0.16, -1.5, 2.1, w - 0.08, w + 0.08);
  // 가운데: 파란 동 둘과 높은 회색 동
  f.box('#7f9bb4', 43.5, 48.5, -1.5, 4.3, -10.5, -5.4); gable('#6a9ccb', 43.3, 48.7, -10.5, -5.4, 4.35, 0.8); f.box('#8fa2b0', 50.4, 57, -1.5, 5.6, -11.4, -6.2); gable('#3f6d9f', 50.2, 57.2, -11.4, -6.2, 5.65, 0.8);
  f.box('#a4abae', 50, 56.4, 1.9, 9, -6, -1.4); for (let u = 50.1; u < 56.4; u += 0.42) f.box('#8c9498', u, u + 0.1, 1.9, 9, -1.4, -1.36); for (let w = -5.9; w < -1.4; w += 0.42) f.box('#8c9498', 56.4, 56.44, 1.9, 9, w, w + 0.1); f.box('#5d6468', 49.8, 56.6, 9, 9.14, -6.2, -1.2); for (const v of [2.8, 4.8, 6.8]) f.box('#33393c', 55, 55.6, v, v + 1, -1.38, -1.32);
  for (const u of [50.6, 53.2, 55.8]) for (const w of [-5.4, -2]) f.box('#7f94a8', u - 0.2, u + 0.2, -1.5, 1.9, w - 0.2, w + 0.2); f.side('#7f94a8', 51.6, 54.8, [[-1.9, 1.9], [-3.2, 0.5], [-4.2, 0.5], [-5.5, 1.9]]);
  f.box(S, 61.2, 65, -1.5, 2.1, -6.4, -1.8); f.box('#5b97d2', 60.9, 65.3, 2.1, 2.24, -6.7, -1.5); for (const u of [44, 49.2]) f.box(X, u - 0.08, u + 0.08, -1.5, 2.6, 1.4, 1.56); f.side('#8bb3d3', 43.8, 49.4, [[1.8, 2.6], [1.8, 2.72], [-1.6, 3.4], [-1.6, 3.28]]);
  // 저장 통 둘과 승강기 탑, 주황 관
  const C = '#8db4e0'; for (const [u, w, r, h] of [[59.7, -8.3, 1.5, 9.2], [62.9, -9.8, 1.25, 5.2]]) { f.tube(C, u, w, 1.3, h, r); f.tube(C, u, w, h, h + 0.7, r, 0.3); f.tube('#7a9dc4', u, w, 0.2, 1.3, 0.35, r); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(X, u + a * r * 0.7 - 0.08, u + a * r * 0.7 + 0.08, -1.5, 1.8, w + b * r * 0.7 - 0.08, w + b * r * 0.7 + 0.08); for (const v of [2.6, 4.4]) f.tube('#7a9dc4', u, w, v, v + 0.07, r + 0.03); }
  f.box('#a9c3e2', 61.1, 61.95, -1.5, 11.4, -8.6, -7.9); f.box('#9ab4d4', 60.8, 62.25, 11, 12.1, -8.9, -7.6); f.beam('#a9c3e2', [61.2, 11.2, -8.3], [59.8, 9.8, -8.4], 0.45); f.box(X, 60.2, 62.8, 10, 10.08, -9.4, -7.2);
  for (const v of [10.5, 11]) { f.box('#8fa6bd', 60.2, 62.8, v, v + 0.05, -7.25, -7.2); f.box('#8fa6bd', 60.2, 62.8, v, v + 0.05, -9.4, -9.35); f.box('#8fa6bd', 60.2, 60.25, v, v + 0.05, -9.4, -7.2); f.box('#8fa6bd', 62.75, 62.8, v, v + 0.05, -9.4, -7.2); } for (const u of [60.22, 62.78]) for (const w of [-9.38, -7.22]) f.box('#8fa6bd', u - 0.03, u + 0.03, 10, 11.05, w - 0.03, w + 0.03);
  for (let v = 0; v < 10; v += 0.35) f.box('#8fa6bd', 61.3, 61.75, v, v + 0.04, -7.86, -7.8); f.tube('#cf5f2b', 60.6, -7.6, -0.5, 8.6, 0.24);
  // 안쪽: 돌을 가르는 틀과 비스듬한 벨트, 파란 지붕과 풀빛 덮개
  const belt = (u0: number, v0: number, w0: number, u1: number, v1: number, w1: number, c = G) => { f.beam(c, [u0, v0, w0], [u1, v1, w1], 1.1, 0.6); for (const t of [0.35, 0.7, 0.95]) f.box(X, u0 + (u1 - u0) * t - 0.1, u0 + (u1 - u0) * t + 0.1, -1.5, v0 + (v1 - v0) * t, w0 + (w1 - w0) * t - 0.1, w0 + (w1 - w0) * t + 0.1); };
  belt(28, 1, -27.5, 41, 5.4, -27.6); belt(45, 2.4, -34.6, 56, 6, -34.4); belt(35, 0.8, -40, 38.5, 5.6, -30, R); belt(41.5, 0.8, -42, 46, 6, -33, R); belt(60, 1, -37.5, 57, 5.6, -30, R); f.box('#7d868a', 45.5, 50.5, 0.6, 5.4, -31.5, -27); f.box('#8b9498', 52, 55.8, 1.6, 6.4, -32, -28); f.box('#b9583f', 54, 56.6, 6.4, 6.6, -36.5, -33.6); f.box(S, 40.8, 43.6, -1.5, 3.4, -28.8, -25.6);
  for (const [u0, u1, w0, w1, v, c] of [[60.9, 67.4, -24.8, -20, 2.7, '#7fabd0'], [54.6, 61.2, -20.8, -16.4, 2.5, '#6f9fcb']] as const) { f.box('#8fa9b8', u0, u1, -1.5, v, w0, w1); f.box(c, u0 - 0.3, u1 + 0.3, v, v + 0.15, w0 - 0.3, w1 + 0.3); } f.side('#4fa556', 62.8, 67.8, [[-25.6, 0], [-26.4, 3.6], [-28.4, 4.4], [-30.4, 3.4], [-31, 0]]); f.side('#3f9a88', 64.6, 69.6, [[-15.8, 0], [-16.6, 2.2], [-18.6, 2.6], [-20, 0]]);
}
/** 흰 담과 돌더미 */
function yards(route: Route, kit: FrontKit) {
  if (route.nearest(WHITE_WALL[2][0], WHITE_WALL[2][1], 330)) {
    const list: THREE.BufferGeometry[] = []; for (let i = 0; i + 1 < WHITE_WALL.length; i++) { const f = new Front([...WHITE_WALL[i], ...WHITE_WALL[i + 1], 0]), n = Math.ceil(f.L / 4), [[ax, az], [bx, bz]] = [WHITE_WALL[i], WHITE_WALL[i + 1]]; for (let k = 0; k < n; k++) { const y = Math.max(kit.height(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n), kit.height(ax + ((bx - ax) * (k + 1)) / n, az + ((bz - az) * (k + 1)) / n)), a = (f.L * k) / n - 0.01, b = (f.L * (k + 1)) / n + 0.01; f.box('#dadcd8', a, b, y - 1.5, y + 1.75, -0.1, 0.1); f.box('#3f93a8', a, b, y + 1.75, y + 1.84, -0.14, 0.14); } list.push(...f.plain); }
    kit.mesh(merge(list), kit.solid, true);
  }
  const { h, pts } = STONE_HEAP; if (!route.nearest(pts[5][0], pts[5][1], 330)) return;
  const r = rng(350), list: THREE.BufferGeometry[] = [], gap = (x: number, z: number) => { let m = 1e9, on = false; pts.forEach(([a, b], i) => { const [c, d] = pts[(i + 1) % pts.length], u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(x - a - u * t, z - b - v * t)); if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on; }); return on ? m : -m; };
  const X0 = 14488, Z0 = -28160, S = 1.6, N = 33, M = 23, pos: number[] = [], idx: number[] = [], base = kit.height(14515, -28142), rise = (x: number, z: number) => { const g = gap(x, z); return g <= 0 ? -1.2 : h * Math.min(1, g / 11) ** 0.75 * (0.86 + 0.14 * Math.sin(x * 0.37) * Math.cos(z * 0.31)); };
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = X0 + i * S + (r() - 0.5) * 0.7, z = Z0 + j * S + (r() - 0.5) * 0.7, y = rise(x, z); pos.push(x, base + y + (y > 0 ? r() * 0.55 : 0), z); if (i < N && j < M) { const c = j * (N + 1) + i; idx.push(c, c + N + 1, c + 1, c + 1, c + N + 1, c + N + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); list.push(tint(flat, '#a39c8d'));
  const tones = ['#b9b3a5', '#a79f90', '#c6c1b5', '#938b7c']; for (let k = 0; k < 520; k++) { const x = X0 + r() * N * S, z = Z0 + r() * M * S, d = gap(x, z); if (d < -0.6 || d > 13) continue; const s = 0.25 + r() * r() * 0.75, q = new THREE.IcosahedronGeometry(1, 0); list.push(tint(q, tones[Math.floor(r() * 4)], T(x, base + Math.max(0, rise(x, z)) + s * 0.3, z, r() * 3, r(), r(), s, s * 0.7, s * 0.85))); }
  kit.mesh(merge(list), kit.solid, true);
}

export function buildFronts(route: Route, kit: FrontKit) {
  yards(route, kit);
  let brick: THREE.Material | null = null, glass: THREE.Material | null = null;
  for (const [kind, deep, ...q] of FRONTS) {
    if (!route.nearest(q[0], q[1], 330)) continue; const y = q[4] || Math.max(kit.height(q[0], q[1]), kit.height(q[2], q[3])) + 0.12, f = new Front([...q.slice(0, 4), y]);
    ({ white, glassHall, slotHall, container, jut, kiosk, terraceHouse, openHall, blackHouse, blueBox, blueHouse, deckCafe, plant, cornerShop })[kind](f, deep);
    if (kind === 'openHall') { // 오른쪽 흙더미의 막돌과 왼쪽 전봇대
      const r = rng(4576); for (let i = 0; i < 46; i++) { const x = 21372 + r() * 12.5, z = -33916 + r() * 9, s = i < 5 ? 0.7 + r() * 0.4 : 0.14 + r() * 0.3, g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position; if (z > -33908.6 || x > 21383.5) continue; for (let j = 0; j < P.count; j++) { const k = 1 + 0.18 * Math.sin(P.getX(j) * 7.1 + P.getY(j) * 3.7 + P.getZ(j) * 5.3 + i); P.setXYZ(j, P.getX(j) * k, P.getY(j) * k, P.getZ(j) * k); } g.computeVertexNormals(); f.plain.push(tint(g, `hsl(${Math.round(34 + r() * 14)}, ${Math.round(4 + r() * 6)}%, ${Math.round(46 + r() * 22)}%)`, T(x, kit.height(x, z) + s * 0.25, z, r() * 6, r() * 0.5, r() * 0.5, s * 1.2, s * 0.75, s))); }
      const [x, z] = [21406.6, -33910.4], y = kit.height(x, z); f.plain.push(cyl(0.11, 0.19, 12, 10, '#a3a39d', T(x, y + 5.8, z))); for (const [h, w] of [[11.4, 1.9], [10.5, 1.5]]) f.plain.push(tint(new THREE.BoxGeometry(w, 0.09, 0.09), '#8c8f8f', T(x, y + h, z, 0.5))); for (const u of [-0.85, 0.85, 0.3]) f.plain.push(cyl(0.05, 0.06, 0.2, 6, '#3c4043', T(x + Math.cos(0.5) * u, y + 11.55, z - Math.sin(0.5) * u)));
    }
    if (f.plain.length) kit.mesh(merge(f.plain), kit.solid, true); if (f.glass.length) kit.mesh(merge(f.glass), (glass ??= new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0.85, vertexColors: true })));
    if (f.brick.length) kit.mesh(merge(f.brick), (brick ??= new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, vertexColors: true, map: bricks() })), true);
  }
}
