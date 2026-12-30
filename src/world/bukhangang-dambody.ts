import * as THREE from 'three';
import { lerp } from '../core/math';
import { box, cyl, T, tint } from './geo';

/** 의암댐 몸체. 자리와 방향, 수문 간격 16m 는 2026년 12월에 본 참고 자료, 생김새는 2025년 4월 참고 자료(58.93~59.17km 에서 오른쪽)에 맞췄다.
 *  교각은 길보다 약 18m 아래까지 내려오며 하류 쪽으로 벌어지고, 사이에 철골을 댄 수문과 물이 넘는 비탈이 있다. 교각의 옆 길이와 넘침 비탈의 물매는 어림.
 *  좌표: u 는 강 건너 쪽, v 는 상류 쪽(+), y 는 댐 마루에서 잰 높이 */
type Part = THREE.BufferGeometry;
export const DAM_TURN = 0.0084;
const BAYS = 14, GAP = 16, U0 = 1.8, SPAN = 226, WET = -20.7;

/** 위에서 본 볼록한 둘레를 높이마다 쌓아 옆면과 윗면을 만든다. 점은 [u, v] */
function loft(rings: { y: number; p: [number, number][] }[], color: string): Part {
  const pos: number[] = [], P = (k: number, i: number) => { const r = rings[k], [u, v] = r.p[i % r.p.length]; return new THREE.Vector3(-u, r.y, v); }, n = rings[0].p.length;
  const mid = new THREE.Vector3(); for (let i = 0; i < n; i++) mid.add(P(0, i)); mid.divideScalar(n);
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, out: THREE.Vector3) => { const m = b.clone().sub(a).cross(c.clone().sub(a)); if (m.lengthSq() < 1e-9) return; for (const q of m.dot(out) > 0 ? [a, b, c] : [a, c, b]) pos.push(q.x, q.y, q.z); };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + 1), d = P(k + 1, i), out = a.clone().add(b).multiplyScalar(0.5).sub(mid).setY(0); tri(a, b, c, out); tri(a, c, d, out); }
  for (let i = 1; i + 1 < n; i++) tri(P(0, 0), P(0, i), P(0, i + 1), new THREE.Vector3(0, 1, 0));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return tint(g, color);
}
/** 앞머리가 둥근 교각의 둘레. nose 는 하류 끝의 v */
const plan = (u: number, half: number, nose: number, back: number): [number, number][] => [[u - half, back], ...Array.from({ length: 9 }, (_, i): [number, number] => { const a = Math.PI + (i / 8) * Math.PI; return [u + half * Math.cos(a), nose + half + half * Math.sin(a)]; }), [u + half, back]];
/** [v, y] 단면을 u 쪽으로 늘인다 */
function sweep(u0: number, u1: number, line: [number, number][], color: string): Part {
  const pos: number[] = []; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i], q = [[-u0, b, a], [-u1, b, a], [-u1, d, c], [-u0, d, c]]; for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return tint(g, color);
}

