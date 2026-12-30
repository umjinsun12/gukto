import type { Pace } from '../core/pace';
import * as THREE from 'three';
import { clamp, rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BAY_WORKS, BLOCK_WORKS, CLEAR, DECK_WORKS, DIRT_WORKS, GANTRY, ISLAND_ROAD, LAMP_WORKS, LINE_WORKS, MARK_WORKS, PAINT_WORKS, PLAIN_WORKS, PLAZA, PLAZA_AT, POLE_WORKS, RAIL_GAP, RAIL_WORKS, ROAD_AGE, ROAD_DECKS, ROAD_WORKS, roadMid, SHELVES, SIGN_WORKS, SLOW_SIGN, SPAN_WORKS, TONE_WORKS, WALL_WORKS, type RailWork } from '../sections/bukhangang.works';
import { aged } from './asphalt';
import { UP_SOLAR } from '../sections/bukhangang.up';
import { buildSpots } from './bukhangang-spots';
export { BukhangangField } from './bukhangang-field';
export { spreadClear } from './bukhangang-yards';
import { buildSpots2 } from './bukhangang-spots2';
import { brookSkin, buildSpots3 } from './bukhangang-spots3';
import { buildSpots4 } from './bukhangang-spots4';
import { BukhangangField, brookAt } from './bukhangang-field';
import { buildSpots5 } from './bukhangang-spots5';
import { buildSpots6 } from './bukhangang-spots6';
import { buildSpots7 } from './bukhangang-spots7';
import { buildSpots8 } from './bukhangang-spots8';
import { buildEnd } from './bukhangang-end';
import { buildFar } from './bukhangang-far';
import { buildOverRail } from './bukhangang-overrail';
import { buildSolar } from './bukhangang-solar';
import { buildSpots9 } from './bukhangang-spots9';
import { buildCuts } from './bukhangang-cuts';
import { buildHalls } from './bukhangang-halls';
import { buildExpressway } from './bukhangang-expressway';
import { buildGangchon } from './gangchon-bridge';
import { rockMaterial } from './cliffs';
import { heap, ledges } from './ledges';
import { UIAM_HEAPS } from '../sections/bukhangang.uiam';
import { buildCerts } from './bukhangang-certs';
import { buildTurns } from './bukhangang-turns';
import { buildShops } from './bukhangang-shops';
import { buildOldRail } from './bukhangang-oldrail';
import { buildLook } from './bukhangang-look';
import { buildNooks } from './bukhangang-nooks';
import { buildStation } from './bukhangang-station';
import { BROOKS } from '../sections/bukhangang.mid';
import { buildYard, yardClear } from './bukhangang-yard';
import { buildVillage, villageClear } from './bukhangang-village';
import { buildYards, spreadClear, yardsClear } from './bukhangang-yards';
import { strandRocks } from './bukhangang-strand';
import { buildPonds } from './bukhangang-pools';
import { buildLinks } from './bukhangang-links';
import type { YardMat } from '../sections/bukhangang.yards';
import { buildTerraces } from './bukhangang-terraces';
import { beamMatrix, box, cyl, merge, sweep, T, tint, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 북한강 자전거길의 난간, 줄, 광장과 물가 시설. 자리는 sections/bukhangang.works.ts 에 있고 여기서는 모양만 만든다 */
type V3 = THREE.Vector3; type Shape = 'bar' | 'tube' | 'beam';
const CHUNK = 160;

/** 전체 노선 거리로 자리를 찾는다. 노선 밖(출발점 뒤)은 끝의 방향으로 곧게 늘린다 */
function places(field: TerrainField) {
  const route = field.route, off = field.data.part?.from ?? 0, L = route.length;
  const P = (S: number, l: number): Station & { s: number } => { const s = S - off, c = clamp(s, 0, L), p = route.offset(c, l), d = s - c; return { x: p.x + p.tx * d, y: p.y, z: p.z + p.tz * d, tx: p.tx, tz: p.tz, s }; };
  /** 조각에 걸친 범위만 남긴다. 출발점 뒤는 첫 조각이 맡는다 */
  const span = (a: number, b: number): [number, number] | null => { const f = Math.max(a, off > 0 ? off : -60), t = Math.min(b, off + L); return t - f > 0.5 ? [f, t] : null; };
  return { P, span, has: (S: number) => S >= (off > 0 ? off : -60) && S <= off + L, off };
}

/** 풀·덤불·나무를 두지 않을 자리 */
export function workCover(field: TerrainField): (x: number, z: number) => boolean {
  const { off } = places(field), rock = SHELVES.flatMap((q) => q.rock.map(([a, b]) => [a, b, -(q.cliff + 3.4), -q.cliff + 1] as const)), all = [...CLEAR, ...rock].filter((q) => q[1] >= off && q[0] < off + field.route.length), yard0 = yardClear(field.route, off), town = villageClear(field.route, off), lots = yardsClear(field.route, field.data), gate = (x: number, z: number) => field instanceof BukhangangField && field.gate(x, z), yard = (x: number, z: number) => yard0(x, z) || town(x, z) || gate(x, z) || lots(x, z); if (!all.length) return yard;
  const o = field.route.at(0), first = off === 0;
  return (x, z) => {
    if (yard(x, z)) return true; const h = field.route.nearest(x, z, 60); if (!h) return false; let s = h.s + off, l = h.lateral;
    if (first && h.s < 0.5) { const dx = x - o.x, dz = z - o.z; s = Math.min(s, dx * o.tx + dz * o.tz); l = -dx * o.tz + dz * o.tx; }
    return all.some((q) => s > q[0] && s < q[1] && l > q[2] && l < q[3]);
  };
}

/** 길 바로 옆 풀까지 비울 정도. 노선 자리로 가린다 */
export function workBare(field: TerrainField): (h: { s: number; lateral: number; d: number }) => boolean {
  const { off } = places(field), town = villageClear(field.route, off), lots = yardsClear(field.route, field.data), all = CLEAR.filter((q) => q[1] >= off && q[0] < off + field.route.length); // 출발점 뒤는 노선 거리가 0 으로 잘리므로 떨어진 만큼 뒤로 되돌린다
  return (h) => { { const p = field.route.offset(h.s, h.lateral); if (lots(p.x, p.z)) return true; } if (h.s + off > 53586 && h.s + off < 54216) { const p = field.route.offset(h.s, h.lateral); if (town(p.x, p.z)) return true; } const s = off === 0 && h.s < 0.05 ? -Math.sqrt(Math.max(0, h.d * h.d - h.lateral * h.lateral)) : h.s + off; if (s > 25696 && s < 26016 && inBrook(s, h.lateral)) return true; return all.some((q) => s >= q[0] && s < q[1] && h.lateral > q[2] && h.lateral < q[3]); };
}
/** 88번 앞: 물가가 길 쪽으로 다가온 자리에서는 물 위에 갈대를 두지 않는다 */
const inBrook = (s: number, l: number) => BROOKS.some((q) => { const w = brookAt(q, s); return !!w && l > w[0] + 0.4 && l < w[1]; });

/** 저절로 서는 전봇대와 가드레일을 두지 않을 자리 */
export function workPlain(field: TerrainField, bare: (h: { s: number; lateral: number; d: number; y: number; bridge: boolean }) => number): typeof bare { const { off } = places(field); return (h) => { const s = h.s + off; return PLAIN_WORKS.some((q) => s > q[0] && s < q[1] && h.lateral > q[2] && h.lateral < q[3]) ? 2 : bare(h); }; }

/** 길쭉한 것을 모양마다 묶어 그린다 */
class Bars {
  private readonly cells = new Map<string, THREE.Matrix4[]>();
  private readonly shapes: Record<Shape, THREE.BufferGeometry>;
  private readonly far = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1, true).rotateX(Math.PI / 2);
  /** 멀리 있는 각재: 마개 두 장을 뺀 상자 */
  private readonly hollow = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.setIndex([...g.index!.array].slice(0, 24)); g.clearGroups(); return g; })();
  constructor(private readonly mats: Record<string, THREE.Material>) {
    // 골판 가로대: 가운데가 들어간 W 꼴 판
    const w = new THREE.Shape(([[-0.5, 0.5], [0.4, 0.25], [-0.1, 0], [0.4, -0.25], [-0.5, -0.5], [-0.7, -0.42], [-0.4, 0], [-0.7, 0.42]] as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)));
    const beam = new THREE.ExtrudeGeometry(w, { depth: 1, bevelEnabled: false }); beam.translate(0, 0, -0.5);
    this.shapes = { bar: new THREE.BoxGeometry(1, 1, 1), tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, true).rotateX(Math.PI / 2), beam };
  }
  add(S: number, mat: string, shape: Shape, a: V3, b: V3, w: number, h = w) { const k = `${Math.floor(S / CHUNK)}|${mat}|${shape}`, l = this.cells.get(k); const m = beamMatrix(a, b, w, h); if (l) l.push(m); else this.cells.set(k, [m]); }
  build(group: THREE.Group) {
    for (const [k, list] of this.cells) { const [, mat, shape] = k.split('|'), m = new THREE.InstancedMesh((mat === 'knit' ? this.far /* 철망의 가는 철사는 굵기가 한 점보다 가늘어 세모 막대로 충분하다 */ : this.shapes[shape as Shape]).clone(), this.mats[mat], list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = mat !== 'wire' && mat !== 'knit'; /* 철망의 가는 철사는 그림자가 보이지 않는다 */ m.receiveShadow = true; m.matrixAutoUpdate = false; m.computeBoundingSphere(); 
      // 둥근 막대는 90m 넘게 떨어지면 세모 막대로, 각재는 마개를 뺀 상자로 바꾼다. 굵기가 한 점보다 가늘어 모습은 같다
      if (shape === 'beam') { group.add(m); continue; }
      const c = m.boundingSphere!.center, lod = new THREE.LOD(), far = new THREE.InstancedMesh((shape === 'bar' ? this.hollow : this.far).clone(), this.mats[mat], list.length); far.instanceMatrix = m.instanceMatrix; far.boundingSphere = m.boundingSphere; far.receiveShadow = true; far.matrixAutoUpdate = false;
      lod.position.copy(c); for (const q of [m, far]) { q.matrix.makeTranslation(-c.x, -c.y, -c.z); } lod.addLevel(m, 0); lod.addLevel(far, m.boundingSphere!.radius + 90); lod.updateMatrixWorld(true); group.add(lod); }
    for (const g of Object.values(this.shapes)) g.dispose(); this.far.dispose(); this.hollow.dispose();
  }
}
const std = (color: string, roughness = 0.75, k = 0.5) => weathered(new THREE.MeshStandardMaterial({ roughness, metalness: 0, color }), k);
const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, color: string, weight = 700, align: CanvasTextAlign = 'center') => { g.font = `${weight} ${px}px "IBM Plex Sans KR", "Apple SD Gothic Neo", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y); };

export async function buildBukhangangWorks(pace: Pace, field: TerrainField, tarmac: () => THREE.Material): Promise<THREE.Group> {
  const group = new THREE.Group(), { P, span, has, off } = places(field), route = field.route;
  const bars = new Bars({
    twin: std('#454748'), foot: std('#a29c90', 0.9, 1), dark: std('#4a5056'), silver: std('#aab0b2', 0.55), pale: std('#d9dad4', 0.7), sky: std('#4a83cf', 0.6, 0.35), hand: std('#96755d', 0.7), post: std('#9ba1a4', 0.6), zinc: std('#737b7f', 0.6), yellow: std('#e2a90f', 0.7), wire: std('#6c7071', 0.6), stone: std('#77797a', 0.9, 1), curb: std('#b8b3a8', 0.9, 1), lime: std('#a9bd7c', 0.7), jade: std('#9fc4c2', 0.6), wood: std('#6a3f2b', 0.85), slat: std('#5d3426', 0.85),
    sea: std('#7fae9c', 0.6), powder: std('#a9cbe0', 0.55), oxide: std('#5a2c22', 0.85, 1.4), cedar: std('#54393a', 0.85), umber: std('#3d2e28', 0.8), net: std('#2f6d55', 0.7), fence: std('#4a9a4c', 0.6), moss: std('#4d7a5c', 0.65), pipe: std('#5b544b', 0.55), rust: std('#b3532f', 0.65), corten: std('#5d4128', 0.85, 1.4), girder: std('#5a5c5a', 0.7, 1.2), orange: std('#c0793a', 0.6, 0.4), banner: std('#d8c3c6', 0.8), flex: std('#c9402c', 0.6, 0.4), band: std('#e6e2d8', 0.6, 0.4), khaki: std('#8d8a72', 0.6), stake: std('#857a6c', 0.8), block: std('#bb8b10', 0.85, 1.6), butter: std('#d9b25c', 0.9, 1), iron: std('#43474a', 0.7), knit: std('#565b5d', 0.7), twig: std('#3a2a22', 0.95, 1), rack: std('#4a4f51'), log: std('#4e3b35', 0.85), cap: std('#2f2f30'), clamp: std('#787d7e'), pole: std('#8a7a62', 0.95), steel: std('#9fa4a4', 0.45), white: std('#e3e3dd', 0.7),
  });
  let bend: ((s: number) => number) | null = null;
  const V = (S: number, l: number, dy: number, /** 참이면 땅 위, 수면 길보다 그만큼(m) 위 */ ground: boolean | number = false) => { const p = P(S, bend ? l + bend(S) : l); return new THREE.Vector3(p.x, (ground === true ? field.height(p.x, p.z) : p.y + (ground || 0)) + dy, p.z); };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = false) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = cast; o.matrixAutoUpdate = false; group.add(o); return o; };
  const solids = new Map<number, THREE.BufferGeometry[]>(); // 200m 씩 나눠, 화면 밖의 것은 그리지 않게 한다
  const put = (S: number, l: number, list: THREE.BufferGeometry[], turn = 0, y?: number) => { const p = P(S, l), m = T(p.x, y ?? field.height(p.x, p.z), p.z, Math.atan2(p.tx, p.tz) + turn); const c = Math.floor(S / 200), into = solids.get(c) ?? []; solids.set(c, into); for (const g of list) { g.applyMatrix4(m); into.push(g); } };

  // ---------------- 난간 ----------------
  const rails: Record<RailWork['kind'], (w: RailWork, a: number, b: number, d: number, i: number, last: boolean) => void> = {
    // 두 기둥이 붙은 판 난간. 판 길이 2m, 붙은 두 기둥의 가운데 사이 0.22m
    twin(w, a, b, d, i) {
      const g = Math.abs(w.lat) > 2.6, e = 0.11 / d, at = (t: number, h: number) => { const v = V(a, w.lat, 0, g).lerp(V(b, w.lat, 0, g), t); v.y += h; return v; };
      for (const t of [e, 1 - e]) bars.add(a, 'twin', 'bar', at(t, -0.1), at(t, 1.17), 0.085, 0.085);
      bars.add(a, 'twin', 'bar', at(e * 0.5, 1.19), at(1 - e * 0.5, 1.19), 0.12, 0.05); for (const h of [0.2, 0.44, 0.68, 0.92]) bars.add(a, 'twin', 'bar', at(e, h), at(1 - e, h), 0.03, 0.042);
      if (i >= 0) bars.add(a, 'foot', 'bar', at(-0.09, -0.16), at(0.09, -0.16), 0.24, 0.14);
    },
    tan(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) { bars.add(a, 'post', 'tube', V(s, w.lat, -0.35), V(s, w.lat, 1.1), 0.11); bars.add(a, 'yellow', 'tube', V(s, w.lat, 0.9), V(s, w.lat, 0.98), 0.117); } bars.add(a, 'hand', 'tube', V(a, w.lat, 1.14), V(b, w.lat, 1.14), 0.09); for (const h of [0.42, 0.78]) bars.add(a, 'post', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.05); },
    road(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, w.white ? 'pale' : 'dark', 'bar', V(s, w.lat, -0.2), V(s, w.lat, 1.14), 0.12, 0.09); for (const h of w.white ? [0.27, 0.54, 0.81, 1.08] : [0.5, 0.79, 1.08]) bars.add(a, w.white ? 'pale' : 'silver', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.045); },
    deck(w, a, b, _d, _i, last) {
      for (const s of last ? [a, b] : [a]) { bars.add(a, 'dark', 'bar', V(s, w.lat, -0.05), V(s, w.lat, 1.36), 0.15, 0.07); bars.add(a, 'dark', 'bar', V(s - 0.11, w.lat, 0.02), V(s + 0.11, w.lat, 0.02), 0.22, 0.03); }
      bars.add(a, 'dark', 'tube', V(a, w.lat, 1.38), V(b, w.lat, 1.38), 0.085); for (const h of [0.2, 0.42, 0.64, 0.86, 1.08]) bars.add(a, 'dark', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.034);
    },
    lake(w, a, b, _d, _i, last) {
      const g = !route.isBridge(P(a, 0).s), o = -Math.sign(w.lat) * 0.085, y = (s: number, l: number, h: number) => V(s, l, h, false);
      const top = w.bars === 2 ? 1.22 : 1.42; for (const s of last ? [a, b] : [a]) { bars.add(a, 'post', 'tube', y(s, w.lat, -0.35), y(s, w.lat, top - 0.03), 0.115); bars.add(a, 'yellow', 'tube', y(s, w.lat, top - 0.21), y(s, w.lat, top - 0.13), 0.121); }
      if (g) bars.add(a, 'curb', 'bar', y(a, w.lat - Math.sign(w.lat) * 0.04, -0.14), y(b, w.lat - Math.sign(w.lat) * 0.04, -0.14), 0.34, 0.24);
      bars.add(a, 'hand', 'tube', y(a, w.lat, top), y(b, w.lat, top), 0.095); for (const h of w.bars === 2 ? [0.36, 0.84] : [0.35, 0.72, 1.08]) bars.add(a, 'sky', 'beam', y(w.lat > 0 ? a : b, w.lat + o, h), y(w.lat > 0 ? b : a, w.lat + o, h), 0.06, 0.16);
    },
    wire(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'stone', 'bar', V(s, w.lat, -0.4, true), V(s, w.lat, 1.12, true), 0.16); for (const h of [0.36, 0.58, 0.8, 1.02]) bars.add(a, 'wire', 'tube', V(a, w.lat, h, true), V(b, w.lat, h, true), 0.016); },
    cable(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) { bars.add(a, 'white', 'tube', V(s, w.lat, -0.1), V(s, w.lat, 0.84), 0.13); bars.add(a, 'yellow', 'tube', V(s, w.lat, 0.62), V(s, w.lat, 0.72), 0.137); } bars.add(a, 'steel', 'beam', V(a, w.lat - 0.08, 0.3), V(b, w.lat - 0.08, 0.3), 0.05, 0.17); for (const h of [0.55, 0.74]) bars.add(a, 'steel', 'tube', V(a, w.lat - 0.08, h), V(b, w.lat - 0.08, h), 0.035); },
    wave(w, a, b, d, i, last) {
      for (const s of last ? [a, b] : [a]) { bars.add(a, 'umber', 'bar', V(s, w.lat, -0.2, w.ground), V(s, w.lat, 1.16, w.ground), 0.15); bars.add(a, 'umber', 'bar', V(s, w.lat, 1.16, w.ground), V(s, w.lat, 1.22, w.ground), 0.19); }
      const up = i % 2 ? 1 : -1, y = (h: number, t: number, k: number) => h + up * k * Math.sin(t * Math.PI), n = 6; for (const [h, k, q] of [[0.98, 0.1, 0.09], [0.72, 0.16, 0.06], [0.46, 0.16, 0.06], [0.2, 0.06, 0.06]]) for (let j = 0; j < n; j++) bars.add(a, 'umber', 'bar', V(a + (d * j) / n, w.lat, y(h, j / n, k), w.ground), V(a + (d * (j + 1)) / n, w.lat, y(h, (j + 1) / n, k), w.ground), q);
    },
    bow(w, a, b, _d, _i, last) {
      const e = Math.sign(w.lat), o = (h: number) => w.lat + e * 0.24 * Math.sin((Math.min(1.3, Math.max(0, h)) / 1.3) * Math.PI), hs = [-0.1, 0.2, 0.45, 0.7, 0.95, 1.15, 1.3];
      for (const s of last ? [a, b] : [a]) for (let k = 0; k + 1 < hs.length; k++) for (const t of [-0.045, 0.045]) bars.add(a, 'clamp', 'bar', V(s + t, o(hs[k]), hs[k]), V(s + t, o(hs[k + 1]), hs[k + 1]), 0.02, 0.11);
      for (const h of [0.14, 0.32, 0.5, 0.68, 0.86, 1.04]) bars.add(a, 'steel', 'tube', V(a, o(h) - e * 0.03, h), V(b, o(h) - e * 0.03, h), 0.034); bars.add(a, 'steel', 'tube', V(a, o(1.3), 1.31), V(b, o(1.3), 1.31), 0.085);
    },
    log(w, a, b, _d, _i, last) {
      for (const s of last ? [a, b] : [a]) { bars.add(a, 'log', 'bar', V(s, w.lat, 0, w.ground), V(s, w.lat, 1.17, w.ground), 0.125); bars.add(a, 'cap', 'bar', V(s, w.lat, 1.15, w.ground), V(s, w.lat, 1.21, w.ground), 0.165); bars.add(a, 'cap', 'bar', V(s, w.lat, 0, w.ground), V(s, w.lat, 0.07, w.ground), 0.18); }
      for (const h of [0.2, 0.47, 0.75, 1.04]) { bars.add(a, 'log', 'tube', V(a + 0.11, w.lat, h, w.ground), V(b - 0.11, w.lat, h, w.ground), 0.075); for (const s of [a + 0.1, b - 0.1]) bars.add(a, 'clamp', 'tube', V(s - 0.035, w.lat, h, w.ground), V(s + 0.035, w.lat, h, w.ground), 0.09); }
    },
    // 92번 나무 보도: 갓 얹은 굵은 갈색 기둥, 위 가로대 둘과 아래 가로대 하나, 세로 살 넷
    strand(w, a, b, _d, _i, last) { const g = Math.abs(w.lat) > 2; for (const s of last ? [a, b] : [a]) bars.add(a, 'dark', 'bar', V(s, w.lat, -0.3, g), V(s, w.lat, 1.14, g), 0.07); for (const h of [0.22, 0.42, 0.62, 0.82, 1.02]) bars.add(a, 'dark', 'tube', V(a, w.lat, h, g), V(b, w.lat, h, g), 0.02); },
    creek(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'pipe', 'bar', V(s, w.lat, -0.1), V(s, w.lat, 1.28), 0.13, 0.07); for (let k = 0; k < 7; k++) bars.add(a, 'pipe', 'tube', V(a, w.lat, 0.14 + k * 0.175), V(b, w.lat, 0.14 + k * 0.175), 0.032); },
    black(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'cap', 'tube', V(s, w.lat, -0.3), V(s, w.lat, 1.15), 0.15); for (const h of [0.16, 0.34, 0.52, 0.7, 0.88, 1.06]) bars.add(a, 'cap', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.034); },
    arc(w, a, b, _d, _i, last) {
      const e = Math.sign(w.lat), o = (h: number) => w.lat + e * 0.2 * Math.sin((Math.min(1.2, Math.max(0, h)) / 1.2) * Math.PI) * 0.5 - e * 0.12 * (h / 1.2), hs = [-0.2, 0.15, 0.4, 0.65, 0.9, 1.08, 1.2];
      for (const s of last ? [a, b] : [a]) for (let k = 0; k + 1 < hs.length; k++) { bars.add(a, 'white', 'bar', V(s, o(hs[k]), hs[k]), V(s, o(hs[k + 1]), hs[k + 1]), 0.075, 0.1); if (hs[k] > 0 && hs[k] < 1) bars.add(a, 'yellow', 'bar', V(s, o(hs[k]) - e * 0.07, hs[k]), V(s, o(hs[k + 1]) - e * 0.07, hs[k + 1]), 0.06, 0.05); }
      for (let h = 0.12; h < 1.15; h += 0.115) bars.add(a, 'white', 'tube', V(a, o(h) + e * 0.03, h), V(b, o(h) + e * 0.03, h), 0.022); bars.add(a, 'orange', 'tube', V(a, o(1.2), 1.24), V(b, o(1.2), 1.24), 0.085);
    },
    jade(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'jade', 'bar', V(s, w.lat, -0.1), V(s, w.lat, 1.12), 0.12, 0.09); for (const h of [0.3, 0.52, 0.74]) bars.add(a, 'jade', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.045); bars.add(a, 'jade', 'tube', V(a, w.lat, 1.1), V(b, w.lat, 1.1), 0.1); },
    sea(w, a, b, d) { const e = Math.sign(w.lat); bars.add(a, 'sea', 'bar', V(a, w.lat, 0.55), V(b, w.lat, 0.55), 0.03, 0.8); for (let k = 0; k < d - 0.01; k += 0.25) bars.add(a, 'sea', 'bar', V(a + k, w.lat - e * 0.03, 0.14), V(a + k, w.lat - e * 0.03, 0.96), 0.07); bars.add(a, 'sea', 'bar', V(a, w.lat, 0.1), V(b, w.lat, 0.1), 0.12, 0.08); bars.add(a, 'powder', 'tube', V(a, w.lat, 1.06), V(b, w.lat, 1.06), 0.19); },
    baton(w, a) { bars.add(a, 'cap', 'tube', V(a, w.lat, 0), V(a, w.lat, 0.95), 0.08); for (const h of [0.42, 0.62, 0.82]) bars.add(a, 'yellow', 'tube', V(a, w.lat, h), V(a, w.lat, h + 0.08), 0.086); bars.add(a, 'cap', 'tube', V(a, w.lat, 0), V(a, w.lat, 0.2), 0.16); },
    hoop(w, a, b) { const y = w.up ?? 0, p = (s: number, h: number) => V(s, w.lat, y + h); for (const [u, v] of [[p(a + 0.1, -0.1), p(a + 0.1, 0.62)], [p(a + 0.1, 0.62), p(a + 0.28, 0.8)], [p(a + 0.28, 0.8), p(b - 0.28, 0.8)], [p(b - 0.28, 0.8), p(b - 0.1, 0.62)], [p(b - 0.1, 0.62), p(b - 0.1, -0.1)], [p(a + 0.1, 0.4), p(b - 0.1, 0.4)]]) bars.add(a, 'white', 'tube', u, v, 0.085); },
    plank(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) { bars.add(a, 'cedar', 'bar', V(s, w.lat, -0.25), V(s, w.lat, 1.14), 0.14); bars.add(a, 'slat', 'bar', V(s, w.lat, 1.12), V(s, w.lat, 1.18), 0.19); } for (const h of [0.3, 0.64, 0.98]) bars.add(a, 'cedar', 'bar', V(a, w.lat, h), V(b, w.lat, h), 0.05, 0.1); },
    moss(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'moss', 'bar', V(s, w.lat, -0.3), V(s, w.lat, 1.08), 0.07); for (const h of [0.32, 0.68, 1.05]) bars.add(a, 'moss', 'tube', V(a, w.lat, h), V(b, w.lat, h), h > 1 ? 0.06 : 0.045); },
    // 84번 청평교: 흰 기둥 사이에 부챗살을 편 난간
    fan(w, a, b, d, _i, last) {
      for (const s of last ? [a, b] : [a]) bars.add(a, 'white', 'bar', V(s, w.lat, -0.05), V(s, w.lat, 1.2), 0.1); for (const h of [0.16, 0.95]) bars.add(a, 'white', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.05);
      const c = (t: number) => V(a + d / 2 - Math.cos(t) * d * 0.47, w.lat, 0.16 + Math.sin(t) * 1.25); for (let k = 0; k < 10; k++) bars.add(a, 'white', 'tube', c((k * Math.PI) / 10), c(((k + 1) * Math.PI) / 10), 0.05); for (let k = 1; k < 10; k++) bars.add(a, 'white', 'tube', V(a + d / 2, w.lat, 0.16), c((k * Math.PI) / 10), 0.024);
    },
    // 95번: 철망 울타리. 위는 꼰 줄, 아래는 관, 사이는 마름모 철망
    twig(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'twig', 'tube', V(s, w.lat, -0.4), V(s, w.lat, 0.9), 0.11); for (const h of [0.36, 0.7]) bars.add(a, 'twig', 'tube', V(a - 0.08, w.lat + 0.05, h), V(b + 0.08, w.lat + 0.05, h), 0.07); },
    slat(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'cap', 'bar', V(s, w.lat, -0.3), V(s, w.lat, 1.06), 0.14, 0.12); for (const h of [0.26, 0.5, 0.74, 1.02]) bars.add(a, 'cap', 'bar', V(a, w.lat, h), V(b, w.lat, h), 0.045, 0.07); },
    slim(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'cap', 'bar', V(s, w.lat, -0.35), V(s, w.lat, 1.12), 0.11, 0.09); for (const h of [0.2, 0.38, 0.56, 0.74, 0.92]) bars.add(a, 'cap', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.028); bars.add(a, 'cap', 'tube', V(a, w.lat, 1.12), V(b, w.lat, 1.12), 0.06); },
    edge(w, a, b) { bars.add(a, w.tone ?? 'curb', 'bar', V(a, w.lat, 0.02), V(b, w.lat, 0.02), 0.28, 0.3); },
    amber(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'curb', 'bar', V(s, w.lat, -0.1), V(s, w.lat, 0.82), 0.2); bars.add(a, 'curb', 'bar', V(a, w.lat, 0.06), V(b, w.lat, 0.06), 0.3, 0.3); for (const h of [0.5, 0.78]) bars.add(a, h > 0.6 ? 'yellow' : 'pale', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.1); },
    chain(w, a, b, d, _i, last) {
      if (w.low) { const at = (t: number, h: number) => V(a + d * t, w.lat, h), H = 0.92, n = Math.round(d / 0.2); for (const s of last ? [a, b] : [a]) bars.add(a, 'iron', 'tube', V(s, w.lat, -0.4), V(s, w.lat, 0.84), 0.05); bars.add(a, 'silver', 'tube', at(0, 0.8), at(1, 0.8), 0.028); for (let k = 0; k < d / 0.12; k++) bars.add(a, 'iron', 'tube', at((k * 0.12) / d, 0.785), at(Math.min(1, ((k + 0.8) * 0.12) / d), 0.815), 0.034);
        for (let k = -5; k < n; k++) for (const e of [0, 1]) { const u0 = k / n, u1 = (k + 5) / n, c0 = Math.max(0, u0), c1 = Math.min(1, u1), y = (u: number) => { const q = (u - u0) / (u1 - u0); return -0.13 + H * (e ? 1 - q : q); }; if (c1 - c0 > 0.01) bars.add(a, 'knit', 'bar', at(c0, y(c0)), at(c1, y(c1)), 0.011); } return; }
      for (const s of last ? [a, b] : [a]) bars.add(a, 'silver', 'tube', V(s, w.lat, -0.3, true), V(s, w.lat, 1.2, true), 0.06); bars.add(a, 'pale', 'tube', V(a, w.lat, 1.18, true), V(b, w.lat, 1.18, true), 0.055); bars.add(a, 'silver', 'tube', V(a, w.lat, 0.08, true), V(b, w.lat, 0.08, true), 0.03);
      const at = (t: number, h: number) => { const v = V(a, w.lat, h, true).lerp(V(b, w.lat, h, true), t); return v; }, H = 1.1, n = Math.round(d / 0.22); for (let k = -5; k < n; k++) for (const e of [0, 1]) { const u0 = k / n, u1 = (k + 5) / n, c0 = Math.max(0, u0), c1 = Math.min(1, u1), y = (u: number) => { const q = (u - u0) / (u1 - u0); return 0.08 + H * (e ? 1 - q : q); }; if (c1 - c0 > 0.01) bars.add(a, 'wire', 'bar', at(c0, y(c0)), at(c1, y(c1)), 0.009); }
    },
    // 84번: 보도 안쪽 턱에 얹은 낮은 흰 가로대 둘, 왼쪽 찻길 바깥의 파란 가로대 둘
    curbrail(w, a, b, _d, _i, last) { const m = w.lat > 0 ? 'white' : 'sky', y = w.lat > 0 ? 0 : 0.1; for (const s of last ? [a, b] : [a]) bars.add(a, m, 'bar', V(s, w.lat, 0), V(s, w.lat, 0.68 + y), 0.1, 0.08); for (const h of [0.42, 0.66]) bars.add(a, m, 'bar', V(a, w.lat - 0.06, h + y), V(b, w.lat - 0.06, h + y), 0.06, w.lat > 0 ? 0.09 : 0.13); },
    // 16.0km: 초록 기둥과 초록 철망(2015-07 참고 자료)
    mesh(w, a, b, d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'fence', 'tube', V(s, w.lat, -0.3, true), V(s, w.lat, 1.55, true), 0.065); for (const h of [0.08, 0.36, 0.64, 0.92, 1.2, 1.46]) bars.add(a, 'fence', 'tube', V(a, w.lat, h, true), V(b, w.lat, h, true), 0.013); for (let k = 0.14; k < d; k += 0.14) bars.add(a, 'fence', 'bar', V(a + k, w.lat, 0.06, true), V(a + k, w.lat, 1.5, true), 0.008); },
    vinewire(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'silver', 'bar', V(s, w.lat, -0.3, true), V(s, w.lat, 1.15, true), 0.055); for (const h of [0.3, 0.55, 0.8, 1.05]) bars.add(a, 'silver', 'tube', V(a, w.lat, h, true), V(b, w.lat, h, true), 0.012); },
    flex(_w, a, _b) { const l = _w.lat; bars.add(a, 'flex', 'tube', V(a, l, 0), V(a, l, 0.76), 0.085); for (const h of [0.34, 0.5, 0.66]) bars.add(a, 'band', 'tube', V(a, l, h), V(a, l, h + 0.07), 0.091); bars.add(a, 'dark', 'tube', V(a, l, 0), V(a, l, 0.04), 0.2); },
    bollard(w, a) { bars.add(a, 'stake', 'tube', V(a, w.lat, 0), V(a, w.lat, 0.78), 0.1); },
    pipe(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, w.dark ? 'pipe' : 'khaki', 'bar', V(s, w.lat, -0.1), V(s, w.lat, 1.12), 0.06, 0.1); for (const h of [0.24, 0.45, 0.66, 0.87, 1.1]) bars.add(a, w.dark ? 'pipe' : 'khaki', 'tube', V(a, w.lat, h), V(b, w.lat, h), h > 1 ? 0.06 : 0.042); },
    two(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'dark', 'bar', V(s, w.lat, -0.2), V(s, w.lat, 0.98), 0.12, 0.1); for (const h of [0.55, 0.95]) bars.add(a, 'dark', 'tube', V(a, w.lat, h), V(b, w.lat, h), 0.05); },
    greencap(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'cap', 'bar', V(s, w.lat, 0.7), V(s, w.lat, 1.0), 0.07); bars.add(a, 'moss', 'tube', V(a, w.lat, 0.95), V(b, w.lat, 0.95), 0.1); },
    guard(w, a, b, _d, _i, last) { for (const s of last ? [a, b] : [a]) bars.add(a, 'silver', 'tube', V(s, w.lat, -0.3, w.ground), V(s, w.lat, 0.78, w.ground), 0.12); bars.add(a, 'silver', 'beam', V(w.lat > 0 ? a : b, w.lat - Math.sign(w.lat) * 0.09, 0.6, w.ground), V(w.lat > 0 ? b : a, w.lat - Math.sign(w.lat) * 0.09, 0.6, w.ground), 0.09, 0.32); if (w.two) { const e = w.lat - Math.sign(w.lat) * 0.09, o = w.lat + Math.sign(w.lat) * 0.12; bars.add(a, 'silver', 'beam', V(w.lat > 0 ? a : b, e, 0.22, w.ground), V(w.lat > 0 ? b : a, e, 0.22, w.ground), 0.09, 0.32); for (const y of [0.3, 0.74]) bars.add(a, 'jade', 'tube', V(a, o, y, w.ground), V(b, o, y, w.ground), 0.09); } },
    low(w, a, b, _d, i) { bars.add(a, 'pale', 'beam', V(a, w.lat, 0.3), V(b, w.lat, 0.3), 0.07, 0.3); if (i % 2) bars.add(a, 'silver', 'bar', V(a, w.lat - 0.1, -0.2), V(a, w.lat - 0.1, 0.42), 0.14, 0.1); },
  };
  for (const w of RAIL_WORKS) { if (pace.due) await pace.rest();
    const q = span(w.from, w.to); if (!q) continue; const gap = w.gap ?? RAIL_GAP[w.kind], i0 = Math.ceil((q[0] - w.from) / gap), i1 = Math.floor((q[1] - w.from) / gap); const via = w.via; bend = via ? (s) => roadMid({ mid: via, poly: true }, s) : null;
    for (let i = i0; i < i1; i++) { const a = w.from + i * gap; rails[w.kind](w, a, a + gap, gap, i, i === i1 - 1); }
  }
  bend = null;

  // ---------------- 붙어 가는 찻길 ----------------
  /** 옆 거리가 거리마다 바뀌는 띠. uv 는 미터 */
  const band = (a: number, b: number, f: (s: number) => [number, number], dy: number, lip = 0, up?: [number, number][]) => {
    const n = Math.max(1, Math.ceil((b - a) / 4)), pos: number[] = [], uv: number[] = [], idx: number[] = [], m = lip ? 3 : 2;
    for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n, [l0, l1] = f(s); for (const [l, y] of lip ? [[l0 - 0.1, -lip], [l0, 0], [l1, 0]] : [[l0, 0], [l1, 0]]) { const v = V(s, l, dy + y + (up ? roadMid({ mid: up, poly: true }, s) : 0)); pos.push(v.x, v.y, v.z); uv.push(l, s); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const paint2 = { white: [] as THREE.BufferGeometry[], yellow: [] as THREE.BufferGeometry[] }; let tar: THREE.Material | null = null, redTar: THREE.Material | null = null;
  for (const w of ROAD_WORKS) { if (pace.due) await pace.rest();
    const all = span(w.from, w.to); if (!all) continue; const at = (s: number) => roadMid(w, s), grow = (k: 1 | 2) => { const m = w.wide?.map((q): [number, number] => [q[0], q[k]]); return (s: number) => (m ? roadMid({ mid: m, poly: true }, s) : 0); }, gl = grow(1), gr = grow(2), more = (o: number, s: number) => (o < -1 ? o - gl(s) : o > 1 ? o + gr(s) : o);
    for (const [i, c] of w.lanes.entries()) {
      const a = Math.max(all[0], i ? w.lanes[i - 1].to : w.from), b = Math.min(all[1], c.to); if (b - a < 0.5) continue; const L = c.l * (c.two ? 2 : 1), side = c.side ?? 1;
      if (!w.slab) for (let s = a; s < b; s += 200) { const e = Math.min(b, s + 200), g = band(s, e, (t) => [at(t) - L - side - gl(t), Array.isArray(w.edge) ? roadMid({ mid: w.edge, poly: true }, t) : w.edge ?? -1.3], -0.006, 0.3, w.up); g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1e6), 1)); mesh(g, (tar ??= tarmac())).userData.floor = true; }
      const put_ = (to: 'white' | 'yellow', o: number, wide: number, dash?: [number, number]) => { if (!dash) for (let s = a; s < b; s += 200) paint2[to].push(band(s, Math.min(b, s + 200), (t) => [at(t) + more(o, t) - wide / 2, at(t) + more(o, t) + wide / 2], 0.012, 0, w.up)); else for (let s = Math.ceil(a / (dash[0] + dash[1])) * (dash[0] + dash[1]); s + dash[0] < b; s += dash[0] + dash[1]) paint2[to].push(band(s, s + dash[0], (t) => [at(t) + more(o, t) - wide / 2, at(t) + more(o, t) + wide / 2], 0.012, 0, w.up)); };
      if (w.red) { const q = [Math.max(a, w.red[0]), Math.min(b, w.red[1])]; if (q[1] > q[0]) mesh(band(q[0], q[1], (t) => [at(t) - L - gl(t) - side, at(t) + c.r + gr(t) + 0.1], 0.004, 0, w.up), (redTar ??= weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, color: '#a4655c', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1.4))).userData.floor = true; }
      if (w.split) { put_('yellow', -0.45, 0.13); put_('yellow', 0.45, 0.13); } else if (!c.bare?.includes('c')) put_('yellow', 0, 0.16); if (!c.bare?.includes('r')) put_(c.gold ? 'yellow' : 'white', c.r, 0.16, c.dash?.includes('r') ? [3, 3] : undefined); if (!c.bare?.includes('l')) put_(c.gold ? 'yellow' : 'white', -L, 0.15, c.dash?.includes('l') ? [3, 3] : undefined); if (c.two) put_('white', -c.l, 0.13, [3, 5]);
    }
  }
  const lanePaint = (color: string) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), 1.2);
  if (paint2.white.length) mesh(merge(paint2.white), lanePaint('#cfcdc6')); if (paint2.yellow.length) mesh(merge(paint2.yellow), lanePaint('#cfa22a'));
  const marks = new Map<string, THREE.Material>();
  for (const w of MARK_WORKS) { if (pace.due) await pace.rest();
    if (!has(w.s)) continue; const k = w.kind + (w.yellow ? 'y' : ''); let m = marks.get(k); if (!m) marks.set(k, (m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, map: roadMark(w.kind, w.yellow ? '#d3a72c' : '#d9d7cf'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })));
    const wide = w.w ?? (w.kind === 'diamond' ? 1.1 : 0.9), long = w.kind === 'arrow' || w.kind === 'back' ? 2.6 : w.kind === 'diamond' ? 3.4 : w.kind === 'slow' ? 4.2 : 1.8;
    const one = (s: number, L: number) => { const g = band(s, s + L, () => [w.lat - wide / 2, w.lat + wide / 2], 0.018), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - w.lat) / wide + 0.5, (u.getY(i) - s) / L); return g; };
    if (w.kind === 'bars') { const g: THREE.BufferGeometry[] = []; for (let s = w.s; s < (w.to ?? w.s); s += 1.15) g.push(one(s, 0.22)); mesh(merge(g), m); } else mesh(one(w.s, long), m);
  }

  // ---------------- 태양광 지붕 ----------------
  {
    const BAY = 6.2, HALF = 2.7, L0 = -2.75, L1 = 4.15, ROWS = [-2.35, 3.25], top: THREE.BufferGeometry[][] = [];
    for (const [from, to, way] of UP_SOLAR) {
      const q = span(from, to); if (!q) continue; const n = Math.floor((to - from) / BAY), across = way === 'across', half = across ? BAY / 2 - 0.03 : HALF;
      // 지붕면 높이. d 는 판 가운데에서 길을 따라 잰 거리
      const y = (l: number, d: number) => across ? 3.9 - ((l - L0) / (L1 - L0)) * 0.9 : 3.55 + d * 0.12;
      for (let i = 0; i < n; i++) {
        const s = from + (i + 0.5) * BAY; if (s < q[0] || s >= q[1]) continue;
        for (const l of ROWS) {
          bars.add(s, 'zinc', 'tube', V(s, l, -0.4), V(s, l, y(l, 0) - 0.3), 0.17); bars.add(s, 'curb', 'bar', V(s, l, -0.3), V(s, l, 0.05), 0.4);
          bars.add(s, 'zinc', 'bar', V(s - half, l, y(l, -half) - 0.27), V(s + half, l, y(l, half) - 0.27), 0.12, 0.2); // 기둥 위의 긴 보
          for (const e of [-1, 1]) bars.add(s, 'zinc', 'bar', V(s, l, y(l, 0) - 1.2), V(s + e * 1.35, l, y(l, e * 1.35) - 0.35), 0.08); // V자 버팀대
        }
        for (const d of [-half * 0.86, -half * 0.3, half * 0.3, half * 0.86]) bars.add(s, 'zinc', 'bar', V(s + d, L0 + 0.1, y(L0, d) - 0.11), V(s + d, L1 - 0.1, y(L1, d) - 0.11), 0.07, 0.12); // 판을 받치는 가로 살
        const g = new THREE.BufferGeometry(), c = [V(s - half, L0, y(L0, -half)), V(s + half, L0, y(L0, half)), V(s - half, L1, y(L1, -half)), V(s + half, L1, y(L1, half))]; g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => [v.x, v.y, v.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals();
        (top[Math.floor(s / 200)] ??= []).push(g);
      }
    }
    const list = top.filter(Boolean); if (list.length) {
      const panel = (back: boolean) => canvasTexture(512, 768, (g) => { g.fillStyle = back ? '#8c9196' : '#1c2740'; g.fillRect(0, 0, 512, 768); g.strokeStyle = back ? '#7b8085' : '#2c3a58'; g.lineWidth = 1; for (let x = 0; x < 512; x += 128 / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 768); g.stroke(); } for (let v = 0; v < 768; v += 256 / 12) { g.beginPath(); g.moveTo(0, v); g.lineTo(512, v); g.stroke(); } g.strokeStyle = back ? '#c3c7c9' : '#a9b1b8'; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.strokeRect(i * 128 + 2, j * 256 + 2, 124, 252); if (back) { g.fillStyle = '#23272b'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(i * 128 + 52, j * 256 + 122, 24, 9); } });
      const under = panel(true), up = new THREE.MeshStandardMaterial({ map: panel(false), roughness: 0.3, metalness: 0.1 }), down = new THREE.MeshStandardMaterial({ color: '#5a6068', map: under, emissive: '#5c6a7c', emissiveMap: under, emissiveIntensity: 0.55, envMapIntensity: 0.25, roughness: 0.9, metalness: 0, side: THREE.BackSide });
      for (const l of list) { const g = merge(l), up_ = g.attributes.normal.getY(0) > 0; if (!up_) { up.side = THREE.BackSide; down.side = THREE.FrontSide; } mesh(g, up, true); mesh(g, down); }
    }
  }

  // ---------------- 줄과 바닥 ----------------
  const strip = (a: number, b: number, l0: number, l1: number, dy: number, step = 4) => { const n = Math.max(1, Math.round((b - a) / step)), st = Array.from({ length: n + 1 }, (_, i) => a - off + ((b - a) * i) / n).flatMap((s, i, l) => (i < n && route.bent((s + l[i + 1]) / 2) ? [0, 0.2, 0.4, 0.6, 0.8].map((t) => s + (l[i + 1] - s) * t) : [s])).map((s) => { const p = P(s + off, 0); return { ...p, y: p.y + dy }; }); return sweep(st, [[l0, 0], [l1, 0]], 1); };
  const paint = (color: string, k: number) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), k);
  const colors = { sky: paint('#7fb6d6', 1.1), white: paint('#cfcdc6', 1.1), yellow: paint('#d9b02c', 1), blue: paint('#46617f', 1), red: Object.assign(paint('#94453a', 1), { polygonOffsetFactor: -4, polygonOffsetUnits: -8 }) /* 가로 띠는 세로줄 아래 */ }, runs = new Map<keyof typeof colors, THREE.BufferGeometry[]>();
  for (const w of LINE_WORKS) { if (pace.due) await pace.rest(); const q = span(w.from, w.to); if (!q) continue; if (w.bend) { const mid = w.bend, l = runs.get(w.color) ?? [], put_ = (a: number, b: number) => l.push(band(a, b, (s) => { const c = roadMid({ mid, poly: true }, s) + w.lat; return [c - w.w / 2, c + w.w / 2]; }, 0.012)); if (w.dash) { const d = w.dash[0] + w.dash[1]; for (let i = Math.ceil((q[0] - w.from) / d); w.from + i * d + w.dash[0] <= q[1]; i++) put_(w.from + i * d, w.from + i * d + w.dash[0]); } else for (let a = q[0]; a < q[1]; a += 200) put_(a, Math.min(q[1], a + 200)); runs.set(w.color, l); continue; } if (w.dash) { const [on, no] = w.dash, l = runs.get(w.color) ?? []; for (let i = Math.ceil((q[0] - w.from) / (on + no)); w.from + i * (on + no) + on <= q[1]; i++) { const a = w.from + i * (on + no); l.push(strip(a, a + on, w.lat - w.w / 2, w.lat + w.w / 2, 0.012)); } runs.set(w.color, l); continue; } for (let a = q[0]; a < q[1]; a += 400) { const g = strip(a, Math.min(q[1], a + 400), w.lat - w.w / 2, w.lat + w.w / 2, 0.012); runs.set(w.color, [...(runs.get(w.color) ?? []), g]); } }
  for (const [c, l] of runs) mesh(merge(l), colors[c]);
  const metre = (g: THREE.BufferGeometry, l0: number, l1: number, k: number) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * (l1 - l0) + l0) / k, u.getY(i) / k); return g; };
  const over = (map: THREE.Texture, k: number) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, map, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), k);
  const kinds: Record<(typeof DECK_WORKS)[number]['kind'], [() => THREE.Texture, number, number]> = { // 그림, 되풀이하는 길이(m), 얼룩
    fawn: [() => slurry('#968e85', 82), 8, 1.1], ashen: [() => slurry('#8b8985', 83), 8, 1],
    ecru: [() => slurry('#aa9e7e', 44), 8, 1.05], mint: [() => slurry('#407f79', 232), 8, 0.9], sky: [() => slurry('#9fc0cf', 21), 8, 0.8], soil: [() => speckle('#6e5a44', '#54432f'), 2.4, 1.8], clod: [() => speckle('#614620', '#412d13'), 2.4, 1.3], cream: [() => slurry('#b0a794', 32), 8, 1.1], dun: [() => slurry('#8a7a63', 32), 8, 1.4], silt: [() => speckle('#8f7c5e', '#5f503a'), 3.4, 2.4], scree: [() => speckle('#7a6e60', '#463e36'), 3.4, 2.4], drab: [() => slurry('#a39985', 44), 8, 1.2], taupe: [() => slurry('#746c5f', 44), 8, 1.2], putty: [() => slurry('#8f8778', 58), 8, 1.1], sod: [() => speckle('#5a5c38', '#454b2a'), 2.4, 1.7], shell: [() => slurry('#c0b7a3', 58), 8, 1.1], peel: [() => peeled(0.515), 8, 0.9], worn: [() => peeled(0.62), 8, 0.9], coral: [() => slurry('#9e4a38', 56), 8, 0.9], blush: [() => slurry('#a07a6c', 57), 8, 1.2], peach: [() => slurry('#bf9a7c', 77), 8, 0.9], mauve: [() => slurry('#8f827c', 82), 8, 1.1], pewter: [() => slurry('#a09b92', 83), 8, 1.1], rose: [() => slurry('#7f6b5c', 25), 8, 1.4], oxide: [() => slurry('#7d665e', 91), 8, 1.1], sandy: [() => slurry('#c1996d', 34), 8, 0.8], earth: [() => speckle('#837156', '#665840'), 2.4, 1.6], film: [() => film(), 2.4, 0.5], bluepaint: [() => slurry('#2f5f9a', 9), 8, 1.2], maroon: [() => slurry('#773b39', 4), 8, 1], scarlet: [() => slurry('#6f2c2b', 6), 8, 0.8], ash: [() => speckle('#6d6d69', '#575754'), 2, 1], dust: [() => speckle('#948b7b', '#7d7567'), 2, 1.3], pebbly: [() => speckle('#b5a88f', '#9c8e74'), 2.6, 1.4], grate: [() => bars_(), 0.6, 0.6], drain: [() => gutter(), 0.75, 0.8],
    block: [() => tiles('#8f8f8a', 12), 3.6, 0.8], teal: [() => tiles('#8b9c93', 12), 3, 0.9], clay: [() => slurry('#8a4030', 115), 8, 0.9], loam: [() => speckle('#a88a5e', '#8a6c43'), 2.4, 0.9], rust: [() => speckle('#7f5f40', '#62472d'), 2.4, 1.5], slate: [() => speckle('#686b6c', '#4a4e51'), 1.6, 1.1], shingle: [() => speckle('#b3afa4', '#8b877c'), 1.6, 0.9], paver: [() => tiles('#7f867c', 12), 3, 0.9], umber: [() => tiles('#5f4b42', 12), 2.4, 0.9], herring: [herring, 0.9, 0.7], redpave: [() => tiles('#96584a', 16), 2, 0.9], granite: [() => tiles('#a9a493', 4), 4.8, 0.9], lot: [() => speckle('#77736a', '#5f5b53'), 2, 1.5], bare: [() => speckle('#77736a', '#5f5b53'), 2, 1.5],
    cedar: [() => boards('hsl(6 17%', 35, 10, 0.4), 2.24, 0.7], bark: [() => boards('hsl(20 13%', 33, 12, 0.4), 2.24, 0.7], plank: [() => boards('hsl(17 24%', 50, 14, 0.4), 2.24, 0.7], red: [redPaint, 4, 0.9], pink: [() => slurry('#b07f72', 3), 8, 0.8], apricot: [() => slurry('#b27f5a', 12), 8, 0.9], brick: [() => slurry('#8b3f3c', 2), 8, 0.7], stone: [cobble, 1.6, 0.6], tar: [() => speckle('#64635f', '#51504d'), 2, 0.6], tarmac: [() => speckle('#4a4a48', '#3b3b3a'), 2, 1], kerb: [() => speckle('#a3a097', '#83807a'), 1, 1.2], gravel: [gravel, 1.6, 0.8] };
  /** 땅 높이를 따라 까는 마당. 길 가까이는 길 높이 */
  const carpet = (a: number, b: number, l0: number, l1: number, k: number, out?: [number, number][], inn?: [number, number][], rise = 0, close = 8) => {
    const at = (t: [number, number][] | undefined, s: number, v: number) => { if (!t) return v; const i = Math.min(t.length - 1, Math.max(1, t.findIndex((q) => q[0] >= s))), [p, u] = t[i - 1], [q, w] = t[i]; return u + (w - u) * Math.min(1, Math.max(0, (s - p) / (q - p || 1))); };
    const stops = [...Array.from({ length: Math.max(1, Math.ceil((b - a) / 2)) + 1 }, (_, i, all = Math.max(1, Math.ceil((b - a) / 2))) => a + ((b - a) * i) / all), ...[...(out ?? []), ...(inn ?? [])].map((q) => q[0]).filter((s) => s > a && s < b)].sort((x, y) => x - y).filter((s, i, l) => !i || s - l[i - 1] > 0.02);
    const n = stops.length - 1, m = Math.max(1, Math.ceil((l1 - l0) / 1.5)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const s = stops[i], u0 = at(out, s, l0), l = u0 + ((at(inn, s, l1) - u0) * j) / m, p = P(s, l), near = Math.abs(l) < close; pos.push(p.x, near ? p.y + 0.002 + (Math.abs(l) > 3 ? rise : 0) : field.height(p.x, p.z) + 0.05 + rise, p.z); uv.push(l / k, s / k); if (i < n && j < m) { const c = i * (m + 1) + j; idx.push(c, c + 1, c + m + 1, c + 1, c + m + 2, c + m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const decks = new Map<string, THREE.Material>(), skin = (kind: (typeof DECK_WORKS)[number]['kind'], top = false): [THREE.Material, number] => { const [draw, k, dirt] = kinds[kind], id = top ? `${kind}+` : kind; let m = decks.get(id); if (!m) { decks.set(id, (m = over(draw(), dirt))); if (top) { m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -8; } } return [m, k]; };
  // 회색 바닥은 자갈 알이 보이는 아스팔트(world/asphalt.ts)로 그린다
  let paved: THREE.Material | null = field.data.def.asphalt ? tarmac() : null; if (paved && !paved.defines?.ASPHALT) paved = null; if (paved) { paved.polygonOffsetFactor = -3; paved.polygonOffsetUnits = -6; }
  /** 네거리와 주차장도 같은 아스팔트로: uv 는 미터 그대로 두고 줄이 없는 넓은 바닥으로 그린다 */
  const lot = (g: THREE.BufferGeometry, s = 0) => { const n = g.attributes.position.count; g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(n).fill(1e6), 1)); g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(n).fill(aged(0, ROAD_AGE.find((x) => s >= x[0] && s < x[1])?.[2])), 1)); return g; };
  await pace.rest(); buildYard(route, field.data.part?.from ?? 0, { skin: (k) => (paved && (k === 'tar' || k === 'lot') ? [paved, 1] : skin(k)), white: colors.white, yellow: colors.yellow, mesh: (g, m, cast) => mesh(m === paved ? lot(g) : g, m, cast), solids: put, height: (x, z) => field.height(x, z) });
  const ROADS = new Set<string>(['tar', 'ash', 'tarmac']);
  for (const w of DECK_WORKS) { if (pace.due) await pace.rest();
    const q = span(w.from, w.to); if (!q) continue; const [m, k] = skin(w.kind, w.top);
    if (paved && w.kind === 'lot') { mesh(lot(carpet(q[0], q[1], w.lat[0], w.lat[1], 1, w.out, w.inn, 0, w.near), w.from), paved).userData.floor = true; continue; }
    if (w.kind === 'scree') { const g = carpet(q[0], q[1], w.lat[0], w.lat[1], 3.4, w.out, w.inn, w.rise), p = g.attributes.position, c = new Float32Array(p.count * 3), r = rng(Math.round(w.from)); for (let i = 0; i < p.count; i++) { p.setY(i, p.getY(i) + (r() - 0.45) * 0.36); const x = p.getX(i), z = p.getZ(i), t = 0.5 + 0.3 * Math.sin(x * 0.31 + z * 0.17) + 0.2 * Math.sin(z * 0.53 - x * 0.2), m = 0.86 + r() * 0.2; c.set([(0.68 + 0.2 * t) * m, (0.56 + 0.13 * t) * m, (0.45 + 0.05 * t) * m], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const f = g.toNonIndexed(); f.computeVertexNormals(); mesh(f, rockMaterial()).userData.floor = true; continue; }
    if (w.kind === 'lot' || w.kind === 'bare' || w.kind === 'granite' || w.kind === 'block' || w.kind === 'paver' || w.kind === 'earth' || w.kind === 'film' || w.kind === 'loam' || w.kind === 'rust' || w.kind === 'soil' || w.kind === 'clod' || w.kind === 'teal' || w.flow) { mesh(carpet(q[0], q[1], w.lat[0], w.lat[1], k, w.out, w.inn, w.rise), m).userData.floor = true; continue; }
    if (paved && ROADS.has(w.kind)) {
      for (let a = q[0]; a < q[1]; ) { const r = ROAD_AGE.find((x) => a >= x[0] && a < x[1]), e = Math.min(q[1], a + 200, r ? r[1] : (ROAD_AGE.find((x) => x[0] > a)?.[0] ?? 1e9)), g = metre(strip(a, e, w.lat[0], w.lat[1], 0.006), w.lat[0], w.lat[1], 1), n = g.attributes.position.count, u = g.attributes.uv; for (let i = 0; i < n; i++) u.setY(i, u.getY(i) + a); g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(n).fill(1e6), 1)); g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(n).fill(aged(0, r?.[2])), 1)); mesh(g, paved).userData.floor = true; a = e; }
      continue;
    }
    for (let a = q[0]; a < q[1]; a += 200) mesh(metre(strip(a, Math.min(q[1], a + 200), w.lat[0], w.lat[1], w.kind === 'gravel' ? -0.02 : w.top ? 0.01 : 0.006), w.lat[0], w.lat[1], k), m).userData.floor = true;
  }

  for (const [from, to, l0, l1, kind] of PAINT_WORKS) { if (pace.due) await pace.rest(); const q = span(from, to); if (!q) continue; const [draw, k] = kinds[kind], m = weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, map: draw(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1.4); mesh(metre(strip(q[0], q[1], l0, l1, 0.01), l0, l1, k), m); }

  for (const [a, b, l0, l1, gap] of BAY_WORKS) { if (pace.due) await pace.rest(); if (!has(a)) continue; const g: THREE.BufferGeometry[] = [strip(a, b, l1 - 0.05, l1 + 0.05, 0.016)]; for (let s = a; s <= b; s += gap) g.push(strip(s, s + 0.1, l0, l1, 0.016)); mesh(merge(g), colors.white); }

  // ---------------- 담과 축대, 간판 ----------------
  let ivy: THREE.Material | null = null;
  const faces = new Map<string, THREE.Material>(), face = (k: (typeof WALL_WORKS)[number]['kind']) => { let m = faces.get(k); if (!m) faces.set(k, (m = k === 'grey' || k === 'old' ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, color: k === 'old' ? '#63625b' : '#81827d', side: THREE.DoubleSide }), k === 'old' ? 1.6 : 1.1, 0, true) : weathered(new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, side: THREE.DoubleSide, map: k === 'slate' ? slates() : k === 'moulded' ? moulded() : k === 'crag' ? crags() : k === 'gabion' || k === 'setstone' || k === 'setpale' ? setstone(k) : k === 'sand' ? sandstone() : k === 'rubble' ? rubble() : k === 'red' ? redwall() : k === 'ashlar' ? ashlar() : k === 'flute' ? fluted() : k === 'tin' ? tins() : k === 'rib' ? ribbed() : k === 'brick' ? speckle('#7d4238', '#63332c') : k === 'grime' ? grime() : k === 'stain' ? speckle('#565147', '#37342c') : k === 'lime' ? speckle('#459428', '#397d22') : k === 'timber' ? boards('hsl(28 24%', 30, 6, 0.5) : k === 'conc' ? speckle('#a19c8f', '#827d70') : k === 'soot' ? speckle('#1d1f20', '#131415') : k === 'umber' ? speckle('#4a332d', '#3a2723') : k === 'mural' ? mural() : k === 'white' ? speckle('#cfd0c8', '#b4b8b4') : speckle('#b9684c', '#a85a40') }), 1.2))); return m; };
  // 다리 옆 턱과 난간
  for (const [from, to, l1, l0] of SPAN_WORKS) { if (pace.due) await pace.rest();
    const q = span(from, to); if (!q) continue; const e = Math.sign(l0 - l1), m = Math.max(1, Math.round((q[1] - q[0]) / 3)), st = Array.from({ length: m + 1 }, (_, i) => P(q[0] + ((q[1] - q[0]) * i) / m, 0));
    let g: THREE.BufferGeometry = sweep(st, [[l1, 0.012], [l0 - e * 0.35, 0.012], [l0 - e * 0.35, 0.38], [l0, 0.38], [l0, -0.95], [l0 - e * 0.5, -1.1], [l1, -1.1]], 1); if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); mesh(g, face('conc'), true);
    const l = l0 - e * 0.17, n = Math.max(1, Math.round((q[1] - q[0]) / 2)), u = (q[1] - q[0]) / n;
    for (let i = 0; i <= n; i++) { const s = q[0] + u * i; bars.add(s, 'white', 'bar', V(s, l, 0.36), V(s, l, 1.02), 0.16, 0.13); if (i < n) for (const [h, w] of [[0.66, 0.09], [1, 0.14]]) bars.add(s, 'white', 'bar', V(s, l, h), V(s + u, l, h), w, w); }
    for (let s = from + 13; s < to - 6; s += 13) if (has(s)) for (const o of [0.5, 1.6]) bars.add(s, 'curb', 'tube', V(s, l0 - e * o, -5), V(s, l0 - e * o, -1), 0.7);
  }
  for (const w of WALL_WORKS) { if (pace.due) await pace.rest();
    const q = span(w.from, w.to); if (!q) continue; const n = Math.max(1, Math.ceil((q[1] - q[0]) / 2)), e = Math.sign(w.a), pos: number[] = [], uv: number[] = [], idx: number[] = [], k = w.kind === 'rubble' ? 2.6 : w.kind === 'sand' ? 2.4 : w.kind === 'red' ? 6 : w.kind === 'ashlar' || w.kind === 'moulded' ? 2.2 : w.kind === 'flute' ? 3.2 : w.kind === 'mural' ? 12 : w.kind === 'tin' ? 2.4 : w.kind === 'crag' ? 9 : w.kind === 'grime' ? 9.6 : 1.6;
    const at = (s: number, o: number) => { const l = w.a + ((w.b - w.a) * (s - w.from)) / (w.to - w.from) + e * o, p = P(s, l), low = P(s, w.a + ((w.b - w.a) * (s - w.from)) / (w.to - w.from) ), y = Math.abs(l) < 8 ? p.y : field.height(low.x, low.z); return [p.x, y, p.z] as const; };
    for (let i = 0; i <= n; i++) { const s = q[0] + ((q[1] - q[0]) * i) / n; for (const [o, y, v] of [[0, -0.5, -0.5], [0, w.h, w.h], [w.w, w.h, w.h + w.w], [w.w, -0.5, w.h * 2 + w.w + 0.5]]) { const p = at(s, o); pos.push(p[0], p[1] + y, p[2]); uv.push(s / k, v / k); } if (i < n) for (let j = 0; j < 3; j++) { const c = i * 4 + j; idx.push(c, c + 1, c + 4, c + 1, c + 5, c + 4); } }
    if (w.cap) for (const c of [0, n * 4]) idx.push(c, c + 1, c + 2, c, c + 2, c + 3);
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); mesh(g, face(w.kind), true);
    if (w.ivy) for (const [o, k] of [[-0.05, 1], [-0.2, 0.62]]) { const pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const s = q[0] + ((q[1] - q[0]) * i) / n, wave = 0.92 + 0.13 * Math.sin(s * 0.13) + 0.1 * Math.sin(s * 0.37 + 2), low = w.h * (1 - Math.min(0.98, w.ivy * k * wave * 1.5)), p = at(s, o), r = at(s, w.w * 0.8); pos.push(p[0], p[1] + low, p[2], p[0], p[1] + w.h + 0.06, p[2], r[0], r[1] + w.h + 0.16, r[2]); uv.push(s / 6, 0, s / 6, 0.86, s / 6, 1); if (i < n) for (const j of [0, 1]) { const c = i * 3 + j; idx.push(c, c + 1, c + 3, c + 1, c + 4, c + 3); } }
      const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); v.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); v.setIndex(idx); v.computeVertexNormals(); mesh(v, (ivy ??= ivySkin()), true); }
    if (w.bars) { const up = (s: number, h: number) => { const p = at(s, w.w / 2); return new THREE.Vector3(p[0], p[1] + w.h + h, p[2]); }; for (let s = q[0]; s < q[1] - 1.9; s += 2) { bars.add(s, 'cap', 'bar', up(s, 0), up(s, 0.72), 0.07); for (const h of [0.1, 0.7]) bars.add(s, 'cap', 'bar', up(s, h), up(s + 2, h), 0.045); for (let k = 0.16; k < 2; k += 0.16) bars.add(s, 'cap', 'bar', up(s + k, 0.1), up(s + k, 0.7), 0.02); } }
    if (w.kind === 'red' && !w.plain) for (let s = Math.ceil(q[0] / 2) * 2; s < q[1]; s += 2) { const p = at(s, -0.12); bars.add(s, s % 6 ? 'corten' : 'girder', 'bar', new THREE.Vector3(p[0], p[1] - 0.3, p[2]), new THREE.Vector3(p[0], p[1] + w.h + 1.1, p[2]), 0.26); }
    if (w.kind === 'tin') for (let s = Math.ceil(q[0] / 2.5) * 2.5; s < q[1]; s += 2.5) { const p = at(s, -0.08); bars.add(s, 'oxide', 'bar', new THREE.Vector3(p[0], p[1] - 0.3, p[2]), new THREE.Vector3(p[0], p[1] + w.h + 0.25, p[2]), 0.2); }
    if (w.net === 'hook') { // 기둥 2.1m, 머리는 비탈 쪽이 아니라 길 쪽 위로 0.35m 꺾였다. 철선 간격은 2025년 4월 참고 자료로 본 어림
      const up = (s: number, h: number, o = 0) => { const p = at(s, w.w / 2 + o); return new THREE.Vector3(p[0], p[1] + w.h + h, p[2]); }, n = Math.max(1, Math.round((w.to - w.from) / 2.5)), g = (w.to - w.from) / n;
      for (let i = 0; i < n; i++) { const s = w.from + i * g; if (s < q[0] || s >= q[1]) continue; const e = s + g; bars.add(s, 'knit', 'bar', up(s, -0.3), up(s, 1.85), 0.09); bars.add(s, 'knit', 'bar', up(s, 1.85), up(s, 2.1, -0.3), 0.08); for (const h of [0.12, 0.34, 0.56, 0.78, 1, 1.22, 1.44, 1.66, 1.82]) bars.add(s, 'silver', 'tube', up(s, h), up(e, h), 0.014); for (let k = 0.31; k < g; k += 0.31) bars.add(s, 'silver', 'tube', up(s + k, 0.1), up(s + k, 1.8), 0.007); }
    } else if (w.net) { const up = (s: number, h: number) => { const p = at(s, w.w / 2); return new THREE.Vector3(p[0], p[1] + w.h + h, p[2]); }; for (let s = q[0]; s < q[1] - 2.4; s += 2.5) { bars.add(s, 'silver', 'bar', up(s, -0.2), up(s, 1.8), 0.07); for (let h = 0.08; h < 1.75; h += 0.13) bars.add(s, 'net', 'bar', up(s, h), up(s + 2.5, h), 0.02); for (let k = 0.25; k < 2.5; k += 0.25) bars.add(s, 'net', 'bar', up(s + k, 0.05), up(s + k, 1.72), 0.012); } }
    if (w.rail) { const up = (s: number, h: number) => { const p = at(s, w.w / 2); return new THREE.Vector3(p[0], p[1] + w.h + h, p[2]); }; for (let s = q[0]; s < q[1] - 1.9; s += 2) { bars.add(s, 'rust', 'bar', up(s, 0), up(s, 0.75), 0.06); for (const h of [0.12, 0.75]) bars.add(s, 'rust', 'bar', up(s, h), up(s + 2, h), 0.05); for (let k = 0.2; k < 2; k += 0.2) bars.add(s, 'rust', 'bar', up(s + k, 0.12), up(s + k, 0.75), 0.02); } }
  }
  for (const w of SIGN_WORKS) { if (pace.due) await pace.rest();
    if (!has(w.s)) continue; const c = w.post ?? '#8b8e8c', g = [box(w.w, w.h, 0.16, w.face, T(0, w.up + w.h / 2, 0)), box(w.w + 0.08, 0.07, 0.2, c, T(0, w.up, 0)), box(w.w + 0.08, 0.07, 0.2, c, T(0, w.up + w.h, 0))]; if (w.bar) g.push(box(w.w * 0.98, w.h * 0.24, 0.18, w.bar, T(0, w.up + w.h * 0.86, 0)));
    if (w.mark === 'chev') for (const e of [-1, 1]) g.push(box(w.w * 0.62, w.h * 0.2, 0.02, '#1b1a18', T(0, w.up + w.h * (0.5 + e * 0.17), -0.09, 0, 0, e * 0.75)));
    if (w.mark === 'text') for (const [y, k] of [[0.72, 0.5], [0.48, 0.7], [0.26, 0.6]]) g.push(box(w.w * k, w.h * 0.09, 0.02, '#dfe5ea', T(0, w.up + w.h * y, -0.09)));
    if (w.hung) { for (const y of [0.5, 1.25, 2]) g.push(box(w.w, 0.07, 0.1, '#878e90', T(0, w.up + y, -0.12))); for (const x of [-1.2, 0, 1.2]) g.push(box(0.07, w.h, 0.1, '#878e90', T(x, w.up + w.h / 2, -0.12))); for (const y of [0.6, 1.9]) g.push(box(2.4, 0.1, 0.1, '#80878a', T(2, w.up + y, 0.1))); }
    for (const x of w.hung ? [] : w.one ? [0] : [-w.w / 2 + 0.06, w.w / 2 - 0.06]) g.push(w.one ? cyl(w.w < 1 ? 0.035 : 0.11, w.w < 1 ? 0.035 : 0.14, w.up + 0.2, 12, c, T(x, (w.up - 0.2) / 2, 0.02)) : box(0.09, w.up + w.h, 0.12, c, T(x, (w.up + w.h) / 2 - 0.05, 0.03))); put(w.s, w.lat, g, ((w.turn ?? 0) * Math.PI) / 180);
  }
  // 42번 버스 정류장: 검은 틀에 유리벽, 회색 바닥과 노란 점자 띠. 45번 속도 제한 표지. 47번 쇠 기둥 간판. 22번 앞마당의 돌기둥
  if (has(12144)) {
    put(12144.4, 3.5, [box(1.9, 0.12, 5.2, '#86857d', T(-0.1, 0.04, 0)), box(0.34, 0.015, 4.9, '#c7a02c', T(0.62, 0.11, 0)), box(1.7, 0.14, 4.4, '#26292b', T(-0.05, 2.62, 0)), box(1.9, 0.05, 4.7, '#8d979c', T(-0.05, 2.74, 0, 0, 0, 0.05)), ...[-2.05, -0.7, 0.7, 2.05].map((z) => box(0.08, 2.6, 0.08, '#222527', T(-0.75, 1.3, z))), ...[-2.05, 2.05].map((z) => box(0.08, 2.6, 0.08, '#222527', T(0.62, 1.3, z))), box(0.4, 0.06, 3, '#6a5442', T(-0.5, 0.52, 0)), box(0.05, 0.4, 4.1, '#3a4146', T(-0.75, 0.3, 0)), box(0.07, 1.5, 1, '#e3e4e0', T(-0.72, 1.5, 1.35))]);
    const glass = new THREE.MeshStandardMaterial({ color: '#4d5d63', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), p = P(12144.4, 3.5), ry = Math.atan2(p.tx, p.tz); const g = box(0.03, 1.9, 4.1, '#fff', T(-0.75, 1.5, 0)), e = box(1.3, 1.9, 0.03, '#fff', T(-0.07, 1.5, 2.05)); for (const q of [g, e]) { q.applyMatrix4(T(p.x, field.height(p.x, p.z), p.z, ry)); mesh(q, glass); }
  }
  if (has(13039)) { const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, map: canvasTexture(256, 256, (g) => { g.fillStyle = '#c8232b'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#eeeeea'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill(); text(g, '50', 128, 134, 122, '#1b1c1e', 800); }) })), a = V(13038.9, 2.75, 3.3, true), b = V(13031, 2.0, 3.3, true); disc.position.copy(a); disc.lookAt(b.x, a.y, b.z); disc.add(new THREE.Mesh(new THREE.CircleGeometry(0.36, 28).rotateY(Math.PI).translate(0, 0, -0.01), new THREE.MeshStandardMaterial({ color: '#8f9496', roughness: 0.7 }))); group.add(disc); put(13039, 2.75, [cyl(0.07, 0.09, 8, 12, '#5b6163', T(0, 4, 0)), box(1.6, 0.07, 0.07, '#5b6163', T(0.75, 7.9, 0)), box(0.6, 0.09, 0.2, '#6b7072', T(1.7, 7.9, 0))]); }
  if (has(13635.5)) put(13635.5, 2.5, [box(1, 0.55, 1, '#c8a21f', T(0, 0.27, 0)), ...[-0.28, 0.12].map((x) => box(0.16, 0.56, 1.02, '#24211c', T(x, 0.27, 0, 0, 0, 0))), cyl(0.16, 0.4, 1.1, 4, '#2c2a28', T(0, 1.1, 0, 0.785)), box(0.14, 3.6, 0.14, '#2c2a28', T(0, 3.4, 0)), box(0.55, 2.3, 0.14, '#5e4030', T(0.42, 3, 0)), box(1.5, 0.08, 0.08, '#2c2a28', T(-0.7, 4.7, 0, 0, 0, 0.25))]);
  // 46번 오른쪽: 낮은 나무 울타리에 건 옅은 현수막, 가까운 짙은 목조 가건물(모양은 어림)
  if (has(13345)) {
    for (let s = 13345; s < 13381; s += 3) { bars.add(s, 'wood', 'bar', V(s, 4.7, -0.2), V(s, 4.7, 0.85), 0.09); for (const h of [0.35, 0.75]) bars.add(s, 'wood', 'bar', V(s, 4.7, h), V(s + 3, 4.7, h), 0.07); }
    for (const [a, b] of [[13352, 13356.5], [13358, 13364]]) bars.add(a, 'banner', 'bar', V(a, 4.62, 0.95), V(b, 4.62, 0.95), 0.03, 0.75);
    put(13339.5, 7.9, [box(5, 2.7, 5, '#33291f', T(0, 1.35, 0)), box(6, 0.16, 6.2, '#4a4038', T(0, 2.85, 0, 0, 0, -0.08)), ...Array.from({ length: 12 }, (_, i) => box(0.08, 2.6, 0.07, '#241c15', T(-2.45 + i * 0.44, 1.3, -2.53))), ...Array.from({ length: 12 }, (_, i) => box(0.07, 2.6, 0.08, '#241c15', T(2.53, 1.3, -2.45 + i * 0.44))), box(0.06, 1, 1.6, '#4b5250', T(2.54, 1.5, 0.6)), box(1.8, 1, 0.06, '#4b5250', T(0.7, 1.5, -2.54))]);
  }
  // 22번 앞마당의 흰 돌기둥. 큰 화분은 건물 모형에 들어 있다. 흰 틀에 든 검은 공과 등 다섯이 달린 흰 가로등은 자리만 화소에서 재고 모양은 단순하게 했다
  if (has(6187)) {
    put(6188.6, 13, [tint(new THREE.SphereGeometry(1.1, 28, 20), '#35363c', T(0, 1.45, 0)), ...[0, 1, 2].map((k) => tint(new THREE.TorusGeometry(1.2, 0.05, 6, 8), '#c9b9ae', T(0, 1.45, 0, (k * Math.PI) / 3))), box(1.6, 0.25, 1.6, '#3c3a38', T(0, 0.12, 0))]);
    const W = '#d6d4cd', arms = [-1.45, -0.75, 0, 0.75, 1.45]; put(6186.9, 13.4, [box(1.7, 0.5, 1.7, W, T(0, 0.25, 0)), cyl(0.45, 0.75, 0.9, 8, W, T(0, 0.95, 0)), cyl(0.5, 0.42, 0.9, 8, W, T(0, 1.8, 0)), cyl(0.2, 0.34, 0.8, 10, W, T(0, 2.6, 0)), cyl(0.11, 0.16, 1.9, 10, W, T(0, 3.9, 0)), ...arms.flatMap((x) => { const y = 5.05 + (x === 0 ? 0.35 : 0.12 * Math.abs(x)); return [cyl(0.24, 0.16, 0.55, 6, '#e8e4d6', T(0, y + 0.35, x)), cyl(0.06, 0.3, 0.22, 6, W, T(0, y + 0.74, x)), cyl(0.05, 0.05, 0.3, 6, W, T(0, y, x))]; }), box(0.09, 0.09, 3, W, T(0, 4.9, 0)), box(0.07, 0.3, 1.5, W, T(0, 4.72, 0))]);
  }
  if (has(6202)) put(6202, 8.6, [box(1.4, 0.3, 1.4, '#b9b5aa', T(0, 0.15, 0)), box(0.75, 2.7, 0.75, '#d2d0c9', T(0, 1.6, 0))]);

  // ---------------- 노란 토막 ----------------
  for (const w of BLOCK_WORKS) { if (pace.due) await pace.rest(); const q = span(w.from, w.to); if (q) for (let i = Math.ceil((q[0] - w.from) / w.gap); w.from + i * w.gap < q[1] - 1; i++) { const s = w.from + i * w.gap, t = (((i * 37) % 11) / 11 - 0.5) * 0.07, a = V(s, w.lat + t, 0.17), b = V(s + (w.pale ? 0.85 : 0.64), w.lat - t, 0.17); if (w.pale) { a.y += 0.01; b.y += 0.01; bars.add(s, 'butter', 'bar', a, b, 0.5, 0.36); } else bars.add(s, 'block', 'bar', a, b, 0.24, 0.46); } }

  // ---------------- 가로등 ----------------
  for (const w of LAMP_WORKS) for (const s of w.s) {
    if (!has(s)) continue;
    if (w.kind === 'arm') { const y = 8; put(s, w.lat, [cyl(0.06, 0.085, y, 14, '#4d5153', T(0, y / 2, 0)), box(1.5, 0.07, 0.07, '#4d5153', T(0.72, y - 0.12, 0, 0, 0, -0.05)), box(0.56, 0.08, 0.2, '#5a5e60', T(1.55, y - 0.18, 0)), box(0.46, 0.02, 0.15, '#d8d8cf', T(1.55, y - 0.23, 0))], w.inward && w.lat < 0 ? Math.PI : 0); }
    else if (w.kind === 'town') put(s, w.lat, [cyl(0.07, 0.1, 7.6, 14, '#b4b9ba', T(0, 3.8, 0)), cyl(0.115, 0.125, 1.5, 14, '#3f9440', T(0, 0.75, 0)), box(1.7, 0.07, 0.07, '#b4b9ba', T(0.85, 7.55, 0, 0, 0, 0.08)), box(1.1, 0.05, 0.05, '#b4b9ba', T(0.5, 7.25, 0, 0, 0, 0.35)), box(0.75, 0.1, 0.24, '#c3c7c6', T(1.95, 7.65, 0)), box(0.6, 0.02, 0.18, '#dcdcd2', T(1.95, 7.59, 0)), cyl(0.2, 0.13, 0.26, 12, '#c9a93c', T(-0.55, 4.6, 0)), box(0.5, 0.05, 0.05, '#b4b9ba', T(-0.28, 4.8, 0))], w.inward && w.lat < 0 ? Math.PI : 0);
    else if (w.kind === 'crown') { const c = '#e4e5e0', d = '#cfd1cc'; put(s, w.lat, [cyl(0.15, 0.19, 0.12, 8, d, T(0, 0.06, 0)), cyl(0.1, 0.115, 0.9, 8, c, T(0, 0.55, 0)), cyl(0.075, 0.09, 2.7, 8, c, T(0, 2.3, 0)), cyl(0.12, 0.09, 0.09, 8, d, T(0, 3.66, 0)), cyl(0.46, 0.42, 0.05, 16, c, T(0, 3.76, 0)), cyl(0.36, 0.4, 0.04, 16, d, T(0, 3.72, 0)), cyl(0.075, 0.1, 0.34, 8, c, T(0, 3.96, 0)), cyl(0.18, 0.09, 0.16, 4, c, T(0, 4.2, 0)), cyl(0.02, 0.19, 0.22, 4, c, T(0, 4.39, 0))]); }
    else if (w.kind === 'lily') { const c = '#5e6468'; put(s, w.lat, [cyl(0.045, 0.075, 8.4, 12, c, T(0, 4.2, 0)), cyl(0.1, 0.12, 1.1, 12, '#33383b', T(0, 0.55, 0)), ...[-1, 1].flatMap((e) => [box(0.9, 0.05, 0.05, c, T(e * 0.38, 8.1, 0, 0, 0, e * 0.85)), box(0.8, 0.05, 0.05, c, T(e * 1.0, 8.55, 0, 0, 0, e * 0.25)), box(0.6, 0.08, 0.2, c, T(e * 1.55, 8.62, 0))])], 0, P(s, 0).y); }
    else if (w.kind === 'arms') put(s, w.lat, [cyl(0.07, 0.12, 9.4, 10, '#b9bdbd', T(0, 4.7 + 0.8, 0)), ...[-1, 1].flatMap((e) => [box(2.1, 0.07, 0.07, '#b9bdbd', T(e * 1, 10.25, 0, 0, 0, e * 0.06)), box(0.7, 0.1, 0.24, '#a7abab', T(e * 2.2, 10.28, 0))])], 0, P(s, 0).y);
    else put(s, w.lat, [cyl(0.09, 0.1, 1.3, 12, '#8d8a80', T(0, 0.9, 0)), cyl(0.03, 0.045, 3.4, 10, '#a9aaa4', T(0, 3.2, 0)), tint(new THREE.TorusGeometry(0.3, 0.022, 6, 18, 4.4), '#b4b5af', T(0, 5.3, 0, 0.4, 0, 0.6, 0.5, 1, 1)), box(0.18, 0.62, 0.03, '#a9a69c', T(-0.09, 4.6, 0, 0.5, 0, 0.25))], 0, P(s, 0).y - 0.2);
  }

  for (const w of POLE_WORKS) for (const [i, s] of w.s.entries()) { const lat = w.lats?.[i] ?? w.lat;
    if (!has(s)) continue; const H = w.h; if (w.plain) { put(s, lat, [w.steel ? cyl(0.06, 0.075, H, 12, '#8e9597', T(0, H / 2, 0)) : cyl(0.1, 0.15, H, 12, '#bcb8ae', T(0, H / 2, 0))]); continue; }
    const g = [cyl(0.11, 0.18, H, 12, '#b0aca2', T(0, H / 2, 0)), box(1.7, 0.09, 0.09, '#8f9191', T(0, H - 0.5, 0)), box(1.7, 0.09, 0.09, '#8f9191', T(0, H - 1.5, 0)), ...[-0.75, 0.3, 0.75].flatMap((x) => [0.36, 1.36].map((d) => cyl(0.05, 0.05, 0.2, 8, '#3c3f40', T(x, H - d, 0)))), cyl(0.185, 0.19, 1.1, 12, '#c9a521', T(0, 0.9, 0))];
    if (s < 14800 || (s > 25336 && s < 25536) || (s > 37160 && s < 37350)) for (const y of [0.55, 0.92, 1.29]) g.push(cyl(0.192, 0.193, 0.17, 12, '#23221f', T(0, y, 0))); if (w.lamp) g.push(box(1.7, 0.06, 0.06, '#8f9191', T(w.lamp * 0.85 * Math.sign(-w.lat) * -1, 6.6, 0)), box(0.55, 0.1, 0.22, '#c9ccca', T(w.lamp * 1.8 * Math.sign(-w.lat) * -1, 6.6, 0)));
    put(s, lat, g); const e = w.s[i + 1]; if (e === undefined) continue; // 높은 줄 다섯과 그 아래의 굵은 통신선 둘
    for (const [x, d, thick] of [[-0.75, 0.3, 0.018], [0.3, 0.3, 0.018], [0.75, 0.3, 0.018], [-0.75, 1.3, 0.018], [0.75, 1.3, 0.018], ...(s < 14800 ? [[0.15, H - 6.4, 0.045], [-0.15, H - 5.9, 0.03]] : [])]) { const A = V(s, lat - x, H - d, true), B = V(e, (w.lats?.[i + 1] ?? w.lat) - x, H - d, true), at = (t: number) => { const v = A.clone().lerp(B, t); v.y -= 2.4 * t * (1 - t); return v; }; for (let k = 0; k < 8; k++) bars.add(s, 'dark', 'bar', at(k / 8), at((k + 1) / 8), thick); }
  }
  for (const w of DIRT_WORKS) { if (pace.due) await pace.rest();
    const q = span(w.from, w.to); if (!q) continue; const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = Math.ceil((q[1] - q[0]) / 1.5), m = w.tight ? 16 : 6; /* tight 는 비탈이 꺾이는 데까지 깔려 칸이 성기면 꺾인 자리에서 땅 위로 뜬다 */
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const s = q[0] + ((q[1] - q[0]) * i) / n, v = V(s, w.lat[0] + ((w.lat[1] - w.lat[0]) * j) / m, 0.018, true); pos.push(v.x, v.y, v.z); uv.push(s / 14, (j / m) * (w.tight ? 0.62 : 1)); /* tight: 포장 쪽 가장자리는 흐려지지 않고 붙는다 */ if (i < n && j < m) { const k = i * (m + 1) + j; idx.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, map: bareSoil(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  }
  for (const w of TONE_WORKS) { if (pace.due) await pace.rest(); const q = span(w.from, w.to); if (!q) continue; const m = new THREE.MeshBasicMaterial({ color: w.color, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); mesh(strip(q[0], q[1], w.lat[0], w.lat[1], 0.004), m); }

  // ---------------- 144번: 나란한 찻길 다리 위의 줄, 분리대와 가드레일 ----------------
  for (const w of ROAD_DECKS) { if (pace.due) await pace.rest();
    const q = span(w.from, w.to); if (!q) continue; const lane: Record<'white' | 'yellow', THREE.BufferGeometry[]> = { white: [], yellow: [] };
    for (const [l, c] of [[-3.35, 'yellow'], [-9.75, 'yellow'], [-15.4, 'yellow'], [-22.2, 'white']] as const) lane[c].push(strip(q[0], q[1], l - 0.07, l + 0.07, 0.012));
    for (let s = Math.ceil(q[0] / 13) * 13; s + 5 < q[1]; s += 13) for (const l of [-6.3, -18.8]) lane.white.push(strip(s, s + 5, l - 0.07, l + 0.07, 0.012));
    for (const c of ['white', 'yellow'] as const) mesh(merge(lane[c]), colors[c]);
    const I = ISLAND_ROAD, open = (s: number, [a, b]: [number, number]) => s > a && s < b, runs = ([a, b]: [number, number]) => ([[q[0], Math.min(q[1], a)], [Math.max(q[0], b), q[1]]] as const).filter(([x, y]) => y - x > 0.5).map(([x, y]) => Array.from({ length: Math.ceil((y - x) / 8) + 1 }, (_, i) => P(Math.min(y, x + i * 8), 0)));
    for (const st of runs(I.median)) mesh(sweep(st, [[-13.3, -0.3], [-13.3, 0.5], [-12.5, 0.5], [-12.5, -0.3]], 1, true), std('#b9ae9c', 0.9, 1.2), true);
    for (const st of runs(I.outer)) mesh(sweep(st, [[-23.6, -0.3], [-23.6, 0.55], [-23.3, 0.55], [-23.3, -0.3]], 1, true), std('#b9b5a9', 0.9, 1.2), true);
    for (let s = q[0]; s + 2 <= q[1]; s += 2) {
      const mid = open(s + 1, I.median); if (!mid) { for (const h of [0.72, 1.0]) bars.add(s, 'lime', 'beam', V(s, -12.45, h), V(s + 2, -12.45, h), 0.07, 0.17); if (Math.round(s / 2) % 2) bars.add(s, 'silver', 'bar', V(s, -12.6, 0.4), V(s, -12.6, 1.05), 0.12); }
      else { for (const l of [-13.02, -12.78]) bars.add(s, 'silver', 'beam', V(s, l, 0.62), V(s + 2, l, 0.62), 0.06, 0.32); if (Math.round(s / 2) % 2) bars.add(s, 'silver', 'bar', V(s, -12.9, 0), V(s, -12.9, 0.78), 0.12); }
      if (open(s + 1, I.outer)) continue; bars.add(s, 'white', 'tube', V(s, -23.45, 0.98), V(s + 2, -23.45, 0.98), 0.07); bars.add(s, 'white', 'bar', V(s, -23.45, 0.5), V(s, -23.45, 0.98), 0.07);
    }
  }

  { // 41.6km 섬 위: 두 다리의 바닥을 같은 높이로 잇는 네 차로와 이음매. 이음매의 빗살은 콘크리트 두 줄 사이의 짙은 틈으로 줄였다
    const I = ISLAND_ROAD, q = span(I.from, I.to); if (q) {
      const st = Array.from({ length: Math.ceil((q[1] - q[0]) / 4) + 1 }, (_, i) => P(Math.min(q[1], q[0] + i * 4), 0)), [a, b] = I.lat;
      mesh(sweep(st, [[a, -0.9], [a, -0.15], [b, -0.15], [b, -0.9]], 1, true), std('#8f897c', 0.95, 1.2), true); mesh(strip(q[0], q[1], a + 0.2, b - 0.1, -0.05), std('#5f6062', 0.9, 1.1), true); mesh(strip(q[0], q[1], -13.6, -12.2, -0.02), std('#8d8371', 0.95, 1.2));
      for (const [s, l0, l1] of I.joints) if (s > q[0] - 2 && s < q[1] + 2) { for (const e of [-0.62, 0.62]) mesh(strip(s + e - 0.32, s + e + 0.32, l0, l1, 0.006, 0.6), std('#b4ae9f', 0.9, 1.1)); mesh(strip(s - 0.28, s + 0.28, l0, l1, 0.004, 0.5), std('#3c3c3a', 0.9, 1)); }
    }
  }

  // ---------------- 205번: 돌축대, 바위 비탈, 전봇대 ----------------
  for (const q of SHELVES) { if (pace.due) await pace.rest();
    const c = span(q.from + 4, q.to - 4); if (!c) continue; const st: Station[] = []; for (let s = c[0]; s <= c[1]; s += 3) st.push(P(s, 0));
    const wall = sweep(st, [[-q.wall[1] - 0.35, -0.42], [-q.wall[1], -0.4], [-q.wall[0], -4.2]], 1), u = wall.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 2.4, [0.02, 0.15, 1.75][i % 3]);
    mesh(wall, weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map: rubble() }), 1.2)); mesh(sweep(st, [[-q.wall[1] - 0.5, -0.5], [-q.wall[1] - 0.5, -0.3], [-q.wall[1] + 0.02, -0.3], [-q.wall[1] + 0.02, -0.6]], 1), std('#aaa294', 0.92, 1.2));
    for (const [a, b, h] of q.rock) if (span(a, b)?.[0] === span(a, a + 1)?.[0] && span(a, b)) { const base = (s: number) => V(s, -q.cliff, 0).y - 0.4; const w = ledges((s, d, y) => { const p = V(s, -d, 0); p.y = base(s) + y; return p; }, a, b, q.cliff, h, (s, d) => { const p = V(s, -d, 0); return field.height(p.x, p.z) - base(s); }); mesh(w.rock, rockMaterial(), true); mesh(w.grass, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); }
    const line_ = strip(c[0], c[1], q.road.lat - 0.06, q.road.lat + 0.06, -0.24); mesh(line_, colors.yellow);
    // 바위 앞의 낮은 콘크리트 턱과 찻길 끝까지의 콘크리트 물받이
    mesh(sweep(st, [[-q.cliff - 0.3, -0.5], [-q.cliff - 0.3, 0.15], [-q.cliff, 0.15], [-q.cliff, -0.08], [-q.cliff + 0.95, -0.22], [-q.cliff + 0.95, -0.6]], 1), std('#a39d91', 0.92, 1.3));
  }
  for (const w of UIAM_HEAPS) if (has(w.s)) mesh(heap((s, l) => { const p = V(s, l, 0); p.y = Math.max(field.height(p.x, p.z), field.water - 0.1); return p; }, w), rockMaterial(), true);
  // 전봇대와 통신 상자(205번 왼쪽), 노란 삼각 표시 기둥
  if (has(59765)) {
    put(59773.4, -11.6, [cyl(0.13, 0.19, 12, 12, '#a7a298', T(0, 6, 0)), box(1.5, 0.09, 0.09, '#8f9191', T(0, 11, 0)), box(1.1, 0.07, 0.07, '#8f9191', T(0, 9.6, 0)), cyl(0.28, 0.28, 0.3, 14, '#c6c8c4', T(0.5, 9.2, 0.2)), box(0.62, 0.85, 0.3, '#d9d8d1', T(-0.55, 1.5, 0.35)), box(0.5, 0.7, 0.28, '#cfcfca', T(0.5, 1.6, 0.35)), box(0.5, 0.42, 0.2, '#22231f', T(0, 1.4, 0.3)), box(3.4, 0.09, 0.3, '#c9cac5', T(-0.8, 1.05, 0.3)), box(0.36, 0.5, 0.26, '#e2e2dc', T(1.1, 1.3, 0.3))], -Math.PI / 2);
    put(59772.3, -12.1, [cyl(0.12, 0.17, 11, 12, '#a7a298', T(0, 5.5, 0)), ...[6.2, 7.4, 8.6].map((y) => box(0.36, 1.1, 0.2, '#dcdcd6', T(0.3, y, 0.1)))], -Math.PI / 2);
    put(59776.5, -11.6, [box(0.09, 2.6, 0.09, '#e0a410', T(0, 1.3, 0)), box(0.3, 0.7, 0.05, '#8e9c96', T(0.1, 2.9, 0))]);
    for (let s = 59811; s < 59918; s += 40) put(s, -12.4, [cyl(0.12, 0.18, 9.6, 12, '#a7a298', T(0, 4.8, 0)), box(1.5, 0.08, 0.08, '#8f9191', T(0, 9, 0))]);
    for (const [y, l] of [[11, -0.7], [11, 0.7], [9.6, 0]]) for (const [a, b] of [[59773.4, 59811], [59811, 59851], [59851, 59891]]) for (let k = 0; k < 8; k++) { const at = (t: number) => { const v = V(a, (a === 59773.4 ? -11.6 : -12.4) + l, 0).lerp(V(b, -12.4 + l, 0), t); v.y += (a === 59773.4 ? y + (8.9 - y) * t : 8.9) - 1.1 * 4 * t * (1 - t) * 0.5; return v; }; bars.add(a, 'dark', 'bar', at(k / 8), at((k + 1) / 8), 0.02); }
  }

  if (has(SLOW_SIGN.s)) slowSign(group, put, V);
  if (has(GANTRY.s)) gantry(group, put, V, bars);
  await pace.rest(); buildSpots({ paved: spreadClear(field), has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSpots2({ water: field.water, has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSpots3({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSpots5({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z), (s) => BROOKS.map((q) => brookAt(q, s)).find(Boolean)?.[2] ?? field.water);
  await pace.rest(); buildSpots6({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSpots8({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildCuts({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSpots9({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSolar({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z));
  await pace.rest(); buildFar({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z));
  await pace.rest(); buildOverRail({ has, mesh }, (x, z) => field.height(x, z), paved && { m: paved, dress: (g) => lot(g, 19550) });
  await pace.rest(); buildEnd(route, { has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z), paved && { m: paved, dress: (g) => lot(g, 71300) });
  await pace.rest(); buildTurns({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z));
  await pace.rest(); buildShops({ has, V, put, mesh, group, bar: () => {} }); buildOldRail({ has, V, put, mesh, group, bar: () => {} });
  for (const build of [buildLook, buildNooks]) { await pace.rest(); build({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }); }
  await pace.rest(); buildStation({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) });
  await pace.rest(); buildSpots7({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, field.water);
  await pace.rest(); buildSpots4({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z), paved && { m: paved, dress: (g) => lot(g, 40604) });
  await pace.rest(); buildCerts({ has, V, put, mesh, group, bar: (S, m, shape, a, b, w, h) => bars.add(S, m, shape, a, b, w, h) }, (x, z) => field.height(x, z));
  if (has(PLAZA_AT)) plaza(group, field, (S, l) => P(S + PLAZA_AT, l), (S, l, dy, g) => V(S + PLAZA_AT, l, dy, g), (S, l, g, turn, y) => put(S + PLAZA_AT, l, g, turn, y), bars, mesh);
  bars.build(group);
  const look = weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, vertexColors: true }), 0.6); buildVillage(route, field.data.part?.from ?? 0, { skin: (k) => (paved && (k === 'tar' || k === 'lot') ? [paved, 1] : k === 'brick' ? skin('redpave') : skin(k)), mesh: (g, m, cast) => mesh(m === paved ? lot(g) : g, m, cast), solid: look, height: (x, z) => field.height(x, z) });
  await pace.rest(); buildGangchon(route, field.data.part?.from ?? 0, (x, z) => field.height(x, z), field.water, (g, cast) => mesh(g, look, cast), (o) => group.add(o));
  await pace.rest(); buildHalls(route, (x, z) => field.height(x, z), (g, cast) => mesh(g, look, cast));
  await pace.rest(); buildExpressway(route, (x, z) => field.natural(x, z), field.water, (g, cast) => mesh(g, look, cast));
  { const g = strandRocks(route, (x, z) => field.height(x, z)); if (g) mesh(g, look, true); } // 의암댐 아래 물가의 바위
  { // 마당과 골목(sections/bukhangang.yards.ts)
    const ink = weathered(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), 1), wall = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 1); let turf: THREE.Material | null = null, sand: THREE.Material | null = null;
    const floor = (k: YardMat): [THREE.Material, number] => (paved && k === 'tar' ? [paved, 1] : k === 'grass' ? [(turf ??= over(speckle('#5a5c24', '#44471a'), 1.6)), 2.6] : k === 'sand' ? [(sand ??= over(speckle('#928662', '#7c7150'), 1.4)), 2.4] : skin(k)), lay = (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => mesh(m === paved ? lot(g) : g, m, cast);
    await pace.rest(); await buildYards(pace, route, { skin: floor, mesh: lay, line: ink, solid: wall, height: (x, z) => field.height(x, z), water: field.water });
    await pace.rest(); buildLinks(route, { water: brookSkin('#3d4a45', true), solid: wall, mesh, height: (x, z) => field.height(x, z), roads: field.roads, lake: field.water });
    await pace.rest(); buildTerraces(route, { skin: floor, mesh: lay, solid: wall, height: (x, z) => field.height(x, z) });
  }
  await pace.rest(); buildPonds(route, group, (x, z) => field.height(x, z));
  for (const l of solids.values()) { if (pace.due) await pace.rest(); mesh(merge(l), look, true).geometry.computeBoundingSphere(); }
  return group;
}

/** 27번 찻길 위의 '속도를 줄이시오' 표지. 글과 그림은 참고 자료에서 읽히는 대로 */
function slowSign(group: THREE.Group, put: (S: number, l: number, g: THREE.BufferGeometry[], turn?: number, y?: number) => void, V: (S: number, l: number, dy: number, g?: boolean) => V3) {
  const { s, post, lat, w, h, up } = SLOW_SIGN, foot = V(s, post, 0, true).y, y = V(s, 0, up).y + h / 2, H0 = y + 1.3 - foot, px = 330, arm = post - lat - w / 2 + 1.2;
  put(s, post, [cyl(0.15, 0.17, H0, 14, '#8b9092', T(0, H0 / 2, 0)), ...[0.42, -0.42].flatMap((e) => [cyl(0.05, 0.05, arm, 8, '#80878a', T(arm / 2, y - foot + e, 0, 0, 0, Math.PI / 2)), box(0.5, 0.16, 0.2, '#6d7476', T(0.35, y - foot + e, 0))])], 0, foot);
  put(s - 0.12, lat, [box(w, h, 0.06, '#9aa0a2', T(0, 0, 0))], 0, y);
  const tex = canvasTexture(w * px, h * px, (g) => {
    const W = w * px, H = h * px, m = W * 0.47, tri = (k: number) => { const cx = m / 2, cy = H * 0.47, r = H * 0.33 * k; g.beginPath(); g.moveTo(cx, cy - r * 1.12); g.lineTo(cx + r * 1.2, cy + r * 0.85); g.lineTo(cx - r * 1.2, cy + r * 0.85); g.closePath(); };
    g.fillStyle = '#c9ccd2'; g.fillRect(0, 0, W, H); g.fillStyle = '#2459c8'; g.fillRect(m, 0, W - m, H); g.strokeStyle = '#e9ecf2'; g.lineWidth = 7; g.strokeRect(m + 7, 7, W - m - 14, H - 14);
    g.lineJoin = 'round'; tri(1); g.fillStyle = g.strokeStyle = '#e0452a'; g.lineWidth = 26; g.fill(); g.stroke(); tri(0.72); g.fillStyle = '#f3b622'; g.fill();
    // 물가로 떨어지는 차 그림
    { const cx = m / 2, cy = H * 0.53; g.fillStyle = '#20201e'; g.fillRect(cx - H * 0.2, cy + H * 0.02, H * 0.16, H * 0.15); g.save(); g.translate(cx + H * 0.03, cy - H * 0.04); g.rotate(0.35); g.fillRect(-H * 0.11, -H * 0.03, H * 0.22, H * 0.055); g.fillRect(-H * 0.06, -H * 0.075, H * 0.11, H * 0.05); g.restore(); }
    text(g, '강변도로', m / 2, H * 0.89, H * 0.15, '#3a5fae'); text(g, '속도를', (m + W) / 2, H * 0.31, H * 0.23, '#fff'); text(g, '줄이시오', (m + W) / 2, H * 0.69, H * 0.23, '#fff');
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, map: tex })), at = V(s - 0.17, lat, 0), back = V(s - 1.17, lat, 0); face.position.set(at.x, y, at.z); face.lookAt(back.x, y, back.z); group.add(face);
}

/** 52번 왼쪽 경춘로의 문형 안내판. 글은 참고 자료에서 읽히는 것만 */
function gantry(group: THREE.Group, put: (S: number, l: number, g: THREE.BufferGeometry[], turn?: number, y?: number) => void, V: (S: number, l: number, dy: number, g?: boolean) => V3, bars: Bars) {
  const { s, post, far, top: up } = GANTRY, foot = V(s, post, 0, true), other = V(s, far, 0, true), top = V(s, 0, up).y, H0 = top - foot.y, w = Math.abs(far - post);
  put(s, post, [box(0.75, H0, 0.75, '#8f9494', T(0, H0 / 2, 0))], 0, foot.y); put(s, far, [box(0.75, top - other.y, 0.75, '#8f9494', T(0, (top - other.y) / 2, 0))], 0, other.y);
  put(s, (post + far) / 2, [box(w, 0.55, 0.7, '#8f9494', T(0, 0, 0))], 0, top); for (const h of [0.7, 1.2]) bars.add(s, 'silver', 'bar', V(s, post, 0).setY(top + h), V(s, far, 0).setY(top + h), 0.04); for (let l = post; l > far; l -= 1.6) bars.add(s, 'silver', 'bar', V(s, l, 0).setY(top + 0.2), V(s, l, 0).setY(top + 1.2), 0.04);
  const board = (l: number, W: number, H: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { const px = 160, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, map: canvasTexture(W * px, H * px, (g) => draw(g, W * px, H * px)) })), at = V(s - 0.5, l, 0), back = V(s - 1.5, l, 0); m.position.set(at.x, top + 0.35, at.z); m.lookAt(back.x, top + 0.35, back.z); group.add(m); put(s - 0.35, l, [box(W, H, 0.12, '#777c7c')], 0, top + 0.35); };
  board(-18.2, 2.9, 2.6, (g, w_, h) => {
    g.fillStyle = '#c9cdcf'; g.fillRect(0, 0, w_, h); g.fillStyle = '#2f55b8'; g.fillRect(w_ * 0.52, 0, w_ * 0.48, h * 0.78); text(g, '속도를', w_ * 0.76, h * 0.24, h * 0.145, '#fff'); text(g, '줄이시오', w_ * 0.76, h * 0.55, h * 0.13, '#fff'); text(g, '남양주경찰서', w_ * 0.5, h * 0.89, h * 0.12, '#4a4e52');
    g.lineJoin = 'round'; g.beginPath(); g.moveTo(w_ * 0.26, h * 0.1); g.lineTo(w_ * 0.45, h * 0.52); g.lineTo(w_ * 0.07, h * 0.52); g.closePath(); g.fillStyle = '#f0a41c'; g.fill(); g.strokeStyle = '#d2442c'; g.lineWidth = h * 0.045; g.stroke();
  });
  board(-21.3, 2.95, 2.6, (g, w_, h) => { g.fillStyle = '#1d7a5f'; g.fillRect(0, 0, w_, h); g.strokeStyle = '#e4ece8'; g.lineWidth = 5; g.strokeRect(9, 9, w_ - 18, h - 18); [['인제', '148 km'], ['춘천', '51 km'], ['', '8 km']].forEach(([a, b], i) => { const y = h * (0.18 + i * 0.31); text(g, a, w_ * 0.07, y, h * 0.16, '#f2f5f3', 700, 'left'); text(g, b, w_ * 0.94, y, h * 0.16, '#f2f5f3', 700, 'right'); }); });
}

/** 1번 밝은광장: 판석, 데크 둘, 표지판, 계단탑, 울타리. 2015년 참고 자료의 매점과 파라솔은 최근 참고 자료에 없어 뺐다 */
function plaza(group: THREE.Group, field: TerrainField, P: (S: number, l: number) => Station, V: (S: number, l: number, dy: number, g?: boolean) => V3, put: (S: number, l: number, g: THREE.BufferGeometry[], turn?: number, y?: number) => void, bars: Bars, mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh) {
  const y0 = field.route.at(PLAZA_AT).y, flat = (map: THREE.Texture, k = 0.8) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, map }), k);
  /** 길 높이로 평평하게 깐 네모 바닥. 가장자리는 땅속까지 내린다 */
  const slab = ([a, b, l0, l1]: readonly [number, number, number, number], dy: number, m: THREE.Material, k: number, turn = false, drape = false) => {
    const na = Math.max(2, Math.ceil((b - a) / 2)), nl = Math.max(2, Math.ceil((l1 - l0) / 2)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = -1; i <= na + 1; i++) for (let j = -1; j <= nl + 1; j++) { const rim = i < 0 || j < 0 || i > na || j > nl, s = a + ((b - a) * clamp(i, 0, na)) / na, l = l0 + ((l1 - l0) * clamp(j, 0, nl)) / nl, p = P(s, l); pos.push(p.x, (drape ? Math.max(p.y + dy, field.height(p.x, p.z) + 0.04) : p.y + dy) - (rim ? 0.7 : 0), p.z); uv.push((turn ? s : l) / k, (turn ? l : s) / k); }
    const w = nl + 3; for (let i = 0; i < na + 2; i++) for (let j = 0; j < nl + 2; j++) { const q = i * w + j; idx.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return mesh(g, m);
  };
  const paving = flat(flagstone()); slab(PLAZA.stone, -0.03, paving, 4.7, false, true); slab(PLAZA.back, -0.03, paving, 4.7, false, true); const wood = flat(boards('hsl(27 34%', 47, 12), 0.7); slab(PLAZA.deck, 0.06, wood, 1.9, true); slab(PLAZA.boards, 0.02, flat(boards('hsl(30 6%', 50, 12), 0.8), 1.8, false); slab(PLAZA.dirt, -0.02, flat(speckle('#a08a6c', '#8a7458'), 1), 2).geometry.attributes.normal.array.fill(0).forEach((_, i, a) => { if (i % 3 === 1) a[i] = 1; });
  // 출발점 뒤로 이어지는 길(왼쪽·오른쪽 참고 자료)
  slab([-34, 0.2, -3.2, 3.2], -0.01, flat(speckle('#8b8984', '#74726e'), 1), 2);
  for (const l of [-3.05, 3.0]) { const p = [-34, 0].map((s) => V(s, l, 0.012)); bars.add(0, 'white', 'bar', p[0], p[1], 0.11, 0.01); } { const p = [-34, 0].map((s) => V(s, -0.1, 0.012)); bars.add(0, 'yellow', 'bar', p[0], p[1], 0.11, 0.01); }
  for (let s = -10; s < 42; s += 2) bars.add(0, 'curb', 'bar', V(s, -3.32, -0.07), V(s + 2, -3.32, -0.07), 0.2, 0.16);
  // 길을 가로지른 짙은 덧포장 띠
  for (const [pts, lift, a, b, rough] of [[PLAZA.band, 0.008, '#62615e', '#4e4d4a', 0.95], [PLAZA.patch, 0.012, '#74767b', '#6c6e74', 0.5], [PLAZA.grate, 0.014, '#4c463c', '#2f2b25', 1]] as const) {
    const at = pts.map(([s, l]) => V(s, l, 0)), o = at[0], flatten = THREE.ShapeUtils.triangulateShape(at.map((v) => new THREE.Vector2(v.x - o.x, v.z - o.z)), []), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at.flatMap((v) => [v.x, v.y + lift, v.z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap(([s, l]) => [l / 2, s / 2]), 2)); g.setIndex(flatten.flatMap(([a, b, c]) => { const [p, q, r] = [at[a], at[b], at[c]]; return (q.z - p.z) * (r.x - p.x) - (q.x - p.x) * (r.z - p.z) > 0 ? [a, b, c] : [a, c, b]; }));
    mesh(g, new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0, map: speckle(a, b), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  }

  // 갈색 기둥과 구름꼴 표지판
  { const [s, l] = PLAZA.sign, tex = canvasTexture(768, 420, (g) => { const cloud = () => { g.beginPath(); g.moveTo(150, 392); g.bezierCurveTo(-20, 392, 0, 60, 200, 36); g.bezierCurveTo(330, 10, 390, 110, 520, 96); g.bezierCurveTo(690, 70, 762, 140, 752, 240); g.bezierCurveTo(745, 372, 640, 388, 520, 384); g.closePath(); }; g.clearRect(0, 0, 768, 420); cloud(); g.fillStyle = '#7c3c2b'; g.fill(); g.strokeStyle = '#7ba6c9'; g.lineWidth = 30; g.stroke();
      g.strokeStyle = '#e9e6de'; g.lineWidth = 9; for (const x of [105, 235]) { g.beginPath(); g.arc(x, 262, 42, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(105, 262); g.lineTo(140, 186); g.lineTo(212, 186); g.lineTo(170, 262); g.closePath(); g.moveTo(170, 262); g.lineTo(134, 172); g.moveTo(235, 262); g.lineTo(206, 172); g.lineTo(178, 168); g.stroke();
      text(g, '북한강', 356, 178, 62, '#e2b23c'); text(g, '자전거길', 560, 188, 78, '#f1eee6'); text(g, '인증센터', 500, 296, 96, '#f1eee6'); });
    const p = P(s, l), y = field.height(p.x, p.z), at = new THREE.Vector3(p.x, y + 2.62, p.z), face = P(s - 6, l - 3.4), m = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.58), new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); m.position.copy(at); m.lookAt(face.x, at.y, face.z); m.castShadow = true; group.add(m); const n = new THREE.Vector3(face.x - p.x, 0, face.z - p.z).normalize().multiplyScalar(-0.06); bars.add(0, 'wood', 'bar', new THREE.Vector3(p.x + n.x, y - 0.3, p.z + n.z), new THREE.Vector3(p.x + n.x, y + 2.42, p.z + n.z), 0.1); }
  // 심장충격기 함
  { const [s, l] = PLAZA.aed; put(s, l, [cyl(0.045, 0.045, 1.2, 10, '#1d1e1f', T(0, 0.6, 0)), box(0.36, 0.42, 0.3, '#1f2021', T(0, 1.36, 0)), box(0.42, 0.07, 0.36, '#c3c52c', T(0, 1.6, 0)), box(0.012, 0.2, 0.2, '#e7e5df', T(0.185, 1.38, 0)), box(0.014, 0.14, 0.05, '#c6281f', T(0.19, 1.38, 0)), box(0.014, 0.05, 0.14, '#c6281f', T(0.19, 1.38, 0))], Math.PI); }
  // 자전거 거치대: 둥글게 굽은 관(데크와 판석 사이)과 반대쪽 세운 거치대
  for (const [s, l] of PLAZA.racks) put(s, l, [box(1.4, 0.04, 0.05, '#54585a', T(0, 0.05, -0.2)), box(1.4, 0.04, 0.05, '#54585a', T(0, 0.05, 0.2)), ...[-0.55, -0.18, 0.18, 0.55].map((x) => tint(new THREE.TorusGeometry(0.21, 0.02, 6, 16, Math.PI), '#54585a', T(x, 0.06, 0, Math.PI / 2)))], 0, y0 - 0.02);
  for (let i = 0; i < 5; i++) put(-0.4 - i * 0.62, -4.55, [box(0.5, 0.04, 0.04, '#5b5f60', T(0, 0.06, 0)), ...[-0.06, 0.06].map((z) => box(0.035, 0.62, 0.035, '#5b5f60', T(-0.16, 0.34, z, 0, 0, 0.18)))]);
  for (const [s, l] of PLAZA.cones) put(s, l, [cyl(0.05, 0.15, 0.68, 12, '#e0541c', T(0, 0.36, 0)), box(0.36, 0.04, 0.36, '#d04c18', T(0, 0.04, 0)), cyl(0.09, 0.112, 0.12, 12, '#eceae2', T(0, 0.42, 0))]);
  { const [s, l] = PLAZA.bench; put(s, l, [box(0.44, 0.07, 1.8, '#8a7f70', T(0, 0.45, 0)), box(0.06, 0.42, 1.8, '#8a7f70', T(-0.24, 0.72, 0)), ...[-0.7, 0.7].map((z) => box(0.42, 0.42, 0.08, '#6e6d68', T(0, 0.22, z)))], Math.PI); }

  // 고가 옆의 밝은 회색 원통 계단탑: 꼭대기 창 띠와 세로로 놓인 창 셋, 밑의 낮은 방
  { const [s, l] = PLAZA.tower, R = 1.95, H = 16.6, c = '#b5b0a6', g = [cyl(R, R, H, 40, c, T(0, H / 2, 0)), cyl(R - 0.12, R, 0.3, 40, '#a8a398', T(0, H + 0.15, 0)), box(3.4, 2.5, 3.6, c, T(1.9, 1.25, 0.8))];
    const win = (a: number, y: number, w: number, h: number) => { const x = Math.sin(a) * (R - 0.02), z = Math.cos(a) * (R - 0.02); g.push(box(w + 0.14, h + 0.14, 0.12, '#dedcd4', T(x, y, z, a)), box(w, h, 0.16, '#4b565c', T(x, y, z, a)), box(w, 0.06, 0.19, '#dedcd4', T(x, y - h * 0.18, z, a))); };
    for (let i = -3; i <= 3; i++) win(Math.PI - 0.3 + i * 0.29, H - 1.25, 0.46, 1.1); for (const y of [3.2, 7.4, 11.4]) win(Math.PI - 0.06, y, 0.5, 1.2);
    g.push(cyl(0.02, 0.02, 3.4, 5, '#8b8d8c', T(0.5, H + 1.8, 0)), cyl(0.02, 0.02, 2.2, 5, '#8b8d8c', T(-0.6, H + 1.2, 0.3))); put(s, l, g); }
  // 가까운 교각 밑동을 두른 갈색 나무
  for (const [s, l] of [[17.1, 17.7], [17.5, 23.3]]) put(s, l, [cyl(1.63, 1.63, 1.05, 28, '#5d4030', T(0, 0.45, 0))], 0, y0);
  // 갈색 나무 울타리: 성긴 가로 널과 기둥, 위에 굽은 가시철선 받침, 흰 현수막(글은 절반만 읽혀 비웠다)
  const F = PLAZA.fence; for (let k = 0; k < F.length - 1; k++) {
    const [a, b] = [F[k], F[k + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8)), at = (t: number, h: number) => V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h, true);
    for (let i = 0; i <= n; i++) { bars.add(0, 'slat', 'bar', at(i / n, -0.2), at(i / n, 1.95), 0.09); bars.add(0, 'dark', 'bar', at(i / n, 1.9), at(Math.min(1, i / n + 0.02), 2.4), 0.03); }
    for (let i = 0; i < n; i++) for (let h = 0.14; h < 1.95; h += 0.15) bars.add(0, 'slat', 'bar', at(i / n, h), at((i + 1) / n, h), 0.025, 0.1);
    if (k === 1) bars.add(0, 'white', 'bar', at(0.12, 0.8), at(0.52, 0.8), 0.16, 0.8);
  }
}

// ---------------- 그림 ----------------
/** 노면 그림 한 장. 그림 위쪽이 진행 방향 */
const roadMark = (kind: string, color: string) => canvasTexture(256, 512, (g) => {
  g.clearRect(0, 0, 256, 512); g.strokeStyle = g.fillStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'bars') g.fillRect(0, 0, 256, 512);
  else if (kind === 'slow') for (let i = 0; i < 8; i++) g.fillRect(6 + i * 32, 0, 15, 512);
  else if (kind === 'diamond') { g.lineWidth = 26; g.beginPath(); g.moveTo(128, 60); g.lineTo(226, 256); g.lineTo(128, 452); g.lineTo(30, 256); g.closePath(); g.stroke(); }
  else if (kind === 'arrow' || kind === 'back') { if (kind === 'back') { g.translate(256, 512); g.rotate(Math.PI); } g.fillRect(108, 200, 40, 300); g.beginPath(); g.moveTo(128, 10); g.lineTo(214, 226); g.lineTo(42, 226); g.fill(); }
  else { g.lineWidth = 16; for (const x of [62, 194]) { g.beginPath(); g.ellipse(x, 350, 48, 92, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(62, 350); g.lineTo(100, 190); g.lineTo(172, 190); g.lineTo(128, 350); g.closePath(); g.moveTo(194, 350); g.lineTo(164, 130); g.lineTo(200, 120); g.moveTo(128, 350); g.lineTo(92, 160); g.moveTo(76, 156); g.lineTo(110, 156); g.stroke(); }
  g.globalCompositeOperation = 'destination-out'; const r = rng(kind.length); for (let i = 0; i < 700; i++) { g.globalAlpha = 0.2 + r() * 0.5; g.fillRect(r() * 256, r() * 512, 1 + r() * 5, 1 + r() * 7); }
}, false);
/** 쇠 격자 덮개와, 콘크리트 도랑에 띄엄띄엄 놓인 격자(47번) */
const bars_ = () => canvasTexture(256, 256, (g) => { g.fillStyle = '#5d5c57'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1b1b1a'; for (let y = 6; y < 256; y += 21) for (let x = 18; x < 240; x += 32) g.fillRect(x, y, 24, 13); }, true);
const gutter = () => canvasTexture(256, 256, (g) => { g.fillStyle = '#a39d8f'; g.fillRect(0, 0, 256, 256); const r = rng(47); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,64,54' : '214,206,190'},${0.1 + r() * 0.2})`; g.fillRect(r() * 256, r() * 256, 2, 2); } g.fillStyle = '#4c4e4b'; g.fillRect(52, 30, 152, 150); g.fillStyle = '#8b8d87'; for (let x = 60; x < 200; x += 18) g.fillRect(x, 34, 8, 142); g.fillStyle = 'rgba(60,54,46,0.6)'; g.fillRect(0, 0, 256, 3); }, true);
/** 네모 판석. n 은 그림 한 변의 판 수 */
/** 84번 다리 보도: 주황 벽돌을 지그재그로 맞춘 무늬와 흰 줄눈 */
const herring = () => canvasTexture(512, 512, (g) => {
  const r = rng(84), u = 64; g.fillStyle = '#c9bba6'; g.fillRect(0, 0, 512, 512);
  for (let i = -8; i < 16; i++) for (let j = -2; j < 6; j++) for (const [dx, dy, w, h] of [[0, 0, 2, 1], [2, 0, 1, 2]] as const) { const x = (i + j * 4 + dx - 8) * u, y = (i + dy) * u, k = r(); for (const ox of [-1024, -512, 0, 512]) for (const oy of [-512, 0, 512]) { g.fillStyle = `hsl(${18 + k * 6} ${50 + k * 10}% ${41 + k * 9}%)`; g.fillRect(x + ox + 4, y + oy + 4, w * u - 8, h * u - 8); } }
}, true);
const tiles = (base: string, n: number) => canvasTexture(1024, 1024, (g) => { const r = rng(n); g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); const k = 1024 / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const x = (i + (j % 2) * 0.5) * k; g.fillStyle = `rgba(${r() < 0.5 ? '255,250,236' : '52,48,42'},${r() * 0.13})`; g.fillRect(x, j * k, k, k); g.strokeStyle = 'rgba(58,54,46,0.55)'; g.lineWidth = 3; g.strokeRect(x, j * k, k, k); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,56,48' : '230,224,208'},${0.05 + r() * 0.1})`; g.fillRect(r() * 1024, r() * 1024, 2, 2); } }, true);
/** 가로로 깐 널. hue 는 "hsl(색상 채도" 까지, l 은 밝기, n 은 그림 안의 널 수 */
const boards = (hue: string, l: number, n: number, gap = 0.62) => canvasTexture(512, 512, (g) => { const r = rng(l * 31 + n); for (let i = 0; i < n; i++) { const y = (i * 512) / n, h = 512 / n; g.fillStyle = `${hue} ${l + (r() - 0.5) * 5}%)`; g.fillRect(0, y, 512, h); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,230' : '40,24,18'},${0.03 + r() * 0.05})`; g.fillRect(r() * 512, y + r() * h, 60 + r() * 240, 1); } g.fillStyle = `rgba(38,24,20,${gap})`; g.fillRect(0, y + h - 2.2, 512, 2.2); } }, true);
const redPaint = () => canvasTexture(512, 512, (g) => { const r = rng(205); g.fillStyle = '#b4584a'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(120,48,38,${0.1 + r() * 0.12})` : `rgba(214,128,110,${0.08 + r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(206,176,160,0.4)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 7); } }, true);
/** 색을 입힌 콘크리트: 옅은 얼룩과 4m 마다 가로 이음매 */
const slurry = (base: string, seed: number) => canvasTexture(1024, 1024, (g) => { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 90; i++) { const x = r() * 1024, y = 80 + r() * 860, R = 40 + r() * 130, q = g.createRadialGradient(x, y, 0, x, y, R), c = r() < 0.5 ? '255,236,222' : '96,64,56'; q.addColorStop(0, `rgba(${c},${0.03 + r() * 0.05})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,230' : '80,52,46'},${0.04 + r() * 0.08})`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2); } for (const y of [256, 768]) { g.fillStyle = 'rgba(78,56,50,0.5)'; g.fillRect(0, y, 1024, 1.6); } }, true);
/** 콘크리트에 칠한 붉은 칠이 조각조각 벗겨진 바닥(61~63·70번). 흰 조각이 절반쯤이고 이어 붙는다 */
const peeled = (lim: number) => canvasTexture(1024, 1024, (g) => {
  const r = rng(61), N = 1024, grid = (n: number) => { const v = Array.from({ length: n * n }, () => r()); return (x: number, y: number) => { const u = (x / N) * n, w = (y / N) * n, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, q = (p: number, o: number) => v[(o % n) * n + (p % n)], f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b); return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; }; };
  const big = grid(9), mid = grid(26), fine = grid(80), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = big(x, y) * 0.4 + mid(x, y) * 0.33 + fine(x, y) * 0.27, off = v > lim, e = Math.abs(v - lim) < 0.006 ? 0.86 : 1, d = (0.93 + fine(y, x) * 0.1 + (r() - 0.5) * 0.07) * e, k = (y * N + x) * 4, c = off ? [186, 178, 160] : [150, 70, 58]; for (let i = 0; i < 3; i++) img.data[k + i] = c[i] * d; img.data[k + 3] = 255; }
  g.putImageData(img, 0, 0); for (const y of [256, 768]) { g.fillStyle = 'rgba(78,56,50,0.5)'; g.fillRect(0, y, N, 2); }
}, true);
/** 붉은 바탕에 흰 줄눈을 그은 돌무늬 보도(2번) */
const cobble = () => { const q = rng(21); return stones(1024, 8, 47, () => `hsl(12 14% ${66 + q() * 8}%)`, (r) => `hsl(${2 + r() * 6} ${32 + r() * 8}% ${32 + r() * 6}%)`, 11, 1.5, 0.5); };
/** 잔돌과 마른 풀 부스러기가 섞인 갓길 */
const gravel = () => canvasTexture(1024, 1024, (g) => { const r = rng(33); g.fillStyle = '#7d7460'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26246; i++) { const v = r(), w = 2 + r() * 7; g.fillStyle = v < 0.5 ? `hsl(${32 + r() * 14} ${8 + r() * 10}% ${38 + r() * 34}%)` : v < 0.78 ? `hsl(40 12% ${20 + r() * 14}%)` : `hsl(${66 + r() * 24} ${26 + r() * 16}% ${26 + r() * 14}%)`; g.save(); g.translate(r() * 1024, r() * 1024); g.rotate(r() * 3); g.fillRect(0, 0, w, w * (v < 0.78 ? 0.7 : 0.2)); g.restore(); } }, true);
/** 9.6m 한 장: 가로 2.4m, 세로 1.6m 이음과 거기서 흘러내린 검은 물때(2025년 4월 참고 자료) */
const grime = () => canvasTexture(1024, 1024, (g) => { const r = rng(535); g.fillStyle = '#8a8173'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '52,47,40' : '168,158,140'},${0.05 + r() * 0.12})`; g.fillRect(r() * 1024, r() * 1024, 3 + r() * 14, 4 + r() * 26); }
  for (let y = 0; y < 6; y++) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(26,24,21,${0.12 + r() * 0.3})`; g.fillRect(r() * 1024, y * 170.7 + 2 + r() * 7, 10 + r() * 46, 4 + r() * 9); if (r() < 0.5) g.fillRect(r() * 1024, y * 170.7, 2 + r() * 7, 24 + r() * 110); }
  for (let x = 0; x < 4; x++) for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(24,22,20,${0.12 + r() * 0.3})`; g.fillRect(x * 256 + r() * 12, r() * 1024, 4 + r() * 9, 20 + r() * 90); } }, true);
const speckle = (a: string, b: string) => canvasTexture(256, 256, (g) => { const r = rng(77); g.fillStyle = a; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { g.globalAlpha = 0.12 + r() * 0.25; g.fillStyle = r() < 0.6 ? b : '#c4bcae'; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); } g.globalAlpha = 1; }, true);
/** 크기가 제각각인 막돌을 붙인 그림. gap 은 줄눈 색, 이어 붙는다 */
function stones(size: number, n: number, seed: number, gap: () => string, tone: (r: () => number) => string, width: number, squash = 1, round = 1) {
  return canvasTexture(size, size, (g) => {
    const r = rng(seed), k = size / n, pts: [number, number, string][] = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push([(i + 0.5 + (r() - 0.5) * 0.72 + (j % 2) * 0.35) * k, (j + 0.5 + (r() - 0.5) * 0.6) * k, tone(r)]);
    g.fillStyle = gap(); g.fillRect(0, 0, size, size); for (let i = 0; i < 9000; i++) { g.fillStyle = gap(); g.fillRect(r() * size, r() * size, 2 + r() * 3, 2 + r() * 3); }
    const all = pts.flatMap(([x, y, c]) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [x + a * size, y + b * size, c] as [number, number, string])));
    for (const [x, y, c] of all) {
      if (x < -k * 2 || y < -k * 2 || x > size + k * 2 || y > size + k * 2) continue;
      // 가까운 점과의 가운데 선으로 네모를 잘라 돌 하나의 둘레를 얻는다
      let poly: [number, number][] = [[x - k * 2, y - k * 2], [x + k * 2, y - k * 2], [x + k * 2, y + k * 2], [x - k * 2, y + k * 2]];
      for (const [u, v] of all) { const dx = u - x, dy = (v - y) * squash, d = Math.hypot(dx, dy); if (d < 1 || d > k * 3.4) continue; const nx = dx / d, ny = dy / d, lim = d / 2 - width / 2, f = (p: [number, number]) => (p[0] - x) * nx + (p[1] - y) * squash * ny - lim, out: [number, number][] = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = f(p), b = f(q); if (a <= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } poly = out; if (!poly.length) break; }
      if (poly.length < 3) continue; g.beginPath(); const m = poly.length, on = (i: number, t: number): [number, number] => { const p = poly[i % m], q = poly[(i + 1) % m]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }, e = 0.5 * round; g.moveTo(...on(0, e)); for (let i = 0; i < m; i++) { g.lineTo(...on(i, 1 - e)); g.quadraticCurveTo(...poly[(i + 1) % m], ...on(i + 1, e)); } g.closePath(); g.fillStyle = c; g.fill();
      g.save(); g.clip(); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,42,40' : '220,220,212'},${0.05 + r() * 0.08})`; g.fillRect(x + (r() - 0.5) * k * 1.6, y + (r() - 0.5) * k * 1.6, 2 + r() * 10, 1 + r() * 4); } g.restore();
    }
  }, true);
}
/** 가장자리가 풀에 먹힌 마른 흙. 가로로 이어 붙는다 */
const bareSoil = () => canvasTexture(1024, 512, (g) => {
  const r = rng(190); g.clearRect(0, 0, 1024, 512); const blob = (x: number, y: number, R: number, c: string) => { for (const o of [-1024, 0, 1024]) { const q = g.createRadialGradient(x + o, y, R * 0.45, x + o, y, R); q.addColorStop(0, `rgba(${c},0.85)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + o - R, y - R, R * 2, R * 2); } };
  for (let i = 0; i < 150; i++) { const t = r() + r() - 1; blob(r() * 1024, 256 + t * 190, 34 + r() * 62 * (1 - Math.abs(t)), ['146,134,110', '133,121,98', '158,147,124'][Math.floor(r() * 3)]); }
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v < 0.4 ? `rgba(92,82,64,${0.15 + r() * 0.3})` : v < 0.8 ? `rgba(190,180,158,${0.15 + r() * 0.3})` : `rgba(98,108,58,${0.2 + r() * 0.35})`; g.fillRect(r() * 1024, r() * 512, 1 + r() * 4, 1 + r() * 4); } g.globalCompositeOperation = 'source-over';
}, true);
/** 풀이 낀 회색 판석(한 장 약 0.6m) */
const flagstone = () => { const q = rng(5); return stones(1024, 10, 101, () => `hsl(${62 + q() * 22} ${22 + q() * 14}% ${22 + q() * 13}%)`, (r) => { const v = 106 + r() * 26; return `rgb(${v},${v + 1},${v - 12})`; }, 15, 1.35, 0.35); };
/** 층마다 밝기가 다른 긴 사암 블록(25번) */
const sandstone = () => canvasTexture(512, 512, (g) => { const r = rng(25); g.fillStyle = '#8a7a62'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) { let x = -r() * 120; while (x < 512) { const w = 90 + r() * 90; g.fillStyle = `hsl(${26 + r() * 12} ${26 + r() * 14}% ${56 + r() * 16}%)`; g.fillRect(x + 1.5, j * 64 + 1.5, w - 3, 61); x += w; } } for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,70,50' : '240,226,204'},${0.06 + r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 3, 2); } }, true);
/** 널을 가로로 댄 붉은 철판 가림벽(27번): 칸마다 바랜 정도가 다르고 볼트 자국이 줄지어 있다. 한 장이 6m */
/** 앞면에 세로 홈이 셋씩 팬 옅은 베이지 옹벽 블록(55.0~55.7km). 한 장이 3.2m, 블록은 40×45cm */
const fluted = () => canvasTexture(1024, 1024, (g) => { const r = rng(55), W = 128, H = 146.3; g.fillStyle = '#7d7161'; g.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 7; j++) for (let i = -1; i < 8; i++) { const x = i * W + (j % 2) * 64, y = j * H, l = 64 + r() * 6, h = 33 + r() * 6; for (let k = 0; k < 3; k++) { const u = x + 3 + k * 41, q = g.createLinearGradient(u, 0, u + 41, 0); for (const [t, d] of [[0, -22], [0.16, -4], [0.5, 4], [0.84, -3], [1, -22]]) q.addColorStop(t, `hsl(${h} 15% ${l + d}%)`); g.fillStyle = q; g.fillRect(u, y + 5, 41, H - 8); } g.fillStyle = 'rgba(255,244,226,0.22)'; g.fillRect(x + 3, y + 5, W - 5, 5); } for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() < 0.55 ? '80,68,52' : '236,224,204'},${0.05 + r() * 0.12})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 2 + r() * 5); } }, true);
/** 세로 골이 진 붉은 강판 담(111번). 한 장이 1.6m */
const ribbed = () => canvasTexture(512, 512, (g) => { const r = rng(111); for (let i = 0; i < 8; i++) { const x = i * 64; for (const [o, w, l] of [[0, 34, 34], [34, 8, 27], [42, 14, 30], [56, 8, 37]]) { g.fillStyle = `hsl(8 40% ${l + r() * 2}%)`; g.fillRect(x + o, 0, w, 512); } } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,24,18' : '214,150,130'},${r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 20 + r() * 120); } }, true);
/** 물결 철판: 가로 골 */
const tins = () => canvasTexture(512, 512, (g) => { const r = rng(131); for (let y = 0; y < 512; y++) { const t = Math.sin((y / 512) * Math.PI * 2 * 24) * 0.5 + 0.5; g.fillStyle = `hsl(205 5% ${21 + t * 30}%)`; g.fillRect(0, y, 512, 1); } for (const y of [170, 340, 508]) { g.fillStyle = 'rgba(30,30,32,0.55)'; g.fillRect(0, y, 512, 3); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.4 ? '110,70,48' : '60,64,66'},${r() * 0.16})`; g.fillRect(r() * 512, r() * 512, 3 + r() * 9, 20 + r() * 90); } }, true);
const redwall = () => canvasTexture(768, 768, (g) => { const r = rng(27), W = 256, H = 48; for (let i = 0; i < 3; i++) for (let j = 0; j < 16; j++) { g.fillStyle = `hsl(${11 + r() * 6} ${38 + r() * 12 - (i === 1 ? 8 : 0)}% ${36 + r() * 6}%)`; g.fillRect(i * W, j * H, W, H); g.fillStyle = 'rgba(50,20,14,0.4)'; g.fillRect(i * W, j * H, W, 2); g.fillStyle = 'rgba(230,180,160,0.12)'; g.fillRect(i * W, j * H + 3, W, 2); if (j % 2) for (const x of [0.25, 0.5, 0.75]) { g.fillStyle = 'rgba(60,28,20,0.7)'; g.fillRect((i + x) * W - 7, j * H + 22, 14, 5); } } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,44,30' : '190,120,90'},${r() * 0.1})`; g.fillRect(r() * 768, r() * 768, 4 + r() * 10, 20 + r() * 60); } }, true);
/** 네모난 블록을 줄눈 맞춰 쌓은 옹벽(35번). 한 장이 3m */
/** 이랑을 덮은 검은 비닐: 이랑마다 빛나는 등과 흙 고랑 */
const film = () => canvasTexture(256, 256, (g) => { const r = rng(56); for (let x = 0; x < 256; x++) { const t = Math.sin((x / 128) * Math.PI * 2), l = 15 + 34 * Math.max(0, t) ** 4 + (r() - 0.5) * 3; g.fillStyle = t < -0.86 ? `hsl(30 16% ${26 + r() * 5}%)` : `hsl(214 14% ${l}%)`; g.fillRect(x, 0, 1, 256); } for (let i = 0; i < 260; i++) { g.fillStyle = `hsla(212, 14%, ${30 + r() * 24}%, 0.35)`; g.fillRect(r() * 256, r() * 256, 1.4, 6 + r() * 26); } });
const ashlar = () => canvasTexture(768, 768, (g) => { const r = rng(35); g.fillStyle = '#504f4c'; g.fillRect(0, 0, 768, 768); for (let j = 0; j < 8; j++) for (let i = -1; i < 7; i++) { const x = i * 128 + (j % 2) * 64, y = j * 96, l = 46 + r() * 11, e = 2 + r() * 3; g.fillStyle = `hsl(${40 + r() * 20} ${2 + r() * 3}% ${l}%)`; g.fillRect(x + e, y + e, 128 - e * 2, 96 - e * 2); g.fillStyle = 'rgba(255,255,250,0.12)'; g.fillRect(x + 4, y + 4, 120, 6); for (let k = 0; k < 9; k++) { const u = x + 14 + r() * 92, w = y + 14 + r() * 62, q = 10 + r() * 20; g.fillStyle = r() < 0.5 ? 'rgba(35,35,34,0.2)' : 'rgba(225,225,220,0.16)'; g.beginPath(); g.moveTo(u - q, w); g.lineTo(u - q * 0.2, w - q * 0.6); g.lineTo(u + q * 0.8, w - q * 0.1); g.lineTo(u + q * 0.3, w + q * 0.6); g.fill(); } g.fillStyle = 'rgba(40,34,26,0.25)'; g.fillRect(x + 4, y + 82, 120, 10); for (let k = 0; k < 34; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,54,44' : '210,204,190'},${0.08 + r() * 0.16})`; g.fillRect(x + 6 + r() * 108, y + 8 + r() * 76, 4 + r() * 12, 3 + r() * 9); } } }, true);
/** 13.80km: 그림과 글자를 뺀 색 칸만 있는 담. 한 장이 12m */
const mural = () => canvasTexture(1024, 1024, (g) => { const r = rng(138), H = ['#a84f9c', '#b567b4', '#cf6f9f', '#d9b32c', '#e0c23a', '#c98a35', '#8f5fae', '#c65f86']; let x = 0, c = 0; while (x < 1024) { const w = 40 + r() * 110; c = (c + 1 + Math.floor(r() * 5)) % H.length; g.fillStyle = H[c]; g.fillRect(x, 0, w + 1, 1024); x += w; } for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,40,60' : '250,240,235'},${r() * 0.1})`; g.fillRect(r() * 1024, r() * 1024, 3 + r() * 8, 2 + r() * 6); } }, true);
/** 16.0km 왼쪽 축대: 돌망태, 짙은 줄눈과 밝은 줄눈의 돌 붙임(2015-07 참고 자료) */
const setstone = (k: 'gabion' | 'setstone' | 'setpale') => { const q = rng(16); return k === 'gabion' ? stones(1024, 15, 31, () => `hsl(50 5% ${15 + q() * 9}%)`, (r) => `hsl(${40 + r() * 20} ${2 + r() * 4}% ${40 + r() * 24}%)`, 6, 1.5, 0.45) : k === 'setstone' ? stones(1024, 7, 47, () => `hsl(70 7% ${24 + q() * 9}%)`, (r) => `hsl(${45 + r() * 20} ${2 + r() * 4}% ${54 + r() * 16}%)`, 17, 1.15, 0.28) : stones(1024, 7, 53, () => `hsl(42 12% ${62 + q() * 6}%)`, (r) => `hsl(${210 + r() * 20} ${3 + r() * 4}% ${60 + r() * 12}%)`, 17, 1.15, 0.28); };
/** 둥근 돌 테두리를 찍어 낸 옅은 콘크리트 담(2025-04 참고 자료) */
const moulded = () => { const q = rng(61); return stones(1024, 7, 61, () => `hsl(38 10% ${47 + q() * 6}%)`, (r) => `hsl(${38 + r() * 6} ${11 + r() * 4}% ${63 + r() * 6}%)`, 9, 1.1, 0.8); };
/** 돌을 붙인 축대 */
const rubble = () => { const q = rng(9); return stones(1024, 13, 211, () => `hsl(36 8% ${24 + q() * 10}%)`, (r) => `hsl(${28 + r() * 16} ${9 + r() * 9}% ${40 + r() * 20}%)`, 5, 1.7, 0.45); };
/** 158번: 얇고 긴 검은 돌을 켜켜이 붙인 벽 */
/** 깎아 낸 바위 벼랑: 짙은 회색 바탕에 비스듬히 누운 결과 갈라진 금, 물이 흐른 자국 */
const crags = () => canvasTexture(1024, 1024, (g) => {
  const r = rng(351); g.fillStyle = '#4a4b4a'; g.fillRect(0, 0, 1024, 1024);
  const band = (y: number, h: number, a: number, c: string) => { for (const o of [-1024, 0, 1024]) { g.fillStyle = c; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + o + Math.sin((x / 1024) * 6.283 + a) * 16 + Math.sin((x / 1024) * 18.85 + a * 3) * 7); for (let x = 1024; x >= 0; x -= 32) g.lineTo(x, y + o + h + Math.sin((x / 1024) * 6.283 + a) * 16 + Math.sin((x / 1024) * 25.13 + a * 2) * 9); g.fill(); } };
  for (let i = 0; i < 70; i++) { const v = 44 + r() * 62; band(r() * 1024, 6 + r() * 46, r() * 0.9, `rgba(${v + 2},${v + 1},${v - 2},${0.25 + r() * 0.35})`); }
  for (let i = 0; i < 26; i++) band(r() * 1024, 2 + r() * 4, r() * 0.9, `rgba(20,20,20,${0.4 + r() * 0.4})`);
  for (let i = 0; i < 60; i++) { let x = r() * 1024, y = r() * 1024; g.strokeStyle = `rgba(18,18,18,${0.3 + r() * 0.4})`; g.lineWidth = 1 + r() * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.4) * 26; y += 8 + r() * 26; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = r() * 1024, w = 10 + r() * 46; g.fillStyle = r() < 0.6 ? `rgba(22,23,22,${0.08 + r() * 0.16})` : `rgba(150,148,138,${0.05 + r() * 0.1})`; g.fillRect(x, 0, w, 1024); }
  for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 20 : 130; g.fillStyle = `rgba(${v},${v},${v - 6},${0.06 + r() * 0.12})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 7, 1 + r() * 2); }
}, true);
const slates = () => canvasTexture(1024, 1024, (g) => { const r = rng(158); g.fillStyle = '#1d1f21'; g.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 1024; y += 32) for (let x = -r() * 200; x < 1024; ) { const w = 70 + r() * 190, v = 50 + r() * 34; g.fillStyle = `rgb(${v},${v + 2},${v + 5})`; g.fillRect(x + 2, y + 2 + r() * 3, w - 4, 27 - r() * 4); x += w; } }, true);

/** 벽 위에서 늘어진 담쟁이. 가로 6m 를 되풀이하고, 밑으로 갈수록 성기다 */
function ivySkin() {
  const map = canvasTexture(1024, 512, (g) => {
    const r = rng(74); g.clearRect(0, 0, 1024, 512);
    const leaf = (x: number, y: number, k: number, a: number, c: string) => { for (const dx of x < 30 ? [0, 1024] : x > 994 ? [0, -1024] : [0]) { g.save(); g.translate(x + dx, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, k); g.quadraticCurveTo(k * 0.35, k * 0.25, k * 0.9, k * 0.2); g.quadraticCurveTo(k * 0.55, -k * 0.35, k * 0.4, -k * 0.6); g.lineTo(0, -k * 0.35); g.lineTo(-k * 0.4, -k * 0.6); g.quadraticCurveTo(-k * 0.55, -k * 0.35, -k * 0.9, k * 0.2); g.quadraticCurveTo(-k * 0.35, k * 0.25, 0, k); g.fill(); g.restore(); } };
    const drop = Array.from({ length: 52 }, () => ({ x: r() * 1024, y: 200 + r() * r() * 310, w: 14 + r() * 34 }));
    for (let i = 0; i < 15000; i++) { const d = drop[Math.floor(r() * drop.length)], top = r() < 0.6, x = top ? r() * 1024 : (d.x + (r() - 0.5) * d.w * 2 + 1024) % 1024, y = top ? r() ** 1.3 * (235 + 60 * Math.sin((x / 1024) * 12.566) + 35 * Math.sin((x / 1024) * 31.416 + 1)) : r() * d.y, t = i / 15000, l = 13 + t * 15 + r() * 6; leaf(x, y, 7 + r() * 6, (r() - 0.5) * 1.6, `hsl(${84 + r() * 18} ${38 + r() * 16}% ${l}%)`); }
  }, true);
  map.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
}
