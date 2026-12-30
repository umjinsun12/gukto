import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { HOUSES } from '../sections/namhangang-67-land';
import { weathered } from './weather';

/** 남한강 50~67.6km 길가 150m 안의 집. 자리·바닥꼴·지붕빛은 참고 자료에서 재고, 높이와 벽, 창과 문은 어림했다. 간판은 만들지 않는다.
 *  지붕: 0 박공, 1 우진각(네 방향 기와), 2 평지붕(옥상 난간벽), 3 낮은 함석, 4 비닐하우스, 5 강물에 뜬 배집, 6 붉은 기와 정자(벽 없이 기둥만), 7 옥상 난간벽이 주황인 평지붕(219번), 8 기둥만 있는 그늘막, 9 따로 지은 집(자리만 비운다), 10 마당에 세워 둔 돌 */
type V3 = [number, number, number];
/** 강천보 아래, 여주보 위 강물의 높이 */
const RIVER = 33;
const WALL = ['#cfc7b6', '#d8d4c8', '#b9a48b', '#c7c9c6', '#a9694f', '#ded9cc', '#bdb6a6'], CELL = 260;
/** 여러 층 건물의 벽 */
const TOWN = ['#cfc7b6', '#d8d4c8', '#c7c9c6', '#ded9cc', '#bdb6a6', '#a58b7a', '#b9b9b4'];

