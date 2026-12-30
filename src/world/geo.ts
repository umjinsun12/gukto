import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** 단색 도형을 정점 색으로 합치기 위한 도우미 */
export function tint(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, m?: THREE.Matrix4) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (m) g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
export const merge = (list: THREE.BufferGeometry[]) => mergeGeometries(list)!;

export const T = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
export const box = (w: number, h: number, d: number, color: THREE.ColorRepresentation, m?: THREE.Matrix4) => tint(new THREE.BoxGeometry(w, h, d), color, m);
export const cyl = (r0: number, r1: number, h: number, seg: number, color: THREE.ColorRepresentation, m?: THREE.Matrix4) => tint(new THREE.CylinderGeometry(r0, r1, h, seg), color, m);

/** 박공지붕: 폭 w(x), 길이 l(z), 높이 h */
export function gable(w: number, l: number, h: number, color: THREE.ColorRepresentation, m?: THREE.Matrix4) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false });
  g.translate(0, 0, -l / 2);
  return tint(g, color, m);
}

const UP = new THREE.Vector3(0, 1, 0);
/** a→b 를 잇는 각재 행렬. 단위 상자(z방향 길이 1)에 적용 */
export function beamMatrix(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, target = new THREE.Matrix4()) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  d.divideScalar(len);
  const x = new THREE.Vector3().crossVectors(Math.abs(d.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : UP, d).normalize();
  const y = new THREE.Vector3().crossVectors(d, x);
  target.makeBasis(x.multiplyScalar(w), y.multiplyScalar(h), d.multiplyScalar(len));
  return target.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

export class BeamBatch {
  private readonly list: THREE.Matrix4[] = [];
  add(a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) { this.list.push(beamMatrix(a, b, w, h)); }
  /** 많으면 120m 칸으로 나눠, 화면과 그림자 밖의 것은 그리지 않는다. 첫 칸이 나머지를 자식으로 거느린다 */
  /** wire: 전깃줄처럼 한 점보다 가는 것은 마개 없는 세모 막대로 그려 삼각형을 절반으로 줄인다 */
  build(mat: THREE.Material, shadow = true, wire = false) {
    const cells = new Map<string, THREE.Matrix4[]>(), geo = wire ? new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1, true).rotateX(Math.PI / 2) : new THREE.BoxGeometry(1, 1, 1);
    if (this.list.length < 400) cells.set('', this.list);
    else for (const x of this.list) { const k = `${Math.floor(x.elements[12] / 120)}|${Math.floor(x.elements[14] / 120)}`, c = cells.get(k); if (c) c.push(x); else cells.set(k, [x]); }
    const all = [...cells.values()].map((l) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = shadow; return m; });
    if (all.length > 1) all[0].add(...all.slice(1));
    return all[0];
  }
}

export interface Station { x: number; y: number; z: number; tx: number; tz: number }

/** 12.5% 를 넘는 비탈(후미개고개)은 거리를 1m 로 더 나눈다. 4m 네모는 굽은 비탈에서 뒤틀려 포장과 그 위의 줄이 5cm 까지 어긋난다 */
export const fineSlope = (route: { at(s: number): { y: number } }, way: number[]) => way.flatMap((u, i) => {
  const v = way[i - 1], d = i ? u - v : 0; if (d < 1.5 || Math.abs(route.at(u).y - route.at(v).y) < d * 0.125) return [u];
  const n = Math.round(d); return Array.from({ length: n }, (_, j) => (j === n - 1 ? u : v + (d * (j + 1)) / n));
});
/** 4m 점마다 꺾이는 노선을 지나는 부드러운 곡선(Catmull-Rom) 위의 자리. gap 은 꺾은선과의 사이(m) */
export const roundAt = (route: { at(s: number): Station; length: number }, s: number, lat = 0): Station & { gap: number } => {
  const i = Math.floor(s / 4) * 4, t = (s - i) / 4, o = route.at(s); if (i < 4 || i + 8 > route.length) return { ...o, x: o.x - o.tz * lat, z: o.z + o.tx * lat, gap: 0 };
  const [a, b, c, d] = [i - 4, i, i + 4, i + 8].map((q) => route.at(q)), f = (k: 'x' | 'z') => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t), g = (k: 'x' | 'z') => 0.5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t);
  const x = f('x'), z = f('z'), l = Math.hypot(g('x'), g('z')) || 1, tx = g('x') / l, tz = g('z') / l; return { ...o, x: x - tz * lat, z: z + tx * lat, tx, tz, gap: Math.hypot(x - o.x, z - o.z) };
};
/** 1m 마다 나눈 자리 */
export const everyMetre = (way: number[]) => way.flatMap((u, i) => { const v = way[i - 1], n = i ? Math.max(1, Math.round(u - v)) : 1; return Array.from({ length: n }, (_, j) => (j === n - 1 ? u : v + ((u - v) * (j + 1)) / n)); });
/** 자리마다 폭이 다른 띠: sections[i] 는 path[i] 의 단면(점 수는 모두 같다). uv: 옆 거리(m), 0 */
export function sweepBy(path: Station[], sections: [number, number][][]) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = sections[0].length;
  path.forEach((p, i) => { for (const [u, v] of sections[i]) { pos.push(p.x - p.tz * u, p.y + v, p.z + p.tx * u); uv.push(u, 0); } });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 길을 따라 단면(가로 u, 높이 v)을 밀어 낸 띠. uv: 가로 0..1, 세로 거리/len */
export function sweep(path: Station[], section: [number, number][], len = 1, closed = false) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const n = section.length;
  let s = 0;
  path.forEach((p, i) => {
    if (i) s += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
    section.forEach(([u, v], j) => { pos.push(p.x - p.tz * u, p.y + v, p.z + p.tx * u); uv.push(j / (n - 1), s / len); });
  });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < (closed ? n : n - 1); j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const flat = closed ? g.toNonIndexed() : g;
  flat.computeVertexNormals();
  return flat;
}
export const deckSection = (w: number, h: number): [number, number][] => [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]];

/** 꺾은선을 일정 간격의 접선 있는 점열로 바꾼다 */
export function resample(p: [number, number][], step: number): Station[] {
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = cum[cum.length - 1], n = Math.max(1, Math.round(L / step)), out: Station[] = [];
  for (let i = 0, j = 1; i <= n; i++) {
    const s = (L * i) / n;
    while (j < p.length - 1 && cum[j] < s) j++;
    const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    out.push({ x: p[j - 1][0] + (p[j][0] - p[j - 1][0]) * t, y: 0, z: p[j - 1][1] + (p[j][1] - p[j - 1][1]) * t, tx: 0, tz: 1 });
  }
  out.forEach((q, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l;
  });
  return out;
}
