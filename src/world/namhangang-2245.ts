import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { rng } from '../core/math';
import { weathered } from './weather';

/** 능내역~양수역의 전국 참고 자료(22·23·25·30·38·40·45번)과 77번에서 새로 본 것. 자리와 크기는 카메라 높이(약 1.85m)를 자로 삼은 어림값이고, 상호와 전화번호는 옮기지 않는다 */
export type Look2245 = 'way22' | 'way23' | 'way25' | 'way30' | 'way38' | 'way40' | 'way45';
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });
const frame = (field: TerrainField, s: number, l: number, turn = 0) => { const p = field.route.offset(s, l), y = Math.abs(l) < 4.4 ? p.y : field.height(p.x, p.z); return T(p.x, y, p.z, Math.atan2(-p.tx, -p.tz) + turn); };
const solid = (g: THREE.Group, parts: THREE.BufferGeometry[], k = 0.8) => { const m = new THREE.Mesh(merge(parts), weathered(std('#ffffff', { vertexColors: true }), k)); m.castShadow = m.receiveShadow = true; g.add(m); };
const face = (g: THREE.Group, m: THREE.Matrix4, w: number, h: number, W: number, H: number, bg: string, draw: (c: CanvasRenderingContext2D) => void) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: canvasTexture(W, H, (c) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c); }) })); o.applyMatrix4(m); o.castShadow = o.receiveShadow = true; g.add(o); };
/** 모양대로 오린 표지판. 앞은 그림, 뒤는 회색 민판 */
const card = (g: THREE.Group, m: THREE.Matrix4, w: number, h: number, W: number, H: number, cut: (c: CanvasRenderingContext2D) => void, draw: (c: CanvasRenderingContext2D) => void) => {
  const at = (map: THREE.Texture, side: THREE.Side) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map, alphaTest: 0.5, side, roughness: 0.6 })); o.applyMatrix4(m); o.castShadow = side === THREE.FrontSide; o.receiveShadow = true; g.add(o); };
  at(canvasTexture(W, H, (c) => { cut(c); c.clip(); c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c); }), THREE.FrontSide); at(canvasTexture(W, H, (c) => { cut(c); c.fillStyle = '#9b9fa1'; c.fill(); }), THREE.BackSide);
};
const round = (c: CanvasRenderingContext2D) => { c.beginPath(); c.arc(128, 128, 126, 0, 7); };
/** 읽히지 않는 글줄: 글자만 한 획 뭉치를 줄지어 찍는다 */
const scribble = (c: CanvasRenderingContext2D, x: number, y: number, n: number, px: number, color: string, seed: number) => {
  const r = rng(seed); c.strokeStyle = color; c.lineWidth = px * 0.13;
  for (let i = 0; i < n; i++) { if (r() < 0.12) continue; const a = x + i * px * 1.02, q = px * 0.4; c.beginPath(); for (let k = 0; k < 4; k++) { const u = (r() - 0.5) * q * 0.6; if (r() < 0.55) { c.moveTo(a - q * (0.5 + r() * 0.5), y + (k / 1.5 - 1) * q); c.lineTo(a + q * (0.4 + r() * 0.5), y + (k / 1.5 - 1) * q); } else { c.moveTo(a + u, y - q * (0.3 + r() * 0.7)); c.lineTo(a + u, y + q * (0.3 + r() * 0.7)); } } c.stroke(); }
};
const bike = (c: CanvasRenderingContext2D, x: number, y: number, k: number) => { c.lineWidth = 7 * k; for (const e of [-34, 34]) { c.beginPath(); c.arc(x + e * k, y, 22 * k, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x - 34 * k, y); c.lineTo(x - 14 * k, y - 34 * k); c.lineTo(x + 22 * k, y - 34 * k); c.lineTo(x + 34 * k, y); c.moveTo(x - 14 * k, y - 34 * k); c.lineTo(x + 2 * k, y); c.lineTo(x + 22 * k, y - 34 * k); c.lineTo(x + 18 * k, y - 50 * k); c.stroke(); };
const FONT = "'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

export const is2245 = (l: string): l is Look2245 => /^way(22|23|25|30|38|40|45|77)$/.test(l);
export function build2245(field: TerrainField, g: THREE.Group, look: Look2245, from: number, to: number) { ({ way22, way23, way25, way30, way38, way40, way45 })[look](field, g, from, to); }

/** 22 건널목 앞(s 는 사진을 찍은 자리): 초록 바탕에 노란 띠를 두른 볼라드 넷, 붉은 정지 표지, 갈색 안내 기둥, 왼쪽 둔덕의 큰 간판 */
function way22(field: TerrainField, g: THREE.Group, s: number) {
  const parts: THREE.BufferGeometry[] = [], put = (d: number, l: number, q: THREE.BufferGeometry[], turn = 0) => { const m = frame(field, s + d, l, turn); parts.push(...q.map((x) => x.applyMatrix4(m))); };
  for (const l of [-1.1, 0.35, 2.05, 3.7]) put(7.2, l, [cyl(0.055, 0.055, 0.82, 12, '#2f5a3a', T(0, 0.41, 0)), ...[0.3, 0.5, 0.7].map((h) => cyl(0.058, 0.058, 0.07, 12, '#d8b32c', T(0, h, 0)))]);
  put(7.5, 5.4, [cyl(0.04, 0.04, 2.6, 10, '#a9adae', T(0, 1.3, -0.04)), box(0.05, 0.5, 0.02, '#a9adae', T(0, 2.4, -0.02))]);
  card(g, frame(field, s + 7.5, 5.4).multiply(T(0, 2.4, 0.03)), 0.8, 0.8, 256, 256, (c) => { c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(128 + 134 * Math.cos((i + 0.5) * Math.PI / 4), 128 + 134 * Math.sin((i + 0.5) * Math.PI / 4)); c.closePath(); }, (c) => { c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#bb2028'; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(128 + 122 * Math.cos((i + 0.5) * Math.PI / 4), 128 + 122 * Math.sin((i + 0.5) * Math.PI / 4)); c.fill(); c.fillStyle = '#fff'; c.font = `800 92px ${FONT}`; c.fillText('정지', 128, 104); c.font = `800 50px ${FONT}`; c.fillText('STOP', 128, 182); });
  // 농장 안내판: 참고 자료의 상호와 전화번호는 옮기지 않고 글줄이 있던 자리에 읽히지 않는 획만 둔다
  face(g, frame(field, s + 11, -9.5, 0.35).multiply(T(0, 5.7, 0.055)), 4, 2.4, 1000, 600, '#d9d0a0', (c) => {
    c.fillStyle = '#d8c85e'; c.fillRect(0, 0, 1000, 196); scribble(c, 70, 58, 15, 56, '#2b2a24', 3); scribble(c, 70, 142, 13, 66, '#2b2a24', 4);
    c.fillStyle = '#2c3f96'; c.fillRect(0, 200, 1000, 196); scribble(c, 100, 300, 5, 134, '#f0efe6', 5); c.fillStyle = '#d2323a'; c.beginPath(); c.moveTo(970, 300); c.lineTo(880, 232); c.lineTo(880, 272); c.lineTo(772, 272); c.lineTo(772, 328); c.lineTo(880, 328); c.lineTo(880, 368); c.fill();
    c.fillStyle = '#bf3448'; c.fillRect(0, 400, 1000, 200); scribble(c, 70, 456, 15, 58, '#f3efe8', 6); scribble(c, 120, 545, 11, 72, '#f3efe8', 7);
  });
  put(7, 4.9, [box(0.16, 1.7, 0.16, '#5e4030', T(0, 0.85, 0)), box(0.5, 0.3, 0.06, '#6e4a36', T(0.1, 1.5, 0.08)), box(0.5, 0.2, 0.06, '#7b5742', T(0.1, 1.15, 0.08))]);
  // 큰 간판: 노랑·파랑·빨강 세 칸
  put(11, -9.5, [box(0.12, 6.9, 0.12, '#4a4f52', T(-1.8, 3.45, -0.1)), box(0.12, 6.9, 0.12, '#4a4f52', T(1.8, 3.45, -0.1)), box(4.1, 2.5, 0.08, '#c8cac6', T(0, 5.7, 0))], 0.35);
  solid(g, parts, 0.5);
}

/** 23 콘크리트 자전거 대여소: 앞면은 유리와 간판, 회색 금속 지붕 띠, 차양 아래 세워 둔 자전거, 초록 자판기 */
function way23(field: TerrainField, g: THREE.Group, from: number, to: number) {
  const L = to - from, D = 6, H = 3.9, m = frame(field, (from + to) / 2, 5.3 + D / 2), at = (q: THREE.BufferGeometry[]) => q.map((x) => x.applyMatrix4(m)), W = '#96968f';
  // 여기서 x 는 오른쪽(길에서 멀어지는 쪽), z 는 되돌아보는 쪽
  const parts = [box(D, H, 0.25, W, T(0, H / 2, L / 2)), box(D, H, 0.25, W, T(0, H / 2, -L / 2)), box(0.25, H, L, W, T(D / 2, H / 2, 0)), box(0.25, 2.6, L * 0.42, W, T(-D / 2, 1.3, L * 0.29)), box(0.2, 2.6, L * 0.56, '#3a3f42', T(-D / 2 + 1.1, 1.3, -L * 0.21)),
    box(0.14, 1.3, L - 0.2, '#2e363b', T(-D / 2, 3.25, 0)), box(D + 1.1, 0.5, L + 0.7, '#7e8486', T(-0.1, H + 0.2, 0, 0, 0, 0.12)), box(0.12, 0.55, L + 0.7, '#6d7376', T(-D / 2 - 0.62, H - 0.05, 0)),
    box(1.9, 0.06, L * 0.5, '#d9dad6', T(-D / 2 - 0.9, 2.5, -L * 0.22, 0, 0, 0.1)), box(0.8, 1.85, 1.9, '#2b7a4b', T(-D / 2 - 0.45, 0.93, L * 0.12)), box(0.05, 1.3, 0.85, '#dfe6e2', T(-D / 2 - 0.87, 1.05, L * 0.12 + 0.45)), box(0.02, 1.1, 0.8, '#1f8a52', T(-D / 2 - 0.88, 1.05, L * 0.12 - 0.5))];
  for (let i = 0; i < 9; i++) parts.push(box(0.16, 1.3, 0.05, '#777d7f', T(-D / 2, 3.25, -L / 2 + 0.7 + (i * (L - 1.4)) / 8)));
  parts.push(box(0.9, 1.3, 0.05, '#30363a', T(1.6, 1.9, L / 2 + 0.14)), cyl(0.3, 0.3, 0.03, 20, '#2d57a6', T(-1.4, 2.4, L / 2 + 0.15, 0, Math.PI / 2)), box(0.5, 0.7, 0.2, '#cfd1cd', T(-0.4, 1.3, L / 2 + 0.2)));
  // 자전거는 저마다 선 자리의 땅에 바퀴를 댄다. 참고 자료에서 거치대는 가려내지 못해 두지 않았다
  const stand = (x: number, z: number) => { const p = new THREE.Vector3(x, 0, z).applyMatrix4(m), y0 = p.y; return field.height(p.x, p.z) - y0; };
  const rod = (q: THREE.Matrix4, x0: number, y0: number, x1: number, y1: number, w: number, c: string) => { const d = Math.hypot(x1 - x0, y1 - y0); return box(d, w, w, c, q.clone().multiply(T((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, Math.atan2(y1 - y0, x1 - x0)))); };
  for (let i = 0; i < 18; i++) {
    const z = L / 2 + 0.2 - i * 0.62, x = -D / 2 - 1; if (Math.abs(z - L * 0.12) < 1.35) continue; const c = ['#5d93cf', '#8fb6dc', '#33383c', '#d8dad8', '#5d93cf'][i % 5], q = T(x, stand(x, z) + 0.01, z, -0.75);
    for (const e of [-0.52, 0.52]) { const h = q.clone().multiply(T(e, 0.335, 0)); parts.push(tint(new THREE.TorusGeometry(0.31, 0.026, 6, 20), '#26282a', h), tint(new THREE.TorusGeometry(0.285, 0.011, 4, 20), '#a9adb0', h), box(0.57, 0.007, 0.007, '#b3b7b9', h), box(0.007, 0.57, 0.007, '#b3b7b9', h), cyl(0.028, 0.028, 0.09, 8, '#8b8f92', h.clone().multiply(T(0, 0, 0, 0, Math.PI / 2)))); }
    parts.push(rod(q, -0.52, 0.335, -0.1, 0.3, 0.026, c), rod(q, -0.1, 0.3, -0.24, 0.86, 0.034, c), rod(q, -0.1, 0.3, 0.36, 0.74, 0.042, c), rod(q, -0.2, 0.68, 0.36, 0.78, 0.034, c), rod(q, -0.52, 0.335, -0.2, 0.68, 0.022, c), rod(q, 0.52, 0.335, 0.34, 0.96, 0.034, c), box(0.25, 0.05, 0.14, '#222426', q.clone().multiply(T(-0.25, 0.88, 0))), box(0.03, 0.03, 0.52, '#26282a', q.clone().multiply(T(0.33, 0.98, 0))), cyl(0.09, 0.09, 0.02, 12, '#4a4e50', q.clone().multiply(T(-0.1, 0.3, 0.05, 0, Math.PI / 2))), rod(q, -0.1, 0.3, -0.16, 0.02, 0.016, '#6d7173'));
  }
  solid(g, at(parts), 0.9);
  face(g, m.clone().multiply(T(-D / 2 - 0.1, 3.3, 0, -Math.PI / 2)), L * 0.66, 0.95, 768, 96, '#a9b6c4', (c) => { c.fillStyle = '#2c4aa0'; c.font = `800 74px ${FONT}`; c.fillText('자 전 거 대 여 소', 384, 50); });
}

/** 30 길가 나무 데크 쉼터: 밝은 갈색 마루, 붉은 갈색 난간, 등받이 의자 */
function way30(field: TerrainField, g: THREE.Group, from: number, to: number) {
  const route = field.route, l0 = 3.3, l1 = 5.5, parts: THREE.BufferGeometry[] = [], rail = new BeamBatch(), V = (s: number, l: number, h: number) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, p.y + h, p.z); };
  for (let s = from; s < to - 0.05; s += 0.15) { const p = route.offset(s + 0.07, (l0 + l1) / 2); parts.push(box(l1 - l0, 0.05, 0.142, Math.round(s * 6.7) % 3 ? '#a27b5c' : '#96704f', T(p.x, p.y + 0.03, p.z, Math.atan2(-p.tx, -p.tz)))); }
  const run = (a: [number, number], b: [number, number]) => { const n = Math.max(1, Math.round((Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1])) / 1.9)), P = (t: number, h: number) => V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h); for (let i = 0; i <= n; i++) rail.add(P(i / n, -0.2), P(i / n, 1.2), 0.14, 0.14); for (const h of [0.2, 1.02]) rail.add(P(0, h), P(1, h), 0.09, 0.07); for (let i = 0; i < n * 5; i++) rail.add(P(i / n / 5, 0.2), P(i / n / 5, 1.02), 0.05, 0.07); };
  run([from, l1], [to, l1]); run([to, l0 + 0.2], [to, l1]);
  const m = frame(field, to - 4.2, l1 - 0.6); for (const [y, x, a] of [[0.45, 0, 0], [0.72, 0.24, 1.35], [0.92, 0.29, 1.35]]) parts.push(...[-0.12, 0.05].map((d) => box(0.14, 0.035, 1.9, '#8d6a4e', m.clone().multiply(T(x + (a ? 0 : d), y, 0, 0, 0, a))))); for (const z of [-0.75, 0.75]) parts.push(box(0.42, 0.44, 0.06, '#3a3c3d', m.clone().multiply(T(0, 0.22, z))));
  solid(g, parts, 0.8); g.add(rail.build(weathered(std('#8a5238'), 0.7)));
}

