import * as THREE from 'three';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import type { RoadData, SectionData } from '../sections/types';
import { nearestIn } from '../sections/bukhangang.levels';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';
import { buildCross, crossSpots } from './bukhangang-cross';

type Pt = [number, number];
/** 가평2교 앞의 경춘로 가운데 선(세상 좌표). 참고 자료(2026-12)에서 쟀고, 둑의 높이는 경사로 위 끝에 맞춘 어림이다 */
const AXIS: Pt[] = [[18116, -31547], [18157, -31566], [18198, -31583], [18216, -31592.5], [18240, -31601], [18265, -31610.5], [18290, -31621], [18345, -31645], [18370, -31656], [18385, -31662], [18412, -31674]];
const TOP = 60.2, HALF = 10.5, LOW = 54.9;
/** 둑 밑 굴로 지나는 길과 그 남쪽 회전교차로 */
const PASS: Pt[] = [[18190, -31640], [18204, -31609], [18209, -31589], [18210, -31575]], RING: Pt = [18218, -31555];
const DALJEON: Pt[] = [[17454, -30872], [17414, -30920]];
const FOOT: Pt[] = [[13343.9, -26185.4], [13343.5, -26188.3], [13347.1, -26192.8]], YARD: Pt[] = [[13354.5, -26152.6], [13368, -26160], [13381, -26168], [13389, -26174.5], [13400, -26178]];
const LANE: Pt[] = [[5838, -15450], [5828, -15453], [5818, -15457], [5807, -15462], [5799, -15466]];
/** 옹벽이 서는 거리와 옆 거리 */
const WALL = { from: 41104, to: 41282, lat: -2.72 }, BACK = 5;

/** 꺾은 선까지의 거리(오른쪽 +)와 지나온 길이. past 는 끝을 지나친 자리 */
function onLine(line: Pt[], x: number, z: number) {
  let best = { d: 1e9, x: 0, past: false };
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], u = line[i][0] - a, v = line[i][1] - b, L = Math.hypot(u, v), t = ((x - a) * u + (z - b) * v) / (L * L), k = clamp(t, 0, 1), d = Math.hypot(x - a - u * k, z - b - v * k);
    if (d < Math.abs(best.d)) best = { d: ((z - b) * u - (x - a) * v) / L > 0 ? d : -d, x: a + u * k, past: (i === 1 && t < 0) || (i === line.length - 1 && t > 1) };
  }
  return best;
}

