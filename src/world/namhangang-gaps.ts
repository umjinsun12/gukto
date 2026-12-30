import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BROOKS, GLOBES, JOAN, ROCKERY, SHORT_DECKS } from '../sections/namhangang-gaps';
import { canvasTexture } from './textures';
import { BeamBatch, box, merge, sweep, T, type Station } from './geo';
import { weathered } from './weather';

/** 흰 얼룩과 짙은 이끼 자국이 있는 잿빛 바위 */
const mottle = () => canvasTexture(256, 256, (g) => { let q = 31; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#6e6f6b'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 130; i++) { const pale = r() < 0.45, x = r() * 256, y = r() * 256, n = 8 + r() * (pale ? 34 : 40); g.fillStyle = pale ? `rgba(206,203,192,${0.1 + r() * 0.25})` : `rgba(50,52,46,${0.06 + r() * 0.16})`; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k * 0.9, d = n * (0.5 + r() * 0.6); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7); } g.fill(); } });

/** 짧은 찻길 다리의 상판과 조안철도육교 밑 옹벽. 자리와 근거는 sections/namhangang-gaps.ts */
export function gapDecks(field: TerrainField): THREE.Group | null {
  const id = field.data.def.id; if (id !== 'namhangang' && id !== 'neungnae-yangsu') return null;
  const group = new THREE.Group(), base = field.data.part?.from ?? 0, solids: THREE.BufferGeometry[] = [], steel = new BeamBatch(); let rails = 0;
  const std = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, ...more });
  let slab: THREE.Material | undefined, road: THREE.Material | undefined, line: THREE.Material | undefined;
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  for (const { p, w, mid, flare = 0 } of SHORT_DECKS) {
    if (!field.route.nearest(p[0][0], p[0][1], 140)) continue;
    // 양 끝을 1.5m 씩 땅 위로 늘여 포장의 둥근 끝을 덮는다. 높이는 그 뒤 찻길의 땅에 맞춘다
    const end = (a: number[], b: number[], d: number) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + ((a[0] - b[0]) / l) * d, a[1] + ((a[1] - b[1]) / l) * d] as const; };
    const n = p.length, a = end(p[0], p[1], 1.5), b = end(p[n - 1], p[n - 2], 1.5), ha = field.height(...end(p[0], p[1], 3)) + 0.16, hb = field.height(...end(p[n - 1], p[n - 2], 3)) + 0.16;
    const q = [a, ...p.slice(1, -1), b], cum = [0]; for (let i = 1; i < q.length; i++) cum.push(cum[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const L = cum[cum.length - 1];
    const path: Station[] = q.map(([x, z], i) => { const u = q[Math.max(0, i - 1)], v = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]); return { x, y: ha + ((hb - ha) * cum[i]) / L, z, tx: (v[0] - u[0]) / l, tz: (v[1] - u[1]) / l }; });
    const h = w / 2; slab ??= weathered(std('#b4b0a4'), 0.7); road ??= weathered(std('#6b6762'), 0.5); line ??= std('#d2d1c8');
    add(sweep(path, [[-h, 0], [h, 0], [h, -0.35], [h - 0.7, -1], [0.7 - h, -1], [-h, -0.35]], 1, true), slab);
    const up = (dy: number) => path.map((s) => ({ ...s, y: s.y + dy })); add(sweep(up(0.03), [[0.5 - h, 0], [h - 0.5, 0]]), road);
    // 왼쪽 가장자리: 넓어지는 상판은 가운데 선에서 부드럽게 벌어지는 곡선을 따로 낸다
    const N = 12, ease = (t: number) => t * t * (3 - 2 * t), curve = (off: number, k: number): Station[] => { const A = path[0], B = path[path.length - 1], at = (t: number) => { const o = off - flare * k * ease(t); return [A.x + (B.x - A.x) * t - A.tz * o, A.z + (B.z - A.z) * t + A.tx * o]; }; return Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [x, z] = at(t), a = at(Math.max(0, t - 0.02)), b = at(Math.min(1, t + 0.02)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x, y: A.y + (B.y - A.y) * t, z, tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; }); };
    const left = flare ? curve(-h, 1) : null, lift = (q: Station[], dy: number) => q.map((s) => ({ ...s, y: s.y + dy }));
    if (left) {
      const inner = curve(0.6 - h, 0), pos: number[] = [], strip = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), P = (s: Station, dy: number) => [s.x, s.y + dy, s.z];
      const mesh = (m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.splice(0), 3)); g.computeVertexNormals(); add(g, m); };
      for (let i = 0; i < N; i++) strip(P(left[i], 0.03), P(left[i + 1], 0.03), P(inner[i + 1], 0.03), P(inner[i], 0.03)); mesh(road);
      for (let i = 0; i < N; i++) { strip(P(left[i], 0.03), P(left[i + 1], 0.03), P(left[i + 1], -0.9), P(left[i], -0.9)); strip(P(left[i], -0.9), P(left[i + 1], -0.9), P(inner[i + 1], -0.9), P(inner[i], -0.9)); } mesh(slab);
    }
    if (mid) add(sweep(lift(curve(0, 1), 0.05), [[-0.06, 0], [0.06, 0]]), std('#cdb250'));
    if (w > 6) for (const v of [0.85 - h, h - 0.85]) add(sweep(left && v < 0 ? lift(curve(v, 1), 0.045) : up(0.045), [[v < 0 && left ? -0.06 : v - 0.06, 0], [v < 0 && left ? 0.06 : v + 0.06, 0]]), line);
    for (const e of [-1, 1]) {
      const bow = !!left && e < 0, rim = bow ? curve(0.2 - h, 1) : path, c = bow ? 0 : e * (h - 0.2);
      add(sweep(rim, [[c - 0.18, 0], [c - 0.18, 0.45], [c + 0.18, 0.45], [c + 0.18, 0]], 1, true), slab);
      const at = (s: Station, y: number) => new THREE.Vector3(s.x - s.tz * c, s.y + y, s.z + s.tx * c);
      for (let i = 0; i + 1 < rim.length; i++) { const A = rim[i], B = rim[i + 1], m = Math.max(1, Math.round(Math.hypot(B.x - A.x, B.z - A.z) / 2)); for (const y of [0.72, 1]) steel.add(at(A, y), at(B, y), 0.09); for (let k = 0; k <= m; k++) steel.add(at(A, 0.4).lerp(at(B, 0.4), k / m), at(A, 1.02).lerp(at(B, 1.02), k / m), 0.1); rails++; }
    }
    // 받침벽
    for (const s of [path[0], path[path.length - 1]]) { const e = s === path[0] ? 1 : -1, x = s.x + s.tx * e * 1.6, z = s.z + s.tz * e * 1.6; solids.push(box(w - 0.6, 5, 1.2, '#a9a69a', T(x, s.y - 3.4, z, Math.atan2(s.tx, s.tz)))); }
  }
  for (const { p, w, dull } of BROOKS) {
    if (!field.route.nearest(p[0][0], p[0][2], 200)) continue;
    const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal'), n = Math.round(c.getLength() / 4), path: Station[] = Array.from({ length: n + 1 }, (_, i) => { const q = c.getPointAt(i / n), t = c.getTangentAt(i / n); return { x: q.x, y: q.y, z: q.z, tx: t.x, tz: t.z }; });
    const g = sweep(path, [[-w / 2, 0], [w / 2, 0]], 1), over = { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -24 };
    if (dull) { const a = g.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j), z = a.getZ(j), s = path.reduce((m, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(m.x - x, m.z - z) ? q : m)), k = 1 + 0.14 * Math.sin(s.z * 0.33 + (x > s.x ? 2 : 0)) * Math.sin(s.x * 0.21 + 1); a.setX(j, s.x + (x - s.x) * k); a.setZ(j, s.z + (z - s.z) * k); } }
    const o = new THREE.Mesh(g, dull ? new THREE.MeshLambertMaterial({ color: dull, side: THREE.DoubleSide, ...over }) : std('#2f4246', { roughness: 0.55, ...over })); o.receiveShadow = true; group.add(o);
  }
  if (id === 'neungnae-yangsu' && field.route.length > JOAN.walls[0][0][0] - base) {
    const face = weathered(std('#aca89c'), 0.9), pos: number[] = [], uv: number[] = [], D = 0.45;
    const quad = (v: number[][], t: number[][]) => { for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(...v[j]); uv.push(...t[j]); } };
    // 받침벽과 날개벽: 윗선은 점 사이를 곧게 잇고, 밑은 땅에 묻는다
    for (const w of JOAN.walls) {
      let run = 0;
      for (let i = 0; i + 1 < w.length; i++) {
        const [a, b] = [w[i], w[i + 1]].map(([s, l, y]) => { const p = field.route.offset(s - base, l); return { x: p.x, z: p.z, y }; }), L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 2); let nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
        /* 두께는 길 반대쪽으로 */ const off = (d: number) => Math.abs(field.route.nearest((a.x + b.x) / 2 + nx * d, (a.z + b.z) / 2 + nz * d, 60)!.lateral); if (off(1) < off(-1)) { nx = -nx; nz = -nz; }
        for (let k = 0; k < n; k++) {
          const at = (t: number) => { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; return { x, z, y1: a.y + (b.y - a.y) * t, y0: Math.min(field.height(x - nx, z - nz), field.height(x, z)) - 1.2, u: run + L * t }; }, A = at(k / n), B = at((k + 1) / n);
          quad([[A.x, A.y0, A.z], [B.x, B.y0, B.z], [B.x, B.y1, B.z], [A.x, A.y1, A.z]], [[A.u, A.y0], [B.u, B.y0], [B.u, B.y1], [A.u, A.y1]]);
          quad([[A.x, A.y1, A.z], [B.x, B.y1, B.z], [B.x + nx * D, B.y1, B.z + nz * D], [A.x + nx * D, A.y1, A.z + nz * D]], [[A.u, 0], [B.u, 0], [B.u, D], [A.u, D]]);
          quad([[A.x + nx * D, A.y1, A.z + nz * D], [B.x + nx * D, B.y1, B.z + nz * D], [B.x + nx * D, B.y0, B.z + nz * D], [A.x + nx * D, A.y0, A.z + nz * D]], [[A.u, A.y1], [B.u, B.y1], [B.u, B.y0], [A.u, A.y0]]);
        }
        for (const e of [a, b]) quad([[e.x, e.y - 8, e.z], [e.x + nx * D, e.y - 8, e.z + nz * D], [e.x + nx * D, e.y, e.z + nz * D], [e.x, e.y, e.z]], [[0, e.y - 8], [D, e.y - 8], [D, e.y], [0, e.y]]);
        run += L;
      }
    }
    // 직각으로 잘린 상판 끝에서 비스듬한 받침벽까지
    for (const e of JOAN.ends) { const q = [0, 2, 4, 6].map((i) => [e[i], e[i + 1]]), low = 46.8, top = (i: number) => JOAN.y[i < 2 ? 0 : 1] + (i < 2 ? 0 : 0.08); quad(q.map(([x, z], i) => [x, top(i), z]), q.map(([x, z]) => [x, z])); quad(q.map(([x, z]) => [x, low, z]), q.map(([x, z]) => [x, z])); q.forEach((a, i) => { const b = q[(i + 1) % 4]; quad([[a[0], low, a[1]], [b[0], low, b[1]], [b[0], top((i + 1) % 4), b[1]], [a[0], top(i), a[1]]], [[0, 0], [4, 0], [4, 1], [0, 1]]); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map((v) => v / 4), 2)); g.computeVertexNormals(); add(g, face);
    // 토막 위의 아스팔트. 난간 자리 0.6m 를 남긴다
    const top: number[] = []; for (const e of JOAN.ends) { const V = (i: number, j: number, t: number) => [e[i] + (e[j] - e[i]) * t, JOAN.y[i < 4 ? 0 : 1] + (i < 4 ? 0.03 : 0.11), e[i + 1] + (e[j + 1] - e[i + 1]) * t], q = [V(0, 2, 0.06), V(0, 2, 0.94), V(4, 6, 0.06), V(4, 6, 0.94)]; for (const j of [0, 1, 2, 0, 2, 3]) top.push(...q[j]); }
    const tar = new THREE.BufferGeometry(); tar.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); tar.computeVertexNormals(); add(tar, (road ??= weathered(std('#6b6762'), 0.5)));
    // 다리에서 찻길가로 곧게 이어지는 난간벽
    const [ux, uz] = JOAN.u; for (const [x, z, len] of JOAN.parapets) add(sweep([0, 12, 20, len].map((d): Station => ({ x: x + ux * d, y: JOAN.y[d < 13 ? 0 : 1], z: z + uz * d, tx: ux, tz: uz })), [[-0.15, -3.4], [-0.15, 0.62], [0.15, 0.62], [0.15, -3.4]], 1, true), face);
  }
  // 층층이 쌓은 바위: 면이 큰 각진 덩어리를 서로 물리게 박는다
  if (id === 'namhangang' && ROCKERY[0][0] > base && field.route.length > ROCKERY[0][0] - base) add(merge(ROCKERY.map(([s, lat, w, h], i) => {
    const p = field.route.offset(s - base, lat), g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2).toNonIndexed(), a = g.attributes.position, R = (n: number) => { const q = Math.sin(n * 12.9898 + i * 78.233) * 43758.5453; return q - Math.floor(q) - 0.5; };
    // 같은 꼭짓점은 같은 만큼 움직여 면이 벌어지지 않는다. 모서리를 깎아 네모난 느낌을 던다
    for (let j = 0; j < a.count; j++) { const x = a.getX(j), y = a.getY(j), z = a.getZ(j), n = x * 7 + y * 31 + z * 113, c = 1 - 0.13 * (Math.abs(x) + Math.abs(y) + Math.abs(z) > 1.2 ? 1.6 : Math.abs(x) + Math.abs(y) + Math.abs(z) > 0.8 ? 0.5 : 0); a.setXYZ(j, x * c + R(n) * 0.2, y * c + R(n + 1.7) * 0.2, z * c + R(n + 3.1) * 0.2); }
    g.applyMatrix4(T(p.x, field.height(p.x, p.z) + h * 0.3, p.z, Math.atan2(p.tx, p.tz) + R(5) * 0.5, R(6) * 0.24, R(7) * 0.24, 0.95 + R(8) * 0.3 - 0.25, h * 1.25, w)); g.computeVertexNormals();
    const c = new THREE.Color(['#b4b4ae', '#c9c8c1', '#a3a49f', '#d6d4cb'][(i * 7) % 4]); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: a.count }, () => [c.r, c.g, c.b]).flat(), 3)); return g;
  })), weathered(std('#ffffff', { vertexColors: true, map: mottle() }), 0.6));
  // 둥근 떨기의 속: 잎(namhangang-leaves.ts) 사이로 뒤가 비치지 않게 한다
  if (id === 'namhangang' && GLOBES[0][0] > base && field.route.length > GLOBES[0][0] - base) add(merge(GLOBES.map(([s, lat, r]) => { const p = field.route.offset(s - base, lat); return new THREE.IcosahedronGeometry(r * 0.76, 1).translate(p.x, field.height(p.x, p.z) + 0.3 + r * 0.55, p.z); })), std('#1d2c14'));
  if (solids.length) add(merge(solids), weathered(std('#ffffff', { vertexColors: true }), 0.7)); if (rails) group.add(steel.build(std('#c9cccb', { roughness: 0.6 })));
  return group.children.length ? group : null;
}
