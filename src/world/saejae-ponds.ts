import * as THREE from 'three';
import { own } from '../core/disposer';
import type { TerrainField } from '../core/terrain-field';
import { pondRing } from './bank';

/** 강 수면과 높이가 다른 못의 물판. 땅은 world/bank.ts 가 수면 아래로 파 두었고, 판의 가장자리는 둑 속에 묻힌다 */
export function buildPonds(field: TerrainField) {
  const group = new THREE.Group(), ponds = field.data.def.ponds ?? []; if (!ponds.length) return group;
  const mat = own(new THREE.MeshLambertMaterial({ color: '#2b4654' }));
  for (const p of ponds) {
    const R = pondRing(field.route, p.pts), n = R.length, cx = R.reduce((t, q) => t + q[0], 0) / n, cz = R.reduce((t, q) => t + q[1], 0) / n;
    const shape = new THREE.Shape(R.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; return new THREE.Vector2(x - cx + ((x - cx) / l) * 5, -(z - cz) - ((z - cz) / l) * 5); }));
    const g = own(new THREE.ShapeGeometry(shape)); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(cx, p.y, cz); m.receiveShadow = true; group.add(m);
  }
  return group;
}
