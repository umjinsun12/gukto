import { getFile } from '../core/at';
import { addFootprints } from '../core/house-sites';
import { Route, type Edge } from '../core/route';
import { dipRoute, dropRoads, joinDual, landRoute, levelRoute, nudgeRoute, stretchSpans } from './adjust';
import { joinDeck, landBridges } from './namhangang-bridges';
import { moveBank } from '../world/bank';
import { yardRows } from '../world/bukhangang-yards';
import { ara } from './ara';
import { pathEdges } from './path-edges';
import type { Own } from './namhangang-join';
import { shiftDef } from './shift';
import type { GroundImage, PartInfo, SectionData, SectionDef, SectionVector } from './types';

/** 3D로 달릴 수 있는 구간 목록. 시작 화면에 보이는 노선은 routes/routes.ts 에 있다.
 *  한강과 남한강, 북한강, 새재는 자료와 코드가 커서 그 노선을 고를 때만 받는다. 그리는 코드(world)도 함께 받기 시작해 나중에 기다리지 않게 한다 */
const HERE: SectionDef[] = [ara];
const LATE: Record<string, { def: () => Promise<SectionDef>; draw: () => Promise<unknown> }> = {
  hangang: { def: () => import('./hangang').then((m) => m.hangang), draw: () => Promise.all([import('../world/hangang'), import('../world/farm')]) },
  namhangang: { def: () => import('./namhangang').then((m) => m.namhangang), draw: () => import('../world/namhangang-works') },
  // 남한강 노선 안에 끼운 짧은 구간
  'neungnae-yangsu': { def: () => import('./neungnae-yangsu').then((m) => m.neungnaeYangsu), draw: () => import('../world/namhangang-works') },
  bukhangang: { def: () => import('./bukhangang').then((m) => m.bukhangang), draw: () => Promise.all([import('../world/bukhangang-works'), import('../world/farm')]) },
  saejae: { def: () => import('./saejae').then((m) => m.saejae), draw: () => Promise.all([import('../world/saejae-works'), import('../world/farm')]) },
  'nakdong-hagudduk': { def: () => import('./nakdong-hagudduk').then((m) => m.nakdongHagudduk), draw: () => import('../world/hagudduk') },
};
export const findSection = async (id: string | null) => { const q = id ? LATE[id] : undefined; if (q) void q.draw().catch(() => {}); return q ? q.def() : HERE.find((s) => s.id === id); };
/** 구간 전부. 시험에서만 쓴다 */
export const allSections = async () => [...HERE, ...(await Promise.all(Object.values(LATE).map((q) => q.def())))];

/** 달릴 구간 하나. 노선 전체의 중심선은 처음부터 들고 있고, 땅과 시설은 조각(parts)마다 받는다. */
export interface Course {
  def: SectionDef; route: Route; origin: [number, number]; osmTimestamp: string; parts: PartInfo[];
  /** 아직 끝까지 열지 않아 길을 도중에 잘랐다(SectionDef.until). 끝까지 열리면 저절로 거짓이 된다 */
  short: boolean;
  /** 조각의 한 범위만 지을 수 있는가 */
  windowed?: boolean;
  /** got 은 받은 몫 0~1(파일 다섯 개). win 을 주면 그 범위(m)의 길만 잘라 준다 */
  load(index: number, got?: (k: number) => void, win?: [number, number]): Promise<SectionData>;
}

const read = (base: string) => async (file: string) => {
  const r = await getFile(`${base}/${file}`).catch((e) => { throw new Error(`구간 자료를 불러오지 못했습니다 (${file})`, { cause: e }); });
  if (!r.ok) throw new Error(`구간 자료를 불러오지 못했습니다 (${file}, ${r.status})`);
  return r;
};

