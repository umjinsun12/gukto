import * as THREE from 'three';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { GYE_FENCE, GYE_MAPLES, METASEQ, SAE, SAE_TAR } from '../sections/bukhangang-certs.lots';
import { nearestIn } from '../sections/bukhangang.levels';
import type { SectionData } from '../sections/types';
import type { SpotKit } from './bukhangang-spots';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 북한강 인증센터 둘의 둘레: 샛터삼거리 네거리와 쉼터, 경강교 앞 원형 교차로의 섬. 신매대교 둘레는 bukhangang-end.ts 가 그린다.
 *  자리는 참고 자료(2026-12)에서 재고, 높이와 모양은 참고 자료(샛터 2015-07, 경강교 2026-08)에서 본 어림이다. 상호와 광고는 옮기지 않는다 */
type Pt = [number, number]; type V3 = THREE.Vector3;
const RING: Pt = [18469.2, -31372.8];
const edge = (p: Pt[], x: number, z: number) => { let on = false, d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i], u = bx - ax, v = bz - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - ax - u * t, z - az - v * t)); if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) on = !on; } return on ? 0 : d; };
/** 네거리 바닥의 높이: 서쪽 큰길과 북쪽으로 조금씩 오른다(참고 자료의 지평선으로 본 어림) */
const plane = (x: number, z: number) => 42.8 + 0.035 * clamp(-x - 5, 0, 70) + 0.02 * clamp(-z - 10, 0, 55);
/** 찻길 높이의 낮은 땅: 화단과 옛 철길, 그 남쪽 풀밭, 식당과 주차장 */
const SAE_LOW: Pt[] = [[-13, 12], [-20, 8], [-29, 10], [-45, 28], [-62, 46], [-70, 58], [-60, 70], [-38, 56], [-22, 42], [-12, 34], [-9, 60], [-9, 88], [22, 88], [22, 26], [2, 18], [-4, 14]];
const SAE_BANK: Pt[] = [[-6, 0], [-9, -5], [-11, -14], [-10.5, -28], [-7, -37], [-2, -48], [3, -61], [22, -61], [20, -50], [10, -27], [0, -8]];
export function certGround(route: Route, off: number): ((x: number, z: number, y: number) => number) | null {
  const has = (s: number) => s >= off && s <= off + route.length, all: ((x: number, z: number, y: number) => number)[] = [];
  if (has(40604)) all.push((x, z, y) => { const d = Math.hypot(x - RING[0], z - RING[1]); if (d > 34) return y; const v = lerp(55.2 + 0.012 * (z - RING[1]), y, smoothstep(21, 34, d)), h = route.nearest(x, z, 5); return h ? Math.min(v, h.y - 0.12) : v; });
  if (has(14508)) all.push((x, z, y) => {
    const X = x - SAE[0], Z = z - SAE[1]; if (X < -120 || X > 60 || Z < -100 || Z > 106) return y; const h = nearestIn(route, x, z, 14400 - off, 14640 - off); if (h && Math.abs(h.lateral) < 3.2) return y; const was = y;
    const d = edge(SAE_TAR, X, Z), v = plane(X, Z) - 0.1; if (X < 6 && Z < 70) y = clamp(y, v - 0.5 * d, v + 0.7 * d);
    // 지형 자료의 언덕은 실제로 없다: 남서쪽 낮은 화단과 옛 철길, 남동쪽 식당 마당은 찻길 높이다(참고 자료)
    const e = edge(SAE_LOW, X, Z), low = plane(Math.max(X, -45), Z) - 0.1 + (X > -5 ? 0.16 : 0); y = lerp(clamp(y, low - 0.4 * e, low + 0.45 * e), y, smoothstep(88, 106, Z));
    if (Z < 6) y = Math.min(y, 43.75 + 0.45 * edge(SAE_BANK, X, Z)); // 북쪽 두 길 사이의 둔덕은 길보다 1m 남짓 높다(참고 자료)
    if (h) { // 오른쪽 쉼터: 길 높이로 고르고 산 쪽은 비탈로 잇는다
      const s = h.s + off, k = smoothstep(14474, 14488, s) * (1 - smoothstep(14552, 14572, s)); if (h.lateral > 0 && k > 0) { const bed = h.y - 0.12, o = h.lateral - 8.5; y = lerp(y, o < 0 ? bed : clamp(y, bed - o * 0.5, bed + o * 0.8), k); }
      y = lerp(was, y, smoothstep(3.2, 5, Math.abs(h.lateral)));
    }
    return y;
  });
  return all.length ? (x, z, y) => all.reduce((v, f) => f(x, z, v), y) : null;
}

