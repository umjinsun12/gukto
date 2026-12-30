import * as THREE from 'three';
import { clamp, smoothstep } from '../core/math';
import type { TerrainField } from '../core/terrain-field';

/** 띠를 그리는 높이. 비탈이 없는 끝에서는 땅 그물 밑으로 숨긴다 */
export const cutHeight = (field: TerrainField, x: number, z: number) => { const h = field.height(x, z); return h + 0.03 - 0.3 * (1 - smoothstep(0.05, 0.3, clamp(h - field.low(x, z), 0, 1))); };
/** 길 옆 깎은 비탈을 덮는 촘촘한 땅 띠. 큰 땅 그물(칸 2.5m)로는 벽 바로 뒤에서 솟는 비탈을 그릴 수 없다 */
export function cutMesh(field: TerrainField, material: THREE.Material, tint: ((x: number, z: number, out: number[]) => ArrayLike<number>) | null) {
  const group = new THREE.Group(), { route } = field, DS = 1.6;
  for (const d of field.cuts) {
    const side = Math.sign(d.lat[0] + d.lat[1]), k = (d.ramp ?? 22), a = Math.max(0, d.from - k), b = Math.min(route.length, d.to + k); if (b - a < 2) continue;
    const L: number[] = [], end = d.cut[0] + d.dy / d.cut[1] + 8; for (let l = d.cut[0] - 0.02, w = 0.5; l < end; l += w, w = Math.min(1.3, w * 1.18)) L.push(l); L.push(end);
    const ns = Math.ceil((b - a) / DS), M = L.length, n = (ns + 1) * M, pos = new Float32Array(n * 3), lat = new Float32Array(n), lawn = new Float32Array(n * 3).fill(1), rgb = [1, 1, 1], index: number[] = [];
    for (let i = 0; i <= ns; i++) for (let j = 0; j < M; j++) {
      const s = a + ((b - a) * i) / ns, p = route.offset(s, L[j] * side), v = i * M + j;
      pos.set([p.x, j === M - 1 ? field.height(p.x, p.z) - 0.4 : cutHeight(field, p.x, p.z), p.z], v * 3); lat[v] = L[j]; if (tint) lawn.set(tint(p.x, p.z, rgb), v * 3);
      if (i < ns && j < M - 1) { const q = [v, v + 1, v + M, v + M, v + 1, v + M + 1]; index.push(...(side > 0 ? q : q.reverse())); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('lat', new THREE.BufferAttribute(lat, 1)); if (tint) g.setAttribute('lawn', new THREE.BufferAttribute(lawn, 3)); g.setIndex(index); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.layers.enable(1); m.renderOrder = 3; group.add(m);
  }
  return group;
}