/** 경춘로 둑과 회전교차로의 땅 */
export function turnGround(route: Route, off: number): ((x: number, z: number, y: number) => number) | null {
  // 구운교 밑으로 드는 농로: 다리 끝 둑을 비켜 물가 길 높이로 낮춘다
  if (16550 >= off && 16550 <= off + route.length) { const low = route.at(16553 - off).y - 0.14; return (x, z, y) => { if (x < 5796 || x > 5840 || z < -15476 || z > -15440) return y; const d = Math.abs(onLine(LANE, x, z).d); return d > 7 ? y : lerp(low, y, smoothstep(2.2, 7, d)); }; }
  // 보행 다리 남쪽의 콘크리트 찻길: 개울 비탈로 흘러내리지 않게 길 높이로 고른다
  if (32290 >= off && 32290 <= off + route.length) { const flat = route.at(32292 - off).y - 0.14, end = route.at(Math.min(route.length, 32336 - off)).y - 0.12; return (x, z, y) => { /* 다리 북쪽 끝 둑: 길 어깨 밑까지 받친다 */ if (x > 13334 && x < 13354 && z < -26182 && z > -26200) { const d = Math.abs(onLine(FOOT, x, z).d); return d > 5 ? y : Math.max(y, lerp(end, y, smoothstep(2.6, 5, d))); } if (x < 13350 || x > 13410 || z < -26190 || z > -26140) return y; const q = onLine(YARD, x, z), d = Math.abs(q.d); return d > 6 || q.x < 13355 ? y : lerp(flat, y, smoothstep(2.3, 6, d)); }; }
  // 달전교 밑의 개울: 상판 밑을 비운다. 깊이는 어림
  const under = 39292 >= off && 39292 <= off + route.length ? route.at(39292 - off).y : 0;
  if (!under && (41300 < off || 40840 > off + route.length)) return null;
  return (x, z, y) => {
    if (under && x > 17390 && x < 17470 && z > -30940 && z < -30850) { const q = onLine(DALJEON, x, z), t = Math.hypot(q.x - DALJEON[0][0], (q.x - DALJEON[0][0]) * 1.2); return q.past ? y : lerp(Math.min(y, under - 0.7 - 3 * smoothstep(1, 9, t)), y, smoothstep(6.8, 16, Math.abs(q.d))); }
    if (x < 18100 || x > 18440 || z < -31720 || z > -31500) return y;
    const ring = Math.hypot(x - RING[0], z - RING[1]); if (ring < 34) y = lerp(LOW, y, smoothstep(17, 34, ring));
    const pass = onLine(PASS, x, z), hole = Math.abs(pass.d) < 8 && x > 18196 && x < 18222, a = onLine(AXIS, x, z), up = smoothstep(18120, 18200, a.x);
    if (Math.abs(pass.d) < 14 && Math.abs(a.d) < 60) y = lerp(Math.min(y, LOW), y, Math.max(smoothstep(5, 14, Math.abs(pass.d)), smoothstep(24, 60, Math.abs(a.d))));
    if (a.past || hole || Math.abs(a.d) > 34) return y; const top = lerp(y, TOP, up), out = Math.abs(a.d) - HALF;
    const h = nearestIn(route, x, z, 41084 - off, 41292 - off), s = h ? h.s + off : 0, by = !!h && s > WALL.from && s < WALL.to - 4 && h.lateral > -BACK && h.lateral < 0; if (by) return Math.min(y, h.y - 0.14); // 옹벽 뒤 땅은 벽 두께만큼 물려, 굵은 땅 조각이 벽 앞으로 나오지 않게 한다. 빈 곳은 옹벽 위의 갓길판이 덮는다
    if (out <= 0) return Math.max(y, top); if (a.d < 0) return Math.max(y, Math.min(top, TOP - out / 1.8));
    if (!h || h.lateral > WALL.lat - 0.1 || a.x < 18222) return h && h.lateral <= -2.4 ? Math.max(y, Math.min(top, TOP - out / 1.5, h.y - 0.14 + Math.max(0, -h.lateral - 4.4) * 1.5)) : y; // 비탈 밑은 길 끝에서 3m 물린다. 굵은 땅 조각이 길 위로 올라오지 않게 한다
    const slope = Math.max(y, Math.min(TOP, h.y - 0.14 + Math.max(0, -h.lateral - 4.4) * 1.2, TOP + 1)), wall = TOP - 0.12;
    return lerp(slope, Math.max(y, wall), smoothstep(WALL.from - 1, WALL.from + 1, s));
  };
}

/** 173번 앞의 골목과 어린나무 밭: 고도 자료가 철길 상판과 나무를 땅으로 잡아 8~12m 솟아 있다. 참고 자료(2025년 4월)대로 찻길 높이로 고르고, 철길 쪽으로 100m 에 2m 만 오른다(어림) */
const ALLEY: Pt[] = [[25647.8, -32321.5], [25712.8, -32314.0], [25792.8, -32309.0], [25792.8, -32264.0], [25747.8, -32266.5], [25720.2, -32245.2], [25709.0, -32245.2], [25692.8, -32262], [25650, -32280], [25596, -32293], [25596, -32326]];
export function alleyGround(route: Route, off: number): ((x: number, z: number, y: number) => number) | null {
  if (50436 < off || 50436 > off + route.length) return null; const base = route.at(50440 - off).y + 0.5;
  return (x, z, y) => {
    if (x < 25585 || x > 25805 || z < -32335 || z > -32230) return y; let on = false, d = 1e9;
    for (let i = 0, j = ALLEY.length - 1; i < ALLEY.length; j = i++) { const [ax, az] = ALLEY[j], [bx, bz] = ALLEY[i], u = bx - ax, v = bz - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - ax - u * t, z - az - v * t)); if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) on = !on; }
    return on || d < 9 ? lerp(base + Math.max(0, z + 32314) * 0.02, y, on ? 0 : smoothstep(0, 9, d)) : y;
  };
}

