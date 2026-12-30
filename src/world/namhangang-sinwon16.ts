import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, resample, sweep, T, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 15.96~16.45km 신원역 앞 자전거길의 전봇대, 가로등, 표지, 안내판, 은빛 철망, 주차장 뒤 옹벽(2026년 9월 참고 자료).
 *  자리는 참고 자료의 방향과 참고 자료로 맞췄고 높이는 카메라 높이 2.4m 를 자로 삼은 어림이다. 가게 이름은 적지 않는다. from 은 노선 거리 15960 */
const FROM = 15960, FONT = "'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });
type Draw = (c: CanvasRenderingContext2D) => void;
const face = (w: number, h: number, bg: string, draw: Draw, cut = false) => std('#ffffff', { ...(cut ? { transparent: true, alphaTest: 0.4 } : {}), map: canvasTexture(w, h, (c) => { c.clearRect(0, 0, w, h); if (!cut) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } c.textBaseline = 'middle'; c.textAlign = 'center'; draw(c); }) });
const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, color: string, max?: number) => { c.fillStyle = color; c.font = `700 ${px}px ${FONT}`; c.fillText(t, x, y, max); };
/** 읽을 수 없는 잔글씨 */
const small = (c: CanvasRenderingContext2D, x: number, y: number, w: number, n: number, gap: number, color: string) => { c.fillStyle = color; for (let i = 0; i < n; i++) c.fillRect(x, y + i * gap, w * (1 - ((i * 37) % 30) / 100), Math.max(2, gap * 0.3)); };

