import * as THREE from 'three';
import { fromDam, RECTS } from '../core/hagudduk-ground';
import type { SiteGround } from '../core/site-ground';
import type { TerrainField } from '../core/terrain-field';

/** 옹벽처럼 땅이 끊기는 자리의 촘촘한 땅. 둘레의 성긴 땅과 같은 재질을 쓴다 */
export function siteMesh(field: TerrainField, site: SiteGround, material: THREE.Material, tint: ((x: number, z: number, out: number[]) => number[]) | null) {
  const zs: number[] = [], us: number[] = [], run = (l: number[], a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); for (let i = 0; i < n; i++) l.push(a + ((b - a) * i) / n); };
  run(zs, -38, -14, 2); run(zs, -14, -6.9, 0.7); run(zs, -6.9, 18.87, 0.45); run(zs, 18.87, 57.46, 2.4); run(zs, 57.46, 80, 1); run(zs, 80, 128, 2); zs.push(128);
  // 앞쪽 칸은 배수로 끝(0)에서 옹벽(1)까지의 비율, 뒤쪽은 옆 거리
  run(us, 0, 0.12, 0.03); run(us, 0.12, 1, 0.04); us.push(1); const front = us.length; const xs: number[] = []; run(xs, 19.45, 24, 0.9); run(xs, 24, 46, 2); run(xs, 46, 72, 3.2); xs.push(72);
  const W = front + xs.length, pos: number[] = [], lat: number[] = [], lawn: number[] = [], idx: number[] = [], rgb = [1, 1, 1];
  const X = (i: number, z: number) => { const e = site.edge(z); return i < front ? e + us[i] * (19.1 - e) : xs[i - front]; };
  const add = (x: number, z: number, drop = 0) => { const [wx, wz] = site.world(x, z), h = field.route.nearest(wx, wz, 30); pos.push(wx, field.height(wx, wz) + 0.02 - drop, wz); lat.push(h && !h.bridge ? h.d : 99); if (tint) lawn.push(...tint(wx, wz, rgb)); };
  for (const z of zs) for (let i = 0; i < W; i++) add(X(i, z), z);
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    const z = (zs[j] + zs[j + 1]) / 2, a = j * W + i, b = a + W; if (i === front - 1 && z > -6.9 && z < 57.46) continue; // 옹벽과 건물 뒷벽 속
    if (i < front && z > 18.87 && z < 57.46 && X(i, z) > 7.6) continue;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // 바깥 테두리의 치마
  const skirt = (l: [number, number][]) => { const k = pos.length / 3; for (const [x, z] of l) { add(x, z); add(x, z, 0.8); } for (let i = 0; i < l.length - 1; i++) { const a = k + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } };
  skirt(zs.map((z) => [X(0, z), z])); skirt(zs.map((z) => [72, z])); for (const z of [-38, 128]) skirt(Array.from({ length: W }, (_, i) => [X(i, z), z]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lat', new THREE.Float32BufferAttribute(lat, 1)); if (tint) g.setAttribute('lawn', new THREE.Float32BufferAttribute(lawn, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.enable(1); m.renderOrder = 3; m.userData.floor = true; return m;
}

/** 하굿둑 양 끝의 촘촘한 땅(core/hagudduk-ground.ts). 벽이 서는 줄에 칸을 맞춰 땅이 벽 밖으로 비집고 나오지 않는다 */
export function damMesh(field: TerrainField, material: THREE.Material, tint: ((x: number, z: number, out: number[]) => number[]) | null) {
  return RECTS.map((r) => {
    const cells = (a: number, b: number, own: number[]) => { const cuts = [a, ...own.filter((v) => v > a && v < b), b].sort((p, q) => p - q), l: number[] = []; for (let i = 1; i < cuts.length; i++) { const n = Math.max(1, Math.round((cuts[i] - cuts[i - 1]) / r.step)); for (let k = 0; k < n; k++) l.push(cuts[i - 1] + ((cuts[i] - cuts[i - 1]) * k) / n); } l.push(b); return l; };
    const us = cells(r.u0, r.u1, r.us), ws = cells(r.w0, r.w1, r.ws), W = us.length, pos: number[] = [], lat: number[] = [], lawn: number[] = [], idx: number[] = [], rgb = [1, 1, 1];
    const add = (u: number, w: number, drop = 0) => { const [x, z] = fromDam(u, w), h = field.route.nearest(x, z, 30); pos.push(x, field.height(x, z) - drop, z); lat.push(h && !h.bridge ? h.d : 99); if (tint) lawn.push(...tint(x, z, rgb)); };
    for (const w of ws) for (const u of us) add(u, w);
    for (let j = 0; j < ws.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const skirt = (l: [number, number][]) => { const k = pos.length / 3; for (const [u, w] of l) { add(u, w); add(u, w, 1.2); } for (let i = 0; i < l.length - 1; i++) { const a = k + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } };
    for (const w of [r.w0, r.w1]) skirt(us.map((u) => [u, w])); for (const u of [r.u0, r.u1]) skirt(ws.map((w) => [u, w]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lat', new THREE.Float32BufferAttribute(lat, 1)); if (tint) g.setAttribute('lawn', new THREE.Float32BufferAttribute(lawn, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.enable(1); m.renderOrder = 3; m.userData.floor = true; /* 바퀴가 이 땅 위에 선다 */ return m;
  });
}
