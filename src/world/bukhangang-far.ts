import * as THREE from 'three';
import { lerp } from '../core/math';
import type { Route } from '../core/route';
import type { SpotKit } from './bukhangang-spots';
import { box, merge, T } from './geo';

/** 길에서 떨어져 보이는 두 자리: 70.2~70.4km 왼쪽의 검은 차광막 밭과 집, 의암댐 아래 강 건너편의 발전소와 옹벽.
 *  자리와 바닥꼴은 2026년 12월에 본 참고 자료에서 쟀고, 발전소와 벽의 생김새는 202번 참고 자료에 맞췄다. 높이와 집의 벽 색은 어림이다 */
type Quad = [number, number, number, number, number, number, number, number];
/** 차광막 한 채의 네 귀(x, z). 용마루는 첫 변의 가운데에서 셋째 변의 가운데로 간다 */
const NETS: ['net' | 'blue', ...Quad][] = [
  ['net', 35251.7, -41562.2, 35267.6, -41556.3, 35255.6, -41531.1, 35240.9, -41538.0],
  ['net', 35283.8, -41574.6, 35296.5, -41570.2, 35287.1, -41549.1, 35274.5, -41557.2],
  ['net', 35263.3, -41542.3, 35267.6, -41554.7, 35288.1, -41544.2, 35284.4, -41531.1],
  ['net', 35254.6, -41525.5, 35261.1, -41538.6, 35280.4, -41528.6, 35277.0, -41513.7],
  ['net', 35239.1, -41535.5, 35254.0, -41529.9, 35245.9, -41506.3, 35232.2, -41512.5],
  ['net', 35257.7, -41519.9, 35270.7, -41512.5, 35259.6, -41492.0, 35246.5, -41497.6],
  ['net', 35287.6, -41527.4, 35291.6, -41525.5, 35285.4, -41515.0, 35281.7, -41517.5],
  ['net', 35202.4, -41577.1, 35204.9, -41589.5, 35228.5, -41577.7, 35224.2, -41565.3],
  ['net', 35217.9, -41591.4, 35219.2, -41600.7, 35238.4, -41593.2, 35234.1, -41584.5],
  ['blue', 35193.1, -41562.8, 35199.3, -41572.7, 35221.1, -41563.4, 35215.5, -41549.8],
  ['net', 35186.4, -41547.5, 35190.7, -41559.3, 35212.5, -41546.9, 35207.5, -41535.1],
  ['net', 35165.3, -41617.1, 35175.8, -41615.2, 35172.7, -41593.5, 35158.4, -41596.6],
  ['net', 35200.1, -41609.0, 35208.1, -41603.4, 35196.3, -41580.4, 35186.4, -41585.4],
  ['net', 35172.7, -41562.4, 35185.8, -41557.5, 35177.7, -41537.0, 35165.3, -41543.2],
  ['net', 35185.0, -41525.5, 35188.8, -41540.4, 35206.1, -41530.5, 35200.6, -41519.9],
  ['net', 35183.8, -41512.5, 35186.3, -41524.3, 35200.6, -41516.8, 35196.2, -41506.3],
];
/** [지붕 색, 벽 높이, 지붕 높이, 네 귀] */
const HOUSES: [string, number, number, ...Quad][] = [
  ['#5d8fc9', 3, 1.6, 35274.5, -41600.7, 35289.1, -41591.6, 35282.9, -41583.7, 35272.2, -41591.4],
  ['#4f86c4', 2.8, 1.2, 35268.5, -41594.8, 35274.0, -41592.6, 35275.7, -41581.2, 35263.3, -41586.4],
  ['#8fb0cc', 2.6, 0.2, 35270.7, -41497.6, 35275.7, -41498.8, 35276.6, -41493.2, 35269.5, -41490.1],
  ['#5b93bd', 2.6, 0.4, 35162.8, -41593.5, 35173.0, -41593.5, 35172.5, -41588.9, 35164.0, -41588.9],
  ['#5b9cc4', 2.8, 0.5, 35180.2, -41590.6, 35186.6, -41585.4, 35182.4, -41579.7, 35177.1, -41584.2],
  ['#d9dcda', 3, 0.4, 35170.2, -41581.7, 35177.2, -41579.2, 35174.2, -41571.7, 35167.1, -41574.2],
  ['#5a5653', 3.2, 1.4, 35189.5, -41581.7, 35200.7, -41576.7, 35187.6, -41558.7, 35180.2, -41562.4],
  ['#b9bfc1', 1.2, 1.4, 35222.9, -41528.0, 35227.3, -41527.8, 35221.7, -41505.7, 35216.7, -41506.9],
  ['#b9bfc1', 1.2, 1.4, 35227.6, -41527.8, 35232.2, -41527.4, 35226.3, -41504.4, 35221.8, -41505.7],
];
/** 강 건너 물가의 콘크리트 비탈 옹벽: [z, 물가 x, 안쪽 x, 윗선 높이]. 댐 쪽에서 하류로. 윗선은 땅 자료의 높이에 맞춘 어림 */
const REVET: [number, number, number, number][] = [
  [-33046, 32438, 32452, 73], [-33036, 32438, 32452, 73], [-33010, 32438, 32451, 73], [-32984, 32430, 32446, 72.6], [-32976, 32426, 32443, 72.4], [-32950, 32419, 32441, 71.6], [-32924, 32414, 32440, 71], [-32880, 32415, 32440, 69.8], [-32844, 32416, 32440, 67.4], [-32800, 32415, 32442, 66.8], [-32773, 32411, 32442, 66.4], [-32760, 32407, 32432, 63.4], [-32700, 32404, 32431, 63], [-32649, 32402, 32429, 63], [-32600, 32399, 32422, 63], [-32569, 32397, 32417, 63], [-32562, 32396, 32416, 63], [-32540, 32391, 32415, 64], [-32500, 32384, 32410, 65], [-32453, 32378, 32407, 66],
];
const WL = 53;
const revet = (z: number) => { if (z < REVET[0][0] || z > REVET[REVET.length - 1][0]) return null; const i = Math.max(1, REVET.findIndex((q) => q[0] >= z)), p = REVET[i - 1], q = REVET[i], u = (z - p[0]) / (q[0] - p[0]); return { a: lerp(p[1], q[1], u), b: lerp(p[2], q[2], u), top: lerp(p[3], q[3], u) }; };
const rise = (f: number, top: number) => lerp(WL + 0.2, top, Math.min(1, f * 1.12));
/** 옹벽 밑으로 땅을 깎는다. 강 건너는 땅 그물이 굵어 넉넉히 낮춘다 */
export function farGround(route: Route) {
  if (!route.nearest(32158, -32900, 60)) return null;
  return (x: number, z: number, y: number) => {
    // 댐 몸체와 발전소 밑: 굵은 땅 그물이 콘크리트 앞으로 세모나게 비어져 나오지 않게 물 밑으로 낮춘다
    const v = -33077 - 0.0514 * (x - 32163) - z; if (x > 32176 && x < 32446 && v > -14 && v < 26) y = Math.min(y, WL - 3);
    if (x < 32370 || x > 32475) return y; const r = revet(z); if (!r) return y;
    if (x < r.a) return Math.min(y, WL - Math.min(4, (r.a - x) * 0.5 + 3)); if (x < r.b) return Math.min(y, rise((x - r.a) / (r.b - r.a), r.top) - 1.4 - 3 * (1 - (x - r.a) / (r.b - r.a)) + Math.max(0, x - r.b + 2) * 0.6);
    return Math.min(y, r.top - 0.2 + (x - r.b) * 0.75);
  };
}
/** 풀과 나무, 숲 면을 비울 자리 */
export const FAR_CLEAR: number[][] = [...NETS.map(([, ...q]) => q as number[]), ...HOUSES.map(([, , , ...q]) => q as number[]), ...REVET.slice(1).map(([z, a, b], i) => { const [y, c, d] = REVET[i]; return [c - 3, y, d + 1, y, b + 1, z, a - 3, z]; }), [32386, -33090, 32508, -33090, 32508, -33052, 32454, -33036, 32386, -33036]];

