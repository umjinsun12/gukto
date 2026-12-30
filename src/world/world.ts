import { gatePads } from '../sections/hangang-gate';
import { inkStep, loadPicture } from './textures';
import { buildStreets } from './streets';
import { Floor } from '../core/floor';
import * as THREE from 'three';
import { placeCerts } from '../core/certs';
import { collect, disposeTree } from '../core/disposer';
import { mark, since } from '../core/loads';
import { Pace } from '../core/pace';
import { Route } from '../core/route';
import { CERT_CENTERS } from '../sections/cert-centers';
import type { TerrainField } from '../core/terrain-field';
import type { SectionData } from '../sections/types';
import { loadAsphalt } from './asphalt';
import { buildBuildings, buildingObstacle } from './buildings';
import { buildHouses } from './buildings-ara';
import { buildMask, paintGround, type Rect } from './ground-paint';
import { loadLamps } from './lamps';
import { loadStartArch } from './start-arch';
import { buildLandmarks, placeLandmarks } from './landmarks';
import { airFog, buildSun, loadSky, setAir, type Sky } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { buildForest, plankCells } from './forest';
import { buildGreens } from './greens';
import { buildGrass } from './grass';
import { buildTerrain, loadGround, soilOf, type GroundTextures } from './terrain';
import { bakeImpostors, loadTreeModels, shareAo, type Impostors, type TreeModel } from './tree-models';
import { sharedNoise } from './weather';
import { buildRoadside } from './roadside';
import { splitBeams } from './split-beams';
import { buildTrail, pavingMaterial } from './trail';
import { makeField, NamhangangField, TubeRoute } from './namhangang-field';
import { buildRails, loadRails, splitRails, type RailKit } from './rails';
import { sight } from './scatter';
import { buildModels, loadExtra, loadCherry, loadKit, shareOut, type Kit } from './models';
import { buildSlimTrees } from './slim-trees';
import { buildTrain, buildViaducts } from './viaducts';
import { buildFlyover } from './flyover';
import { buildTowers } from './towers';
import { buildWater } from './water';
import { bareGround, buildWayside, clearings } from './wayside';