/** 25 왼쪽 찻길가에 뒷면을 보이고 선 도로 표지: 아연도금 기둥에서 옆으로 뻗은 판, 뒤에 세로 살 */
function way25(field: TerrainField, g: THREE.Group, s: number) {
  const m = frame(field, s, -14.6), p = field.route.at(s), base = p.y - m.elements[13], top = base + 2.2, parts = [cyl(0.11, 0.13, top + 0.2, 12, '#b4b9ba', T(0, (top + 0.2) / 2, 0)), box(2.1, 1.1, 0.04, '#aeb4b6', T(1.15, top - 0.55, -0.12)), box(0.62, 0.3, 0.04, '#b9bebf', T(0.75, top + 0.2, -0.12))];
  for (const y of [0.15, 0.95]) parts.push(cyl(0.035, 0.035, 2.2, 8, '#c3c7c8', T(1.1, top - y, 0, 0, 0, Math.PI / 2))); for (let i = 0; i < 9; i++) parts.push(box(0.035, 1.08, 0.05, '#8f9698', T(0.2 + i * 0.24, top - 0.55, -0.08)));
  solid(g, parts.map((x) => x.applyMatrix4(m)), 0.5);
}

/** 38 북한강철교 들머리: 나무 바닥이 시작하는 자리에 선 짙은 네모 기둥 셋, 난간 밖의 횡풍 주의와 군 경계 표지, 난간에 붙여 둔 노란 막이 */
function way38(field: TerrainField, g: THREE.Group, s: number) {
  const parts: THREE.BufferGeometry[] = [], put = (d: number, l: number, q: THREE.BufferGeometry[], turn = 0) => { const m = frame(field, s + d, l, turn); parts.push(...q.map((x) => x.applyMatrix4(m))); };
  for (const l of [-1.75, 1.6, 3.25]) put(0, l, [box(0.16, 2.5, 0.16, '#4c4744', T(0, 1.25, 0)), box(0.3, 0.04, 0.3, '#5b5653', T(0, 0.05, 0))]);
  // 횡풍 주의: 붉은 테 안의 바람자루
  put(-6.7, 4.3, [box(0.11, 4.4, 0.05, '#9da1a2', T(0, 0.3, -0.03))]); const w = frame(field, s - 6.7, 4.3);
  card(g, w.clone().multiply(T(0, 2.54, 0.01)), 0.76, 0.76, 256, 256, round, (c) => {
    c.fillStyle = '#b8323c'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#eceae4'; c.beginPath(); c.arc(128, 128, 98, 0, 7); c.fill(); c.strokeStyle = '#23262a'; c.lineWidth = 7; c.beginPath(); c.moveTo(82, 178); c.lineTo(66, 104); c.stroke();
    const q = (a: number, b: number) => { const x0 = 72 + a * 128, x1 = 72 + b * 128, h = (k: number) => 25 - k * 13, y = (k: number) => 116 + k * 10; c.beginPath(); c.moveTo(x0, y(a) - h(a)); c.lineTo(x1, y(b) - h(b)); c.lineTo(x1, y(b) + h(b)); c.lineTo(x0, y(a) + h(a)); c.closePath(); }; q(0, 1); c.lineWidth = 4; c.stroke(); c.fillStyle = '#23262a'; for (const k of [0.17, 0.5, 0.83]) { q(k, k + 0.17); c.fill(); }
  });
  face(g, w.clone().multiply(T(0, 2.04, 0.01)), 0.78, 0.22, 320, 92, '#e4e2da', (c) => { c.strokeStyle = '#6b6c6a'; c.lineWidth = 4; c.strokeRect(5, 5, 310, 82); c.fillStyle = '#2b2c2d'; c.font = `700 56px ${FONT}`; c.fillText('횡풍 주의', 160, 49); });
  // 군 경계: 양쪽에서 들어서는 고을 이름이 다르다
  put(-2.7, 4.38, [...[-0.25, 0.25].map((x) => cyl(0.035, 0.035, 4.2, 8, '#7b8184', T(x, 0.4, 0))), box(1.2, 1.04, 0.05, '#25467f', T(0, 1.78, 0))]);
  for (const [turn, a, b] of [[0, '경기도', '양평군'], [Math.PI, '경기도', '남양주시']] as const) face(g, frame(field, s - 2.7, 4.38, turn).multiply(T(0, 1.78, 0.04)), 1.18, 1.02, 380, 328, '#2c57b8', (c) => { c.fillStyle = '#eef2fa'; c.font = `600 27px ${FONT}`; c.fillText('국토종주 남한강자전거길', 190, 44); c.font = `600 32px ${FONT}`; c.fillText(a, 118, 116); c.fillStyle = '#f0cf57'; c.font = `800 74px ${FONT}`; c.fillText(b, 190, 184); c.strokeStyle = '#eef2fa'; c.lineCap = 'round'; bike(c, 190, 288, 1.1); });
  // 겨울에 쓰는 이동식 막이: 난간을 따라 세워 두었다
  put(-2.1, 2.92, [...[-0.85, 0.85].flatMap((x) => [box(0.09, 0.78, 0.1, '#dfa31b', T(x, 0.42, 0)), box(0.12, 0.1, 0.52, '#dfa31b', T(x, 0.06, 0)), box(0.08, 0.34, 0.3, '#d29616', T(x, 0.24, 0))]), box(1.72, 0.26, 0.06, '#dfa31b', T(0, 0.68, 0))], -Math.PI / 2);
  face(g, frame(field, s - 2.1, 2.92, -Math.PI / 2).multiply(T(0, 0.68, 0.035)), 1.6, 0.2, 512, 64, '#e8dfc8', (c) => { c.fillStyle = '#b5302a'; c.font = `700 46px ${FONT}`; c.fillText('강설시 진입금지', 256, 34); });
  solid(g, parts, 0.7);
}

