import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, T } from './geo';
import { shelterYard } from './namhangang-yp';
import { weathered } from './weather';

/** 29.5~29.75km 양평 미술관 앞의 전봇대 둘과 전깃줄, 태양광 표시판, 갓 쓴 가로등, 자전거 보관대와 화장실 건물(2026년 9월 참고 자료).
 *  자리는 참고 자료 두세 장의 방향을 겹쳐 쟀고 높이는 어림이다. 표시판의 글과 상호는 넣지 않는다. 좌표는 [15450, 4530] 에서 잰 [동, 북] m */
export function museumYard(field: TerrainField, g: THREE.Group) {
  shelterYard(field, g);
  const bits: THREE.BufferGeometry[] = [], at = (e: number, n: number, az = 0) => T(15450 + e, field.height(15450 + e, 4530 - n), 4530 - n, (-az * Math.PI) / 180);
  const put = (m: THREE.Matrix4, ...l: THREE.BufferGeometry[]) => { for (const q of l) bits.push(q.applyMatrix4(m)); };
  // 전봇대: 가로대 셋과 애자. 줄은 두 기둥 사이에 처진다
  const poles = [[-13, 54.5, 12.4, 62], [-58, 26.5, 11.6, 62]], tops = poles.map(([e, n, h, az]) => {
    const m = at(e, n, az); put(m, cyl(0.11, 0.18, h, 12, '#a7a49b', T(0, h / 2 - 0.1, 0)), ...[0.4, 1.3, 2.5].flatMap((d, i) => [box(0.08, 0.08, i === 2 ? 1.2 : 2, '#7c8082', T(0, h - d, 0)), ...(i === 2 ? [-0.45, 0.45] : [-0.9, -0.4, 0.4, 0.9]).map((z) => cyl(0.05, 0.06, 0.2, 6, '#5c5450', T(0, h - d + 0.14, z)))]), ...[0.9, 1.15, 1.4, 1.65].map((y, i) => cyl(0.182, 0.184, 0.25, 12, i % 2 ? '#26261f' : '#c9a42b', T(0, y, 0))));
    return [[-0.9, h - 0.18], [0, h - 0.18], [0.9, h - 0.18], [-0.4, h - 1.1], [0.4, h - 1.1], [0.1, h - 3.4]].map(([z, y]) => new THREE.Vector3(0, y, z).applyMatrix4(m));
  });
  const wire = new BeamBatch(); tops[0].forEach((a, k) => { const b = tops[1][k], v = (i: number) => a.clone().lerp(b, i / 12).setY(a.y + ((b.y - a.y) * i) / 12 - 4 * (0.7 + k * 0.07) * (i / 12) * (1 - i / 12)); for (let i = 0; i < 12; i++) wire.add(v(i), v(i + 1), k > 4 ? 0.035 : 0.018); });
  // 태양광 표시판: 네모 기둥 꼭대기의 기운 판과 그 밑의 파란 판
  put(at(-41.8, 33.8, 48), box(0.13, 5.4, 0.13, '#6f7678', T(0, 2.7, 0)), box(1.5, 0.05, 1, '#27395c', T(0, 5.6, 0, 0, 0.5)), box(1.6, 0.03, 1.1, '#c4c9ca', T(0, 5.57, 0.01, 0, 0.5)), box(1.3, 0.7, 0.05, '#2b62a8', T(0, 2.9, 0.1)), box(0.4, 0.5, 0.24, '#d5d7d4', T(0, 1.7, 0.12)));
  put(at(-54.6, 30.5, 60), box(0.13, 5, 0.13, '#8d9394', T(0, 2.5, 0)), box(1.3, 0.05, 0.9, '#27395c', T(0, 5.2, 0, 0, 0.5)), box(0.35, 0.45, 0.22, '#d5d7d4', T(0, 3, 0.12)));
  // 넓은 갓을 쓴 가로등
  for (const [e, n] of [[-33.2, 29], [-53.5, 7], [-39.6, -7.4], [-68, -14.5], [-89.5, -35]]) put(at(e, n), cyl(0.05, 0.075, 4.4, 10, '#777d7e', T(0, 2.2, 0)), cyl(0.09, 0.09, 0.5, 10, '#5f6566', T(0, 0.25, 0)), cyl(0.1, 0.07, 0.34, 10, '#dcdccf', T(0, 4.5, 0)), cyl(0.5, 0.12, 0.16, 18, '#8c9293', T(0, 4.76, 0)));
  // 자전거 보관대: 나무 기둥과 기운 지붕(큰 벽 앞), 화장실 앞의 투명 지붕(찻길 네거리)
  const rack = (m: THREE.Matrix4, w: number, wood: boolean) => { const c = wood ? '#5b3f33' : '#5d6468', n = wood ? 3 : 5; put(m, ...Array.from({ length: n }, (_, i) => -w / 2 + 0.1 + (i * (w - 0.2)) / (n - 1)).flatMap((x) => [box(0.11, 2.2, 0.11, c, T(x, 1.1, -0.75)), box(0.09, 0.09, 2.1, c, T(x, 2.26, 0, 0, -0.12))]), box(w + 0.3, 0.05, 2.2, wood ? '#4a352c' : '#aab4b8', T(0, 2.36, 0, 0, -0.12)), ...Array.from({ length: Math.floor(w / 0.85) }, (_, i) => [-0.16, 0.16].map((x) => box(0.05, 0.75, 0.05, wood ? '#8d9394' : '#2f62a6', T(-w / 2 + 0.55 + i * 0.85 + x, 0.37, 0.35)))).flat(), ...Array.from({ length: Math.floor(w / 0.85) }, (_, i) => box(0.37, 0.05, 0.05, wood ? '#8d9394' : '#2f62a6', T(-w / 2 + 0.55 + i * 0.85, 0.76, 0.35)))); };
  rack(at(-38.6, -4.6, 0), 4.6, true); rack(at(32, 48.2, 0).multiply(T(0, 0, 0, Math.PI)), 7.4, false);
  put(at(32.2, 44), box(8, 2.9, 3.4, '#c9ccca', T(0, 1.45, 0)), box(8.4, 0.16, 3.8, '#4f5558', T(0, 2.98, 0)), box(8.02, 0.5, 3.42, '#59605f', T(0, 0.25, 0)), box(0.9, 2, 0.06, '#6f787b', T(-2.4, 1.1, -1.7)), box(0.9, 2, 0.06, '#6f787b', T(2.4, 1.1, -1.7)));
  const mesh = (q: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); };
  mesh(merge(bits), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }), 0.6));
  const w = wire.build(new THREE.MeshStandardMaterial({ color: '#2b2c2d', roughness: 0.8 })); if (w) g.add(w);
}