export function sinwon16(field: TerrainField, g: THREE.Group, start: number) {
  const bits: THREE.BufferGeometry[] = [], add = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  /** 노선 거리와 옆 거리의 자리. az 를 적지 않으면 앞으로 달리는 사람을 마주 본다(+z 가 앞면) */
  const spot = (s: number, l: number, turn = 0) => { const p = field.route.offset(s - FROM + start, l); return T(p.x, field.height(p.x, p.z), p.z, Math.atan2(-p.tx, -p.tz) + turn); };
  const put = (m: THREE.Matrix4, ...list: THREE.BufferGeometry[]) => { for (const q of list) bits.push(q.applyMatrix4(m)); };
  const sign = (m: THREE.Matrix4, w: number, h: number, y: number, z: number, mat: THREE.Material, x = 0) => add(new THREE.PlaneGeometry(w, h).applyMatrix4(T(x, y, z)).applyMatrix4(m), mat);
  /** 콘크리트 전봇대. band 는 노랑·검정 빗금 띠 */
  const stripes = face(64, 128, '#d9b02c', (c) => { c.fillStyle = '#1f2021'; for (let y = -64; y < 160; y += 42) { c.beginPath(); c.moveTo(0, y + 32); c.lineTo(64, y); c.lineTo(64, y + 21); c.lineTo(0, y + 53); c.fill(); } });
  const pole = (s: number, l: number, h: number, band: boolean, arms = 1) => {
    const m = spot(s, l); put(m, cyl(0.1, 0.17, h, 12, '#a7a49b', T(0, h / 2 - 0.1, 0)));
    for (let i = 0; i < arms; i++) put(m, box(1.7, 0.08, 0.08, '#7c8082', T(0, h - 0.7 - i * 0.8, 0)), ...[-0.75, -0.35, 0.35, 0.75].map((x) => cyl(0.05, 0.06, 0.18, 6, '#5c5450', T(x, h - 0.57 - i * 0.8, 0))));
    if (band) add(new THREE.CylinderGeometry(0.17, 0.175, 0.95, 14, 1, true).applyMatrix4(T(0, 1.25, 0)).applyMatrix4(m), stripes);
    return m;
  };
  // 전봇대: 마을 찻길 옆, 밭 가, 산책길 옆(회색 함이 붙어 있다), 신원역 쪽 어귀, 몽양길 모퉁이
  pole(15950.5, -10, 9, true); pole(15969.5, -2.9, 9, false); pole(16040, -11.5, 8.5, false); pole(16061, -3, 9.5, true); pole(16415, -2.4, 9.5, true);
  put(spot(16058, -2.45), box(0.5, 1.35, 0.35, '#5f686a', T(0, 0.75, 0)), box(0.56, 0.1, 0.4, '#8a8e8c', T(0, 0.05, 0)));
  { const m = pole(16431, -3, 11, false, 2); put(m, box(0.35, 0.6, 0.25, '#d9dbd8', T(0.25, 4.3, 0.1)), box(0.3, 0.45, 0.22, '#d2d4d1', T(-0.24, 3.6, 0.1)), box(0.28, 0.4, 0.2, '#c9ccc9', T(0.1, 1.7, 0.22)), cyl(0.03, 0.03, 5, 6, '#2a2b2c', T(0.13, 2.6, 0.13))); }
  // 짙은 회색 가로등: 팔은 자전거길 쪽
  for (const [s, l] of [[16010.5, -2.2], [16143, -2.3], [16184, -2.3]]) put(spot(s, l), cyl(0.06, 0.085, 6.4, 10, '#4c5254', T(0, 3.2, 0)), box(1.5, 0.06, 0.06, '#4c5254', T(0.7, 6.3, 0)), box(0.5, 0.08, 0.2, '#6a7072', T(1.4, 6.28, 0)), box(0.2, 0.42, 0.16, '#595f61', T(-0.12, 2.3, 0)));
  const grey = '#9aa0a3';
  // 화살 모양 파란 이정표
  const arrow = (m: THREE.Matrix4, y: number, e: 1 | -1, a: string, far: string, b: string) => sign(m, 1.25, 0.36, y, 0.07, face(400, 115, '#2350a6', (c) => { c.fillStyle = '#e9eef4'; const X = (x: number) => (e > 0 ? x : 400 - x), shape = (d: number) => { c.beginPath(); c.moveTo(X(d), d); c.lineTo(X(350 - d * 0.3), d); c.lineTo(X(398 - d * 1.2), 57); c.lineTo(X(350 - d * 0.3), 115 - d); c.lineTo(X(d), 115 - d); c.fill(); }; shape(0); c.fillStyle = '#2350a6'; shape(7); const L = e > 0 ? 0 : 45; if (a) { text(c, a, L + 110, 40, 42, '#fff', 180); text(c, far, L + 265, 42, 30, '#fff'); text(c, b, L + 140, 86, 25, '#fff'); } else small(c, L + 40, 34, 240, 3, 22, '#dfe6ee'); }, true), e * 0.66);
  { const m = spot(16009, -2.35); put(m, cyl(0.04, 0.04, 3.4, 10, grey, T(0, 1.7, 0))); /* 윗줄은 참고 자료에서 읽히지 않는다 */ arrow(m, 3.15, -1, '', '', ''); arrow(m, 2.75, -1, '양수역', '', 'Yangsu Station'); }
  // 볼록 거울과 그 밑의 노란 판(가게 광고라 글은 옮기지 않는다)
  const mirror = (m: THREE.Matrix4, plate: boolean) => { put(m, cyl(0.045, 0.045, 2.3, 10, '#c0632f', T(0, 1.15, -0.05)), cyl(0.43, 0.43, 0.05, 28, '#c8692f', T(0, 2.1, 0, 0, Math.PI / 2))); if (plate) put(m, box(0.62, 0.4, 0.03, '#d8cf45', T(0, 1.4, 0.02))); add(new THREE.SphereGeometry(0.62, 20, 8, 0, Math.PI * 2, 0, 0.68).applyMatrix4(T(0, 0, 0, 0, Math.PI / 2)).applyMatrix4(T(0, 2.1, -0.45)).applyMatrix4(m), std('#aebbc4', { roughness: 0.12, metalness: 0.75 })); };
  mirror(spot(16013.5, 2.6), true); mirror(spot(16449, -8.6, Math.PI / 2), false);
  // 산책길 쪽 멈춤 표지. 신원역에서 오는 사람을 마주 본다
  { const m = spot(16022, -2.35, Math.PI); put(m, cyl(0.035, 0.035, 2.35, 8, '#a08a6c', T(0, 1.17, -0.04)), cyl(0.37, 0.37, 0.025, 8, '#8f867a', T(0, 1.95, -0.012, 0, Math.PI / 2).multiply(T(0, 0, 0, Math.PI / 8))), cyl(0.36, 0.36, 0.012, 8, '#b5262b', T(0, 1.95, 0.006, 0, Math.PI / 2).multiply(T(0, 0, 0, Math.PI / 8)))); sign(m, 0.62, 0.24, 1.95, 0.02, face(256, 100, '#b5262b', (c) => text(c, '정지', 128, 52, 84, '#f0f1ef'))); sign(m, 0.62, 0.52, 1.3, 0.01, std('#ffffff', { side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, map: canvasTexture(128, 108, (c) => { c.clearRect(0, 0, 128, 108); c.fillStyle = '#b5262b'; c.beginPath(); c.moveTo(4, 4); c.lineTo(124, 4); c.lineTo(64, 106); c.fill(); c.fillStyle = '#e9e7dc'; c.beginPath(); c.moveTo(24, 15); c.lineTo(104, 15); c.lineTo(64, 84); c.fill(); }) })); }
  // 자전거와 걷는 사람 길을 알리는 파란 둥근 표지
  { const m = spot(16216, -2.35); put(m, cyl(0.035, 0.035, 2.5, 8, grey, T(0, 1.25, -0.04)), cyl(0.31, 0.31, 0.02, 28, '#2456ad', T(0, 2.3, 0, 0, Math.PI / 2))); sign(m, 0.5, 0.4, 2.3, 0.014, face(160, 128, '#2456ad', (c) => { c.strokeStyle = c.fillStyle = '#eef2f6'; c.lineWidth = 7; for (const x of [30, 78]) { c.beginPath(); c.arc(x, 82, 17, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(30, 82); c.lineTo(44, 52); c.lineTo(68, 52); c.lineTo(78, 82); c.lineTo(54, 82); c.lineTo(44, 52); c.moveTo(68, 52); c.lineTo(66, 38); c.stroke(); c.beginPath(); c.arc(126, 30, 10, 0, 7); c.fill(); c.fillRect(118, 44, 16, 34); c.fillRect(116, 76, 7, 30); c.fillRect(129, 76, 7, 30); })); }
  // 마을 찻길 어귀: 자전거 주의 표지, 까만 안내판, 흰 돌기둥
  { const m = spot(15966, -3); put(m, cyl(0.045, 0.045, 2.5, 10, '#c0592c', T(0, 1.25, -0.04))); sign(m, 0.95, 0.84, 2.35, 0.02, std('#ffffff', { side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, map: canvasTexture(256, 226, (c) => { c.clearRect(0, 0, 256, 226); c.fillStyle = '#c5262b'; c.beginPath(); c.moveTo(128, 4); c.lineTo(252, 222); c.lineTo(4, 222); c.fill(); c.fillStyle = '#eec027'; c.beginPath(); c.moveTo(128, 46); c.lineTo(214, 200); c.lineTo(42, 200); c.fill(); c.strokeStyle = '#1d1d1d'; c.lineWidth = 8; for (const x of [98, 158]) { c.beginPath(); c.arc(x, 168, 20, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(98, 168); c.lineTo(114, 132); c.lineTo(146, 132); c.lineTo(158, 168); c.stroke(); }) })); put(m, box(0.72, 0.2, 0.02, '#e8e9e5', T(0, 1.78, 0))); }
  { const m = spot(15976, -11.4); put(m, ...[-0.45, 0.45].map((x) => box(0.07, 1.7, 0.07, '#33302c', T(x, 0.85, 0))), box(1, 0.75, 0.06, '#3a3733', T(0, 1.3, 0)), box(1.15, 0.08, 0.3, '#2b2926', T(0, 1.75, 0))); sign(m, 0.9, 0.64, 1.3, 0.035, face(256, 180, '#dcdad0', (c) => small(c, 16, 20, 224, 9, 17, '#77756c'))); }
  put(spot(15982, -12.2), box(0.95, 0.3, 0.7, '#aeb0ab', T(0, 0.15, 0)), box(0.62, 0.55, 0.5, '#b9bbb6', T(0, 0.55, 0)), cyl(0.2, 0.26, 0.75, 12, '#a7a9a4', T(0, 1.15, 0)), cyl(0.12, 0.2, 0.3, 12, '#a0a29d', T(0, 1.62, 0)));
  // 신원역 쪽 어귀: 갈색 이정표(뒤는 흰 안내), 난간의 붉은 판, 산책길 왼쪽의 짙은 화살 표지
  { const m = spot(16423.5, -2.5); put(m, cyl(0.05, 0.05, 2.9, 10, '#a9aeb0', T(0, 1.45, -0.04)), box(0.92, 1.34, 0.03, '#d5d8d6', T(0, 2.25, 0)));
    sign(m, 0.9, 1.32, 2.25, 0.02, face(300, 440, '#6d3f22', (c) => { c.strokeStyle = '#efe9df'; c.lineWidth = 5; c.strokeRect(8, 8, 284, 424); text(c, '몽양여운형', 150, 72, 50, '#f3efe6'); text(c, '생가·기념관', 150, 136, 50, '#f3efe6'); small(c, 80, 190, 160, 2, 24, '#d8cbb8'); c.fillRect(110, 292, 110, 18); c.beginPath(); c.moveTo(74, 301); c.lineTo(118, 270); c.lineTo(118, 332); c.fill(); text(c, '430m', 150, 386, 62, '#f3efe6'); }));
    sign(m.clone().multiply(T(0, 0, 0, Math.PI)), 0.9, 1.1, 2.3, 0.02, face(300, 366, '#e8ebea', (c) => { c.fillStyle = '#2f78b8'; c.beginPath(); c.ellipse(150, 80, 96, 48, 0, 0, 7); c.fill(); small(c, 70, 150, 160, 3, 26, '#5d6a72'); c.strokeStyle = '#b5262b'; c.lineWidth = 12; c.beginPath(); c.arc(150, 284, 48, 0, 7); c.moveTo(116, 250); c.lineTo(184, 318); c.stroke(); })); }
  { const m = spot(16420, 2.6); put(m, ...[-0.4, 0.4].map((x) => box(0.05, 1.9, 0.05, '#3b3f40', T(x, 0.95, -0.03)))); sign(m, 1.05, 0.8, 1.7, 0.01, face(256, 196, '#8f2622', (c) => { c.strokeStyle = '#e6ddd2'; c.lineWidth = 5; c.strokeRect(7, 7, 242, 182); text(c, '자전거', 128, 36, 34, '#f0e9dd'); text(c, '충돌', 128, 88, 58, '#f0e9dd'); text(c, '주의', 128, 150, 58, '#f0e9dd'); })); }
  { const m = spot(16427, -11.6); put(m, cyl(0.045, 0.045, 2, 8, '#6f7472', T(0, 1, 0)), box(1.1, 0.32, 0.04, '#33463b', T(-0.35, 1.75, 0.03)), cyl(0.3, 0.3, 0.03, 20, '#35564a', T(-0.2, 1.2, 0.03, 0, Math.PI / 2)), box(1.3, 0.6, 0.05, '#2f3032', T(1.6, 0.75, 0))); }
  // 몽양길 모퉁이: 이정표 기둥, 흰 안내판, 검은 나무 안내판, 주차 금지. 모두 찻길 쪽(북동)을 본다
  const corner = (s: number, l: number, az: number) => { const p = field.route.offset(s - FROM + start, l); return T(p.x, field.height(p.x, p.z), p.z, Math.PI - (az * Math.PI) / 180); };
  { const m = corner(16443.6, 5.6, 38); put(m, cyl(0.055, 0.055, 3.9, 12, '#a9aeb0', T(0, 1.95, 0)), cyl(0.07, 0.07, 0.12, 12, '#c2c6c7', T(0, 3.92, 0))); arrow(m, 3.6, -1, '신원역', '0.15km', 'Shinwon Station'); arrow(m, 3.6, 1, '양수역', '4.5km', 'Yangsu Station'); arrow(m, 3.12, 1, '신원리', '1km', 'Shinwon-ri'); }
  { const m = corner(16444.4, 5, 38); put(m, ...[-0.62, 0.62].map((x) => cyl(0.035, 0.035, 2.75, 10, '#a7a596', T(x, 1.37, 0))), box(1.2, 1.95, 0.05, '#c7cac6', T(0, 1.7, 0)), box(1, 0.14, 0.05, '#c7cac6', T(0, 2.72, 0))); sign(m, 1.12, 1.86, 1.7, 0.03, face(300, 498, '#e6e9e6', (c) => { c.fillStyle = '#2d6f9c'; c.fillRect(0, 0, 300, 62); text(c, '개발제한구역 안내', 150, 33, 31, '#fff', 280); small(c, 26, 92, 248, 19, 18, '#8b908f'); text(c, '양평군', 150, 466, 24, '#4c5152'); })); }
  { const m = corner(16440.6, 5, 28); put(m, ...[-1, 1].map((x) => box(0.14, 2.05, 0.14, '#2c2220', T(x, 1.02, 0))), box(2, 1.35, 0.09, '#2a2523', T(0, 1.1, 0)), box(1.5, 0.3, 0.09, '#2a2523', T(0.1, 1.9, 0)));
    sign(m, 1.86, 1.3, 1.1, 0.05, face(560, 390, '#2c2826', (c) => { c.fillStyle = '#5b6367'; c.fillRect(20, 60, 190, 300); c.strokeStyle = '#d9dcda'; c.lineWidth = 4; c.beginPath(); c.moveTo(60, 110); c.lineTo(120, 90); c.lineTo(160, 170); c.lineTo(130, 250); c.lineTo(170, 330); c.stroke(); small(c, 232, 66, 200, 9, 16, '#a39a8c'); small(c, 232, 236, 160, 7, 17, '#8e8779'); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(430 + (i % 3) * 44, 268 + Math.floor(i / 3) * 52, 17, 0, 7); c.fillStyle = '#cfcabf'; c.fill(); } }));
    sign(m, 1.4, 0.28, 1.9, 0.05, face(500, 100, '#2a2523', (c) => text(c, '지겟길 안내도', 250, 52, 64, '#e8e4da'))); }
  { const m = corner(16452, 4.4, 45); put(m, cyl(0.04, 0.04, 2.2, 10, grey, T(0, 1.1, -0.04)), cyl(0.36, 0.36, 0.025, 28, '#b5262b', T(0, 2, 0, 0, Math.PI / 2)), cyl(0.28, 0.28, 0.03, 28, '#28489a', T(0, 2, 0.002, 0, Math.PI / 2)), box(0.52, 0.09, 0.034, '#b5262b', T(0, 2, 0.004, 0, 0, Math.PI / 4)), box(0.52, 0.09, 0.034, '#b5262b', T(0, 2, 0.004, 0, 0, -Math.PI / 4))); }
  // 어귀의 짙은 봉 셋
  for (const l of [-1.5, 0, 1.5]) put(spot(16429.5, l), cyl(0.07, 0.08, 0.75, 12, l ? '#3c3f3f' : '#8d8f8a', T(0, 0.45, 0)), cyl(0.082, 0.082, 0.08, 12, '#c9c6b4', T(0, 0.68, 0)));
  // 은빛 마름모 철망: 마을 찻길 끝에서 밭을 따라. 덩굴 밭 앞에서 끝난다
  const silver = new BeamBatch(), knit = std('#ffffff', { transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, map: canvasTexture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#8b918f'; c.lineWidth = 5; for (let i = -128; i <= 256; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.moveTo(i, 0); c.lineTo(i - 128, 128); c.stroke(); } }, true) });
  const wire = (pts: THREE.Vector3[], h: number, mat: THREE.Material) => {
    const pos: number[] = [], uv: number[] = []; let u = 0;
    pts.forEach((p, i) => { silver.add(p, p.clone().setY(p.y + h + 0.04), 0.06); const q = pts[i + 1]; if (!q) return; const d = p.distanceTo(q); for (const y of [0.08, h]) silver.add(p.clone().setY(p.y + y), q.clone().setY(q.y + y), 0.035); for (const [a, k, v] of [[p, 0, 0], [q, d, 0], [q, d, h], [p, 0, 0], [q, d, h], [p, 0, h]] as [THREE.Vector3, number, number][]) { pos.push(a.x, a.y + v, a.z); uv.push((u + k) / 0.4, v / 0.4); } u += d; });
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); s.computeVertexNormals(); add(s, mat);
  };
  const V = (s: number, l: number) => { const p = field.route.offset(s - FROM + start, l); return new THREE.Vector3(p.x, field.height(p.x, p.z) - 0.02, p.z); };
  const LINE: [number, number][] = [[15996, -13.5], [15999, -11], [16003, -8.8], [16014, -7.4], [16068, -7.4]], posts: THREE.Vector3[] = [];
  LINE.forEach(([s, l], i) => { const n = LINE[i + 1]; if (!n) { posts.push(V(s, l)); return; } const c = Math.max(1, Math.round(Math.hypot(n[0] - s, n[1] - l) / 2.6)); for (let k = 0; k < c; k++) posts.push(V(s + ((n[0] - s) * k) / c, l + ((n[1] - l) * k) / c)); });
  wire(posts, 1.3, knit);
  // 마을 찻길 왼쪽의 낮은 콘크리트 벽
  { const low = [[15949, -16.2], [15958, -14.6], [15966, -13], [15975, -10.5]].map(([s, l]) => V(s, l)), way = resample(low.map((p) => [p.x, p.z] as [number, number]), 2).map((p) => ({ ...p, y: field.height(p.x, p.z) })); add(sweep(way, [[-0.12, 0.65], [0.12, 0.65], [0.12, -0.4], [-0.12, -0.4]], 2, true), weathered(std('#85837b'), 1.2)); }
  // 밭 어귀의 초록 관 틀
  { const a = V(15987, -15.5), b = V(15995, -13.8), up = (p: THREE.Vector3, h: number) => p.clone().setY(p.y + h), green = new BeamBatch(); for (const p of [a, b]) green.add(p, up(p, 2.8), 0.07); green.add(up(a, 2.8), up(b, 2.8), 0.07); green.add(up(a, 1.2), up(b, 1.2), 0.04); g.add(green.build(weathered(std('#3f8f5b'), 0.5))); }
  // 주차장 뒤 옹벽: 세로 골이 있는 회색 콘크리트, 그 위의 초록 철망
  const run: Station[] = resample([[5426.5, 1183], [5440, 1207], [5453, 1230.5], [5465, 1252]], 6).map((p) => ({ ...p, y: field.height(p.x, p.z) - 0.3 })), base = run.reduce((a, p) => a + p.y, 0) / run.length + 0.3, TOP = 3.1;
  for (const p of run) p.y = base; // 꼭대기를 한 높이로 두고 밑은 땅속까지 내린다
  const wall = sweep(run, [[-0.2, TOP], [0.2, TOP], [0.2, -1.2], [-0.2, -1.2]], 4, true);
  add(wall, weathered(std('#686964'), 1.3));
  const rib = new BeamBatch(), net = new BeamBatch(), P = (p: Station, d: number, h: number) => new THREE.Vector3(p.x - p.tz * d, p.y + h, p.z + p.tx * d);
  run.forEach((p, i) => { const q = run[i + 1]; if (!q) return; const at = (t: number, d: number, h: number) => P(p, d, h).lerp(P(q, d, h), t); for (let k = 0; k < 6; k++) rib.add(at(k / 6, 0.21, -0.4), at(k / 6, 0.21, TOP - 0.08), 0.1, 0.05); rib.add(at(0, 0.02, TOP + 0.03), at(1, 0.02, TOP + 0.03), 0.5, 0.1); for (const t of [0, 0.5]) net.add(at(t, 0, TOP), at(t, 0, TOP + 1.25), 0.06); for (const h of [0.12, 0.65, 1.2]) net.add(at(0, 0, TOP + h), at(1, 0, TOP + h), 0.04); for (let k = 0; k < 24; k++) net.add(at(k / 24, 0, TOP + 0.1), at(k / 24, 0, TOP + 1.2), 0.03); });
  g.add(rib.build(weathered(std('#51524d'), 1.2)), net.build(weathered(std('#2f7a52'), 0.5)), silver.build(weathered(std('#8a908f'), 0.6)));
  const solid = add(merge(bits), weathered(std('#ffffff', { vertexColors: true }), 0.4)); solid.castShadow = true;
}