/** 노선과 조각이 바뀌어도 그대로 쓰는 것: 하늘, 바닥 사진, 나무 모형, 먼 숲 그림, 해 */
export interface Assets { sky: Sky; ground: GroundTextures; models: TreeModel[]; leaves: THREE.Texture; grass: THREE.Texture; bark: THREE.Texture; pinebark: THREE.Texture; impostors: Impostors; sun: ReturnType<typeof buildSun>; kit: Kit; rails: RailKit; keep: Set<unknown> }
export async function loadAssets(q: Tier, renderer: THREE.WebGLRenderer, summer: boolean): Promise<Assets> {
  const base = import.meta.env.BASE_URL;
  const image = async (f: string, repeat: boolean) => { const t = await loadPicture(`${base}tex/${f}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // 큰 그림과 먼 나무 굽기는 서로 기다리지 않게 필요한 것이 모이는 대로 시작한다
  const soil = loadGround(base, q.name === 'high' ? 1024 : 512), fence = loadRails(base), parts = loadKit(base, fence, soil, sharedNoise());
  const wood = Promise.all([loadTreeModels(base), image('leaves', false), image('bark', true), image('pinebark', true)]).then(async ([models, leaves, bark, pinebark]) => {
    models.forEach((m) => m.lods.forEach((l) => { shareAo(l.wood); shareAo(l.leaf); }));
    return { models, leaves, bark, pinebark, impostors: await bakeImpostors(renderer, models, leaves, [bark, pinebark], q.name === 'high' ? 256 : 128, summer) };
  });
  const [{ models, leaves, bark, pinebark, impostors }, rails, kit, sky, ground, grass] = await Promise.all([wood, fence, parts, loadSky(renderer, base, summer), soil, image('grass', false), loadLamps(base)]), sun = buildSun(q);
  sky.mesh.layers.enable(1); sun.layers.enable(1);
  return { sky, ground, models, leaves, grass, bark, pinebark, impostors, sun, kit, rails, keep: new Set<unknown>([...rails.all, ...kit.all, sky.mesh.geometry, sky.mesh.material, ...models.flatMap((m) => m.lods.flatMap((l) => [l.wood, l.leaf]))]) };
}

/** 조각 자료로 3D 세계를 만든다. 무거운 단계는 잘게 나눠 화면이 숨 쉬도록 양보한다. */
/** 끝까지 열지 않은 노선(SectionDef.until)은 손으로 몰아도 그 자리에서 막는다 */
function endWall(field: TerrainField, solid: ReturnType<typeof buildingObstacle>): typeof solid {
  const { until } = field.data.def, { route } = field, off = field.data.part?.from ?? 0, end = until === undefined ? Infinity : until - off; if (end >= route.length) return solid;
  return (x, z) => { const h = route.nearest(x, z, 500), over = h ? h.s - end : 0; if (over <= 0) return solid(x, z); const p = route.at(end); return { nx: -p.tx, nz: -p.tz, depth: over }; };
}

/** [거리, 값] 사이를 고르게 잇는다 */
const along = (p: [number, number][], s: number) => { const i = p.findIndex(([a]) => a > s); if (i < 0) return p[p.length - 1][1]; if (!i) return p[0][1]; const [a, u] = p[i - 1], [b, v] = p[i]; return u + ((v - u) * (s - a)) / (b - a); };

/** 단계마다 [이름, 전체에서 차지하는 몫, 막대에 적는 말]. 몫은 여섯 노선의 첫 조각에서 잰 시간의 비다 */
const STEPS: [string, number, string][] = [['땅', 1, '땅 만드는 중'], ['가까운 땅 그림', 0.5, '땅 만드는 중'], ['먼 땅·지도 그림', 0.5, '땅 만드는 중'], ['지형', 14, '땅 만드는 중'], ['길', 12, '길 만드는 중'], ['길가 시설', 2, '길 만드는 중'], ['길가 모습', 6, '길 만드는 중'], ['다리', 5, '다리 놓는 중'], ['시설', 0.5, '다리 놓는 중'], ['건물', 5, '건물 놓는 중'], ['빈 자리 표', 2, '나무 심는 중'], ['숲', 22, '나무 심는 중'], ['덤불', 6, '나무 심는 중'], ['바닥 높이', 3, '마무리하는 중'], ['미리 올리기', 22, '마무리하는 중']];
const WHOLE = STEPS.reduce((a, q) => a + q[1], 0);
/** 다음 단계로. 모형을 받는 단계는 받은 파일 수로 스스로 찬다 */
function begin(pace: Pace, name: string) { let at = 0; for (const [n, w, text] of STEPS) { if (n === name) { const m = mark(); pace.stage(at / WHOLE, (at + w) / WHOLE, text, n === '길' || n === '건물' ? () => since(m) * 0.9 : null); return; } at += w; } }

export async function buildWorld(data: SectionData, q: Tier, renderer: THREE.WebGLRenderer, assets: Assets, pace = new Pace(), at?: number) {
  const bag = new Set<{ dispose(): void }>(), scene = new THREE.Scene(), log: [string, number][] = [];
  let t0 = performance.now();
  const step = async (name: string) => { log.push([name, Math.round(performance.now() - t0)]); begin(pace, STEPS[STEPS.findIndex((q) => q[0] === name) + 1][0]); await pace.rest(true); t0 = performance.now(); };
  begin(pace, '땅');
  try {
    collect(bag);
  // 색과 짙기는 render/atmosphere 의 식이 정한다. 여기서는 안개 계산만 켠다
  const clear = data.def.air === 'clear'; const air = () => setAir(assets.sky, clear, data.def.season === 'summer'), haze = assets.sky.uniforms.uHaze, shown = haze.value; air(); haze.value = shown; /* 다음 노선을 미리 짓는 동안 지금 노선의 하늘을 바꾸지 않는다. 하늘은 화면에 쓸 때(activate) 맞춘다 */ scene.fog = new THREE.FogExp2(0xffffff, airFog(clear ? 1 : 0));
  const { sky, models, leaves, bark, pinebark, sun } = assets, grassTex = assets.grass, age = data.def.asphalt;
  const asphalt = age && (await loadAsphalt(import.meta.env.BASE_URL, age, q.name === 'low').catch((e) => { console.info('아스팔트 무늬 없이 그립니다', e); return undefined; })), ground = asphalt ? { ...assets.ground, asphalt: { ...asphalt, noPatch: data.def.noPatch, han: !!data.def.hangang } } : assets.ground;
  scene.environment = sky.env;
  const route = data.part?.route ?? data.route ?? new Route(data.vector.route!.p, data.vector.route!.bridge);
  const buk = data.def.id === 'bukhangang' ? await import('./bukhangang-works') : null /* 북한강 코드는 북한강을 고를 때만 받는다 */, sae = data.def.id === 'saejae' ? await import('./saejae-works') : null, plots = sae || buk || data.def.hangang || data.def.id === 'namhangang' ? await import('./farm') : null /* 밭, 담, 비닐하우스 */, field = buk ? new buk.BukhangangField(data, route) : makeField(data, route), joined = field instanceof NamhangangField ? field : null; sae?.levelPlaza(field);
  const placed = placeLandmarks(field, data.def.landmarks), certs = placeCerts(route, data.vector.origin, CERT_CENTERS);

  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let s = 0; s <= route.length; s += 20) { const p = route.at(s); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const M = 460, near: Rect = { x: x0 - M, z: z0 - M, w: x1 - x0 + M * 2, h: z1 - z0 + M * 2 };
  const { grid } = data.vector, far: Rect = { x: grid.x0, z: grid.z0, w: (grid.w - 1) * grid.cell, h: (grid.h - 1) * grid.cell };
  const noise = sharedNoise();
  await step('땅');
  const nearPaint = { canvas: paintGround(data, route, near, q.ground, true), rect: near };
  await step('가까운 땅 그림');
  const farPaint = { canvas: paintGround(data, route, far, 1024, false), rect: far };
  const MM = 200, mapRect: Rect = { x: near.x - MM, z: near.z - MM, w: near.w + MM * 2, h: near.h + MM * 2 };
  const mapPaint = { canvas: paintGround(data, route, mapRect, 1500, false, [122, 164, 184]), rect: mapRect };
  await step('먼 땅·지도 그림');
  const floor = new Floor();
  if (data.def.hangang) gatePads(field);
  const land = await buildTerrain(pace, field, floor, nearPaint, farPaint, noise, ground); scene.add(land.group);
  const lie = data.def.id === 'saejae' ? (x: number, z: number) => floor.land(x, z) : undefined; // 새재의 들: 밭과 농로를 그려진 땅 위에 얹는다
  await step('지형');
  const split = splitRails(field), rails = buildRails(field, split.mine, assets.rails, q); // 나무 난간
  await loadExtra(assets.kit, data.def, assets.keep);
  if (data.def.cherry) await loadCherry(import.meta.env.BASE_URL, assets.kit, assets.keep).catch((e) => console.info('늙은 벚나무 모형 없이 그립니다', e));
  const { rest, mine } = shareOut(split.rest), kit = assets.kit, details = await buildModels(pace, field, mine, kit, q, floor); // 블렌더 모형이 맡는 구간
  await pace.rest(); const water = buildWater(field, noise, sky, q);
  scene.add(water.mesh, await buildTrail(pace, rest, rest.data.def, ground, noise));
  for (const t of joined?.tails ?? []) scene.add(await buildTrail(pace, t, { ...t.data.def, tail: true }, ground, noise));
  // 터널과 길가 시설의 코드도 그 노선에서만 받는다
  const bore = buk ? await import('./bukhangang-tunnel') : null, tubes = !joined ? null : bore ? bore.buildTunnels(joined) : (await import('./namhangang-tunnel')).buildTunnels(joined); if (tubes) scene.add(tubes);
  const base = data.part?.from ?? 0, side = sae ? await sae.buildSaeSide(pace, field, base, q, lie) : null; if (sae && side) scene.add(await sae.buildIhwa(field, import.meta.env.BASE_URL, ground, noise, q, assets.keep, soilOf(land.group), base), side.group, sae.buildPonds(field), sae.buildSuan(field, lie), sae.buildSuanTown(field, lie), sae.buildSang(field), sae.buildBul(field, lie), sae.buildSaeSouth(field, data.part?.from ?? 0, sky, noise));
  if (!sae && data.def.ponds?.length) scene.add((await import('./saejae-ponds')).buildPonds(field)); // 아라 0.4km 의 못
  const kept = buk ? buk.workCover(field) : null; if (buk) scene.add(await buk.buildBukhangangWorks(pace, field, () => pavingMaterial(ground, noise)));
  await step('길');
  const bare0 = bareGround(data.def), spare = buk ? buk.workBare(field) : null, streetBare: typeof bare0 = field.streets ? (h) => { const p = route.offset(h.s, h.lateral); return field.streets!.paved(p.x, p.z) ? 1 : bare0(h); } : bare0, apron = sae?.suanBare(field), bare: typeof bare0 = spare ? (h) => (spare(h) ? 1 : bare0(h)) : apron ? (h) => (apron(h) ? 1 : streetBare(h)) : streetBare;
  scene.add(await buildRoadside(pace, field, ground, noise, buk ? buk.workPlain(field, bare) : bare));
  await step('길가 시설');
  if (data.def.wayside?.some((w) => w.kind === 'prop' && w.type === 'start-arch')) await loadStartArch(import.meta.env.BASE_URL);
  scene.add(await buildWayside(pace, rest, ground, noise, data.def, (x, z) => floor.land(x, z), !!lie), details.group, rails.group); for (const t of joined?.tails ?? []) scene.add(await buildWayside(pace, t, ground, noise));
  await pace.rest(); if (data.def.works) { const { buildWorks } = await import('./namhangang-works'); for (const t of joined?.tails ?? []) scene.add(await buildWorks(pace, t)); await pace.rest(); scene.add(await buildWorks(pace, field, (x, z) => floor.land(x, z))); }
  if (data.def.streets) await pace.rest(), scene.add(await buildStreets(pace, field, ground, noise, data.def.streets));
  const redwoods = data.def.redwoods?.length ? (await import('./redwood')).buildRedwoods(field, data.def.redwoods, at) : null; if (redwoods) scene.add(redwoods.group);
  await step('길가 모습');
  await pace.rest(); const via = await buildViaducts(pace, field, data.def.railBridge);
  scene.add(via.group);
  await pace.rest(); if (data.def.towers?.length) scene.add(buildTowers(field, data.def.towers));
  for (const d of [data.def.flyover, data.def.overpass]) if (d) scene.add(buildFlyover(field, d));
  const train = via.line ? buildTrain(via.line) : null;
  if (train) scene.add(train.group);
  if (data.def.hangang) scene.add(await (await import('./hangang')).buildHangang(pace, field, ground, noise));
  if (data.def.id === 'nakdong-hagudduk') scene.add(await (await import('./hagudduk')).buildHagudduk(field, import.meta.env.BASE_URL, q.name === 'low', assets.keep, pace));
  await step('다리');
  scene.add(buildLandmarks(field, placed, certs, data.def.pois, via.line));
  // 따로 만든 역 모형과 겹치는 건물 윤곽은 뺀다
  await step('시설');
  scene.add(await buildBuildings(pace, field, placed.filter((p) => p.def.kind === 'rail-station' || p.def.kind === 'old-station').map((p) => ({ x: p.x, z: p.z, r: p.def.kind === 'rail-station' ? 45 : 9 })).concat((data.def.wayside ?? []).flatMap((w) => { if (w.kind !== 'prop' || w.type !== 'cafe') return []; const q = route.offset(w.s, w.lat); return [{ x: q.x, z: q.z, r: 9 }]; })).concat((data.def.hideBuildings ?? []).map(([s, l]) => { const q = route.offset(s, l); return { x: q.x, z: q.z, r: 9 }; }))));
  const houses = await buildHouses(field, q, import.meta.env.BASE_URL, assets.keep, at); scene.add(houses.group);
  const plaza = sae ? await sae.plazaCover(field, import.meta.env.BASE_URL) : null; if (sae && plaza) scene.add(await sae.buildPlaza(field, import.meta.env.BASE_URL, q, assets.keep, (x, z) => floor.land(x, z))); // 새재 0km 의 탄금대 광장
  if (plots) scene.add(await plots.buildWalls(field, import.meta.env.BASE_URL, q.name === 'low', assets.keep, sae && side ? sae.southWalls(field, data.part?.from ?? 0) : []));
  /* 이포보 코드는 보가 있는 노선에서만 받는다. 남한강 0~24km 와 능내역~양수역의 집, 마당, 찻길 바닥도 여기서 그린다 */ const weirs = data.def.crest || data.def.id === 'namhangang' || data.def.id === 'neungnae-yangsu' ? await import('./namhangang-weirs') : null; const [weirs2, weirs3, land67, hanging, yards, spans67, jojeong] = weirs ? await Promise.all([import('./namhangang-weirs-2'), import('./namhangang-weirs-3'), import('./namhangang-67'), import('./namhangang-hanging'), import('./namhangang-certs'), import('./namhangang-bridges'), import('./namhangang-jojeongji')]) : [];
  if (weirs) {
    const base = import.meta.env.BASE_URL, list: THREE.Object3D[] = [], add = async (o: THREE.Object3D) => { list.push(o); await pace.rest(); };
    await add(await weirs.buildWeirs(field, base, q, assets.keep)); await add(await weirs2!.buildYeojubo(field, base, q, assets.keep)); await add(await weirs3!.buildGangcheon(field, base, q, assets.keep));
    await add(await yards!.buildCertYards(field, base, q, assets.keep, (x, z) => floor.land(x, z))); await add(await spans67!.buildBridges(field, base, q, assets.keep)); await add(await land67!.buildLand67(pace, field, ground, noise)); await add(hanging!.buildHanging(field)); await add(jojeong!.buildJojeongji(field, via.group)); scene.add(...list);
  }
  await step('건물');
  const wind = { value: 0 };
  const weir = weirs ? await weirs.weirCover(field, import.meta.env.BASE_URL) : () => false, crops = await plots?.sowing(pace, field, sae?.cropRuns(base)); await pace.rest(); const tilled = sae && plots ? (await plots.sowing(pace, field, sae.tilledRuns(base))).covers : null; await pace.rest(); const yeoju = weirs2 ? await weirs2.yeojuCover(field, import.meta.env.BASE_URL) : () => false, tunnels = await plots?.vinyls(pace, field, sae ? await sae.saejaeVinyl(pace, field) : []); await pace.rest(); const { laid, mown } = clearings(route, data.def), mask = buildMask(data, near); await pace.rest(); const hard = field.pads.filter((p) => p.hard), turf = buildMask(data, near, 1.25, 1.2); await pace.rest(); const paved = (x: number, z: number) => hard.some((p) => Math.hypot(x - p.x, z - p.z) < p.r) || laid(x, z) || weir(x, z) || yeoju(x, z) || !!field.streets?.paved(x, z) || !!crops?.covers(x, z) || !!tilled?.(x, z) || !!tunnels?.covers(x, z) || !!(field.site ?? field.pass)?.covered(x, z) || !!kept?.(x, z) || !!plaza?.(x, z), blocked = (x: number, z: number) => mask(x, z) || paved(x, z), planks = plankCells(field), /* 깎은 풀밭이라도 참고 자료에서 나무를 본 칸에는 나무를 세운다 */ standing = (x: number, z: number) => blocked(x, z) || (mown(x, z) && !planks(x, z)) || !!field.pass?.grove(x, z);
  await step('빈 자리 표');
  /** 북한강: 길이 돌아 다시 만나는 곳에서 다른 토막의 줄나무가 포장 위에 서지 않게 한다 */
  const onWay = (x: number, z: number) => { const h = route.nearest(x, z, 8); if (!h || h.s < 0.5 || h.s > route.length - 0.5 || route.isBridge(h.s)) return false; const [l, r] = route.edge(h.s); return h.lateral > l - 0.6 && h.lateral < r + 0.6; };
  const forest = await buildForest(pace, assets.impostors, field, standing, q, wind, models, { leaves, bark, pinebark }, bare, joined ? (x, z) => joined.onTail(x, z, 2.5) || (!buk && joined.mouth(x, z, 2)) || !!(field as { gate?: (x: number, z: number) => boolean }).gate?.(x, z) || (!!buk && onWay(x, z)) : undefined);
  await step('숲');
  const off = (x: number, z: number) => !!joined && (joined.onTail(x, z) || joined.mouth(x, z));
  const grass = buildGrass(field, (x, z) => turf(x, z) || paved(x, z) || off(x, z), q, wind, grassTex, bare, mown);
  await pace.rest(); const greens = await buildGreens(pace, rest, (x, z) => turf(x, z) || paved(x, z) || off(x, z), bare, q, wind, buk ? buk.spreadClear(field) : undefined);
  await pace.rest(); const slim = buildSlimTrees(rest, wind, q), plants = data.def.thrifty ? [forest.group, grass.group, greens.group, slim] : []; scene.add(forest.group, grass.group, greens.group, slim);
  for (const g of [via.group, train?.group]) g?.traverse((o) => o.layers.enable(1));
  if (plots && tunnels) scene.add(await plots.buildVinyl(pace, field, tunnels.list));
  const farm = plots && crops ? await plots.buildCrops(pace, field, import.meta.env.BASE_URL, q, assets.keep, crops.list, lie) : null; if (farm) scene.add(farm.group);
  await step('덤불'); await forest.trim?.(land.group);
  // 바퀴가 화면에 그린 바닥에 닿도록, 다 지은 뒤 포장의 높이를 모은다
  // 제자리에서 옮겨 놓은 메시는 옮긴 뒤의 자리로 바꿔 넣는다
  scene.updateMatrixWorld(true); const still = new THREE.Matrix4(), placedAt = (m: THREE.Mesh) => m.matrixWorld.equals(still) ? m.geometry.attributes.position.array : m.geometry.attributes.position.clone().applyMatrix4(m.matrixWorld).array;
  { const floors: THREE.Mesh[] = []; scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.floor) floors.push(m); }); for (const m of floors) { if (pace.due) await pace.rest(); floor.pave({ position: placedAt(m), index: m.geometry.index?.array ?? null }, (x, z) => (route.nearest(x, z, 330)?.d ?? 999) < 300); if (m.userData.stairs) floor.pave({ position: placedAt(m), index: null }, () => true, floor.stairs); } }
  for (const o of [...scene.children]) { if (o === details.group || o === farm?.group) continue; const list: THREE.Mesh[] = []; o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !m.userData.floor && !m.userData.onFloor && m.renderOrder < 3 && !(m.material as THREE.Material).transparent && !(m.material as THREE.Material).alphaTest && m.geometry.attributes.position && !(m.geometry.attributes.position as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) list.push(m); });
    for (const m of list) { if (pace.due) await pace.rest(); floor.steps({ position: m.geometry.attributes.position.array, index: m.geometry.index?.array ?? null }, (x, z) => { const r = route.nearest(x, z, 40); return !r || r.bridge ? 1e9 : field.height(x, z); }); } }
  field.floor = floor; for (const t of joined?.tails ?? []) t.floor = floor;
  // 찻길에 칠한 줄(userData.onFloor)은 다 지은 바닥의 서는 높이에 붙인다
  scene.traverse((o) => { const m = o as THREE.Mesh, up = m.userData.onFloor as number | undefined; if (!up) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, field.ground(P.getX(i), P.getZ(i)) + up); P.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); });
  await step('바닥 높이');
  if (data.def.thrifty) splitBeams(scene);
  collect(null);
  let gone = false, laterDone: Promise<void> | null = null, px = 1e9, pz = 1e9; const look = new THREE.Vector3();

  // 터널 안에서는 입구로 보이지 않는 땅과 숲의 토막을 그리지 않는다. 나가면 되돌린다
  const hidden = new Map<THREE.Object3D, number>(), box = new THREE.Box3(), stood = new THREE.Vector3(1e9, 0, 0); let tiles: THREE.Mesh[] | null = null, faced = 0;
  const shade = (camera: THREE.Camera) => {
    const p = camera.position, see = field.pass!.view(p.x, p.y, p.z, look.x, look.z), side = see?.side ?? 0; if (side === faced && stood.distanceToSquared(p) < 1) return; stood.copy(p); faced = side;
    for (const [o, m] of hidden) o.layers.mask = m; hidden.clear(); if (!see) return;
    if (!tiles) { tiles = []; scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && m.frustumCulled) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tiles!.push(m); } }); }
    for (const m of tiles) { box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld); if (!see.seen(box.min.x, box.max.x, box.min.z, box.max.z)) { hidden.set(m, m.layers.mask); m.layers.mask = 0; } }
  };
  /** 처음 자리에서 먼 메타세쿼이아를 세운다. 막 출발한 화면이 끊기지 않게 wait 만큼 쉬었다가 조금씩 만든다 */
  const growFar = async (camera: THREE.PerspectiveCamera, wait: number) => {
    if (!redwoods?.late) return; if (wait) await new Promise((ok) => setTimeout(ok, wait)); if (gone || !redwoods.late) return;
    const make = redwoods.late; redwoods.late = null; const more = await make(); if (gone) { disposeTree(more, assets.keep, new Set()); return; }
    const rt = new THREE.WebGLRenderTarget(8, 8), old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); const ready = renderer.compileAsync(more, camera, scene); renderer.setRenderTarget(old); await ready; rt.dispose(); // 셰이더는 그릴 곳에 따라 달라 warm 과 같게 엮는다
    if (gone) disposeTree(more, assets.keep, new Set()); else scene.add(more);
  };
  return {
    scene, field, route, certs, mapPaint, treeCount: forest.count, part: data.part, log,
    /** 화면에 쓰기 시작할 때 부른다. 하늘과 해는 한 장면에만 붙을 수 있다 */
    activate() { air(); scene.add(sky.mesh, sun); },
    /** 첫 화면 뒤로 미룬 건물 모형을 받아 세운다. 셰이더를 다 만든 뒤에 보여 끊기지 않게 한다 */
    late(camera: THREE.PerspectiveCamera, wait = 0) {
      return (laterDone ??= (async () => {
        const trees = growFar(camera, wait);
        if (houses.late) { houses.group.visible = false; await houses.late(); if (gone) return; await renderer.compileAsync(houses.group, camera, scene); if (!gone) houses.group.visible = true; }
        await trees;
      })().catch((e) => { laterDone = null; throw e; }));
    },
    /** 그림과 모형을 그래픽 메모리에 미리 올린다. 바뀌는 순간 끊기지 않게 여러 프레임에 나눈다 */
    async warm(camera: THREE.PerspectiveCamera, p: Pace) {
      let done = 0; for (const t of [...bag, ...[...assets.keep].filter((q) => (q as THREE.DataArrayTexture).isDataArrayTexture)]) if (++done && (t as THREE.Texture).isTexture) { while (!inkStep(t as THREE.Texture)) if (p.due) await p.rest(); if (!(t as THREE.Texture).image) continue; /* 미룬 그림은 image 를 읽을 때 그려진다. 그리기와 올리기를 나눈다 */ if (p.due) await p.rest(); const a = t as THREE.DataArrayTexture; if (a.isDataArrayTexture && (renderer.properties.get(a) as { __version?: number }).__version !== a.version) for (let i = 0; i < a.image.depth; i++) { /* 여러 장짜리는 한 장씩 올린다 */ a.addLayerUpdate(i); a.needsUpdate = true; renderer.initTexture(a); await p.rest(p.fine); } else renderer.initTexture(a); p.part(done / bag.size, 0, 0.3); await p.rest(p.fine); }
      const rt = new THREE.WebGLRenderTarget(8, 8), all: THREE.Object3D[] = [], cam = camera.clone();
      cam.layers.enable(1); scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) all.push(o); });
      // 셰이더를 한꺼번에 맡기면 그래픽 장치가 나란히 엮는다. 하나씩 처음 그릴 때 엮으면 그때마다 멈춰 기다린다
      { const home = sun.parent, old = renderer.getRenderTarget(); scene.add(sun); renderer.setRenderTarget(rt); const ready = renderer.compileAsync(scene, cam); renderer.setRenderTarget(old); if (home) home.add(sun); else scene.remove(sun); await ready; p.part(0.5); await p.rest(); }
      const cull = all.map((o) => o.frustumCulled); all.forEach((o) => { o.visible = false; o.frustumCulled = false; });
      try { let much = 6; for (let i = 0; i < all.length;) { const n = Math.min(all.length, i + (p.fine ? 6 : much)), t0 = performance.now(); for (let k = i; k < n; k++) all[k].visible = true; const home = sun.parent, old = renderer.getRenderTarget(); scene.add(sun); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); if (home) home.add(sun); else scene.remove(sun); for (let k = i; k < n; k++) all[k].visible = false; i = n; much = performance.now() - t0 > 25 ? 6 : Math.min(60, much * 2); /* 큰 그림을 올리는 앞쪽은 조금씩 */ p.part(n / all.length, 0.5); await p.rest(p.fine); } }
      finally { all.forEach((o, i) => { o.visible = true; o.frustumCulled = cull[i]; }); rt.dispose(); }
    },
    dispose(slow = false) { gone = true; scene.remove(sky.mesh, sun); disposeTree(scene, assets.keep, bag, slow); data.ground?.image.close(); renderer.renderLists.dispose(); },
    obstacle: endWall(field, buildingObstacle(field)),
    /** 프레임이 밀릴 때 나무와 풀의 거리를 줄인다(1 = 처음 값) */
    detail(k: number) { forest.detail(0.55 + 0.45 * k); grass.detail(k); greens.detail(k); details.detail(k); rails.detail(k); side?.detail(k); farm?.detail(k); },
    reflect(camera: THREE.PerspectiveCamera) { forest.reflecting(true); water.reflect(renderer, scene, camera); forest.reflecting(false); },
    /** early 는 화면에 쓰기 몇 화면 앞에서 풀과 나무를 미리 놓는 때다. 바꾸는 순간에 몰리지 않게 조금씩 놓는다 */
    update(t: number, x: number, z: number, camera: THREE.PerspectiveCamera, early = false) {
      wind.value = kit.wind.value = t;
      if (data.def.airAt) { const h = route.nearest(x, z, 200); if (h) { const k = along(data.def.airAt, h.s + (data.part?.from ?? 0)); haze.value = 1 + k; (scene.fog as THREE.FogExp2).density = airFog(k); } }
      // 긴 터널 속에서는 바깥 풀과 나무가 벽에 가려 보이지 않는다(출구도 78m 밖에서는 하얗게 번진다)
      if (plants.length) { const tube = field instanceof NamhangangField ? field.inTube(x, z) : null, deepIn = !!tube && field.route instanceof TubeRoute && field.route.tunnels.some((o) => tube.s - o.from > 78 && o.to - tube.s > 78); for (const g of plants) g.visible = !deepIn; }
      water.update(t); train?.update(t); land.update(x, z); farm?.update(t, camera);
      const jump = Math.hypot(x - px, z - pz) > 25; px = x; pz = z;
      camera.getWorldDirection(look); const yaw = Math.atan2(look.x, look.z), half = look.y < -0.9 ? Math.PI : Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect), tv = Math.tan((camera.fov * Math.PI) / 360), span = Math.atan2(tv * camera.aspect, Math.sqrt(1 - look.y * look.y) - Math.abs(look.y) * tv); Object.assign(sight, { x: camera.position.x, y: camera.position.y, z: camera.position.z, aim: yaw, half, span, far: q.shadowFar }); /* 바로 내려다보면 둘레가 모두 보인다 */ const bar = field.pass?.sight(camera.position.x, camera.position.y, camera.position.z); forest.update(x, z, yaw, half, span, camera.position, bar); details.update(camera.position.x, camera.position.z, yaw, half, bar); if (field.pass) shade(camera); rails.update(camera.position.x, camera.position.z, yaw, half); side?.update(camera.position.x, camera.position.z, yaw, half); grass.update(x, z, early ? 4 : jump ? 24 : 1); greens.update(x, z);
      if (buk) { const shut = bore!.insideTunnel(tubes, field, camera.position); if (shut === forest.group.visible) forest.group.visible = grass.group.visible = greens.group.visible = !shut; } // 북한강 터널 안: 바깥 숲과 그 그림자를 쉰다
    },
  };
  } catch (e) { collect(null); disposeTree(scene, assets.keep, bag); throw e; }
}
export type World = Awaited<ReturnType<typeof buildWorld>>;
