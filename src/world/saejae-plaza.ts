import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { CERT_YARDS } from '../sections/namhangang-certs';
import { loadBuildingKit } from './buildings-kit';
import { coating } from './namhangang-weirs';
import { footprint, placer } from './namhangang-weirs-2';

/** 새재 0km 의 탄금대 광장. 남한강 끝(437번)의 광장 모형과 자리 표를 그대로 읽어 새재 좌표로 옮겨 놓는다.
 *  두 노선이 같은 바닥과 시설을 쓰므로 이어 달릴 때 색과 줄이 바뀌지 않는다. 모양을 고칠 때는 남한강 쪽(scripts/assets/namhangang_certs.py, sections/namhangang-certs.ts)만 고친다 */
const ID = 'namhangang-certs', FROM: [number, number] = [37.538, 127.31] /* 남한강 좌표의 원점 */, YARD = CERT_YARDS.find((y) => y.floor === 'f-tan')!, RAD = Math.PI / 180;
const REACH: [RegExp, number, number][] = [[/stairs|shelter|mast/, 60, 220], [/way|promise|guide|screen|lamp|limit|lograil/, 35, 130], [/./, 25, 90]];
let coat: THREE.Material | undefined, ground: THREE.Material | undefined;

/** 남한강의 [x, z] 를 이 노선의 [x, z] 로, 그리고 거꾸로 */
function frames(field: TerrainField) {
  const [la, lo] = field.data.vector.origin, k = Math.cos(la * RAD) / Math.cos(FROM[0] * RAD), dx = (FROM[1] - lo) * 111320 * Math.cos(la * RAD), dz = (la - FROM[0]) * 110988;
  return { k, to: (x: number, z: number): [number, number] => [x * k + dx, z + dz], back: (x: number, z: number): [number, number] => [(x - dx) / k, z - dz] };
}
const here = (field: TerrainField) => field.route.nearest(...frames(field).to(...YARD.at), 60);

/** 광장과 왼쪽 잔디밭의 땅을 남한강 끝처럼 길 높이로 고른다. 높이 자료는 30m 칸이라 옆 탄금대 언덕이 섞여 있다. 장면을 짓기 전에 부른다 */
export function levelPlaza(field: TerrainField) {
  const h = here(field); if (!h) return; const { to } = frames(field), y = field.route.at(0).y - 0.12;
  for (const [u, v, r, up = 0] of YARD.level ?? []) { const [x, z] = to(u, v); field.pads.push({ x, z, r, y: y + up }); }
  for (const [s, lat, r] of [[0, -14, 9], [18, -12, 11], [38, -9, 8]]) { const p = field.route.offset(s, lat); field.pads.push({ x: p.x, z: p.z, r, y: field.route.at(s).y - 0.12 }); }
}

/** 풀과 나무를 비울 자리: 광장 바닥과 쉼터, 돌계단 */
export async function plazaCover(field: TerrainField, base: string): Promise<((x: number, z: number) => boolean) | null> {
  if (!here(field)) return null;
  const hit = footprint(await loadBuildingKit(base, ID), /^f-tan$/), { back } = frames(field), stairs = YARD.props.find(([n]) => n === 'k-stairs')!;
  return (x, z) => { const [u, v] = back(x, z); if (Math.hypot(u - YARD.at[0], v - YARD.at[1]) > 40) return false; const t = stairs[3] * RAD, a = u - stairs[1], b = v - stairs[2]; return hit(u - YARD.at[0], v - YARD.at[1]) || (Math.abs(a * Math.sin(t) - b * Math.cos(t)) < 13 && Math.abs(a * Math.cos(t) + b * Math.sin(t)) < 1.6); };
}

export async function buildPlaza(field: TerrainField, base: string, tier: Tier, keep: Set<unknown>, /** 그린 땅의 높이 */ land: (x: number, z: number) => number | undefined) {
  const group = new THREE.Group(); if (!here(field)) return group;
  const kit = await loadBuildingKit(base, ID), { to } = frames(field), at = to(...YARD.at);
  coat ??= coating(kit.gain); if (!ground) { ground = coating(kit.gain); ground.polygonOffset = true; ground.polygonOffsetFactor = -3; ground.polygonOffsetUnits = -14; } /* 길 포장보다 앞에 보이게 */ for (const x of [...kit.all, coat, ground]) keep.add(x);
  const put = placer(group, kit, REACH, tier, coat);
  /** 자전거길 가까이는 길 높이, 멀어지면 땅 */
  const level = (x: number, z: number) => { const g = Math.max(field.height(x, z), land(x, z) ?? -Infinity), h = field.route.nearest(x, z, 14); if (!h) return g; const y = field.route.at(h.s).y; return Math.abs(y - g) > 2.5 ? g : Math.max(g, y + (g - y) * Math.min(1, Math.max(0, (h.d - 5) / 8))); };
  const src = kit.geo.get(YARD.floor)![0], g = src.clone(), p = src.attributes.position as THREE.BufferAttribute, q = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const [x, z] = to(p.getX(i) + YARD.at[0], p.getZ(i) + YARD.at[1]); q.set([x - at[0], level(x, z) + p.getY(i), z - at[1]], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.computeBoundingSphere(); g.computeBoundingBox();
  const m = new THREE.Mesh(g, ground); m.position.set(at[0], 0, at[1]); m.receiveShadow = m.userData.floor = true; m.layers.enable(1); group.add(m);
  for (const [name, u, v, f, up = 0] of YARD.props) { const [x, z] = to(u, v), a = f * RAD; put(name, x, level(x, z) + 0.03 + up, z, Math.atan2(Math.sin(a), -Math.cos(a))); }
  return group;
}
