import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { landCover } from './namhangang-67';
import { PLAZA, YEOJUBO, YEOJU_PIERS, yeojuAt, yeojuCross } from '../sections/namhangang-weirs-2';
import { loadBuildingKit, type BuildingKit } from './buildings-kit';
import { cyl, merge, tint } from './geo';
import { gangcheonCover } from './namhangang-weirs-3';
import { coating, foamFace } from './namhangang-weirs';
import { yeojuProps } from './namhangang-props';
import { weathered } from './weather';

/** 여주보. 모형은 scripts/assets/yeojubo.py 가 만들고, 여기서는 놓기, 거리마다의 모습, 넘는 물, 보 어귀의 둥근 광장을 맡는다. 자리와 근거는 sections/namhangang-weirs-2.ts */
/** 부분마다 [가까운 모습의 끝, 중간 모습의 끝](m). 부분의 가운데에서 잰다. 보는 멀리서도 보여 사라지지 않는다 */
const REACH: [RegExp, number, number][] = [[/deck/, 85, 320], [/piers/, 260, 800], [/gates/, 230, 700], [/power|bank/, 80, 320], [/sail|legs/, 120, 600], [/ring/, 110, 420], [/hall|lookout/, 130, 520], [/cert|booth/, 40, 160]];
/** 모형의 상판은 게임이 까는 포장 바로 밑에 둔다 */
const Y0 = YEOJUBO.y - 0.035;
let coat: THREE.Material | undefined;
const here = (field: TerrainField) => { const [x, z] = yeojuAt(300, 210); return !!field.data.def.crests && !!field.route.nearest(x, z, 1500); };