const done = new WeakSet<object>();
/** 샛터 네거리에 겹친 지도 찻길 토막을 빼고, 경강교 쉼터의 작은 건물을 참고 자료 자리로 옮긴다. 자료를 받은 뒤 한 번만 한다 */
export function certRoads(data: SectionData) {
  const v = data.vector; if (done.has(v)) return; done.add(v);
  for (const q of v.spots ?? []) if (Math.hypot(q[1] - 18479.3, q[2] + 31398) < 2) { q[1] = 18481.6; q[2] = -31415; }
  v.spots = v.spots?.filter(([k, x, z]) => !((k === 'signal' || k === 'bench' || k === 'rack') && Math.abs(x - SAE[0] + 6) < 24 && Math.abs(z - SAE[1]) < 20)); // 샛터의 신호등과 의자는 rest 가 제자리에 세운다
  const near = (x: number, z: number) => x > -170 && x < 60 && z > -130 && z < 120;
  v.roads = v.roads.flatMap((r) => {
    if (r.b || r.k === 'primary' || r.k === 'trunk_link' || r.k === 'cycleway' || !r.p.some((_, i) => i % 2 === 0 && near(r.p[i] - SAE[0], r.p[i + 1] - SAE[1]))) return [r];
    const pts: Pt[] = []; for (let i = 0; i < r.p.length; i += 2) { const q: Pt = [r.p[i], r.p[i + 1]], a = pts[pts.length - 1]; if (a) { const n = Math.floor(Math.hypot(q[0] - a[0], q[1] - a[1]) / 3); for (let k = 1; k < n; k++) pts.push([a[0] + ((q[0] - a[0]) * k) / n, a[1] + ((q[1] - a[1]) * k) / n]); } pts.push(q); }
    const cut = (p: Pt) => edge(SAE_TAR, p[0] - SAE[0], p[1] - SAE[1]) < 0.5, inner = (p: Pt) => cut(p) || edge(SAE_TAR, p[0] - SAE[0], p[1] - SAE[1]) < 7 && p[1] - SAE[1] < 24 && p[0] - SAE[0] > -56 && p[1] - SAE[1] > -58;
    if (!pts.some(inner)) return [r]; const runs: Pt[][] = [[]]; for (const p of pts) if (inner(p)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
    return runs.filter((q) => q.length > 2).map((q) => ({ ...r, p: q.flat() }));
  });
}

export function buildCerts({ has, V, mesh, group }: SpotKit, ground: (x: number, z: number) => number) {
  const paint = (k = 0.7) => weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), k);
  if (has(40604)) { island(mesh, ground, paint); metaseq(mesh, group, ground); roadside(mesh, group, ground, paint); }
  if (has(14508)) rest(mesh, group, V, ground, paint);
}
type Mesh = SpotKit['mesh']; type Paint = (k?: number) => THREE.Material; type Height = (x: number, z: number) => number;

