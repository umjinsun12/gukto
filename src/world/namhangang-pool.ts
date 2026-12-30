import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { COVER } from '../core/terrain-field';
import type { Route } from '../core/route';
import type { SectionDef, SectionVector } from '../sections/types';

/** 물가를 참고 자료에서 잰 선으로 옮긴다. 선 안쪽의 물은 낮은 둔치로 메우고, 바깥쪽 땅은 물로 판다. 옆 거리가 음수면 왼쪽 물가다 */
function bank({ level, from, edge }: NonNullable<SectionDef['banks']>[number], v: SectionVector, height: Int16Array, shore: Uint8Array, cover: Uint8Array, route: Route, high: Set<number>) {
  const { x0, z0, cell, w, h } = v.grid, up = !!v.pool && level > v.waterLevel + 2, OUT = 45, cells = new Set<number>(), last = edge[edge.length - 1][0], side = Math.sign(edge[0][1]);
  const lat = (s: number) => { let i = 1; while (i < edge.length - 1 && edge[i][0] < s) i++; const [a, b] = [edge[i - 1], edge[i]], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))); return Math.abs(a[1] + (b[1] - a[1]) * t); };
  for (let s = edge[0][0]; s <= last; s += 6) { const e = lat(s) + OUT; for (let l = 9; l <= e; l += 6) { const p = route.offset(s, l * side), i = Math.round((p.x - x0) / cell), j = Math.round((p.z - z0) / cell); if (i > 0 && j > 0 && i < w - 1 && j < h - 1) cells.add(j * w + i); } }
  for (const k of cells) {
    const hit = route.nearest(x0 + (k % w) * cell, z0 + Math.floor(k / w) * cell, 190); const out = hit ? hit.lateral * side : 0; if (!hit || out < 9 || hit.s < edge[0][0] || hit.s > last) continue;
    const d = lat(hit.s) - out, was = height[k] / 10;
    if (d < 0) { height[k] = Math.min(height[k], (level - Math.min(4, 0.6 - d * 0.16)) * 10); shore[k] = 128 - Math.min(100, Math.round(-d)); cover[k] = COVER.water; if (up) { shore[k] = 140; high.add(k); } continue; }
    if (cover[k] === COVER.water || was < level + 0.5) height[k] = Math.max(height[k], (level + 0.4 + Math.min(1.8, d * 0.07)) * 10);
    shore[k] = 128 + Math.min(120, Math.round(d)); if (out > Math.abs(from) && cover[k] !== COVER.forest) cover[k] = COVER.wetland; else if (cover[k] === COVER.water) cover[k] = COVER.open;
  }
}

/** 지형표(15m 칸)에 없는 작은 물길을 판다. 칸이 물에 덮인 몫만큼 물가 자리를 옮긴다 */
export function stream({ level, p, fill, pool, cut }: NonNullable<SectionDef['streams']>[number], v: SectionVector, height: Int16Array, shore: Uint8Array, cover: Uint8Array) {
  const { x0, z0, cell, w, h } = v.grid, xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), N = 6;
  const inside = (x: number, z: number) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; };
  const i0 = Math.max(0, Math.floor((Math.min(...xs) - x0) / cell - 0.5)), i1 = Math.min(w - 1, Math.ceil((Math.max(...xs) - x0) / cell + 0.5)), j0 = Math.max(0, Math.floor((Math.min(...zs) - z0) / cell - 0.5)), j1 = Math.min(h - 1, Math.ceil((Math.max(...zs) - z0) / cell + 0.5));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    let n = 0; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (inside(x0 + (i + (a + 0.5) / N - 0.5) * cell, z0 + (j + (b + 0.5) / N - 0.5) * cell)) n++;
    const k = j * w + i, t = n / (N * N); if (!n) continue;
    if (cut) { height[k] = Math.min(height[k], (level + Math.max(0, height[k] / 10 - level) * (1 - Math.min(1, t * 1.6))) * 10); continue; }
    if (pool) { if (t > 0.45) { height[k] = level * 10; shore[k] = 140; cover[k] = COVER.water; } else height[k] = Math.min(height[k], (level + 0.6) * 10); continue; }
    if (fill) { height[k] = Math.max(height[k], (level + 1.4 * Math.min(1, t * 1.5) - (t < 0.4 ? 1 : 0)) * 10); if (t > 0.4) { shore[k] = Math.max(shore[k], 128 + 8); if (cover[k] === COVER.water) cover[k] = COVER.wetland; } continue; }
    height[k] = Math.min(height[k], (level + 0.6 - 3.4 * Math.min(1, t * 1.7)) * 10); shore[k] = Math.min(shore[k], 128 + 6 - 16 * t); if (t > 0.4) cover[k] = COVER.water;
  }
}

/** 물 넘는 선 가까이의 칸. 선의 남쪽이면 +, 북쪽이면 − 거리(m), 멀면 null */
function beyond(crest: [number, number][] | undefined, x: number, z: number, far = 75) {
  if (!crest || x < crest[0][0] - 8 || x > crest[crest.length - 1][0] + 8) return null;
  let i = 1; while (i < crest.length - 1 && crest[i][0] < x) i++; const [a, b] = [crest[i - 1], crest[i]], d = z - (a[1] + ((b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))));
  return Math.abs(d) < far ? d : null;
}

/** 팔당댐 위쪽 물(팔당호). 한 조각의 물 높이는 하나뿐이라, 댐 아래 강 높이를 쓰는 조각에서는 댐 위 물이 땅으로 남는다.
 *  지형표에서 물로 적힌 높은 칸을 물 바닥으로 낮추고, 그 칸 위에만 물판을 한 장 더 얹는다 */
