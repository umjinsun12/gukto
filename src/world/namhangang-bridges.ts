import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { BRIDGE_SEATS, SPAN_SEATS } from '../sections/namhangang-bridges';
import { loadBuildingKit } from './buildings-kit';
import { coating } from './namhangang-weirs';
import { gapDecks } from './namhangang-gaps';
import { yangpyeongBridge } from './namhangang-yangpyeong';
import { footprint, placer } from './namhangang-weirs-2';

/** 남한강대교, 목행교, 나무 경사로의 모형을 놓는다. 토막과 나무 바닥은 노선을 따라 만든 그대로이고 높이도 해발이라 기준점만 더한다. 자리와 근거는 sections/namhangang-bridges.ts */
const ID = 'namhangang-bridges', SPANS = 'namhangang-spans', REACH: [RegExp, number, number][] = [[/ramp|top|fan|gauge/, 60, 160], [/arch/, 130, 420], [/./, 110, 330]];
let coat: THREE.Material | undefined, ground: THREE.Material | undefined, rail: THREE.MeshStandardMaterial | undefined, plank: THREE.MeshStandardMaterial | undefined;
/** 124.7km 나무 경사로: 볕에 바랜 밝은 갈색 난간과 분홍 기 도는 회갈색 바닥(참고 자료). 모형의 색에 곱한다 */
const RAMP = /ramp|top|fan/, RAIL_TINT = [1.6, 1.8, 1.75] as const, PLANK_TINT = [1.4, 1.22, 1.14] as const;
const here = (field: TerrainField) => (field.data.def.id === 'namhangang' ? Object.entries(BRIDGE_SEATS).filter(([, at]) => field.route.nearest(...at, 60)) : []);

/** 위아래 어귀의 나무 마당 자리에는 풀을 두지 않는다 */
export async function bridgeCover(field: TerrainField, base: string): Promise<(x: number, z: number) => boolean> {
  const on = here(field).filter(([n]) => n.startsWith('f-')); if (!on.length) return () => false;
  const kit = await loadBuildingKit(base, ID), list = on.map(([n, at]) => ({ at, hit: footprint(kit, new RegExp(`^${n}$`)) }));
  return (x, z) => list.some(({ at, hit }) => Math.hypot(x - at[0], z - at[1]) < 30 && hit(x - at[0], z - at[1]));
}

export async function buildBridges(field: TerrainField, base: string, tier: Tier, keep: Set<unknown>) {
  const group = new THREE.Group(), on = here(field);
  const over = yangpyeongBridge(field); if (over) group.add(over);
  const decks = gapDecks(field); if (decks) group.add(decks);
  // 강 건너로 보이는 다리는 멀리서도 놓는다
  const far = field.data.def.id === 'namhangang' ? Object.entries(SPAN_SEATS).filter(([, at]) => field.route.nearest(...at, 1700)) : [];
  if (far.length) { const kit = await loadBuildingKit(base, SPANS), m = coating(kit.gain), put = placer(group, kit, REACH, tier, m); for (const x of [...kit.all, m]) keep.add(x); for (const [name, [x, z]] of far) put(name, x, 0, z); }
  if (!on.length) return group;
  const kit = await loadBuildingKit(base, ID); coat ??= coating(kit.gain); if (!ground) { ground = coating(kit.gain); ground.polygonOffset = true; ground.polygonOffsetFactor = -3; ground.polygonOffsetUnits = -14; } 
  if (!rail || !plank) { rail = coating(kit.gain); rail.color.setRGB(...RAIL_TINT); plank = coating(kit.gain); plank.color.setRGB(...PLANK_TINT); plank.polygonOffset = true; plank.polygonOffsetFactor = -3; plank.polygonOffsetUnits = -14; }
  for (const x of [...kit.all, coat, ground, rail, plank]) keep.add(x);
  const put = placer(group, kit, REACH, tier, coat), wooden = placer(group, kit, REACH, tier, rail);
  for (const [name, [x, z]] of on) {
    if (!name.startsWith('f-')) { (RAMP.test(name) ? wooden : put)(name, x, 0, z); continue; }
    const m = new THREE.Mesh(kit.geo.get(name)![0], RAMP.test(name) ? plank : ground); m.position.set(x, 0, z); m.receiveShadow = m.userData.floor = true; m.layers.enable(1); group.add(m);
  }
  return group;
}
