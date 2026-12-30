import type { Pace } from '../core/pace';
import * as THREE from 'three';
import { HALF } from '../core/route';
import type { TerrainField } from '../core/terrain-field';
import { AREAS, BEND, CREEKS, JUNCTION, MARKS, WAYS, type LandWay } from '../sections/namhangang-67-land';
import { YEOJUBO } from '../sections/namhangang-weirs-2';
import { buildCity67, cityCover } from './namhangang-67-city';
import { buildHouses67, houseCells } from './namhangang-67-houses';
import { buildInn67 } from './namhangang-67-inn';
import { NAM_LOOK } from './namhangang-tunnel';
import type { GroundTextures } from './terrain';
import { plotMaterial, type PlotKind } from './plots';
import { pavingMaterial } from './trail';
import { weathered } from './weather';

/** 남한강 50~67.6km 둘레의 길과 개울을 땅에 얹는다. 자리와 근거는 sections/namhangang-67-land.ts */
const REACH = 330, CELL = 500;
/** 능내역~양수역은 따로 만든 구간이 남한강 노선에 그대로 들어간다. 좌표가 같다 */
export const mine = (field: TerrainField) => !!field.data.def.crests || field.data.def.id === 'neungnae-yangsu';
const close = (field: TerrainField, p: number[]) => { for (let i = 0; i < p.length; i += 2) if (field.route.nearest(p[i], p[i + 1], REACH)) return true; return false; };
const curve = (p: number[]) => new THREE.CatmullRomCurve3(Array.from({ length: p.length / 2 }, (_, i) => new THREE.Vector3(p[i * 2], 0, p[i * 2 + 1])), false, 'centripetal');

/** 색으로 칠하는 바닥과 노면 그림을 쓰는 바닥 */
const FLAT = { earth: '#978562', block: '#8d6a59', sand: '#b3a481' } as const;
const PAVED = { red: 'brick', concrete: 'namCement', asphalt: 'grey' } as const;
const AREA_TONE = { gravel: '#858176', paver: '#66635c', asphalt: '#5d5e5c', concrete: '#a29884', red: '#a4564a', walk: '#6f4a44', turf: '#2c5a34', court: '#44698f', sand: '#b3a481', pond: '#3f8fa6', ditch: '#5f5a41', mere: '#33423f' } as const;
type P2 = [number, number];
/** 겹치는 자리에서 위에 오는 차례 */
const RANK = { sand: 0, earth: 1, block: 2, concrete: 3, asphalt: 4, red: 5 } as const;

class Sheet {
  pos: number[] = []; col: number[] = []; uv: number[] = []; lk: number[] = []; wr: number[] = []; idx: number[] = []; /** 땅에 붙인 마당의 꼭짓점: 칸마다 결이 끊겨 네모 무늬가 지지 않게 땅의 기울기로 결을 준다 */ even: number[] = [];
  async build(pace: Pace, paved: boolean, tilt?: (x: number, z: number) => [number, number]) {
    const g = new THREE.BufferGeometry(), set = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); set('position', this.pos, 3); g.setIndex(this.idx);
    if (paved) { set('uv', this.uv, 2); set('lk', this.lk, 1); set('wr', this.wr, 3); g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(this.lk.length).fill(HALF), 1)); } else set('color', this.col, 3);
    g.computeVertexNormals(); if (tilt) for (const i of this.even) { if (pace.due) await pace.rest(); const [a, b] = tilt(this.pos[i * 3], this.pos[i * 3 + 2]), l = Math.hypot(a, 1, b); g.attributes.normal.setXYZ(i, -a / l, 1 / l, -b / l); } g.computeBoundingSphere(); return g;
  }
}

