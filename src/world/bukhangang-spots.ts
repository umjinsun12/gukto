import * as THREE from 'three';
import { rng } from '../core/math';
import { BIRCH, BLOOM_WORKS } from '../sections/bukhangang.works';
import { box, cyl, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 북한강 2~12번 지점 둘레의 낱낱 시설. 자리는 참고 자료 화소에서 재었고, 땅에 닿는 밑이 풀에 가린 것은 어림이다 */
type V3 = THREE.Vector3;
export interface SpotKit {
  /** 포장이나 못이라 꽃을 심지 않는 자리 */ paved?: (x: number, z: number) => boolean;
  has: (S: number) => boolean;
  V: (S: number, l: number, dy: number, ground?: boolean) => V3;
  /** 지역 좌표: +z 진행 방향, +x 왼쪽 */
  put: (S: number, l: number, g: THREE.BufferGeometry[], turn?: number, y?: number) => void;
  bar: (S: number, mat: string, shape: 'bar' | 'tube' | 'beam', a: V3, b: V3, w: number, h?: number) => void;
  mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh;
  group: THREE.Group;
}
const font = '"IBM Plex Sans KR", "Apple SD Gothic Neo", sans-serif';

export function buildSpots(k: SpotKit) {
  const { has, V, put, bar, group } = k;
  const sign = (S: number, l: number, y: number, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, turn = 0) => {
    const W = 512, H = Math.round((512 * h) / w), at = V(S, l, 0, true), back = V(S - 1, l, 0, true), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, transparent: true, alphaTest: 0.5, map: canvasTexture(W, H, (g) => draw(g, W, H)) }));
    m.position.set(at.x, at.y + y, at.z); m.lookAt(back.x, at.y + y, back.z); m.rotateY(turn); m.castShadow = true; group.add(m);
  };
  const bike = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.strokeStyle = '#fff'; g.lineWidth = r * 0.2; for (const e of [-1, 1]) { g.beginPath(); g.arc(x + e * r * 1.25, y, r * 0.8, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - r * 1.25, y); g.lineTo(x - r * 0.5, y - r * 1.2); g.lineTo(x + r * 0.8, y - r * 1.2); g.lineTo(x, y); g.closePath(); g.moveTo(x + r * 1.25, y); g.lineTo(x + r * 0.7, y - r * 1.6); g.stroke(); };
  /** 파란 원형 자전거·보행자 표지 */
  const round = (S: number, l: number, top: number) => { put(S + 0.05, l, [cyl(0.035, 0.035, top, 10, '#b8bcbc', T(0, top / 2, 0))]); sign(S, l, top - 0.25, 0.6, 0.6, (g, w, h) => { g.fillStyle = '#e6e8e6'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill(); g.fillStyle = '#2257b4'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 14, 0, 7); g.fill(); bike(g, w * 0.3, h * 0.6, 44); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.72, h * 0.34, 28, 0, 7); g.fill(); g.fillRect(w * 0.66, h * 0.42, 60, 100); g.fillRect(w * 0.66, h * 0.6, 22, 90); g.fillRect(w * 0.735, h * 0.6, 22, 90); g.fillRect(w * 0.525, h * 0.2, 8, h * 0.6); }); };

  // ---------------- 2번 ----------------
  if (has(240)) {
    round(249.1, 2.75, 2.5);
    for (const [s, l] of [[248, -0.8], [249.1, 0.33], [255.7, -0.9]]) put(s, l, [cyl(0.055, 0.06, 0.78, 12, '#26282b', T(0, 0.39, 0)), ...[0.42, 0.6].map((y) => cyl(0.062, 0.062, 0.08, 12, '#dcae1e', T(0, y, 0))), cyl(0.11, 0.12, 0.04, 12, '#26282b', T(0, 0.02, 0))], 0, V(s, l, 0).y);
    // 검은 골판 단층 건물: 오른쪽 끝은 밝은 골판, 모서리에 붉은 띠. 지붕은 왼쪽(뒤)으로 낮아진다
    { const A = V(250.4, 11.9, 0), B = V(264.6, 8, 0), y = V(250.4, 11.9, 0).y + 0.35, d = new THREE.Vector3(B.x - A.x, 0, B.z - A.z), L = d.length(), D = 5.6, R = Math.atan2(d.x, d.z), g: THREE.BufferGeometry[] = [];
      // 건물 지역 좌표: +z 는 앞면을 따라 북쪽, -x 가 강쪽(뒤)
      g.push(box(D, 3.5, L, '#33302e', T(-D / 2, 1.35, L / 2)), box(D + 0.3, 0.14, L + 0.3, '#3f5a66', T(-D / 2, 3.2, L / 2, 0, 0, -0.03)), box(D + 0.1, 4.5, 0.12, '#b9bcbc', T(-D / 2, 1.85, -0.06)), box(0.24, 4.5, 0.42, '#a8252b', T(0.04, 1.85, 0.1)), box(0.12, 0.35, L, '#a8252b', T(0.04, 3.2, L / 2)));
      for (let z = 0.4; z < L; z += 0.32) g.push(box(0.05, 3.2, 0.045, '#1f1d1c', T(0.02, 1.4, z))); for (let x = -D + 0.2; x < 0; x += 0.3) g.push(box(0.04, 4.4, 0.04, '#9a9e9f', T(x, 1.85, -0.13)));
      for (const [z, w] of [[2.6, 1.5], [11.6, 1.1]]) g.push(box(0.1, 0.9, w, '#c9ccca', T(0.03, 1.75, z)), box(0.12, 0.76, w - 0.14, '#3a464c', T(0.03, 1.75, z))); g.push(box(0.1, 2.1, 1.7, '#d2d4d1', T(0.03, 0.95, 7)), box(0.12, 1.96, 1.5, '#2b3438', T(0.03, 0.95, 7)));
      const m = T(A.x, y + 0.35, A.z, R, 0, 0, 1, 1.3, 1); for (const q of g) q.applyMatrix4(m); k.mesh(mergeAll(g), weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, vertexColors: true }), 0.5), true); }
    // 왼쪽 찻길가: 도로 표지판 뒷면과 노란 안내판이 달린 기둥, 전봇대 줄
    put(248.4, -10.4, [cyl(0.13, 0.16, 6.1, 14, '#a9adac', T(0, 3.05, 0)), ...[5.7, 4.75].map((y) => cyl(0.06, 0.06, 1.3, 10, '#a9adac', T(-0.6, y, 0, 0, 0, Math.PI / 2))), box(4, 1.95, 0.06, '#8f9596', T(-3, 5.2, 0)), ...[4.5, 5.2, 5.9].map((y) => box(4, 0.05, 0.08, '#7d8384', T(-3, y, -0.05))), ...[-4.4, -3, -1.6].map((x) => box(0.08, 1.95, 0.1, '#7d8384', T(x, 5.2, -0.06))), box(1.05, 2.1, 0.05, '#c4b400', T(-0.1, 2.1, -0.2)), box(0.5, 0.06, 0.5, '#8d9190', T(0, 0.03, 0))]);
    const poles = [[236, -12.2], [268.5, -13.5], [300, -13.6], [331, -13.6]] as const;
    for (const [s, l] of poles) put(s, l, [cyl(0.11, 0.17, 10.5, 12, '#aba79d', T(0, 5.25, 0)), box(1.7, 0.08, 0.08, '#8f9191', T(0, 10, 0)), box(1.7, 0.08, 0.08, '#8f9191', T(0, 9.1, 0))]);
    for (let i = 0; i + 1 < poles.length; i++) for (const [x, y] of [[-0.75, 10.1], [0, 10.1], [0.75, 10.1], [-0.6, 9.2], [0.6, 9.2]]) { const P = (t: number) => { const v = V(poles[i][0], poles[i][1] + x, y, true).lerp(V(poles[i + 1][0], poles[i + 1][1] + x, y, true), t); v.y -= 2.6 * t * (1 - t); return v; }; for (let q = 0; q < 8; q++) bar(240, 'dark', 'bar', P(q / 8), P((q + 1) / 8), 0.018); }
    put(247.5, 9.4, [cyl(0.13, 0.19, 11, 14, '#b4b0a6', T(0, 5.5, 0)), box(1.6, 0.08, 0.08, '#8f9191', T(0, 10.4, 0))]);
  }

  // 2번 노면의 흰 마름모 테
  if (has(243)) { const q = [[241, -1.02], [243.1, -0.62], [245.2, -1.02], [243.1, -1.42], [241, -1.02]] as const; for (let i = 0; i < 4; i++) bar(243, 'white', 'bar', V(q[i][0], q[i][1], 0.016), V(q[i + 1][0], q[i + 1][1], 0.016), 0.09, 0.008); }
  flowers(k);

  // ---------------- 4번: 뱃나들이교 ----------------
  if (has(860)) {
    // 흰 원통 아치: 왼쪽 땅에서 솟아 길 위를 비스듬히 넘어 건너편 오른쪽으로 내려간다. 높이는 화면의 기울기에서 풀었고 건너편 끝은 어림
    const base = V(860, 0, 0).y, at = (u: number, h: number) => { const v = V(811 + u, -11 + 0.205 * u, 0); v.y = base + h; return v; };
    const c = new THREE.CatmullRomCurve3([[4, -1.6], [10, 3.4], [20, 10.2], [30, 16.4], [40, 20.4], [50, 21.6], [60, 20.3], [70, 16.6], [80, 11.4], [90, 4.6], [97, -1.6]].map(([u, h]) => at(u, h)), false, 'centripetal'), n = 72, m = 20, g = new THREE.TubeGeometry(c, n, 1, m, false), p = g.attributes.position;
    for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = 0.72 + 0.42 * Math.abs(1 - (2 * i) / n) ** 1.3; for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * r, o.y + (p.getY(q) - o.y) * r, o.z + (p.getZ(q) - o.z) * r); } }
    k.mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0, color: '#dfe1df' }), true);
    for (let u = 22; u <= 78; u += 4) { const t = nearestU(c, V(811 + u, 0, 0)); for (const e of [-1, 1]) bar(860, 'white', 'tube', c.getPointAt(t), V(811 + u, e * 2.3, 0), 0.045); }
    // 돌무늬 콘크리트 받침과 초록 이름판. 옆 끝은 비스듬히 잘렸다
    { const w = new THREE.Shape(([[0, -2], [9.5, -2], [9.5, 1.75], [2, 1.75], [0, 0]] as const).map(([x, y]) => new THREE.Vector2(x, y))), q = new THREE.ExtrudeGeometry(w, { depth: 1.4, bevelEnabled: false }), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
      const o = V(813.6, -5.7, 0), d = V(814.6, -5.7, 0); q.applyMatrix4(T(o.x, o.y, o.z, Math.atan2(d.x - o.x, d.z - o.z) + 0.7)); k.mesh(q, weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, map: crazy() }), 1), true);
      sign(812.05, -8.1, 0, 2.7, 0.36, (c2, W, H) => { c2.fillStyle = '#1f4a38'; c2.fillRect(0, 0, W, H); c2.fillStyle = '#cfd6cc'; c2.font = `700 ${H * 0.72}px ${font}`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('뱃나들이교', W / 2, H * 0.54); }, 0.7); const s = group.children[group.children.length - 1]; s.position.y = o.y + 1.5; }
    put(813.9, 0.09, [cyl(0.05, 0.05, 0.2, 14, '#9a6a4c', T(0, 0.12, 0)), cyl(0.085, 0.09, 0.05, 14, '#28346e', T(0, 0.025, 0)), cyl(0.055, 0.055, 0.55, 14, '#28346e', T(0, 0.48, 0)), ...[0.55, 0.65].map((y) => cyl(0.059, 0.059, 0.065, 14, '#e0b01c', T(0, y, 0)))], 0, V(813.9, 0, 0).y);
  }

  // ---------------- 창고 ---------------- (비닐하우스는 참고 자료에서 뜬 자리인 core/bukhangang-y00-at.ts 에 있다)
  // 7번 왼쪽: 회색 단층 창고, 콘크리트 도랑
  if (has(1719)) {
    put(1722.5, -17.5, [box(4.6, 2.5, 5.2, '#8b9090', T(0, 1.25, 0)), box(5.6, 0.16, 6.2, '#c4c7c5', T(0, 2.6, 0, 0, 0, 0.03)), box(0.9, 0.6, 0.4, '#dfe1de', T(-0.6, 0.45, -2.8)), cyl(0.06, 0.06, 2.4, 8, '#e0e0da', T(-2, 1.2, -2.7))]);
    for (let s = 1660; s < 1800; s += 4) { bar(s, 'stone', 'bar', V(s, -4.1, -0.06, true), V(s + 4, -4.1, -0.06, true), 0.12, 0.2); bar(s, 'stone', 'bar', V(s, -4.5, -0.06, true), V(s + 4, -4.5, -0.06, true), 0.12, 0.2); }
    // 파란 국토종주 안내판(글은 읽히는 것만)
    put(1708.5, 5.75, [cyl(0.05, 0.05, 3.3, 10, '#a9adac', T(0, 1.65, 0)), box(1.02, 1.26, 0.05, '#20318f', T(-0.4, 2.65, 0.02))]);
    sign(1708.42, 6.15, 2.65, 1, 1.24, (g, w, h) => { g.fillStyle = '#26389c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f9fd0'; g.beginPath(); g.ellipse(w * 0.16, h * 0.13, 46, 24, -0.5, 0, 7); g.fill(); g.fillStyle = '#eef1f4'; g.font = `700 62px ${font}`; g.textBaseline = 'middle'; g.fillText('국토종주', w * 0.34, h * 0.12); g.fillText('북한강', w * 0.34, h * 0.24); });
  }
  // 8번 왼쪽의 나뭇가지 더미는 2015년 공사 때 잠시 쌓아 둔 것이라 넣지 않는다
  // 8번 오른쪽 파란 자전거 안내판
  if (has(2025)) { put(2025.7, 6.5, [box(0.06, 1.9, 0.06, '#8f9494', T(-0.35, 0.95, 0)), box(0.06, 1.9, 0.06, '#8f9494', T(0.35, 0.95, 0))]); sign(2025.6, 6.5, 1.55, 1.5, 1.35, (g, w, h) => { g.fillStyle = '#26389c'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef1f4'; for (const y of [0.13, 0.32, 0.42]) g.fillRect(w * 0.1, h * y, w * (y > 0.4 ? 0.62 : 0.8), 14); bike(g, w / 2, h * 0.78, 52); }); }
  // 9번 왼쪽: 자작나무의 흰 줄기와 긴 버팀 장대, 노란 굽은 길 표지
  if (has(2350)) {
    const { from, to, gap, lat } = BIRCH; for (const [r, l] of lat.entries()) { for (let s = from + r * 1.6; s <= to; s += gap) { bar(s, 'pole', 'tube', V(s, l, 1.25, true), V(s + 0.9, l + 0.9, 0, true), 0.05); }
      for (let s = from; s < to; s += gap) bar(s, 'pole', 'tube', V(s, l + 0.1, 1.2, true), V(s + gap, l + 0.1, 1.2, true), 0.06); }
    put(2324, -11.6, [cyl(0.03, 0.03, 1.7, 8, '#8f9494', T(0, 0.85, 0))]); sign(2323.9, -11.6, 1.6, 0.5, 0.6, (g, w, h) => { g.fillStyle = '#e0b01c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d1d1d'; g.lineWidth = 90; g.beginPath(); g.moveTo(w * 0.72, h * 0.12); g.lineTo(w * 0.32, h * 0.5); g.lineTo(w * 0.72, h * 0.88); g.stroke(); });
  }
  // 10번 왼쪽: 짧은 검은 말뚝 둘
  if (has(2603)) for (const [s, l] of [[2603.1, -3.1], [2603.4, -3.35]]) put(s, l, [box(0.13, 1, 0.13, '#2e2b28', T(0, 0.5, 0))]);
  // 11번 왼쪽 전봇대
  if (has(2917)) for (const s of [2917, 2950]) put(s, -15, [cyl(0.11, 0.16, 9.5, 12, '#b0aca2', T(0, 4.75, 0)), box(1.6, 0.08, 0.08, '#8f9191', T(0, 9, 0))]);
  // 12번 오른쪽 표지
  if (has(3205)) round(3205.2, 4.35, 2.45);
  // 88번 오른쪽: 난간 바로 앞의 표지
  if (has(25821)) round(25821.4, 2.3, 3.1);
}

/** 개망초 무리: 흰 잔꽃을 그린 낮은 판을 엇갈려 세운다(어느 쪽에서 보아도 햇빛을 받게 앞뒤를 따로 둔다). 풀 모형의 꽃이 성겨 참고 자료의 흰 꽃밭에 못 미치는 만큼만 더한다 */
function flowers({ has, V, group, paved }: SpotKit) {
  const r = rng(1507), shape = mergeAll([0, Math.PI, Math.PI / 2, Math.PI * 1.5].map((a) => tint(new THREE.PlaneGeometry(0.72, 0.5), '#ffffff', T(0, 0.25, 0, a)))), uv: number[] = []; for (let i = 0; i < 4; i++) uv.push(0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1); shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shape.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 24 }, () => [0, 1, 0]).flat(), 3));
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, alphaTest: 0.42, map: canvasTexture(256, 176, (g) => { const q = rng(9); g.clearRect(0, 0, 256, 176); for (let i = 0; i < 90; i++) { const x = 8 + q() * 240, y = 6 + q() * q() * 130, R = 3.4 + q() * 3.4; g.strokeStyle = i % 3 ? 'rgba(0,0,0,0)' : '#5f7a35'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (q() - 0.5) * 24, 176); g.stroke(); g.fillStyle = q() < 0.7 ? '#f1f1ea' : '#dcdfd2'; g.beginPath(); g.ellipse(x, y, R, R * 0.62, 0, 0, 7); g.fill(); g.fillStyle = '#c9a62e'; g.beginPath(); g.arc(x, y, R * 0.3, 0, 7); g.fill(); } }) });
  const cells = new Map<number, THREE.Matrix4[]>();
  for (const w of BLOOM_WORKS) for (let s = w.from; s < w.to; s += 0.34 / (w.lat[1] - w.lat[0])) {
    if (!has(s)) continue; const l = w.lat[0] + r() * (w.lat[1] - w.lat[0]), u = Math.sin(s * 0.31 + l * 0.7) + Math.sin(s * 0.117 + l * 1.9 + 2) + Math.sin(s * 0.71 - l); if (u < -0.3 + r()) continue; // 무리를 지어 핀다
    const p = V(s, l, -0.03, true); const e = V(s, l - Math.sign(l) * 0.8, -0.03, true); if (paved?.(p.x, p.z) || paved?.(e.x, e.z)) continue; const c = Math.floor(s / 60), h = (0.75 + r() * 0.6) * w.h; (cells.get(c) ?? cells.set(c, []).get(c)!).push(T(p.x, p.y, p.z, r() * 6.28, (r() - 0.5) * 0.3, 0, 0.8 + r() * 0.5, h / 0.5, 0.8 + r() * 0.5)); }
  for (const list of cells.values()) { const m = new THREE.InstancedMesh(shape, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.receiveShadow = true; m.matrixAutoUpdate = false; m.computeBoundingSphere(); group.add(m); }
}
/** 곡선에서 바닥 자리가 가장 가까운 곳의 비율 */
function nearestU(c: THREE.CatmullRomCurve3, p: V3) { let best = 0, d = Infinity; for (let i = 0; i <= 200; i++) { const q = c.getPointAt(i / 200), e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; best = i / 200; } } return best; }
function mergeAll(list: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/** 비닐의 세로 주름과 얼룩 */
/** 거친 판을 불규칙하게 나눈 콘크리트 받침 */
const crazy = () => canvasTexture(512, 512, (g) => { let v = 31; const r = () => ((v = (v * 16807) % 2147483647) / 2147483647); g.fillStyle = '#c2bfb6'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,116,106' : '232,230,222'},${0.1 + r() * 0.2})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(112,108,98,0.75)'; g.lineWidth = 3; const P = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => [((i + (r() - 0.5) * 0.6) * 512) / 5, ((j + (r() - 0.5) * 0.6) * 512) / 5])); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (const [a, b] of [[1, 0], [0, 1]]) if (P[i + a]?.[j + b] && r() < 0.86) { g.beginPath(); g.moveTo(P[i][j][0], P[i][j][1]); g.lineTo(P[i + a][j + b][0], P[i + a][j + b][1]); g.stroke(); } }, true);
