import * as THREE from 'three';
import { discard, use } from '../core/shelf';
import { DAM } from '../core/hagudduk-ground';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { loadModelKit, type BuildingKit } from './buildings-kit';
import { buildGangbyeon } from './gangbyeon';

/** 낙동강하굿둑: 블렌더로 구운 모형(scripts/assets/hagudduk*.py)을 둑의 축에 맞춰 세운다.
 *  수문탑 1~10번은 모양이 같아 한 벌을 나눠 쓰고 번호판만 다르다. 이름 끝 0·1·2 는 가까운, 중간, 먼 모습이고 갈아 끼우는 거리는 모형 끝에서 잰다 */
const STEP = 52.09, FIRST = -312.6, TOWERS = [208.2, 156.2, 104.4, 52.1, 0, -52, -104.1, -156.5, -208.7, -260.5];
/** 노선이 실제 자전거길보다 4.7m 북쪽이라 둑을 그만큼 당긴다(core/hagudduk-ground.ts 의 damShift) */
const NORTH = -4.7;
/** 노란 모래함 [u, w]. 2025-11 참고 자료에서 본 하나 */
const GRIT = [-30, 9.55];
let loading: Promise<BuildingKit> | null = null;

export async function buildHagudduk(field: TerrainField, base: string, low: boolean, keep: Set<unknown>, pace: Pace) {
  const group = new THREE.Group(); let kit: BuildingKit;
  loading ??= loadModelKit(base, 'models/hagudduk.glb', 'tex/hgd', pace, { metal: false }).catch((e) => { loading = null; throw e; });
  const p = loading; use('hagudduk', (k) => { loading = null; discard(p, (q) => q.all)(k); });
  try { kit = await loading; } catch (e) { console.warn('하굿둑 모형 없이 그립니다', e); return group; }
  for (const x of kit.all) keep.add(x);
  group.position.set(DAM.x, DAM.y, DAM.z); group.rotation.y = DAM.turn; group.name = 'hagudduk';
  const spare = new Map<THREE.BufferGeometry, { g: THREE.BufferGeometry; c: THREE.Vector3; r: number }>();
  /** 가운데를 원점으로 옮긴 사본. 갈아 끼우는 거리를 모형 가운데에서 재기 위해서다 */
  const centred = (g: THREE.BufferGeometry, c: THREE.Vector3) => { let q = spare.get(g); if (!q) { const n = g.clone().translate(-c.x, -c.y, -c.z); n.computeBoundingSphere(); n.computeBoundingBox(); spare.set(g, (q = { g: n, c, r: g.boundingSphere!.radius })); } return q; };
  const put = (name: string, u: number, w: number, at: [number, number], turn = 0, y = 0) => {
    const l = kit.geo.get(name); if (!l) throw new Error(`하굿둑 모형에 ${name} 이 없습니다`);
    const c = l[0].boundingSphere!.center.clone(), r = l[0].boundingSphere!.radius, lod = new THREE.LOD();
    l.forEach((g, i) => { const m = new THREE.Mesh(centred(g, c).g, kit.mat); m.castShadow = i < 2; m.receiveShadow = true; m.renderOrder = 4; m.layers.enable(1); lod.addLevel(m, i ? r + at[i - 1] * (low ? 0.6 : 1) : 0, 0.04); });
    const holder = new THREE.Group(); holder.position.set(u, y, w); holder.rotation.y = turn; lod.position.copy(c); holder.add(lod); group.add(holder);
  };
  const ground = (name: string, u = 0, w = 0) => { const m = new THREE.Mesh(kit.geo.get(name)![0], kit.mat); m.position.set(u, 0, w); m.receiveShadow = true; m.userData.floor = true; group.add(m); };
  for (let k = 0; k < 10; k++) { put('bay', FIRST + k * STEP, NORTH, [45, 260]); ground('way', FIRST + k * STEP, NORTH); }
  TOWERS.forEach((u, i) => {
    put('tower', u, NORTH, [70, 330]); put('lamp', u + 0.3, NORTH + 12.3, [45, 160]);
    const m = new THREE.Mesh(kit.geo.get(`num${i + 1}`)![0], kit.mat); m.position.set(u, 0, NORTH); m.renderOrder = 4; group.add(m);
  });
  put('grit', GRIT[0], GRIT[1] + NORTH, [35, 1e9]);
  put('hall', FIRST, NORTH, [80, 330]);
  for (const [n, a, b] of [['westroada', 25, 200], ['westroadb', 25, 200], ['westroadc', 25, 200], ['terrace', 40, 200], ['lock', 60, 260], ['underpass', 50, 220], ['lane', 40, 200], ['slope', 35, 170], ['monument', 30, 140], ['center', 120, 420], ['giwa', 60, 260], ['kwater', 120, 420], ['beacon', 90, 400], ['eastroad', 30, 220], ['park', 40, 200]] as const) put(n, 0, 0, [a, b]);
  put('lion', 203.8, 7.2 + NORTH, [16, 90], -Math.PI / 2, 0);
  for (const n of ['westway', 'eastway', 'spur', 'plaza']) ground(n);
  const all = new THREE.Group(); all.add(group, buildGangbyeon(field, kit, low)); return all;
}
