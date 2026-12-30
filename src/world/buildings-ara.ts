import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { along, houseAt, sitesOn, type HouseSite } from '../core/house-sites';
import { SiteGround, WALL, Z0 } from '../core/site-ground';
import { Pace } from '../core/pace';
import type { Tier } from '../render/tier';
import { loadBuildingKit } from './buildings-kit';
import { buildBlocks } from './blocks';

/** 모형의 옹벽 앞쪽 점을 앱의 길에 맞춰 옮긴 사본. 모형의 z 는 되돌아보는 쪽이다 */
function fitted(g: THREE.BufferGeometry, site: SiteGround) {
  const c = g.clone(), p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < WALL - 0.1) p.setX(i, site.placed(p.getX(i), Z0 - p.getZ(i)));
  c.computeBoundingSphere(); c.computeBoundingBox(); return c;
}
/** 상자 안에 통째로 든 세모를 뺀 사본 */
function without(g: THREE.BufferGeometry, [x0, x1, y0, y1, a, b]: NonNullable<HouseSite['drop']>) {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, at = (i: number) => (ix ? ix.getX(i) : i), keep: number[] = [], inside = (i: number) => { const x = p.getX(i), y = p.getY(i), z = Math.abs(p.getZ(i)); return x > x0 && x < x1 && y > y0 && y < y1 && z > a && z < b; };
  for (let i = 0; i < n; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; if (!t.every(inside)) keep.push(...t); }
  const c = g.clone(); c.setIndex(keep); return c;
}
/** 이보다 멀면 먼 모습을 쓴다(m) */
const FAR = { high: 95, low: 55 };

/** 출발 자리에서 이보다 먼 건물만 있으면 첫 화면을 먼저 열고 모형은 뒤에 받는다(m). 모형 파일이 8MB 를 넘어 첫 화면이 1초쯤 늦어진다 */
const LATER = 900;

/** 이 조각에 서는 건물. 없으면 아무것도 받지 않는다. keep 에 넣은 것은 조각을 버려도 남는다. at 은 출발 자리(전체 노선 거리). late 가 있으면 화면을 연 뒤에 부른다 */
export async function buildHouses(field: TerrainField, tier: Tier, base: string, keep: Set<unknown>, at?: number): Promise<{ group: THREE.Group; late?: () => Promise<THREE.Group> }> {
  const group = new THREE.Group(), { route } = field, id = field.data.def.id, off = field.data.part?.from ?? 0, sites = sitesOn(id, route, off); if (id === 'hangang') group.add(await buildBlocks(field, base, keep)); if (id === 'saejae') group.add((await import('./saejae-works')).buildNets(field)); if (!sites.length) return { group };
  const put = async (pace?: Pace) => {
    const kits = new Map(await Promise.all([...new Set(sites.map((q) => q.kit ?? id))].map(async (k) => [k, await loadBuildingKit(base, k, pace)] as const))); for (const kit of kits.values()) for (const x of kit.all) keep.add(x);
    for (const q of sites) {
      const kit = kits.get(q.kit ?? id)!, lods = kit.geo.get(q.model); if (!lods) throw new Error(`건물 모형 없음: ${q.model}`); const site = q.site && field.site instanceof SiteGround ? field.site : null, p = site?.o ?? houseAt(q, route, off), lod = new THREE.LOD();
      // x 는 길 오른쪽, z 는 되돌아보는 쪽. 거리는 건물 한가운데가 아니라 모형 원점(길 위)에서 잰다
      lod.position.set(p.x, q.ground ? field.height(p.x, p.z) : p.y, p.z); lod.rotation.y = Math.atan2(-p.tx, -p.tz);
      lods.forEach((g, k) => { const m = new THREE.Mesh(site && q.site === 'fit' ? fitted(q.drop ? without(g, q.drop) : g, site) : g, kit.mat); m.receiveShadow = true; m.castShadow = !q.floor; if (q.floor) m.userData.floor = true; lod.addLevel(m, k ? (q.far?.[tier.name === 'low' ? 1 : 0] ?? FAR[tier.name]) : 0, 0.08); }); group.add(lod);
    }
    return group;
  };
  // 바닥이나 땅에 맞추는 모형은 땅을 다 지은 뒤에 넣을 수 없다
  if (at !== undefined && sites.every((q) => Math.abs(along(q, route, off) + off - at) > LATER && !q.site && !q.floor)) return { group, late: () => put(new Pace(6)) };
  await put(); return { group };
}
