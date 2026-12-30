import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { inYard, onLine, toWorld, toYard, YARDS } from '../sections/namhangang-yards';
import { type BeamBatch, box, deckSection, merge, resample, sweep, T, type Station } from './geo';
import { gravel } from './namhangang-park';
import { canvasTexture } from './textures';
import { buildSinwonViaduct } from './namhangang-sinwon';
import { weathered } from './weather';

/** 신원역과 국수역 구내의 곁선로와 전차선 문틀(sections/namhangang-yards.ts). lines 는 이 조각의 본선이고, 본선이 닿는 자리에만 그린다. 열차는 두지 않는다 */
export function buildYardTracks(field: TerrainField, group: THREE.Group, lines: Station[][], steel: BeamBatch, mast: BeamBatch, wire: BeamBatch) {
  const bright = { beds: [] as THREE.BufferGeometry[], ties: [] as THREE.BufferGeometry[] }, dim = { beds: [] as THREE.BufferGeometry[], ties: [] as THREE.BufferGeometry[] }, decks: THREE.BufferGeometry[] = [], piers: THREE.BufferGeometry[] = [], screen: THREE.BufferGeometry[] = [];
  for (const yard of YARDS) {
    const { beds, ties } = yard.dark ? dim : bright;
    // 본선의 [u, 높이]
    const ys: [number, number][] = []; for (const l of lines) for (const p of l) { const q = inYard(p.x, p.z); if (q?.yard === yard && Math.abs(q.v - (yard.main.v[0] + yard.main.v[1]) / 2) < 6) ys.push([q.u, p.y]); }
    if (ys.length < 6) continue; ys.sort((p, q) => p[0] - q[0]); for (let i = ys.length - 1; i > 0; i--) if (ys[i][0] - ys[i - 1][0] < 1) ys.splice(i, 1); const [lo, hi] = [ys[0][0], ys[ys.length - 1][0]], level = (u: number) => onLine(ys, u);
    const lay = (path: Station[]) => {
      ties.push(sweep(path, [[-1.25, 0.05], [1.25, 0.05]], 0.6));
      for (let k = 0; k + 1 < path.length; k++) { for (const e of [-0.72, 0.72]) { const q = (p: Station) => new THREE.Vector3(p.x - p.tz * e, p.y + 0.12, p.z + p.tx * e); steel.add(q(path[k]), q(path[k + 1]), 0.1, 0.16); } }
    };
    for (const t of yard.tracks) {
      const path = resample(t.map(([u, v]) => toWorld(yard, u, v)), 6).filter((p) => { const [u] = toYard(yard, p.x, p.z); p.y = level(u); return u >= lo && u <= hi; }); if (path.length < 3) continue; lay(path);
      for (let k = 0; k + 1 < path.length; k += 2) { const n = path[Math.min(path.length - 1, k + 2)]; for (const h of [5.3, 6.3]) wire.add(new THREE.Vector3(path[k].x, path[k].y + h, path[k].z), new THREE.Vector3(n.x, n.y + h, n.z), 0.03); }
      const j = yard.deck === undefined ? path.length : path.findIndex((p) => toYard(yard, p.x, p.z)[0] > yard.deck!), land = j < 0 ? path : path.slice(0, j + 1), over = j < 0 ? [] : path.slice(j);
      if (land.length > 1) beds.push(sweep(land, [[-2.5, -0.44], [-1.5, 0], [1.5, 0], [2.5, -0.44]], 2.4));
      if (over.length > 1 && !yard.viaduct) { decks.push(sweep(over, deckSection(4.9, 1.7), 1, true)); over.forEach((p, k) => { const low = field.natural(p.x, p.z) - 3, h = p.y - 1.7 - low; if (k % 5 === 2 && h > 4.6 && !field.route.nearest(p.x, p.z, 5)) piers.push(box(3, h, 1.8, '#b0ada2', T(p.x, low + h / 2, p.z, Math.atan2(p.tx, p.tz)))); }); }
    }
    // 본선의 침목
    for (const l of lines) { const run = l.filter((p) => { const q = inYard(p.x, p.z); return q?.yard === yard && q.u > yard.main.from && q.u < Math.max(yard.ties ?? yard.main.to, yard.viaduct?.to ?? 0); }); if (run.length > 2) ties.push(sweep(run, [[-1.25, 0.05], [1.25, 0.05]], 0.6)); }
    if (yard.viaduct && lo < yard.viaduct.from && hi > yard.viaduct.to) buildSinwonViaduct(field, group, yard, level);
    // 마을 쪽의 방음벽: 땅에서 올라온 옹벽, 그 위의 초록 판과 기둥(높이는 참고 자료에서 어림)
    for (const [u0, u1, v0, v1] of yard.screens ?? []) {
      if (u0 < lo || u1 > hi) continue; const n = Math.round((u1 - u0) / 4), P = (i: number) => { const u = u0 + ((u1 - u0) * i) / n, [x, z] = toWorld(yard, u, v0 + ((v1 - v0) * i) / n), low = Math.min(...[0.6, 1.4, 2.6].map((d) => { const [a, b] = toWorld(yard, u, v0 - d); return field.height(a, b); })); return { x, z, low: low - 0.4, y: v0 < -15 ? low + 0.5 : level(u) + 0.15 }; };
      for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), m = T((a.x + b.x) / 2, 0, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z)), L = Math.hypot(b.x - a.x, b.z - a.z), y = (a.y + b.y) / 2, low = Math.min(a.low, b.low), at = (g: THREE.BufferGeometry, h: number) => g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, h, 0)).applyMatrix4(m);
        screen.push(at(box(0.3, y - low, L, '#a5a298'), (y + low) / 2), at(box(0.1, 1.1, L - 0.14, '#4f9a72'), y + 0.6), at(box(0.06, 0.8, L - 0.14, '#9cc4ab'), y + 1.55), at(box(0.1, 0.7, L - 0.14, '#5aa87e'), y + 2.3), at(box(0.18, 2.8, 0.18, '#5f7f70', new THREE.Matrix4().makeTranslation(0, 0, -L / 2)), y + 1.35)); }
    }
    for (const [u, v0, v1, ...legs] of yard.gantries) {
      if (u < lo || u > hi) continue; const y = level(u), V = (v: number, dy: number) => { const [x, z] = toWorld(yard, u, v); return new THREE.Vector3(x, y + dy, z); };
      if ([v0, v1].some((v) => { const p = V(v, 0), h = field.route.nearest(p.x, p.z, 8); return h && field.route.beside(h) < 1.9; }) && !(yard.viaduct && u > yard.viaduct.from)) continue;
      for (const v of [v0, v1, ...legs]) mast.add(V(v, yard.viaduct && u > yard.viaduct.from && u < yard.viaduct.to ? -2.9 : -0.8), V(v, 7.6), 0.26); for (const h of [6.9, 7.4]) mast.add(V(v0, h), V(v1, h), 0.12); for (let v = v0; v < v1 - 0.6; v += 1.4) mast.add(V(v, 6.9), V(Math.min(v1, v + 0.7), 7.4), 0.06);
    }
  }
  if (!bright.ties.length && !dim.ties.length) return;
  const add = (l: THREE.BufferGeometry[], m: THREE.Material, cast = true) => { if (!l.length) return; const o = new THREE.Mesh(merge(l), m); o.castShadow = cast; o.receiveShadow = true; group.add(o); };
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, ...o });
  for (const g of [...bright.beds, ...dim.beds]) { const u = g.attributes.uv; for (let q = 0; q < u.count; q++) u.setX(q, [0, 0.46, 1.71, 2.16][q % 4]); }
  add(bright.beds, std({ map: gravel(23, [158, 147, 130]) }), false); add(dim.beds, std({ map: gravel(23, [104, 92, 76]) }), false); add(decks, weathered(std({ color: '#b3b0a6' }))); add(piers, weathered(std({ vertexColors: true }))); add(screen, weathered(std({ vertexColors: true, roughness: 0.7 }), 0.5));
  // 침목(자갈 위 5cm): 밝은 콘크리트 침목과 그 사이의 녹물 든 자갈
  const tie = (soil: string, sleeper: string, k: number) => { const q = canvasTexture(64, 64, (c) => { c.fillStyle = soil; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { const n = (i * 7919) % 97; c.fillStyle = n > 48 ? `rgba(${178 * k},${168 * k},${150 * k},0.45)` : `rgba(${78 * k},${66 * k},${54 * k},0.45)`; c.fillRect((i * 37) % 64, (i * 53) % 64, 3, 3); } c.fillStyle = sleeper; c.fillRect(0, 18, 64, 26); }); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; return q; };
  add(bright.ties, std({ map: tie('#857867', '#aaa598', 1) }), false); add(dim.ties, std({ map: tie('#4c4236', '#857c69', 0.62) }), false);
}