export async function buildLand67(pace: Pace, field: TerrainField, ground: GroundTextures, noise: THREE.Texture) {
  const group = new THREE.Group(); if (!mine(field)) return group;
  const sheets = new Map<string, Sheet>(), sheet = (kind: string, x: number, z: number) => { const k = `${kind}|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`; let s = sheets.get(k); if (!s) sheets.set(k, (s = new Sheet())); return s; }, c = new THREE.Color();
  const fields = new Map<string, Sheet>();
  /** 밭과 마당: 다각형을 3m 칸으로 잘라 땅에 붙인다 */
  const plot = ({ t, p, row = 0, y, on, lift = 0, c: hue }: (typeof AREAS)[number], q: number) => {
    const G = on === 'fine' ? 1 : 3, walk = on === 'yeoju' && t === 'paver', P: P2[] = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]); const xs = P.map((v) => v[0]), zs = P.map((v) => v[1]), field_ = t === 'till' || t === 'rows' || t === 'barren' || t === 'reeds' || t === 'sward', a = (row * Math.PI) / 180, nx = -Math.sin(a) / 3.44, nz = Math.cos(a) / 3.44, up = 0.1 + lift + (q % 7) * 0.0012 + (on === 'fine' ? 0.05 : walk ? 0.06 : t === 'pond' ? 0.06 : t === 'sand' ? 0.03 : 0), hex = hue ?? (walk ? '#a2978a' : AREA_TONE[t as keyof typeof AREA_TONE] ?? '#8d887c');
    const key = `${t}|${Math.floor(xs[0] / CELL)}|${Math.floor(zs[0] / CELL)}`; let s: Sheet; if (field_) { s = fields.get(key) ?? new Sheet(); fields.set(key, s); } else s = sheet('flat', xs[0], zs[0]);
    const cut = (Q: P2[], ax: 0 | 1, v: number, sg: number) => { const o: P2[] = []; Q.forEach((b, i) => { const e = Q[(i + 1) % Q.length], db = (b[ax] - v) * sg, de = (e[ax] - v) * sg; if (db >= 0) o.push(b); if (db * de < 0) { const k = db / (db - de); o.push([b[0] + (e[0] - b[0]) * k, b[1] + (e[1] - b[1]) * k]); } }); return o; };
    for (let x = Math.floor(Math.min(...xs) / G) * G; x < Math.max(...xs); x += G) { const A = cut(cut(P, 0, x, 1), 0, x + G, -1); if (A.length < 3) continue; for (let z = Math.floor(Math.min(...zs) / G) * G; z < Math.max(...zs); z += G) {
      const Q = cut(cut(A, 1, z, 1), 1, z + G, -1); if (Q.length < 3) continue; const o = s.pos.length / 3; for (const [u, v] of Q) { if (!field_ && y === undefined) s.even.push(s.pos.length / 3); s.pos.push(u, y ?? field.height(u, v) + up, v); if (field_) s.uv.push(u * nx + v * nz, 0); else c.set(hex).toArray(s.col, s.col.length); }
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(Q.map(([u, v]) => new THREE.Vector2(u, v)), [])) { const [b, d, e] = [Q[i], Q[j], Q[k]], flip = (d[0] - b[0]) * (e[1] - b[1]) - (d[1] - b[1]) * (e[0] - b[0]) > 0; s.idx.push(o + i, o + (flip ? k : j), o + (flip ? j : k)); }
    } }
  };
  const lay = (way: LandWay, q: number) => {
    const line = curve(way.p), n = Math.max(2, Math.round(line.getLength() / 2)), M = way.w > 7 ? 6 : 4, paved = way.t in PAVED, lift = 0.045 + RANK[way.t] * 0.011 + (q % 9) * 0.0011; line.arcLengthDivisions = n * 2;
    const add = (l0: number, l1: number, m: number, up: number, hex?: string, soft = false) => {
      let s: Sheet | null = null, o = 0, len = 0, px = 0, pz = 0, cell = '';
      for (let i = 0; i <= n; i++) {
        const a = line.getPointAt(i / n), t = line.getTangentAt(i / n); if (i) len += Math.hypot(a.x - px, a.z - pz); px = a.x; pz = a.z;
        const here = `${Math.floor(a.x / CELL)}|${Math.floor(a.z / CELL)}`, row = () => { for (let j = 0; j <= m; j++) { let l = l0 + ((l1 - l0) * j) / m; if (soft && (j === 0 || j === m)) l *= 0.86 + 0.28 * Math.abs(Math.sin(i * 1.7 + j)); const x = a.x - t.z * l, z = a.z + t.x * l; s!.pos.push(x, field.height(x, z) + lift + up, z); if (hex || !paved) s!.col.push(...c.set(hex ?? way.c ?? FLAT[way.t as keyof typeof FLAT]).toArray()); else { s!.uv.push(way.line ? l : l + 40, len); s!.lk.push(NAM_LOOK[PAVED[way.t as keyof typeof PAVED]]); s!.wr.push(0, 0, 900); } } };
        // 칸이 바뀌면 앞 칸에 한 줄을 더 놓아 끊기지 않게 한다
        if (s && here !== cell) { row(); link(s, o, m); s = null; }
        if (!s) { s = sheet(paved && !hex ? 'paved' : 'flat', a.x, a.z); o = s.pos.length / 3; cell = here; row(); } else { row(); link(s, o, m); }
      }
    };
    const link = (s: Sheet, _o: number, m: number) => { const b = s.pos.length / 3 - (m + 1), a = b - (m + 1); for (let j = 0; j < m; j++) s.idx.push(a + j, a + j + 1, b + j, a + j + 1, b + j + 1, b + j); };
    add(-way.w / 2, way.w / 2, M, 0, undefined, way.t === 'sand' || way.t === 'earth');
    if (way.edge) for (const e of [-1, 1]) add(e * (way.w / 2) - 0.08, e * (way.w / 2) + 0.08, 1, 0.012, '#a9a69b');
  };
  for (const [q, a] of AREAS.entries()) if (close(field, a.p)) { if (pace.due) await pace.rest(); plot(a, q); }
  for (const [q, w] of WAYS.entries()) if (close(field, w.p)) { if (pace.due) await pace.rest(); lay(w, q); }

  if (close(field, JUNCTION[0])) {
    // 갈림목의 붉은 바닥과 고운 곡선 노면, 흰 점선
    const s = sheet('paved', ...JUNCTION[0]), y = YEOJUBO.y, o = s.pos.length / 3; for (const [x, z] of JUNCTION) { s.pos.push(x, y - 0.014, z); s.uv.push(x - 26000, z - 23400); s.lk.push(NAM_LOOK.brickPlain); s.wr.push(0, 0, 900); }
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(JUNCTION.map(([x, z]) => new THREE.Vector2(x, z)), [])) { const P = (i: number) => JUNCTION[i], up = (P(b)[0] - P(a)[0]) * (P(d)[1] - P(a)[1]) - (P(b)[1] - P(a)[1]) * (P(d)[0] - P(a)[0]) < 0; s.idx.push(o + a, o + (up ? b : d), o + (up ? d : b)); }
    const line = curve(BEND.flatMap(([x, z]) => [x, z])), n = 72, M = 6; let len = 0, last: THREE.Vector3 | null = null; line.arcLengthDivisions = 400;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = line.getPointAt(u), t = line.getTangentAt(u), k = line.getUtoTmapping(u, 0) * (BEND.length - 1), j = Math.min(BEND.length - 2, Math.floor(k)), f = k - j, mix = (q: number) => BEND[j][q] + (BEND[j + 1][q] - BEND[j][q]) * f, l = mix(2), r = mix(3); if (last) len += a.distanceTo(last); last = a.clone();
      for (let q = 0; q <= M; q++) { const e = l + ((r - l) * q) / M; s.pos.push(a.x - t.z * e, y + 0.021, a.z + t.x * e); s.uv.push(e, len); s.lk.push(NAM_LOOK.brick); s.wr.push(0, 0, mix(4) - 1.5); }
      if (i) { const b = s.pos.length / 3 - (M + 1), p = b - (M + 1); for (let q = 0; q < M; q++) s.idx.push(p + q, p + q + 1, b + q, p + q + 1, b + q + 1, b + q); }
    }
  }
  // 칠한 줄과 경계석: 2m 마다 끊어 바닥을 따라간다. 여주보 갈림목의 붉은 바닥 위는 노면 높이에 맞춘다. 폭이 1m 를 넘는 것은 칠한 칸이라 줄보다 조금 낮다
  {
    const kerb = '#b4b2a8', at = (x: number, z: number) => Math.max(field.height(x, z) + 0.125, Math.abs(x - YEOJUBO.x) < 40 && Math.abs(z - YEOJUBO.z) < 60 && (field.route.nearest(x, z, 9)?.d ?? 9) < 9 ? YEOJUBO.y + 0.03 : 0);
    for (const [hex, w, p, over = 0] of MARKS) {
      if (!close(field, p)) continue; if (pace.due) await pace.rest(); const d = sheet('flat', p[0], p[1]), dip = (w > 1 ? -0.008 : 0) + over;
      const P: [number, number, number, number][] = []; for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1, m = Math.max(1, Math.ceil(l / 2)); for (let k = i ? 1 : 0; k <= m; k++) P.push([p[i] + (dx * k) / m, p[i + 1] + (dz * k) / m, dx / l, dz / l]); }
      c.set(hex); const o = d.pos.length / 3, high = hex === kerb, up = high ? 0.06 : 0, K = high ? 4 : 2; P.forEach(([x, z, tx, tz], i) => { const q = P[i + 1] ?? P[i], l = Math.hypot(tx + q[2], tz + q[3]) || 1, nx = (-(tz + q[3]) / l) * (w / 2), nz = ((tx + q[2]) / l) * (w / 2), h = at(x, z) + up + dip; for (const [e, y1] of high ? [[-1, -0.25], [-1, 0], [1, 0], [1, -0.25]] : [[-1, 0], [1, 0]]) { d.pos.push(x + nx * e, h + y1, z + nz * e); c.toArray(d.col, d.col.length); } if (i) for (let j = 0; j < K - 1; j++) { const b = o + i * K + j; d.idx.push(b - K, b - K + 1, b, b - K + 1, b + 1, b); } });
    }
  }
  for (const [k, s] of fields) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2)); g.setIndex(s.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, plotMaterial(k.split('|')[0] as PlotKind)); m.receiveShadow = m.userData.floor = true; group.add(m); }
  await pace.rest(); group.add(buildHouses67(field)); await pace.rest(); const inn = buildInn67(field); if (inn) group.add(inn);
  const paving = pavingMaterial(ground, noise), flat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 }), 0.9);
  for (const [k, s] of sheets) { if (pace.due) await pace.rest(); const p = k.startsWith('paved'), g = await s.build(pace, p, (x, z) => [(field.height(x + 2, z) - field.height(x - 2, z)) / 4, (field.height(x, z + 2) - field.height(x, z - 2)) / 4]); if (g.attributes.normal.getY(0) < 0) { g.index!.array.reverse(); g.computeVertexNormals(); } const m = new THREE.Mesh(g, p ? paving : flat); m.receiveShadow = m.userData.floor = true; group.add(m); }
  await pace.rest(); group.add(buildCity67(field, paving, flat)); await pace.rest();
  creeks(field, group);
  return group;
}