/** 40 오른쪽 난간 밖: 회색 기둥의 파란 오각 자전거길 표지와, 비스듬한 흰 판을 얹은 받침 */
function way40(field: TerrainField, g: THREE.Group, s: number) {
  const a = frame(field, s, 4.3), b = frame(field, s - 2.2, 4.1), slope = b.clone().multiply(T(0, 0.68, 0, 0, -0.95));
  solid(g, [cyl(0.04, 0.045, 2.7, 10, '#a5a9aa', T(0, 0.7, -0.04)).applyMatrix4(a), box(0.3, 1.2, 0.2, '#8d9294', T(0, 0.04, -0.06)).applyMatrix4(b), box(0.84, 0.5, 0.04, '#9da2a3', T(0, 0, 0)).applyMatrix4(slope)], 0.6);
  card(g, a.clone().multiply(T(0, 1.74, 0.01)), 0.44, 0.66, 230, 320, (c) => { c.beginPath(); c.moveTo(115, 2); c.lineTo(228, 66); c.lineTo(228, 318); c.lineTo(2, 318); c.lineTo(2, 66); c.closePath(); }, (c) => { c.fillStyle = '#2458ad'; c.fillRect(0, 0, 230, 320); c.strokeStyle = '#f1f4f8'; c.lineCap = 'round'; bike(c, 115, 112, 1); c.fillStyle = '#f1f4f8'; c.font = `700 40px ${FONT}`; c.fillText('양평', 115, 168); c.font = `700 32px ${FONT}`; c.fillText('No. 22', 115, 212); c.fillRect(12, 240, 206, 68); scribble(c, 34, 274, 6, 30, '#50565c', 12); });
  face(g, slope.clone().multiply(T(0, 0, 0.025)), 0.8, 0.46, 290, 200, '#e9e9e4', (c) => { for (let i = 0; i < 5; i++) scribble(c, 34, 36 + i * 32, 11, 20, '#6b7074', 20 + i); });
}

