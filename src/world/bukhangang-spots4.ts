import * as THREE from 'three';
import { rng } from '../core/math';
import type { SpotKit } from './bukhangang-spots';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 북한강 105~143번의 낱낱 시설: 136번 정자, 과속방지턱 둘, 원형 교차로, 경강교 인증센터 둘레, 143번 쉼터.
 *  인증센터 둘레는 참고 자료(2026년 12월, 화소 0.25m)에서 자리를 재고 143-부스 참고 자료(2026년 8월)에서 모양과 높이를 보았다. 간판의 글은 옮기지 않는다 */
export function buildSpots4({ has, V, put, mesh, group }: SpotKit, ground: (x: number, z: number) => number, pave: { m: THREE.Material; dress: (g: THREE.BufferGeometry) => THREE.BufferGeometry } | null = null) {
  const paint = (k = 0.8) => weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), k);
  /** 네모 안을 잔잎으로 채운 산울타리. 속은 짙은 상자로 막는다 */
  const leaves = (list: { a: [number, number]; b: [number, number]; w: number; lo: number; hi: number; y: number }[], seed: number, per = 190) => {
    const pos: number[] = [], col: number[] = [], core: THREE.BufferGeometry[] = [], r = rng(seed), c = new THREE.Color();
    for (const q of list) {
      const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, H = q.hi - q.lo;
      core.push(box(Math.max(0.1, q.w - 0.16), H - 0.1, L - 0.1, '#1e2f14', T((q.a[0] + q.b[0]) / 2, q.y + (q.lo + q.hi) / 2 - 0.03, (q.a[1] + q.b[1]) / 2, Math.atan2(ux, uz))));
      const area = [L * H, L * H, L * q.w * 1.2, q.w * H, q.w * H], sum = area.reduce((m, v) => m + v, 0);
      for (let i = 0; i < sum * per; i++) {
        let k = 0, v = r() * sum; while (k < 4 && v > area[k]) v -= area[k++];
        const t = r() * L, e = (r() - 0.5) * q.w, h = r() * H, bump = 0.05 * Math.sin(t * 2.3) + 0.04 * Math.sin(t * 5.1 + h * 3) + (r() - 0.5) * 0.1;
        const [along, side, up] = k < 2 ? [t, (k ? 1 : -1) * (q.w / 2 + bump), h] : k === 2 ? [t, e, H + bump] : [k === 3 ? bump : L - bump, e, h];
        const x = q.a[0] + ux * along - uz * side, z = q.a[1] + uz * along + ux * side, y = q.y + q.lo + up, s = 0.045 + r() * 0.05, a = r() * 6.28, b = (r() - 0.5) * 2.2;
        const p = [Math.cos(a) * s, Math.sin(b) * s, Math.sin(a) * s], o = [-Math.sin(a) * s * 0.7, Math.cos(b) * s * 0.7, Math.cos(a) * s * 0.7];
        c.setHSL(0.26 + r() * 0.04, 0.42 + r() * 0.16, 0.13 + 0.15 * r() + 0.09 * (up / H)); for (const [m, n] of [[1, 0], [0, 1], [-1, 0], [1, 0], [-1, 0], [0, -1]]) { pos.push(x + p[0] * m + o[0] * n, y + p[1] * m + o[1] * n, z + p[2] * m + o[2] * n); col.push(c.r, c.g, c.b); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const o = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }), true); mesh(merge(core), paint(0));
    // 120m 밖에서는 잎이 한 점보다 작다. 여덟에 하나만 그려 멀리서 다시 돌아볼 때의 삼각형을 줄인다. 속의 짙은 상자는 그대로다
    g.computeBoundingSphere(); const mid = g.boundingSphere!.center.clone(), few = new THREE.BufferGeometry(), lod = new THREE.LOD(); g.translate(-mid.x, -mid.y, -mid.z);
    for (const k of ['position', 'color', 'normal']) { const s = g.getAttribute(k).array, d: number[] = []; for (let i = 0; i < s.length; i += 18 * 8) for (let j = i; j < i + 18; j++) d.push(s[j]); few.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); }
    const back = new THREE.Mesh(few, o.material); back.receiveShadow = true; for (const m of [o, back]) { m.position.set(0, 0, 0); m.matrixAutoUpdate = false; } lod.position.copy(mid); lod.addLevel(o, 0); lod.addLevel(back, 120); group.add(lod);
  };
  /** 땅을 따라 까는 다각형 바닥. pts 는 세상 좌표 */
  const slab = (pts: [number, number][], m: THREE.Material, up: number, k: number) => {
    const v2 = pts.map(([x, z]) => new THREE.Vector2(x, z)), tri = THREE.ShapeUtils.triangulateShape(v2, []).map((t) => t.map((i) => v2[i])), pos: number[] = [], uv: number[] = [];
    const cut = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => {
      const d = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], i = d.indexOf(Math.max(...d)); if (d[i] > 2) { const [p, q, o] = [[a, b, c], [b, c, a], [c, a, b]][i], h = p.clone().add(q).multiplyScalar(0.5); cut(p, h, o); cut(h, q, o); return; }
      const flip = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; for (const p of flip ? [a, c, b] : [a, b, c]) { pos.push(p.x, ground(p.x, p.y) + up, p.y); uv.push(p.x / k, p.y / k); }
    };
    for (const [a, b, c] of tri) cut(a, b, c);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); mesh(pave && m === pave.m ? pave.dress(g) : g, m).userData.floor = true;
  };
  const speck = (base: string, seed: number, grid = 0) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, map: canvasTexture(512, 512, (g) => { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? `rgba(30,24,20,${r() * 0.16})` : `rgba(255,248,236,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } if (grid) { const q = 512 / grid; for (let j = 0; j < grid; j++) for (let i = -1; i < grid; i++) { const x = (i + (j % 2) * 0.5) * q; g.fillStyle = `rgba(${r() < 0.5 ? '255,235,220' : '40,20,16'},${r() * 0.1})`; g.fillRect(x, j * q, q, q); g.strokeStyle = 'rgba(40,28,24,0.4)'; g.lineWidth = 2; g.strokeRect(x, j * q, q, q); } } }, true) }), 1);

  // 57번 오른쪽 잔디밭: 세로 현수막(글은 비움), 긴 걸상 셋, 탁자 하나, 낮은 회색 판. 자리는 참고 자료 화소에서 재고 크기는 어림
  if (has(16722)) {
    const wood = '#6d6257', seat = (s: number, l: number, turn: number) => put(s, l, [box(1.5, 0.06, 0.38, wood, T(0, 0.45, 0)), ...[-0.6, 0.6].map((x) => box(0.08, 0.45, 0.34, '#4b4a47', T(x, 0.22, 0)))], turn, V(s, l, 0, true).y);
    seat(16722.5, 3.6, 1.4); seat(16733, 3.4, 1.4); seat(16739, 2.9, 1.4);
    put(16722, 4.3, [box(0.62, 2, 0.05, '#cfdde4', T(0, 1.1, 0)), box(0.62, 0.36, 0.06, '#4f93b8', T(0, 1.92, 0)), box(0.62, 0.5, 0.06, '#b9cf6a', T(0, 0.55, 0)), box(0.5, 0.08, 0.5, '#8d9092', T(0, 0.04, 0))], 0, V(16722, 4.3, 0, true).y);
    put(16734, 15.6, [box(1.9, 0.07, 0.8, wood, T(0, 0.74, 0)), ...[-0.68, 0.68].map((z) => box(1.9, 0.06, 0.28, wood, T(0, 0.44, z))), ...[-0.65, 0.65].map((x) => box(0.09, 0.72, 1.3, '#575048', T(x, 0.36, 0)))], 0, V(16734, 15.6, 0, true).y);
    put(16739, 14, [box(2.2, 1, 0.3, '#7d7b75', T(0, 0.55, 0)), box(2.5, 0.12, 0.6, '#8f8d86', T(0, 0.06, 0))], 0, V(16739, 14, 0, true).y);
  }
  // 136번 왼쪽: 가드레일 너머 개울가의 네모 정자(짙은 나무 기둥, 납작한 지붕)
  if (has(39548)) put(39548, -4.6, [box(3.2, 0.3, 3.2, '#6b625a', T(0, 0.05, 0)), ...[-1.35, 1.35].flatMap((x) => [-1.35, 1.35].map((z) => box(0.16, 2.6, 0.16, '#3a2c24', T(x, 1.4, z)))), box(3.7, 0.2, 3.7, '#33291f', T(0, 2.75, 0)), box(3.9, 0.08, 3.9, '#4a443c', T(0, 2.9, 0)), box(0.4, 0.08, 2.4, '#5b4636', T(1.1, 0.6, 0))]);

  // 원형 교차로 앞뒤의 과속방지턱: 노랑과 흰색을 비스듬히 칠했다. 140번은 참고 자료, 40.54km 는 참고 자료
  for (const [S, L, R] of [[40659.5, -4.25, 2.1], [40540.5, -4.3, 3]]) if (has(S + 1.5)) {
    const quad = (s0: number, s1: number, l0: number, l1: number, skew: number, up: number, c: string) => { const n = 6, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const t = i / n, s = s0 + (s1 - s0) * t, h = 0.075 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - S) / 3))) + up; for (const l of [l0, l1]) { const p = V(s, Math.min(R, Math.max(L, l + skew * t)), h); pos.push(p.x, p.y, p.z); } if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return tint(g, c, new THREE.Matrix4()); };
    const m = paint(1.2); m.side = THREE.DoubleSide; mesh(merge([quad(S, S + 3, L, R, 0, 0.022, '#cf9f22'), ...Array.from({ length: Math.round(R - L - 0.4) }, (_, i) => quad(S + 0.1, S + 2.9, L + 0.25 + i * 1.02, L + 0.75 + i * 1.02, i < 3 ? 0.5 : -0.5, 0.028, '#dcdad2'))]), m);
  }

  // ---------------- 자라섬 들머리의 원형 교차로 ----------------
  // 모두 참고 자료(2026년 12월, 화소 0.25m)에서 쟀다. 숫자는 섬 가운데에서 잰 [동쪽, 남쪽] m. 섬의 높이는 위에서 본 그림으로 알 수 없어 평평하게 두었다
  if (has(40604)) {
    const [cx, cz] = [18469.2, -31372.8], C = (q: number[][]): [number, number][] => q.map(([x, z]) => [cx + x, cz + z]);
    const ribbon = (q: number[][], w: number) => { const e = (k: number) => q.map(([x, z], i) => { const [a, b] = [q[Math.max(0, i - 1)], q[Math.min(q.length - 1, i + 1)]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / L) * k, z + ((b[0] - a[0]) / L) * k]; }); return [...e(w / 2), ...e(-w / 2).reverse()]; };
    const tar = pave?.m ?? speck('#66676a', 51), red = Object.assign(speck('#8d4f42', 42, 12), { polygonOffsetFactor: -8, polygonOffsetUnits: -16 }); // 낮은 눈높이에서 주차장 바닥에 묻히지 않게 앞으로 당긴다
    // 카페 옆 주차장
    slab(C([[-45.8, -49.5], [-31.3, -57], [-15.8, -62], [-14, -48.3], [-12.8, -38.3], [-11.8, -28.3], [-12.5, -17], [-16.8, -8.3], [-22.3, -3.8], [-38.8, 1.2], [-45.8, 0.5], [-41.3, -4.5], [-41.3, -18.3], [-46.3, -23.3], [-41.3, -28.3]]), tar, 0.03, 1);
    // 네 갈래가 만나는 찻길 바닥
    slab(C([[-12, -40.8], [-3, -40.8], [-2.3, -30.8], [-0.8, -25.3], [3.8, -19.3], [10, -14.5], [17.5, -11.5], [26.3, -10.5], [36.3, -12.8], [36.3, -3], [30, -2], [23.3, 1.8], [16.8, 7.5], [12, 14.3], [9, 21.8], [7.5, 29.3], [-0.8, 29.3], [-2, 23], [-4.8, 17.5], [-9.3, 13.5], [-15, 11], [-22.5, 9.8], [-31.3, 11.3], [-31.3, 2.8], [-26.3, 0.8], [-19.3, -2.8], [-14.3, -7.8], [-11.3, -14.5], [-10, -22], [-10.3, -30.8]]), tar, 0.04, 1);
    // 붉은 보도 둘과 남동쪽 회색 보도
    for (const q of [[[-51.3, 8.5], [-38.8, 5.3], [-28.8, 1.5], [-21.3, -2.3], [-16, -7], [-13, -13.3], [-11.8, -20.8], [-11.8, -28.3], [-12.8, -38.3], [-14, -48.3], [-15.3, -55.8]], [[-51.3, 16.8], [-38.8, 13.8], [-26.3, 11.3], [-17.5, 11.8], [-10.8, 14.5], [-5.8, 19], [-3, 24.8], [-2, 31.8]]]) slab(C(ribbon(q, 2.4)), red, 0.12, 2.4);
    slab(C(ribbon([[8.6, 36.8], [9.7, 26.8], [12.8, 16.8], [17.5, 9.3], [23.8, 3.3], [31.3, -0.5], [41.3, -2.5]], 1.7)), speck('#8a877e', 52, 8), 0.07, 2.4);
    // 가운데 섬은 bukhangang-certs.ts 가 그린다
    // 흰 점선 고리, 횡단보도 셋(동쪽 것은 아래 인증센터에서 그린다)
    const white = weathered(new THREE.MeshStandardMaterial({ color: '#c9c8c2', roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }), 1.3), arc = (r: number, a: number, b: number, w: number) => { const p = (k: number, t: number) => [Math.cos(t) * k, Math.sin(t) * k], m = (a + b) / 2; return [p(r, a), p(r, m), p(r, b), p(r + w, b), p(r + w, m), p(r + w, a)]; };
    for (let i = 0; i < 24; i++) slab(C(arc(15.6, (i / 24) * 2 * Math.PI, ((i + 0.45) / 24) * 2 * Math.PI, 0.14)), white, 0.055, 1);
    for (const [x, z, a, n] of [[-6, -26.3, -1.7, 8], [2.6, 24.5, -1.57, 8], [-25.6, 5.6, 2.9, 8]]) { const [ux, uz] = [Math.cos(a), Math.sin(a)]; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.95, q = (l: number, w: number) => [x + ux * l - uz * (o + w), z + uz * l + ux * (o + w)]; slab(C([q(-2, -0.24), q(2, -0.24), q(2, 0.24), q(-2, 0.24)]), white, 0.055, 1); } }
  }

  // ---------------- 경강교 인증센터(원형 교차로 북동쪽 모퉁이) ----------------
  if (has(40605)) {
    // B 는 두 그늘막의 가운데. 아래 자리는 모두 B 에서 잰 [동쪽, 남쪽] m
    const b = { x: 18493.5, z: -31389.9 }, at = ([x, z]: number[]): [number, number] => [b.x + x, b.z + z], G = (x: number, z: number) => ground(b.x + x, b.z + z), list: THREE.BufferGeometry[] = [], M = (x: number, y: number, z: number, ry = 0) => T(b.x + x, G(x, z) + y, b.z + z, ry);
    slab([[-23.1, -12.3], [-20.6, -9], [-16, -8.1], [-13.5, -4], [-10.6, -2.3], [-5.6, -0.2], [-0.6, -1.5], [4.7, -1.5], [5.6, 4.4], [-0.6, 5], [-7.7, 3.5], [-14.8, -0.2], [-19.4, -4.8], [-23.1, -8.8]].map(at), speck('#77756f', 41), 0.05, 2);
    slab([[-16, -8.1], [-12.7, -9.2], [-9.4, -5.8], [-5.2, -3.8], [1.2, -2.9], [1.5, -6.6], [4.5, -6.6], [4.7, -1.5], [-0.6, -1.5], [-5.6, -0.2], [-10.6, -2.3], [-13.5, -4]].map(at), speck('#8d4f42', 42, 12), 0.06, 2.4);
    slab([[5.6, 0.2], [12.7, -1], [36.9, -6.9], [36.9, -4], [18.5, 1.5], [8.1, 4], [5.6, 4.4]].map(at), speck('#8f8576', 43, 8), 0.05, 2.4);
    // 나무꼴 태양광 그늘막 둘: 회색 기둥 셋, 육각 테, 남쪽으로 기울인 판 일곱
    const steel = new BeamBatch(), wood = new BeamBatch(), S = (x: number, z: number, h: number) => new THREE.Vector3(b.x + x, G(x, z) + h, b.z + z), slabs: THREE.BufferGeometry[] = [];
    for (const [cx, cz] of [[-4.2, 0], [1.4, 0.4]]) {
      /* 굵은 쇠기둥: 아래 1.5m 는 짙은 덮개(참고 자료 2026-08) */ for (const [x, z] of [[1.75, 0.95], [-1.6, 0.9], [0.1, -1.75]]) { list.push(cyl(0.15, 0.15, 1.5, 18, '#8f999e', M(cx + x, 2, cz + z)), cyl(0.185, 0.185, 1.5, 18, '#5c666b', M(cx + x, 0.72, cz + z))); steel.add(S(cx + x, cz + z, 2.6), S(cx + x * 0.45, cz + z * 0.45, 3.25), 0.13); steel.add(S(cx + x, cz + z, 2.6), S(cx + x * 1.25, cz + z * 1.25, 2.85), 0.08); }
      const hex = (r: number, h: number) => { for (let i = 0; i < 6; i++) { const u = (i * Math.PI) / 3, v = u + Math.PI / 3; steel.add(S(cx + Math.cos(u) * r, cz + Math.sin(u) * r, h), S(cx + Math.cos(v) * r, cz + Math.sin(v) * r, h), 0.08); } }; hex(0.8, 3.28); hex(1.95, 3.05);
      for (let i = 0; i < 6; i++) { const u = (i * Math.PI) / 3 + 0.5, x = cx + Math.cos(u) * 1.75, z = cz + Math.sin(u) * 1.75, h = 3.3 - Math.sin(u) * 0.42; steel.add(S(cx + Math.cos(u) * 0.8, cz + Math.sin(u) * 0.8, 3.28), S(x, z, h - 0.05), 0.07); slabs.push(new THREE.PlaneGeometry(1.62, 1.05).rotateX(-Math.PI / 2 + 0.44).rotateY((i % 3 - 1) * 0.12).translate(b.x + x, G(cx, cz) + h, b.z + z)); }
    }
    const cells = canvasTexture(384, 256, (g) => { g.fillStyle = '#25395c'; g.fillRect(0, 0, 384, 256); g.strokeStyle = '#8fa1b8'; g.lineWidth = 2; for (let x = 0; x <= 384; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 42.6) { g.beginPath(); g.moveTo(0, y); g.lineTo(384, y); g.stroke(); } g.strokeStyle = '#d3d8da'; g.lineWidth = 10; g.strokeRect(3, 3, 378, 250); });
    const panels = merge(slabs); mesh(panels, new THREE.MeshStandardMaterial({ map: cells, roughness: 0.62, metalness: 0 }), true); mesh(panels, new THREE.MeshStandardMaterial({ map: cells, color: '#c9d4dc', emissive: '#5f7488', emissiveIntensity: 0.4, roughness: 0.7, metalness: 0, side: THREE.BackSide }));
    group.add(steel.build(weathered(new THREE.MeshStandardMaterial({ color: '#a4acae', roughness: 0.6, metalness: 0 }), 0.5)));
    // 붉은 바닥 뒤의 갈색 나무 울타리
    const run = [[-12.7, -9], [-10.2, -6.5], [-6.9, -4.4], [-3.5, -3.3], [1, -2.9], [1.5, -6.4]], run2 = [[4.5, -6.5], [4.7, -1.5], [5.3, 0]];
    for (const q of [run, run2]) for (let i = 0; i + 1 < q.length; i++) { const [x0, z0] = q[i], [x1, z1] = q[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), p = (t: number, h: number) => S(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, h); for (let k = 0; k <= n; k++) wood.add(p(k / n, -0.1), p(k / n, 1.1), 0.12); for (let k = 0; k < n; k++) { for (const h of [0.2, 0.95]) wood.add(p(k / n, h), p((k + 1) / n, h), 0.06, 0.1); for (let j = 1; j < 8; j++) wood.add(p((k + j / 8) / n, 0.2), p((k + j / 8) / n, 0.95), 0.04); } }
    group.add(wood.build(weathered(new THREE.MeshStandardMaterial({ color: '#7a4a38', roughness: 0.85, metalness: 0 }), 0.9)));
    // 보도 안쪽의 산울타리와 갈색 자전거길 안내판
    leaves([[[5.8, -0.6], [9.9, -1.2]], [[11, -1.4], [18.5, -3.4]], [[18.5, -3.4], [36, -7.6]]].map(([p, q]) => ({ a: at(p), b: at(q), w: 0.95, lo: 0, hi: 1.5, y: G((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) })), 143);
    list.push(box(0.2, 3.2, 0.2, '#6d5140', M(10.5, 1.6, -0.7)), box(2, 0.12, 0.12, '#6d5140', M(9.6, 2.85, -0.7)), box(1.3, 0.78, 0.08, '#8fb0ad', M(9.45, 2.2, -0.68)), box(1.18, 0.66, 0.1, '#7c5038', M(9.45, 2.2, -0.68)));
    // 신호등 기둥: 도로 이름판(47~51), 자전거횡단 세모판, 두 칸 신호등 둘
    list.push(cyl(0.1, 0.14, 8, 16, '#9aa0a1', M(8.4, 4, 3.4)), box(1.7, 0.07, 0.07, '#b9bdbd', M(7.4, 4.25, 3.4)), ...[7.75, 9.05].flatMap((x, i) => [box(0.42, 0.95, 0.26, '#1c1f20', M(x, 3.1, 3.5)), ...[3.32, 2.88].map((y, k) => tint(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20), i ? '#2c3031' : k ? '#2fae7a' : '#c93a34', M(x, y, 3.65).multiply(T(0, 0, 0, 0, Math.PI / 2))))]));
    const plate = (w: number, h: number, x: number, y: number, z: number, draw: (g: CanvasRenderingContext2D) => void, tri = false) => { const map = canvasTexture(512, Math.round((512 * h) / w), draw), m = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide }), g = new THREE.PlaneGeometry(w, h); void tri; g.applyMatrix4(M(x, y, z)); mesh(g, m); };
    const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';
    plate(1.5, 0.36, 7.2, 3.95, 3.44, (g) => { g.fillStyle = '#1d3f9c'; g.beginPath(); g.moveTo(26, 4); g.lineTo(486, 4); g.lineTo(508, 61); g.lineTo(486, 119); g.lineTo(26, 119); g.lineTo(4, 61); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 54px ${FONT}`; g.fillText('자라섬로', 256, 48); g.font = `600 24px ${FONT}`; g.fillText('Jaraseom-ro', 256, 96); g.font = `700 38px ${FONT}`; g.fillText('47', 60, 62); g.fillText('51', 452, 62); });
    plate(0.95, 0.9, 8.4, 3.05, 3.6, (g) => { g.lineJoin = 'round'; g.lineWidth = 26; for (const [c, k] of [['#f2f3f1', 0], ['#1c46a6', 12]] as [string, number][]) { g.fillStyle = g.strokeStyle = c; g.beginPath(); g.moveTo(256, 24 + k * 1.6); g.lineTo(492 - k * 1.5, 456 - k); g.lineTo(20 + k * 1.5, 456 - k); g.closePath(); g.fill(); g.stroke(); } g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 13; for (const x of [186, 326]) { g.beginPath(); g.arc(x, 300, 44, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(186, 300); g.lineTo(224, 226); g.lineTo(300, 226); g.lineTo(326, 300); g.moveTo(224, 226); g.lineTo(256, 300); g.lineTo(300, 226); g.lineTo(290, 196); g.lineTo(318, 196); g.stroke(); g.font = `700 54px ${FONT}`; g.textAlign = 'center'; g.fillText('자전거횡단', 256, 420); }, true);
    // 붉은 자전거횡단도, 흰 줄과 노란 줄의 횡단보도
    const road = (pts: [number, number][], c: string) => slab(pts.map(at), weathered(new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }), 1.3), 0.07, 2);
    road([[0, 5.1], [4, 5.1], [5.7, 14.2], [2.7, 14.9]], '#8f4a40');
    for (let i = 0; i < 9; i++) { const z = 5.4 + i, x = 4.4 + (z - 5.4) * 0.17; road([[x, z], [x + 2, z - 0.35], [x + 2, z + 0.1], [x, z + 0.45]], '#cfcdc6'); road([[x + 2.1, z - 0.37], [x + 3.7, z - 0.65], [x + 3.7, z - 0.1], [x + 2.1, z + 0.18]], '#c9992a'); }
    mesh(merge(list), paint(0.7), true);
  }

  // ---------------- 143번: 두 다리 사이의 쉼터 ----------------
  if (has(41606)) {
    // 도 경계의 큰 선돌. 앞면에 세로로 새긴 글자
    const stone = new THREE.BoxGeometry(2.1, 3.4, 0.85, 7, 10, 3), p = stone.attributes.position, r = rng(143); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 - 0.06 * Math.max(0, y); p.setXYZ(i, x * k + 0.05 * Math.sin(y * 3.1 + z * 4), y + (y > 1.6 ? 0.1 * Math.sin(x * 2.4 + 1) : 0), z * k + 0.05 * Math.sin(x * 4.2 + y * 2.6)); }
    const at = V(41606, 3.9, 0, true), f = V(41605, 3.9, 0, true), ry = Math.atan2(at.x - f.x, at.z - f.z), rock = tint(stone, '#6f6e6b', T(at.x, at.y + 1.6, at.z, ry)), g0 = rock.index ? rock.toNonIndexed() : rock, c = g0.attributes.color; for (let i = 0; i < c.count; i += 3) { const k = 0.82 + r() * 0.3; for (let j = 0; j < 3; j++) c.setXYZ(i + j, c.getX(i + j) * k, c.getY(i + j) * k, c.getZ(i + j) * k); } g0.computeVertexNormals(); mesh(g0, paint(1.6), true);
    const word = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.3).applyMatrix4(T(at.x, at.y + 1.75, at.z, ry).multiply(T(0, 0, -0.5, Math.PI))), new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, roughness: 0.9, metalness: 0, map: canvasTexture(256, 736, (g) => { g.clearRect(0, 0, 256, 736); g.fillStyle = '#191919'; g.font = '700 210px "Apple SD Gothic Neo", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'경기도'].forEach((w, i) => g.fillText(w, 128, 130 + i * 240)); }) })); group.add(word);
    // 등나무 그늘막과 의자, 그 밑의 흙바닥
    const P = V(41601.5, 12.2, 0, true), Q = V(41602.5, 12.2, 0, true), a = Math.atan2(Q.x - P.x, Q.z - P.z), M = (x: number, y: number, z: number) => T(P.x, P.y, P.z, a).multiply(T(x, y, z)), W = (x: number, z: number): [number, number] => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(T(P.x, 0, P.z, a)); return [v.x, v.z]; };
    mesh(merge([...[-1.7, 1.7].flatMap((x) => [-2.8, 0, 2.8].map((z) => box(0.2, 2.5, 0.2, '#4d4034', M(x, 1.2, z)))), ...[-2.8, -1.4, 0, 1.4, 2.8].map((z) => box(4.2, 0.12, 0.12, '#4d4034', M(0, 2.45, z))), ...[-1.2, 1.2].flatMap((x) => [box(0.45, 0.07, 2.6, '#6e5b49', M(x, 0.45, 0)), ...[-1, 1].map((z) => box(0.35, 0.42, 0.1, '#55504a', M(x, 0.22, z)))])]), paint(1), true);
    leaves([{ a: W(0, -3.3), b: W(0, 3.3), w: 4.6, lo: 2.45, hi: 2.95, y: P.y }], 144, 90);
    // 철탑 광고판: 격자 기둥 하나에 얹은 큰 판. 높이와 크기는 141·142번 자료 화소에서 어림하고 판의 그림은 옮기지 않는다
    const B = V(41590, 9.6, 0, true), D = V(41591, 9.6, 0, true), d = Math.atan2(D.x - B.x, D.z - B.z), O = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(T(B.x, B.y, B.z, d)), mast = new BeamBatch();
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) mast.add(O(x, -1, z), O(x, 24, z), 0.2);
    for (let y = 0; y < 24; y += 1.7) for (const e of [-0.85, 0.85]) { mast.add(O(-0.85, y, e), O(0.85, y + 1.7, e), 0.09); mast.add(O(e, y, -0.85), O(e, y + 1.7, 0.85), 0.09); mast.add(O(-0.85, y, e), O(0.85, y, e), 0.1); mast.add(O(e, y, -0.85), O(e, y, 0.85), 0.1); }
    for (const x of [-7, -3.5, 3.5, 7]) mast.add(O(x, 11, 0), O(x, 23.6, 0), 0.22); for (const y of [11, 17, 23.4]) mast.add(O(-8.8, y, 0), O(8.8, y, 0), 0.24);
    group.add(mast.build(weathered(new THREE.MeshStandardMaterial({ color: '#66747c', roughness: 0.7, metalness: 0 }), 0.6)));
    mesh(merge([-1, 1].map((e) => box(18, 12.4, 0.16, '#dfe2de', T(B.x, B.y + 17.2, B.z, d).multiply(T(0, 0, e * 1.1))))), paint(0.6), true);
    put(41590, 9.6, [box(1.9, 2.8, 0.14, '#6f6656', T(0, 1.5, -1)), box(1.5, 1.35, 0.06, '#3f7fb4', T(0, 1.35, -1.09)), box(1.3, 0.85, 0.02, '#cfd9d6', T(0, 1.2, -1.13))]);
    put(41610.5, 2.7, [cyl(0.035, 0.035, 2.5, 10, '#a9adad', T(0, 1.25, 0)), tint(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 3), '#c4302c', T(0, 2.4, -0.04, 0, -Math.PI / 2)), tint(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 3), '#e6e4dc', T(0, 2.4, -0.06, 0, -Math.PI / 2))]);
  }
}
