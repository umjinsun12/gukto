import * as THREE from 'three';
import type { HanRampDef } from '../sections/hangang-parts';
import type { TerrainField } from '../core/terrain-field';
import { clamp } from '../core/math';

/** 다리 보도에서 둔치로 되돌아 내려오는 보행자 경사로(98번 영동대교). 자리는 참고 자료, 겉모습은 참고 자료를 따랐고 두께와 기둥 간격은 어림이다 */
export function buildRamp(q: HanRampDef, field: TerrainField): THREE.Group {
  const group = new THREE.Group(), R = field.route, y0 = R.at(clamp(q.pts[q.pts.length - 1][0], 0, R.length)).y;
  // 길 위의 점을 0.8m 마다 놓는다. 되돌이는 pts 로 적은 점들을 그대로 잇는다
  const raw = q.pts.map(([s, l, h]) => { const p = R.offset(s, l); return new THREE.Vector3(p.x, y0 + h, p.z); }), C: THREE.Vector3[] = [];
  for (let i = 1; i < raw.length; i++) { const n = Math.max(1, Math.ceil(raw[i].distanceTo(raw[i - 1]) / 2)); for (let k = i > 1 ? 1 : 0; k <= n; k++) C.push(raw[i - 1].clone().lerp(raw[i], k / n)); }
  const N = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z) || 1; return new THREE.Vector3(-z / d, 0, x / d); });
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), tri = (...v: THREE.Vector3[]) => { for (const p of v) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3) => tri(a, b, d, b, e, d), at = (i: number, u: number, h: number) => C[i].clone().addScaledVector(N[i], u).add(new THREE.Vector3(0, h, 0));
  /** 단면 고리를 길게 민다: [옆, 높이] 와 변마다의 색 */
  const sweep = (ring: [number, number][], hue: string[], from = 0, to = C.length - 1) => { for (let i = from; i < to; i++) for (let j = 0; j < ring.length; j++) { const k = (j + 1) % ring.length; c.set(hue[j % hue.length]); quad(at(i, ...ring[j]), at(i, ...ring[k]), at(i + 1, ...ring[j]), at(i + 1, ...ring[k])); } };
  const w = q.w / 2, D = 0.75, STEEL = q.color, DARK = new THREE.Color(q.color).multiplyScalar(0.55).getStyle();
  const land = Math.max(1, C.findIndex((p) => p.y - y0 < 1.1)), top = land < 2 ? C.length - 1 : land;
  sweep([[-w, 0], [w, 0], [w, -0.35], [w * 0.55, -D], [-w * 0.55, -D], [-w, -0.35]], ['#6d4a40', STEEL, DARK, DARK, DARK, STEEL], 0, top);
  // 땅에 가까운 끝은 콘크리트 턱 위의 바닥
  if (top < C.length - 1) sweep([[-w, 0], [w, 0], [w, -1.6], [-w, -1.6]], ['#a7a49b', '#8f8c84', '#8f8c84', '#8f8c84'], top, C.length - 1);
  // 난간: 위아래 가로대와 세로살
  for (const u of [-w + 0.05, w - 0.05]) {
    for (const [h, t] of [[1.15, 0.045], [0.18, 0.03]] as const) sweep([[u - t, h + t], [u + t, h + t], [u + t, h - t], [u - t, h - t]], [STEEL]);
    for (let i = 0; i < C.length - 1; i++) { const n = 5; for (let k = 0; k < n; k++) { const p = at(i, u, 0).lerp(at(i + 1, u, 0), k / n), e = k ? 0.014 : 0.04, a = p.clone(), b = p.clone().add(new THREE.Vector3(0, 1.15, 0)); c.set(STEEL); for (const m of [N[i], new THREE.Vector3(-N[i].z, 0, N[i].x)]) quad(a.clone().addScaledVector(m, -e), a.clone().addScaledVector(m, e), b.clone().addScaledVector(m, -e), b.clone().addScaledVector(m, e)); } }
  }
  // 기둥: 자료에 적은 자리에 둥근 강관과 위의 받침
  for (const [s, l, r] of q.posts) { const p = R.offset(s, l); let best = 0, d = 1e9; C.forEach((v, i) => { const e = Math.hypot(v.x - p.x, v.z - p.z); if (e < d) { d = e; best = i; } }); const y = C[best].y - D, g = field.height(p.x, p.z) - 0.4; if (y - g < 1) continue; const K = 14; c.set(q.post ?? STEEL); for (let i = 0; i < K; i++) { const a = (i / K) * Math.PI * 2, b = ((i + 1) / K) * Math.PI * 2, v = (t: number, h: number, k: number) => new THREE.Vector3(p.x + Math.cos(t) * k, h, p.z + Math.sin(t) * k); quad(v(a, y - 0.5, r), v(b, y - 0.5, r), v(a, g, r), v(b, g, r)); quad(v(a, y, r * 1.8), v(b, y, r * 1.8), v(a, y - 0.5, r), v(b, y - 0.5, r)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; group.add(m); return group;
}
