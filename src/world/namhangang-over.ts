import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, resample, sweep, T, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 길 옆과 위를 지나는 찻길 다리. pts 는 기준점에서 [앞, 오른쪽] m, under 는 길에서 잰 보 밑의 높이, flat 은 높이가 고른 구간(점 번호의 앞과 뒤), 그 바깥은 grade 로 내려가 땅에 닿는다 */
interface Over { pts: [number, number][]; w: number; under: number; deep: number; flat: [number, number]; grade: number; beam: string; beams: number; rail: string; piers?: number[]; /** 교각 하나의 [기둥 사이, 기둥 수, 굵기] */ legs?: [number, number, number]; pier?: string; beam2?: { until: number; color: string } }
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });

/** 5번 팔당교(두 상판), 87번 양평나들목 다리, 3번 앞의 새 다리.
 *  5·87번의 평면은 OSM, 높이는 참고 자료의 카메라 높이로 어림했다. 3번 앞 다리는 지도 자료에 없어 참고 자료의 방향과 높이로 자리까지 어림한 것이다 */
const SETS: Record<'over5' | 'over27' | 'over61' | 'over87', Over[]> = {
  over5: [
    { pts: [[-136, -9], [-60, -13], [-21, -17], [19, -23], [57, -32], [109, -45], [180, -62]], w: 10.4, under: 5.9, deep: 1.5, flat: [1, 4], grade: 0.055, beam: '#34332f', beams: 5, rail: '#c9ccc8', piers: [85, 120, 164], legs: [2.6, 4, 0.85] },
    { pts: [[-123, -18], [-57, -22], [-17, -27], [22, -34], [61, -42], [107, -53], [180, -71]], w: 9.4, under: 5.9, deep: 1.5, flat: [1, 4], grade: 0.055, beam: '#34332f', beams: 5, rail: '#c9ccc8', piers: [72, 110, 152], legs: [2.4, 4, 0.85] },
  ],
  // 27 경강로의 두 상판과, 그 앞을 지나는 연결로. 평면은 OSM, 높이는 참고 자료에서 어림
  over27: [
    { pts: [[-43, -150], [-35, -89], [-17, -32], [-2, 10], [25, 46], [42, 64]], w: 8, under: 5.6, deep: 1.5, flat: [2, 4], grade: 0.05, beam: '#6d6a5f', beams: 3, rail: '#b9bbb6' },
    { pts: [[-67, -202], [-30, -107], [-6, -56], [15, -20], [35, 5], [68, 36], [130, 94]], w: 9.4, under: 6.6, deep: 1.4, flat: [3, 4], grade: 0.03, beam: '#7d796d', beams: 5, rail: '#c9ccc8' },
    { pts: [[-64, -217], [-28, -123], [26, -21], [46, 3], [79, 34], [141, 92]], w: 9.4, under: 6.6, deep: 1.4, flat: [2, 3], grade: 0.03, beam: '#7d796d', beams: 5, rail: '#c9ccc8' },
  ],
  // 61~62 사이 신원교(17.05km). 자전거길 옆 개울을 건너는 경강로의 두 상판. 평면은 OSM 과 참고 자료, 높이는 나란한 자전거길에 맞춘 어림
  over61: [
    { pts: [[-70, 28.2], [-12, 21.8], [20.4, 18.1], [45.4, 14.6], [75, 11.65], [187, 0.5]], w: 9.8, under: -0.99, deep: 0.9, flat: [1, 4], grade: 0.03, beam: '#8d897d', beams: 5, rail: '#b9bbb6' },
    { pts: [[-60, 18.9], [0, 11.6], [19.6, 9.3], [44.7, 6.2], [54, 5.2], [70, 3.2], [185, -11.3]], w: 9, under: -0.99, deep: 0.9, flat: [1, 5], grade: 0.03, beam: '#8d897d', beams: 5, rail: '#b9bbb6' },
  ],
  over87: [
    { pts: [[208, -216], [146, -123], [72, -12], [57, 4], [46, 13], [29, 24], [15, 29], [1, 34], [-92, 54], [-143, 65]], w: 9, under: 6.4, deep: 1.7, flat: [1, 7], grade: 0.05, beam: '#40342f', beams: 4, rail: '#b9bbb6', piers: [150, 196, 236, 281], legs: [0, 1, 2] },
    { pts: [[208, -216], [165, -134], [48, 86], [33, 121]], w: 10, under: 7.4, deep: 1.9, flat: [1, 2], grade: 0.05, beam: '#40342f', beams: 4, rail: '#b9bbb6', piers: [110, 160, 205, 262, 310], legs: [0, 1, 2] },
    { pts: [[211, -206], [168, -126], [57, 84], [37, 126]], w: 10, under: 7.4, deep: 1.9, flat: [1, 2], grade: 0.05, beam: '#40342f', beams: 4, rail: '#b9bbb6', piers: [110, 160, 205, 262, 310], legs: [0, 1, 2] },
  ],
};
export type OverLook = keyof typeof SETS;
export const isOver = (look: string): look is OverLook => look in SETS;