export function buildHouses67(field: TerrainField) {
  const group = new THREE.Group(); if (!field.data.def.crests && field.data.def.id !== 'neungnae-yangsu') return group;
  const cells = new Map<string, { pos: number[]; col: number[]; idx: number[] }>(), c = new THREE.Color();
  for (const [cx, cz, w, d, turn, h, look0, roof, face] of HOUSES) {
    if (look0 === 9 || !field.route.nearest(cx, cz, 330)) continue;
    const look = look0 === 7 ? 2 : look0, r = rng(Math.round(cx * 7 + cz * 13)), a = (turn * Math.PI) / 180, ux = Math.cos(a), uz = Math.sin(a), at = (p: number, y: number, q: number): V3 => [cx + ux * p - uz * q, y, cz + uz * p + ux * q];
    const g = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const [x, , z] = at((p * w) / 2, 0, (q * d) / 2); return field.height(x, z); }), afloat = look === 5, y0 = afloat ? RIVER - 0.2 : Math.min(...g) - 0.3, fl = afloat ? RIVER + 0.7 : (Math.max(...g) + Math.min(...g)) / 2 + 0.15, top = fl + (afloat ? (h > 4 ? 5.2 : 2.5) : h), wall = face ? face : look === 3 ? ['#b9bdbb', '#a8adab', '#c9c4b4'][Math.floor(r() * 3)] : h < 2.6 ? '#dcddd8' : (h >= 6 && look === 2 ? TOWN : WALL)[Math.floor(r() * (h >= 6 && look === 2 ? TOWN : WALL).length)];
    const key = `${Math.floor(cx / CELL)}|${Math.floor(cz / CELL)}`; let s = cells.get(key); if (!s) cells.set(key, (s = { pos: [], col: [], idx: [] })); const S = s;
    const poly = (P: V3[], hex: string, k = 1) => { const o = S.pos.length / 3; c.set(hex).multiplyScalar(k); for (const p of P) { S.pos.push(...p); S.col.push(c.r, c.g, c.b); } for (let i = 1; i < P.length - 1; i++) S.idx.push(o, o + i, o + i + 1); };
    const W = w / 2, D = d / 2;
    if (look === 4) { // 둥근 비닐 지붕이 나란히 붙은 온실
      const n = Math.max(1, Math.round(d / 6.6)), k = d / n, film = face ?? '#c9d2d2'; // 검은 차광막
      for (let i = 0; i < n; i++) { const m = 8, q0 = -D + i * k, arc = (j: number): [number, number] => [q0 + k * (0.5 - 0.5 * Math.cos((j / m) * Math.PI)), fl - 0.15 + 1.3 + 1.7 * Math.sin((j / m) * Math.PI)];
        const ring: [number, number][] = [[q0, y0], ...Array.from({ length: m + 1 }, (_, j) => arc(j)), [q0 + k, y0]];
        for (let j = 0; j < ring.length - 1; j++) { const [q1, y1] = ring[j], [q2, y2] = ring[j + 1]; poly([at(-W, y1, q1), at(W, y1, q1), at(W, y2, q2), at(-W, y2, q2)].reverse() as V3[], film, 0.94 + (j % 2) * 0.06); }
        for (const e of [-1, 1]) { const P = ring.map(([q, y]) => at(e * W, y, q)); poly(e > 0 ? P.reverse() : P, film, 0.9); } }
      continue;
    }
    /** 네모 상자: 뜬 바닥, 정자의 기둥과 바닥 */
    const block = (p0: number, q0: number, p1: number, q1: number, ya: number, yb: number, hex: string) => { const P: [number, number][] = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]]; P.forEach(([p, q], i) => { const [e, f] = P[(i + 1) % 4]; poly([at(p, ya, q), at(p, yb, q), at(e, yb, f), at(e, ya, f)], hex, 0.86 + (i % 2) * 0.1); }); poly([at(p0, yb, q0), at(p0, yb, q1), at(p1, yb, q1), at(p1, yb, q0)], hex); };
    if (look === 10) { block(-W, -D, W, D, y0, top, roof); continue; } // 마당에 세워 둔 돌
    if (look === 8) { for (const p of [-1, 0, 1]) for (const q of [-1, 1]) { const x = p * (W - 0.3), z = q * (D - 0.3); block(x - 0.07, z - 0.07, x + 0.07, z + 0.07, y0, top, '#b9bdbd'); } block(-W, -D, W, D, top, top + 0.3, roof); if (d > 5) { const y = top + 1.5; for (const e of [-1, 1]) { poly([at(-W, top + 0.3, e * D), at(-W, y, 0), at(W, y, 0), at(W, top + 0.3, e * D)], roof); poly([at(e * W, top + 0.3, -D), at(e * W, top + 0.3, D), at(e * W, y, 0)], roof); } } continue; }
    if (afloat) block(-W - 1.4, -D - 1, W + 1.4, D + 1, RIVER - 0.3, fl, '#8b8f8c');
    if (look === 6) { block(-W, -D, W, D, y0, fl + 0.1, '#8f8b82'); for (const p of [-W + 0.35, W - 0.35]) for (const q of [-D + 0.35, D - 0.35]) block(p - 0.1, q - 0.1, p + 0.1, q + 0.1, fl, top, '#6b4a36'); for (const q of [-D + 0.6, D - 0.9]) block(-W + 0.6, q, W - 0.6, q + 0.3, fl + 0.38, fl + 0.46, '#7a5a41'); }
    const wallAt = (p0: number, q0: number, p1: number, q1: number, y: number, ya: number, yb: number, k: number) => look !== 6 && poly([at(p0, y, q0), at(p0, ya, q0), at(p1, yb, q1), at(p1, y, q1)], wall, k);
    const band = look0 === 7, eave = band ? top + 1.7 : look === 2 ? top + 0.75 : top; // 옥상 난간벽
    wallAt(-W, -D, W, -D, y0, eave, eave, 0.97); wallAt(W, -D, W, D, y0, eave, eave, 1); wallAt(W, D, -W, D, y0, eave, eave, 1); wallAt(-W, D, -W, -D, y0, eave, eave, 0.94);
    if (look === 2) { poly([at(-W, top, -D), at(-W, top, D), at(W, top, D), at(W, top, -D)], roof); const t = 0.18; for (const [p0, q0, p1, q1] of [[-W, -D, W, -D + t], [-W, D - t, W, D], [-W, -D, -W + t, D], [W - t, -D, W, D]]) { poly([at(p0, eave, q0), at(p0, eave, q1), at(p1, eave, q1), at(p1, eave, q0)], band ? '#d98f35' : wall, 0.9); } for (const [p0, q0, p1, q1] of [[-W + t, -D + t, W - t, -D + t], [W - t, D - t, -W + t, D - t], [W - t, -D + t, W - t, D - t], [-W + t, D - t, -W + t, -D + t]]) poly([at(p0, top, q0), at(p1, top, q1), at(p1, eave, q1), at(p0, eave, q0)], band ? '#d98f35' : wall, 0.75); if (band) for (const [p0, q0, p1, q1] of [[-W, -D, W, -D], [W, -D, W, D], [W, D, -W, D], [-W, D, -W, -D]]) { const e = 0.06, k = (v: number, m: number) => v + Math.sign(v) * (Math.abs(v) === m ? e : 0); poly([at(k(p0, W), top - 0.5, k(q0, D)), at(k(p0, W), eave + 0.02, k(q0, D)), at(k(p1, W), eave + 0.02, k(q1, D)), at(k(p1, W), top - 0.5, k(q1, D))], '#dc9238'); } }
    else {
      const o = look === 3 ? 0.25 : 0.55, rise = look === 3 || afloat ? Math.min(1.3, d * 0.1) : Math.min(2.6, d * 0.24), hip = look === 1 || look === 6 ? Math.min(W * 0.75, D * 0.95) : 0, y1 = top - 0.1, y2 = top + rise, t = 0.14;
      const A = at(-W - o, y1, -D - o), B = at(W + o, y1, -D - o), C = at(W + o, y1, D + o), E = at(-W - o, y1, D + o), R1 = at(-W - (hip ? -hip : o), y2, 0), R2 = at(W + (hip ? -hip : o), y2, 0), dn = (p: V3): V3 => [p[0], p[1] - t, p[2]];
      poly([A, R1, R2, B], roof, 0.92); poly([C, R2, R1, E], roof);
      if (hip) { poly([B, R2, C], roof, 0.96); poly([E, R1, A], roof, 0.88); } else { poly([at(W, top - 0.1, -D), at(W, y2 - 0.12, 0), at(W, top - 0.1, D)], wall); poly([at(-W, top - 0.1, D), at(-W, y2 - 0.12, 0), at(-W, top - 0.1, -D)], wall, 0.94); poly([B, R2, dn(R2), dn(B)], '#8d8b86'); poly([R2, C, dn(C), dn(R2)], '#8d8b86'); poly([E, R1, dn(R1), dn(E)], '#8d8b86'); poly([R1, A, dn(A), dn(R1)], '#8d8b86'); }
      for (const [p, q] of [[A, B], [C, E]] as [V3, V3][]) poly([p, q, dn(q), dn(p)], '#77736c'); if (hip) for (const [p, q] of [[B, C], [E, A]] as [V3, V3][]) poly([p, q, dn(q), dn(p)], '#77736c');
      poly([dn(A), dn(B), dn(C), dn(E)], '#8e897f', 0.7); // 처마 밑
    }
    if (look === 6) continue;
    // 창과 문: 네 벽에 층마다. 함석 창고는 큰 문 하나와 높은 창
    const floors = Math.max(1, Math.round(h / 3)), side: [number, (u: number, y: number, e: number) => V3][] = [[w, (u, y, e) => at(u, y, D + e)], [w, (u, y, e) => at(-u, y, -D - e)], [d, (u, y, e) => at(W + e, y, -u)], [d, (u, y, e) => at(-W - e, y, u)]];
    side.forEach(([len, on], f) => {
      const box = (u: number, y: number, bw: number, bh: number, hex: string, e: number) => poly([on(u - bw / 2, y, e), on(u + bw / 2, y, e), on(u + bw / 2, y + bh, e), on(u - bw / 2, y + bh, e)], hex);
      if (look === 3) { if (f === 0) box(0, fl - 0.1, Math.min(4.2, len * 0.4), Math.min(3.2, h * 0.75), '#7f8789', 0.03); const n = Math.floor(len / 6); for (let i = 0; i < n; i++) if (f || Math.abs(i - (n - 1) / 2) > 0.8) box((i - (n - 1) / 2) * 6, fl + h * 0.55, 1.8, 0.7, '#3b464b', 0.03); return; }
      const n = Math.max(1, Math.floor(len / 3.6)); const flat = look === 2, kind = Array.from({ length: n }, () => (flat ? 0 : r())); for (let l = 0; l < floors; l++) for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * (len / n), y = fl + l * 3 + 0.95, big = kind[i] < 0.45, bw = big ? 2 : 1.1, bh = big ? 1.4 : 1.05; if (kind[i] > 0.86) continue; // 층마다 같은 자리에 같은 창
        if (!l && f === 0 && i === Math.floor(n / 2)) { box(u, fl - 0.1, 1.15, 2.15, '#dcdad3', 0.02); box(u, fl - 0.1, 0.95, 2.05, '#5b4a3d', 0.04); continue; }
        box(u, y - 0.07, bw + 0.14, bh + 0.14, '#e4e3de', 0.02); box(u, y, bw, bh, '#2e3a41', 0.04); box(u, y, 0.05, bh, '#e4e3de', 0.055);
      }
    });
  }
  const mat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 0.7);
  for (const s of cells.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3)); g.setIndex(s.idx); const f = g.toNonIndexed(); f.computeVertexNormals(); const m = new THREE.Mesh(f, mat); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