const done = new WeakSet<object>();
/** 달전교 끝을 네거리 앞에서 끊고, 회전교차로가 생기기 전의 지도 찻길은 고리 밖까지만 남긴다 */
export function turnRoads(data: SectionData, off: number, length: number) {
  const v = data.vector; if (done.has(v)) return; done.add(v); crossSpots(data);
  for (const r of v.roads) if (r.n === '달전교' && r.b) for (let i = 0; i < r.p.length; i += 2) if (Math.hypot(r.p[i] - 17463, r.p[i + 1] + 30861) < 3) { r.p[i] = 17456; r.p[i + 1] = -30869.6; }
  // 173번 앞: 지도가 20m 짜리 다리로 적은 도랑 위 찻길 두 토막. 참고 자료에는 다리가 없고 길이 이어진다
  for (const r of v.roads) if (r.b && [[25708, -32318], [25725, -32266]].some(([x, z]) => Math.hypot(r.p[0] - x, r.p[1] - z) < 2)) r.b = 0;
  if (41300 < off || 40840 > off + length) return;
  const near = (r: RoadData, x: number, z: number) => r.p.some((_, i) => i % 2 === 0 && Math.hypot(r.p[i] - x, r.p[i + 1] - z) < 2);
  v.roads = v.roads.flatMap((r) => {
    if (r.k === 'primary_link' && (near(r, 18227, -31558) || near(r, 18219, -31578))) return []; if (r.k === 'service' && near(r, 18208, -31538) && near(r, 18227, -31558)) return [];
    if (r.b || !r.p.some((_, i) => i % 2 === 0 && Math.hypot(r.p[i] - RING[0], r.p[i + 1] - RING[1]) < 40)) return [r];
    const pts: Pt[] = []; for (let i = 0; i < r.p.length; i += 2) { const q: Pt = [r.p[i], r.p[i + 1]], a = pts[pts.length - 1]; if (a) { const n = Math.floor(Math.hypot(q[0] - a[0], q[1] - a[1]) / 3); for (let k = 1; k < n; k++) pts.push([a[0] + ((q[0] - a[0]) * k) / n, a[1] + ((q[1] - a[1]) * k) / n]); } pts.push(q); }
    const runs: Pt[][] = [[]]; for (const p of pts) if (Math.hypot(p[0] - RING[0], p[1] - RING[1]) < 12.5) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
    return runs.filter((q) => q.length > 1).map((q) => ({ ...r, p: q.flat() }));
  });
}

