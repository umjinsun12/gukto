import * as THREE from 'three';
import { rng } from '../core/math';
import type { TunnelDef } from '../sections/types';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, merge, sweep, T, type Station } from './geo';
import { NamhangangField, TubeRoute } from './namhangang-field';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 북한강 자전거길의 터널. 단면(m)은 안쪽 반폭 HOLE, 천장 높이 CROWN, 입구 벽 꼭대기 TOP 과 반폭 FACE.
 *  남한강 터널(namhangang-tunnel.ts)에서 갈라져 나왔고, 그쪽은 길 가운데에서 비켜 나 있고 더 낮다 */
const HOLE = 2.35, CROWN = 4.9, TOP = 6.3, FACE = 4.6;
/** 옛 철길 터널. 폭·높이·벽·조명은 참고 자료(47·48·50·52·69·80·85·86번, 2015년)를 보고 어림했다.
 *  glow: 낮은 벽 턱 아래에 줄지은 조명이 노란 벽을 비추고 천장은 어둡다(용담·가곡)
 *  bulb: 천장 가운데 조명이 거친 벽을 비춘다(부용·도곡·원복)
 *  tray: 양쪽 위의 누런 배선대 밑에 형광등이 엇갈려 달려 짙은 벽을 비춘다(북한강 야연터널, 51번 2015년 7월). 조명 간격은 어림 */
const SPRING = 2.35;
/** tray 의 배선대 높이와 조명 간격, 한쪽이 밀린 거리 */
const TRAY = 2.75, TRAY_GAP = 10, TRAY_LAG = 2.7;
/** 물때가 흘러내린 짙은 거친 벽 */
const grit = () => canvasTexture(1024, 512, (g) => {
  const r = rng(58); g.fillStyle = '#9a927f'; g.fillRect(0, 0, 1024, 512);
  const blob = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; for (const ox of [-1024, 0, 1024]) for (const oy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, 7); g.fill(); } };
  for (let i = 0; i < 260; i++) { const k = r(); blob(r() * 1024, r() * 512, 20 + r() * 60, 14 + r() * 40, k < 0.4 ? 'rgba(38,33,25,0.12)' : k < 0.75 ? 'rgba(150,118,66,0.12)' : 'rgba(196,192,178,0.1)'); }
  for (let i = 0; i < 700; i++) { const x = r() * 1024, y = r() * 512, h = 20 + r() * 110, k = r(); blob(x, y, 1.2 + r() * 3, h / 2, k < 0.5 ? 'rgba(36,32,25,0.2)' : k < 0.9 ? 'rgba(206,202,188,0.16)' : 'rgba(190,136,58,0.26)'); }
  for (let i = 0; i < 6400; i++) { const x = r() * 1024, y = r() * 512, w = 2 + r() * 3.4, h = 2 + r() * 4; blob(x + 1, y + h * 0.6, w, h, 'rgba(30,26,19,0.13)'); blob(x, y, w * 0.85, h * 0.75, `rgba(${168 + r() * 50},${160 + r() * 48},${138 + r() * 46},0.13)`); }
}, true);
/** 매끈하게 바른 벽: 옅은 얼룩과 흙손 자국만 있다(색현터널) */
const trowel = () => canvasTexture(1024, 512, (g) => {
  const r = rng(118); g.fillStyle = '#b9b3a4'; g.fillRect(0, 0, 1024, 512);
  const blob = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; for (const ox of [-1024, 0, 1024]) for (const oy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, 7); g.fill(); } };
  for (let i = 0; i < 420; i++) { const k = r(); blob(r() * 1024, r() * 512, 24 + r() * 90, 10 + r() * 36, k < 0.45 ? 'rgba(92,84,66,0.045)' : 'rgba(214,208,192,0.05)'); }
  for (let i = 0; i < 900; i++) blob(r() * 1024, r() * 512, 10 + r() * 34, 0.8 + r() * 1.4, r() < 0.5 ? 'rgba(86,78,62,0.09)' : 'rgba(228,222,206,0.1)');
}, true);
const vault = (inset = 0): [number, number][] => {
  const R = HOLE - inset, rise = CROWN - SPRING - inset, out: [number, number][] = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); out.push([-Math.cos(a) * R, SPRING + Math.sin(a) * rise]); }
  return out;
};
/** 뿜어 붙인 거친 벽 */
const rough = () => canvasTexture(512, 512, (g) => {
  const r = rng(91); g.fillStyle = '#8b8779'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, s = 2 + r() * 5, v = 96 + r() * 74; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) if (x + ox > -9 && x + ox < 521 && y + oy > -9 && y + oy < 521) { g.fillStyle = `rgba(${v + 6},${v + 2},${v - 12},0.5)`; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(30,28,22,0.28)'; g.beginPath(); g.ellipse(x + ox, y + oy + s * 0.6, s * 0.9, s * 0.35, 0, 0, 7); g.fill(); } }
}, true);
/** 물때가 흐른 콘크리트 아랫벽 */
const stained = () => canvasTexture(1024, 256, (g) => {
  const r = rng(17); g.fillStyle = '#b3ad97'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 90; i++) { const x = r() * 1024, w = 3 + r() * 26, h = 40 + r() * 216, dark = r() < 0.7; g.fillStyle = dark ? `rgba(66,62,48,${0.06 + r() * 0.16})` : `rgba(224,220,204,${0.08 + r() * 0.2})`; g.fillRect(x, 0, w, h); }
  g.strokeStyle = 'rgba(48,44,34,0.55)'; for (let i = 0; i < 16; i++) { let x = r() * 1024, y = r() * 60; g.lineWidth = 1 + r() * 1.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 34; y += 12 + r() * 20; g.lineTo(x, y); } g.stroke(); }
}, true);