/** 메타세쿼이아: 곧은 줄기에 층층이 처진 깃꼴 잎가지. 속은 짙고 끝은 밝다. 가까운 셋은 잎을 촘촘히 단다 */
function metaseq(mesh: Mesh, group: THREE.Group, ground: Height) {
  const r = rng(4817), pos: number[] = [], col: number[] = [], nor: number[] = [], wood: THREE.BufferGeometry[] = [], c = new THREE.Color(), q = new THREE.Color();
  for (const [H, ...p] of METASEQ) for (let k = 0; k < p.length; k += 2) {
    const [x, z] = [p[k], p[k + 1]], y = ground(x, z), near = Math.hypot(x - RING[0], z - RING[1]) < 46, n = near ? 8200 : 1500, big = near ? 0.8 : 1.8, R = H * 0.36, lo = H * 0.06, a0 = r() * 6;
    wood.push(cyl(0.03, H * 0.022, H * 0.96, 9, '#5d4838', T(x, y + H * 0.48, z)), cyl(0.04, R * 0.4, H * 0.78, 9, '#24401a', T(x, y + H * 0.52, z)));
    for (let i = 0; i < n; i++) {
      const t = 1 - Math.sqrt(1 - r() * 0.995), a = r() * 6.283, tier = t * H * 1.5, lobe = 0.8 + 0.2 * Math.sin(a * 5 + Math.floor(tier) * 2.1 + a0) + 0.1 * Math.sin(a * 2 + a0), rim = (0.45 + 0.55 * Math.sqrt(r())) * lobe, d = R * Math.pow(1 - t, 0.72) * rim + 0.06, h = lo + (H - lo) * t + (0.4 - (tier % 1) * 0.5) * 0.35 - rim * 0.25;
      const L = (0.24 + r() * 0.2) * big, w = L * 0.34, ux = Math.cos(a), uz = Math.sin(a), s = (r() - 0.5) * 1.3, dx = Math.cos(a + s) * L, dz = Math.sin(a + s) * L, dy = L * (r() * 1.5 - 1.05) + (t > 0.93 ? L : 0), X = x + ux * d, Z = z + uz * d, Y = y + h, sx = -Math.sin(a + s) * w, sz = Math.cos(a + s) * w, tw = (r() - 0.5) * w;
      const P = [[X - dx / 2, Y - dy / 2, Z - dz / 2], [X + sx, Y + tw, Z + sz], [X - sx, Y - tw, Z - sz], [X + dx / 2, Y + dy / 2, Z + dz / 2]];
      c.set(['#5f8a34', '#4c7a2e', '#6d9438', '#547f30'][(r() * 4) | 0]).lerp(q.set('#1f3d18'), Math.max(0, 0.85 - rim) * 1.1).multiplyScalar(0.3 + r() * 0.24);
      for (const e of [0, 2, 1, 1, 2, 3, 0, 1, 2, 1, 3, 2]) { pos.push(...P[e]); col.push(c.r, c.g, c.b); nor.push(ux * 0.75, 0.65, uz * 0.75); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), full = mesh(g, m); mesh(merge(wood), m);
  // 잎이 38만 삼각형이다. 320m 밖에서는 잎이 한 점보다 작으므로 넷에 하나만 두 배로 키워 그린다. 속의 짙은 원뿔은 그대로다
  g.computeBoundingSphere(); const mid = g.boundingSphere!.center.clone(), few = new THREE.BufferGeometry(), lod = new THREE.LOD(); g.translate(-mid.x, -mid.y, -mid.z);
  for (const k of ['position', 'color', 'normal']) { const s = g.getAttribute(k).array, d: number[] = []; for (let i = 0; i < s.length; i += 36 * 4) for (let j = i; j < i + 36; j++) { const o = j % 3, e = (s[i + o] + s[i + 15 + o]) / 2; /* 잎의 두 끝 가운데 */ d.push(k === 'position' ? e + (s[j] - e) * 2 : s[j]); } few.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); }
  const back = new THREE.Mesh(few, m); back.receiveShadow = true; for (const o of [full, back]) { o.position.set(0, 0, 0); o.matrixAutoUpdate = false; } lod.position.copy(mid); lod.addLevel(full, 0); lod.addLevel(back, 320); group.add(lod);
}

/** 교차로 남동쪽 보도 끝의 잿빛 쇠 울타리(참고 자료: 기둥 2m 간격, 가로대 셋)와 동쪽 길의 붉은 어린 단풍나무. 울타리의 광고 천은 옮기지 않는다 */
function roadside(mesh: Mesh, group: THREE.Group, ground: Height, paint: Paint) {
  const rail = new BeamBatch(), up = ([x, z]: Pt, h: number) => new THREE.Vector3(x, ground(x, z) + h, z);
  for (const line of GYE_FENCE) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)), P = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) { const p = P(k / n), q = P((k + 1) / n); rail.add(up(p, -0.2), up(p, 1.12), 0.075); for (const h of [0.4, 0.74, 1.08]) rail.add(up(p, h), up(q, h), 0.05); } }
  const f = rail.build(weathered(new THREE.MeshStandardMaterial({ color: '#7d8178', roughness: 0.6, metalness: 0 }), 0.5)); if (f) group.add(f);
  const r = rng(911), wood: THREE.BufferGeometry[] = [], pos: number[] = [], col: number[] = [], nor: number[] = [], c = new THREE.Color();
  for (let i = 0; i < GYE_MAPLES.length; i += 2) {
    const x = GYE_MAPLES[i], z = GYE_MAPLES[i + 1], y = ground(x, z), H = 2.7 + r() * 0.7; wood.push(cyl(0.025, 0.05, H * 0.8, 7, '#57483c', T(x, y + H * 0.4, z)));
    for (let k = 0; k < 330; k++) { const a = r() * 6.283, b = Math.acos(1 - 2 * r()), d = Math.cbrt(r()) * 0.95, X = x + Math.cos(a) * Math.sin(b) * d, Z = z + Math.sin(a) * Math.sin(b) * d, Y = y + H * 0.7 + Math.cos(b) * d * 0.85, L = 0.1 + r() * 0.08, t = r() * 6.283, u = Math.cos(t) * L, v = Math.sin(t) * L, w = (r() - 0.5) * L; c.set(['#7a3a2c', '#8c4732', '#6a332b', '#95603a'][k % 4]).multiplyScalar(0.55 + 0.45 * d);
      const P = [[X - u, Y - w, Z - v], [X - v * 0.6, Y + L * 0.5, Z + u * 0.6], [X + v * 0.6, Y - L * 0.5, Z - u * 0.6], [X + u, Y + w, Z + v]]; for (const e of [0, 1, 2, 2, 1, 3, 0, 2, 1, 2, 3, 1]) { pos.push(...P[e]); col.push(c.r, c.g, c.b); nor.push(Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 })); mesh(merge(wood), paint(0.5));
}

