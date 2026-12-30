import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { GANGCHEON, GANG_PIERS, gangAt, gangCross } from '../sections/namhangang-weirs-3';
import { loadBuildingKit } from './buildings-kit';
import { bridgeCover } from './namhangang-bridges';
import { certYardCover } from './namhangang-certs';
import { coating, foamFace } from './namhangang-weirs';
import { footprint, placer } from './namhangang-weirs-2';
import { weathered } from './weather';

/** 강천보와 한강문화관, 인증센터. 모형은 scripts/assets/gangcheonbo.py 가 만들고 여기서는 놓기와 넘는 물만 맡는다. 자리와 근거는 sections/namhangang-weirs-3.ts */
const REACH: [RegExp, number, number][] = [[/deck/, 85, 320], [/piers/, 240, 800], [/gates/, 230, 700], [/masts/, 170, 800], [/power/, 120, 500], [/hall/, 160, 700], [/grounds/, 60, 260], [/ramp/, 70, 300], [/cert|booth/, 40, 160]];
/** 모형의 상판과 비탈은 게임이 까는 포장 바로 밑에 둔다 */
const Y0 = GANGCHEON.y - 0.035;
let coat: THREE.Material | undefined;
const here = (field: TerrainField) => { const [x, z] = gangAt(200, 20); return !!field.data.def.crests && !!field.route.nearest(x, z, 900); };

/** 일곱 칸의 넘는 물. u 는 가운데 선에서 하류로 잰 거리 */
function falls() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], drop = GANGCHEON.low - GANGCHEON.y;
  const prof: [number, number][] = [[4.2, -8.86], [5.6, -8.78], [6.6, -9.35], [7.1, -11.2], [7.35, drop + 0.08], [9.6, drop + 0.07]];
  for (let k = 1; k < 8; k++) {
    const a = GANG_PIERS[k] + 2.9, b = GANG_PIERS[k + 1] - 2.9, o = pos.length / 3, N = 6;
    for (let i = 0; i <= N; i++) { const e = a + ((b - a) * i) / N; let run = 0; prof.forEach(([u, y], j) => { if (j) run += Math.hypot(u - prof[j - 1][0], y - prof[j - 1][1]); const [x, z] = gangAt(...gangCross(e, u)); pos.push(x, GANGCHEON.y + y, z); uv.push(((e - a) * 1.06 + k * 3.1) / 5, -run / 4); }); }
    for (let i = 0; i < N; i++) for (let j = 0; j < prof.length - 1; j++) { const q = o + i * prof.length + j; idx.push(q, q + 1, q + prof.length, q + 1, q + prof.length + 1, q + prof.length); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** 바닥과 건물이 놓인 자리에는 풀과 나무를 심지 않는다 */
export async function gangcheonCover(field: TerrainField, base: string): Promise<(x: number, z: number) => boolean> {
  const cert = await certYardCover(field, base), decks = await bridgeCover(field, base), yard = (x: number, z: number) => cert(x, z) || decks(x, z); if (!here(field)) return yard;
  const own = footprint(await loadBuildingKit(base, 'gangcheonbo'), /^f-|k-(hall|cert|power|ramp|grounds)/), c = Math.cos(GANGCHEON.turn), s = Math.sin(GANGCHEON.turn);
  return (x, z) => { const u = x - GANGCHEON.x, v = z - GANGCHEON.z; return own(u * c - v * s, u * s + v * c) || yard(x, z); };
}

export async function buildGangcheon(field: TerrainField, base: string, tier: Tier, keep: Set<unknown>) {
  const group = new THREE.Group(); if (!here(field)) return group;
  const kit = await loadBuildingKit(base, 'gangcheonbo'); coat ??= coating(kit.gain); for (const x of [...kit.all, coat]) keep.add(x);
  const put = placer(group, kit, REACH, tier, coat), { x, z, turn } = GANGCHEON;
  for (const name of kit.geo.keys()) {
    if (name === 'k-booth') continue; // 부스는 인증센터 목록(sections/cert-centers.ts)이 세운다
    if (name[0] === 'f') { const m = new THREE.Mesh(kit.geo.get(name)![0], coat); m.position.set(x, Y0, z); m.rotation.y = turn; m.receiveShadow = m.userData.floor = true; m.layers.enable(1); group.add(m); } else put(name, x, /^k-deck/.test(name) ? Y0 - 0.03 : Y0, z, turn); // 상판은 첫머리에서도 자전거길 포장보다 낮아야 줄과 바닥이 겹치지 않는다
  }
  const water = new THREE.Mesh(falls(), weathered(new THREE.MeshStandardMaterial({ map: foamFace(), roughness: 0.55, transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0.3)); water.renderOrder = 9; water.receiveShadow = true; water.layers.enable(1); group.add(water);
  return group;
}
