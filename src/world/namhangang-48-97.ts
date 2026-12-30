import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, cyl, merge, T } from './geo';
import { inkNow, canvasTexture } from './textures';
import { weathered } from './weather';

/** 48~97km 의 세울 것(자리는 sections/namhangang-48-97.ts). 모양은 참고 자료, 자리는 참고 자료, 높이는 어림이다 */
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });

/** 50.32~50.65km 옛 비상 활주로: 두 줄로 늘어놓은 녹슨 쇠 바리케이드와 가운데의 검은 말뚝(2026-09 참고 자료). 바리케이드는 참고 자료에서 17.6m 마다 놓인 3.4m 네모다 */
export function runway50(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 50500, rust = new BeamBatch(), ochre = new BeamBatch();
  const P = (s: number, l: number, h: number) => { const q = R.offset(base + s, l); return new THREE.Vector3(q.x, R.at(base + s).y + h, q.z); };
  for (let i = 0; i < 19; i++) for (const l of [-17, 5.3]) {
    const s = 50324.5 + i * 17.6;
    // 옆으로 길게 누운 세모 틀 두 벌: 바닥 틀, 등마루, 엇갈린 다리
    for (const o of [-0.95, 0.95]) {
      const u = s + o, L = 1.75; for (const e of [-0.55, 0.55]) rust.add(P(u + e, l - L, 0.06), P(u + e, l + L, 0.06), 0.1);
      rust.add(P(u, l - L, 1.05), P(u, l + L, 1.05), 0.1);
      for (let k = 0; k <= 5; k++) { const x = l - L + (k * 2 * L) / 5, b = k % 2 ? ochre : rust; for (const e of [-0.55, 0.55]) { b.add(P(u + e, x, 0.05), P(u, x, 1.08), 0.09); if (k < 5) (k % 2 ? rust : ochre).add(P(u + e, x, 0.08), P(u, x + (2 * L) / 5, 1.04), 0.07); } }
    }
  }
  g.add(rust.build(std('#6b4a38')), ochre.build(std('#b2995a')));
  const posts: THREE.BufferGeometry[] = []; for (let s = 50312; s < 50930; s += 8) { const p = P(s, -4.7, 0); posts.push(...[cyl(0.06, 0.07, 0.8, 10, '#2c2b2a', T(0, 0.4, 0)), ...[0.42, 0.56, 0.7].map((y) => cyl(0.072, 0.072, 0.05, 10, '#cfcabd', T(0, y, 0)))].map((q) => q.applyMatrix4(T(p.x, p.y, p.z)))); }
  const m = new THREE.Mesh(merge(posts), std('#ffffff', { vertexColors: true })); m.castShadow = m.receiveShadow = true; g.add(m);
}

/** 덩굴 한 장: 밑변이 빽빽하고 윗변으로 갈수록 성기다(가로 7m) */
export const leafFace = (seed: number, W = 1024, H = 384) => canvasTexture(W, H, (c) => {
    let q = seed; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; c.clearRect(0, 0, W, H);
    const top = (x: number) => H * (0.2 + 0.13 * Math.sin((x / W) * 6.283 * 2 + seed) + 0.08 * Math.sin((x / W) * 6.283 * 5));
    for (let i = 0; i < (8600 * H) / 384; i++) { const x = r() * W, y = H - Math.pow(r(), 0.8) * H, t = top(x); if (y < t || (y < t + H * 0.3 && r() < 0.45)) continue; const a = 3.5 + r() * 5, l = 15 + r() * 17 + (1 - y / H) * 8; c.fillStyle = `hsl(${74 + r() * 26},${34 + r() * 18}%,${l + 3}%)`; for (const o of [0, W, -W]) { c.beginPath(); c.ellipse(x + o, y, a, a * 0.72, r() * 3.14, 0, 6.29); c.fill(); } }
  }, true);
/** 철조망이나 담에 얇게 붙은 덩굴 한 면. 아래가 빽빽하고 위로 갈수록 성기며 윗가장자리는 들쭉날쭉하다 */
export function vines(field: TerrainField, g: THREE.Group, from: number, to: number, lat: number, base: (s: number) => number, h: number, seed: number) {
  const R = field.route, map = leafFace(seed);
  const n = Math.max(1, Math.round((to - from) / 3)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const s = from + ((to - from) * i) / n, p = R.offset(s, lat), y = base(s); pos.push(p.x, y, p.z, p.x, y + h, p.z); uv.push((s - from) / 7, 0, (s - from) / 7, 1); if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std('#ffffff', { map, alphaTest: 0.5, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
}

/** 94.4~94.56km 오른쪽: 낮은 콘크리트 벽 위의 쇠 기둥과 가로줄(낙석 막이). 덩굴이 타고 올랐다(2026-10 참고 자료) */
export function wire94(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 94480, P = (s: number, h: number) => { const q = R.offset(base + s, 3.66); return new THREE.Vector3(q.x, R.at(base + s).y + 0.8 + h, q.z); }, post = new BeamBatch(), wire = new BeamBatch();
  for (let s = 94400; s <= 94553; s += 3) { post.add(P(s, 0), P(s, 2.5), 0.09); if (s < 94551) for (let k = 0; k < 9; k++) wire.add(P(s, 0.15 + k * 0.28), P(s + 3, 0.15 + k * 0.28), 0.016); }
  g.add(post.build(weathered(std('#a7aaa8', { metalness: 0.3 }), 0.5)), wire.build(std('#8d918f', { metalness: 0.3 })));
  vines(field, g, base + 94400, base + 94553, 3.6, (s) => R.at(s).y + 0.55, 2.7, 94);
}

/** 96.5km 왼쪽의 뾰족하게 다듬은 측백 다섯 그루 */
export function thuja96(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, L: THREE.BufferGeometry[] = []; let q = 965; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (const [i, s] of [96501.6, 96503.5, 96505.3, 96507.1, 96508.8].entries()) {
    const p = R.offset(at - 96500 + s, -7.7), H = 2.7 + (i % 3) * 0.2, geo = new THREE.LatheGeometry([[0.02, 0.08], [0.5, 0.12], [0.66, 0.5], [0.62, 1.0], [0.48, 1.6], [0.3, 2.15], [0.12, 2.55], [0, 2.75]].map(([a, b]) => new THREE.Vector2(a, (b * H) / 2.75)), 22), P = geo.attributes.position;
    for (let k = 0; k < P.count; k++) { const a = Math.atan2(P.getZ(k), P.getX(k)), m = 1 + 0.07 * Math.sin(a * 5 + k * 1.7 + i) + 0.05 * Math.sin(a * 9 + i * 2); P.setX(k, P.getX(k) * m); P.setZ(k, P.getZ(k) * m); }
    geo.computeVertexNormals(); L.push(geo.applyMatrix4(T(p.x, field.height(p.x, p.z), p.z, i * 1.3)));
  }
  const map = inkNow(canvasTexture(256, 512, (c) => { c.fillStyle = '#1f3315'; c.fillRect(0, 0, 256, 512); for (let i = 0; i < 5200; i++) { c.strokeStyle = `hsl(${88 + r() * 22},${34 + r() * 16}%,${13 + r() * 20}%)`; c.lineWidth = 1.6; const x = r() * 256, y = r() * 512, d = (r() - 0.5) * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - 6 - r() * 8); c.stroke(); } }, true)); map.repeat.set(2, 1);
  const m = new THREE.Mesh(mergeGeometries(L)!, std('#ffffff', { map, roughness: 0.95 })); m.castShadow = m.receiveShadow = true; g.add(m);
}