/** 경강교 앞 원형 교차로의 섬: 노랑과 파랑을 칠한 턱, 막돌 띠, 검은 돌 담, 꽃 띠, 흰 바닥, 은빛 새싹꼴 조형물 */
function island(mesh: Mesh, ground: Height, paint: Paint) {
  const [cx, cz] = RING, y0 = ground(cx, cz) + 0.12, r = rng(40604), M = (x: number, y: number, z: number, ry = 0) => T(cx + x, y0 + y, cz + z, ry), at = (a: number, d: number): Pt => [Math.cos(a) * d, Math.sin(a) * d], list: THREE.BufferGeometry[] = [];
  /** 네모 단면을 한 바퀴 돌린 고리 */
  const ring = (a: number, b: number, lo: number, hi: number, c: string, n = 72) => tint(new THREE.LatheGeometry([[a, lo], [b, lo], [b, hi], [a, hi], [a, lo]].map(([u, v]) => new THREE.Vector2(u, v)), n).toNonIndexed(), c, M(0, 0, 0));
  list.push(ring(10.62, 10.92, -0.4, 0.28, '#dcae1e'), ring(8.42, 8.72, -0.2, 0.5, '#2f3235'), ring(7.2, 7.34, 0, 0.5, '#a5a6a2'), ring(7.3, 8.46, 0, 0.4, '#3d3226'), ring(0.02, 7.25, 0, 0.16, '#d2d0c8'));
  for (let i = 0; i < 50; i++) { const a = (i / 50) * Math.PI * 2, [x, z] = at(a, 10.93); for (const e of [-1, 1]) list.push(box(0.03, 0.12, 0.34, '#1f63b4', M(x, 0.14 + e * 0.05, z, -a).multiply(T(0, 0, 0.02, 0, e * 0.5)))); const [X, Z] = at(a, 10.77); list.push(box(0.2, 0.012, 0.34, '#1f63b4', M(X, 0.286, Z, -a))); }
  // 막돌 띠: 풀이 난 틈에 박은 넓적한 돌
  list.push(ring(8.7, 10.64, -0.2, 0.15, '#6c6a3e')); for (const d of [9.05, 9.68, 10.3]) for (let a = r() * 0.05; a < Math.PI * 2 - 0.03; ) { const w = 0.26 + r() * 0.17, [x, z] = at(a, d + (r() - 0.5) * 0.12); list.push(cyl(w, w, 0.05, 6, r() < 0.5 ? '#98958c' : '#85837c', M(x, 0.16, z, r() * 3).multiply(new THREE.Matrix4().makeScale(1, 1, 0.8)))); a += (w * 2 + 0.07 + r() * 0.12) / d; }
  // 받침과 바닥의 물뿜개 기둥
  list.push(cyl(2.35, 2.35, 1, 40, '#7f8385', M(0, 0.5, 0)), cyl(2.42, 2.42, 0.06, 40, '#96999a', M(0, 1, 0))); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, [x, z] = at(a, 2.36); list.push(box(0.02, 0.96, 0.02, '#5f6365', M(x, 0.5, z, -a))); }
  for (let i = 0; i < 44; i++) { const [x, z] = at(r() * 6.283, 3 + r() * 3.6), h = 0.25 + r() * 0.2; list.push(cyl(0.028, 0.028, h, 8, '#a9afb1', M(x, 0.16 + h / 2, z)), box(0.16, 0.025, 0.05, '#8d9395', M(x, 0.2 + h * 0.6, z, r() * 3))); }
  mesh(merge(list), paint(0.7), true).userData.floor = false;
  // 꽃: 노란 꽃과 초록 잎. 작은 잎판을 앞뒤로 세우고 법선은 모두 위로 둔다(뒷면이 땅빛을 받아 붉어지지 않게)
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), leaf = (x: number, y: number, z: number, s: number, tone: THREE.Color) => { const a = r() * 6.283, u = Math.cos(a) * s, v = Math.sin(a) * s, up = s * (0.5 + r() * 0.8); for (const [p, q] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, 1], [1, 1], [-1, 0], [-1, 1]]) { pos.push(x + u * p - v * q * 0.7, y + up * q, z + v * p + u * q * 0.7); col.push(tone.r, tone.g, tone.b); } };
  for (let i = 0; i < 9500; i++) { const [x, z] = at(r() * 6.283, 7.36 + r() * 1.06), bloom = r() < 0.56; c.set(bloom ? (r() < 0.8 ? '#f8cc00' : '#f0a800') : '#35591a').multiplyScalar(0.5 + r() * 0.3); leaf(cx + x, y0 + 0.4 + (bloom ? 0.14 + r() * 0.14 : r() * 0.2), cz + z, bloom ? 0.052 : 0.09, c); }
  /* 법선을 모두 위로 두면 햇빛에 바래 노란빛이 사라진다: 바깥쪽으로 눕힌다 */
  { const g = new THREE.BufferGeometry(), nor: number[] = []; for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - cx, z = pos[i + 2] - cz, l = Math.hypot(x, z) || 1; nor.push((x / l) * 0.94, 0.34, (z / l) * 0.94); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })); }
  // 조형물. 참고 자료 그림의 화소에서 윤곽을 땄다. 지역 +x 는 북서쪽, +z 는 북동쪽(참고 자료를 찍은 쪽)
  const K = 0.0125, P = ([x, y]: Pt) => new THREE.Vector2((x - 485) * K, (640 - y) * K), S = M(0, 1.02, 0, Math.atan2(0.83, -0.55)), silver = weathered(new THREE.MeshStandardMaterial({ color: '#a3a9ae', roughness: 0.42, metalness: 0.35 }), 0.25), steel: THREE.BufferGeometry[] = [];
  const plate = (out: Pt[], hole: Pt[], depth: number, corner = 1) => { const s = new THREE.Shape(new THREE.SplineCurve([...out, out[0]].map(P)).getPoints(out.length * 6)); s.holes.push(new THREE.Path(new THREE.SplineCurve([...hole, hole[0]].map(P)).getPoints(hole.length * 6))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.07 * corner, bevelSize: 0.05 * corner, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); steel.push(g); };
  const pane: Pt[] = [[212, 205], [290, 248], [380, 340], [436, 430], [446, 488], [385, 442], [302, 352], [246, 272]];
  plate([[124, 104], [205, 116], [330, 162], [430, 235], [492, 360], [520, 500], [505, 640], [455, 640], [464, 560], [436, 506], [360, 455], [285, 392], [213, 290], [160, 192]], pane, 0.5);
  plate([[498, 400], [532, 308], [606, 236], [728, 194], [733, 214], [700, 335], [628, 480], [572, 570], [548, 566], [515, 520]], [[520, 400], [556, 318], [622, 268], [700, 254], [668, 345], [602, 472], [556, 540], [524, 490]], 0.32, 0.6);
  const tube = (p: Pt[], z: number, w: number) => steel.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(P(q).x, P(q).y, z))), 24, w, 8)), ball = (q: Pt, z: number, a: number, b: number, d: number) => steel.push(new THREE.SphereGeometry(1, 20, 14).applyMatrix4(T(P(q).x, P(q).y, z, 0, 0, 0, a, b, d)));
  tube([[370, 175], [440, 250], [502, 375], [518, 520]], 0.42, 0.028); tube([[742, 192], [700, 370], [560, 575]], 0.3, 0.028); tube([[688, 196], [660, 345], [528, 560]], 0.3, 0.02); ball([565, 602], 0.35, 0.82, 0.48, 0.55); ball([196, 140], 0.28, 0.27, 0.19, 0.12); ball([446, 276], 0.38, 0.2, 0.14, 0.12); ball([378, 340], 0.2, 0.17, 0.14, 0.1); ball([695, 370], 0.3, 0.1, 0.09, 0.1); ball([520, 505], 0.36, 0.12, 0.08, 0.1);
  // 흰 바닥을 두른 휜 관: 두 가닥이 한 쌍
  for (let i = 0; i < 9; i++) for (const e of [0, 0.32]) { const a = (i / 9) * 6.2832 + 0.2, q = Array.from({ length: 9 }, (_, k) => { const t = k / 8, b = a + t * 0.56, [x, z] = at(b, 6.75 - e - 0.5 * Math.sin(t * Math.PI)); return new THREE.Vector3(cx + x, y0 + 0.16 + (1 - e * 0.5) * 0.95 * Math.sin(Math.PI * t), cz + z); }); steel.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 16, 0.045, 8).applyMatrix4(S.clone().invert())); }
  mesh(merge(steel.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })).applyMatrix4(S), silver, true);
  const glass = new THREE.ShapeGeometry(new THREE.Shape(new THREE.SplineCurve([...pane, pane[0]].map(P)).getPoints(48))), map = canvasTexture(512, 512, (g) => { g.fillStyle = '#7fb7d2'; g.fillRect(0, 0, 512, 512); const q = rng(8), tone = ['#5aa3cc', '#8fc6dc', '#c4dcd8', '#8d9fd0', '#4a8fc4', '#d6e0c8']; g.lineWidth = 9; g.strokeStyle = '#59636b'; for (let j = 9; j >= -1; j--) for (let i = -1; i < 8; i++) { g.beginPath(); g.arc((i + (j & 1) * 0.5) * 73, j * 57, 44, 0, 7); g.fillStyle = tone[Math.floor(q() * 6)]; g.fill(); g.stroke(); } }, true);
  const uv = glass.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, glass.attributes.position.getX(i) / 2.6, glass.attributes.position.getY(i) / 2.6); mesh(glass.applyMatrix4(S), new THREE.MeshStandardMaterial({ map, roughness: 0.25, metalness: 0.05, side: THREE.DoubleSide }));
}