/** 지형표보다 좁은 개울: 흙빛 물과 젖은 가장자리. 폭은 자리마다 조금씩 다르다 */
function creeks(field: TerrainField, group: THREE.Group) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), tone = ['#6f6a4a', '#5c553d', '#4c4a38', '#4c4a38', '#5c553d', '#6f6a4a'];
  for (const { w, p } of CREEKS) {
    if (!close(field, p)) continue; const line = curve(p), n = Math.max(2, Math.round(line.getLength() / 3)); line.arcLengthDivisions = n * 2;
    for (let i = 0; i <= n; i++) {
      const a = line.getPointAt(i / n), t = line.getTangentAt(i / n), k = (w / 2) * (1 + 0.24 * Math.sin(i * 0.61) + 0.14 * Math.sin(i * 1.73)) * Math.min(1, 0.35 + Math.min(i, n - i) * 0.25);
      [-1.35, -1, -0.4, 0.4, 1, 1.35].forEach((e, j) => { const x = a.x - t.z * e * k, z = a.z + t.x * e * k; pos.push(x, field.height(x, z) + (j === 0 || j === 5 ? 0.01 : 0.05), z); c.set(tone[j]).toArray(col, col.length); });
      if (i) { const b = pos.length / 3 - 6, q = b - 6; for (let j = 0; j < 5; j++) idx.push(q + j, q + j + 1, b + j, q + j + 1, b + j + 1, b + j); }
    }
  }
  if (!idx.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.index!.array.reverse(); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); m.receiveShadow = true; group.add(m);
}

