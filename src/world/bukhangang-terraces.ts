import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { PRINT_HOUSE, TERRACES, type Terrace } from '../sections/bukhangang.terraces';
import type { YardMat } from '../sections/bukhangang.yards';
import { beamMatrix, box, merge, T, tint } from './geo';
import { rng } from '../core/math';
import { canvasTexture } from './textures';
import { buildFronts } from './bukhangang-fronts';

/** 43~45km 건물 밑의 축대와 그 위 마당, 손으로 세운 건물(sections/bukhangang.terraces.ts) */
type P3 = [number, number, number]; interface Slab { t: Terrace; pts: P3[]; tris: [P3, P3, P3][]; box: [number, number, number, number] }
let slabs: Slab[] | undefined;
const all = () => (slabs ??= TERRACES.map((t) => {
  const pts = t.pts.map(([x, z, y]): P3 => [t.at[0] + x, t.base + y, t.at[1] + z]), tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[2])), []).map(([a, b, c]) => [pts[a], pts[b], pts[c]] as [P3, P3, P3]), X = pts.map((p) => p[0]), Z = pts.map((p) => p[2]);
  return { t, pts, tris, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] };
}));
const here = (route: Route, s: Slab) => !!route.nearest(s.pts[0][0], s.pts[0][2], 330);
/** 축대 안의 원래 땅이 윗면 위로 솟지 않게 낮춘다. 벽과 윗면은 따로 그린다 */
export function terraceGround(route: Route): ((x: number, z: number, y: number) => number) | null {
  const l = all().filter((s) => here(route, s)); if (!l.length) return null;
  return (x, z, y) => {
    for (const s of l) if (s.t.bank && x > s.box[0] - 9 && x < s.box[1] + 9 && z > s.box[2] - 9 && z < s.box[3] + 9) {
      const [h, w] = s.t.bank; let d = 99; for (let i = s.t.wall![0]; i < s.t.wall![1]; i++) { const a = s.pts[i], b = s.pts[i + 1], u = b[0] - a[0], v = b[2] - a[2], t = clamp(((x - a[0]) * u + (z - a[2]) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - u * t, z - a[2] - v * t)); }
      const o = d < w ? route.nearest(x, z, 12) : null; if (d < w && (!o || o.d > 3.4)) y = lerp(y, s.t.base + h, smoothstep(w, 0.6, d) * (o ? smoothstep(3.4, 5.4, o.d) : 1));
    }
    for (const s of l) {
      if (x < s.box[0] || x > s.box[1] || z < s.box[2] || z > s.box[3]) continue;
      for (const [a, b, c] of s.tris) { const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]), u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D; if (u < 0 || v < 0 || u + v > 1) continue; return Math.min(y, u * a[1] + v * b[1] + (1 - u - v) * c[1] - 0.35); }
    }
    return y;
  };
}

/** 앞면을 거칠게 쪼갠 40×20cm 블록. 색은 꼭짓점 색으로 물들인다 */
const blocks = () => canvasTexture(1024, 512, (g) => { const r = rng(431); g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 1024, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const x = i * 128 + (j % 2) * 64, y = j * 64, l = 80 + r() * 14; g.fillStyle = `hsl(40 3% ${l}%)`; g.fillRect(x + 3, y + 3, 122, 58); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y + 3, 122, 5); g.fillStyle = 'rgba(30,28,24,.32)'; g.fillRect(x + 3, y + 52, 122, 9); if (r() < 0.5) { g.fillStyle = 'rgba(40,38,34,.3)'; g.fillRect(x + 40 + r() * 40, y + 3, 5, 58); } for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${r() < 0.55 ? '40,36,30' : '255,252,244'},${0.06 + r() * 0.16})`; g.fillRect(x + 5 + r() * 108, y + 6 + r() * 46, 4 + r() * 14, 3 + r() * 8); } } }, true);
/** 거푸집 자국과 물때가 남은 콘크리트 */
const form = () => canvasTexture(512, 512, (g) => { const r = rng(77); g.fillStyle = '#e6e4de'; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.6 ? '70,66,58' : '255,255,250'},${0.02 + r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 8 + r() * 50, 6 + r() * 40); } for (let k = 0; k < 40; k++) { const x = r() * 512, h = 60 + r() * 260, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(60,56,48,${0.1 + r() * 0.16})`); q.addColorStop(1, 'rgba(60,56,48,0)'); g.fillStyle = q; g.fillRect(x, 0, 4 + r() * 16, h); } g.fillStyle = 'rgba(60,58,52,.35)'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 2, 512); g.fillRect(0, 0, 512, 2); g.fillRect(0, 256, 512, 2); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 128 + 34, j * 128 + 60, 3, 0, 7); g.arc(i * 128 + 94, j * 128 + 60, 3, 0, 7); g.fill(); } }, true);