export function damBody(): Part[] {
  const g: Part[] = [], at = (u: number, v: number, y: number) => T(-u, y, v), beam = (w: number, h: number, d: number, c: string, u: number, v: number, y: number, rz = 0) => g.push(box(w, h, d, c, T(-u, y, v, 0, 0, rz)));
  // 마루: 찻길 상판과 상류 쪽 턱, 하류 쪽 강철 들보
  beam(SPAN - 10, 1.2, 9, '#7c7f82', SPAN / 2 + 5, 1, -0.75); beam(SPAN - 10, 1.6, 6.4, '#84878a', SPAN / 2 + 5, 8.6, -0.7);
  for (const v of [-3.2, -0.6, 2.2]) beam(SPAN - 6, 1.15, 0.32, '#5c6467', SPAN / 2 + 3, v, -1.9);
  beam(SPAN - 9, 0.42, 0.22, '#bdb59c', (SPAN + 9) / 2, -3.45, 0.04);
  for (let i = 0; i <= BAYS; i++) {
    const u = U0 + i * GAP;
    // 교각: 위 3분의 1 은 곧고 그 아래는 하류 쪽으로 휘어 벌어진다. 밑동에는 네모난 턱이 물가까지 나온다
    const nose: [number, number][] = [[-2.45, -6.2], [-8, -6.2], [-10.5, -6.7], [-13, -7.9], [-15.5, -9.7], [-18, -12.2], [-19.2, -13.6], [-23, -13.6]];
    g.push(loft(nose.map(([y, v]) => ({ y, p: plan(u, 1.55, v, 11.8) })), i % 3 ? '#6f7275' : '#75787b'));
    beam(3.5, 0.3, 6, '#818487', u, -3.4, -2.35); beam(2.5, 4.6, 5.2, '#64676a', u, -15.4, -20.3);
    // 수문을 드는 기둥: 마루 위 15m, 강판 들보와 권양기(간격은 참고 자료, 높이는 참고 자료 두 자리에서 쟀다)
    beam(3.4, 12.8, 3.8, '#6f7275', u, 9.6, 6.3); beam(3.6, 2.3, 5.4, '#76797c', u, 9.6, 13.7);
    // 마루에서 교각 머리로 내려서는 은빛 계단과 발판 난간
    if (i && i < BAYS) {
      const c = '#c3c8c7'; for (const v of [-3.75, -4.65]) { beam(4.1, 0.16, 0.06, c, u - 3.4, v, -1.05, 0.6); beam(4.1, 0.06, 0.05, c, u - 3.4, v, -0.05, 0.6); for (const k of [-1.6, -0.5, 0.6, 1.7]) beam(0.05, 1, 0.05, c, u - 3.4 + k, v, -0.55 - k * 0.68); }
      for (let k = 0; k < 7; k++) beam(0.3, 0.04, 0.9, c, u - 5 + k * 0.54, -4.2, 0 - k * 0.37);
      for (const y of [-1.15, -1.65]) { beam(3.2, 0.05, 0.05, c, u, -6.3, y); beam(0.05, 0.05, 2.6, c, u + 1.6, -5, y); beam(0.05, 0.05, 1.6, c, u - 1.6, -5.5, y); }
      for (const [a, v] of [[-1.6, -6.3], [-0.5, -6.3], [0.6, -6.3], [1.6, -6.3], [1.6, -5], [1.6, -3.8]]) beam(0.06, 1.1, 0.06, c, u + a, v, -1.7);
    }
    if (i === BAYS) continue;
    const a = u + 1.5, b = u + GAP - 1.5, m = (a + b) / 2, W = b - a;
    // 수문: 어두운 강판에 가로 들보 다섯과 세로 버팀, 빗버팀
    beam(W, 11.9, 0.4, '#4a5251', m, 1.4, -7.9);
    for (let k = 0; k < 5; k++) { beam(W, 0.34, 0.9, '#6d7674', m, 0.75, -12.9 + k * 2.3); beam(W, 0.12, 0.34, '#87908d', m, 0.2, -12.9 + k * 2.3); }
    for (let k = 0; k < 5; k++) beam(0.2, 10.6, 0.6, '#626b69', a + 0.3 + (k * (W - 0.6)) / 4, 0.7, -8.2);
    for (let k = 0; k < 4; k++) for (const [y, s] of [[-11.75, 1], [-9.45, -1], [-7.15, 1], [-4.85, -1]] as const) beam(Math.hypot(W / 4, 2.3), 0.13, 0.13, '#7b8482', a + (W * (k + 0.5)) / 4, 0.25, y, (k % 2 ? s : -s) * Math.atan2(2.3, W / 4));
    for (const q of [a, b]) beam(0.35, 14, 0.8, '#5b6260', q, 1.6, -8.6);
    // 물이 넘는 비탈: 수문 밑 턱에서 둥글게 휘어 물속으로 든다
    const slope: [number, number][] = [[3.5, -14], [1.2, -13.55], [-1.5, -14.1], [-4, -15.4], [-6.5, -17.1], [-9.5, -18.9], [-13, -20.1], [-18, WET - 0.2], [-19.5, -23]]; g.push(sweep(a - 0.2, b + 0.2, slope, i % 2 ? '#6b6e71' : '#707376'));
    // 권양기와 들보 밑 관
    g.push(box(3, 1.3, 1.6, '#8b9298', at(u + 5, 9.4, 17)), box(1.4, 1, 1.3, '#9ca2a4', at(u + 11, 9.8, 16.9)), box(13, 0.16, 0.16, '#59656b', at(u + 8, 7.9, 13.6)), box(13, 0.16, 0.16, '#59656b', at(u + 8, 11.3, 13.6)), cyl(0.62, 0.62, 2.2, 10, '#a9b2b4', T(-(u + 8), 17, 9.5, 0, 0, Math.PI / 2)));
  }
  g.push(box(SPAN, 1.25, 0.3, '#66737a', at(SPAN / 2, 7.5, 15.4)), box(SPAN, 1.25, 0.3, '#66737a', at(SPAN / 2, 11.7, 15.4)), box(SPAN + 3, 0.22, 5.4, '#b9bfbc', at(SPAN / 2, 9.6, 16.1)));
  for (const v of [7, 12.2]) { for (const y of [16.7, 17.2]) beam(SPAN + 3, 0.06, 0.06, '#aeb8ba', SPAN / 2, v, y); for (let u = -1; u <= SPAN; u += 4) beam(0.06, 1, 0.06, '#aeb8ba', u, v, 16.7); }
  // 마루 난간
  for (const v of [-3.45, 11.6]) { const u0 = v < 0 ? 10 : 0, L = SPAN - u0; for (const y of [0.55, 1.1]) beam(L, 0.07, 0.07, v < 0 ? '#b7b09a' : '#8b9092', u0 + L / 2, v, y); for (let u = u0; u <= SPAN; u += v < 0 ? 2 : 4) beam(0.08, 1.1, 0.08, v < 0 ? '#aaa48f' : '#8b9092', u, v, 0.55); }
  // 길 쪽 끝의 옹벽
  g.push(loft([[-0.35, 0], [-23, 1.4]].map(([y, o]) => ({ y, p: [[-6, 11.5], [-6, -11.4 - o], [lerp(6, 7, o / 1.4), -11.4 - o], [lerp(6, 7, o / 1.4), -6], [0.2, -6], [0.2, 11.5]] as [number, number][] })), '#7d8083'));
  return g;
}
