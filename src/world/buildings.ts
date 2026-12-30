import * as THREE from 'three';
import { rng } from '../core/math';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import type { BuildingData } from '../sections/types';
import { merge } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 한강 17~20번에서 물 건너로 보이는 덕은지구 쪽 건물의 옅은 회색 */
const FAR_GREY = ['#d3d6d7', '#c9cdcf', '#dadcdb', '#c2c7ca'];
const WALLS = ['#cfc7b6', '#bfb29c', '#d3ccbd', '#a8937c', '#b9b8b0', '#94664f', '#8d5b47', '#c2b79f'];
const ROOFS = ['#3d5468', '#7d4436', '#46604f', '#55534f', '#6b4035', '#4a545c', '#5f5d58'];

/** 층수 정보가 없으면 면적과 용도로 어림한다 */
export function guessLevels(b: BuildingData, area: number) {
  if (b.l) return b.l;
  if (b.k === 'apartments') return area > 350 ? 12 : 4;
  if (b.k === 'school' || b.k === 'dormitory') return 4;
  if (b.k === 'train_station' || b.k === 'transportation' || b.k === 'roof') return 1;
  return area > 900 ? 3 : area > 260 ? 2 : 1;
}

type Look = 'house' | 'block' | 'flat' | 'far';
/** 창 네 칸 × 두 층을 한 장에 그린다. 칸마다 커튼과 비침이 다르다 */
const facade = (look: Look) => canvasTexture(1024, 512, (g) => {
  const r = rng({ house: 5, block: 6, flat: 7, far: 8 }[look]); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512);
  // 길에서 흐리게만 보이는 먼 아파트: 옅은 회색 창과 층 줄
  if (look === 'far') { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256, v = 172 + r() * 26; g.fillStyle = i === 2 ? '#e2e3e2' : '#f1f1ef'; g.fillRect(x, y, 256, 256); g.fillStyle = `rgb(${v - 6},${v},${v + 4})`; if (i === 2) g.fillRect(x + 84, y + 60, 88, 104); else g.fillRect(x + 22, y + 58, 212, 118); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, y + 244, 256, 12); } return; }
  if (look === 'house') { g.globalAlpha = 0.1; g.fillStyle = '#000'; for (let y = 0; y < 512; y += 8) for (let x = -12; x < 1024; x += 24) if (r() < 0.6) g.fillRect(x + (y % 16 ? 12 : 0), y, 22.5, 6.5); g.globalAlpha = 1; }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const x = i * 256, y = j * 256; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip();
    const [w, h, top] = look === 'flat' ? [208, 138, 44] : look === 'block' ? [196, 128, 50] : [r() < 0.35 ? 76 : 138, r() < 0.3 ? 78 : 112, 58], x0 = x + (256 - w) / 2, y0 = y + top;
    if (look === 'house' && r() < 0.18) { g.restore(); continue; }
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x0 - 5, y0 - 7, w + 10, h + 12);
    g.fillStyle = look === 'flat' ? '#a9aeb0' : '#7c8083'; g.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
    const n = w > 100 ? 2 : 1; for (let k = 0; k < n; k++) {
      const a = x0 + (k * w) / n + 3, c = w / n - 6, lg = g.createLinearGradient(a, y0, a + c * 0.6, y0 + h); lg.addColorStop(0, '#59666d'); lg.addColorStop(0.5, '#2c353b'); lg.addColorStop(1, '#1d2327'); g.fillStyle = lg; g.fillRect(a, y0, c, h);
      if (r() < 0.5) { g.fillStyle = `rgba(${190 + r() * 40},${185 + r() * 30},${165 + r() * 30},.5)`; g.fillRect(a, y0, c * (0.35 + r() * 0.65), h * (0.5 + r() * 0.5)); }
    }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0 - 8, y0 + h + 3, w + 16, 5); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x0 - 8, y0 + h + 8, w + 16, 5);
    if (look === 'flat') { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x, y + 214, 256, 34); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y + 248, 256, 4); }
    if (look === 'block') { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 246, 256, 4); }
    g.restore();
  }
}, true);