export interface TerraceKit { skin: (k: YardMat) => [THREE.Material, number]; mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh; solid: THREE.Material; height: (x: number, z: number) => number }
export function buildTerraces(route: Route, kit: TerraceKit) {
  const l = all().filter((s) => here(route, s)), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), one = new THREE.BoxGeometry(1, 1, 1);
  const skins = new Map<string, THREE.Material>(), face = (k: 'block' | 'form') => { let m = skins.get(k); if (!m) skins.set(k, (m = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, vertexColors: true, side: THREE.DoubleSide, map: k === 'block' ? blocks() : form() }))); return m; };
  for (const { t, pts, tris } of l) {
    const parts: THREE.BufferGeometry[] = [], bar = (c: string, a: THREE.Vector3, b: THREE.Vector3, w: number, h: number) => parts.push(tint(one.clone(), c, beamMatrix(a, b, w, h)));
    { // 윗면
      const [m, size] = kit.skin(t.mat), pos: number[] = [], uv: number[] = [];
      for (const [a, b, c] of tris) for (const p of (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0 ? [a, c, b] : [a, b, c]) { pos.push(...p); uv.push(p[0] / size, p[2] / size); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); kit.mesh(g, m).userData.floor = true;
    }
    const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[2] - q[0] * p[2]; }, 0), way = area > 0 ? 1 : -1, pos: number[] = [], uv: number[] = [], nor: number[] = [], color: number[] = [], C = new THREE.Color(t.color ?? '#9a978e'), red = new THREE.Color('#8a4a40'); let run = 0;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[2] - a[2]), on = !!t.wall && i >= t.wall[0] && i < t.wall[1], n = Math.max(1, Math.ceil(L / 3)), nx = ((b[2] - a[2]) / L) * way, nz = (-(b[0] - a[0]) / L) * way;
      const top = (k: number): P3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], foot = (p: P3) => Math.min(p[1] - 0.3, kit.height(p[0] + nx * 1.6, p[2] + nz * 1.6) - 0.7);
      const quad = (p: P3, q: P3, y0: number, y1: number, Y0: number, Y1: number, out: number, c: THREE.Color, u: number, U: number) => { const A = [p[0] + nx * out, y1, p[2] + nz * out], B = [q[0] + nx * out, Y1, q[2] + nz * out], D = [p[0] + nx * out, y0, p[2] + nz * out], E = [q[0] + nx * out, Y0, q[2] + nz * out], k = t.look === 'block' ? [3.2, 1.6] : [2.4, 2.4]; for (const [o, s] of [[A, u], [D, u], [B, U], [B, U], [D, u], [E, U]] as const) { pos.push(...o); uv.push(s / k[0], (o[1] - t.base) / k[1]); nor.push(nx, 0, nz); color.push(c.r, c.g, c.b); } };
      for (let j = 0; j < n; j++) {
        const p = top(j / n), q = top((j + 1) / n), u = run + (L * j) / n, U = run + (L * (j + 1)) / n, lip = on ? 0.12 : 0.02; quad(p, q, foot(p), p[1] + lip, foot(q), q[1] + lip, 0, C, u, U);
        for (const d of on ? t.bands ?? [] : []) if (Math.min(p[1], q[1]) - d - 0.2 > Math.min(foot(p), foot(q)) + 0.5) quad(p, q, p[1] - d - 0.2, p[1] - d, q[1] - d - 0.2, q[1] - d, 0.02, red, u, U);
      }
      if (on) {
        const A = V(...a), B = V(...b), e = (h: number, o = -0.12) => [V(a[0] + nx * o, a[1] + h, a[2] + nz * o), V(b[0] + nx * o, b[1] + h, b[2] + nz * o)] as const; bar(t.look === 'block' ? `#${C.clone().multiplyScalar(0.86).getHexString()}` : '#b0aea6', ...e(0.12), 0.34, 0.1); void A; void B;
        if (t.look === 'print') { // 돌무늬를 찍은 띠: 조금 들어간 판에 막돌 꼴 줄눈
          const r = rng(45 + i); bar('#777a7b', ...e(-1.45, 0.012), 0.03, 1.05); for (let s = 0.25; s < L - 0.3; s += 0.42) for (let k = 0; k < 3; k++) { const f = clamp((s + (k % 2) * 0.2 + r() * 0.06) / L, 0, 1), w = 0.17 + r() * 0.02, x = lerp(a[0], b[0], f), z = lerp(a[2], b[2], f), y = lerp(a[1], b[1], f) - 1.12 - k * 0.33, c = `hsl(200, 2%, ${Math.round(60 + r() * 9)}%)`; parts.push(tint(one.clone(), c, new THREE.Matrix4().makeBasis(V((-nz) * way * 1, 0, nx * way * 1), V(0, 1, 0), V(nx, 0, nz)).multiply(T(0, 0, 0, 0, 0, (r() - 0.5) * 0.14, w * 2.1, 0.28, 0.03)).setPosition(x + nx * 0.035, y, z + nz * 0.035))); }
        }
        if (t.rail) { const N = Math.max(1, Math.round(L / 2)), M = Math.round(L / 0.2); for (const h of [0.3, 1.22]) bar('#1f2224', ...e(h, -0.14), 0.05, 0.05); for (let j = 0; j <= N; j++) { const p = top(j / N); bar('#191b1d', V(p[0] - nx * 0.14, p[1], p[2] - nz * 0.14), V(p[0] - nx * 0.14, p[1] + 1.34, p[2] - nz * 0.14), 0.08, 0.08); } for (let j = 1; j < M; j++) { const p = top(j / M); bar('#24272a', V(p[0] - nx * 0.14, p[1] + 0.3, p[2] - nz * 0.14), V(p[0] - nx * 0.14, p[1] + 1.22, p[2] - nz * 0.14), 0.025, 0.025); } }
      }
      run += L;
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); kit.mesh(g, face(t.look === 'block' ? 'block' : 'form'), true);
    if (parts.length) kit.mesh(merge(parts), kit.solid, true);
  }
  /** 북쪽(-z)을 앞으로 두고 그린 부품을 제자리에 놓는다 */
  const put = (x: number, z: number, y: number, deg: number, g: THREE.BufferGeometry[]) => { const m = merge(g); m.applyMatrix4(T(x, y, z, (-deg * Math.PI) / 180)); kit.mesh(m, kit.solid, true); };
  if (route.nearest(PRINT_HOUSE[0], PRINT_HOUSE[1], 330)) { // 45.11km: 베이지 3층, 서쪽에 붉은 계단실 띠
    const [x, z, deg, W, D] = PRINT_HOUSE, y = 53.62 + 4.2, H = 10.2, g: THREE.BufferGeometry[] = [box(W, H + 0.8, D, '#cdc5ad', T(0, H / 2 - 0.4, 0)), box(W + 0.3, 0.5, D + 0.3, '#d9d6cb', T(0, H + 0.2, 0)), box(W - 0.6, 0.1, D - 0.6, '#aeb0ab', T(0, H + 0.42, 0)), box(3.4, H + 1.5, D + 0.6, '#8b3b3d', T(-3.2, H / 2 + 0.35, 0))], r = rng(451);
    for (let k = 0; k < 22; k++) g.push(box(3.3, 0.05, 0.03, '#74302f', T(-3.2, 0.3 + k * 0.5, -D / 2 - 0.31))); // 붉은 판의 이음
    const win = (s: number, u: number, v: number, w: number, h: number, c: string) => { const q = -D / 2 - 0.03; g.push(box(w + 0.16, h + 0.16, 0.05, '#2c2f31', T(u, v, s * q)), box(w, h, 0.05, c, T(u, v, s * (q - 0.02))), box(0.06, h, 0.07, '#26292b', T(u + w * 0.12, v, s * (q - 0.02)))); };
    for (const s of [1, -1]) for (let f = 0; f < 3; f++) { for (const [u, w] of [[-7, 2.6], [1.4, 1.8], [4.4, 2.6], [7.6, 1.8]]) win(s, u, 1.65 + f * 3.4, w, 1.75, ['#4a5a66', '#5b6d7a', '#3f4c55'][Math.floor(r() * 3)]); }
    for (let f = 0; f < 3; f++) { g.push(box(1.2, 1.3, 0.06, '#2b2e30', T(-3.2, 2.6 + f * 3.3, -D / 2 - 0.33)), box(1, 1.1, 0.06, '#46545e', T(-3.2, 2.6 + f * 3.3, -D / 2 - 0.35))); for (const s of [-1, 1]) for (const u of [-2.4, 2.2]) g.push(box(0.05, 1.5, 1.6, '#2c2f31', T(s * (W / 2 + 0.03), 1.65 + f * 3.4, u)), box(0.05, 1.34, 1.44, '#4b5a65', T(s * (W / 2 + 0.05), 1.65 + f * 3.4, u))); }
    g.push(box(2.2, 2.4, 3, '#dcdcd4', T(-W / 2 - 2, 1.2, 0.8))); put(x, z, y, deg, g);
    // 옹벽 앞에 쌓은 바위
    const R: THREE.BufferGeometry[] = []; for (let i = 0; i < 120; i++) { const f = i / 120, row = i % 4, X = 20767.6 + f * 19.4, Z = lerp(-34087.9, -34090.7, f) - 0.35 - row * 0.55 + (r() - 0.5) * 0.4, k = [0.5, 0.56, 0.5, 0.4][row] * (0.75 + r() * 0.6), pile = Math.min(1, (1 - f) * 2.6) * (0.8 + 0.3 * Math.sin(f * 9 + 1)), q = new THREE.IcosahedronGeometry(1, 0), P = q.attributes.position; for (let j = 0; j < P.count; j++) { const h = Math.sin(P.getX(j) * 7.1 + P.getY(j) * 3.7 + P.getZ(j) * 5.3 + i) * 0.16 + 1; P.setXYZ(j, P.getX(j) * h, P.getY(j) * h, P.getZ(j) * h); } q.computeVertexNormals(); R.push(tint(q, `hsl(${Math.round(32 + r() * 18)}, ${Math.round(2 + r() * 4)}%, ${Math.round(34 + r() * 18)}%)`, T(X, kit.height(X, Z) + 0.12 + [1.75, 1.2, 0.6, 0.05][row] * pile, Z, r() * 6, r() * 0.6, r() * 0.6, k * 1.15, k * 0.85, k))); }
    kit.mesh(merge(R), kit.solid, true);
  }
  buildFronts(route, kit);
}