export function fillPool(def: SectionDef, v: SectionVector, height: Int16Array, shore: Uint8Array, cover: Uint8Array, whole?: Route) {
  if (def.recover) for (const [list, to] of [[def.recover.open, COVER.open], [def.recover.wood, COVER.forest]] as const) for (let i = 0; i < list.length; i += 2) { const a = Math.round((list[i] - v.grid.x0) / v.grid.cell), b = Math.round((list[i + 1] - v.grid.z0) / v.grid.cell), k = b * v.grid.w + a; if (a >= 0 && b >= 0 && a < v.grid.w && b < v.grid.h && cover[k] !== COVER.water) cover[k] = to; }
  const high = new Set<number>(); // 물가 선에서 높이를 정한 보 위의 물 칸
  if (whole) for (const q of def.banks ?? []) bank(q, v, height, shore, cover, whole, high);
  for (const q of def.streams ?? []) stream(q, v, height, shore, cover);
  const L = v.pool ?? def.pool?.level; if (!L || v.waterLevel > L - 2) return;
  const floor = v.waterLevel + 0.4; // 두 물의 높이가 가까우면(이포보 25m 와 28m) 바닥을 아래 물보다는 높게 둔다
  const { w, h } = v.grid, wet = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) if (cover[k] === COVER.water && shore[k] > 128 && Math.abs(height[k] / 10 - L) < 2.5) wet[k] = 1;
  for (const k of high) wet[k] = 1;
  // 보 둘레는 칸을 가른 곧은 선 대신 참고 자료에서 잰 물 넘는 선을 따른다
  if (def.crest) for (let k = 0; k < w * h; k++) { if (cover[k] !== COVER.water) continue; const d = beyond(def.crest, v.grid.x0 + (k % w) * v.grid.cell, v.grid.z0 + Math.floor(k / w) * v.grid.cell); if (d === null) continue; if (d > -2) wet[k] = 1; else { wet[k] = 0; height[k] = (v.waterLevel - 2.5) * 10; shore[k] = 128 - 24; } }
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const k = j * w + i, rim = !(wet[k - 1] && wet[k + 1] && wet[k - w] && wet[k + w]);
    if (high.has(k)) continue;
    if (wet[k]) { height[k] = Math.min(height[k], Math.max(floor, L - (rim ? 1.6 : 4)) * 10); shore[k] = 128 - (rim ? 7 : 24); }
    else if (wet[k - 1] || wet[k + 1] || wet[k - w] || wet[k + w]) shore[k] = Math.min(shore[k], 128 + 8);
  }
}

/** 댐 위 물판. 물 칸과 그 옆 칸(땅이 물보다 높아 가려진다)만 덮는다. y 는 큰 물판에서 잰 높이 */
export function poolSurface(field: TerrainField): THREE.BufferGeometry | null {
  const { grid, pool } = field.data.vector, L = pool ?? field.data.def.pool?.level; if (!L || field.water > L - 2) return null;
  const { w, h, cell } = grid, { cover, height } = field.data, cx = ((w - 1) * cell) / 2, cz = ((h - 1) * cell) / 2, pos: number[] = [], idx: number[] = [];
  const wet = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && cover[j * w + i] === COVER.water && height[j * w + i] / 10 > field.water + (pool ? 0.2 : 6) && height[j * w + i] / 10 < L;
  const crest = field.data.def.crest;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = grid.x0 + i * cell, z = grid.z0 + j * cell, side = cover[j * w + i] === COVER.water ? beyond(crest, x, z) : null;
    if (side !== null && crest) { // 선을 따라 잘라 덮는다
      if (side < -cell) continue; const M = 5;
      for (let q = 0; q < M; q++) { const u = [q / M - 0.5, (q + 1) / M - 0.5], y = u.map((t) => { const d = beyond(crest, x + t * cell, z, 1e9); return d === null ? -0.5 : Math.min(0.5, Math.max(-0.5, -d / cell)); }); if (y[0] >= 0.5 && y[1] >= 0.5) continue; const n = pos.length / 3; for (const [a, b] of [[u[0], y[0]], [u[1], y[1]], [u[1], 0.5], [u[0], 0.5]]) pos.push((i + a) * cell - cx, L - field.water, (j + b) * cell - cz); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); }
      continue;
    }
    if (!wet(i, j) && !((wet(i - 1, j) || wet(i + 1, j) || wet(i, j - 1) || wet(i, j + 1) || wet(i - 1, j - 1) || wet(i + 1, j + 1) || wet(i - 1, j + 1) || wet(i + 1, j - 1)) && height[j * w + i] / 10 > L - 0.5)) continue;
    const n = pos.length / 3; for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) pos.push((i + a) * cell - cx, L - field.water, (j + b) * cell - cz);
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** 이 조각의 지형표 안에 가운데가 들어오는 물 넘는 선. 둘이면 표의 가운데에 가까운 것 */
export function pickCrest(list: [number, number][][], { x0, z0, cell, w, h }: SectionVector['grid']): [number, number][] | undefined {
  const cx = x0 + ((w - 1) * cell) / 2, cz = z0 + ((h - 1) * cell) / 2, far = (c: [number, number][]) => { const m = c[c.length >> 1]; return Math.max(Math.abs(m[0] - cx) / ((w * cell) / 2), Math.abs(m[1] - cz) / ((h * cell) / 2)); };
  return list.filter((c) => far(c) < 1).sort((a, b) => far(a) - far(b))[0];
}