export async function buildBuildings(pace: Pace, field: TerrainField, skip: { x: number; z: number; r: number }[]) {
  const group = new THREE.Group();
  const cells = new Map<string, THREE.BufferGeometry[]>(), add = (k: string, g: THREE.BufferGeometry) => { const c = cells.get(k); if (c) c.push(g); else cells.set(k, [g]); };
  const spots = (field.data.def.levels ?? []).map(([s, l, n]) => { const p = field.route.offset(s, l); return { x: p.x, z: p.z, n }; }), low = (x: number, z: number) => spots.find((q) => Math.hypot(q.x - x, q.z - z) < 12)?.n;
  const west = !!field.data.def.hangang && (field.data.part?.from ?? 1e9) < 7200, opposite = (x: number, z: number) => { if (!west) return false; const q = field.route.nearest(x, z, 4000); return !q || (q.d > 400 && q.lateral < 0); };
  const pale = !!field.data.def.paleWalls;
  const make = (b: BuildingData, bi: number) => {
    if (b.k === 'model') return; // 블렌더 모형이 대신 선다(core/house-sites.ts)
    const r = rng(bi * 7919 + 3), pts: THREE.Vector2[] = [];
    for (let i = 0; i < b.p.length; i += 2) pts.push(new THREE.Vector2(b.p[i], b.p[i + 1]));
    if (pts.length < 3) return;
    const area = THREE.ShapeUtils.area(pts);
    if (area > 0) pts.reverse();
    const A = Math.abs(area), n = pts.length;
    const cx = pts.reduce((s, p) => s + p.x, 0) / n, cz = pts.reduce((s, p) => s + p.y, 0) / n;
    if (A < 12 || skip.some((s) => Math.hypot(s.x - cx, s.z - cz) < s.r) || (field.route.nearest(cx, cz, 9)?.d ?? 99) < 8) return;
    if (field.data.def.vinyl && b.k === 'greenhouse') return; // world/vinyl.ts 가 세운다
    const gs = pts.map((p) => field.height(p.x, p.y)), base = Math.min(...gs) - 0.5, floor = Math.max(...gs);
    const known = field.data.def.buildingLooks?.find((q) => Math.hypot(q.at[0] - cx, q.at[1] - cz) < 6), lv = known?.l ?? low(cx, cz) ?? guessLevels(b, A), top = floor + lv * 3 + 0.4;
    const shed = !!field.data.def.sheds && (b.k === 'industrial' || b.k === 'warehouse' || (b.k === 'yes' && A > 1500));
    const pos: number[] = [], uv: number[] = [], shift = Math.floor(r() * 4);
    const quad = (p: THREE.Vector2, q: THREE.Vector2, y0: number, y1: number, blank: boolean) => {
      const L = p.distanceTo(q), k = blank ? 0 : Math.max(1, Math.round(L / 3.2)), v0 = (y0 - floor) / 3, v1 = (y1 - floor) / 3;
      const P = [[p.x, y0, p.y, 0, v0], [q.x, y0, q.y, k, v0], [q.x, y1, q.y, k, v1], [p.x, y0, p.y, 0, v0], [q.x, y1, q.y, k, v1], [p.x, y1, p.y, 0, v1]];
      for (const [x, y, z, u, v] of P) { pos.push(x, y, z); uv.push(blank ? 0.004 : (u + shift) / 4, blank ? 0.01 : v / 2); }
    };
    for (let i = 0; i < n; i++) { quad(pts[i], pts[(i + 1) % n], base, floor, true); quad(pts[i], pts[(i + 1) % n], floor, top, shed); }
    const wall = new THREE.BufferGeometry();
    wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wall.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));

    // 골판 벽 창고: 창 없는 회백색 벽과 처마 밑 색띠(지점 6, 7, 9)
    if (shed) { const key = `${Math.floor(cx / 700)}|${Math.floor(cz / 700)}`, y0 = Math.max(floor + 3.4, top - 1.5), band: number[] = []; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], L = p.distanceTo(q) || 1, ox = ((p.y - q.y) / L) * 0.06, oz = ((q.x - p.x) / L) * 0.06; for (const e of [1, -1]) band.push(...[[p, y0], [q, y0], [q, top], [p, y0], [q, top], [p, top]].flatMap(([v, y]) => [(v as THREE.Vector2).x + ox * e, y as number, (v as THREE.Vector2).y + oz * e])); } const g = new THREE.BufferGeometry(), k = new THREE.Color(['#d79a1e', '#4d6f8c', '#8c9599', '#5b6266', '#4f7f8a'][Math.floor(r() * 5)]), m = band.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(band, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: m }, () => [k.r, k.g, k.b]).flat(), 3)); g.computeVertexNormals(); add(`metal|${key}`, g); wall.deleteAttribute('uv'); }
    const roof: number[] = [], hip = !shed && A < 420 && n <= 8 && !b.k.startsWith('apartments');
    const c = new THREE.Vector2(cx, cz), size = Math.sqrt(A);
    const ring = (k: number, y: number) => pts.map((p) => { const q = p.clone().sub(c); const l = q.length() || 1; return [c.x + (q.x / l) * Math.max(0, l + k), y, c.y + (q.y / l) * Math.max(0, l + k)]; });
    const outer = ring(hip ? 0.55 : 0, top), inner = ring(hip ? -size * 0.42 : -0.35, hip ? top + size * 0.17 : top + 0.7);
    const strip = (a: number[][], d: number[][]) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; roof.push(...a[i], ...a[j], ...d[j], ...a[i], ...d[j], ...d[i]); } };
    if (hip) strip(outer, inner);
    else strip(outer, ring(0, top + 0.9));
    const cap = hip ? inner : ring(0, top + 0.6);
    for (const t of THREE.ShapeUtils.triangulateShape(cap.map((p) => new THREE.Vector2(p[0], p[2])), [])) {
      const [i, j, k] = t;
      const o = (cap[j][0] - cap[i][0]) * (cap[k][2] - cap[i][2]) - (cap[j][2] - cap[i][2]) * (cap[k][0] - cap[i][0]);
      roof.push(...cap[i], ...(o > 0 ? [...cap[k], ...cap[j]] : [...cap[j], ...cap[k]]));
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(roof, 3));
    const paint = (g: THREE.BufferGeometry, col: string, jitter: number) => {
      const k = new THREE.Color(col).multiplyScalar(1 - jitter + r() * jitter * 2), m = g.attributes.position.count, a = new Float32Array(m * 3);
      for (let i = 0; i < m; i++) a.set([k.r, k.g, k.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      g.computeVertexNormals();
    };
    paint(wall, known ? known.c : shed ? ['#b9bfc1', '#a9b0b3', '#c6c7c3', '#9fa8ad'][Math.floor(r() * 4)] : b.k === 'apartments-far' ? '#dcdedd' : b.k === 'apartments' ? (pale || opposite(cx, cz) ? '#d0d4d6' : '#c9c4b8') : pale || opposite(cx, cz) ? FAR_GREY[Math.floor(r() * FAR_GREY.length)] : WALLS[Math.floor(r() * WALLS.length)], 0.06);
    paint(rg, known?.roof ?? (hip ? ROOFS[Math.floor(r() * ROOFS.length)] : '#a9a79f'), 0.1);
    const key = `${Math.floor(cx / 700)}|${Math.floor(cz / 700)}`; add(`${shed ? 'metal' : b.k === 'apartments' ? 'flat' : b.k === 'apartments-far' ? 'far' : hip ? 'house' : 'block'}|${key}`, wall); add(`${hip ? 'metal' : 'slab'}|${key}`, rg);
  };
  for (const [i, b] of field.data.vector.buildings.entries()) { if (pace.due) await pace.rest(); make(b, i); }
  const M = (p: THREE.MeshStandardMaterialParameters, k: number, ribs = 0) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true, side: THREE.DoubleSide, ...p }), k, ribs);
  const mats: Record<string, THREE.Material> = { house: M({ map: facade('house') }, 1), block: M({ map: facade('block') }, 1), flat: M({ map: facade('flat') }, 0.6), far: M({ map: facade('far') }, 0.3), metal: M({ roughness: 0.62 }, 0.9, 0.42), slab: M({}, 1) };
  for (const [k, list] of cells) { const m = new THREE.Mesh(merge(list), mats[k.split('|')[0]]); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}

