import * as THREE from 'three';
import { rng } from '../core/math';
import type { SpotKit } from './bukhangang-spots';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boulders, rockMaterial } from './cliffs';
import { box, T, tint } from './geo';

/** 46.25·50.5·56.25km 의 작은 시설(2026-12-28). 자리는 최근 참고 자료, 모양과 색은 2015년 8월 참고 자료에서 보았고 높이는 어림이다. 간판의 글은 넣지 않는다 */
export function buildNooks({ has, V, put, bar, mesh }: SpotKit) {
  type Part = THREE.BufferGeometry;
  const along = (pts: [number, number][], step: number, f: (s: number, l: number, n: number) => void) => { let n = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], L = Math.hypot(c - a, d - b); for (let u = 0; u < L; u += step, n++) f(a + ((c - a) * u) / L, b + ((d - b) * u) / L, n); } };

  // ---- 12.26·24.75km 네거리의 신호등: 자리는 참고 자료, 높이는 어림. 표지판은 글 없이 둔다 ----
  const steel = '#9aa0a1';
  // side: 팔이 뻗는 쪽(1 왼쪽, -1 오른쪽). back 이면 등이 뒤쪽을 본다. 등은 색을 켜지 않는다
  const signal = (s: number, l: number, side: number, reach: number, back: boolean, board?: { w: number; h: number; at: number; color: string }) => {
    if (!has(s)) return; const f = back ? 1 : -1, x = side * (reach - 1.2);
    put(s, l, [tint(new THREE.CylinderGeometry(0.1, 0.15, 7, 12), steel, T(0, 3.5, 0)), box(0.5, 0.25, 0.5, '#8d8a82', T(0, 0.1, 0)), box(reach, 0.1, 0.1, steel, T((side * reach) / 2, 5.9, 0)),
      box(1.15, 0.4, 0.24, '#15181a', T(x, 5.6, 0)), ...[-0.36, 0, 0.36].map((d) => tint(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 14), '#33383a', T(x + d, 5.6, f * 0.13, 0, Math.PI / 2))),
      ...(board ? [box(board.w, board.h, 0.06, board.color, T(side * board.at, 5.95, f * 0.12)), box(board.w + 0.06, board.h + 0.06, 0.04, '#b9beb9', T(side * board.at, 5.95, f * 0.07))] : [])], 0);
  };
  signal(12261, -9.6, -1, 6.5, false, { w: 1.6, h: 1.1, at: 2.6, color: '#6c7375' }); /* 어귀 북쪽 모퉁이(2025년 11월 참고 자료) */ signal(12290, 2.9, 1, 7.5, true);
  // 24.75km: 기둥 자리는 2026년 8월 참고 자료 네 자리의 방향이 만나는 곳(세계 좌표). 팔은 [방위, 길이, 높이, 등까지의 거리, 등이 보는 방위]
  if (has(24752)) {
    const o = V(24752, 0, 0), e = V(24753, 0, 0), L = Math.hypot(e.x - o.x, e.z - o.z), tx = (e.x - o.x) / L, tz = (e.z - o.z) / L, g: Part[] = [], rad = Math.PI / 180;
    const way = (b: number) => { const x = Math.sin(b * rad), z = -Math.cos(b * rad); return [x * tz - z * tx, x * tx + z * tz]; }, spot = (x: number, z: number) => [(x - o.x) * tz - (z - o.z) * tx, (x - o.x) * tx + (z - o.z) * tz];
    const pole = (x: number, z: number, high: number, arms: [number, number, number, number, number][], board?: [number, number, number, number, number, string], eye = true) => {
      const [u, v] = spot(x, z); g.push(tint(new THREE.CylinderGeometry(0.1, 0.13, high + 0.4, 12), steel, T(u, high / 2 - 0.2, v)), tint(new THREE.CylinderGeometry(0.15, 0.16, 1.7, 12), '#4d3f3e', T(u, 0.65, v)));
      const turn = (b: number) => { const [p, q] = way(b); return Math.atan2(p, q); }, on = (b: number, d: number, h: number, side = 0) => { const R = turn(b); return T(u + Math.sin(R) * d + Math.cos(R) * side, h, v + Math.cos(R) * d - Math.sin(R) * side, R); };
      for (const [b, len, h, d, face] of arms) { g.push(box(0.09, 0.09, len, steel, on(b, len / 2, h))); if (d < 0) continue; const R = turn(b), [p, q] = way(face), f = Math.cos(R) * p - Math.sin(R) * q > 0 ? 1 : -1; g.push(box(0.24, 0.42, 1.25, '#15181a', on(b, d, h - 0.3)), ...[-0.4, 0, 0.4].map((k) => box(0.06, 0.24, 0.24, '#33383a', on(b, d + k, h - 0.3, f * 0.13)))); }
      if (eye) { const [b] = arms[0]; g.push(box(0.26, 0.9, 0.3, '#15181a', on(b, 0.25, 2.9))); }
      if (board) { const [b, d, h, w, t, color] = board; g.push(box(0.05, t, w, color, on(b, d, h)), box(0.07, 0.1, w + 0.08, '#c9cdca', on(b, d, h + t / 2)), box(0.07, 0.1, w + 0.08, '#c9cdca', on(b, d, h - t / 2))); }
    };
    pole(9272.4, -21800.3, 7.4, [[354, 10.4, 5.9, -1, 0]], [354, 7.4, 5.9, 1.7, 0.4, '#d3a52a'], false); pole(9271.3, -21817.6, 7, [[182, 7.6, 5.7, 6.9, 90], [100, 4.4, 6, 4, 40]]); pole(9263.3, -21799.6, 6.6, [[345, 5.9, 5.6, 5.2, 270]]);
    pole(9254.2, -21794.6, 6.6, [[272, 7, 5.7, 6.1, 180]]); pole(9237.2, -21793.4, 6.8, [[92, 5.4, 5.6, 4.8, 0]]); pole(9243.2, -21824, 6.8, [[92, 5.6, 5.6, 5, 0]]); pole(9257.7, -21829.2, 6.8, [[272, 5, 5.6, 4.4, 180]]);
    pole(9242.6, -21816.9, 6, [[92, 3.1, 5.2, -1, 0], [250, 2.4, 5.4, 1.9, 270]], [92, 1.8, 4.5, 2.5, 1.2, '#2d5f9e'], false); pole(9263.4, -21818.6, 6, [[200, 3.6, 5.2, -1, 0]], [200, 2, 4.5, 2.7, 1.2, '#2d5f9e'], false);
    { const [u, v] = spot(9267.7, -21795); g.push(tint(new THREE.CylinderGeometry(0.11, 0.17, 10.8, 12), '#aba79d', T(u, 5.1, v)), box(1.7, 0.08, 0.08, '#8f9191', T(u, 10, v)), box(1.7, 0.08, 0.08, '#8f9191', T(u, 9.2, v))); }
    // 보도 턱을 따라 세운 붉은 표시봉
    for (const [x, z] of [[9251.6, -21794.1], [9253, -21795.4], [9254.6, -21796.8], [9256.4, -21797.9], [9258.2, -21799], [9260, -21799.8], [9261.8, -21800.5]]) { const [u, v] = spot(x, z); g.push(tint(new THREE.CylinderGeometry(0.04, 0.045, 0.72, 10), '#d5532f', T(u, 0.3, v)), tint(new THREE.CylinderGeometry(0.046, 0.046, 0.1, 10), '#e9e6df', T(u, 0.5, v))); }
    put(24752, 0, g, 0, o.y);
  }

  // ---- 46.28km: 안마당을 두른 회색 건물의 앞담. 밑은 돌, 위는 검은 판, 옆은 쇠 울타리 ----
  if (has(46285)) {
    const y = V(46285, 10.6, 0, true).y, stone = ['#8f826c', '#7d725f', '#a09279', '#877a66'], face = (L: number, side: boolean): Part[] => {
      const g: Part[] = [box(side ? 0.36 : 0.4, 4, L, '#26282b', T(0, 1, 0)), box(0.5, 0.1, L + 0.06, '#1c1d20', T(0, 3.04, 0))];
      for (let r = 0; r < 5; r++) for (let u = -L / 2, k = 0; u < L / 2 - 0.05; k++) { const w = Math.min(0.42 + ((k * 7 + r * 5) % 5) * 0.11, L / 2 - u); g.push(box(0.52, 0.2, w - 0.03, stone[(k * 3 + r) % 4], T(0, 0.12 + r * 0.225, u + w / 2))); u += w; } return g;
    };
    put(46285.4, 10.6, face(11.2, false), 0, y); put(46279.8, 14.6, face(8, true), Math.PI / 2, y);
  }
  // 풀밭 가장자리를 두른 굽은 돌 줄
  along([[46279, 13], [46274, 15.8], [46271.6, 20.4], [46268, 23.7], [46262, 25.3]], 0.95, (s, l, n) => { if (has(s)) put(s, l, [tint(new THREE.IcosahedronGeometry(0.4 + ((n * 5) % 7) * 0.035, 0).scale(1.2, 0.7, 1), ['#77736a', '#87826f', '#6b6860'][n % 3], T(0, 0.08, 0, n * 1.3))], 0, V(s, l, 0, true).y); });
  along([[46247, 27.4], [46241.5, 24.7], [46241, 15.3], [46238, 11]], 0.95, (s, l, n) => { if (has(s)) put(s, l, [tint(new THREE.IcosahedronGeometry(0.42 + ((n * 5) % 7) * 0.035, 0).scale(1.2, 0.7, 1), ['#77736a', '#87826f', '#6b6860'][n % 3], T(0, 0.08, 0, n * 1.7))], 0, V(s, l, 0, true).y); });

  // ---- 56.27~56.31km: 콘크리트 턱 위의 밤색 말뚝과 밧줄 세 가닥 ----
  if (has(56290)) for (let s = 56270; s < 56312; s += 3) put(s + 1.5, -9.2, [box(1.1, 0.7, 3.02, '#a39e92', T(0, -0.23, 0))], 0, V(s + 1.5, 0, 0).y);
  const rope: [number, number][] = []; for (let s = 56272.6, i = 0; s < 56313; s += 4.9, i++) rope.push([s, -9.35]);
  rope.forEach(([s, l], i) => {
    if (!has(s)) return; const y = V(s, l, 0.12); put(s, l, [box(0.2, 1.2, 0.2, '#74432e', T(0, 0.6, 0)), box(0.25, 0.22, 0.25, '#4a3027', T(0, 0.11, 0))], 0, y.y); const q = rope[i + 1]; if (!q) return;
    for (const h of [0.35, 0.68, 1]) { let p = V(s, l, h + 0.12); const e = V(q[0], q[1], h + 0.12), a = p.clone(); for (let k = 1; k <= 6; k++) { const c = a.clone().lerp(e, k / 6); c.y -= 0.2 * Math.sin((k / 6) * Math.PI); bar(s, 'white', 'tube', p, c, 0.03); p = c; } }
  });
  // 도랑 건너 비탈에 박아 쌓은 큰 돌 계단: 한 단 0.63m, 아홉 단. 돌마다 비탈 속까지 이어지는 한 덩어리이고 옆 돌과 맞붙는다. 자리는 참고 자료, 단 높이는 참고 자료로 잰 어림
  if (has(56278)) {
    const g: Part[] = [], r = rng(56278), c = new THREE.Color();
    for (let k = 0; k < 9; k++) for (let s = 56264.5 + r() * 0.8, end = 56290.5 - r() * 0.8; s < end; ) {
      const w = Math.min(1.3 + r() * 1.5, end - s), top = -0.45 + k * 0.63 + (r() - 0.5) * 0.09, near = -13.7 - k * 1.06 + (r() - 0.5) * 0.18, m = s + w / 2; if (w < 0.5) break;
      const b = new THREE.BoxGeometry(2.3, 1.5, w - 0.035, 2, 2, 2).toNonIndexed(), p = b.attributes.position, n = p.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), o = r() * 9, tone = 0.66 + r() * 0.22;
      for (let i = 0; i < n; i++) { // 모서리와 면을 조금 깨뜨린다. 같은 꼭짓점은 같은 만큼 움직인다
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = (a: number) => { const v = Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + o * 5 + a) * 43758.5; return v - Math.floor(v) - 0.5; }, edge = +(Math.abs(x) > 1.1) + +(Math.abs(y) > 0.7);
        p.setXYZ(i, x + h(1) * 0.13 - Math.sign(x) * (edge > 1 ? 0.07 : 0), y + h(2) * 0.08 - (edge > 1 && y > 0 ? 0.05 : 0), z + h(3) * 0.03);
        uv.set([(z + (y === 0.75 ? 0 : x * 0.3)) / 2 + o, (Math.abs(y) > 0.7 ? x : y) / 2 + o * 0.7], i * 2);
      }
      c.setRGB(tone * 0.98, tone * 1.02, tone * 1.1); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
      b.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); b.setAttribute('color', new THREE.BufferAttribute(col, 3)); b.computeVertexNormals();
      const at = V(m, near - 1.15, 0), q = V(m + 0.5, near - 1.15, 0); g.push(b.applyMatrix4(T(at.x, at.y + top - 0.75, at.z, Math.atan2(q.x - at.x, q.z - at.z)))); s += w;
    }
    mesh(mergeGeometries(g)!, rockMaterial(), true);
  }
  // 계단 위의 무늬 판 옹벽: 판 이음매와 앵커 머리 두 줄. 56.18km 부터 56.31km 까지, 밑은 길보다 5m, 윗면은 11.4m 높다(2015-08 참고 자료로 잰 어림)
  for (let s = 56180, i = 0; s < 56310; s += 2, i++) if (has(s)) {
    const g: Part[] = [box(1, 8, 2.3, '#6f6a5d', T(-0.55, 7.4, 0)), box(1.3, 0.16, 2.03, '#a8a08c', T(-0.5, 11.46, 0)), box(1.5, 0.5, 2.03, '#a39d8d', T(0.65, 4.85, 0))];
    for (let k = 0; k < 4; k++) g.push(box(0.12, 1.55, 1.95, ['#aaa08a', '#b2a891', '#a59b85'][(i * 2 + k) % 3], T(-0.02, 5.9 + k * 1.6, 0)));
    if (i % 2) for (const h of [7.1, 9.4]) g.push(box(0.16, 0.34, 0.34, '#8e8778', T(0.1, h, 0)), box(0.14, 0.12, 0.5, '#5c564b', T(0.2, h + 0.2, 0)));
    put(s + 1, -25, g, 0, V(s + 1, 0, 0).y);
  }

  // ---- 43.76km: 갈림길 오른쪽 둑에 맞물려 쌓은 모난 큰 돌 세 단. 돌 자리는 참고 자료, 단 수와 색은 최근 참고 자료, 크기는 어림 ----
  const kit = boulders().map((q) => { const g = q.index ? q.toNonIndexed() : q, p = g.attributes.position, k = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62; for (let i = 0; i < p.count; i++) p.setXYZ(i, k(p.getX(i)), k(p.getY(i)), k(p.getZ(i))); g.computeVertexNormals(); return g; });
  /** 땅에 박힌 모난 돌 하나. 크기는 반지름 [두께, 높이, 길이], 색은 바위 재질에 곱한다 */
  const stone = (r: () => number, at: THREE.Vector3, turn: number, [a, b, c]: number[], tone: number): Part => {
    const q = kit[Math.floor(r() * 3) % 3].clone(), C = q.attributes.color, U = q.attributes.uv, o = r() * 7, warm = r() * 0.1; for (let j = 0; j < C.count; j++) { C.setXYZ(j, C.getX(j) * tone * 0.96, C.getY(j) * tone * (1 - warm * 0.3), C.getZ(j) * tone * (1.1 - warm)); U.setXY(j, U.getX(j) + o, U.getY(j) + o * 0.6); }
    return q.applyMatrix4(T(at.x, at.y, at.z, turn, (r() - 0.5) * 0.16, (r() - 0.5) * 0.2, a, b, c));
  };
  { const line = [[43754.6, 7.8], [43761.6, 5.4], [43768, 10.7], [43776, 19.6], [43782, 27.6]], g: Part[] = [], r = rng(43760);
    for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i], L = Math.hypot(c - a, d - b), n = [-(d - b) / L, (c - a) / L];
      // 크기가 제각각인 돌을 서로 물리게 쌓고, 틈에는 작은 돌을 끼운다
      const lay = (u: number, o: number, up: number, size: number[], tone: number) => {
        const s = a + ((c - a) * u) / L + n[0] * o, l = b + ((d - b) * u) / L + n[1] * o; if (!has(s)) return;
        const p = V(s, l, 0, true), e = V(s + ((c - a) / L) * 0.5, l + ((d - b) / L) * 0.5, 0, true); p.y += up; g.push(stone(r, p, Math.atan2(e.x - p.x, e.z - p.z) + (r() - 0.5) * 0.5, size, tone));
      };
      for (let row = 0; row < 3; row++) for (let u = -0.5 + r() * 0.7; u < L + 0.3; ) {
        const k = 0.42 + r() ** 1.4 * 0.75, tall = 0.52 + r() * 0.2 + (k > 0.85 ? 0.12 : 0); lay(u + k, 0.4 + row * 0.7 + (r() - 0.5) * 0.24, 0.1 + row * 0.24 + (r() - 0.5) * 0.12, [0.85, tall, k * 1.36], 0.56 + r() * 0.3);
        if (r() < 0.7) lay(u + k * 1.9, 0.2 + row * 0.7, 0.02 + row * 0.24, [0.4, 0.24 + r() * 0.14, 0.3 + r() * 0.18], 0.55 + r() * 0.25); u += k * 1.72;
      } }
    if (g.length) mesh(mergeGeometries(g)!, rockMaterial(), true); }

  // ---- 53.56~53.6km: 아치 기둥 끝에서 찻길로 튀어나온 큰 바위(2025-04 참고 자료: 뿜어 붙인 콘크리트가 아니라 결이 비스듬한 회갈색 바위). 좌표는 아치 건물 모형의 것으로 x 북서, d 뒤쪽. 높이는 어림 ----
  if (has(53578)) {
    const a = (220.3 * Math.PI) / 180, fx = Math.sin(a), fz = -Math.cos(a), base = V(53575, 16, 0).y - 0.72, TOP = 14, sat = THREE.MathUtils.clamp;
    const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j)); return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(i, j), hash(i + 1, j), u), THREE.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
    const line = (P: number[][], x: number) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * Math.max(0, x - P[i - 1][0])) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
    const edge = (x: number) => line([[28, -7.2], [31, -8.3], [36, -8.6], [44, -8], [48, -6.6], [62, -6.4]], x), road = (x: number) => line([[24, 0.5], [48, 0.6]], x), NX = 84, NZ = 58, X = (i: number) => 28 + (i / NX) * 34, D = (j: number) => -9.4 + (j / NZ) ** 1.25 * 21.4;
    const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], c = new THREE.Color(), dark = new THREE.Color('#5f584e'), pale = new THREE.Color('#aaa59c'), ochre = new THREE.Color('#a5865f'), moss = new THREE.Color('#55582f'), earth = new THREE.Color('#64563f');
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X(i), d = D(j), soft = sat((x - 43) / 5, 0, 1), u = sat((d - edge(x)) / (5.6 + soft * 4), 0, 1), v = sat((x - 28) / 5, 0, 1) ** 0.6 * sat((62 - x) / 9, 0, 1) ** 0.7, back = 1 - sat((d - 8) / 4, 0, 1) ** 2;
      const lump = noise(x * 0.35, d * 0.35 + 9) - 0.5, q = u ** (0.5 + soft * 0.35) * v * back; let y = (TOP - 0.6) * q * (1 + lump * 0.35); if (x < 42 && d > -1.4) y = Math.min(y, TOP - 1.7);
      // 비스듬한 결을 따라 층층이 튀어나오고 파인다
      const w = y * 0.95 + x * 0.55 + lump * 2, bed = w * 1.5 - Math.floor(w * 1.5), hard = noise(Math.floor(w * 1.5) * 3.7, x * 0.35 + d * 0.2), out = q > 0.02 ? ((hard - 0.4) * 1.1 + (bed - 0.5) * 0.35 + (noise(x * 1.9, y * 1.9 + d) - 0.5) * 0.5) * (1 - soft * 0.6) * Math.min(1, q * 5) : 0, dd = d - out;
      pos.push(28450 - fz * x + fx * dd, base + road(x) - 0.75 + y + (noise(x * 1.3 + 7, d * 1.3) - 0.5) * 0.5 * Math.min(1, q * 5), -30891 + fx * x + fz * dd);
      const patch = noise(x * 0.5 + 31, y * 0.6), flat = sat((u - 0.75) * 4, 0, 1); c.copy(dark).lerp(pale, sat(hard * 1.2 + (bed - 0.5) * 0.5, 0, 1)).lerp(ochre, sat((patch - 0.55) * 2.4, 0, 0.75)).lerp(earth, soft * 0.65).lerp(moss, Math.max(flat * 0.85, sat((noise(x * 0.8, y * 0.8 + 50) - 0.5 + soft * 0.3) * 1.8, 0, 0.8 * Math.max(soft, 0.25))));
      col.push(c.r * 2.1, c.g * 2.1, c.b * 2.1); uv.push((x + dd * 0.35) / 3, (y - x * 0.25 + dd * 0.35) / 3);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = j * (NX + 1) + i, q = p + 1, s = p + NX + 1, t = s + 1; idx.push(p, q, s, q, t, s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(Math.floor(NZ * 0.5) * (NX + 1) + 40) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); }
    const flat = g.toNonIndexed(); flat.computeVertexNormals();
    // 자전거길과 찻길 사이의 바위 무더기(참고 자료 53.60km)
    const r = rng(53600), more = [[53600.4, 6.6, 1.1], [53602.6, 5.4, 1.5], [53603.4, 7.6, 1.2], [53605.6, 6.2, 1.6], [53607.6, 4.9, 1], [53608, 7, 1.2]].map(([s, l, k]) => stone(r, V(s, l, k * 0.1, true), r() * 3, [k * 0.8, k * 0.55, k], 0.62 + r() * 0.15));
    mesh(mergeGeometries([flat, ...more])!, rockMaterial(), true);
  }
}