/** 열두 칸의 넘는 물. u 는 가운데 선에서 하류로 잰 거리 */
function falls() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], drop = YEOJUBO.low - YEOJUBO.y;
  const prof: [number, number][] = [[8.3, -8.77], [9.3, -8.84], [9.85, -9.5], [10.25, -11.2], [10.5, drop + 0.08], [12.6, drop + 0.07]];
  for (let k = 0; k < 12; k++) {
    const a = YEOJU_PIERS[k] + 1.65, b = YEOJU_PIERS[k + 1] - 1.65, o = pos.length / 3, N = 6;
    for (let i = 0; i <= N; i++) { const e = a + ((b - a) * i) / N; let run = 0; prof.forEach(([u, y], j) => { if (j) run += Math.hypot(u - prof[j - 1][0], y - prof[j - 1][1]); const [x, z] = yeojuAt(...yeojuCross(e, u)); pos.push(x, YEOJUBO.y + y, z); uv.push(((e - a) * 1.25 + k * 3.1) / 5, -run / 4); }); }
    for (let i = 0; i < N; i++) for (let j = 0; j < prof.length - 1; j++) { const q = o + i * prof.length + j; idx.push(q, q + 1, q + prof.length, q + 1, q + prof.length + 1, q + prof.length); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** 보 어귀의 둥근 광장: 베이지 포장에 짙은 테 둘, 가운데 풀밭과 흰 표석, 흰 막 천막 둘, 남동쪽 들머리 길 */
function plaza(field: TerrainField, group: THREE.Group) {
  const { x: cx, z: cz } = PLAZA, y = (x: number, z: number) => field.height(x, z) + 0.05, std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true, ...o });
  const lay = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, R = [6, 6.3, 6.3, 9, 11.5, 14.1, 14.1, 14.9, 14.9, 17.3, 19.4, 19.4, 20.2, 20.2, 22.6, 24.7, 24.7, 25], tone = ['#8a857a', '#aba08c', '#6f6a60', '#aba08c', '#6f6a60', '#aba08c', '#8a857a'], band = [0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 6, 6], N = 72;
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  R.forEach((r, i) => { for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; pos.push(x, y(x, z), z); c.set(tone[band[i]]).toArray(col, col.length); } });
  for (let i = 0; i < R.length - 1; i++) if (R[i + 1] > R[i]) for (let k = 0; k < N; k++) { const q = i * (N + 1) + k; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  const way = PLAZA.way, o = pos.length / 3; way.forEach(([x, z], i) => { const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 2, nz = ((b[0] - a[0]) / l) * 2; for (const e of [1, -1]) { const px = x + nx * e, pz = z + nz * e; pos.push(px, y(px, pz) - 0.01, pz); c.set('#aba08c').toArray(col, col.length); } if (i) { const q = o + i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.index!.array.reverse(); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, weathered(std(lay), 0.8)); m.receiveShadow = m.userData.floor = true; group.add(m);
  // 천막: 칸마다 봉긋한 흰 막과 가는 은빛 기둥
  const cloth: number[] = [], ci: number[] = [], solid: THREE.BufferGeometry[] = [], M4 = new THREE.Matrix4(), base = y(cx + 18, cz + 6);
  for (const [a0, a1] of PLAZA.tents) for (let k = 0; k < 5; k++) {
    const U = 8, V = 4, q = cloth.length / 3, at = (u: number, v: number) => { const a = ((a0 + ((a1 - a0) * (k + u)) / 5) * Math.PI) / 180, r = 16 + 4.6 * v; return [cx + Math.cos(a) * r, base + 2.5 + 0.75 * (1 - v) + 0.65 * Math.sin(Math.PI * u) * (1 - 0.35 * v) - 0.35 * Math.sin(Math.PI * v), cz + Math.sin(a) * r]; };
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) cloth.push(...at(i / U, j / V));
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const n = q + i * (V + 1) + j; ci.push(n, n + 1, n + V + 1, n + 1, n + V + 2, n + V + 1); }
    for (const u of k === 4 ? [0, 1] : [0]) for (const v of [0, 1]) { const [x, h, z] = at(u, v), b = y(x, z); solid.push(cyl(0.05, 0.05, h - b + 0.1, 8, '#b9bcbb', M4.makeTranslation(x, (h + b) / 2, z).clone())); }
  }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(cloth, 3)); t.setIndex(ci); t.computeVertexNormals();
  const tent = new THREE.Mesh(t, new THREE.MeshStandardMaterial({ color: '#e6e5df', roughness: 0.7, metalness: 0, side: THREE.DoubleSide })); tent.castShadow = tent.receiveShadow = true; group.add(tent);
  // 가운데 흰 표석(모양은 어림)과 북동쪽의 긴 의자
  solid.push(cyl(0.9, 1.05, 0.3, 20, '#b7b3a9', M4.makeTranslation(cx, y(cx, cz) + 0.12, cz).clone()), cyl(0.28, 0.42, 1.7, 14, '#d9d7d0', M4.makeTranslation(cx, y(cx, cz) + 1.1, cz).clone()));
  for (const a of [-80, -66, -52, -38]) { const r = (a * Math.PI) / 180, x = cx + Math.cos(r) * 22, z = cz + Math.sin(r) * 22, w = new THREE.Matrix4().makeRotationY(-r + Math.PI / 2).setPosition(x, y(x, z) + 0.42, z); solid.push(tint(new THREE.BoxGeometry(1.6, 0.08, 0.42), '#6a4d3a', w)); for (const e of [-0.6, 0.6]) solid.push(tint(new THREE.BoxGeometry(0.1, 0.42, 0.36), '#6d6f6e', w.clone().multiply(M4.makeTranslation(e, -0.22, 0)))); }
  const s = new THREE.Mesh(merge(solid), weathered(std({ roughness: 0.75 }), 0.6)); s.castShadow = s.receiveShadow = true; group.add(s);
}

/** 모형 가운데 name 에 맞는 부분이 바닥에 놓인 자리(0.5m 칸). 좌표는 모형의 기준점에서 잰 x, z */
export function footprint(kit: BuildingKit, name: RegExp): (x: number, z: number) => boolean {
  const C = 0.5, set = new Set<number>(), key = (x: number, z: number) => Math.floor((x + 2000) / C) * 100000 + Math.floor((z + 2000) / C);
  for (const [n_, lods] of kit.geo) {
    if (!name.test(n_)) continue; const g = lods[lods.length - 1], p = g.attributes.position, id = g.index!, d = (g.userData.c ?? lods[0].userData.c ?? new THREE.Vector3()) as THREE.Vector3, at = (i: number) => [p.getX(id.getX(i)) + d.x, p.getZ(id.getX(i)) + d.z];
    for (let i = 0; i < id.count; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], n = Math.min(400, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])) / 0.4) || 1); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) set.add(key(a[0] + ((b[0] - a[0]) * u + (c[0] - a[0]) * v) / n, a[1] + ((b[1] - a[1]) * u + (c[1] - a[1]) * v) / n)); }
  }
  return (x, z) => set.has(key(x, z));
}
/** 바닥과 건물이 놓인 자리. 풀과 나무가 뚫고 나오지 않게 심기 전에 가린다 */
export async function yeojuCover(field: TerrainField, base: string): Promise<(x: number, z: number) => boolean> {
  const land = landCover(field), gang = await gangcheonCover(field, base), rest = (x: number, z: number) => land(x, z) || gang(x, z);
  if (!here(field)) return rest;
  const own = footprint(await loadBuildingKit(base, 'yeojubo'), /^f-|k-(bank|hall|lookout|cert|sail|power|legs)/);
  return (x, z) => { const r = Math.hypot(x - PLAZA.x, z - PLAZA.z); return (r < 25.4 && r > 6.2) || (r < 1.6) || own(x - YEOJUBO.x, z - YEOJUBO.z) || rest(x, z); };
}

