import * as THREE from 'three';
import { rng } from '../core/math';
import { CRAG_WORKS, ROCK_WORKS } from '../sections/bukhangang.works';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 북한강 13~50번 지점의 낱낱 시설. 자리와 크기는 참고 자료 화소에서 재거나 어림했다 */
export function buildSpots2({ has, V, put, bar, mesh, group }: SpotKit & { water: number }) {
  // 13번 왼쪽: 밑은 구멍 뚫린 초록 천, 위는 성긴 그물인 울타리
  if (has(3480)) {
    const cloth = (a: number, b: number, map: THREE.Texture, clear: boolean) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = []; let n = 0;
      for (let s = 3430; s <= 3640; s += 3, n++) { for (const h of [a, b]) { const p = V(s, -3.35, h, true); pos.push(p.x, p.y, p.z); uv.push(s / 0.9, (h - a) / 0.9); } if (s + 3 <= 3640) idx.push(n * 2, n * 2 + 1, n * 2 + 2, n * 2 + 1, n * 2 + 3, n * 2 + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, side: THREE.DoubleSide, map, transparent: clear, alphaTest: clear ? 0.3 : 0 }), true);
    };
    cloth(0.15, 1.45, canvasTexture(256, 256, (g) => { g.fillStyle = '#1f6d4c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#123f2c'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 7, 0, 7); g.fill(); } }, true), false);
    cloth(1.45, 2.55, canvasTexture(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = '#4f7f6a'; g.lineWidth = 5; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }, true), true);
    for (let s = 3430; s <= 3640; s += 3) bar(s, 'net', 'bar', V(s, -3.35, -0.2, true), V(s, -3.35, 2.6, true), 0.06);
    // 오른쪽 흙 갓길의 등받이 없는 긴 의자
    for (const s of [3508.5, 3511.5, 3530, 3533]) put(s, 3.9, [box(0.42, 0.07, 1.6, '#6d5a48', T(0, 0.44, 0)), ...[-0.55, 0.55].map((z) => box(0.36, 0.42, 0.08, '#4c4a46', T(0, 0.21, z)))]);
  }
  // 15번 오른쪽 낮은 나무 울타리. 왼쪽 비닐하우스는 참고 자료에서 뜬 자리(core/bukhangang-y00-at.ts)에 세운다
  if (has(4106)) {
    for (let s = 4092; s < 4112; s += 2.5) { bar(s, 'wood', 'bar', V(s, 5.6, -0.2, true), V(s, 5.6, 0.75, true), 0.1); bar(s, 'wood', 'bar', V(s, 5.6, 0.62, true), V(s + 2.5, 5.6, 0.62, true), 0.08); }
  }
  // 16번: 가로로 땜질한 짙은 붉은 띠
  if (has(4397)) { const g: THREE.BufferGeometry[] = []; const p = [[4395, -1.6], [4395, 1.6], [4396.7, 1.6], [4396.7, -1.6]].map(([s, l]) => V(s, l, 0.013)), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => [p[i].x, p[i].y, p[i].z]), 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.push(q); mesh(q, weathered(new THREE.MeshStandardMaterial({ color: '#9c4a35', roughness: 0.9, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), 1.4)); }
  // 20번 오른쪽 길가의 노란 현수막. 물에 뜬 흰 배는 최근 참고 자료에 없고, 지금 있는 것은 core/bukhangang-y05-at.ts 에 있다
  if (has(5581)) {
    put(5600, 3.3, [box(0.95, 1.7, 0.03, '#d9bf2c', T(0, 1.35, 0)), ...[-0.5, 0.5].map((x) => cyl(0.025, 0.025, 2.3, 8, '#8f9494', T(x, 1.15, 0)))]);
  }
  // 21번 오른쪽: 기울어진 쇠 기둥, 노란 표지와 파란 길 이름판
  if (has(5887)) { put(5887.4, 4.3, [cyl(0.06, 0.07, 5.2, 10, '#a9adac', T(0, 2.6, 0, 0, 0.03, -0.04))]); put(5892, 2.5, [cyl(0.04, 0.04, 2.9, 10, '#a9adac', T(0, 1.45, 0)), box(0.6, 0.9, 0.04, '#d8a81f', T(0, 2.3, 0)), box(0.9, 0.22, 0.04, '#2f56a6', T(-0.45, 2.4, 0.06))]); }

  // 34·50·58번 왼쪽: 돋운 비탈(BANK_WORKS)에 박힌 뭉툭한 돌. 크기와 돌린 각을 섞고 줄을 흩뜨린다. 가로세로 비는 1~1.5
  const rocks = new Map<number, THREE.BufferGeometry[]>(), tones = ['#9c9d9b', '#aeaeab', '#8b8c8a', '#a09c90', '#b5b5b1'];
  const browns = ['#8a7a63', '#75654f', '#988a74', '#6b5d4b', '#857867'], hues = { brown: browns, slate: ['#7f7f7c', '#8d8d89', '#727270', '#857f74', '#96938c'], dark: ['#4f4b45', '#5d5850', '#45423d', '#666056', '#57524a'] };
  const rough = () => new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, vertexColors: true, flatShading: true, map: canvasTexture(256, 256, (g) => { const r = rng(34); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { const v = r() < 0.5 ? 60 + r() * 60 : 235 + r() * 20; g.fillStyle = `rgba(${v},${v},${v},${0.06 + r() * 0.16})`; g.fillRect(r() * 256, r() * 256, 4 + r() * 44, 1.5 + r() * 8); } }, true) }), craggy = () => { const m = weathered(rough(), 1); (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide; return m; };
  for (const [a, b, l0, tiers, size, step, bare, tone] of ROCK_WORKS) {
    const r = rng(Math.round(a));
    for (let k = 0; k < tiers; k++) for (let s = a + r() * 1.2; s < b;) {
      const H = size * (0.7 + r() * 0.65), L = H * (0.95 + r() * 0.4), D = H * (0.85 + r() * 0.25); s += L * 0.92 + (bare ? r() * r() * bare * 2 * size + (r() < 0.3 ? bare * size : 0) : 0); if (!has(s)) continue;
      // 둥근 덩어리를 아무 방향의 평면 열한 개로 깎아 뭉툭한 면을 만든다
      const g = new THREE.IcosahedronGeometry(0.62, 1), q = g.attributes.position, cuts = Array.from({ length: 11 }, (_, i) => { const z = i < 6 ? 0 : r() * 2 - 1, t = r() * 6.283, c = Math.sqrt(1 - z * z), n = i < 6 ? new THREE.Vector3(+(i >> 1 === 0), +(i >> 1 === 1), +(i >> 1 === 2)).multiplyScalar(i & 1 ? 1 : -1).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.45)).normalize() : new THREE.Vector3(c * Math.cos(t), z, c * Math.sin(t)); return [n, 0.42 + r() * 0.12] as const; }), v = new THREE.Vector3();
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); for (const [n, d] of cuts) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o); } q.setXYZ(i, v.x, v.y, v.z); }
      const l = l0 - k * step + (r() - 0.5) * step * (bare ? 0.8 : 0.35), p = V(s, l, 0, true), n = V(s + 0.5, l, 0, true);
      const heap = Math.floor(s / 40); if (!rocks.has(heap)) rocks.set(heap, []); rocks.get(heap)!.push(tint(g, (tone ? hues[tone] : tones)[Math.floor(r() * 5)], T(p.x, p.y + H * ((bare ? 0.2 : 0.1) + r() * 0.18), p.z, Math.atan2(n.x - p.x, n.z - p.z) + (r() - 0.5) * 0.9, (r() - 0.5) * 0.35, (r() - 0.5) * 0.35, D, H, L)));
    }
  }
  // 40.95km 왼쪽 야구 연습장의 파란 그물(2026년 8월 참고 자료, 높이는 어림). 자리는 hall410 모형과 같은 틀
  if (has(40956)) {
    const y = V(40956, 0, 0).y, P = (x: number, d: number, h: number) => new THREE.Vector3(18351 - 0.9135 * x + 0.4067 * d, y + h, -31604 + 0.4067 * x + 0.9135 * d), q = [[0.2, 5.6], [12.3, 5.6], [12.3, 25], [0.2, 25]], pos: number[] = [], uv: number[] = [];
    q.forEach(([x, d], i) => { const [X, D] = q[(i + 1) % 4], n = i % 2 ? 3 : 2, L = Math.hypot(X - x, D - d);
      for (let k = 0; k < n; k++) { const at = (t: number) => [x + (X - x) * t, d + (D - d) * t] as const, [a, b] = [at(k / n), at((k + 1) / n)]; bar(40956, 'pale', 'tube', P(...a, 0), P(...a, 8), 0.11); for (const h of [3.6, 5.6]) bar(40956, 'pale', 'tube', P(...a, h), P(...b, h), 0.06);
        for (let j = 0; j < 4; j++) { const [u, v] = [j / 4, (j + 1) / 4], sag = (t: number) => 7.9 - 2.4 * t * (1 - t), c = [P(...at((k + u) / n), 1), P(...at((k + v) / n), 1), P(...at((k + v) / n), sag(v)), P(...at((k + u) / n), sag(u))], w = [(k + u) / n, (k + v) / n, (k + v) / n, (k + u) / n]; for (const m of [0, 1, 2, 0, 2, 3]) { pos.push(c[m].x, c[m].y, c[m].z); uv.push(w[m] * L, c[m].y - y); } } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false, map: canvasTexture(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.fillStyle = 'rgba(70,140,185,0.16)'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(48,112,160,0.75)'; c.lineWidth = 3; for (let i = 0; i <= 256; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); } }, true) }));
  }
  // 62.0km 인공 바위벽: 밑단과 네 단으로 물러나는 거친 면에, 북쪽으로 기운 뾰족한 각기둥 바위들을 서로 물리게 박아 한 덩어리로 만든다
  for (const [a, b, l0, top] of CRAG_WORKS) { if (!has(a) || !has(b)) continue;
    const r = rng(620), side = Math.sign(l0), pos: number[] = [], col: number[] = [], uv: number[] = [], C = (h: string) => new THREE.Color(h), hue = ['#a49d93', '#a99a8f', '#9b968d', '#b0a297', '#9f9187', '#99958d', '#a59d8f'].map(C);
    const wash = (s: number) => Math.min(1, 0.35 + Math.min(s - a, b - s) / 7), set = (v: number) => (v < 1.6 ? 0 : 0.5 + Math.floor((v - 1.6) / 1.7) * 0.85), at = (s: number, v: number, out: number) => { const o = V(s, l0 + side * (set(v) - out), 0, true); return new THREE.Vector3(o.x, V(s, l0 + 0.4, 0, true).y - 0.2 + v, o.z); };
    const tri = (p: THREE.Vector3, q: THREE.Vector3, o: THREE.Vector3, c: THREE.Color, dim: [number, number, number]) => { [p, q, o].forEach((v, k) => { pos.push(v.x, v.y, v.z); col.push(c.r * dim[k], c.g * dim[k], c.b * dim[k]); uv.push(v.y / 1.9, (v.x + v.z) / 2.3); }); };
    // 바탕 면
    const n = Math.round((b - a) / 0.8), rows = [0, 0.75, 1.59, 1.61, 2.4, 3.29, 3.31, 4.1, 4.99, 5.01, 5.8, 6.69, 6.71, 7.5], grid = Array.from({ length: n + 1 }, (_, i) => { const s = a + ((b - a) * i) / n, k = wash(s); return rows.filter((v) => v <= top * 0.86).map((v) => at(s, v * k, (r() - 0.35) * (v < 1.6 ? 0.22 : 0.5))); });
    for (let i = 0; i < n; i++) for (let k = 0; k < grid[0].length - 1; k++) { const c = k < 2 ? C('#989286').multiplyScalar(0.9 + r() * 0.14) : hue[Math.floor(r() * 7)].clone().multiplyScalar(0.66), [p, q, o, t] = [grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1]], d: [number, number, number] = [0.8, 0.95, 1]; if ((i + k) % 2) { tri(p, q, t, c, d); tri(q, o, t, c, d); } else { tri(p, q, o, c, d); tri(p, o, t, c, d); } }
    // 바위: 여섯모 단면을 흩뜨려 세 토막으로 올리고 끝을 날로 모은다
    for (let row = 0; row < 4; row++) for (let s = a + r(); s < b - 0.6; ) {
      const k = wash(s), v0 = (1.65 + row * 1.6 + (r() - 0.3) * 1.3) * k, big = r() < 0.3, L = (big ? 3.2 + r() * 2 : 1.1 + r() * 1.5) * k, w = L * (big ? 0.17 + r() * 0.1 : 0.24 + r() * 0.2), d = big ? 0.8 + r() * 0.5 : 0.4 + r() * 0.4, lean = -0.08 + r() * 0.8, tip = 0.04 + r() * 0.1, c = hue[Math.floor(r() * 7)], twist = (r() - 0.5) * 0.9, bias = (r() - 0.5) * w * 1.1;
      const ring = Array.from({ length: 6 }, (_, i) => { const t = (i / 6) * 6.283 + twist + (r() - 0.5) * 0.5; return [Math.cos(t) * w * (0.85 + r() * 0.35), Math.sin(t) * d * (0.85 + r() * 0.35)] as const; });
      const lift = (x: number, z: number, y: number) => { const X = x * Math.cos(lean) + y * Math.sin(lean), Y = -x * Math.sin(lean) + y * Math.cos(lean), g = at(s + X, v0, 0), o = at(s + X, v0, 1); return new THREE.Vector3(g.x + (o.x - g.x) * (z - y * 0.24), g.y + Y - 0.35, g.z + (o.z - g.z) * (z - y * 0.24)); };
      const body = ([[0, 1.05, 0], [0.4, 1.08, 0.12], [0.68, 0.72, 0.5], [1, tip, 1]] as const).map(([y, q, m]) => ring.map(([x, z]) => lift(x * q + bias * m, z * q + (r() - 0.5) * 0.1, L * (y - (y === 1 ? r() * 0.05 : y ? (r() - 0.5) * 0.12 : 0)))));
      for (let h = 0; h < 3; h++) for (let i = 0; i < 6; i++) { const e = (i + 1) % 6, f = c.clone().multiplyScalar(0.84 + r() * 0.3), g = [0.55, 0.88, 1, 1.06], [p, q, o, t] = [body[h][i], body[h][e], body[h + 1][e], body[h + 1][i]]; tri(p, o, q, f, [g[h], g[h + 1], g[h]]); tri(p, t, o, f.clone().multiplyScalar(0.95 + r() * 0.1), [g[h], g[h + 1], g[h + 1]]); }
      for (let i = 1; i < 5; i++) tri(body[3][0], body[3][i + 1], body[3][i], c, [1.05, 1.05, 1.05]);
      s += w * (0.9 + r() * r() * 2.4);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); mesh(g, craggy(), true);
  }
  // 40m 씩 나눠 보이는 묶음만 그린다
  if (rocks.size) { const stone = weathered(rough(), 1); for (const q of rocks.values()) mesh(merge(q), stone, true); }
  // 43번 길 끝 오른쪽: 길을 따라 선 이층 건물. 유리와 짙은 띠, 앞마구리는 갈색 벽. 자리는 참고 자료 화소에서 어림
  if (has(12520)) put(12520, 10.5, [box(8, 7, 46, '#8d8a84', T(0, 3.5, 0)), box(8.1, 6.9, 0.2, '#7d5f50', T(0, 3.5, -23.02)), box(8.4, 0.3, 46.4, '#5c5f61', T(0, 7.05, 0)), ...[1.5, 4.9].flatMap((y) => Array.from({ length: 15 }, (_, i) => box(0.12, y < 3 ? 2.4 : 1.8, 2.5, i % 4 === 3 ? '#a9a59b' : '#3f4d52', T(4.02, y, -21 + i * 3)))), box(0.3, 0.5, 46, '#4a4c4e', T(4.1, 3.4, 0))]);
  // 50번 왼쪽: 돌 축대 위의 콘크리트 바닥과 항아리, 돌계단, 삼각 표지, 세운 안내판. 오른쪽 디딤돌과 가로등
  if (has(14525)) {
    const jar = (x: number, z: number, k: number) => tint(new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.52, 0.35], [0.56, 0.62], [0.42, 0.95], [0.34, 1], [0.4, 1.04], [0.3, 1.12], [0, 1.16]].map(([a, b]) => new THREE.Vector2(a, b)), 18), '#2b2320', T(x, 0.4, z, 0, 0, 0, k, k, k));
    put(14528, -6.8, [box(3.2, 1.3, 11, '#a6a094', T(0, -0.25, 0)), jar(-0.4, 0.2, 0.52), jar(0.7, 0.9, 0.36), jar(-0.8, 0.9, 0.28), jar(-0.8, 1.45, 0.27)]);
    put(14537.6, -5.4, Array.from({ length: 7 }, (_, i) => box(0.42, 0.2, 1.3, '#a39c8d', T(-1.4 + i * 0.4, 0.12 + i * 0.2, 0)))); // 계단은 길에서 왼쪽 위로 오른다
    const tri = new THREE.CylinderGeometry(0.52, 0.52, 0.04, 3); tri.rotateX(Math.PI / 2); put(14537, -3.3, [cyl(0.035, 0.035, 2.3, 10, '#a9adac', T(0, 1.15, 0)), tint(tri, '#a4a8a6', T(0, 2.3, 0))]);
    put(14540.5, -2.9, [box(0.62, 1.7, 0.06, '#d9dad6', T(0, 0.9, 0)), box(0.56, 0.7, 0.07, '#6c7f99', T(0, 1.25, 0))]);
    // 오른쪽 박석 바닥은 bukhangang-certs.ts 가 깐다
    for (const s of [14543, 14583, 14623]) put(s, 4.4, [cyl(0.05, 0.08, 6.6, 12, '#6d7272', T(0, 3.3, 0)), box(1, 0.06, 0.06, '#6d7272', T(0.45, 6.5, 0)), box(0.5, 0.08, 0.2, '#8b9090', T(1, 6.47, 0))]);
  }
  void group;
}