/** 45 오른쪽 난간 밖의 둥근 표지: 붉은 테 안의 이륜차, 아래 글씨판 */
function way45(field: TerrainField, g: THREE.Group, s: number) {
  const m = frame(field, s, 4); solid(g, [cyl(0.04, 0.045, 3.5, 10, '#a5a9aa', T(0, 1.0, -0.04)).applyMatrix4(m)], 0.5);
  card(g, m.clone().multiply(T(0, 2.46, 0.01)), 0.65, 0.65, 256, 256, round, (c) => { c.fillStyle = '#c0282e'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f0efea'; c.beginPath(); c.arc(128, 128, 98, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#22252a'; c.lineCap = 'round'; bike(c, 128, 158, 1.25); c.beginPath(); c.arc(132, 74, 13, 0, 7); c.fill(); c.lineWidth = 15; c.beginPath(); c.moveTo(130, 92); c.lineTo(116, 120); c.stroke(); });
  face(g, m.clone().multiply(T(0, 2.03, 0.01)), 0.62, 0.2, 288, 96, '#eceae4', (c) => { c.fillStyle = '#23262a'; c.font = `700 52px ${FONT}`; c.fillText('이륜차 금지', 144, 50); });
}

/** 39 북한강철교 트러스: 회백색 칠이 벗겨지며 녹이 드러난 강재(2015-07 참고 자료). 얼룩은 자리에서 셈한다 */
export function peeling() {
  const m = std('#ffffff', { roughness: 0.8 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPeel;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 q_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq_ = instanceMatrix * q_;\n#endif\nvPeel = (modelMatrix * q_).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPeel;
      float ph_(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float pn_(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ph_(i), ph_(i + vec3(1, 0, 0)), f.x), mix(ph_(i + vec3(0, 1, 0)), ph_(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ph_(i + vec3(0, 0, 1)), ph_(i + vec3(1, 0, 1)), f.x), mix(ph_(i + vec3(0, 1, 1)), ph_(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 q = vPeel - vec3(floor(vPeel.x / 400.0) * 400.0, 0.0, floor(vPeel.z / 400.0) * 400.0); float n = pn_(q * vec3(0.55, 0.35, 0.55)) * 0.55 + pn_(q * vec3(2.3, 0.8, 2.3) + 7.0) * 0.3 + pn_(q * 9.0) * 0.15, r = smoothstep(0.5, 0.64, n), d = smoothstep(0.68, 0.78, n);
        vec3 paint = mix(vec3(0.40, 0.385, 0.33), vec3(0.56, 0.545, 0.48), pn_(q * 3.1)), rust = mix(vec3(0.30, 0.115, 0.045), vec3(0.42, 0.20, 0.09), pn_(q * 6.0));
        diffuseColor.rgb *= mix(mix(paint, rust, r), vec3(0.05, 0.035, 0.03), d * 0.8); }`);
  };
  return m;
}