export function buildOver(field: TerrainField, g: THREE.Group, look: OverLook, s: number) {
  const route = field.route, o = route.at(s), at = ([d, l]: [number, number]): [number, number] => [o.x + o.tx * d - o.tz * l, o.z + o.tz * d + o.tx * l], conc = weathered(std('#b3ae9f'), 1.5), side = weathered(std('#a29d8f', { side: THREE.DoubleSide }), 1.6), road = weathered(std('#5f6062'), 1);
  const add = (q: THREE.BufferGeometry, m: THREE.Material) => { const k = new THREE.Mesh(q, m); k.castShadow = k.receiveShadow = true; g.add(k); };
  for (const w of SETS[look]) {
    const cum = [0]; for (let i = 1; i < w.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]));
    const top = o.y + w.under + w.deep + 0.35, a0 = cum[w.flat[0]], a1 = cum[w.flat[1]], base = resample(w.pts.map(at), 4), L = cum[cum.length - 1], W = w.w / 2;
    // 높이가 고른 구간의 바깥은 내려가다 땅에 닿는다. 땅에 닿았거나 자전거길에 너무 가까워진 끝은 자른다
    let path = base.map((p, i) => { const q = (i / (base.length - 1)) * L, off = Math.max(0, a0 - q, q - a1); return { ...p, y: top - off * w.grade, q, up: off <= 0 }; });
    const mid = path.findIndex((p) => p.up), ends = path.length - 1 - [...path].reverse().findIndex((p) => p.up), bad = (p: (typeof path)[number]) => p.y < field.height(p.x, p.z) + 0.25 || (route.nearest(p.x, p.z, W + 3.2)?.d ?? 99) < W + 3; let a = mid, b = ends; while (a > 0 && !bad(path[a - 1])) a--; while (b < path.length - 1 && !bad(path[b + 1])) b++; path = path.slice(a, b + 1);
    const deck = (p: Station[], sec: [number, number][], m: THREE.Material, closed = true) => add(sweep(p, sec, 1, closed), m);
    deck(path, [[-W, 0], [W, 0], [W, -0.35], [-W, -0.35]], conc); deck(path.map((p) => ({ ...p, y: p.y + 0.03 })), [[-W + 0.4, 0], [W - 0.4, 0]], road, false);
    for (const e of [-1, 1]) deck(path, [[e * W - 0.16, -0.36], [e * W - 0.16, 0.62], [e * W + 0.16, 0.62], [e * W + 0.16, -0.36]], conc);
    // 보. 뜬 구간에만 둔다
    const span = path.filter((p) => p.up), bm = (c: string) => weathered(std(c, { roughness: 0.7 }), 0.9), first = bm(w.beam), second = w.beam2 ? bm(w.beam2.color) : first, wide = w.beams === 2 ? 0.9 : 0.42;
    for (let i = 0; i < w.beams; i++) { const l = ((i / (w.beams - 1)) - 0.5) * (w.w - 1.6), sec: [number, number][] = [[l - wide / 2, -0.35], [l + wide / 2, -0.35], [l + wide / 2, -0.35 - w.deep], [l - wide / 2, -0.35 - w.deep]], cut = w.beam2 ? Math.max(1, span.findIndex((p) => p.q > w.beam2!.until)) : 0; if (cut) deck(span.slice(0, cut + 1), sec, second); deck(span.slice(cut), sec, first); }
    // 난간과 가로보
    const rail = new BeamBatch(), cross = new BeamBatch(), V = (p: Station, l: number, h: number) => new THREE.Vector3(p.x - p.tz * l, p.y + h, p.z + p.tx * l);
    for (let i = 0; i < path.length - 1; i++) { for (const e of [-1, 1]) { rail.add(V(path[i], e * W, 0.6), V(path[i], e * W, 1.15), 0.09); for (const h of [0.86, 1.12]) rail.add(V(path[i], e * W, h), V(path[i + 1], e * W, h), 0.07); } if (path[i].up && !(i % 2)) cross.add(V(path[i], -W + 1, -0.35 - w.deep * 0.45), V(path[i], W - 1, -0.35 - w.deep * 0.45), 0.24, w.deep * 0.6); }
    g.add(rail.build(std(w.rail)), cross.build(first));
    // 양 끝의 옹벽
    for (const run of [path.slice(0, path.findIndex((p) => p.up) + 1), path.slice(path.length - 1 - [...path].reverse().findIndex((p) => p.up))]) if (run.length > 1) {
      for (const e of [-1, 1]) { const q = sweep(run, [[e * (W - 0.1), -0.3], [e * (W - 0.1), -1]], 1), v = q.attributes.position; for (let i = 1; i < v.count; i += 2) v.setY(i, Math.min(v.getY(i), field.height(v.getX(i), v.getZ(i)) - 0.6)); q.computeVertexNormals(); add(q, side); }
      const p = run[0] === path[0] ? run[run.length - 1] : run[0], low = field.height(p.x, p.z) - 0.6, h = p.y - 0.3 - low; add(box(w.w - 0.2, h, 0.6, '#a29d8f', T(p.x, low + h / 2, p.z, Math.atan2(p.tx, p.tz))), weathered(std('#ffffff', { vertexColors: true }), 1.5));
    }
    // 교각
    const legs: THREE.BufferGeometry[] = [], [gap, n, r] = w.legs ?? [0, 1, 1.2], c = w.pier ?? '#a8a395';
    for (const q of w.piers ?? []) { const p = path.reduce((x, y) => (Math.abs(y.q - q) < Math.abs(x.q - q) ? y : x)); if (!p.up || route.nearest(p.x, p.z, W + 2) && (route.nearest(p.x, p.z, W + 2)!.d < (gap * (n - 1)) / 2 + r + 2.6)) continue; const ry = Math.atan2(p.tx, p.tz), y1 = p.y - 0.35 - w.deep, y0 = Math.min(field.natural(p.x, p.z), field.height(p.x, p.z)) - 3; legs.push(box(w.w * 0.86, 1.1, 1.5, c, T(p.x, y1 - 0.55, p.z, ry))); for (let i = 0; i < n; i++) { const l = (i - (n - 1) / 2) * gap; legs.push(cyl(r / 2, r / 2, y1 - 1 - y0, 14, c, T(p.x - p.tz * l, (y1 - 1 + y0) / 2, p.z + p.tx * l))); } }
    if (legs.length) add(merge(legs), weathered(std('#ffffff', { vertexColors: true }), 1.3));
  }
}

/** 나무 판자 담(21번) */
export const plankFace = () => canvasTexture(512, 256, (c) => { let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const v = 104 + r() * 52; c.fillStyle = `rgb(${v},${v * 0.93},${v * 0.84})`; c.fillRect(i * 20, 0, 19, 256); for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(50,42,32,${0.05 + r() * 0.14})`; c.fillRect(i * 20 + r() * 18, r() * 200, 1.5, 40 + r() * 160); } c.fillStyle = '#2f2a22'; c.fillRect(i * 20 + 18.5, 0, 1.5, 256); } }, true);
