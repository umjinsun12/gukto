import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';

/** 물가에 큰 돌을 쌓아 물속까지 내린 둑. 자리는 [노선 거리, 안쪽 끝, 물가 끝] 을 이은 선이다. 돌은 하나하나 세우고 그 밑에 짙은 바닥을 깐다. 돌의 크기와 둑의 높이는 어림이다 */
export function buildRocks(lines: [number, number, number][][], field: TerrainField, group: THREE.Group) {
  const R = field.route, h = (n: number) => { const v = Math.sin(n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const stone = [3, 11].map((k) => { const g = new THREE.IcosahedronGeometry(0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = 0.76 + 0.44 * h(Math.round(p.getX(i) * 40) * 1.7 + Math.round(p.getY(i) * 40) * 5.3 + Math.round(p.getZ(i) * 40) * 9.1 + k); p.setXYZ(i, p.getX(i) * e * 1.25, p.getY(i) * e * 0.8, p.getZ(i) * e); } g.computeVertexNormals(); return g; });
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, flatShading: true }), under = new THREE.MeshStandardMaterial({ color: '#5a5b52', roughness: 1, metalness: 0, side: THREE.DoubleSide }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color();
  for (const line of lines) {
    const a = Math.max(0, line[0][0]), b = Math.min(R.length, line[line.length - 1][0]); if (b - a < 2) continue;
    const span = (s: number): [number, number] => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < s) i++; const [p, q] = [line[i], line[i + 1]], t = Math.min(1, Math.max(0, (s - p[0]) / (q[0] - p[0] || 1))); return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
    /** 돌이 놓이는 바닥: 안쪽은 풀밭 높이로 이어지다 물가에서 물속으로 내려간다 */
    const seat = (s: number, u: number) => { const [i, o] = span(s), p = R.offset(s, i + (o - i) * u), e = R.offset(s, i + 0.2), top = Math.max(field.water + 0.5, field.height(e.x, e.z)), v = Math.min(1.1, Math.max(0, u)), drop = field.water - 0.35; return { x: p.x, z: p.z, y: top + (drop - top) * v ** 1.5 }; };
    for (let c = a; c < b; c += 80) {
      const e = Math.min(b, c + 80), list: [number, number, number, number, number][] = []; let k = Math.round((c + line[0][0]) * 7);
      for (let s = c + 0.5; s < e; s += 0.92) { const [i, o] = span(s), n = Math.max(2, Math.round(Math.abs(o - i) / 0.86)); for (let j = 0; j <= n; j++) { const r = [h(k++), h(k++), h(k++)], q = seat(s + (r[0] - 0.5) * 0.7, (j + (r[1] - 0.5) * 0.6) / n); list.push([q.x, q.y + 0.1 + r[2] * 0.1, q.z, 0.86 + r[2] * r[2] * 0.62, k]); } }
      stone.forEach((g, v) => { const mine = list.filter((_, i) => i % 2 === v), m = new THREE.InstancedMesh(g, mat, mine.length); mine.forEach(([x, y, z, w, n], i) => { Q.setFromEuler(new THREE.Euler((h(n + 0.3) - 0.5) * 0.9, h(n + 0.6) * 6.28, (h(n + 0.9) - 0.5) * 0.9)); m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(w, w * (0.8 + h(n + 0.1) * 0.4), w))); const t = h(n + 0.45); m.setColorAt(i, C.setHSL(0.13 + t * 0.09, 0.05 + h(n + 0.7) * 0.08, 0.13 + t * 0.17)); }); m.computeBoundingSphere(); m.receiveShadow = true; group.add(m); });
      const n = Math.ceil((e - c) / 2), pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { const q = seat(c + ((e - c) * i) / n, -0.06 + j * 0.28); pos.push(q.x, q.y - 0.04, q.z); if (i && j) { const f = i * 5 + j; idx.push(f - 6, f - 5, f - 1, f - 5, f, f - 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, under); m.receiveShadow = true; m.userData.dry = true; group.add(m);
    }
  }
}
