import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { onLine, toWorld, type Yard } from '../sections/namhangang-yards';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { put, sheet, std as std48, turf } from './namhangang-0-48';
import { weathered } from './weather';

type V3 = [number, number, number];
/** 레일에서 들보 밑까지. 2015-07 참고 자료에서 카메라 높이(약 1.8m)를 자로 삼아 어림했다: 상판 밑은 길에서 약 5m, 난간 턱까지 3.5m */
const DEEP = 2.9, KERB = 0.55, WEB = 0.9;

/** 신원역 동쪽(17.0~17.3km 왼쪽)의 철도 고가: 여러 선로를 얹은 넓은 상판, 어두운 밑면의 들보, 머리보와 둥근 기둥 줄, 난간 */
export function buildSinwonViaduct(field: TerrainField, group: THREE.Group, yard: Yard, level: (u: number) => number) {
  const { from, to, south, north, piers, walls } = yard.viaduct!, S = (u: number) => onLine(south, u), N = (u: number) => onLine(north, u);
  const P = (u: number, v: number, dy: number): V3 => { const [x, z] = toWorld(yard, u, v); return [x, level(u) + dy, z]; };
  const light: number[] = [], dark: number[] = [], bed: number[] = [], props: THREE.BufferGeometry[] = [], rail = new BeamBatch();
  const quad = (o: number[], a: V3, b: V3, c: V3, d: V3) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
  const vec = (p: V3) => new THREE.Vector3(...p), A = toWorld(yard, 0, 0), B = toWorld(yard, 1, 0), ry = Math.atan2(B[0] - A[0], B[1] - A[1]);
  const stops = [from, ...piers, to];
  for (let i = 0; i + 1 < stops.length; i++) {
    const a = stops[i] + 0.03, b = stops[i + 1] - 0.03;
    // 자갈을 깐 윗면과 들보 사이의 밑면
    quad(bed, P(a, S(a) + 0.3, -0.03), P(b, S(b) + 0.3, -0.03), P(b, N(b) - 0.3, -0.03), P(a, N(a) - 0.3, -0.03));
    quad(dark, P(a, S(a) + WEB, -1), P(a, N(a) - WEB, -1), P(b, N(b) - WEB, -1), P(b, S(b) + WEB, -1));
    // 난간 턱, 처마, 바깥 들보의 옆면
    for (const [E, e] of [[S, 1], [N, -1]] as const) {
      const side: [number, number][] = [[0.3, -0.03], [0.3, KERB], [0, KERB], [0, -0.3], [WEB, -0.7], [WEB, -DEEP], [WEB + 0.7, -DEEP], [WEB + 0.7, -1]];
      for (let k = 0; k + 1 < side.length; k++) { const [[l, y], [m, w]] = [side[k], side[k + 1]], q: V3[] = [P(a, E(a) + e * l, y), P(a, E(a) + e * m, w), P(b, E(b) + e * m, w), P(b, E(b) + e * l, y)]; if (e < 0) q.reverse(); quad(k > 4 ? dark : light, q[0], q[1], q[2], q[3]); }
      for (const [u, flip] of [[a, false], [b, true]] as const) { const q: V3[] = [P(u, E(u) + e * WEB, -0.7), P(u, E(u) + e * WEB, -DEEP), P(u, E(u) + e * (WEB + 0.7), -DEEP), P(u, E(u) + e * (WEB + 0.7), -0.7)]; if (flip !== e < 0) q.reverse(); quad(light, q[0], q[1], q[2], q[3]); }
      // 들보 옆면의 얕은 세로 띠와 물받이 관
      for (const t of [0.02, 0.5, 0.98]) { const u = a + (b - a) * t, [x, y, z] = P(u, E(u) + e * (WEB - 0.05), -1.8); props.push(box(0.14, 2.2, 0.5, '#b3b0a5', T(x, y, z, ry))); }
      if (e > 0) for (const t of [0.25, 0.75]) { const u = a + (b - a) * t, [x, y, z] = P(u, S(u) + WEB - 0.12, -1.7); props.push(cyl(0.07, 0.07, 1.9, 8, '#55575a', T(x, y, z))); }
      const n = Math.round((b - a) / 2); for (let k = 0; k < n; k++) {
        const u = a + ((b - a) * k) / n, w = a + ((b - a) * (k + 1)) / n, at = (s: number, h: number) => vec(P(s, E(s) + e * 0.12, KERB + h)); rail.add(at(u, 0), at(u, 1.1), 0.06); for (const h of [0.12, 1.1]) rail.add(at(u, h), at(w, h), 0.05);
        if (e > 0) for (let j = 1; j < 7; j++) { const s = u + ((w - u) * j) / 7; rail.add(at(s, 0.12), at(s, 1.1), 0.025); } else rail.add(at(u, 0.6), at(w, 0.6), 0.04);
      }
    }
    // 안쪽 들보: 밑에서 보면 나란한 줄이다
    const m = (a + b) / 2, n = Math.round((N(m) - S(m) - 4) / 2.1);
    for (let k = 1; k <= n; k++) {
      const at = (u: number, d: number, y: number) => P(u, S(u) + WEB + 0.35 + ((N(u) - S(u) - 2 * WEB - 0.7) * k) / (n + 1) + d, y), h = 0.42;
      quad(dark, at(a, -h, -DEEP), at(a, h, -DEEP), at(b, h, -DEEP), at(b, -h, -DEEP)); quad(dark, at(a, -h, -1), at(a, -h, -DEEP), at(b, -h, -DEEP), at(b, -h, -1)); quad(dark, at(a, h, -DEEP), at(a, h, -1), at(b, h, -1), at(b, h, -DEEP));
    }
  }
  for (const u of piers) {
    // 머리보는 상판보다 0.8m 씩 길고 끝 밑이 비스듬하다. 전차선 기둥이 그 끝에 선다
    const a = S(u) - 0.8, b = N(u) + 0.8, w = b - a, [x, y, z] = P(u, (a + b) / 2, -DEEP), h = w / 2, n = Math.round((w - 4.4) / 4.6);
    const cap = new THREE.ExtrudeGeometry(new THREE.Shape([[-h, 0], [h, 0], [h, -0.85], [h - 1.1, -1.55], [1.1 - h, -1.55], [-h, -0.85]].map(([p, q]) => new THREE.Vector2(p, q))), { depth: 2.1, bevelEnabled: false }); cap.translate(0, 0, -1.05);
    props.push(tint(cap, '#a9a69b', T(x, y, z, ry)));
    for (let k = 0; k <= n; k++) { const v = a + 2.2 + ((w - 4.4) * k) / n, [px, py, pz] = P(u, v, -DEEP - 1.5), low = field.natural(px, pz) - 1.5; if (py > low + 1) props.push(cyl(0.95, 0.95, py - low, 20, '#a5a297', T(px, (py + low) / 2, pz))); }
  }
  // 양 끝의 받침벽
  walls.forEach((u) => { const a = S(u) + 0.2, b = N(u) - 0.2, [x, y, z] = P(u, (a + b) / 2, -1.1), low = field.natural(x, z) - 3; props.push(box(b - a, y - low, 1, '#a5a297', T(x, (y + low) / 2, z, ry))); });
  // 고가 뒤의 풀 덮인 둑: 길가의 평평한 띠가 땅을 낮추므로 선로를 받치는 비탈을 따로 놓는다. 기슭은 자전거길 끝에서 1.7m 밖이다
  if (yard.bank) {
    const U = Array.from({ length: 27 }, (_, i) => yard.bank!.south[0][0] - 3 + i * 6), rows = U.map((u, i) => {
      const sink = Math.max(0, (i - 21) / 5); // 동쪽 끝 30m 는 자갈밭 밑으로 잦아들어 끊긴 자리가 보이지 않는다
      const G = (v: number) => { const [x, z] = toWorld(yard, u, v); return new THREE.Vector3(x, field.height(x, z), z); }, y = level(u) - 0.52, [vs, vn] = [onLine(yard.bank!.south, u) - 0.7, onLine(yard.bank!.north, u)], hit = field.route.nearest(G(vs).x, G(vs).z, 30), room = hit ? field.route.beside(hit) - 1.7 : 3;
      const h = Math.max(0, y - G(vs - 1.5).y), n = Math.max(0, y - G(vn + 1.5).y), low = G(vs - Math.min(Math.max(0.3, room), h * 1.2 + 0.2)), far = G(vn + n * 1.4 + 0.3), at = (v: number, e: number) => { const g = G(v); return g.setY(e + (g.y - 0.1 - e) * sink); }; return [low.setY(low.y - 0.08), at(vs - 0.3, y - 0.25), at(vs + 0.4, y), at(vn - 0.6, y), far.setY(far.y - 0.1)];
    });
    const grass = weathered(std48('#c3d3a4', { map: turf(171), side: THREE.DoubleSide }), 0.7); for (let k = 0; k < 4; k++) put(group, sheet(rows.map((r) => r[k + 1]), rows.map((r) => r[k]), 3), grass);
    // 고가 쪽 끝을 막은 날개벽
    put(group, sheet(rows[0], rows[0].map((p) => p.clone().setY(field.height(p.x, p.z) - 0.6)), 3), weathered(std48('#a9a69b', { side: THREE.DoubleSide })));
  }
  const geo = (o: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return g; };
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide, ...o });
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  add(geo(light), weathered(std({ color: '#b6b3a8' }))); add(geo(dark), std({ color: '#46433d', envMapIntensity: 0.5 })); add(geo(bed), std({ color: '#968f82' })); add(merge(props), weathered(std({ vertexColors: true })));
  group.add(rail.build(std({ color: '#7f8584', roughness: 0.7 }), false));
}