async function loadTiles(base: string, vector?: SectionVector, got?: (k: number) => void): Promise<Omit<SectionData, 'def' | 'part'>> {
  const ask = read(base); let n0 = 0;
  const get = async (f: string) => { const r = await ask(f), b = await r.blob(); got?.(++n0 / (vector ? 4 : 5)); return new Response(b); };
  // 지면 영상은 없어도 된다. 없으면 지표 분류 색으로 그린다.
  const ground = async () => {
    const [meta, image] = await Promise.all([get('ground.json').then((r) => r.json()), get('ground.webp').then((r) => r.blob()).then((b) => createImageBitmap(b))]);
    return { meta, image } as GroundImage;
  };
  // 나무 높이 표: R 높이×8, G 나무가 덮은 비율
  const trees = async () => {
    const im = await get('canopy.png').then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none' }));
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); im.close();
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const [v, bin, img, canopy] = await Promise.all([
    vector ?? get('vector.json').then((r) => r.json() as Promise<SectionVector>),
    get('terrain.bin').then((r) => r.arrayBuffer()),
    ground().catch((e) => { console.info('지면 영상 없이 그립니다', e); return undefined; }),
    trees().catch((e) => { console.info('나무 높이 자료 없이 그립니다', e); return undefined; }),
  ]);
  const n = v.grid.w * v.grid.h;
  if (bin.byteLength !== n * 4) throw new Error('지형 자료의 크기가 맞지 않습니다');
  return { vector: v, height: new Int16Array(bin, 0, n), shore: new Uint8Array(bin, n * 2, n), cover: new Uint8Array(bin, n * 3, n), ground: img, canopy };
}

interface RouteFile { osmTimestamp: string; origin: [number, number]; p: number[]; bridge: number[]; parts: PartInfo[]; /** 터널 [처음, 끝, 이름] */ tunnels?: [number, number, string][] }
export { pathEdges };

/** 끝까지 열지 않은 노선(until): 달리는 길과 안내만 그 자리에서 자른다. 조각의 땅과 길은 그 너머까지 그대로 그려 앞이 비어 보이지 않는다 */
function opened(def: SectionDef, route: Route, parts: PartInfo[]) {
  const end = def.until; if (end === undefined || end >= route.length) return { def, route, parts, short: false };
  return { short: true, def: { ...def, pois: def.pois.filter((p) => p.s < end) }, route: route.cut(0, end), parts: parts.filter((p) => p.from < end) };
}

export async function openCourse(def: SectionDef): Promise<Course> {
  const base = `${import.meta.env.BASE_URL}${def.dataPath}`;
  if (def.long) {
    const f = (await (await read(base)('route.json')).json()) as RouteFile, route = new Route(f.p, f.bridge); nudgeRoute(route, def.nudge); levelRoute(route, def.grades); dipRoute(route, def.dips, def.spans); def.onRoute?.(route); landRoute(route, def.ashore);
    if (f.tunnels) return openJoined(def, f, route, base);
    if (def.paths) route.setEdges(pathEdges(def.paths));
    if (def.rings) route.setRings(def.rings);
    if (def.corners) route.corners = def.corners;
    return {
      ...opened(def, route, f.parts), origin: f.origin, osmTimestamp: f.osmTimestamp,
      // 하굿둑은 짧은 데다 강변길을 0~2km 통째로 지어, 앞부분만 지어도 거의 빨라지지 않는다
      windowed: def.id !== 'nakdong-hagudduk',
      async load(i, got, win) {
        const [a, b] = win ?? f.parts[i].span;
        const t = await loadTiles(`${base}/${f.parts[i].dir}`, undefined, got), cut = route.cut(a, b), d = yardRows(shiftDef(def, a, b, route.length), cut); cut.bends = d.bends ?? []; moveBank(d, cut, t.vector, t.height, t.shore, t.cover); if (def.id === 'hangang' && def.streams) { const { stream } = await import('../world/namhangang-pool'); for (const q of def.streams) { stream({ ...q, level: t.vector.waterLevel }, t.vector, t.height, t.shore, t.cover); } const { offCreek } = await import('./hangang-creeks'); /* 물길을 판 자리의 지도 물길 선은 땅에 칠하지 않는다 */ t.vector.streams = t.vector.streams.filter(offCreek); } stretchSpans(d, t.vector); dropRoads(d, cut, t.vector); if (def.id === 'nakdong-hagudduk') (await import('../core/hagudduk-ground')).pruneDam(t.vector, cut); joinDual(d, cut, t.vector);
        addFootprints(def.id, route, t.vector); await (await import('./namhangang-woods')).fillWoods(def.id, d, f.parts[i].dir, t);
        return { ...t, def: d, part: { index: i, from: a, route: cut } };
      },
    };
  }
  // 짧은 구간: 통째로 한 조각
  const vector = (await (await read(base)('vector.json')).json()) as SectionVector, route = new Route(vector.route!.p, vector.route!.bridge); nudgeRoute(route, def.nudge);
  const heights = def.id === 'neungnae-yangsu' ? await import('./namhangang-heights') : null; heights?.setHeights(route, (await import('./namhangang-kept')).KEPT.from);
  return { def, route, short: false, origin: vector.origin, osmTimestamp: vector.osmTimestamp, parts: [{ dir: '', from: 0, to: route.length, span: [0, route.length] }], load: async (_i, got) => { const t = await loadTiles(base, vector, got); dropRoads(def, route, t.vector); heights?.settleGround(route, t.vector, t.height, t.cover); return { ...t, def, sunk: heights?.sunkBy(route), route: heights ? route : undefined /* 높이를 고친 노선을 장면도 그대로 쓴다. 비우면 옛 높이로 다시 만든다 */ }; } };
}

