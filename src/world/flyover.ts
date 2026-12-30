import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { FlyoverDef } from '../sections/types';
import { BeamBatch, box, cyl, merge, resample, sweep, T, type Station } from './geo';
import { chains, pairs } from './viaducts';
import { weathered } from './weather';

type P2 = [number, number];
const line = (t: P2[], v: number) => { if (v <= t[0][0]) return t[0][1]; let k = 1; while (k < t.length - 1 && t[k][0] < v) k++; const [a, p] = t[k - 1], [b, q] = t[k]; return p + (q - p) * Math.min(1, Math.max(0, (v - a) / (b - a || 1))); };

/** 여러 이름의 토막으로 나뉘어 적힌 고가 나들목: 청록색 강상자 두 줄 위의 콘크리트 상판, 콘크리트 교각, 가로등. 높이는 구간 자료의 표를 따른다 */
export function buildFlyover(field: TerrainField, def: FlyoverDef) {
  const group = new THREE.Group(), spans = field.data.vector.roads.filter((r) => r.b), water = field.water;
  const main = chains(spans.filter((r) => (def.only ? def.only.includes(r.n) && r.k !== 'footway' : r.n.startsWith(def.name))).map((r) => pairs(r.p)));
  if (!main.length) return group;
  const slab: THREE.BufferGeometry[] = [], steel: THREE.BufferGeometry[] = [], top: THREE.BufferGeometry[] = [], under: THREE.BufferGeometry[] = [], solid: THREE.BufferGeometry[] = [], zinc = new BeamBatch(), white = new BeamBatch();
  const lay = (path: Station[], w: number, deep: number, lampSide: number, fence = false) => {
    const h = w / 2, shift = (s: P2[], u: number) => s.map(([a, b]) => [a + u, b] as P2), end = path.length - 1;
    // 가장자리는 얇은 콘크리트 턱과 방호벽, 밑은 안으로 물러난 청록 강상자 둘
    slab.push(sweep(path, [[-h, 0.95], [-h, -0.45], [-h + 1.5, -0.7], [h - 1.5, -0.7], [h, -0.45], [h, 0.95], [h - 0.3, 0.95], [h - 0.35, 0.02], [-h + 0.35, 0.02], [-h + 0.3, 0.95]], 1, true));
    top.push(sweep(path.map((p) => ({ ...p, y: p.y + 0.06 })), [[-h + 0.4, 0], [h - 0.4, 0]]));
    const girder = Math.min(3, w * 0.27), at = h - 1.5 - girder / 2; for (const e of [-1, 1]) steel.push(sweep(path, shift([[-girder / 2, -0.68], [-girder / 2, -0.7 - deep], [girder / 2, -0.7 - deep], [girder / 2, -0.68]], e * at), 1, true));
    under.push(sweep(path, [[at - girder / 2, -1.5], [girder / 2 - at, -1.5]]));
    const on = (i: number, l: number, dy: number) => { const p = path[Math.max(0, Math.min(end, i))]; return new THREE.Vector3(p.x - p.tz * l, p.y + dy, p.z + p.tx * l); };
    // 교각: 둥근 기둥 하나와 넓은 머리. 자전거길과 찻길 위는 건너뛴다
    for (let i = 3; i < end - 1; i += 6) for (const j of [i, i + 1, i - 1, i + 2]) {
      const p = path[Math.min(end, j)]; if (field.route.nearest(p.x, p.z, 7) || field.roads.nearestWay(p.x, p.z, 3)) continue;
      const foot = Math.min(field.natural(p.x, p.z), field.height(p.x, p.z)) - 2, head = p.y - 0.75 - deep, ry = Math.atan2(p.tx, p.tz); if (head - foot < 6) break;
      solid.push(cyl(w > 10 ? 1.25 : 1, w > 10 ? 1.25 : 1, head - 1.6 - foot, 14, '#b3afa3', T(p.x, (head - 1.6 + foot) / 2, p.z)), box(w * 0.72, 0.9, 2.5, '#bab6aa', T(p.x, head - 0.5, p.z, ry)), box(w * 0.46, 0.9, 2.4, '#aeaa9e', T(p.x, head - 1.35, p.z, ry))); break;
    }
    for (let i = 2; i < end; i += 5) { const l = lampSide * (h - 0.15); zinc.add(on(i, l, 0.9), on(i, l, 9.6), 0.15); zinc.add(on(i, l, 9.5), on(i, l - lampSide * 1.9, 10), 0.09); zinc.add(on(i, l - lampSide * 1.7, 10), on(i, l - lampSide * 2.6, 10.05), 0.26, 0.1); }
    // 가는 난간. fence 는 뱃길 쪽 구간의 흰 세로살 난간
    for (const e of [-1, 1]) for (let i = 0; i < end; i++) { const l = e * (h - 0.15), tall = fence && path[i].z < def.fence && path[i].z > 640; if (tall) { const R = def.rail ?? 1.4; for (const y of [1.15, 0.95 + R]) white.add(on(i, l, y), on(i + 1, l, y), 0.08); for (let k = 0; k < 10; k++) { const t = k / 10, q = on(i, l, 0.95).lerp(on(i + 1, l, 0.95), t), r = q.clone(); r.y += R; white.add(q, r, 0.07); } } else { zinc.add(on(i, l, 1.35), on(i + 1, l, 1.35), 0.06); zinc.add(on(i, l, 0.95), on(i, l, 1.35), 0.06); zinc.add(on(i, l, 0.95).lerp(on(i + 1, l, 0.95), 0.5), on(i, l, 1.35).lerp(on(i + 1, l, 1.35), 0.5), 0.06); } }
  };
  const mid = main.flatMap((c) => c), side = (p: Station) => Math.sign(mid.reduce((m, q) => m + ((q[0] - p.x) * -p.tz + (q[1] - p.z) * p.tx) * (Math.hypot(q[0] - p.x, q[1] - p.z) < 60 ? 1 : 0), 0)) || 1;
  if (def.only) {
    // 두 줄로 나란한 찻길 고가. 끝에서는 가파른 풀 흙둑이 되어 땅으로 내려온다
    const own = (p: Station, all: P2[][]) => Math.sign(all.flat().reduce((m, q) => m + ((q[0] - p.x) * -p.tz + (q[1] - p.z) * p.tx) * (Math.hypot(q[0] - p.x, q[1] - p.z) < 40 ? 1 : 0), 0)) || 1;
    const grade = def.bank ? chains(field.data.vector.roads.filter((r) => !r.b && r.n === def.bank).map((r) => pairs(r.p))) : [], sod: THREE.BufferGeometry[] = [];
    const go = (list: P2[][], bank: boolean) => { for (const c of list) {
      const raw = resample(c, 8), e = own(raw[raw.length >> 1], list), path = raw.map((p) => ({ ...p, x: p.x + p.tz * e * (def.out ?? 0), z: p.z - p.tx * e * (def.out ?? 0), y: water + line(def.deck, p.z) })); if (!bank) { lay(path, def.w, 1.5, -e, true); continue; }
      const h = def.w / 2, part = path.filter((p) => p.y > field.natural(p.x, p.z) + 0.6); if (part.length < 2) continue;
      top.push(sweep(part.map((p) => ({ ...p, y: p.y + 0.06 })), [[-h + 0.4, 0], [h - 0.4, 0]])); sod.push(sweep(part, [[-h - 5, -14], [-h, 0], [h, 0], [h + 5, -14]]));
    } };
    go(main, false); go(grade, true); for (const g of sod) { const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, color: '#4f5b2c', side: THREE.DoubleSide })); o.receiveShadow = true; group.add(o); }
  } else for (const c of main) { const path = resample(c, 8); for (const p of path) p.y = water + line(def.deck, p.z); lay(path, def.w, 2.3, -side(path[path.length >> 1]), true); }
  // 진출입로: 두 끝의 높이를 이름표 대신 끝점의 자리로 찾는다
  const links = chains(spans.filter((r) => !def.only && r.k === 'motorway_link').map((r) => pairs(r.p)));
  for (const c of links) {
    const path = resample(c, 8), a = path[0], b = path[path.length - 1], knots = def.ramps.map(([x, z, h]) => ({ i: path.reduce((m, p, k) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(path[m].x - x, path[m].z - z) ? k : m), 0), x, z, h })).filter((q) => Math.hypot(path[q.i].x - q.x, path[q.i].z - q.z) < 9).sort((p, q) => p.i - q.i);
    if (knots.length < 2 || !a || !b) continue; const t = knots.map((q) => [q.i, q.h] as P2); path.forEach((p, i) => { p.y = water + line(t, i); });
    for (let k = 0; k < 4; k++) { const y = path.map((p) => p.y); for (let i = 1; i < path.length - 1; i++) path[i].y = (y[i - 1] + y[i] + y[i + 1]) / 3; }
    lay(path, def.ramp, 1.9, 1);
  }
  const put = (g: THREE.BufferGeometry[], m: THREE.Material, cast = true) => { if (!g.length) return; for (const q of g) { const o = new THREE.Mesh(q, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); } };
  const mat = (color: string, roughness = 0.88) => weathered(new THREE.MeshStandardMaterial({ roughness, metalness: 0, color }));
  put(slab, mat('#aaa79a')); put(steel, mat(def.color, 0.6)); put(top, mat('#5f6062', 0.9), false); put(under, new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, color: '#2e3a38', side: THREE.DoubleSide }), false);
  if (solid.length) put([merge(solid)], new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, vertexColors: true }));
  for (const o of [zinc.build(new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.3, color: '#a9afaf' })), white.build(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#e4e6e4' }))]) { o.traverse((q) => { q.castShadow = false; }); group.add(o); }
  return group;
}
