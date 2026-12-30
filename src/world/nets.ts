import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { canvasTexture } from './textures';

/** 비쳐 보이는 그물이 있는 큰 시설. 새재 지점 4(2026-10 참고 자료)에서 풀었다: 철탑의 자리는 두 지점(3, 4)의 방위와 작은 지도로, 높이는 가까운 철탑으로 쟀다.
 *  골프연습장의 길에서 먼 쪽 두 변과 야구장의 먼 기둥은 어림이다 */
const GOLF: [number, number][] = [[-15941.7, -26996.5], [-15962.1, -26959.8], [-16056.9, -27014.5], [-16036.5, -27051.2]], TALL = 40, BEAM = 15.8, GAP = [12.5, 19], WIDE = 2;
const BALL: [number, number][] = [[-15881.5, -27002.9], [-15892.4, -26989.3], [-15899.9, -26972.4], [-15903.5, -26955.5], [-15908.4, -26930.5]], POLE = 24;
/** 야구장 안쪽의 파란 완충벽 두 끝, 조명탑 */
const WALL: [number, number][] = [[-15877.1, -26986.9], [-15904.7, -26891.0]], MAST: [number, number] = [-15886.2, -26948.2];
const GREEN = 0x1f8f62, TEAL = 0x12a08f, SLATE = 0x19212a, PAD = 0x2562b0, MASTC = 0x3d4c58;

/** 색이 든 각재 여러 개를 메시 하나로 모은다 */
class Bars {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = [];
  bar(a: THREE.Vector3, b: THREE.Vector3, w: number, color: number, h = w) {
    const t = b.clone().sub(a).normalize(), s = new THREE.Vector3(0, 1, 0).cross(t); if (s.lengthSq() < 0.01) s.set(1, 0, 0); s.normalize(); const u = t.clone().cross(s), k = new THREE.Color(color);
    for (const [e, f, l, m] of [[s, u, w, h], [u, s, h, w]] as const) for (const q of [-1, 1]) {
      const o = this.p.length / 3; for (const [end, r] of [[a, -1], [a, 1], [b, 1], [b, -1]] as const) { const v = end.clone().addScaledVector(e, (q * l) / 2).addScaledVector(f, (r * m) / 2); this.p.push(v.x, v.y, v.z); this.n.push(e.x * q, e.y * q, e.z * q); this.c.push(k.r, k.g, k.b); }
      this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  mesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true; return m;
  }
}
/** 기둥 사이에 친 그물. 가까이서 보면 가는 눈, 멀면 고른 빛깔이다 */
function net(walls: [THREE.Vector3, THREE.Vector3, number][], color: number, opacity: number, mesh = 0) {
  const p: number[] = [], uv: number[] = [], i: number[] = []; for (const [a, b, h] of walls) { const o = p.length / 3; p.push(a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + h, b.z, a.x, a.y + h, a.z); const l = a.distanceTo(b) / (mesh || 1), v = h / (mesh || 1); uv.push(0, 0, l, 0, l, v, 0, v); i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); g.computeBoundingSphere();
  // 실이 보이는 그물: 그림 한 장에 눈 여덟 칸. 멀어지면 저절로 옅은 빛깔로 섞인다
  const map = mesh ? canvasTexture(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 3; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32, 256); c.moveTo(0, k * 32); c.lineTo(256, k * 32); c.stroke(); } }, true) : null;
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
}