/** 집이 선 자리. 풀과 나무를 심지 않는다 */
/** 32m 칸마다 걸치는 집. 풀을 심을 자리마다 부르므로 가까운 집만 본다 */
const SITE = 32, siteKey = (i: number, j: number) => i * 100003 + j, SITES = new Map<number, [number, number, number, number, number, number][]>();
for (const [x, z, w, d, t] of HOUSES) { const a = (t * Math.PI) / 180, r = Math.hypot(w, d) / 2 + 0.6; for (let i = Math.floor((x - r) / SITE); i <= Math.floor((x + r) / SITE); i++) for (let j = Math.floor((z - r) / SITE); j <= Math.floor((z + r) / SITE); j++) { const k = siteKey(i, j), l = SITES.get(k); const q: [number, number, number, number, number, number] = [x, z, w / 2 + 0.4, d / 2 + 0.4, Math.cos(a), Math.sin(a)]; if (l) l.push(q); else SITES.set(k, [q]); } }
export const houseCells = (x: number, z: number) => SITES.get(siteKey(Math.floor(x / SITE), Math.floor(z / SITE)))?.some(([cx, cz, w, d, u, v]) => Math.abs((x - cx) * u + (z - cz) * v) < w && Math.abs(-(x - cx) * v + (z - cz) * u) < d) ?? false;
