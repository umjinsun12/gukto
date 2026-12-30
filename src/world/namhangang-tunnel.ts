import * as THREE from 'three';
import { rng } from '../core/math';
import { NH85_LOOK, NH85_ROAD } from './namhangang-85';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, sweep, T, type Station } from './geo';
import { CROWN, FACE, HOLE, NamhangangField, OFF, TubeRoute } from './namhangang-field';
import { faceTop, mouthOf } from './namhangang-leaves';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 옛 중앙선 터널. 폭·높이·벽·조명은 참고 자료(47·48·50·52·69·80·85·86번, 2015년)를 보고 어림했다.
 *  glow: 낮은 벽 턱 아래에 줄지은 조명이 노란 벽을 비추고 천장은 어둡다(용담·가곡)
 *  bulb: 천장 가운데 조명이 거친 벽을 비춘다(부용·도곡·원복) */
const SPRING = 2.05;
/** 천장 등 터널의 밝기: 80번 원복이 가장 밝고 69번 도곡, 50·52번 부용 차례다. 참고 자료가 없는 곳은 그 사이로 어림 */
const BRIGHT: Record<string, number> = { 원복터널: 1.25, 도곡터널: 1, 부용4터널: 0.52, 부용3터널: 0.6, 봉안터널: 0.8 };
/** 등 간격(m)과 벽빛의 누런 정도. 80번에서 등 넷의 높이로 잰 간격이 약 5.2m 이고 69번도 비슷하다. 나머지 부용 터널은 참고 자료가 어두워 8.5m 로 둔다 */
const ROWS: Record<string, { gap: number; tint: [number, number, number] }> = { 원복터널: { gap: 5.2, tint: [1.08, 1, 0.74] }, 도곡터널: { gap: 5.2, tint: [1.12, 1, 0.58] } };
const vault = (inset = 0): [number, number][] => {
  const R = HOLE - inset, rise = CROWN - SPRING - inset, out: [number, number][] = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); out.push([-Math.cos(a) * R, SPRING + Math.sin(a) * rise]); }
  return out;
};
/** 뿜어 붙인 거친 벽 */
const rough = () => canvasTexture(512, 512, (g) => {
  const r = rng(91); g.fillStyle = '#8f8e86'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9500; i++) { const x = r() * 512, y = r() * 512, s = 1.2 + r() * 3.4, v = 104 + r() * 84; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) if (x + ox > -9 && x + ox < 521 && y + oy > -9 && y + oy < 521) { g.fillStyle = `rgba(${v + 3},${v + 2},${v - 5},0.55)`; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.86, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(24,22,17,0.2)'; g.beginPath(); g.ellipse(x + ox + s * 0.2, y + oy + s * 0.62, s * 0.55, s * 0.42, 0, 0, 7); g.fill(); } }
}, true);
/** 물때와 흰 백태, 밝은 금이 간 콘크리트 아랫벽(48번) */
const stained = () => canvasTexture(2048, 256, (g) => {
  const r = rng(17); g.fillStyle = '#b3b2a5'; g.fillRect(0, 0, 2048, 256);
  for (let i = 0; i < 2600; i++) { const v = r(), s = 3 + r() * 22; g.fillStyle = v < 0.5 ? `rgba(58,60,44,${0.03 + r() * 0.08})` : `rgba(226,224,204,${0.03 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * 2048, r() * 256, s, s * 0.6, r() * 3, 0, 7); g.fill(); }
  const low = g.createLinearGradient(0, 120, 0, 256); low.addColorStop(0, 'rgba(38,40,28,0)'); low.addColorStop(1, 'rgba(38,40,32,0.38)'); g.fillStyle = low; g.fillRect(0, 0, 2048, 256);
  for (let i = 0; i < 34; i++) { let x = r() * 2048, y = 0, w = 3 + r() * 9; const e = 50 + r() * 170; g.fillStyle = `rgba(238,238,226,${0.05 + r() * 0.1})`; while (y < e) { g.beginPath(); g.ellipse(x, y, w * (1 - (y / e) * 0.8), 7, 0, 0, 7); g.fill(); y += 6; x += (r() - 0.5) * 3; } }
  const crack = (x: number, y: number, dir: number, n: number) => { g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { x += (r() - 0.5 + dir) * 22; y += (r() - 0.15) * 20; g.lineTo(x, y); if (n > 7 && r() < 0.18) { g.stroke(); crack(x, y, dir ? 0 : r() < 0.5 ? 0.6 : -0.6, 6); g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  for (let i = 0; i < 26; i++) { g.lineWidth = 0.8 + r() * 1.3; g.strokeStyle = r() < 0.6 ? 'rgba(232,232,212,0.7)' : 'rgba(30,30,22,0.6)'; crack(r() * 2048, r() * 90, r() < 0.5 ? 0 : (r() - 0.5) * 1.4, 13); }
}, true);
/** 터널 바닥: 짙은 아스팔트에 흰 줄, 가운데 노란 줄. 폭 HOLE*2, 길이 4m 한 장 */
const tarmac = () => canvasTexture(512, 512, (g) => {
  const r = rng(5); g.fillStyle = '#77726f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = 88 + r() * 62; g.fillStyle = `rgba(${v},${v - 3},${v - 5},0.5)`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  const line = (l: number, c: string) => { const x = ((l - OFF + HOLE) / (HOLE * 2)) * 512; g.fillStyle = c; g.fillRect(x - 5.5, 0, 11, 512); }; line(-1.5, '#d2d0b8'); line(1.5, '#d2d0b8'); line(0, '#d3b02c');
}, true);

/** 녹과 물때가 낀 강판 */
const steelFace = () => canvasTexture(256, 256, (g) => {
  const r = rng(44); g.fillStyle = '#a8aaa2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const v = r(), s = 4 + r() * 34; g.fillStyle = v < 0.55 ? `rgba(46,46,38,${0.02 + r() * 0.08})` : `rgba(226,228,216,${0.02 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, s * 0.6, s, r() - 0.5, 0, 7); g.fill(); }
}, true);
/** 등 하나가 벽 위쪽에서 아래로 번지는 노란 빛. 가로 1m, 세로 0.95m */
const poolFace = () => canvasTexture(128, 128, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.setTransform(1, 0, 0, 1.5, 64, 4); const q = g.createRadialGradient(0, 0, 0, 0, 0, 60);
  q.addColorStop(0, '#fff6a4'); q.addColorStop(0.2, '#dcd060'); q.addColorStop(0.5, '#6b6a28'); q.addColorStop(0.8, '#1a1a08'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(-64, -4, 128, 90);
}, true);
/** 벽이 떨어져 나간 자리: 가장자리가 들쭉날쭉한 어두운 구멍 속의 돌 */
const pitFace = () => canvasTexture(128, 192, (g) => {
  const r = rng(12); g.clearRect(0, 0, 128, 192); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, k = 0.84 + r() * 0.16, c = Math.cos(a), s = Math.sin(a), e = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.8; g.lineTo(64 + c * 58 * k * e * 0.94, 96 + s * 88 * k * e * 0.94); } g.clip();
  g.fillStyle = '#17130d'; g.fillRect(0, 0, 128, 192); for (let i = 0; i < 70; i++) { const y = 20 + r() * 172, s = 5 + r() * 15, v = 34 + (y / 192) * 80 * r(); g.fillStyle = `rgb(${v + 14},${v + 5},${v - 8})`; g.beginPath(); g.ellipse(r() * 128, y, s, s * 0.62, r() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(8,6,4,0.45)'; g.fillRect(r() * 128, y + s * 0.4, s, 3); }
}, false);

/** 색을 꼭짓점마다 미리 밝혀 두는 띠. light(옆 거리, 높이, 노선 거리)로 밝기를 정한다 */
function lit(path: Station[], s0: number, step: number, sec: [number, number][], light: (u: number, v: number, s: number) => [number, number, number], along: number, up: number) {
  const g = sweep(path, sec, 1), n = sec.length, uv = g.attributes.uv, c = new Float32Array(uv.count * 3); let len = 0; const run = sec.map((p, i) => (i ? (len += Math.hypot(p[0] - sec[i - 1][0], p[1] - sec[i - 1][1])) : 0));
  for (let i = 0; i < uv.count; i++) { const j = i % n, s = s0 + Math.floor(i / n) * step; uv.setXY(i, s / along, run[j] / up); c.set(light(sec[j][0], sec[j][1], s), i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

export function buildTunnels(field: TerrainField) {
  const group = new THREE.Group(), fields = field instanceof NamhangangField ? [field, ...field.tails] : [];
  const list = fields.flatMap((f) => (f.route instanceof TubeRoute ? f.route.tunnels.map((t) => ({ t, f, route: f.route as TubeRoute })) : [])); if (!list.length) return group;
  const inside = (map: THREE.Texture | null, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...more });
  let steel: THREE.Material | null = null, pit: THREE.Material | null = null, pool: THREE.Material | null = null; const earth = weathered(new THREE.MeshStandardMaterial({ color: '#566134', roughness: 1, metalness: 0, side: THREE.DoubleSide }), 1), vaultMat = inside(rough()), wallMat = inside(stained()), ground = inside(tarmac(), { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), plain = inside(null), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 5.8, 5.2) }), glowLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 5, 2.6) });
  const dark = new THREE.MeshBasicMaterial({ color: '#23221d' });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow = false) => { const o = new THREE.Mesh(g, m);  o.castShadow = o.receiveShadow = shadow; group.add(o); return o; };
  const glare = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vP; varying float vD; void main() { vP = uv * 2.0 - 1.0; vec4 w = modelMatrix * vec4(position, 1.0); vD = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec2 vP; varying float vD; void main() { float r = length(vP), k = smoothstep(22.0, 75.0, vD) * (smoothstep(0.42, 0.3, r) * 3.2 + pow(max(0.0, 1.0 - r), 3.0) * 0.8); gl_FragColor = vec4(vec3(0.95, 1.0, 0.86) * k, 1.0); }' });

  for (const { t, f, route } of list) {
    const glow = t.look === 'glow', from = Math.max(0, t.from), to = Math.min(route.length, t.to); if (to - from < 1) continue;
    // 입구에서 들어오는 바깥 빛
    const day = (s: number) => Math.exp(-Math.max(0, Math.min(s - t.from, t.to - s)) / 5.5) * 0.75;
    const row = ROWS[t.name ?? ''], lampGap = glow ? 1 : row?.gap ?? 8.5, [wr, wg, wb] = row?.tint ?? [1, 0.985, 0.865], near = (s: number) => { const d = Math.abs((((s - t.from) % lampGap) + lampGap) % lampGap - lampGap / 2); return Math.exp(-((d / (glow ? 0.24 : row ? 1.5 : 2.4)) ** 2)); };
    const low = glow ? 1.22 : 1.75, ledge = 0.12;
    const k0 = BRIGHT[t.name ?? ''] ?? 0.72;
    const roof = (_u: number, v: number, s: number): [number, number, number] => { const a = glow ? 0.1 + 0.2 * Math.max(0, 1 - (v - low) / 1.8) : (row ? 0.17 + 0.5 * near(s) : 0.3 + 0.42 * near(s)) * k0 * (1 - 0.42 * smooth(CROWN - 1.1, CROWN - 0.1, v)), d = day(s); return glow ? [a + d, a * 0.985 + d, a * 0.93 + d] : [a * wr + d, a * wg + d, a * wb + d]; };
    const wall = (_u: number, v: number, s: number): [number, number, number] => { const h = v / low, d = day(s) * 0.9; if (!glow) { const a = (row ? 0.24 + 0.42 * near(s) : 0.36 + 0.3 * near(s)) * k0; return [a * wr + d, a * wg + d, a * wb + d]; } const a = 0.48 + 0.3 * h * h, k = 0.05 * h; return [a * 0.97 + k * 0.8 + d, a + k + d, a * 0.82 + k * 0.4 + d]; };
    const mid = (s: number): Station => { const p = route.at(s), q = route.offset(s, OFF); return { ...p, x: q.x, z: q.z }; };
    const CH = 160, step = glow ? 0.65 : row ? 1 : 1.7;
    for (let a = from; a < to - 0.01; a += CH) {
      const b = Math.min(to, a + CH), n = Math.max(1, Math.round((b - a) / step)), st = (b - a) / n, path: Station[] = Array.from({ length: n + 1 }, (_, i) => mid(a + i * st));
      const arch: [number, number][] = [[-HOLE, low], ...vault(), [HOLE, low]];
      add(lit(path, a - t.from, st, arch, (u, v, s) => roof(u, v, s + t.from), 3.2, 3.2), vaultMat, true);
      for (const side of [-1, 1]) add(lit(path, a - t.from, st, [[side * (HOLE - ledge), 0], [side * (HOLE - ledge), low * 0.5], [side * (HOLE - ledge), low * 0.8], [side * (HOLE - ledge), low]], (u, v, s) => wall(u, v, s + t.from), 9, low), wallMat);
      // 등마다 벽을 둥글게 비추는 빛
      if (glow) for (const side of [-1, 1]) { const l = side * (HOLE - ledge - 0.008), g = sweep(path, [[l, low - 0.95], [l, low]], 1), uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, (a - t.from + Math.floor(q / 2) * st) / lampGap, q % 2); add(g, pool ??= new THREE.MeshBasicMaterial({ map: poolFace(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })).renderOrder = 7; }
      // 턱 윗면과 바닥 그늘
      for (const side of [-1, 1]) add(lit(path, 0, st, [[side * (HOLE - ledge - (glow ? 0.1 : 0)), low], [side * HOLE, low + 0.02]], (_u, _v, s) => { const d = day(s + a) * 0.6 + 0.02; return [d, d, d]; }, 9, 1), plain);
      if (glow) for (const side of [-1, 1]) add(lit(path, 0, st, [[side * (HOLE - ledge - 0.09), low - 0.01], [side * (HOLE - ledge - 0.09), low + 0.2], [side * HOLE, low + 0.22]], (_u, _v, s) => { const d = day(s + a) * 0.5 + 0.012; return [d, d, d * 0.95]; }, 9, 1), plain);
      const dim = (_u: number, _v: number, s: number): [number, number, number] => { const k = (glow ? 0.5 + 0.12 * Math.abs(_u / HOLE) : (0.3 + 0.24 * near(s)) * (0.45 + 0.55 * k0)) + day(s) * 1.1; return [k, k, k * 0.95]; };
      const floor = lit(path, a - t.from, st, [[-HOLE + ledge, 0.004], [0, 0.006], [HOLE - ledge, 0.004]], (u, v, s) => dim(u, v, s + t.from), 4, 1), uv = floor.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, q % 3 === 0 ? ledge / (HOLE * 2) : q % 3 === 1 ? 0.5 : 1 - ledge / (HOLE * 2), uv.getX(q)); add(floor, ground).renderOrder = 6;
    }
    // 조명과 배관
    const lamps = new BeamBatch(), pipes = new BeamBatch(), V = (s: number, l: number, y: number) => { const p = route.offset(s, l + OFF); return new THREE.Vector3(p.x, p.y + y, p.z); };
    for (let s = t.from + lampGap / 2; s < t.to; s += lampGap) if (s > from && s < to) { if (glow) for (const side of [-1, 1]) lamps.add(V(s - 0.03, side * (HOLE - ledge - 0.04), low - 0.03), V(s + 0.03, side * (HOLE - ledge - 0.04), low - 0.03), 0.04, 0.025); else lamps.add(V(s - (row ? 0.6 : 0.3), 0, CROWN - 0.34), V(s + (row ? 0.6 : 0.3), 0, CROWN - 0.34), row ? 0.2 : 0.16, 0.08); }
    for (let s = from; s < to - 0.5; s += 6) { const e = Math.min(to, s + 6); pipes.add(V(s, 0.12, CROWN - 0.2), V(e, 0.12, CROWN - 0.2), 0.07); if (!glow) for (const side of [-1, 1]) pipes.add(V(s, side * (HOLE - ledge - 0.05), low * 0.62), V(e, side * (HOLE - ledge - 0.05), low * 0.62), 0.05); }
    group.add(lamps.build(glow ? glowLamp : lamp, false), pipes.build(dark, false));
    // 천장에 붙인 얇은 강판 띠(용담터널 48번). 한쪽 절반만 있는 것도 있다
    for (const { at, len, half } of t.ribs ?? []) {
      const s = t.from + at; if (s < from || s > to - 1) continue; const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], M = 48, r = rng(Math.round(at * 10)), foot = low + 0.16;
      const arc = (i: number, inset: number): [number, number] => { const u = half ? (half < 0 ? i / M / 2 : 0.5 + i / M / 2) : i / M, leg = SPRING - foot, R = HOLE - inset, turn = Math.PI * R * 0.98, d = u * (turn + leg * 2); return d < leg ? [-R, foot + d] : d > turn + leg ? [R, foot + turn + leg * 2 - d] : [-Math.cos(((d - leg) / turn) * Math.PI) * R, SPRING + Math.sin(((d - leg) / turn) * Math.PI) * (CROWN - SPRING - inset)]; };
      // 옆날, 앞면 네 칸, 옆날
      const strip: [number, number, number][] = [[0, 0.005, 0.35], [0, 0.085, 0.5], [0.03, 0.1, 1.15], [0.35, 0.1, 1], [0.65, 0.1, 0.95], [0.97, 0.1, 1.1], [1, 0.085, 0.4], [1, 0.005, 0.3]], m = strip.length;
      for (let i = 0; i <= M; i++) { const seam = i % 12 === 0 ? 0.6 : 1, g0 = 0.85 + r() * 0.35; for (const [q, inset, k] of strip) { const [u, v] = arc(i, inset + (r() - 0.5) * 0.012), p = route.offset(s + q * len, u + OFF), a = (0.15 + 0.1 * Math.max(0, 1 - (v - foot) / 2)) * k * seam * g0 + day(s) * 0.4; pos.push(p.x, p.y + v, p.z); col.push(a * 0.98, a, a * 0.92); uv.push(q * len, (i / M) * (half ? 4.5 : 9)); } }
      for (let i = 0; i < M; i++) for (let j = 0; j < m - 1; j++) { const k = i * m + j; idx.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); add(g, steel ??= inside(steelFace()));
    }
    // 벽이 패여 돌이 드러난 자리
    for (const q of t.niches ?? []) { const s = t.from + q.at; if (s < from || s > to) continue; const l = q.side * (HOLE - ledge - 0.012), a = V(s, l, 0), b = V(s + q.w, l, 0), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y + low, a.z, b.x, b.y + low, b.z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(0.5), 3)); g.setIndex([0, 1, 2, 1, 3, 2]); add(g, pit ??= inside(pitFace(), { transparent: true, depthWrite: false })).renderOrder = 7; }
    // 어두운 안에서 멀리 본 출구는 하얗게 번진다. 다가가면 바깥이 보인다
    for (const [s, dir] of [[t.from, 1], [t.to, -1]] as const) { if (s < 1 || s > route.length - 1) continue; const p = route.offset(s, OFF), h = route.at(s), o = new THREE.Mesh(new THREE.PlaneGeometry(HOLE * 5, HOLE * 5), glare); o.position.set(p.x + h.tx * dir * 0.6, p.y + 2.2, p.z + h.tz * dir * 0.6); o.rotation.y = Math.atan2(h.tx * dir, h.tz * dir); o.renderOrder = 7; group.add(o); }

    // 입구. ring 은 비탈에서 조금 튀어나온 얇은 아치 테, slab 은 납작한 콘크리트 벽. 둘레는 덩굴로 덮인 짙은 흙벽이다(잎은 namhangang-leaves.ts)
    for (const [s, dir] of [[t.from, -1], [t.to, 1]] as const) {
      if (s < 1 || s > route.length - 1) continue;
      const p = mid(s), ry = Math.atan2(-p.tz, p.tx) + Math.PI / 2, m = T(p.x, p.y, p.z, ry), look = mouthOf(t, dir), arcOf = (e: number) => vault(-e), hole = (e: number) => { const h = new THREE.Path(); h.moveTo(-HOLE - e, -0.3); for (const [u, v] of arcOf(e)) h.lineTo(u, v); h.lineTo(HOLE + e, -0.3); h.closePath(); return h; };
      // z 는 길 방향. 앞(바깥)으로 out 만큼, 안으로 inn 만큼 두께를 준다
      const put = (shape: THREE.Shape, out: number, inn: number, mat: THREE.Material) => { const g = new THREE.ExtrudeGeometry(shape, { depth: out + inn, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, dir > 0 ? -inn : -out); g.applyMatrix4(m); add(g, mat, true); };
      const side = FACE + 4.6, face = new THREE.Shape(); face.moveTo(-side, -1.2); for (let i = 0; i <= 40; i++) { const u = -side + (i / 40) * side * 2; face.lineTo(u, faceTop(u, s)); } face.lineTo(side, -1.2); face.closePath(); face.holes.push(hole(0.02)); put(face, 0, 0.35, earth);
      const stone = weathered(new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, color: look.color }), 1.5);
      if (look.kind === 'slab') { const w = new THREE.Shape([[-HOLE - 0.9, -0.6], [-HOLE - 0.9, 5.3], [HOLE + 1.25, 5.3], [HOLE + 1.25, -0.6]].map(([a, b]) => new THREE.Vector2(a, b))); w.holes.push(hole(0)); put(w, 0.14, 0.3, stone); }
      else { const w = new THREE.Shape(); w.moveTo(-HOLE - 0.36, -0.6); for (const [u, v] of arcOf(0.36)) w.lineTo(u, v); w.lineTo(HOLE + 0.36, -0.6); w.closePath(); w.holes.push(hole(0)); put(w, 0.36, 0.35, stone); }
      // 땅 그물을 도려낸 자리를 산비탈 높이대로 덮는다. 없으면 벽 위로 구멍이 보인다
      const nu = 12, nv = 9, pos: number[] = [], idx: number[] = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = 0.2 + j * 0.87, u = (i / nu - 0.5) * 11, q = route.offset(s - dir * a, OFF + u); pos.push(q.x, Math.max(p.y + faceTop(u, s) - 0.12, a > 3 ? f.height(q.x, q.z) - 0.03 : -1e9), q.z); if (i && j) { const k = j * (nu + 1) + i; idx.push(k - nu - 2, k - nu - 1, k - 1, k - nu - 1, k, k - 1); } }
      const soil = new THREE.BufferGeometry(); soil.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); soil.setIndex(idx); soil.computeVertexNormals(); add(soil, earth, true);
    }
  }
  return group;
}
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 회색 길에 실선: 16 회색, 17 베이지 콘크리트, 18 터널 안의 짙은 아스팔트, 19 줄 없는 회색, 21 줄 없는 붉은 길(팔당대교), 20 가운데와 왼쪽에 노란 줄을 그은 마을 찻길(73번). 줄의 자리는 PathDef.lane·laneR */
export const NAM_LOOK = { mono: 1100, beton: 1101, deep: 1102, grey: 1103, lane: 1104, red: 1105, /** 남한강의 베이지 콘크리트. 북한강(beton)보다 밝다 */ loess: 1106, rust: 1110, river: 1111, namBlue: 1112, namPlain: 1113, namCement: 1114, namWorn: 1115, namAsh: 1116, brick: 1130, sky: 1131, /** brick 에서 줄만 뺀 것 */ brickPlain: 1132, /** 어두운 회색 아스팔트에 하늘색 옆 줄(209·211~216번), 바랜 붉은 갈색에 흰 가운데 줄(217·218번) */ ashSky: 1133, dusk: 1134, ...NH85_LOOK } as const;
export const NAM_ROAD = /* glsl */ `
      if (look >= 1100 && look < 1200) {
        vec3 b16 = mix(a, a2, 0.35) * (0.8 + 0.34 * nz.r + 0.14 * (seam.r - 0.5));
        bool beton = look == 1101 || look == 1106 || look == 1114; col = beton ? (look == 1114 ? vec3(0.425, 0.395, 0.33) : look == 1106 ? vec3(0.475, 0.4, 0.305) : vec3(0.44, 0.375, 0.315)) * (0.62 + 0.9 * dot(b16, vec3(0.7)) + 0.16 * (nz.g - 0.5)) : b16 * vec3(0.99, 0.965, 0.93) * (look == 1102 ? 0.5 : 0.86);
        float gap16 = beton ? band(mod(p.y, 6.0) - 3.0, 0.012) : joint; col *= 1.0 - (beton ? 0.28 : 0.4) * gap16;
        col *= 1.0 - 0.3 * smoothstep(0.012, 0.0, cr) * smoothstep(0.5, 0.62, nz.r) * (1.0 - smoothstep(14.0, 40.0, away));
        if (look == 1105) col = vec3(0.36, 0.075, 0.045) * (0.62 + 0.55 * nz.r + 0.3 * (nz.g - 0.5)) * (1.0 - 0.2 * joint);
        // 1110 붉은 갈색 아스팔트(남한강 114~123·143~149번), 1111 벽돌빛 강변길(108~112번). 색은 참고 자료에서 햇볕 받는 자리를 잰 값
        if (look == 1110) col = b16 * vec3(1.24, 0.9, 0.79); else if (look == 1111) col = vec3(0.27, 0.125, 0.098) * (0.66 + 0.5 * nz.r + 0.3 * (nz.g - 0.5) + 0.35 * (a.g - 0.2));
        // 1115 볕에 바랜 벽돌빛(지금 참고 자료의 108~112번), 1116 푸른 기 도는 밝은 회색(124·125번)
        if (look == 1115) col = vec3(0.2, 0.182, 0.172) * (0.66 + 0.5 * nz.r + 0.3 * (nz.g - 0.5) + 0.35 * (a.g - 0.2)); else if (look == 1116) col = vec3(0.262, 0.258, 0.243) * (0.62 + 0.9 * dot(b16, vec3(0.7)) + 0.16 * (nz.g - 0.5)) * (1.0 - 0.25 * band(mod(p.y, 6.0) - 3.0, 0.012));
        // 1130 여주보 둘레의 밝은 벽돌빛(193~197번), 1131 베이지 콘크리트에 하늘색 옆 줄(199~203번)
        if (look == 1130 || look == 1132) col = vec3(0.25, 0.066, 0.049) * (0.68 + 0.36 * nz.r + 0.22 * (nz.g - 0.5) + 0.5 * (a.g - 0.2)) * (1.0 - 0.15 * joint);
        if (look == 1131) col = vec3(0.50, 0.445, 0.355) * (0.68 + 0.8 * dot(b16, vec3(0.7)) + 0.14 * (nz.g - 0.5)) * (1.0 - 0.28 * band(mod(p.y, 6.0) - 3.0, 0.012));
        if (look == 1133) col = b16 * vec3(0.9, 0.87, 0.82); else if (look == 1134) col = vec3(0.158, 0.092, 0.078) * (0.66 + 0.5 * nz.r + 0.3 * (nz.g - 0.5) + 0.5 * (a.g - 0.2));
        if (look != 1103 && look != 1105 && look != 1114 && look != 1132) { float m16 = band(p.x, 0.05), s16 = p.x < 0.0 ? band(p.x + 1.5 + vWr.x, look == 1131 || look == 1133 ? 0.085 : 0.05) : band(p.x - 1.5 - vWr.z, look == 1131 || look == 1133 ? 0.085 : 0.05);
          col = mix(col, (look == 1111 || look == 1115 || look == 1134 ? vec3(0.5, 0.49, 0.46) : vec3(0.62, 0.40, 0.055)) * (0.75 + 0.8 * a.r), m16 * worn * 0.9); col = mix(col, look == 1104 ? vec3(0.62, 0.40, 0.055) * (0.75 + 0.8 * a.r) : (look == 1131 || look == 1133 ? vec3(0.17, 0.37, 0.58) : look == 1112 ? vec3(0.26, 0.47, 0.6) : vec3(0.6, 0.59, 0.55)) * (0.7 + a.g), (look == 1130 ? step(0.0, p.x) : 1.0) * step(0.5, abs(float(look) - 1113.0)) * s16 * worn * (look == 1104 && p.x > 0.0 ? 0.3 : 0.88)); }
      }${NH85_ROAD}`;
