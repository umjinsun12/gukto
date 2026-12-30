import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { INN_67 } from '../sections/namhangang-67-land';
import { weathered } from './weather';

/** 219번 오른쪽의 노란 지붕 건물(63.62km): 흰 벽 세 층 위에 안으로 휜 노란 지붕층, 가운데의 노란 탑.
 *  바닥꼴은 참고 자료, 높이와 창은 219번 자료에서 쟀다. 참고 자료에 안 보이는 남쪽 벽의 창은 어림이다. 간판과 벽 그림은 만들지 않는다 */
type P2 = [number, number];
type V3 = [number, number, number];
const WALL = '#ddd8c9', ROOF = '#cda866', BAND = '#cc9a50', TOWER = '#c4a068', TEAL = '#4c8d80';
/** 지붕층의 옆모습: [벽에서 나온 거리, 높이] */
const HOOD: P2[] = [[0, 8.75], [0.5, 8.75], [0.55, 9.05], [0.42, 9.9], [0.15, 10.9], [-0.25, 11.8], [-0.75, 12.5], [-1.05, 12.5], [-1.05, 12]];

export function buildInn67(field: TerrainField) {
  const { at: [cx, cz], foot, tower, block, rows } = INN_67, near = field.route.nearest(cx, cz, 330); if (!near) return null;
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), base = INN_67.y;
  const poly = (P: V3[], hex: string, k = 1) => { c.set(hex).multiplyScalar(k); for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) { pos.push(p[0], base + p[1], p[2]); col.push(c.r, c.g, c.b); } };
  const cap = (P: P2[], y: number, hex: string) => { for (const t of THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), [])) { const [a, b, d] = t.map((i) => P[i]), up = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0; poly((up ? [a, b, d] : [a, d, b]).map(([x, z]) => [x, y, z] as V3), hex); } };
  const F = foot as P2[], n = F.length, area = F.reduce((s, [x, z], i) => { const [u, v] = F[(i + 1) % n]; return s + x * v - u * z; }, 0), sg = area > 0 ? 1 : -1;
  /** 바닥꼴을 바깥으로 e 만큼 넓힌 줄 */
  const out = (P: P2[], e: number, s = sg): P2[] => P.map((b, i) => { const a = P[(i + P.length - 1) % P.length], d = P[(i + 1) % P.length], N = ([x, z]: P2, [u, v]: P2): P2 => { const l = Math.hypot(u - x, v - z); return [(s * (v - z)) / l, (-s * (u - x)) / l]; }, p = N(a, b), q = N(b, d), k = Math.max(0.45, 1 + p[0] * q[0] + p[1] * q[1]); return [b[0] + ((p[0] + q[0]) / k) * e, b[1] + ((p[1] + q[1]) / k) * e]; });
  const ring = (A: P2[], y0: number, B: P2[], y1: number, hex: string) => A.forEach((a, i) => { const j = (i + 1) % A.length; poly([[a[0], y0, a[1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[i][0], y1, B[i][1]]], hex); });
  const low = Math.min(...F.map(([x, z]) => field.height(x, z))) - base - 0.4;
  ring(F, low, F, HOOD[0][1], WALL); HOOD.slice(1).forEach(([e, y], i) => ring(out(F, HOOD[i][0]), HOOD[i][1], out(F, e), y, i < 2 ? BAND : ROOF)); cap(out(F, -1.05), 12, TEAL);
  const box = ([x0, z0, x1, z1]: number[], top: number, hex: string, lid: string, lip: number) => { const Q: P2[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], O = out(Q, lip, 1); ring(Q, low, Q, top - 0.45, hex); ring(Q, top - 0.45, O, top - 0.35, hex); ring(O, top - 0.35, O, top, hex); cap(O, top, lid); };
  box(tower, 16.8, TOWER, TEAL, 0.12); box(block, 14.3, TOWER, '#cfc9b8', 0.08);
  /** 벽을 따라 u, 위로 y, 밖으로 e */
  for (const { from, to, u, hood } of rows as { from: P2; to: P2; u: number[]; hood: boolean }[]) {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / L, tz = (to[1] - from[1]) / L, m: P2 = [cx - from[0], cz - from[1]], k = m[0] * tz - m[1] * tx > 0 ? -1 : 1, on = (a: number, y: number, e: number): V3 => [from[0] + tx * a + k * tz * e, y, from[1] + tz * a - k * tx * e];
    const quad = (a: number, w: number, y0: number, y1: number, e: number, hex: string) => poly([on(a - w / 2, y0, e), on(a + w / 2, y0, e), on(a + w / 2, y1, e), on(a - w / 2, y1, e)], hex);
    /** 위가 둥근 테두리 */
    const arch = (a: number, y: number, w: number, h: number): P2[] => [[a - w / 2, y], [a + w / 2, y], ...Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI; return [a + (w / 2) * Math.cos(t), y + h - w * 0.32 + w * 0.32 * Math.sin(t)] as P2; })];
    const pane = (a: number, y: number, e: number) => { quad(a, 1.05, y - 0.7, y + 0.7, e + 0.02, '#eceae3'); quad(a, 0.87, y + 0.03, y + 0.61, e + 0.035, '#33424a'); quad(a, 0.87, y - 0.61, y - 0.03, e + 0.035, '#5c7075'); };
    const slab = (A: P2[], e0: number, e1: number, hex: string) => { A.forEach((p, i) => { const q = A[(i + 1) % A.length]; poly([on(p[0], p[1], e0), on(q[0], q[1], e0), on(q[0], q[1], e1), on(p[0], p[1], e1)], hex, 0.9); }); poly(A.map(([a, y]) => on(a, y, e1)), hex); };
    for (const f of u) { const a = f * L; for (const y of [2, 4.8, 7.6]) { slab(arch(a, y - 0.85, 1.75, 2), 0, 0.09, WALL); slab(arch(a, y - 0.78, 1.45, 1.78), 0.09, 0.11, '#cfc9b9'); pane(a, y, 0.11); } if (hood) { slab(arch(a, 9.75, 1.6, 2), -0.6, 0.62, ROOF); slab(arch(a, 9.88, 1.3, 1.72), 0.62, 0.64, '#b98f4e'); pane(a, 10.65, 0.64); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 0.7)); m.castShadow = m.receiveShadow = true; return m;
}
