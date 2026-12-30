import * as THREE from 'three';
import { lerp } from '../core/math';
import type { SpotKit } from './bukhangang-spots';
import { box, merge, T } from './geo';
import { canvasTexture } from './textures';

type Pt = [number, number];
/** 57.48~57.87km 왼쪽(197·198번)의 검은 해가림 그물을 친 밭. 2015년 참고 자료에는 없고 2026년 12월에 본 참고 자료에 있다.
 *  [노선 거리, 줄 수, 남쪽 끝선, 북쪽 끝선]. 자리와 줄 수, 줄 사이의 흰 끈은 참고 자료, 그물의 높이와 기울기, 기둥은 어림이다 */
const ARRAYS: [number, number, Pt[], Pt[]][] = [
  [57530, 8, [[31325, -31876.3], [31345, -31876.5], [31361, -31879.8], [31376.5, -31883], [31396.5, -31890.8], [31420, -31898.5]], [[31322, -31891.5], [31345, -31896], [31361, -31899.6], [31376.5, -31902.8], [31396.5, -31907], [31420, -31911.5]]],
  [57720, 4, [[31500, -31913.8], [31524, -31921.5], [31550, -31929.5], [31576, -31942], [31602, -31952.8]], [[31500.5, -31923.5], [31524, -31930.5], [31550, -31938], [31576, -31949.5], [31601.5, -31958]]],
  [57760, 3, [[31501.5, -31902.5], [31524, -31911], [31550, -31921], [31578, -31932], [31605.6, -31943.5], [31625, -31952.5], [31645, -31963], [31668.5, -31977]], [[31501.5, -31910], [31524, -31918.5], [31550, -31926], [31578, -31937], [31605.6, -31947.5], [31625, -31956], [31645, -31966.4], [31667, -31980.2]]],
];
/** 풀과 덤불을 비울 자리 */
export const SOLAR_CLEAR: number[][] = ARRAYS.map(([, , a, b]) => [...a, ...[...b].reverse()].flat());

export function buildSolar({ has, mesh }: SpotKit, ground: (x: number, z: number) => number) {
  const net: THREE.BufferGeometry[] = [], rest: THREE.BufferGeometry[] = [];
  const along = (q: Pt[], t: number): Pt => { const f = t * (q.length - 1), i = Math.min(q.length - 2, Math.floor(f)); return [lerp(q[i][0], q[i + 1][0], f - i), lerp(q[i][1], q[i + 1][1], f - i)]; };
  /** 위아래 두 줄을 잇는 그물 한 폭 */
  const sheet = (a: THREE.Vector3[], b: THREE.Vector3[]) => { const pos: number[] = [], uv: number[] = [], idx: number[] = []; let d = 0; a.forEach((p, i) => { if (i) d += p.distanceTo(a[i - 1]); const q = b[i]; pos.push(p.x, p.y, p.z, q.x, q.y, q.z); uv.push(d / 2, 0, d / 2, p.distanceTo(q) / 2); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k, k + 1, k - 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); net.push(g); };
  const LOW = 1.05, HIGH = 1.75;
  for (const [s, rows, south, north] of ARRAYS) {
    if (!has(s)) continue; const L = south.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - south[i][0], p[1] - south[i][1]), 0), n = Math.round(L / 3.6);
    const at = (t: number, f: number) => { const a = along(south, t), b = along(north, t), x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f); return new THREE.Vector3(x, ground(x, z), z); }, up = (p: THREE.Vector3, h: number) => p.clone().setY(p.y + h);
    for (let r = 0; r < rows; r++) {
      const lo: THREE.Vector3[] = [], hi: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const sag = i % 2 ? 0.07 : 0; lo.push(up(at(i / n, r / rows), LOW - sag)); hi.push(up(at(i / n, (r + 0.95) / rows), HIGH - sag)); }
      sheet(lo, hi); // 남쪽이 낮은 한 폭
      for (let i = 0; i < n; i++) { const a = lo[i], b = lo[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z); rest.push(box(d, 0.03, 0.05, '#c9cdd0', T((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.03, (a.z + b.z) / 2, Math.atan2(a.z - b.z, b.x - a.x), 0, Math.atan2(b.y - a.y, d)))); }
      for (let i = 0; i <= n; i += 2) for (const [p, h] of [[lo[i], LOW], [hi[i], HIGH]] as const) rest.push(box(0.06, h + 0.25, 0.06, '#77695a', T(p.x, p.y - h / 2 - 0.14, p.z)));
      for (const e of [0, 1]) sheet([lo[e * n], hi[e * n]], [up(at(e, r / rows), 0.1), up(at(e, (r + 0.95) / rows), 0.1)]); // 양 끝에 늘어뜨린 그물
    }
    for (const [f, h] of [[0, LOW], [1 - 0.05 / rows, HIGH]]) { const a: THREE.Vector3[] = [], b: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const p = at(i / n, f); a.push(up(p, h - (i % 2 ? 0.07 : 0))); b.push(up(p, 0.12)); } sheet(a, b); } // 앞뒤 가장자리
  }
  if (!net.length) return;
  const map = canvasTexture(256, 256, (g) => { g.fillStyle = '#1b1e23'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 4) { g.fillStyle = i % 8 ? '#23272d' : '#14171b'; g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); } g.fillStyle = '#2d3239'; g.fillRect(0, 0, 256, 3); }, true);
  mesh(merge(net), new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), true);
  mesh(merge(rest), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), false);
}
