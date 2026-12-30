import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, T } from './geo';
import { canvasTexture } from './textures';

/** 1.8~2.0km 팔당 네거리와 팔당로의 전봇대와 전깃줄(2025년 11월 참고 자료). 자리는 여러 참고 자료의 방향을 겹쳐 쟀고, 높이와 줄의 처짐은 어림이다.
 *  e, n 은 네거리 가운데(-4870, -305)에서 동쪽과 북쪽으로 잰 거리(m) */
const X0 = -4870, Z0 = -305;
interface Pole { e: number; n: number; h: number; /** 노랑·검정 빗금 띠 */ band?: boolean; /** 변압기 수 */ tr?: number; /** 쇠기둥 */ steel?: boolean }
const POLES: Pole[] = [
  { e: -32.2, n: -10.6, h: 10.5, steel: true }, { e: -6.6, n: -33, h: 10.5, band: true }, { e: 12.3, n: -48, h: 10.5, band: true }, { e: 28.7, n: -65.3, h: 11, tr: 2 }, { e: 46.5, n: -76, h: 10.5 }, /* 4 다음은 자리도 어림 */ { e: 68, n: -92, h: 10.5 },
  { e: -29, n: -26.6, h: 9 }, { e: 20.5, n: -31.5, h: 9 }, { e: -3.5, n: -9.5, h: 8 },
  { e: -65.8, n: 44.5, h: 10 }, { e: -12, n: 66, h: 10, tr: 1 }, { e: -23, n: 69.4, h: 10, tr: 1 }, { e: 43.4, n: 57, h: 10, tr: 1 }, { e: 50.5, n: 59.4, h: 10 },
];
/** 줄로 이은 전봇대. 곁가지는 가는 줄 하나와 굵은 줄 하나 */
const LINES: [a: number, b: number, side?: true][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6, true], [2, 7, true], [0, 8, true], [9, 11], [11, 10], [10, 12], [12, 13]];
const ARM = [-0.78, -0.36, 0.36, 0.78];

export function paldangPoles(field: TerrainField, g: THREE.Group) {
  const bits: THREE.BufferGeometry[] = [], bands: THREE.BufferGeometry[] = [], wire = new BeamBatch(), at = POLES.map((p) => { const x = X0 + p.e, z = Z0 - p.n; return new THREE.Vector3(x, field.height(x, z), z); });
  // 가로대는 이어진 줄에 직각으로 둔다
  const dir = POLES.map((_, i) => { const d = new THREE.Vector2(); for (const [a, b] of LINES) if (a === i || b === i) { const v = new THREE.Vector2(at[b].x - at[a].x, at[b].z - at[a].z).normalize(); if (d.dot(v) < 0) v.negate(); d.add(v); } return d.normalize(); });
  const arm = (i: number, k: number, y: number) => new THREE.Vector3(at[i].x - dir[i].y * k, at[i].y + y, at[i].z + dir[i].x * k);
  POLES.forEach((p, i) => {
    const m = T(at[i].x, at[i].y, at[i].z, Math.atan2(dir[i].x, dir[i].y)), put = (...l: THREE.BufferGeometry[]) => { for (const q of l) bits.push(q.applyMatrix4(m)); }, h = p.h;
    put(p.steel ? cyl(0.13, 0.17, h + 0.4, 12, '#8d9496', T(0, h / 2 - 0.2, 0)) : cyl(0.1, 0.18, h + 0.4, 12, '#a7a49b', T(0, h / 2 - 0.2, 0)));
    for (const y of [h - 0.5, h - 1.3]) put(box(1.8, 0.09, 0.09, '#7c8082', T(0, y, 0)), ...ARM.map((x) => cyl(0.05, 0.065, 0.2, 6, '#6a5a52', T(x, y + 0.14, 0))));
    for (let k = 0; k < (p.tr ?? 0); k++) { const x = p.tr === 1 ? 0.45 : k ? 0.5 : -0.5; put(cyl(0.24, 0.24, 0.85, 14, '#8f9698', T(x, h - 2.3, 0)), cyl(0.05, 0.05, 0.22, 6, '#6a5a52', T(x, h - 1.78, 0)), box(1.5, 0.08, 0.3, '#7c8082', T(0, h - 2.78, 0))); }
    // 통신선이 붙는 자리의 작은 함과 옆면을 타고 내려오는 관
    put(box(0.24, 0.5, 0.2, '#3a3d3f', T(0.22, h - 3.6, 0)), cyl(0.035, 0.035, h - 4, 6, '#3b3e40', T(0, (h - 4) / 2, 0.17)));
    // 네거리 쇠기둥: 찻길 위로 뻗은 팔과 검은 신호등 둘
    if (p.steel) put(box(5, 0.12, 0.12, '#8d9496', T(2.5, 5.75, 0)), ...[2.9, 4.4].flatMap((x) => [box(1.15, 0.38, 0.22, '#1f2224', T(x, 5.5, 0)), ...[-1, 1].flatMap((e) => ['#5a2320', '#5c4a1c', '#2fae7c'].map((c, k) => cyl(0.13, 0.13, 0.03, 12, c, T(x + (k - 1) * 0.35, 5.5, e * 0.12, 0, Math.PI / 2))))]));
    if (p.band) bands.push(new THREE.CylinderGeometry(0.182, 0.19, 1, 14, 1, true).applyMatrix4(T(0, 1.3, 0)).applyMatrix4(m));
  });
  const hang = (a: THREE.Vector3, b: THREE.Vector3, w: number, sag: number) => { const n = Math.max(4, Math.round(a.distanceTo(b) / 4)), q = (t: number) => { const v = a.clone().lerp(b, t); v.y -= sag * 4 * t * (1 - t); return v; }; for (let i = 0; i < n; i++) wire.add(q(i / n), q((i + 1) / n), w); };
  for (const [a, b, side] of LINES) {
    const L = at[a].distanceTo(at[b]), sag = Math.min(0.9, L * 0.02), flip = dir[a].dot(dir[b]) < 0 ? -1 : 1, ya = POLES[a].h, yb = POLES[b].h;
    for (const k of side ? [ARM[0]] : ARM) hang(arm(a, k, ya - 0.26), arm(b, k * flip, yb - 0.26), 0.025, sag);
    if (!side) for (const k of [ARM[0], ARM[3]]) hang(arm(a, k, ya - 1.06), arm(b, k * flip, yb - 1.06), 0.025, sag);
    hang(arm(a, 0.17, ya - 3.4), arm(b, 0.17 * flip, yb - 3.4), 0.075, sag * 1.25); if (!side) hang(arm(a, -0.17, ya - 3.9), arm(b, -0.17 * flip, yb - 3.9), 0.045, sag * 1.4);
  }
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const body = new THREE.Mesh(merge(bits), std({ vertexColors: true })); body.castShadow = body.receiveShadow = true; g.add(body, wire.build(std({ color: '#2a2c2e' }), false));
  const stripes = canvasTexture(64, 128, (c) => { c.fillStyle = '#d9b02c'; c.fillRect(0, 0, 64, 128); c.fillStyle = '#1f2021'; for (let y = -64; y < 160; y += 42) { c.beginPath(); c.moveTo(0, y + 32); c.lineTo(64, y); c.lineTo(64, y + 21); c.lineTo(0, y + 53); c.fill(); } });
  for (const b of bands) { const o = new THREE.Mesh(b, std({ map: stripes })); o.receiveShadow = true; g.add(o); }
}