/** 색을 꼭짓점마다 미리 밝혀 두는 띠. light(옆 거리, 높이, 노선 거리)로 밝기를 정한다 */
function lit(path: Station[], s0: number, step: number, sec: [number, number][], light: (u: number, v: number, s: number) => [number, number, number], along: number, up: number) {
  const g = sweep(path, sec, 1), n = sec.length, uv = g.attributes.uv, c = new Float32Array(uv.count * 3); let len = 0; const run = sec.map((p, i) => (i ? (len += Math.hypot(p[0] - sec[i - 1][0], p[1] - sec[i - 1][1])) : 0));
  for (let i = 0; i < uv.count; i++) { const j = i % n, s = s0 + Math.floor(i / n) * step; uv.setXY(i, s / along, run[j] / up); c.set(light(sec[j][0], sec[j][1], s), i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

/** tray 터널 안의 카메라: 입구 빛을 맞추고, 바깥이 다 가려졌으면 true(바깥 숲을 그리지 않아도 된다) */
export function insideTunnel(group: THREE.Object3D | null, field: TerrainField, camera: THREE.Vector3) {
  const glare = (group?.userData.glare ?? []) as THREE.Mesh[]; if (!glare.length || !(field instanceof NamhangangField)) return false;
  const h = field.inTube(camera.x, camera.z), tube = h && field.route instanceof TubeRoute ? field.route.tube(h.s) : null, deep = !!h && !!tube && tube.look === 'tray' && camera.y < h.y + CROWN; let shut = deep;
  for (const m of glare) { const [x, z] = m.userData.at as [number, number], k = deep ? smooth(5, 13, Math.hypot(camera.x - x, camera.z - z)) : 0; m.visible = k > 0; (m.material as THREE.MeshBasicMaterial).opacity = k; if (k < 1) shut = false; }
  return shut;
}

export function buildTunnels(field: TerrainField) {
  const group = new THREE.Group(), fields = field instanceof NamhangangField ? [field, ...field.tails] : [];
  const list = fields.flatMap((f) => (f.route instanceof TubeRoute ? f.route.tunnels.map((t) => ({ t, route: f.route as TubeRoute })) : [])); if (!list.length) return group;
  const inside = (map: THREE.Texture | null, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...more });
  const vaultMat = inside(rough()), wallMat = inside(stained()), shade = inside(null, { transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), plain = inside(null), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 5.8, 5.2) }), glowLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 5, 2.6) });
  const stone = weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, color: '#8d897c' }), 1.4), dark = new THREE.MeshBasicMaterial({ color: '#23221d' });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow = false) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; group.add(o); return o; };
  const facade: THREE.BufferGeometry[] = [], glare: THREE.Mesh[] = []; group.userData.glare = glare;

  const portals = (t: TunnelDef, route: TubeRoute) => {
    // 입구 벽: 가운데가 뚫린 콘크리트 벽. 양 끝은 비탈로 내려간다. 모양은 17·56번에 멀리 보이는 것을 따른 어림
  for (const [s, dir] of [[t.from, -1], [t.to, 1]] as const) {
    if (s < 1 || s > route.length - 1) continue;
    const p = route.at(s), shape = new THREE.Shape([[-FACE - 4.6, 0], [-FACE - 4.2, 1], [-FACE, TOP], [FACE, TOP], [FACE + 4.2, 1], [FACE + 4.6, 0], [FACE + 4.6, -1.2], [-FACE - 4.6, -1.2]].map(([a, b]) => new THREE.Vector2(a, b)));
    const hole = new THREE.Path(); const arc = vault(-0.02); hole.moveTo(-HOLE - 0.02, -0.3); for (const [u, v] of arc) hole.lineTo(u, v); hole.lineTo(HOLE + 0.02, -0.3); hole.closePath(); shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false }), ry = Math.atan2(-p.tz, p.tx) + Math.PI / 2; // x 가 옆, z 가 길 방향
    g.applyMatrix4(T(p.x, p.y, p.z, ry)); const m = new THREE.Matrix4().makeTranslation(p.tx * (dir < 0 ? -0.05 : -0.65), 0, p.tz * (dir < 0 ? -0.05 : -0.65)); g.applyMatrix4(m);
    add(g, stone, true);
    // 갓돌과 벽 뒤 덮개
    const at = (d: number, w: number, h: number, l: number, y: number) => facade.push(box(w, h, l, '#a29e90', T(p.x + p.tx * d, p.y + y, p.z + p.tz * d, ry)));
    at(-dir * 0.25, FACE * 2 + 0.5, 0.34, 1.1, TOP + 0.1); at(-dir * 3.4, FACE * 2 - 0.6, 0.5, 6.2, TOP - 0.62);
  }
  };
  /** 양쪽 배선대와 형광등, 짙은 벽, 노란 가장자리 줄, 하얗게 날리는 바깥 빛 */
  const buildTray = (t: TunnelDef, route: TubeRoute) => {
    const from = Math.max(0, t.from), to = Math.min(route.length, t.to); if (to - from < 1) return;
    const V = (s: number, l: number, y: number) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, p.y + y, p.z); };
    const first = (side: number) => (side < 0 ? 5.2 : 5.2 + TRAY_LAG) - TRAY_GAP / 2, near = (s: number, side: number, w: number) => { const g = TRAY_GAP, d = Math.abs(((s - t.from - first(side)) % g + g) % g - g / 2); return Math.exp(-((d / w) ** 2)); };
    const day = (s: number) => { const d = Math.max(0, Math.min(s - t.from, t.to - s)); return Math.exp(-d / 6) * 1.1; };
    const wall = (u: number, v: number, s: number): [number, number, number] => { const lamp = v < TRAY ? near(s, Math.sign(u) || 1, 1.7) * Math.exp(-(((v - 2.1) / 1.05) ** 2)) : 0, both = near(s, -1, 3.4) + near(s, 1, 3.4), a = 0.17 + 0.17 * both + 0.05 * Math.max(0, 1 - v / 1.5), d = day(s) * (0.6 + 0.4 * Math.min(1, v / 3)); if (!t.warm) return [a + lamp * 1.05 + d, a * 0.96 + lamp * 0.86 + d, a * 0.82 + lamp * 0.4 + d * 0.96];
      // 누런 나트륨등: 등 위의 천장까지 금빛으로 번지고 아랫벽은 회색이 돈다
      const up = near(s, Math.sign(u) || 1, 2.2) * Math.exp(-(((v - 3.3) / 1.1) ** 2)) + 0.45 * near(s, -(Math.sign(u) || 1), 2.4) * Math.max(0, (v - 3) / 1.4), low = 1 - smooth(1.2, 3, v), w = 0.2 + 0.2 * both + 0.05 * low; return [w * 1.12 + lamp * 0.5 + up * 0.95 + d, w * (0.8 + 0.1 * low) + lamp * 0.38 + up * 0.66 + d, w * (0.42 + 0.22 * low) + lamp * 0.16 + up * 0.24 + d * 0.92]; };
    const CH = 60, rock = inside(t.warm ? trowel() : grit()), stripe = inside(null, { polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 }), sec: [number, number][] = [[-HOLE, 0.16], [-HOLE, 0.7], [-HOLE, 1.2], [-HOLE, 1.7], [-HOLE, 2.1], ...vault(), [HOLE, 2.1], [HOLE, 1.7], [HOLE, 1.2], [HOLE, 0.7], [HOLE, 0.16]];
    for (let a = from; a < to - 0.01; a += CH) {
      const b = Math.min(to, a + CH), n = Math.max(1, Math.round((b - a) / 0.75)), st = (b - a) / n, path: Station[] = Array.from({ length: n + 1 }, (_, i) => route.at(a + i * st)), at = a - t.from;
      add(lit(path, at, st, sec, (u, v, s) => wall(u, v, s + t.from), 6.4, 3.2), rock, true);
      const flat = (l0: number, l1: number, y0: number, y1: number, c: [number, number, number], mat = plain) => add(lit(path, at, st, [[l0, y0], [l1, y1]], (u, _v, s) => { const k = 0.32 + 0.4 * near(s + t.from, Math.sign(u) || 1, 2.6) + day(s + t.from); return [c[0] * k, c[1] * k, c[2] * k]; }, 1, 1), mat);
      for (const side of [-1, 1]) { flat(side * (HOLE - 0.2), side * (HOLE - 0.2), 0, 0.16, [0.3, 0.24, 0.14]); flat(side * (HOLE - 0.2), side * HOLE, 0.16, 0.16, [0.62, 0.47, 0.22]); { const e = t.warm ? 1.62 : 1.12; flat(side * e, side * (e + (t.warm ? 0.11 : 0.16)), 0.022, 0.022, [1, 0.72, t.warm ? 0.36 : 0.2], stripe); } }
      const floor = lit(path, at, st, [[-HOLE + 0.2, 0.004], [0, 0.007], [HOLE - 0.2, 0.004]], (_u, _v, s) => { const k = Math.min(1, 0.2 + 0.12 * (near(s + t.from, -1, 3) + near(s + t.from, 1, 3)) + day(s + t.from) * 1.2); return [k, k, k * 0.96]; }, 1, 1), o = add(floor, shade); o.renderOrder = 6;
    }
    if (t.lining) { const a = Math.max(from, t.from + t.lining[0]), b = Math.min(to, t.from + t.lining[1]); if (b - a > 1) {
      const n = Math.ceil(b - a), st = (b - a) / n, glow = (s: number) => 1.05 + 0.9 * smooth(0, t.lining![1] - t.lining![0], s - t.lining![0]);
      add(lit(Array.from({ length: n + 1 }, (_, i) => route.at(a + i * st)), a - t.from, st, [[-HOLE + 0.21, 0], ...vault(0.21), [HOLE - 0.21, 0]], (_u, v, s) => { const k = glow(s) * (v < 1 ? 0.85 : 1); return [k * 1.05, k * 1.03, k * 0.95]; }, 9, 3), wallMat, true);
      if (t.from + t.lining[0] >= from) { const p = route.at(a), rim = new THREE.Shape([[-HOLE, 0], ...vault(), [HOLE, 0]].map(([x, y]) => new THREE.Vector2(x, y))); rim.holes.push(new THREE.Path([[-HOLE + 0.21, 0], ...vault(0.21), [HOLE - 0.21, 0]].map(([x, y]) => new THREE.Vector2(x, y)))); const g = new THREE.ShapeGeometry(rim); g.applyMatrix4(T(p.x, p.y, p.z, Math.atan2(-p.tz, p.tx) + Math.PI / 2)); add(g, new THREE.MeshBasicMaterial({ color: '#4b473c', side: THREE.DoubleSide })); }
    } }
    for (const [a, b, side, y0, y1] of t.plaster ?? []) { const s0 = Math.max(from, t.from + a), s1 = Math.min(to, t.from + b); if (s1 - s0 < 1) continue; const n = Math.ceil((s1 - s0) / 0.6), st = (s1 - s0) / n; add(lit(Array.from({ length: n + 1 }, (_, i) => route.at(s0 + i * st)), s0 - t.from, st, [[side * (HOLE - 0.02), y0], [side * (HOLE - 0.03), (y0 + y1) / 2], [side * (HOLE - 0.03), y1]], (u, v, s) => { const c = wall(u, v, s + t.from); return [c[0] * 0.9 + 0.12, c[1] * 0.8 + 0.09, c[2] * 0.6 + 0.04]; }, 6, 3), wallMat); }
    const lamps = new BeamBatch(), tray = new BeamBatch(), hold = new BeamBatch();
    for (const side of [-1, 1]) {
      for (let s = from; s < to - 0.2; s += 3) tray.add(V(s, side * (HOLE - 0.2), TRAY - 0.05), V(Math.min(to, s + 3), side * (HOLE - 0.2), TRAY - 0.05), 0.16, 0.09);
      for (let s = t.from + 1.1; s < t.to; s += 2.2) if (s > from && s < to) hold.add(V(s, side * HOLE, TRAY - 0.14), V(s, side * (HOLE - 0.34), TRAY - 0.14), 0.05, 0.04);
      for (let s = t.from + first(side) + TRAY_GAP / 2; s < t.to - 1; s += TRAY_GAP) if (s > from + 0.8 && s < to - 0.8) lamps.add(V(s - 0.75, side * (HOLE - 0.24), TRAY - 0.26), V(s + 0.75, side * (HOLE - 0.24), TRAY - 0.26), 0.08, 0.06);
    }
    group.add(lamps.build(new THREE.MeshBasicMaterial({ color: t.warm ? new THREE.Color(6, 4.2, 1.7) : new THREE.Color(5.6, 5.4, 3.2) }), false), tray.build(new THREE.MeshBasicMaterial({ color: t.warm ? '#c9a850' : '#7d6b38' }), false), hold.build(dark, false));
    // 어두운 안쪽에서 본 입구는 하얗게 날린다. 가까이 가면 걷힌다(glare 는 world.ts 가 고친다)
    for (const s of [t.from, t.to]) { if (s < 1 || s > route.length - 1) continue;
      const p = route.at(s), shape = new THREE.Shape([[-HOLE, 0], ...vault(), [HOLE, 0]].map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ShapeGeometry(shape); g.applyMatrix4(T(p.x, p.y, p.z, Math.atan2(-p.tz, p.tx) + Math.PI / 2));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.52), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 9; m.userData.at = [p.x, p.z]; glare.push(m); group.add(m); }
    portals(t, route);
  };

  for (const { t, route } of list) {
    if (t.look === 'tray') { buildTray(t, route); continue; }
    const glow = t.look === 'glow', from = Math.max(0, t.from), to = Math.min(route.length, t.to); if (to - from < 1) continue;
    // 입구에서 들어오는 바깥 빛
    const day = (s: number) => Math.exp(-Math.max(0, Math.min(s - t.from, t.to - s)) / 5.5) * 0.75;
    const lampGap = glow ? 2.6 : 8.5, near = (s: number) => { const d = Math.abs((((s - t.from) % lampGap) + lampGap) % lampGap - lampGap / 2); return Math.exp(-((d / (glow ? 0.62 : 2.4)) ** 2)); };
    const low = glow ? 1.35 : 1.75, ledge = 0.12;
    const roof = (_u: number, v: number, s: number): [number, number, number] => { const a = glow ? 0.022 + 0.05 * Math.max(0, 1 - (v - low) / 1.2) : (0.1 + 0.34 * near(s)) * (0.45 + 0.55 * smooth(SPRING - 0.8, CROWN, v)), d = day(s); return [a + d, a * (glow ? 1 : 0.95) + d, a * 0.78 + d]; };
    const wall = (_u: number, v: number, s: number): [number, number, number] => { const h = v / low, d = day(s) * 0.9; if (!glow) { const a = 0.11 + 0.17 * near(s); return [a + d, a * 0.97 + d, a * 0.8 + d]; } const a = (0.2 + 0.5 * h * h) * (0.55 + 0.75 * near(s) * h); return [a * 0.98 + d, a + d, a * 0.5 + d]; };
    const CH = 160, step = glow ? 0.65 : 1.7;
    for (let a = from; a < to - 0.01; a += CH) {
      const b = Math.min(to, a + CH), n = Math.max(1, Math.round((b - a) / step)), st = (b - a) / n, path: Station[] = Array.from({ length: n + 1 }, (_, i) => route.at(a + i * st));
      const arch: [number, number][] = [[-HOLE, low], ...vault(), [HOLE, low]];
      add(lit(path, a - t.from, st, arch, (u, v, s) => roof(u, v, s + t.from), 3.2, 3.2), vaultMat, true);
      for (const side of [-1, 1]) add(lit(path, a - t.from, st, [[side * (HOLE - ledge), 0], [side * (HOLE - ledge), low]], (u, v, s) => wall(u, v, s + t.from), 9, low), wallMat);
      // 턱 윗면과 바닥 그늘
      for (const side of [-1, 1]) add(lit(path, 0, st, [[side * (HOLE - ledge - (glow ? 0.1 : 0)), low], [side * HOLE, low + 0.02]], (_u, _v, s) => { const d = day(s + a) * 0.6 + 0.02; return [d, d, d]; }, 9, 1), plain);
      const dim = (_u: number, _v: number, s: number): [number, number, number] => { const k = Math.min(1, (glow ? 0.17 + 0.1 * near(s) : 0.13 + 0.17 * near(s)) + day(s) * 1.3); return [k, k, k * 0.97]; };
      const floor = lit(path, a - t.from, st, [[-HOLE + ledge, 0.004], [0, 0.007], [HOLE - ledge, 0.004]], (u, v, s) => dim(u, v, s + t.from), 1, 1), o = add(floor, shade); o.renderOrder = 6;
    }
    // 조명과 배관
    const lamps = new BeamBatch(), pipes = new BeamBatch(), V = (s: number, l: number, y: number) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, p.y + y, p.z); };
    for (let s = t.from + lampGap / 2; s < t.to; s += lampGap) if (s > from && s < to) { if (glow) for (const side of [-1, 1]) lamps.add(V(s - 0.11, side * (HOLE - ledge - 0.06), low - 0.05), V(s + 0.11, side * (HOLE - ledge - 0.06), low - 0.05), 0.07, 0.04); else lamps.add(V(s - 0.3, 0, CROWN - 0.34), V(s + 0.3, 0, CROWN - 0.34), 0.16, 0.08); }
    for (let s = from; s < to - 0.5; s += 6) { const e = Math.min(to, s + 6); pipes.add(V(s, 0.12, CROWN - 0.2), V(e, 0.12, CROWN - 0.2), 0.07); if (!glow) for (const side of [-1, 1]) pipes.add(V(s, side * (HOLE - ledge - 0.05), low * 0.62), V(e, side * (HOLE - ledge - 0.05), low * 0.62), 0.05); }
    group.add(lamps.build(glow ? glowLamp : lamp, false), pipes.build(dark, false));

    portals(t, route);
  }
  if (facade.length) add(merge(facade), weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true }), 1), true);
  return group;
}
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