/** 길과 개울 위에는 풀과 나무를 심지 않는다 */
export function landCover(field: TerrainField): (x: number, z: number) => boolean {
  if (!mine(field)) return () => false;
  const C = 0.6, set = new Set<number>(), key = (x: number, z: number) => Math.floor(x / C) * 200000 + Math.floor(z / C);
  for (const { w, p } of [...WAYS.filter((q) => q.t !== 'sand'), ...CREEKS.map((q) => ({ ...q, w: q.w * 1.2 }))]) {
    if (!close(field, p)) continue; const line = curve(p), n = Math.ceil(line.getLength() / 0.5), r = w / 2 + 0.15; line.arcLengthDivisions = Math.min(4000, n);
    const P = line.getSpacedPoints(n); for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l; for (let o = -r; o <= r; o += 0.5) set.add(key(a.x - tz * o, a.z + tx * o)); }
  }
  const yards = [...AREAS, { t: 'red' as const, p: JUNCTION.flat() }].filter((a) => close(field, a.p)).map(({ t, p }) => { const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2 === 1); return { bare: t === 'sward' ? 0.5 : t === 'rows' ? 0.6 : t === 'barren' ? 0.85 : t === 'reeds' ? 0 : 1, xs, zs, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }; });
  const yard = (x: number, z: number) => yards.some(({ bare, xs, zs, box }) => { if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return false; let o = false; for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) if (zs[i] > z !== zs[j] > z && x < ((xs[j] - xs[i]) * (z - zs[i])) / (zs[j] - zs[i]) + xs[i]) o = !o; return o && Math.abs(Math.sin(Math.floor(x * 2) * 12.99 + Math.floor(z * 2) * 78.2)) < bare; });
  const city = cityCover(field);
  return (x, z) => set.has(key(x, z)) || yard(x, z) || houseCells(x, z) || city(x, z);
}