/** 새재 첫머리의 골프연습장과 야구장. 이 조각에 없으면 빈 묶음 */
export function buildNets(field: TerrainField) {
  const group = new THREE.Group(); if (field.data.def.id !== 'saejae' || !field.route.nearest(GOLF[0][0], GOLF[0][1], 60)) return group;
  const steel = new Bars(), at = ([x, z]: number[], y = 0) => new THREE.Vector3(x, field.height(x, z) + y, z), up = (v: THREE.Vector3, y: number) => new THREE.Vector3(v.x, v.y + y, v.z), H = WIDE / 2;
  // 철탑은 네 다리와 지그재그 살. 높이는 가장 낮은 모서리의 땅에 맞춘다
  const base = Math.min(...GOLF.map((q) => at(q).y)), walls: [THREE.Vector3, THREE.Vector3, number][] = [];
  const mast = (x: number, z: number, tx: number, tz: number) => {
    const leg = [[-H, -H], [H, -H], [H, H], [-H, H]].map(([a, b]) => new THREE.Vector3(x + tx * a - tz * b, base, z + tz * a + tx * b)); for (const l of leg) steel.bar(up(l, -1), up(l, TALL), 0.2, GREEN);
    for (let y = 0, k = 0; y < TALL; y += 2, k++) for (let j = 0; j < 4; j++) { const a = leg[(j + k) % 4], b = leg[(j + k + 1) % 4]; steel.bar(up(k % 2 ? a : b, y), up(k % 2 ? b : a, y + 2), 0.09, GREEN); if (k % 2) steel.bar(up(a, y), up(b, y), 0.09, GREEN); }
  };
  const beam = (a: THREE.Vector3, b: THREE.Vector3, y: number) => {
    steel.bar(up(a, y), up(b, y), 0.16, GREEN); steel.bar(up(a, y + 1.5), up(b, y + 1.5), 0.16, GREEN); const n = Math.round(a.distanceTo(b) / 1.6); for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / n), q = a.clone().lerp(b, (i + 1) / n); steel.bar(up(p, y + (i % 2 ? 1.5 : 0)), up(q, y + (i % 2 ? 0 : 1.5)), 0.08, GREEN); }
  };
  GOLF.forEach((q, i) => {
    const r = GOLF[(i + 1) % 4], l = Math.hypot(r[0] - q[0], r[1] - q[1]), n = Math.round(l / GAP[i % 2 ? 1 : 0]), tx = (r[0] - q[0]) / l, tz = (r[1] - q[1]) / l, a = new THREE.Vector3(q[0], base, q[1]), b = new THREE.Vector3(r[0], base, r[1]);
    for (let k = 0; k < n; k++) mast(q[0] + (tx * l * k) / n, q[1] + (tz * l * k) / n, tx, tz);
    for (const y of [BEAM, TALL - 1.5]) beam(a, b, y); walls.push([a, b, TALL]);
  });
  // 야구장: 칠한 기둥 사이의 가는 그물과 파란 완충벽
  const thin: [THREE.Vector3, THREE.Vector3, number][] = [];
  BALL.forEach((q, i) => {
    const a = at(q), r = BALL[i + 1]; steel.bar(up(a, -1), up(a, POLE), 0.26, SLATE); for (const y of [8, 16]) steel.bar(up(a, y), up(a, y + 0.35), 0.4, SLATE); if (!r) return;
    const b = at(r); thin.push([a, b, POLE]); for (const y of [POLE, POLE / 2]) steel.bar(up(a, y), up(b, y), 0.04, SLATE);
  });
  // 첫 기둥들 사이에 엇걸린 당김줄(참고 자료의 X 꼴)과 셋째 기둥 옆의 낮은 초록 그물
  const [, b1, b2, b3] = BALL.map((q) => at(q)), rope = (a: THREE.Vector3, y0: number, b: THREE.Vector3, y1: number) => steel.bar(up(a, y0), up(b, y1), 0.022, SLATE); rope(b1, 3, b2, POLE); rope(b1, POLE, b2, 3); rope(b2, 3, b3, POLE); rope(b2, POLE, b3, 3);
  walls.push([b2, b2.clone().lerp(b3, 0.12), 2.6]);
  const [w0, w1] = WALL.map((q) => at(q)); for (let k = 0; k < 12; k++) steel.bar(at([w0.x + ((w1.x - w0.x) * k) / 12, w0.z + ((w1.z - w0.z) * k) / 12], 0.9), at([w0.x + ((w1.x - w0.x) * (k + 1)) / 12, w0.z + ((w1.z - w0.z) * (k + 1)) / 12], 0.9), 0.18, PAD, 2);
  // 조명탑과 그 아래의 관중석 지붕
  const mast0 = at(MAST), side = w1.clone().sub(w0).setY(0).normalize(), out = new THREE.Vector3(side.z, 0, -side.x); steel.bar(up(mast0, -1), up(mast0, 38), 0.7, MASTC); steel.bar(up(mast0, 5.8), up(mast0, 10.4), 1.9, MASTC); steel.bar(up(mast0, 17.5).addScaledVector(side, -3), up(mast0, 18.4), 0.5, MASTC, 0.2); steel.bar(up(mast0, 5).addScaledVector(side, -5), up(mast0, 5).addScaledVector(side, 5), 4, SLATE, 0.3); for (const k of [-4.5, 4.5]) steel.bar(up(mast0, -0.5).addScaledVector(side, k).addScaledVector(out, 1.5), up(mast0, 5).addScaledVector(side, k).addScaledVector(out, 1.5), 0.2, SLATE);
  const m = steel.mesh(), nets = [net(walls, TEAL, 0.5), net(thin, 0x5d6c79, 0.6, 0.9)]; nets.forEach((q) => { q.renderOrder = 3; }); group.add(m, ...nets); return group;
}
