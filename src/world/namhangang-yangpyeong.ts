import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { YANGPYEONG } from '../sections/namhangang-yangpyeong';
import { BeamBatch, box, cyl, merge, sweep, T, type Station } from './geo';
import { weathered } from './weather';

/** 양평교(31.17km 위). 참고 자료(2026-12 에 봄)에서 잰 상판 12.8m, 63m 마다 선 교각과, 참고 자료(밑면은 2015년 7월, 상판과 난간은 2026년 8월)의 파란 강상자 두 줄, 얇은 상판, 세로살 난간.
 *  u 는 뭍 쪽 끝에서 강 쪽으로, v 는 하류에서 상류(남동)로 잰 거리다. 높이와 두께는 참고 자료에서 어림했다 */
const { at: A, dir: D, top: TOP, end: END, back: BACK } = YANGPYEONG, N = [D[1], -D[0]] as const;
/** 상판 가운데: 뭍 쪽 끝에서 하류로 1.2m 휜다 */
const mid = (u: number) => (u <= 0 ? 0.2 : u < 20 ? 0.2 + (1.2 * u) / 20 : 1.4);
type P2 = [number, number];
const plan = (u: number, v: number): P2 => [A[0] + D[0] * u + N[0] * v, A[1] + D[1] * u + N[1] * v];

