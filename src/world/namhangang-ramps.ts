import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { box, cyl, merge, resample, sweep, T, type Station } from './geo';
import { weathered } from './weather';

/** 0.52~0.90km 머리 위의 제2팔당대교: 강을 건너는 파란 본교와, 경강로 양쪽으로 갈라져 내려오는 초록 램프 두 갈래.
 *  2026년 6월에 서쪽은 아직 난간벽이 없어 거푸집과 가는 임시 난간이 보이고, 동쪽은 찻길 다리 옆을 나란히 내려가 자갈을 채운 둑으로 땅에 닿는다.
 *  평면 자리는 최근 참고 자료에서 재고, 참고 자료 뒤에 이어진 가운데와 색, 기둥 꼴은 2026년 6월 참고 자료(경강로)를 따랐다. 상판 높이와 강 건너 쪽은 참고 자료에서 어림했다 */
type Line = [x: number, z: number, /** 상판 해발 */ y: number][];
const SOUTH: Line = [[-6086, -862, 36.5], [-6064, -886, 36.5], [-6046, -903, 36.5], [-6026, -914.5, 36.5], [-6003.8, -920.5, 36.4], [-5983.8, -923.8, 36.2], [-5966, -922.5, 35.9], [-5951, -919.5, 35.6], [-5933.8, -914.5, 35.1], [-5921, -908.8, 34.7], [-5893.8, -892.5, 33.7], [-5868.8, -876, 32.6], [-5845, -856, 31.3], [-5823.8, -841, 30], [-5793.8, -819.5, 27.5], [-5762, -798, 25.8], [-5740, -784, 25.2], [-5712, -770, 24.9], [-5664, -748.5, 24.8], [-5622, -730, 23.9], [-5592, -716, 23.3], [-5576, -710.5, 23], [-5558, -705.5, 22.8], [-5540, -702, 22.55]];
const NORTH: Line = [[-6093, -870, 36.5], [-6076, -893, 36.6], [-6057, -917, 36.7], [-6037, -937, 36.7], [-6016, -949, 36.7], [-5992.5, -956.5, 36.6], [-5971, -960, 36.4], [-5951, -961, 36.1], [-5931, -956.8, 36.2], [-5913.8, -948.8, 36], [-5893.8, -936, 35.7], [-5856, -909, 34.6], [-5838, -895, 33.2], [-5818.8, -880, 31.2], [-5803.8, -867.5, 29.7], [-5786, -853.5, 28.5], [-5768, -840, 27.6], [-5740, -820, 26.6], [-5710, -801.5, 25.6], [-5667, -779.5, 25], [-5639, -766.5, 24.3], [-5622, -759, 23.7]];
/** 본교 가운데 선: 램프가 만나는 자리에서 남서쪽 강 건너까지 */
const MAIN: Line = [[-6086, -869, 36.5], [-6190, -763.5, 37.5], [-6310, -641.8, 37], [-6440, -510, 34]];
/** 기둥 자리 [x, z]. 자전거길과 찻길을 비켜 선다 */
const LEGS: [Line, [number, number][]][] = [
  [SOUTH, [[-6046, -903], [-6004.5, -920.5], [-5933, -914], [-5884, -886], [-5845.5, -856.5], [-5806, -829.5], [-5772, -805], [-5736, -782], [-5700, -764.5]]],
  [NORTH, [[-6040, -934.5], [-5995, -956], [-5928, -956], [-5887, -931.5], [-5858.5, -910.5], [-5832, -890], [-5805, -868.5], [-5776, -846]]],
];
const paint = (c: string) => weathered(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0 }), 0.8);

