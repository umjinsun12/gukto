import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, merge, T, tint, type Station } from './geo';
import { weathered } from './weather';

/** 북한강 16.3km 구운천을 건너는 경춘선의 하늘빛 활꼴 트러스 세 칸(약 59, 79, 59m).
 *  마디의 자리는 참고 자료(2026-12)에서 잰 두 옆 들보의 끝(세계 좌표 x, z)이다.
 *  들보 두께 2.4m, 활의 높이, 10m 칸마다 선 기둥과 번갈아 기운 빗살은 2015년 7월 구운교 참고 자료에서 재었고(잰 틀림 약 0.5m), 두 기둥을 낮은 활로 이은 교각은 같은 때의 16.67km 참고 자료를 보았다. 굵기는 어림이다 */
const WEST = [[5949.6, -15396.8], [5922, -15344.4], [5879, -15277.6], [5843.4, -15230.4]], EAST = [[5962.4, -15390.4], [5935, -15337.6], [5891, -15270], [5853, -15221]];
/** 칸마다 [10m 칸 수, 들보 윗면에서 활 가운데까지의 높이] */
const SPANS = [[6, 8.8], [8, 12], [6, 8.8]];
/** 들보 윗면과 밑면: 선로 상판에서 잰 높이. 밑면은 옆 칸의 강철 들보 밑과 같다 */
const TOP = -0.4, LOW = -2.8;
export const TRUSS_COLOR = '#6cc4b4';

