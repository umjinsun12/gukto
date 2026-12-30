import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { weathered } from './weather';

/** 남한강을 건너는 걷는 출렁다리(63.11km). 참고 자료에서 잰 자리: 상판은 길 오른쪽 29m 의 둥근 광장에서 시작해 길 위를 지나 강을 건너고, 큰 탑 하나가 왼쪽 72m 물가에 선다.
 *  탑의 높이와 줄의 처짐은 어림이다 */
/** 길과 만나는 자리와 강 쪽으로 뻗은 방향(월드 좌표). START 길 오른쪽 끝, TOWER 탑, SPAN 건너편 끝까지의 거리(m, 음수가 강 쪽) */
const CROSS = [30528.9, 27178.4] as const, AXIS = [-0.1, -0.995] as const, START = 34, TOWER = -77, SPAN = -515, UP = 40, WIDE = 2.4;

export function buildHanging(field: TerrainField): THREE.Group {
  const group = new THREE.Group(), route = field.route; if (!field.data.def.crests) return group;
  const near = route.nearest(CROSS[0], CROSS[1], 700); if (!near) return group;
  const o = { x: CROSS[0], y: route.at(near.s).y, z: CROSS[1] }, [dx, dz] = AXIS, ex = -dz, ez = dx;
  const deckY = o.y + 7.2, at = (d: number, side: number, y: number): [number, number, number] => [o.x + dx * d + ex * side, y, o.z + dz * d + ez * side];
  /** 상판은 가운데가 조금 처진다. d 는 길에서 물 쪽으로 잰 거리 */
  const floor = (d: number) => (d < -TOWER ? deckY + (d + START) / 60 : deckY + 1.7 - 2.4 * Math.sin(Math.PI * (d + TOWER) / (-SPAN + TOWER)));
  const solids = new Map<string, number[]>(), quad = (key: string, a: number[], b: number[], c: number[], d: number[]) => { const l = solids.get(key) ?? []; l.push(...a, ...b, ...c, ...a, ...c, ...d); solids.set(key, l); };
  const bar = (key: string, a: [number, number, number], b: [number, number, number], r: number) => { // 네모난 막대
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = B.clone().sub(A).normalize(), u = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), p = u.clone().cross(t).normalize().multiplyScalar(r), q = t.clone().cross(p).normalize().multiplyScalar(r);
    const c = (v: THREE.Vector3, i: number, j: number) => v.clone().addScaledVector(p, i).addScaledVector(q, j).toArray(), K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    K.forEach(([i, j], k) => { const [m, n] = K[(k + 1) % 4]; quad(key, c(A, i, j), c(A, m, n), c(B, m, n), c(B, i, j)); });
  };
  const H = WIDE / 2, step = 6;
  for (let d = -START; d < -SPAN; d += step) {
    const e = Math.min(-SPAN, d + step), y0 = floor(d), y1 = floor(e), P = (k: number, side: number, y: number) => at(k, side, y);
    quad('deck', P(d, -H, y0), P(d, H, y0), P(e, H, y1), P(e, -H, y1)); quad('steel', P(d, H, y0 - 0.35), P(d, -H, y0 - 0.35), P(e, -H, y1 - 0.35), P(e, H, y1 - 0.35));
    for (const q of [-1, 1]) { quad('steel', P(d, q * H, y0 - 0.35), P(d, q * H, y0 + 0.02), P(e, q * H, y1 + 0.02), P(e, q * H, y1 - 0.35)); for (const h of [0.45, 0.85, 1.25]) bar('rail', P(d, q * H, y0 + h), P(e, q * H, y1 + h), 0.025); bar('rail', P(d, q * H, y0), P(d, q * H, y0 + 1.28), 0.035); }
  }
  // 탑: 물 위의 받침과 위로 모이는 두 다리, 위쪽의 가로대
  const top = deckY + UP, foot = field.water - 2;
  for (const q of [-1, 1]) { const legs = [[foot, 7.5], [deckY, 6], [deckY + UP * 0.6, 3.4], [top, 1.1]] as const; for (let i = 0; i < 3; i++) for (const k of [-0.9, 0.9]) bar('tower', at(-TOWER + k, q * legs[i][1], legs[i][0]), at(-TOWER + k, q * legs[i + 1][1], legs[i + 1][0]), 0.55); }
  for (const [h, w] of [[-1.2, 6], [UP * 0.6, 3.4], [UP * 0.97, 1.2]]) bar('tower', at(-TOWER, -w, deckY + h), at(-TOWER, w, deckY + h), 0.7);
  bar('pad', at(-TOWER, -9, foot + 1.6), at(-TOWER, 9, foot + 1.6), 3);
  // 주줄과 매단 줄
  const cable = (d: number) => { if (d < -TOWER) { const t = (d + START) / (-TOWER + START); return floor(d) + 1.4 + (top - 1 - floor(-TOWER) - 1.4) * t ** 1.5; } const t = (d + TOWER) / (-SPAN + TOWER); return floor(d) + 1.6 + (top - 1 - floor(-TOWER) - 1.6) * (1 - Math.min(1, t * 1.06)) ** 2.1; };
  for (const q of [-1, 1]) for (let d = -START; d < -SPAN; d += step) { const e = Math.min(-SPAN, d + step), w = (k: number) => q * (H + 0.3 + 1.2 * Math.max(0, 1 - Math.abs(k + TOWER) / 60)); bar('cable', at(d, w(d), cable(d)), at(e, w(e), cable(e)), 0.07); bar('cable', at(d, w(d), cable(d)), at(d, q * H, floor(d)), 0.02); }
  // 길 쪽 끝: 둥근 광장에서 돌아 오르는 비탈 바닥과 기둥
  for (let i = 0; i < 26; i++) { const f = (k: number) => { const a = (k / 26) * Math.PI * 1.75, R = 12, y = deckY - (deckY - o.y - 0.4) * (k / 26); return { a, y, p: (r: number, h: number) => at(-START - Math.sin(a) * r, 12 - Math.cos(a) * r, y + h), R }; }, A = f(i), B = f(i + 1);
    quad('deck', A.p(10.7, 0), A.p(13.3, 0), B.p(13.3, 0), B.p(10.7, 0)); quad('steel', A.p(13.3, -0.4), A.p(10.7, -0.4), B.p(10.7, -0.4), B.p(13.3, -0.4)); for (const r of [10.7, 13.3]) { quad('steel', A.p(r, -0.4), A.p(r, 0.02), B.p(r, 0.02), B.p(r, -0.4)); for (const h of [0.6, 1.2]) bar('rail', A.p(r, h), B.p(r, h), 0.03); bar('rail', A.p(r, 0), A.p(r, 1.2), 0.035); } if (i % 4 === 2) bar('tower', A.p(12, -0.3), [A.p(12, 0)[0], o.y - 1, A.p(12, 0)[2]], 0.3); }
  for (const d of [-24, -8, 12, 40]) for (const q of [-1, 1]) { const [x, , z] = at(d, q * 1, 0); bar('tower', [x, floor(d) - 0.3, z], [x, Math.min(o.y, field.height(x, z)) - 1, z], 0.3); }
  const TONE: Record<string, [string, number]> = { deck: ['#8f8c85', 0.9], steel: ['#9aa3a6', 0.6], rail: ['#c5cacb', 0.45], tower: ['#e6e7e4', 0.6], pad: ['#b5b2a8', 0.95], cable: ['#d4d6d4', 0.5] };
  for (const [key, l] of solids) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); const [hex, rough] = TONE[key], m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: key === 'rail' || key === 'cable' ? 0.35 : 0, side: THREE.DoubleSide }), 0.4)); m.castShadow = key === 'deck' || key === 'tower'; m.receiveShadow = true; group.add(m); }
  return group;
}