/** 모형의 부분을 거리마다의 모습(LOD)으로 놓는다 */
export function placer(group: THREE.Group, kit: BuildingKit, reach: [RegExp, number, number][], tier: Tier, coat: THREE.Material) {
  const low = tier.name === 'low', k = low ? 0.5 : 1;
  return (name: string, x: number, y: number, z: number, turn = 0) => {
    const lods = kit.geo.get(name)!, r = reach.find(([q]) => q.test(name))!, lod = new THREE.LOD(), o = (lods[0].userData.c ??= (() => { const c = lods[0].boundingBox!.getCenter(new THREE.Vector3()); for (const g of lods) g.translate(-c.x, -c.y, -c.z); return c; })()) as THREE.Vector3;
    lod.position.copy(o).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(new THREE.Vector3(x, y, z)); lod.rotation.y = turn;
    lods.forEach((g, i) => { if (low && !i) return; const m = new THREE.Mesh(g, coat); m.castShadow = m.receiveShadow = true; lod.addLevel(m, i < (low ? 2 : 1) ? 0 : r[i as 1 | 2] * k, 0.05); });
    lod.traverse((m) => m.layers.enable(1)); group.add(lod);
  };
}

export async function buildYeojubo(field: TerrainField, base: string, tier: Tier, keep: Set<unknown>) {
  const group = new THREE.Group(); if (!here(field)) return group;
  const kit: BuildingKit = await loadBuildingKit(base, 'yeojubo'); coat ??= coating(kit.gain); for (const x of [...kit.all, coat]) keep.add(x);
  const put = placer(group, kit, REACH, tier, coat);
  for (const name of kit.geo.keys()) {
    if (name === 'k-booth') continue; // 부스는 인증센터 목록(sections/cert-centers.ts)이 세운다
    if (name[0] === 'f') { const m = new THREE.Mesh(kit.geo.get(name)![0], coat); m.position.set(YEOJUBO.x, Y0, YEOJUBO.z); m.receiveShadow = m.userData.floor = true; m.layers.enable(1); group.add(m); } else put(name, YEOJUBO.x, Y0, YEOJUBO.z);
  }
  const water = new THREE.Mesh(falls(), weathered(new THREE.MeshStandardMaterial({ map: foamFace(), roughness: 0.55, transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0.3)); water.renderOrder = 9; water.receiveShadow = true; water.layers.enable(1); group.add(water);
  // 서쪽 물가의 어도 두 칸에 담긴 물
  const pool: number[] = [], pi: number[] = []; for (const [[a, b], [c, d]] of [[[3.5, 96.7], [23, 62.7]], [[45, 30.2], [81, -7.8]]]) { const l = Math.hypot(c - a, d - b), x = (-(d - b) / l) * 2.3, y = ((c - a) / l) * 2.3, o = pool.length / 3; for (const [e, n] of [[a + x, b + y], [a - x, b - y], [c + x, d + y], [c - x, d - y]]) { const [px, pz] = yeojuAt(e, n); pool.push(px, YEOJUBO.y - 8.4, pz); } pi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pool, 3)); pg.setIndex(pi); pg.computeVertexNormals(); const ladder = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: '#33494a', roughness: 0.3, metalness: 0, side: THREE.DoubleSide })); ladder.receiveShadow = true; group.add(ladder);
  plaza(field, group); group.add(yeojuProps((x, z) => field.height(x, z)));
  return group;
}