/** 샛터 쉼터: 박석 바닥, 긴 의자, 안내판, 자전거 신호등과 파란 길 표지, 북쪽 두 찻길 사이의 분리대 */
function rest(mesh: Mesh, group: THREE.Group, V: SpotKit['V'], ground: Height, paint: Paint) {
  const stones: THREE.BufferGeometry[] = [], list: THREE.BufferGeometry[] = [], r = rng(14508), S = 14520, yaw = (s: number) => { const a = V(s, 0, 0), b = V(s + 1, 0, 0); return Math.atan2(b.x - a.x, b.z - a.z); };
  for (let s = 14486; s < 14534.6; s += 0.5) for (let l = s > 14509 ? 3.05 : 2.1, k = 0; l < 5.9; k++) { const w = 0.55 + r() * 0.35, p = V(s + (k % 2) * 0.12 + r() * 0.05, l + w / 2, 0.012); if (l + w < 6.1) { const g = new THREE.BoxGeometry(w - 0.06, 0.05, 0.42).toNonIndexed(), q = ['#8e897d', '#9b968a', '#7f7b70'][Math.floor(r() * 3)]; for (const c of ['position', 'normal', 'uv']) { const a = g.getAttribute(c); g.setAttribute(c, new THREE.BufferAttribute((a.array as Float32Array).slice(0, 30 * a.itemSize), a.itemSize)); } stones.push(tint(g, q, T(p.x, p.y, p.z, yaw(s) + (r() - 0.5) * 0.06))); } l += w; }
  mesh(merge(stones), paint(1)).userData.floor = true;
  const put = (x: number, z: number, a: number, g: THREE.BufferGeometry[]) => { const m = T(x, ground(x, z) + 0.06, z, a); for (const q of g) list.push(q.applyMatrix4(m)); };
  // 등받이 긴 의자: 앞이 길을 본다
  const bench = () => [...[0, 0.14, 0.28].map((x) => box(0.11, 0.045, 1.7, '#75614c', T(x, 0.43, 0))), ...[0.58, 0.74].map((y) => box(0.04, 0.12, 1.7, '#75614c', T(-0.12, y, 0))), ...[-0.68, 0.68].flatMap((z) => [box(0.4, 0.06, 0.06, '#33383a', T(0.12, 0.38, z)), box(0.05, 0.42, 0.06, '#33383a', T(0.28, 0.2, z)), box(0.05, 0.85, 0.06, '#33383a', T(-0.09, 0.42, z))])];
  for (const s of [14500.5, 14505, 14509.5]) { const p = V(s, 5.45, 0); put(p.x, p.z, yaw(s), bench()); }
  // 의자 남쪽의 검은 자전거 거치대
  for (let s = 14487; s < 14498; s += 1.1) { const p = V(s, 5.5, 0); put(p.x, p.z, yaw(s) + 0.5, [tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.4, 0], [-0.38, 0.5], [-0.1, 0.62], [0.2, 0.45], [0.42, 0.62], [0.5, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 14, 0.025, 6), '#2c2f30')]); }
  // 네거리의 검은 신호등(참고 자료): 가로 팔에 세 칸짜리 둘, 동쪽 모퉁이의 보행 신호 기둥
  for (const [x, z, a, L] of [[-24, 12.4, 0.93, 6], [-10.9, 28.6, 0.1, 5]]) { const X = SAE[0] + x, Z = SAE[1] + z, y = ground(X, Z), M = (u: number, h: number, w: number, q = 0) => T(X, y, Z, a).multiply(T(u, h, w, 0, q)); list.push(cyl(0.11, 0.15, 6.6, 16, '#a6acad', M(0, 3.3, 0)), box(L, 0.09, 0.09, '#a6acad', M(L / 2, 6.1, 0))); for (const u of [L - 0.6, L - 2.8]) list.push(box(1.15, 0.38, 0.22, '#17191a', M(u, 6.1, 0)), ...['#c2352f', '#4a3f1c', '#1d3a2c'].flatMap((c, i) => [0.115, -0.115].map((w) => tint(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16), c, M(u - 0.36 + i * 0.36, 6.1, w, Math.PI / 2))))); }
  { const X = SAE[0] + 1, Z = SAE[1] + 13.6; put(X, Z, 0.4, [cyl(0.08, 0.09, 4, 14, '#a6acad', T(0, 2, 0)), cyl(0.095, 0.095, 0.5, 14, '#d8aa1c', T(0, 0.7, 0)), box(0.32, 0.8, 0.22, '#17191a', T(0, 2.9, 0.12)), ...[3.09, 2.71].map((h, i) => tint(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), i ? '#1d3a2c' : '#c2352f', T(0, h, 0.235, 0, Math.PI / 2)))]); }
  // 갈색 나무 안내판과 흰 안내판. 글은 옮기지 않는다
  put(5338.2, -13792.6, yaw(14510), [...[-0.85, 0.85].map((z) => box(0.12, 1.9, 0.12, '#4b3527', T(0, 0.95, z))), box(0.07, 1.05, 1.7, '#3a2b22', T(0, 1.25, 0)), box(0.02, 0.6, 1.3, '#8f8064', T(0.05, 1.3, 0)), box(0.3, 0.06, 2.1, '#4b3527', T(0, 1.95, 0))]);
  put(5341.4, -13805.4, yaw(14524), [...[-0.55, 0.55].map((z) => box(0.07, 2.2, 0.07, '#9da3a4', T(0, 1.1, z))), box(0.06, 1.35, 1.12, '#dfe3e2', T(0, 1.5, 0)), box(0.02, 0.62, 0.96, '#7fa8bd', T(0.045, 1.6, 0)), box(0.02, 0.2, 0.96, '#3f73a8', T(0.045, 2.04, 0))]);
  // 낮은 나무 울타리: 의자 뒤
  const steel = new BeamBatch(), wood = new BeamBatch(); for (let s = 14512; s < 14533; s += 1.5) { const a = V(s, 6.35, 0), b = V(s + 1.5, 6.35, 0), up = (p: V3, h: number) => new THREE.Vector3(p.x, p.y + h, p.z); wood.add(up(a, -0.15), up(a, 0.42), 0.07); wood.add(up(a, 0.36), up(b, 0.36), 0.05, 0.07); wood.add(up(a, 0.02), up(b, 0.34), 0.04); wood.add(up(a, 0.34), up(b, 0.02), 0.04); }
  group.add(wood.build(weathered(new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.9, metalness: 0 }), 0.8)));
  // 네거리 모퉁이의 신호등 기둥(길 왼쪽)
  { const x = 5324.2, z = -13792.8, y = ground(x, z), M = (a: number, h: number, b: number, ry = 0) => T(x, y, z, 0.5).multiply(T(a, h, b, ry)); list.push(cyl(0.12, 0.15, 6.4, 18, '#a6acad', M(0, 3.2, 0)), cyl(0.155, 0.155, 0.5, 18, '#1f2122', M(0, 0.6, 0)), ...[0.45, 0.62, 0.79].map((h) => cyl(0.158, 0.158, 0.07, 18, '#d8aa1c', M(0, h, 0))), box(3.1, 0.06, 0.06, '#a6acad', M(0, 3.9, 0)), ...[-0.42, 0.42].flatMap((a) => [box(0.34, 0.86, 0.24, '#191b1c', M(a, 2.9, 0.12)), ...[3.1, 2.7].map((h, i) => tint(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18), i ? '#23342c' : '#c2352f', M(a, h, 0.25).multiply(T(0, 0, 0, 0, Math.PI / 2))))]));
    const sign = canvasTexture(1024, 200, (g) => { g.fillStyle = '#1d55b0'; g.fillRect(0, 0, 1024, 200); g.strokeStyle = '#eef2f5'; g.lineWidth = 8; g.beginPath(); g.moveTo(70, 12); g.lineTo(505, 12); g.lineTo(505, 188); g.lineTo(70, 188); g.lineTo(14, 100); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(519, 12); g.lineTo(954, 12); g.lineTo(1010, 100); g.lineTo(954, 188); g.lineTo(519, 188); g.closePath(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; const f = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif'; const bike = (X: number) => { g.lineWidth = 8; g.strokeStyle = '#fff'; for (const e of [0, 74]) { g.beginPath(); g.arc(X + e, 112, 25, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(X, 112); g.lineTo(X + 22, 72); g.lineTo(X + 62, 72); g.lineTo(X + 36, 112); g.closePath(); g.moveTo(X + 74, 112); g.lineTo(X + 58, 58); g.lineTo(X + 74, 58); g.stroke(); }; bike(96); bike(560);
      g.font = `700 56px ${f}`; g.fillText('마석역', 212, 82); g.fillText('대성리역', 672, 82); g.font = `600 44px ${f}`; g.fillText('5.6km', 350, 142); g.fillText('2.5km', 800, 142); });
    for (const e of [1, -1]) { const g = new THREE.PlaneGeometry(3, 0.58).applyMatrix4(M(0, 4.25, e * 0.16, e < 0 ? Math.PI : 0)); mesh(g, e > 0 ? new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6, metalness: 0 }) : new THREE.MeshStandardMaterial({ color: '#9ba1a3', roughness: 0.7, metalness: 0 })); } }
  // 북쪽 두 찻길 사이의 은빛 분리대
  { const p: Pt[] = [[-14, -34.6], [-10.4, -42], [-6.4, -52], [-2.8, -61.6]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)), q = (t: number, h: number) => { const x = SAE[0] + a[0] + (b[0] - a[0]) * t, z = SAE[1] + a[1] + (b[1] - a[1]) * t; return new THREE.Vector3(x, ground(x, z) + h, z); }; for (let k = 0; k < n; k++) { steel.add(q(k / n, 0), q(k / n, 0.86), 0.1); for (const h of [0.5, 0.78]) steel.add(q(k / n, h), q((k + 1) / n, h), 0.05, 0.14); } } }
  group.add(steel.build(weathered(new THREE.MeshStandardMaterial({ color: '#a9afb0', roughness: 0.55, metalness: 0 }), 0.6))); mesh(merge(list), paint(0.8), true); void S;
}