const jitter = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };
const quads = () => { const pos: number[] = [], col: number[] = [], c = new THREE.Color(); return {
  /** 네 점을 돌아가며 준다 */
  add(a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3, color: string, k = 1) { c.set(color).multiplyScalar(k); for (const v of [a, b, d, a, d, e]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } },
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; },
}; };

export function buildFar({ has, mesh }: SpotKit, ground: (x: number, z: number) => number) {
  const mat = (roughness: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });
  if (has(70380)) {
    const g = quads(), wood: THREE.BufferGeometry[] = [], P = (q: number[], i: number, h: number) => new THREE.Vector3(q[i * 2], ground(q[i * 2], q[i * 2 + 1]) + h, q[i * 2 + 1]);
    // 차광막: 3m 마다 말뚝을 세우고 막을 두 물매로 덮었다. 옆은 늘어뜨린 막
    NETS.forEach(([tone, ...q], n) => {
      const small = n === 6, eave = small ? 1.7 : 2, top = small ? 2.5 : 4.1, a = P(q, 0, 0), b = P(q, 1, 0), c = P(q, 2, 0), d = P(q, 3, 0), L = Math.max(1, Math.round(a.distanceTo(d) / 3)), net = '#1d2125', roof = tone === 'blue' ? '#33548f' : '#23282d';
      const at = (u: number, v: number, h: number) => a.clone().lerp(d, u).lerp(b.clone().lerp(c, u), v).setY(Math.max(lerp(lerp(a.y, d.y, u), lerp(b.y, c.y, u), v), a.y - 1) + h), sag = (i: number) => 0.06 * Math.sin(i * 1.9 + n);
      for (let i = 0; i < L; i++) { const u = i / L, w = (i + 1) / L, k = 0.85 + 0.35 * jitter(n * 13 + i, 3);
        for (const [v0, v1, h0, h1] of [[-0.03, 0.5, eave, top], [1.03, 0.5, eave, top]]) { const m = lerp(v0, v1, 0.06); g.add(at(u, v0, h0), at(w, v0, h0), at(w, m, h0 + 0.12), at(u, m, h0 + 0.12), '#0d0f11'); g.add(at(u, m, h0 + 0.12), at(w, m, h0 + 0.12), at(w, v1, h1 + sag(i + 1)), at(u, v1, h1 + sag(i)), roof, k); g.add(at(u, v0, 0), at(w, v0, 0), at(w, v0, h0), at(u, v0, h0), net, k); }
        for (const v of [0, 1]) wood.push(box(0.07, eave, 0.07, '#5b5a50', T(at(u, v, 0).x, at(u, v, 0).y + eave / 2, at(u, v, 0).z)));
      }
      for (const u of [0, 1]) { g.add(at(u, 0, 0), at(u, 1, 0), at(u, 1, eave), at(u, 0, eave), net, 0.9); g.add(at(u, 0, eave), at(u, 1, eave), at(u, 0.5, top), at(u, 0.5, top), net, 1.1); }
    });
    // 집: 파란 양철 지붕, 창고, 비닐집
    const h = quads(); for (const [color, wall, rise, ...q] of HOUSES) {
      const y = Math.max(...[0, 1, 2, 3].map((i) => P(q, i, 0).y)), v = [0, 1, 2, 3].map((i) => P(q, i, 0).setY(y)), m = v[0].clone().add(v[2]).multiplyScalar(0.5), up = (p: THREE.Vector3, k: number) => p.clone().setY(y + k), vinyl = color === '#b9bfc1', out = (p: THREE.Vector3) => p.clone().lerp(m, vinyl ? 0 : -0.06).setY(y + wall - (vinyl ? 0 : 0.1));
      v.forEach((p, i) => { const e = v[(i + 1) % 4]; h.add(up(p, -0.4), up(e, -0.4), up(e, wall), up(p, wall), vinyl ? color : '#c9c4b6', 0.95); });
      // 긴 쪽으로 용마루
      const s = v[0].distanceTo(v[1]) > v[1].distanceTo(v[2]) ? 1 : 0, w = [0, 1, 2, 3].map((i) => out(v[(i + s) % 4])), hip = vinyl ? 0 : 0.22, A = w[0].clone().lerp(w[1], 0.5), B = w[3].clone().lerp(w[2], 0.5), r0 = A.clone().lerp(B, hip).setY(y + wall + rise), r1 = B.clone().lerp(A, hip).setY(y + wall + rise);
      h.add(w[1], w[2], r1, r0, color); h.add(w[3], w[0], r0, r1, color, 0.93); h.add(w[0], w[1], r0, r0, color, 0.88); h.add(w[2], w[3], r1, r1, color, 0.88);
      if (!vinyl && wall >= 2.8) for (const i of [0, 1, 2, 3]) { const p = v[i], e = v[(i + 1) % 4], n = p.clone().add(e).multiplyScalar(0.5).sub(m).setY(0).normalize().multiplyScalar(0.03), f = (t: number, k: number) => p.clone().lerp(e, t).add(n).setY(y + k); if (p.distanceTo(e) > 4) h.add(f(0.35, 0.9), f(0.6, 0.9), f(0.6, 2.1), f(0.35, 2.1), '#4b5257'); }
    }
    mesh(g.done(), mat(0.92), true); mesh(h.done(), mat(0.75), true); mesh(merge(wood), mat(0.9));
  }
  if (has(59000)) {
    // 비탈 옹벽: 물속에서 안쪽 땅까지 한 물매. 6m 마다 이음매
    const g = quads(), ROWS = 6, row = (z: number) => { const { a, b, top } = revet(z)!, e = [new THREE.Vector3(a - 0.3, WL - 3, z)]; for (let k = 0; k <= ROWS; k++) e.push(new THREE.Vector3(lerp(a, b, k / ROWS), rise(k / ROWS, top), z)); e.push(new THREE.Vector3(b + 0.4, top - 0.9, z)); return e; };
    let last = row(REVET[0][0]); for (let z = REVET[0][0] + 6, i = 0; z <= REVET[REVET.length - 1][0]; z += 6, i++) { const next = row(z), white = z > -32772 && z < -32566; for (let k = 1; k < next.length; k++) g.add(last[k - 1], last[k], next[k], next[k - 1], white ? '#a5a297' : k === 1 ? '#6c6a62' : '#7b786f', (z < -32974 ? 1.2 : 0.88 + 0.2 * jitter(i, 7)) * (k === 2 ? 0.86 : 1)); last = next; }
    mesh(g.done(), mat(0.95), true);
    // 발전소(2025년 4월 참고 자료 59.14km 에서 오른쪽을 보고 방위로 자리를 풀었다): 길 높이의 민벽 콘크리트 덩어리 위에 낮은 옅은 건물, 세 층쯤의 흰 건물, 유리 계단실, 창이 난 낮은 건물. 하류로 뻗는 물길 벽은 길보다 6m 낮다
    const p: THREE.BufferGeometry[] = [], D = 73.4, b = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, c: string) => p.push(box(x1 - x0, y1 - y0, z1 - z0, c, T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
    b(32390, 32450, -33086, -33048, WL - 4, D - 1.2, '#74726c'); b(32389.6, 32450.4, -33086, -33045, D - 1.2, D, '#8d8b84'); b(32390, 32450, -33103, -33086, WL - 4, D, '#85827c'); b(32390, 32450, -33048, -33045.4, WL - 4, D - 7, '#76746e');
    for (let x = 32394; x < 32449; x += 6.4) b(x, x + 1.7, -33048, -33045.2, D - 7, D - 1.2, '#898780');
    for (let z = -33083, i = 0; z < -33047; z += 4.7, i++) { b(32389.94, 32390, z, z + 0.22, WL - 4, D - 1.2, '#5e5b53'); if (i % 2) b(32389.95, 32390, z + 1.4, z + 2.1, WL - 4, D - 1.2 - jitter(i, 5) * 6, '#77746a'); }
    const rail = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3); for (const h of [0.55, 1.1]) b(Math.min(x0, x1) - 0.03, Math.max(x0, x1) + 0.03, Math.min(z0, z1) - 0.03, Math.max(z0, z1) + 0.03, D + h - 0.03, D + h + 0.03, '#b9bdba'); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); b(x - 0.04, x + 0.04, z - 0.04, z + 0.04, D, D + 1.1, '#b9bdba'); } };
    rail(32390, -33086, 32390, -33046); rail(32390, -33046, 32438, -33046);
    /** 창: 서쪽(w)이나 남쪽(s) 벽에서 6cm 나온 테와 어두운 유리 */
    const pane = (face: 'w' | 's', at: number, a: number, w: number, y: number, h: number, glass = '#34444c', trim = '#e6e7e2') => { const q = (o: number, d: number, c: string) => (face === 'w' ? b(at - d, at, a - o, a + w + o, D + y - o, D + y + h + o, c) : b(a - o, a + w + o, at, at + d, D + y - o, D + y + h + o, c)); q(0.1, 0.05, trim); q(0, 0.09, glass); };
    // 낮은 옅은 건물: 넓고 평평한 회색 지붕
    b(32394, 32421, -33080, -33062, D, D + 5, '#c3beb2'); b(32393.7, 32421.3, -33080.3, -33061.7, D + 5, D + 5.5, '#9a9fa3'); b(32393.95, 32394, -33080, -33062, D + 3.7, D + 3.85, '#8d897e');
    pane('w', 32394, -33067.2, 2.6, 0, 3, '#7e8a8d'); pane('w', 32394, -33077, 1, 0, 2.1, '#6b7377');
    // 흰 건물: 층마다 가는 창 띠
    b(32411, 32424, -33065, -33053, D, D + 10.4, '#d3d3cc'); b(32410.7, 32424.3, -33065.3, -33052.7, D + 10.4, D + 11, '#bfc1bc'); for (const y of [6.2, 8.4]) { for (let z = -33063.8; z < -33055; z += 2.7) pane('w', 32411, z, 2, y, 0.9); for (let x = 32412.4; x < 32422; x += 2.6) pane('s', -33053, x, 1.8, y, 0.9); }
    // 유리 계단실
    b(32412, 32416.4, -33053, -33048.8, D, D + 8.6, '#4c5d63'); b(32411.8, 32416.6, -33053, -33048.6, D + 8.6, D + 8.9, '#c9cbc6'); for (const y of [2.6, 5.4]) b(32411.92, 32416.5, -33053, -33048.7, D + y, D + y + 0.22, '#d8dad5'); for (const z of [-33050.9, -33048.9]) b(32411.92, 32412, z - 0.08, z + 0.08, D, D + 8.6, '#d8dad5');
    // 창과 문이 난 낮은 건물
    b(32418, 32436, -33052, -33047.2, D, D + 3.7, '#dcdcd6'); b(32417.7, 32436.3, -33052.3, -33046.9, D + 3.7, D + 4, '#b7bab6'); pane('w', 32418, -33050.8, 2.4, 1.1, 1.4); for (const x of [32419.4, 32423, 32429.6, 32432.8]) pane('s', -33047.2, x, 2.1, 1.1, 1.3); pane('s', -33047.2, 32426.4, 1.5, 0, 2.3, '#59666b');
    // 뒤의 초록 지붕 둘
    for (const [x0, x1, z0, z1] of [[32439, 32448, -33085, -33075], [32424.6, 32430, -33062, -33056]]) { b(x0, x1, z0, z1, D, D + 3, '#cfcfc8'); b(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, D + 3, D + 3.25, '#5f8f72'); }
    // 물길 벽: 덧댄 옅은 판과 흰 띠, 끝의 점검 기둥. 덩어리와 닿는 데는 더 낮다
    b(32389.8, 32393.2, -33045.4, -33039, WL - 4, D - 11.4, '#706e68'); b(32389.8, 32393.2, -33039, -32998, WL - 4, D - 5.8, '#77756f'); b(32389.55, 32389.8, -33033, -33006, D - 13.4, D - 6, '#8d8c86'); b(32389.45, 32389.8, -33033.3, -33006, D - 13.8, D - 13.4, '#d5d8d4'); b(32389.45, 32389.8, -33033.4, -33033, D - 13.8, D - 6, '#d5d8d4'); b(32389.3, 32389.8, -33006.4, -33005.2, D - 13, D - 1.4, '#55544e'); b(32389.75, 32389.8, -33039, -33038.7, WL - 4, D - 5.8, '#5e5b53');
    // 길가 턱
    for (let z = -33036; z < -32982; z += 6) { const r = revet(z + 3)!; b(r.b - 0.3, r.b + 0.4, z, z + 6, r.top - 0.4, r.top + 1, '#8f8c84'); }
    // 뒤의 변전 철골
    for (let i = 0; i < 4; i++) { const x = 32460 + i * 7, y = ground(x, -33070); for (const z of [-33070, -33058]) b(x - 0.18, x + 0.18, z - 0.18, z + 0.18, y - 1, y + 10, '#c3c8c9'); b(x - 0.14, x + 0.14, -33070, -33058, y + 8.4, y + 8.8, '#c3c8c9'); if (i) for (const z of [-33070, -33058]) b(x - 7, x, z - 0.14, z + 0.14, y + 8.4, y + 8.8, '#c3c8c9'); }
    mesh(merge(p), mat(0.92), true);
  }
}
