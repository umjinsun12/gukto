import * as THREE from 'three';
import { rng } from '../core/math';
import { HALF, type RouteHit } from '../core/route';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, gable, merge, T, tint } from './geo';
import type { GroundTextures } from './terrain';
import { sideLook } from './asphalt';
import { pavingMaterial } from './trail';
import { weathered } from './weather';

/** 길가 시설. 화장실·정자·자전거 거치대·볼라드·신호등·버스 정류장·CCTV·주차장의 자리는 OSM을 따랐고 모양은 흔한 꼴로 만들었다.
 *  전봇대와 가드레일은 자료가 없어 도로를 따라 추정해 세운 것이다. */
export async function buildRoadside(pace: Pace, field: TerrainField, ground: GroundTextures, noise: THREE.Texture, bare: (h: RouteHit) => number = () => 0) {
  const sheds = (field.data.def.wayside ?? []).filter((w) => w.kind === 'prop' && w.type === 'pergola');
  const group = new THREE.Group(), route = field.route, v = field.data.vector, r = rng(411);
  const cells = new Map<string, THREE.BufferGeometry[]>(), beams = new Map<string, BeamBatch>();
  const cell = (x: number, z: number) => `${Math.floor(x / 500)}|${Math.floor(z / 500)}`;
  const put = (x: number, z: number, list: THREE.BufferGeometry[]) => { const k = cell(x, z); cells.set(k, [...(cells.get(k) ?? []), ...list]); };
  const beam = (x: number, z: number, m: 'steel' | 'wire') => { const k = `${cell(x, z)}|${m}`; let b = beams.get(k); if (!b) beams.set(k, (b = new BeamBatch())); return b; };
  const place = (x: number, z: number, y: number, ry: number, list: THREE.BufferGeometry[]) => { const m = T(x, y, z, ry); put(x, z, list.map((g) => g.applyMatrix4(m))); };

  for (const [kind, x, z] of v.spots ?? []) {
    if (pace.due) await pace.rest();
    const h = route.nearest(x, z, 120); if (!h) continue;
    // 참고 자료대로 따로 세운 신호등이 대신한다
    if (kind === 'signal' && field.data.def.works?.some((w) => w.type === 'place' && w.look === 'yudo' && Math.abs(h.s - w.from) < 70)) continue;
    // 44번 양수역 앞: 정류장은 길 건너에 있고 이쪽에는 관광 안내판만 있다
    if (kind === 'bus' && field.data.def.wayside?.some((w) => w.kind === 'prop' && w.type === 'kiosk' && Math.abs(w.s - h.s) < 16)) continue;
    const p = route.at(h.s), away = Math.max(h.d, 0.01), q = { x, z };
    // 길에 너무 붙은 점은 길가로 민다. 볼라드만 길 가운데에 둔다
    const least = { toilet: 7.5, gazebo: 5.4, table: 4.5, rack: 3.4, cctv: 3, bus: 3.2, signal: 2.8 }[kind] ?? 0, side = Math.sign(h.lateral) || 1, edge = route.edge(h.s), room = least + (least ? (side > 0 ? edge[1] : -edge[0]) - HALF : 0);
    if (kind === 'toilet' && field.pads.some((p) => p.hard && Math.hypot(p.x - x, p.z - z) < p.r)) continue; // 2026년 사진에서 역 앞마당은 비어 있다
    if (away < room) { const o = route.offset(h.s, side * room); q.x = o.x; q.z = o.z; }
    if (h.bridge && kind !== 'bollard' && away < 12) continue;
    if (kind === 'gazebo' && field.data.def.noGazebo?.some(([a, b]) => h.s > a && h.s < b)) continue; // 참고 자료에 보이지 않는 정자
    if (kind === 'bollard' && field.data.def.noBollard?.some(([a, b]) => h.s > a && h.s < b)) continue;
    if (kind === 'gazebo' && sheds.some((w) => w.kind === 'prop' && Math.abs(w.s - h.s) < 40)) continue; // 참고 자료로 모양과 자리를 확인한 그늘막이 대신한다
    if (kind === 'gazebo' && field.data.def.noForest?.some(([a, b, m, n]) => h.s > a && h.s < b && h.lateral > m && h.lateral < n)) continue; // 최근 참고 자료에 없는 정자
    if (kind === 'bus' && bare({ ...h, lateral: side * away }) > 1) continue; // 낱낱이 만든 정류장이 대신하는 구간
    if (kind === 'rack' && bare({ ...h, lateral: side * away })) continue;
    // 건물 윤곽이 따로 있는 화장실은 건물 쪽에서 그린다
    if (kind === 'toilet' && v.buildings.some((b) => { for (let i = 0; i < b.p.length; i += 2) if (Math.hypot(b.p[i] - x, b.p[i + 1] - z) < 9) return true; return false; })) continue;
    const y = field.height(q.x, q.z), face = Math.atan2(p.tz * side, -p.tx * side), along = Math.atan2(p.tx, p.tz); // face: +z 가 길을 본다
    if (y < field.water + 0.3) continue;
    if (kind === 'bollard') { for (const e of [-1.55, 0, 1.55, 3.05]) { const o = route.offset(h.s, e); place(o.x, o.z, o.y, 0, [cyl(0.07, 0.07, 0.85, 12, '#c9762e', T(0, 0.42, 0)), cyl(0.073, 0.073, 0.12, 12, '#e8e4d8', T(0, 0.66, 0)), cyl(0.12, 0.13, 0.05, 12, '#55585a', T(0, 0.02, 0))]); } }
    else if (kind === 'toilet') place(q.x, q.z, y, face, [box(7.4, 0.25, 4.6, '#9c988d', T(0, 0.05, 0)), box(6.4, 2.7, 3.6, '#a58a6d', T(0, 1.5, 0)), box(6.5, 0.7, 3.7, '#6f675d', T(0, 0.5, 0)), gable(4.8, 7.4, 1.15, '#4c5257', T(0, 2.85, 0, Math.PI / 2)), box(7.5, 0.16, 0.14, '#3c4145', T(0, 2.86, 2.4)), box(0.95, 2.05, 0.08, '#3d4a50', T(-2, 1.25, 1.82)), box(0.95, 2.05, 0.08, '#3d4a50', T(2, 1.25, 1.82)), box(1.5, 0.5, 0.06, '#7e8f96', T(0, 2.2, 1.83))].map((g) => g.scale(0.8, 0.9, 0.75)));
    else if (kind === 'gazebo') {
      const g = [box(4.2, 0.36, 4.2, '#7a5f45', T(0, 0.2, 0)), cyl(0.05, 3.5, 1.35, 4, '#4f4a45', T(0, 3.35, 0, Math.PI / 4)), box(4.6, 0.14, 4.6, '#6b5039', T(0, 2.7, 0))];
      for (const a of [-1.8, 1.8]) for (const b of [-1.8, 1.8]) g.push(box(0.17, 2.5, 0.17, '#6b5039', T(a, 1.5, b)));
      for (const [a, b, w, d] of [[-1.8, 0, 0.07, 3.6], [1.8, 0, 0.07, 3.6], [0, -1.8, 3.6, 0.07]]) g.push(box(w, 0.08, d, '#7d6147', T(a, 0.92, b)), box(w, 0.06, d, '#7d6147', T(a, 0.66, b)));
      place(q.x, q.z, y, face, g);
    } else if (kind === 'table') place(q.x, q.z, y, along, [box(0.8, 0.07, 1.8, '#8b6c4c', T(0, 0.74, 0)), box(0.3, 0.06, 1.8, '#8b6c4c', T(-0.75, 0.45, 0)), box(0.3, 0.06, 1.8, '#8b6c4c', T(0.75, 0.45, 0)), box(1.6, 0.08, 0.1, '#6d543c', T(0, 0.38, -0.6)), box(1.6, 0.08, 0.1, '#6d543c', T(0, 0.38, 0.6)), box(0.1, 0.74, 0.1, '#6d543c', T(0, 0.37, -0.6)), box(0.1, 0.74, 0.1, '#6d543c', T(0, 0.37, 0.6))]);
    else if (kind === 'rack') { const g: THREE.BufferGeometry[] = [box(1.9, 0.08, 8, '#8f8b80', T(0, 0.02, 0))]; for (let i = -4; i <= 4; i++) g.push(tint(new THREE.TorusGeometry(0.4, 0.028, 6, 16, Math.PI), '#9aa1a4', T(0, 0.35, i * 0.85)), box(0.055, 0.36, 0.055, '#9aa1a4', T(-0.4, 0.18, i * 0.85)), box(0.055, 0.36, 0.055, '#9aa1a4', T(0.4, 0.18, i * 0.85))); place(q.x, q.z, y, along, g); }
    else if (kind === 'cctv') place(q.x, q.z, y, face, [cyl(0.07, 0.1, 5.2, 10, '#c3c7c8', T(0, 2.6, 0)), box(0.08, 0.08, 1.2, '#c3c7c8', T(0, 5, 0.55)), box(0.16, 0.16, 0.36, '#e2e4e3', T(0, 4.86, 1.05)), box(0.4, 0.55, 0.24, '#d5d8d7', T(0, 1.5, -0.18))]);
    else if (kind === 'signal') place(q.x, q.z, y, along, [cyl(0.09, 0.13, 6.2, 10, '#8d9294', T(0, 3.1, 0)), cyl(0.05, 0.07, 4, 8, '#8d9294', T(-side * 2, 6, 0, 0, 0, Math.PI / 2)), box(1.25, 0.42, 0.24, '#dca51c', T(-side * 3.4, 5.9, 0)), cyl(0.13, 0.13, 0.26, 12, '#7b1f1a', T(-side * 3.4 - 0.38, 5.9, 0, 0, Math.PI / 2)), cyl(0.13, 0.13, 0.26, 12, '#6d5a1e', T(-side * 3.4, 5.9, 0, 0, Math.PI / 2)), cyl(0.13, 0.13, 0.26, 12, '#2fae78', T(-side * 3.4 + 0.38, 5.9, 0, 0, Math.PI / 2))]);
    else if (kind === 'bus') {
      const w = field.roads.nearestWay(q.x, q.z, 14); // 가까운 도로를 보게 한다
      let ry = face; if (w) { let b = 1e9; for (let a = 0; a < 6.28; a += 0.2) { const d = field.roads.nearestWay(q.x + Math.sin(a) * 2, q.z + Math.cos(a) * 2, 20)?.d ?? 99; if (d < b) { b = d; ry = a; } } const need = field.roads.ways[w.id].half + 1.6 - w.d; if (need > 0) { q.x -= Math.sin(ry) * need; q.z -= Math.cos(ry) * need; } }
      if ((route.nearest(q.x, q.z, 8)?.d ?? 99) < 4) continue;
      const g = [box(3.6, 0.14, 1.7, '#938f84', T(0, 0.05, 0)), box(3.5, 0.1, 1.6, '#5a6268', T(0, 2.5, 0)), box(1.9, 0.07, 0.4, '#83664a', T(0, 0.5, -0.45)), cyl(0.04, 0.04, 2.7, 8, '#b9bdbd', T(2.4, 1.35, 0.5)), box(0.45, 0.6, 0.05, '#2f62a0', T(2.4, 2.5, 0.5))];
      for (const a of [-1.65, 1.65]) for (const b of [-0.7, 0.7]) g.push(box(0.08, 2.4, 0.08, '#6a7378', T(a, 1.25, b)));
      for (const e of [0.9, 1.7]) g.push(box(3.3, 0.05, 0.05, '#6a7378', T(0, e, -0.7))); g.push(box(3.3, 0.9, 0.02, '#7f979d', T(0, 1.35, -0.72)));
      place(q.x, q.z, field.height(q.x, q.z), ry, g);
    }
  }

  // --- 자전거길 가로등: 짙은 회색 기둥과 왼쪽 자리는 참고 자료, 간격은 8.45km 에 273본인 평균 31m ---
  for (let s = 22; s < (field.data.def.fences?.border ?? 0) - 10; s += 31) {
    const q = route.offset(s, -2.3), w = field.roads.nearestWay(q.x, q.z, 10); if (route.isBridge(s) || (w && w.d < field.roads.ways[w.id].half + 0.7) || field.pads.some((p) => p.hard && Math.hypot(p.x - q.x, p.z - q.z) < p.r - 3)) continue;
    place(q.x, q.z, q.y - 0.15, Math.atan2(-q.tz, q.tx), [cyl(0.055, 0.085, 5.6, 10, '#4a4d50', T(0, 2.8, 0)), cyl(0.1, 0.1, 1.3, 10, '#434649', T(0, 0.65, 0)), box(0.05, 0.05, 1.3, '#4a4d50', T(0, 5.5, 0.6, 0, -0.1)), box(0.2, 0.08, 0.6, '#5a5e61', T(0, 5.58, 1.3, 0, -0.1))]);
  }

  // --- 도로를 따라: 전봇대와 전선, 가드레일(추정) ---
  const trim = field.data.def.roadTrim, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  /** 찻길을 함께 쓰는 넓은 노선(onRoad)에서는 포장 끝보다 바깥에만 세운다 */
  const clear = (h: { s: number; lateral: number }, least: number) => { if (!field.data.def.onRoad) return least; const [a, b] = route.edge(h.s); return Math.max(least, (h.lateral > 0 ? b : -a) + 0.6); };
  field.roads.ways.forEach((w, id) => {
    if (w.k === 'cycleway' || w.k === 'track') return;
    const n = w.x.length, L = (n - 1) * 6, big = w.half >= 3.4, minor = !big || w.half < 4;
    const dirAt = (i: number) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = w.x[b] - w.x[a], dz = w.z[b] - w.z[a], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    if (minor && L > 90) {
      let prev: THREE.Vector3[] | null = null; const flip = r() < 0.5 ? 1 : -1;
      for (let i = 3; i < n - 2; i += 7) {
        const [tx, tz] = dirAt(i), o = (w.half + 1.1) * flip, x = w.x[i] - tz * o, z = w.z[i] + tx * o, h = route.nearest(x, z, 170), other = field.roads.nearestWay(x, z, 12, id);
        if (!h || h.d < clear(h, 5) || h.bridge || bare(h) || field.data.def.noPoles?.some(([a, b]) => h.s > a && h.s < b) || (other && other.d < field.roads.ways[other.id].half + 0.6) || field.shore(x, z) < 3) { prev = null; continue; }
        const y = field.height(x, z), ry = Math.atan2(tx, tz);
        const g = [cyl(0.12, 0.19, 10, 10, '#a29e94', T(0, 5, 0)), box(1.7, 0.09, 0.09, '#6e706f', T(0, 9.5, 0)), box(1.3, 0.08, 0.08, '#6e706f', T(0, 8.7, 0))];
        for (const a of [-0.75, 0, 0.75]) g.push(cyl(0.05, 0.06, 0.18, 8, '#d7d3c8', T(a, 9.64, 0)));
        if (i % 21 === 3) g.push(cyl(0.24, 0.24, 0.75, 14, '#8c9091', T(0.42, 7.9, 0)), cyl(0.24, 0.24, 0.75, 14, '#8c9091', T(-0.42, 7.9, 0)));
        for (let k = 0; k < 6; k++) g.push(box(0.4, 0.24, 0.4, k % 2 ? '#c9a92e' : '#35362f', T(0, 0.7 + k * 0.24, 0)));
        place(x, z, y, ry, g);
        const top = [-0.75, 0, 0.75].map((a) => V(x + Math.cos(ry) * a, y + 9.74, z - Math.sin(ry) * a)); top.push(V(x + Math.cos(ry) * 0.3, y + 7.3, z - Math.sin(ry) * 0.3));
        if (prev) for (let k = 0; k < 4; k++) { const a = prev[k], b = top[k], sag = k === 3 ? 0.9 : 0.6; let q = a; for (let e = 1; e <= 6; e++) { const t = e / 6, c = a.clone().lerp(b, t); c.y -= sag * 4 * t * (1 - t); beam(x, z, 'wire').add(q, c, k === 3 ? 0.05 : 0.026); q = c; } }
        prev = top;
      }
    }
    if (w.half >= 2.4) for (const side of [-1, 1]) {
      let run = 0;
      for (let i = 0; i < n - 1; i++) {
        const [tx, tz] = dirAt(i), o = (w.half + 0.55) * side, at = (e: number, k = i) => { const [a, b] = dirAt(k); return [w.x[k] - b * e * side, w.z[k] + a * e * side]; };
        const [x, z] = [w.x[i] - tz * o, w.z[i] + tx * o], [x1, z1] = at(w.half + 0.55, i + 1), h = route.nearest(x, z, 90), far = at(w.half + 7), other = field.roads.nearestWay(x, z, 14, id);
        const drop = w.y[i] - field.height(far[0], far[1]), beside = !!h && !h.bridge && h.d < 13 && big;
        const neat = trim && w.name === trim.name && !!h && trim.spans.some(([a, b]) => h.s >= a && h.s < b), far1 = neat ? (Math.abs(h!.lateral) > Math.abs(route.nearest(w.x[i], w.z[i], 90)?.lateral ?? 0) ? 1 : -1) : 0;
        const ok = neat ? h!.d > 3 && trim.rails.some(([a, b, e]) => e === far1 && h!.s >= a && h!.s < b) && !(other && other.d < field.roads.ways[other.id].half + 1) : !!h && !field.data.def.noGuard?.some(([a, b]) => h.s > a && h.s < b) && !field.data.def.noGuards?.some(([a, b]) => h.s > a && h.s < b) && h.d > clear(h, 4.2) && !bare(h) && (drop > 1.5 || beside) && !(other && other.d < field.roads.ways[other.id].half + 3); if (!ok) { run = 0; continue; }
        const y = field.height(x, z), y1 = field.height(x1, z1), b = beam(x, z, 'steel'); if (Math.abs(y1 - y) > 1.2) { run = 0; continue; }
        const post = (px: number, py: number, pz: number) => b.add(V(px, py - 0.3, pz), V(px, py + 0.74, pz), 0.12);
        if (!run) post(x, y, z); post((x + x1) / 2, (y + y1) / 2, (z + z1) / 2); post(x1, y1, z1); run++;
        for (const e of [0.7, 0.54]) b.add(V(x, y + e, z), V(x1, y1 + e, z1), 0.09, 0.12); b.add(V(x, y + 0.62, z), V(x1, y1 + 0.62, z1), 0.05, 0.12);
      }
    }
  });

  const mat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true }), 0.7);
  for (const list of cells.values()) { if (pace.due) await pace.rest(); const m = new THREE.Mesh(merge(list), mat); m.castShadow = m.receiveShadow = true; group.add(m); }
  const mats = { steel: weathered(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#8f9492' }), 0.8), wire: new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color: '#1d1f21' }) };
  for (const [k, b] of beams) { if (pace.due) await pace.rest(); const wire = k.endsWith('wire'), m = b.build(wire ? mats.wire : mats.steel, !wire, wire); m.computeBoundingSphere(); group.add(m); }

  // --- 주차장 바닥 ---
  const noLots = (field.data.def.wayside ?? []).flatMap((w) => (w.kind === 'pave' && w.noLot ? [w] : [])), lotReach = Math.max(20, ...noLots.map((w) => Math.max(-w.lat[0], w.lat[1]) + 2)), barred = (x: number, z: number) => { if (!noLots.length) return false; const h = route.nearest(x, z, lotReach); return !!h && noLots.some((w) => h.s >= w.from && h.s <= w.to && h.lateral >= w.lat[0] && h.lateral <= w.lat[1]); };
  const lots: THREE.BufferGeometry[] = [];
  for (const p of v.parking ?? []) {
    if (pace.due) await pace.rest();
    const pts: THREE.Vector2[] = []; for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(p[i], p[i + 1]));
    if (field.pass && pts.filter((q) => field.pass!.behind(q.x, q.y) < 0).length > pts.length / 2) continue; // 이화령 마당은 world/saejae-ihwa.ts 가 깐다
    const x0 = Math.min(...pts.map((q) => q.x)), x1 = Math.max(...pts.map((q) => q.x)), z0 = Math.min(...pts.map((q) => q.y)), z1 = Math.max(...pts.map((q) => q.y));
    // 윤곽을 1.5m 칸마다 잘라 붙여 가장자리를 곧게 한다
    const S = 1.5, pos: number[] = [], uv: number[] = [], cut = (q: THREE.Vector2[], ax: 'x' | 'y', at: number, sign: 1 | -1) => q.flatMap((c, i) => { const p = q[(i + q.length - 1) % q.length], ic = (c[ax] - at) * sign >= 0, ip = (p[ax] - at) * sign >= 0; return ic === ip ? (ic ? [c] : []) : [p.clone().lerp(c, (at - p[ax]) / (c[ax] - p[ax])), ...(ic ? [c] : [])]; });
    for (let x = x0; x < x1; x += S) { const strip = cut(cut(pts, 'x', x, 1), 'x', x + S, -1); if (strip.length < 3) continue; for (let z = z0; z < z1; z += S) {
      const q = cut(cut(strip, 'y', z, 1), 'y', z + S, -1); if (q.length < 3 || (route.nearest(x, z, 8)?.d ?? 99) < 3 || barred(x + S / 2, z + S / 2)) continue;
      const y = q.map((c) => field.height(c.x, c.y) + 0.17); if (Math.max(...y) - Math.min(...y) > 1) continue;
      for (const t of THREE.ShapeUtils.triangulateShape(q, [])) { const [i, j, k] = t, up = (q[j].x - q[i].x) * (q[k].y - q[i].y) - (q[j].y - q[i].y) * (q[k].x - q[i].x) < 0 ? [i, j, k] : [i, k, j]; for (const n of up) { pos.push(q[n].x, y[n], q[n].y); uv.push(0, q[n].y); } }
    } }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (let i = 0; i < uv.length / 2; i++) uv[i * 2] = pos[i * 3];
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(1e6), 1)); g.computeVertexNormals(); lots.push(sideLook(g, field.data.def, route.nearest(pos[0], pos[2], 320)?.s ?? 0));
  }
  if (lots.length) { const m = new THREE.Mesh(merge(lots), pavingMaterial(ground, noise)); m.receiveShadow = m.userData.floor = true; group.add(m); }
  return group;
}