/** 16.70km 자전거길 바로 북쪽의 교각: 머리 두 끝(x, z). 자리는 참고 자료, 모양은 2015년 7월 참고 자료(네모 기둥 둘, 바깥으로 벌어진 머리, 사이의 낮은 활꼴). 굵기는 참고 자료에서 잰 어림이다 */
const LEGS = [[5967.6, -15435.6], [5978.9, -15430.6]] as const;
const MID = WEST.map((p, i) => [(p[0] + EAST[i][0]) / 2, (p[1] + EAST[i][1]) / 2]);
/** 트러스와 그 교각 위인지. 여기에는 고가의 보통 교각을 세우지 않는다 */
export const onTruss = (x: number, z: number) => {
  if (x < 5830 || x > 6005 || z < -15482 || z > -15205) return false; if (z < -15400) return true; // 16.7km 길 위의 곧은 상판: 교각은 아래 LEGS
  return MID.some((b, i) => { if (!i) return false; const a = MID[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = ((x - a[0]) * dx + (z - a[1]) * dz) / L, l = ((z - a[1]) * dx - (x - a[0]) * dz) / L; return Math.abs(l) < 10 && u > -9 && u < L + 9; });
};

export function buildTruss(field: TerrainField, lines: Station[][]): THREE.Group {
  const group = new THREE.Group(), steel = new BeamBatch(), stone: THREE.BufferGeometry[] = [];
  const level = (x: number, z: number) => { let y = 0, d0 = 14; for (const l of lines) for (const p of l) { const d = Math.hypot(p.x - x, p.z - z); if (d < d0) { d0 = d; y = p.y; } } return y; };
  const ys = MID.map(([x, z]) => level(x, z)); if (ys.some((y) => !y)) return group; // 옆 구간의 조각에는 선로가 다 있지 않다
  SPANS.forEach(([n, rise], i) => {
    const at = (side: number[][], t: number, h: number) => { const a = side[i], b = side[i + 1]; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, ys[i] + (ys[i + 1] - ys[i]) * t + h, a[1] + (b[1] - a[1]) * t); }, bow = (t: number) => TOP - 0.8 + (rise + 0.8) * (1 - Math.abs(2 * t - 1) ** 2.15);
    for (const side of [WEST, EAST]) {
      steel.add(at(side, 0, (TOP + LOW) / 2), at(side, 1, (TOP + LOW) / 2), 0.95, TOP - LOW);
      for (let k = 0; k < n * 3; k++) steel.add(at(side, k / n / 3, bow(k / n / 3)), at(side, (k + 1) / n / 3, bow((k + 1) / n / 3)), 0.9, 1.85);
      for (let k = 1; k < n; k++) { steel.add(at(side, k / n, TOP), at(side, k / n, bow(k / n)), 0.5, 0.6); if (k < n - 1) steel.add(at(side, k / n, k % 2 ? bow(k / n) - 0.5 : TOP), at(side, (k + 1) / n, k % 2 ? TOP : bow((k + 1) / n) - 0.5), 0.45, 0.5); }
    }
    // 위쪽 가로대와 가새는 가운데 칸들에만 있다
    for (let k = 2; k <= n - 2; k++) { const t = k / n, u = (k + 1) / n; steel.add(at(WEST, t, bow(t)), at(EAST, t, bow(t)), 0.45, 0.7); if (k < n - 2) { steel.add(at(WEST, t, bow(t)), at(EAST, u, bow(u)), 0.4, 0.45); steel.add(at(EAST, t, bow(t)), at(WEST, u, bow(u)), 0.4, 0.45); } }
    // 바닥의 가로보
    for (let k = 0; k <= n * 2; k++) steel.add(at(WEST, k / n / 2, -1.5), at(EAST, k / n / 2, -1.5), 0.4, 1.4);
  });
  // 마디마다 선 교각: 네모 기둥 둘을 위에서 잇고 사이를 활꼴로 비웠다
  MID.forEach(([x, z], i) => {
    const w = Math.hypot(EAST[i][0] - WEST[i][0], EAST[i][1] - WEST[i][1]) / 2 + 0.9, head = ys[i] + LOW - 0.35, low = Math.min(field.natural(x, z), field.natural(...(WEST[i] as [number, number])), field.natural(...(EAST[i] as [number, number])), field.water) - 2.5, H = head - low, s = new THREE.Shape([[-w, 0], [w, 0], [w, H], [-w, H]].map(([a, b]) => new THREE.Vector2(a, b)));
    const hole = new THREE.Path(), r = 3.5, up = H - 3.1; if (up > 1) { hole.moveTo(-r, 0.5); hole.lineTo(-r, up); hole.absellipse(0, up, r, 1.8, Math.PI, 0, true, 0); hole.lineTo(r, 0.5); hole.closePath(); s.holes.push(hole); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -1.5);
    const ry = -Math.atan2(EAST[i][1] - WEST[i][1], EAST[i][0] - WEST[i][0]); stone.push(tint(g, '#a9a69c', T(x, low, z, ry)));
    for (const side of [WEST, EAST]) steel.add(new THREE.Vector3(side[i][0], head, side[i][1]), new THREE.Vector3(side[i][0], head + 0.36, side[i][1]), 1.1, 1.3);
  });
  { // 두 기둥 교각
    const [[ax, az], [bx, bz]] = LEGS, x = (ax + bx) / 2, z = (az + bz) / 2, y = level(x, z);
    if (y) {
      const w = Math.hypot(bx - ax, bz - az) / 2, low = Math.min(field.natural(ax, az), field.natural(bx, bz)) - 1.5, H = y + LOW - 0.35 - low, leg = 4, gap = 1.5, up = H - 2.5;
      const s = new THREE.Shape([[-leg, 0], [leg, 0], [leg, up], [w, up + 1.6], [w, H], [-w, H], [-w, up + 1.6], [-leg, up]].map(([a, b]) => new THREE.Vector2(a, b))), hole = new THREE.Path();
      hole.moveTo(-gap, 0.3); hole.lineTo(-gap, up - 0.2); hole.absellipse(0, up - 0.2, gap, 0.9, Math.PI, 0, true, 0); hole.lineTo(gap, 0.3); hole.closePath(); s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -1.2); stone.push(tint(g, '#a9a69c', T(x, low, z, -Math.atan2(bz - az, bx - ax))));
      // 들보 받침
      const u = (bx - ax) / w / 2, v = (bz - az) / w / 2; for (const l of lines) { let p: Station | null = null, d0 = 9; for (const q of l) { const d = Math.abs((q.x - x) * -v + (q.z - z) * u), o = Math.hypot(q.x - x, q.z - z); if (o < 9 && d < d0) { d0 = d; p = q; } } if (p) { const o = (p.x - x) * u + (p.z - z) * v; for (const e of [-0.8, 0.8]) steel.add(new THREE.Vector3(x + u * (o + e), low + H, z + v * (o + e)), new THREE.Vector3(x + u * (o + e), low + H + 0.36, z + v * (o + e)), 0.6, 0.6); } }
    }
  }
  group.add(steel.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: TRUSS_COLOR }), 0.4)));
  const m = new THREE.Mesh(merge(stone), weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, vertexColors: true }))); m.castShadow = m.receiveShadow = true; group.add(m);
  return group;
}
