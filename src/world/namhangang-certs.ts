import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { CERT_YARDS, type CertYard } from '../sections/namhangang-certs';
import { loadBuildingKit } from './buildings-kit';
import { binaeProps } from './namhangang-props';
import { coating } from './namhangang-weirs';
import { footprint, placer } from './namhangang-weirs-2';

/** 인증센터 셋의 둘레: 바닥은 땅과 자전거길 높이를 따라 깔고, 물건은 저마다 선 자리의 땅에 놓는다. 자리와 근거는 sections/namhangang-certs.ts */
const ID = 'namhangang-certs', REACH: [RegExp, number, number][] = [[/cafe|house|annex|hall|quay/, 90, 420], [/bridge|stairs|shelter|totem|mast/, 60, 220], [/way|promise|guide|screen|lamp|limit|yield|cctv|pole|lograil/, 35, 130], [/./, 25, 90]];
let coat: THREE.Material | undefined, ground: THREE.Material | undefined;
const here = (field: TerrainField) => CERT_YARDS.filter((y) => field.route.nearest(...y.at, 60) && field.data.def.id === 'namhangang');

export async function certYardCover(field: TerrainField, base: string): Promise<(x: number, z: number) => boolean> {
  const on = here(field); if (!on.length) return () => false;
  const kit = await loadBuildingKit(base, ID), floors = on.map((y) => ({ y, hit: footprint(kit, new RegExp(`^${y.floor}$`)) })), big = on.flatMap((y) => y.props.filter(([n]) => /cafe|house|annex|hall|stairs|shelter/.test(n)));
  const R: Record<string, [number, number]> = { 'k-cafe': [11.9, 6.6], 'k-house': [11, 9.5], 'k-hallA': [12.6, 4.6], 'k-hallB': [11, 4.1], 'k-annex': [6, 3], 'k-stairs': [1.6, 13], 'k-shelter': [4, 5] };
  return (x, z) => floors.some(({ y, hit }) => Math.hypot(x - y.at[0], z - y.at[1]) < 190 && hit(x - y.at[0], z - y.at[1])) || big.some(([n, a, b, f]) => { const t = (f * Math.PI) / 180, u = x - a, v = z - b, s = Math.sin(t), c = -Math.cos(t), front = u * s + v * c, across = u * c - v * s, [w, d] = R[n]; return Math.abs(across) < w && Math.abs(front) < d; });
}

export async function buildCertYards(field: TerrainField, base: string, tier: Tier, keep: Set<unknown>, /** 그린 땅의 높이 */ land: (x: number, z: number) => number | undefined) {
  const group = new THREE.Group(), on = here(field); if (!on.length) return group;
  const kit = await loadBuildingKit(base, ID); coat ??= coating(kit.gain); if (!ground) { ground = coating(kit.gain); ground.polygonOffset = true; ground.polygonOffsetFactor = -3; ground.polygonOffsetUnits = -14; } /* 지도의 길 포장보다 앞에 보이게 */ for (const x of [...kit.all, coat, ground]) keep.add(x);
  const put = placer(group, kit, REACH, tier, coat);
  /** 자전거길 가까이는 길 높이, 멀어지면 땅 */
  const level = (x: number, z: number) => { const g = Math.max(field.height(x, z), land(x, z) ?? -Infinity), h = field.route.nearest(x, z, 14); if (!h || Math.abs(field.route.at(h.s).y - g) > 2.5) return g; /* 다리 밑은 땅 */ const q = Math.min(1, Math.max(0, (h.d - 5) / 8)); return Math.max(g, field.route.at(h.s).y + (g - field.route.at(h.s).y) * q); };
  const yard = (y: CertYard) => {
    const flat = field.route.at(field.route.nearest(...y.at, 60)!.s).y;
    const src = kit.geo.get(y.floor)![0], g = src.clone(), p = (src.attributes.position as THREE.BufferAttribute), q = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + y.at[0], z = p.getZ(i) + y.at[1]; q.set([p.getX(i), level(x, z) + p.getY(i), p.getZ(i)], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, ground); m.position.set(y.at[0], 0, y.at[1]); m.receiveShadow = m.userData.floor = true; m.layers.enable(1); group.add(m);
    for (const [name, x, z, f, up = 0] of y.props) { const a = (f * Math.PI) / 180; put(name, x, /quay|brook/.test(name) ? 0 : (name === 'k-bridge' ? flat : level(x, z)) + 0.03 + up, z, Math.atan2(Math.sin(a), -Math.cos(a))); }
  };
  on.forEach(yard); if (on.some((y) => y.floor === 'f-binae')) group.add(binaeProps(level)); return group;
}