/** 건물 충돌: 자전거가 벽을 통과하지 않게 바깥으로 민다 */
export function buildingObstacle(field: TerrainField) {
  const cell = 40, grid = new Map<string, number[][]>();
  for (const b of field.data.vector.buildings) {
    const xs = b.p.filter((_, i) => i % 2 === 0), zs = b.p.filter((_, i) => i % 2 === 1);
    for (let i = Math.floor((Math.min(...xs) - 1) / cell); i <= Math.floor((Math.max(...xs) + 1) / cell); i++)
      for (let j = Math.floor((Math.min(...zs) - 1) / cell); j <= Math.floor((Math.max(...zs) + 1) / cell); j++) {
        const k = `${i}|${j}`; grid.set(k, [...(grid.get(k) ?? []), b.p]);
      }
  }
  return (x: number, z: number) => {
    for (const p of grid.get(`${Math.floor(x / cell)}|${Math.floor(z / cell)}`) ?? []) {
      let inside = false, best = Infinity, nx = 0, nz = 0;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1];
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
        const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez);
        if (d < best) { best = d; nx = ex / (d || 1); nz = ez / (d || 1); }
      }
      if (inside) return { nx: -nx, nz: -nz, depth: best + 0.8 };
      if (best < 0.8) return { nx, nz, depth: 0.8 - best };
    }
    return (field.site ?? field.pass)?.solid(x, z) ?? null;
  };
}