/** 터널이 있는 노선의 폭: 터널 안과 그 앞 14m 는 산이 바싹 붙어 평평한 자리가 좁다 */
export function tunnelEdges(def: SectionDef): Edge[] {
  const all = pathEdges(def.paths ?? []), near: Edge[] = [];
  for (const t of def.tunnels ?? []) for (const q of all) { const from = Math.max(q.from, t.from - 14), to = Math.min(q.to, t.to + 14); if (to > from) near.push({ ...q, from, to, flatOnly: true, flatL: 3.1, flatR: Math.max(3.1, q.r + 0.5) }); }
  return [...all, ...near];
}

/** 터널이 있고 이미 만들어 둔 구간을 끼운 긴 노선(남한강) */
async function openJoined(plain: SectionDef, f: RouteFile, route: Route, base: string): Promise<Course> {
  const def: SectionDef = { ...plain, tunnels: f.tunnels!.map(([from, to, name]) => ({ from, to, name, ...plain.tunnelLook?.[name] })) };
  const [{ joinPart }, { fillPool, pickCrest }] = await Promise.all([import('./namhangang-join'), import('../world/namhangang-pool')]);
  // 길 높이를 다시 잡은 자료(namhangang-heights.ts)는 남한강 것이다. 북한강도 이 함수로 열므로 남한강에서만 건다
  const heights = def.id === 'namhangang' ? await import('./namhangang-heights') : null; heights?.setHeights(route);
  if (def.id === 'namhangang') landBridges(route);
  route.bends = def.bends ?? []; // 급한 굽이를 곡선으로 잇는 범위
  route.setEdges(def.id === 'namhangang' ? (await import('./namhangang')).namhangangEdges(def) : tunnelEdges(def), def.tunnels);
  const info = f.parts.find((p) => p.own), ownDef = info && (await findSection(info.own!))!, ownBase = ownDef && `${import.meta.env.BASE_URL}${ownDef.dataPath}`;
  let own: Own | null = null, ownVector: SectionVector | undefined;
  if (info && ownDef) { ownVector = (await (await read(ownBase!)('vector.json')).json()) as SectionVector; own = { info, def: ownDef, route: new Route(ownVector.route!.p, ownVector.route!.bridge) }; nudgeRoute(own.route, ownDef.nudge); heights?.setHeights(own.route, (await import('./namhangang-kept')).KEPT.from); }
  return {
    ...opened(def, route, f.parts), origin: f.origin, osmTimestamp: f.osmTimestamp,
    windowed: true,
    async load(i, got, win) {
      const p = win ? { ...f.parts[i], span: win } : f.parts[i], j = joinPart(def, route, p, own), t = await (p.own ? loadTiles(ownBase!, ownVector, got) : loadTiles(`${base}/${p.dir}`, undefined, got));
      addFootprints(p.own ?? def.id, route, t.vector); // 따로 만든 건물 자리의 지도 상자를 뺀다
      j.route.bends = j.def.bends ?? [];
      joinDeck(t.vector); if (!p.own) stretchSpans(j.def, t.vector); dropRoads(p.own ? own!.def : j.def, j.route, t.vector); if (!p.own) joinDual(j.def, j.route, t.vector);
      if (def.crests) j.def.crest = pickCrest(def.crests, t.vector.grid);
      heights?.settleGround(route, t.vector, t.height, t.cover); fillPool(j.def, t.vector, t.height, t.shore, t.cover, route);
      await (await import('./namhangang-woods')).fillWoods(def.id, j.def, p.own ? 'own' : p.dir, t);
      return { ...t, def: yardRows(j.def, j.route), sunk: heights?.sunkBy(route), part: { index: i, from: j.from, route: j.route, keep: !!p.own, tails: j.tails } };
    },
  };
}