/** 세로살 난간의 무늬: 한 장이 1.2m, 살 여덟 */
const pales = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!; g.clearRect(0, 0, 256, 128); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 6, 0, 17, 128); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export function yangpyeongBridge(field: TerrainField): THREE.Group | null {
  if (field.data.def.id !== 'namhangang' || !field.route.nearest(...plan(300, 0), 2600)) return null;
  const group = new THREE.Group(), far = field.height(...plan(END, 0)) + 0.1, y = (u: number) => (u < END - 90 ? TOP : TOP + (far - TOP) * ((u - END + 90) / 90) ** 1.5);
  const P = (u: number, v: number, h = 0) => { const [x, z] = plan(u, v + mid(u)); return new THREE.Vector3(x, y(u) + h, z); };
  // 강 건너에서 이쪽으로 훑으면 단면의 오른쪽이 상류(+v)다
  const us = [...Array.from({ length: Math.ceil((END - 24) / 8) }, (_, i) => END - i * 8), 24, 20, 14, 8, 4, 0, -4, -BACK], path: Station[] = us.map((u) => { const p = P(u, 0); return { x: p.x, y: p.y, z: p.z, tx: -D[0], tz: -D[1] }; });
  const std = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, ...more }), worn = (color: string, k = 0.7) => weathered(std(color), k);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; group.add(o); };
  const at = (v: number, s: P2[]) => s.map(([a, b]) => [a + v, b] as P2), slab = worn('#aca99f'), pale = worn('#c3c2ba', 0.4), blue = worn('#5f86b5', 0.5), stone = worn('#a6a297');
  // 상판: 차도와 양쪽 보도, 처마 끝 0.45m
  add(sweep(path, [[-6.4, 0.22], [-4.4, 0.22], [-4.4, 0], [3.3, 0], [3.3, 0.22], [6.4, 0.22], [6.4, -0.22], [5, -0.42], [-5, -0.42], [-6.4, -0.22]], 1, true), slab);
  add(sweep(path.map((p) => ({ ...p, y: p.y + 0.02 })), [[-4.15, 0], [3.05, 0]]), std('#b3b0a7'), false); for (const [v, c] of [[-0.55, '#c99a34'], [-3.9, '#d6d6cf'], [2.8, '#d6d6cf']] as const) add(sweep(path.map((p) => ({ ...p, y: p.y + 0.035 })), [[v - 0.07, 0], [v + 0.07, 0]]), std(c), false);
  for (const [a, b] of [[-6.1, -4.7], [3.6, 6.1]]) add(sweep(path.map((p) => ({ ...p, y: p.y + 0.24 })), [[a, 0], [b, 0]]), pale, false);
  // 강상자 두 줄: 깊이 2m, 바깥 면은 처마에서 1.4m 안쪽
  const girders = path.filter((_, i) => us[i] >= -BACK + 1); for (const v of [-3.5, 3.5]) add(sweep(girders, at(v, [[-1.5, -0.42], [1.5, -0.42], [1.35, -2.42], [-1.35, -2.42]]), 1, true), blue);
  const dark = new BeamBatch(), steel = new BeamBatch(), grey = new BeamBatch();
  for (let u = -4; u < END - 4; u += 10.4) for (const e of [-1, 1]) dark.add(P(u, e * 5.02, -0.44), P(u, e * 4.88, -2.4), 0.16, 0.08);
  for (let u = 1; u < END - 8; u += 6.3) dark.add(P(u, -2.1, -1.3), P(u, 2.1, -1.3), 0.25, 0.9);
  for (const v of [-0.7, 0.9]) dark.add(P(20, v, -1), P(END - 10, v, -1), 0.4);
  // 보도 바깥의 세로살 난간. 살은 무늬로, 위아래 가로대와 기둥은 막대로
  const map = pales(), fence = std('#d3d6d6', { map, transparent: true, alphaTest: 0.04 });
  for (const v of [-6.22, 6.22]) {
    const g = sweep(path.filter((_, i) => us[i] >= -1), [[v, 0.34], [v, 1.32]], 1.2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); add(g, fence, false);
    for (let i = 0; i + 1 < us.length && us[i + 1] >= 0; i++) for (const h of [0.34, 1.34]) steel.add(P(us[i], v, h), P(us[i + 1], v, h), 0.1, 0.07);
    for (let u = 0; u < END; u += 4) steel.add(P(u, v, 0.2), P(u, v, 1.36), 0.09);
  }
  // 차도와 보도를 가르는 턱과 가로대 두 줄
  for (const v of [-4.4, 3.3]) { add(sweep(path, at(v, [[-0.17, 0], [-0.17, 0.5], [0.17, 0.5], [0.17, 0]]), 1, true), slab); for (let i = 0; i + 1 < us.length; i++) for (const h of [0.74, 1.02]) steel.add(P(us[i], v, h), P(us[i + 1], v, h), 0.1); for (let u = -6; u < END; u += 4) steel.add(P(u, v, 0.5), P(u, v, 1.02), 0.1, 0.14); }
  // 가로등: 양쪽에 엇갈려 50m 마다
  for (const [e, u0] of [[-1, 14], [1, 39]]) for (let u = u0; u < END - 10; u += 50) { const v = e * 6.05; steel.add(P(u, v, 0.2), P(u, v, 8.6), 0.15); steel.add(P(u, v, 8.5), P(u, v - e * 1.7, 9), 0.09); steel.add(P(u, v - e * 1.5, 9), P(u, v - e * 2.3, 9.05), 0.26, 0.1); }
  // 교각: 둥근 기둥 둘, 머리보, 물 위로 조금 드러난 둥근 밑판
  const solids: THREE.BufferGeometry[] = [], turn = Math.atan2(D[0], D[1]);
  for (let u = YANGPYEONG.pier[0]; u < END - 12; u += YANGPYEONG.pier[1]) {
    const c = P(u, 0), ground = field.height(c.x, c.z), wet = ground < field.water, foot = wet ? field.water + 0.55 : ground + 0.1, cap = c.y - 2.5;
    solids.push(box(9.6, 1, 1.9, '#a7a398', T(c.x, cap - 0.5, c.z, turn))); if (cap - 1 - foot < 1) continue;
    for (const v of [-2.9, 2.9]) { const q = P(u, v); solids.push(cyl(0.85, 0.85, cap - 0.9 - foot, 20, '#b1ada2', T(q.x, (cap - 0.9 + foot) / 2, q.z))); }
    solids.push(box(10.5, 1.6, 4.6, '#99958a', T(c.x, foot - 0.8, c.z, turn))); for (const v of [-5.25, 5.25]) { const q = P(u, v); solids.push(cyl(2.3, 2.3, 1.6, 20, '#99958a', T(q.x, foot - 0.8, q.z))); }
  }
  // 받침벽: 앞면은 자전거길에서 10m 안쪽, 거더가 앉는 턱과 뒷벽, 양 끝의 막음벽
  const B = (u: number, v: number, w: number, h: number, d: number, top: number, c = '#a9a59a') => { const q = P(u, v); solids.push(box(w, h, d, c, T(q.x, top - h / 2, q.z, turn))); };
  B(-BACK + 1.15, 0, 13.6, 3.2, 2.4, TOP - 2.5); B(-BACK - 0.35, 0, 13.6, 5, 0.7, TOP - 0.02); B(-BACK - 2.2, 0, 13.6, 0.4, 3.4, TOP - 0.02, '#a3a19a'); for (const e of [-1, 1]) B(-BACK + 0.6, e * 6.55, 0.6, 4.6, 2.4, TOP + 0.2);
  // 윗길 벽의 끝에서 받침벽까지 돌 비탈을 막는 옆벽
  { const a = new THREE.Vector3(15970.3, 0, 5662.7), c = P(-BACK + 0.9, -6.5), l = Math.hypot(c.x - a.x, c.z - a.z); solids.push(box(l + 0.3, 4.4, 0.4, '#a9a59a', T((a.x + c.x) / 2, TOP - 2.3, (a.z + c.z) / 2, Math.atan2(-(c.z - a.z), c.x - a.x)))); }
  // 상류 쪽 어귀의 다리 이름돌(글은 넣지 않는다)
  B(-0.7, 6.5, 0.7, 1.5, 1.7, TOP + 1.65, '#c9c6bd');
  add(merge(solids), weathered(std('#ffffff', { vertexColors: true }), 0.7));
  // 보도 모퉁이: 돌 비탈 위로 내민 얇은 판
  for (const line of YANGPYEONG.corners) {
    const shape = new THREE.Shape(line.map(([x, z]) => new THREE.Vector2(x - A[0], -(z - A[1])))), g = new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(A[0], TOP - 0.23, A[1]); add(g, stone);
  }
  // 윗길 가장자리의 낮은 벽과 검은 울타리
  for (const { p, base } of YANGPYEONG.rims) {
    const line: P2[] = p.map(([x, z]) => [x, z]), high = p.map((q) => q[2] ?? TOP), wall: Station[] = line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x, y: high[i], z, tx: (b[0] - a[0]) / d, tz: (b[1] - a[1]) / d }; });
    if (base) add(sweep(wall, [[-0.17, -base], [-0.17, 0.45], [0.17, 0.45], [0.17, -base]], 1, true), stone);
    if (base) add(sweep(wall, [[-1.5, 0.23], [0.1, 0.23]], 1), pale, false);
    for (let i = 0; i + 1 < line.length; i++) { const a = new THREE.Vector3(line[i][0], high[i] + 0.2, line[i][1]), b = new THREE.Vector3(line[i + 1][0], high[i + 1] + 0.2, line[i + 1][1]), n = Math.max(1, Math.round(a.distanceTo(b) / 2)), L = (t: number, h: number) => a.clone().lerp(b, t).add(new THREE.Vector3(0, h, 0)); for (let k = 0; k <= n; k++) grey.add(L(k / n, 0), L(k / n, 1.15), 0.12); for (const h of [0.42, 0.64, 0.86, 1.1]) grey.add(L(0, h), L(1, h), h > 1 ? 0.09 : 0.05); }
  }
  for (const [b, c] of [[dark, '#3f5674'], [steel, '#c4c9ca'], [grey, '#453d37']] as const) group.add(b.build(std(c, { roughness: 0.7, side: THREE.FrontSide }), b !== dark));
  return group;
}