/** 고친 되돌이 경사로 둘레의 시설: 농로, 바위, 말뚝, 옛 찻길 다리, 칠한 옹벽, 회전교차로. 이름과 간판의 글은 옮기지 않는다 */
export function buildTurns({ has, V, put, bar, mesh }: SpotKit, ground: (x: number, z: number) => number) {
  const paint = (k = 0.8) => weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), k);
  const speck = (base: string, seed: number, order = 0) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3 - order, polygonOffsetUnits: -6 - order * 4, map: canvasTexture(512, 512, (g) => { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? `rgba(30,24,20,${r() * 0.16})` : `rgba(255,248,236,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } }) }), 1.1);
  /** 땅을 따라 까는 다각형 */
  const slab = (pts: Pt[], m: THREE.Material, up: number, k: number) => {
    const v2 = pts.map(([x, z]) => new THREE.Vector2(x, z)), pos: number[] = [], uv: number[] = [];
    const cut = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => {
      const d = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], i = d.indexOf(Math.max(...d)); if (d[i] > 2.4) { const [p, q, o] = [[a, b, c], [b, c, a], [c, a, b]][i], h = p.clone().add(q).multiplyScalar(0.5); cut(p, h, o); cut(h, q, o); return; }
      const flip = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; for (const p of flip ? [a, c, b] : [a, b, c]) { pos.push(p.x, ground(p.x, p.y) + up, p.y); uv.push(p.x / k, p.y / k); }
    };
    for (const t of THREE.ShapeUtils.triangulateShape(v2, [])) cut(v2[t[0]], v2[t[1]], v2[t[2]]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); mesh(g, m).userData.floor = true;
  };
  const ribbon = (q: Pt[], w: number): Pt[] => { const e = (k: number) => q.map(([x, z], i): Pt => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / L) * k, z + ((b[0] - a[0]) / L) * k]; }); return [...e(w / 2), ...e(-w / 2).reverse()]; };

  // ---- 철길 다리 밑 둥근 광장: 가운데 화분을 오른쪽으로 돈다. 화분의 높이와 나무는 어림이다 ----
  if (has(82)) {
    const x = 201, z = -1733, y = ground(x, z), r = rng(82), red = speck('#8d4f42', 42, 1), g: THREE.BufferGeometry[] = [tint(new THREE.CylinderGeometry(2.2, 2.25, 0.5, 32), '#8b867c', T(x, y + 0.2, z)), tint(new THREE.CylinderGeometry(1.9, 1.9, 0.5, 28), '#5b4a38', T(x, y + 0.25, z))];
    slab([[193, -1739.5], [201, -1741.5], [207.5, -1737], [211, -1729], [207, -1724], [199, -1725], [193, -1731]], red, 0.05, 2.4); slab(ribbon([[195, -1735.5], [180, -1744], [165, -1750.5], [152, -1756]], 3), red, 0.05, 2.4);
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, k = Math.sqrt(r()) * 1.5, q = 0.3 + r() * 0.28; g.push(tint(new THREE.IcosahedronGeometry(q, 1), ['#4c6630', '#5a7438', '#3f5a2a'][i % 3], T(x + Math.cos(a) * k, y + 0.6 + q * 0.3, z + Math.sin(a) * k))); }
    mesh(merge(g), paint(1), true);
  }
  // ---- 173번 골목이 철길 밑을 지나는 자리: 짙은 돌로 쌓은 축대와 네모난 콘크리트 통로(2025년 4월 참고 자료. 폭과 높이는 화소로 잰 어림) ----
  if (has(50440)) {
    const [x, z] = [25714.6, -32249], y = Math.min(ground(x, z - 8), ground(x, z + 8)), m = T(x, y, z, -0.45), stone = weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map: canvasTexture(512, 512, (g) => {
      const r = rng(173); g.fillStyle = '#3d3b36'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const o = (j % 2) * 51 + r() * 8, k = 74 + r() * 34; g.fillStyle = `rgb(${k + 2},${k + 4},${k - 4})`; g.beginPath(); g.roundRect(i * 102 + o + 3, j * 64 + 3, 96, 58, 9); g.fill(); for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,40,34' : '170,166,150'},0.14)`; g.fillRect(i * 102 + o + 5 + r() * 86, j * 64 + 5 + r() * 48, 2 + r() * 9, 2 + r() * 6); } } }, true) }), 0.8);
    const block = (w: number, h: number, d: number, px: number, py: number) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u: number[] = []; for (let i = 0; i < p.count; i++) { const [X, Y, Z] = [p.getX(i) + px, p.getY(i) + py, p.getZ(i)]; u.push((Math.abs(n.getX(i)) > 0.5 ? Z : X) / 5.5, (Math.abs(n.getY(i)) > 0.5 ? Z : Y) / 5.5); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.translate(px, py, 0); return g.applyMatrix4(m); };
    for (const g of [block(9, 9.5, 10, -7.6, 3.25), block(11, 9.5, 10, 8.6, 3.25), block(6.4, 3.1, 10, 0, 6.45)]) mesh(g, stone, true);
    const pale = '#a7a398', g = [-3, 3].map((q) => box(0.5, 6.6, 10.5, pale, T(q, 1.6, 0))); g.push(box(6.5, 0.6, 10.5, pale, T(0, 4.95, 0)), box(26.4, 0.45, 10.6, '#8f8c82', T(0.5, 8.2, 0)));
    mesh(merge(g.map((q) => q.applyMatrix4(m))), paint(1), true);
  }
  // ---- 강촌교 북쪽 어귀의 네거리(187번, 2025년 4월 참고 자료) ----
  if (has(54610)) {
    // 다리 보도와 모퉁이의 회색 판석 무늬 바닥
    const tile = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14, map: canvasTexture(512, 512, (g) => { const r = rng(187), n = 8, c = 512 / n, p = Array.from({ length: n * n }, () => [(r() - 0.5) * 0.7, (r() - 0.5) * 0.7]), at = (i: number, j: number) => { const q = p[((j + n) % n) * n + ((i + n) % n)]; return [(i + 0.5 + q[0]) * c, (j + 0.5 + q[1]) * c]; }; g.fillStyle = '#7f8489'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#c3c6c6'; g.lineWidth = 7; for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const [x, y] = at(i, j); for (const [u, v] of (i + j) % 2 ? [at(i + 1, j), at(i, j + 1)] : [at(i, j + 1)]) { g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); } } }) }), 0.9);
    const pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= 14; i++) { const s = 54580 + i * 1.8; for (const l of [-1.05, 0.98]) { const p = V(s, l, 0.018); pos.push(p.x, p.y, p.z); uv.push(p.x / 3.2, p.z / 3.2); } if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((_, i) => idx[i - (i % 3) + 2 - (i % 3)])); g.computeVertexNormals(); } mesh(g, tile).userData.floor = true; }
    slab([[28602.6, -31113.6], [28604.8, -31114], [28608, -31114.6], [28608.4, -31108.6], [28603.8, -31108.6]], speck('#7c766b', 188), 0.05, 3);
    { const a = V(54590, 0, 0), b = V(54600, 0, 0), u = (b.x - a.x) / 10, v = (b.z - a.z) / 10, at = (l: number): Pt => [b.x + u * 5.5 - v * l, b.z + v * 5.5 + u * l]; buildCross({ mesh, slab, ribbon, paint, speck, ground, mouth: [at(-1.3), at(-10.4)] }); }
    // 길가 매표소 꼴의 작은 매점: 흰 널벽, 짙은 붉은 지붕, 초록 차양
    const y = ground(28609, -31113), m = T(28611.9, y, -31111, -0.12), L = 6.4, W = 2.5, wall = '#d5d6d1', g: THREE.BufferGeometry[] = [box(L, 2.4, W, wall, T(0, 1.2, 0)), box(L - 0.4, 0.9, 0.05, '#4a5459', T(0, 1.55, -W / 2 - 0.01)), box(0.05, 0.9, 1.5, '#4a5459', T(-L / 2 - 0.01, 1.55, 0)), box(L + 0.1, 0.06, 0.7, '#3d8c78', T(0, 2.12, -W / 2 - 0.32, 0, 0.4)), box(0.7, 0.06, W + 0.1, '#3d8c78', T(-L / 2 - 0.32, 2.12, 0, 0, 0, 0.4))];
    for (let i = 0; i < 9; i++) g.push(box(L + 0.03, 0.02, W + 0.03, '#b4b6b2', T(0, 0.2 + i * 0.25, 0))); for (const e of [-1, 1]) { const a = Math.atan2(0.75, W / 2 + 0.5); g.push(box(L + 0.9, 0.1, 1.95, '#4d2c2a', T(0, 2.68, e * 0.86, 0, e * a))); }
    mesh(merge(g.map((q) => q.applyMatrix4(m))), paint(0.9), true);
    const w: THREE.BufferGeometry[] = [], P = (x: number, z: number, q: THREE.BufferGeometry[], ry = 0) => { const o = T(x, ground(x, z), z, ry); for (const k of q) w.push(k.applyMatrix4(o)); };
    // 보행 신호등과 잎사귀 달린 둥근 가로등이 함께 선 기둥
    P(28605, -31112.4, [cyl(0.075, 0.09, 5.2, 12, '#8e9493', T(0, 2.6, 0)), box(0.36, 0.72, 0.22, '#17191a', T(-0.3, 2.35, -0.12)), box(0.36, 0.36, 0.22, '#17191a', T(-0.3, 3.05, -0.12)), box(0.36, 0.36, 0.22, '#17191a', T(-0.3, 3.45, -0.12)), box(0.16, 0.2, 0.02, '#c23a2c', T(-0.3, 2.52, -0.24)), box(0.5, 0.04, 0.04, '#8e9493', T(-0.28, 4.9, 0)), tint(new THREE.SphereGeometry(0.2, 14, 10), '#dfddd2', T(-0.58, 4.68, 0)), ...[-1, 1].map((e) => tint(new THREE.SphereGeometry(0.42, 12, 6), '#2f5a44', T(e * 0.42, 5.18, 0, 0, 0, -e * 0.35, 1, 0.09, 0.32)))]);
    // 글을 비운 흰 안내판, 노란 모래함, 낮은 돌기둥, 붉은 유도봉
    P(28604.7, -31110.4, [cyl(0.05, 0.05, 3.1, 10, '#9a9f9f', T(0, 1.5, 0)), box(2.1, 0.95, 0.06, '#d3d5d3', T(0, 2.6, -0.06)), box(2.16, 1.01, 0.04, '#a9adac', T(0, 2.6, -0.03))], 0.5);
    P(28606.4, -31111.6, [box(0.85, 0.6, 0.6, '#d0a21c', T(0, 0.35, 0)), box(0.92, 0.18, 0.68, '#dcae26', T(0, 0.74, 0))], 0.3);
    mesh(merge(w), paint(0.7), true);
    for (const s of [54613, 54615.4, 54618, 54621, 54624]) put(s, 1.62, [cyl(0.13, 0.15, 0.42, 12, '#a5a197', T(0, 0.2, 0))]);
    for (const [s, l] of [[54606.5, -1.5], [54609, -1.65], [54611.4, -1.6], [54613.4, -1.6], [54615.4, -1.6]]) put(s, l, [cyl(0.045, 0.055, 0.75, 10, s < 54610 ? '#c5402f' : '#2a3350', T(0, 0.38, 0)), cyl(0.05, 0.05, 0.07, 10, '#dddcd6', T(0, 0.6, 0)), cyl(0.05, 0.05, 0.07, 10, '#dddcd6', T(0, 0.42, 0)), cyl(0.13, 0.14, 0.05, 12, '#8d3428', T(0, 0.02, 0))]);
  }
  // ---- 구운교 끝(16.3~16.56km) ----
  if (has(16550)) {
    const lane = speck('#b3ada0', 161); slab(ribbon([[5836.8, -15450.2], [5828, -15453], [5818, -15457], [5807, -15462]], 2.8), lane, 0.05, 3);
    slab(ribbon([[5841.4, -15449], [5850, -15448], [5870, -15446.6], [5890, -15446], [5925, -15441.5], [5960, -15437]], 2.6), lane, 0.05, 3);
    for (const l of [-1.45, 0, 1.45]) put(16548.5, l, [cyl(0.075, 0.075, 0.85, 12, '#d8d9d4', T(0, 0.42, 0)), cyl(0.079, 0.079, 0.14, 12, '#b8473a', T(0, 0.62, 0))], 0, V(16548.5, l, 0).y);
  }
  if (has(16490)) { // 둘째 갈래 오른쪽 비탈의 흰 바위
    const r = rng(1649); for (let i = 0; i < 26; i++) { const s = 16446 + i * 3.4 + r() * 1.6, l = 2.7 + r() * 1.7, k = 0.35 + r() * 0.35, g = new THREE.DodecahedronGeometry(k, 0); g.scale(1.25, 0.8, 1); put(s, l, [tint(g, ['#c9c6bc', '#b8b4a9', '#d3d1c8'][i % 3], T(0, k * 0.35, 0, r() * 6))], 0, V(s, l, 0, true).y); }
  }
  if (has(16424)) put(16424, -3.6, [box(0.42, 0.07, 1.7, '#7a6247', T(0, 0.44, 0)), ...[-0.62, 0.62].map((z) => box(0.36, 0.42, 0.09, '#54575a', T(0, 0.21, z)))], 0, V(16424, -3.6, 0, true).y);

  // ---- 보행 다리 옆의 옛 찻길 다리(32.3km) ----
  if (has(32315)) {
    const a: Pt = [13387.5, -26175.5], b: Pt = [13353.5, -26195.5], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), y = Math.max(ground(...a), ground(...b)) + 0.1, m = T((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, ry), g: THREE.BufferGeometry[] = [box(4.6, 0.55, L + 1, '#a9a59b', T(0, -0.25, 0))];
    for (const e of [-1, 1]) { g.push(box(0.3, 0.3, L, '#b5b1a6', T(e * 2.25, 0.12, 0)), box(0.06, 0.24, L, '#c8a53a', T(e * 2.2, 0.8, 0))); for (let i = 0; i <= 14; i++) g.push(box(0.1, 0.8, 0.1, '#c8a53a', T(e * 2.25, 0.5, -L / 2 + (L * i) / 14))); }
    g.push(box(4.4, 5, 0.9, '#9b978d', T(0, -2.9, 0))); mesh(merge(g.map((q) => q.applyMatrix4(m))), paint(1.1), true);
    slab(ribbon(YARD, 3.6), speck('#aaa598', 323), 0.05, 3);
    for (const [s, l] of [[32293, 2], [32337.5, -2]]) put(s, l, [cyl(0.035, 0.035, 2.5, 10, '#a9aeb0', T(0, 1.25, 0)), tint(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24).rotateX(Math.PI / 2), '#2c5aa8', T(0, 2.3, 0.04 * Math.sign(-l)))], 0, V(s, l, 0, true).y);
  }

  // ---- 가평2교 앞 옹벽과 가드레일(2024년 1월 참고 자료의 하늘색·초록 칠) ----
  if (has(41190)) {
    const list: THREE.BufferGeometry[] = [], r = rng(4119), at = (s: number, y: number, l = WALL.lat) => { const p = V(s, l, 0); p.y = y; return p; };
    for (let s = WALL.from; s < WALL.to; s += 4) {
      const e = Math.min(WALL.to, s + 4), a = V(s, WALL.lat, 0), b = V(e, WALL.lat, 0), lo = Math.min(a.y, b.y) - 0.5, L = Math.hypot(b.x - a.x, b.z - a.z) + 0.03, ry = Math.atan2(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, mid = TOP - 0.75;
      if (mid > lo) list.push(box(0.26, mid - lo, L, ['#4f9fc6', '#549fc3', '#4b99c0'][Math.floor(r() * 3)], T(x, (mid + lo) / 2, z, ry))); list.push(box(0.34, 0.95, L, r() < 0.2 ? '#8aa86b' : '#63a487', T(x, TOP - 0.3, z, ry)));
      if (s < WALL.to - 6) list.push(box(BACK - 1.9, 0.16, L, '#a3a197', T(x, TOP - 0.13, z, ry).multiply(T((BACK - 2) / 2, 0, 0))));
      bar(s, 'silver', 'bar', at(s, TOP + 0.1), at(s, TOP + 0.95), 0.16); bar(s, 'silver', 'tube', at(s, TOP + 0.95), at(e, TOP + 0.95), 0.12); for (const h of [0.42, 0.68]) bar(s, 'silver', 'bar', at(s, TOP + h, WALL.lat + 0.1), at(e, TOP + h, WALL.lat + 0.1), 0.05, 0.17);
    }
    { /* 옹벽 처음 끝의 옆벽: 앞바닥 판과 비탈 사이 빈 데를 막는다. 참고 자료에서는 풀에 가려 어림이다 */ const a = V(WALL.from, WALL.lat, 0), b = V(WALL.from + 1, WALL.lat, 0), ry = Math.atan2(b.x - a.x, b.z - a.z), H = TOP - 0.1 - a.y + 0.6; list.push(box(BACK - 1.9, H, 0.3, '#a3a197', T(a.x, a.y - 0.6 + H / 2, a.z, ry).multiply(T((BACK - 2) / 2, 0, 0.14)))); }
    mesh(merge(list), paint(1.4), true);
  }
  // 가평2교 밑 네거리의 찻길 바닥
  if (has(40880)) slab([[18370, -31634.5], [18408, -31639], [18423, -31651], [18426, -31663], [18438, -31663], [18441, -31630], [18459, -31612], [18471, -31601.5], [18466, -31598], [18443, -31603], [18432, -31609], [18423, -31621], [18411, -31628.5], [18393, -31627], [18372, -31621]], speck('#66676a', 408), 0.03, 4);
  // ---- 가평2교 서쪽 회전교차로 ----
  if (has(41078)) {
    const C = (r: number, n = 56): Pt[] => Array.from({ length: n }, (_, i) => [RING[0] + Math.cos((i / n) * Math.PI * 2) * r, RING[1] + Math.sin((i / n) * Math.PI * 2) * r]);
    slab(C(14), speck('#5d5e61', 411), 0.04, 5); slab(C(7.6), speck('#a5a29a', 412, 2), 0.09, 3); slab(C(5.6), speck('#65793f', 413, 4), 0.16, 3);
    slab(ribbon([[18212.5, -31589], [18216.5, -31580.5], [18223.5, -31574], [18231, -31571.6]], 2.6), speck('#8d4f42', 42, 4), 0.09, 2.4);
    const white = weathered(new THREE.MeshStandardMaterial({ color: '#c9c8c2', roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }), 1.3);
    for (let i = 0; i < 22; i++) { const p = (k: number, t: number): Pt => [RING[0] + Math.cos(t) * k, RING[1] + Math.sin(t) * k], a = (i / 22) * 2 * Math.PI, b = a + 0.13; slab([p(13.6, a), p(13.6, b), p(13.75, b), p(13.75, a)], white, 0.05, 1); }
    // 굴의 날개벽과 상판 앞면
    mesh(merge([[18199.5, -31577.5], [18222.5, -31586.5]].map(([x, z]) => box(1, 6.6, 21, '#9a9890', T(x + (x < 18210 ? -2 : 2), 57, z - 5, 0.36)))), paint(1.2), true);
  }
}