export function buildRamps(field: TerrainField, g: THREE.Group) {
  const concrete = weathered(new THREE.MeshStandardMaterial({ color: '#bdb9ae', roughness: 0.88, metalness: 0 })), top = weathered(new THREE.MeshStandardMaterial({ color: '#b9b2a2', roughness: 0.95, metalness: 0 })), form = weathered(new THREE.MeshStandardMaterial({ color: '#6b5444', roughness: 0.95, metalness: 0 })), steel = new THREE.MeshStandardMaterial({ color: '#8b8d8c', roughness: 0.7, metalness: 0.2 }), green = paint('#25946a'), blue = paint('#2c62a4'), piers: THREE.BufferGeometry[] = [], caps: THREE.BufferGeometry[] = [];
  const add = (q: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); };
  const course = (l: Line): Station[] => {
    const c = new THREE.CatmullRomCurve3(l.map(([x, z, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), n = Math.round(c.getLength() / 4);
    let p = c.getSpacedPoints(n); for (let k = 0; k < 12; k++) p = p.map((v, i) => (i < 1 || i >= n ? v : v.clone().lerp(p[i - 1].clone().add(p[i + 1]).multiplyScalar(0.5), 0.5)));
    return resample(p.map((v) => [v.x, v.z] as [number, number]), 4).map((q, i, a) => ({ ...q, y: p[Math.min(n, Math.round((i / (a.length - 1)) * n))].y }));
  };
  /** 폭 w 의 바닥판과 그 밑의 상자 거더들. 거더는 until 번째 점까지, 그 뒤는 콘크리트 보. 콘크리트 난간벽은 walls 번째 점부터이고 그 앞은 거푸집과 임시 난간 */
  const deck = (p: Station[], w: number, boxes: number[], color: THREE.Material, until = p.length - 1, walls = p.length - 1) => {
    const k = w / 2, slab: [number, number][] = [[-k, 0], [k, 0], [k, -0.28], [-k, -0.28]], wall = (e: number): [number, number][] => [[e * k - 0.16, -0.3], [e * k - 0.16, 0.95], [e * k + 0.16, 0.95], [e * k + 0.16, -0.3]];
    if (walls < p.length - 1) { add(sweep(p.slice(walls), slab, 1, true), concrete); for (const e of [-1, 1]) add(sweep(p.slice(walls), wall(e), 1, true), concrete); }
    if (walls > 0) {
      const q = p.slice(0, walls + 1); add(sweep(q, slab, 1, true), form); for (const e of [-1, 1]) for (const h of [0.55, 1.05]) add(sweep(q, [[e * k - 0.02, h - 0.025], [e * k - 0.02, h + 0.025], [e * k + 0.02, h + 0.025], [e * k + 0.02, h - 0.025]], 1, true), steel);
      add(merge(q.flatMap((a) => [-1, 1].map((e) => box(0.05, 1.1, 0.05, '#8b8d8c', T(a.x - a.tz * k * e, a.y + 0.53, a.z + a.tx * k * e))))), steel);
    }
    add(sweep(p.map((q) => ({ ...q, y: q.y + 0.04 })), [[k - 0.3, 0], [-k + 0.3, 0]]), top);
    for (const l of boxes) { const s = (a: number, b: number, d: number): [number, number][] => [[l - a, -0.28], [l + a, -0.28], [l + b, -d], [l - b, -d]]; if (until > 1) add(sweep(p.slice(0, until + 1), s(1.35, 1.05, 2.25), 1, true), color); if (until < p.length - 1) for (const e of [-0.9, 0.9]) add(sweep(p.slice(until), ([[-0.45, -0.28], [0.45, -0.28], [0.3, -1.7], [-0.3, -1.7]] as [number, number][]).map(([a, b]) => [a + l + e, b] as [number, number]), 1, true), concrete); }
  };
  const near = (p: Station[], x: number, z: number) => p.reduce((m, q, i) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(p[m].x - x, p[m].z - z) ? i : m), 0);
  const leg = (x: number, z: number, top: number, r: number) => { const low = Math.min(field.natural(x, z), field.height(x, z)) - 3; piers.push(cyl(r, r, top - low, 20, '#c3bfb4', T(x, (top + low) / 2, z))); };
  for (const [line, legs] of LEGS) {
    // 난간벽은 5,925m 자리(0.68km)부터, 상판은 참고 자료의 받침벽까지, 그 뒤는 자갈을 채운 둑
    const south = line === SOUTH, all = course(line), last = near(all, south ? -5656 : -5642, south ? -745 : -768), p = all.slice(0, last + 1), end = near(p, south ? -5845 : -5803.8, south ? -856 : -867.5); deck(p, 9.4, [-2.3, 2.3], green, end, near(p, south ? -5925 : -5931, south ? -910.5 : -956.8));
    const fill = all.slice(last); add(sweep(fill, [[-4.7, 0], [4.7, 0], [4.7, -8], [-4.7, -8]], 1, true), concrete); add(sweep(fill.map((q) => ({ ...q, y: q.y + 0.04 })), [[4.3, 0], [-4.3, 0]]), top); const e = south ? 1 : -1; add(sweep(fill, [[e * 4.5 - 0.2, 0], [e * 4.5 - 0.2, 0.3], [e * 4.5 + 0.2, 0.3], [e * 4.5 + 0.2, 0]], 1, true), concrete);
    const a = p[p.length - 1]; piers.push(box(9.4, 9, 2.2, '#c3bfb4', T(a.x, a.y - 4.6, a.z, Math.atan2(-a.tz, a.tx) + Math.PI / 2)));
    // 참고 자료의 기둥: 둥근 기둥 하나 위에 아래가 좁은 머리
    for (const [x, z] of legs) { const q = p[near(p, x, z)], ry = Math.atan2(-q.tz, q.tx) + Math.PI / 2, y = q.y - 2.25; leg(q.x, q.z, y - 1.4, 1.25); const head = new THREE.CylinderGeometry(3.9, 1.8, 1.5, 4, 1).rotateY(Math.PI / 4).scale(1.3, 1, 0.52).toNonIndexed(); head.computeVertexNormals(); head.deleteAttribute('uv'); const c = new THREE.Color('#c3bfb4'), n = head.attributes.position.count; head.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); caps.push(head.applyMatrix4(T(q.x, y - 1.2, q.z, ry))); piers.push(box(7.2, 0.8, 2.7, '#c3bfb4', T(q.x, y - 0.1, q.z, ry))); }
  }
  const m = course(MAIN); deck(m, 20.5, [-7, -2.4, 2.4, 7], blue, m.length - 1, m.length - 1);
  for (let s = 2; s < m.length - 6; s += 14) { const q = m[s], ry = Math.atan2(-q.tz, q.tx) + Math.PI / 2, y = q.y - 2.3; piers.push(box(17, 1.5, 2.4, '#c3bfb4', T(q.x, y - 0.75, q.z, ry))); for (const l of [-5.2, 5.2]) leg(q.x - q.tz * l, q.z + q.tx * l, y - 1.4, 1.15); }
  // 자전거길보다 높은 경강로의 가장자리 난간: 참고 자료의 찻길 끝 선을 따라
  const rail: THREE.BufferGeometry[] = [], brim = resample([[-6086, -1027], [-6057, -1007.5], [-6041, -996], [-6023.5, -984.5], [-6007.5, -973.5], [-5990.5, -961.5], [-5974.5, -949.5], [-5950, -932], [-5925, -914], [-5895, -897.1], [-5860, -871.2], [-5828, -847.5], [-5765, -806.5]], 2).map((q) => ({ ...q, y: field.height(q.x, q.z) }));
  for (const h of [0.45, 0.75]) add(sweep(brim, [[-0.05, h - 0.09], [-0.05, h + 0.09], [0.05, h + 0.09], [0.05, h - 0.09]], 1, true), steel); for (const q of brim) rail.push(box(0.1, 1.1, 0.1, '#8b8d8c', T(q.x, q.y + 0.3, q.z))); add(merge(rail), steel);
  // 경강로 가운데의 양면 가드레일과, 팔당로 쪽에 늘어선 붉고 흰 물통 방호벽
  const lay = (l: [number, number][], step: number) => resample(l, step).map((q) => ({ ...q, y: field.height(q.x, q.z) })), mid = lay([[-5985, -980.3], [-5950, -952.6], [-5920, -929.5], [-5880, -899.3], [-5840, -869.2], [-5810, -847.3], [-5768, -820]], 2), posts: THREE.BufferGeometry[] = [];
  // 경강로는 방향마다 따로 된 길이다: 노란 줄은 가드레일 쪽 가장자리에만, 차로는 흰 점선 둘(2026년 6월 참고 자료의 세 차로)
  const WIDE: [x: number, z: number, right: number, left: number][] = [[-6156, -1137.3, 10.3, 10.3], [-6146, -1125.7, 10.5, 10.5], [-6135, -1112.9, 10.6, 10.7], [-6118, -1095.2, 10.1, 10.1], [-6096, -1074.3, 10.2, 10.2], [-6073, -1053.1, 10.2, 10.2], [-6040, -1025.6, 10.6, 10.6], [-5985, -980.3, 11.1, 11], [-5950, -952.6, 10.5, 10.5], [-5920, -929.5, 10.6, 10.6], [-5880, -899.3, 10.3, 10.3], [-5840, -869.2, 9.9, 9.9], [-5810, -847.3, 9.2, 9.2], [-5790, -834.3, 9.3, 9.2], [-5768, -820, 9.3, 9.3]];
  const base = resample(WIDE.map(([x, z]) => [x, z]), 1), wide = (x: number, k: 2 | 3) => { const i = Math.max(1, WIDE.findIndex((q) => q[0] >= x)), a = WIDE[i - 1], b = WIDE[i]; return a[k] + ((b[k] - a[k]) * (x - a[0])) / (b[0] - a[0]); };
  const stripes: Record<'white' | 'yellow', THREE.BufferGeometry[]> = { white: [], yellow: [] }, draw = (color: 'white' | 'yellow', e: number, part: number, w: number) => {
    const at = base.map((q) => { const out = wide(q.x, e > 0 ? 2 : 3) - 0.75, l = e * (0.8 + (out - 0.8) * part), x = q.x - q.tz * l, z = q.z + q.tx * l; return { ...q, x, z, y: field.height(x, z) + 0.14 }; }), put = (p: Station[]) => stripes[color].push(sweep(p, [[w / 2, 0], [-w / 2, 0]]));
    if (part === 0 || part === 1) put(at); else for (let i = 0; i + 3 < at.length; i += 8) put(at.slice(i, i + 4));
  };
  for (const e of [-1, 1]) { draw('yellow', e, 0, 0.14); draw('white', e, 1 / 3, 0.13); draw('white', e, 2 / 3, 0.13); draw('white', e, 1, 0.15); }
  for (const [k, c] of [['white', '#cfcec6'], ['yellow', '#c99a2b']] as const) { const o = new THREE.Mesh(merge(stripes[k]), weathered(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), 1.2)); o.receiveShadow = true; g.add(o); }
  // 물결 모양으로 접은 은색 판 두 장을 양쪽에
  const silver = new THREE.MeshStandardMaterial({ color: '#c6cacb', roughness: 0.55, metalness: 0.15 });
  for (const e of [-1, 1]) for (const h of [0.38, 0.76]) { const face = [[0, 0.17], [0.08, 0.13], [0.08, 0.06], [0.01, 0], [0.08, -0.06], [0.08, -0.13], [0, -0.17]].map(([a, b]) => [e * (a + 0.13), b + h] as [number, number]); add(sweep(mid, e > 0 ? face : face.reverse(), 1, true), silver); }
  for (const q of mid) posts.push(box(0.14, 1.1, 0.14, '#8b8d8c', T(q.x, q.y + 0.3, q.z))); add(merge(posts), steel);
  lay([[-5916, -949.3], [-5886, -928.3], [-5862, -913.3], [-5836, -894.1], [-5820, -880.6], [-5806, -872.8]], 2).forEach((q, i) => piers.push(box(1.9, 0.95, 0.42, i % 5 < 3 ? '#c9492f' : '#dcdad2', T(q.x, q.y + 0.45, q.z, Math.atan2(-q.tz, q.tx)))));
  const white = weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true })); add(merge(piers), white); add(merge(caps), white);
}
