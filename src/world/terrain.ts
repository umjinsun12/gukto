import { getFile } from '../core/at';
import type { Asphalt } from './asphalt';
import * as THREE from 'three';
import { cutMesh } from './cut-mesh';
import { lawnTint } from './lawn';
import { own } from '../core/disposer';
import type { Floor } from '../core/floor';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { merge } from './geo';
import type { Rect } from './ground-paint';
import { NamhangangField } from './namhangang-field';
import { damMesh, siteMesh } from './site-mesh';
import { DamGround } from '../core/hagudduk-ground';
import { Strands, strandGlsl } from './bukhangang-strand';

const SEG = 32;

/** 자전거길에 가까울수록 촘촘한 사각 타일로 지형을 만든다. */
export async function buildTerrain(pace: Pace, field: TerrainField, floor: Floor, near: { canvas: HTMLCanvasElement; rect: Rect }, far: { canvas: HTMLCanvasElement; rect: Rect }, noise: THREE.Texture, ground: GroundTextures) {
  const soft = !!field.data.def.soft, { grid } = field.data.vector, bored = field instanceof NamhangangField ? field : null;
  const group = new THREE.Group();
  const tint = lawnTint(field), rgb = [1, 1, 1];
  const { site } = field, cuts = field.cuts.length > 0;
  const material = terrainMaterial(field, near, far, noise, ground);
  const x1 = grid.x0 + (grid.w - 1) * grid.cell, z1 = grid.z0 + (grid.h - 1) * grid.cell;

  const index: number[] = [];
  const N = SEG + 1;
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
    const a = j * N + i;
    index.push(a, a + N, a + 1, a + 1, a + N, a + N + 1);
  }
  // 물에 비친 모습과 먼 땅에 쓰는 성긴 격자(칸이 두 배). 새 남한강 구간은 물에만 쓰고 네 칸씩 건너뛴다
  const rough: number[] = [];
  for (let j = 0; j < SEG; j += 2) for (let i = 0; i < SEG; i += 2) { const a = j * N + i; rough.push(a, a + 2 * N, a + 2, a + 2, a + 2 * N, a + 2 * N + 2); }
  // 타일 경계 틈을 가리는 치마
  const edge: number[][] = [[], [], [], []];
  for (let i = 0; i < N; i++) { edge[0].push(i); edge[1].push(SEG * N + i); edge[2].push(i * N); edge[3].push(i * N + SEG); }
  let sk = N * N;
  edge.forEach((e, n) => {
    for (let i = 0; i < SEG; i++) {
      const a = e[i], b = e[i + 1], c = sk + i, d = sk + i + 1;
      if (n === 0 || n === 3) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
      if (i % 2 === 0) { const e2 = e[i + 2], f = sk + i + 2; if (n === 0 || n === 3) rough.push(a, e2, c, e2, f, c); else rough.push(a, c, e2, e2, c, f); }
    }
    sk += N;
  });

  const fine = field.data.def.hangang ? 40 : 170; // 찻길 둘레를 촘촘히 나누는 거리. 한강은 나란한 찻길이 많아 줄인다
  let covered = 0; // 막대에 보일, 지은 넓이
  const tile = async (cx: number, cz: number, size: number): Promise<void> => {
    const half = size / 2;
    if (cx - half >= x1 || cz - half >= z1) return;
    const hit = field.route.nearest(cx, cz, size * 1.4 + 200);
    const d = hit ? Math.max(0, hit.d - half * 1.2) : Infinity;
    if ((size > 160 && d < size * 0.36) || (size > 80 && (d < 26 || (d < fine && field.roads.nearestWay(cx, cz, 24) !== null)))) {
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) await tile(cx + (i * half) / 2, cz + (j * half) / 2, half);
      return;
    }
    pace.part((covered += size * size) / ((x1 - grid.x0) * (z1 - grid.z0) * 1.15), 0, 0.92); await pace.rest();
    const step = size / SEG, count = N * N + N * 4;
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), lat = new Float32Array(count).fill(99), firm = new Uint8Array(count) /* 포장 끝에서 8m 안: 넓은 길과 다리 둘레도 땅을 성기게 엮지 않는다(남한강만) */, hole = bored && new Float32Array(count).fill(9), ditch = bored?.ditched ? new Float32Array(count * 2).fill(1e4) : null;
    const H = new Float32Array((N + 2) * (N + 2));
    for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) { const x = cx - half + i * step, z = cz - half + j * step, y = field.sunk(x, z, cuts ? field.low(x, z) : field.height(x, z)); H[(j + 1) * (N + 2) + i + 1] = site ? site.under(x, z, y) : y; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 3, q = (j + 1) * (N + 2) + i + 1;
      const nx = H[q - 1] - H[q + 1], nz = H[q - N - 2] - H[q + N + 2], ny = 2 * step, l = Math.hypot(nx, ny, nz);
      pos.set([cx - half + i * step, H[q], cz - half + j * step], k);
      nor.set([nx / l, ny / l, nz / l], k);
      if (size <= 320) { const h = field.route.nearest(pos[k], pos[k + 2], 30); if (h && !h.bridge) lat[k / 3] = h.d; if (h && field.data.def.soft) { const [l, r] = field.route.edge(h.s); if (h.lateral > l - 8 && h.lateral < r + 8 && H[q] > field.water - 1) firm[k / 3] = 1; } if (hole) hole[k / 3] = bored!.hole(pos[k], pos[k + 2]); if (ditch) bored!.ditch(pos[k], pos[k + 2], ditch, (k / 3) * 2); }
    }
    let v = N * N;
    for (const e of edge) for (const a of e) {
      pos.set([pos[a * 3], pos[a * 3 + 1] - (bored?.inTube(pos[a * 3], pos[a * 3 + 2]) ? 0.12 /* 터널 천장 위의 얇은 흙에서 치마가 터널 안으로 늘어지지 않게 */ : step * 1.2), pos[a * 3 + 2]], v * 3);
      nor.set([nor[a * 3], nor[a * 3 + 1], nor[a * 3 + 2]], v * 3);
      lat[v] = lat[a]; if (hole) hole[v] = hole[a]; if (ditch) { ditch[v * 2] = ditch[a * 2]; ditch[v * 2 + 1] = ditch[a * 2 + 1]; } v++;
    }
    if (d < 270) { const h = new Float32Array(N * N); for (let k = 0; k < h.length; k++) h[k] = pos[k * 3 + 1]; floor.tile(cx - half, cz - half, step, N, h); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('lat', new THREE.BufferAttribute(lat, 1));
    if (hole) geo.setAttribute('hole', new THREE.BufferAttribute(hole, 1)); if (ditch) geo.setAttribute('ditch', new THREE.BufferAttribute(ditch, 2));
    if (tint) { const c = new Float32Array(count * 3).fill(1); if (size <= 320 && d < 130) for (let i = 0; i < count; i++) c.set(tint(pos[i * 3], pos[i * 3 + 2], rgb), i * 3); geo.setAttribute('lawn', new THREE.BufferAttribute(c, 3)); }
    // 새 남한강 구간만: 길에서 14m 밖의 땅은 길에서 보아 반 화소도 어긋나지 않는 만큼만 성기게 엮는다. 물가와 찻길 둘레는 더 촘촘히 둔다
    {
      const col = tint && (geo.attributes.lawn.array as Float32Array), wet = field.water, tol = Math.max(0.03, d * 0.001) * (field.roads.nearestWay(cx, cz, half * 1.5) !== null ? 0.25 : 1), bend = 0.07;
      const off = (a: number, b: number, m: number) => {
        if (lat[a] < 14 || lat[b] < 14 || lat[m] < 14 || firm[a] || firm[b] || firm[m]) return 9;
        const h = pos[m * 3 + 1]; let e = Math.abs((pos[a * 3 + 1] + pos[b * 3 + 1]) / 2 - h) / (Math.abs(h - wet) < 2 ? Math.min(tol, 0.05) : tol);
        e = Math.max(e, Math.hypot((nor[a * 3] + nor[b * 3]) / 2 - nor[m * 3], (nor[a * 3 + 2] + nor[b * 3 + 2]) / 2 - nor[m * 3 + 2]) / bend);
        if (col) for (let k = 0; k < 3; k++) e = Math.max(e, Math.abs((col[a * 3 + k] + col[b * 3 + k]) / 2 - col[m * 3 + k]) / 0.04);
        return e;
      };
      geo.setIndex(!soft || lat.every((v) => v < 14) ? index : weave(off));
    }
    // 그리기 호출을 줄이려고 이웃한 타일을 한 덩어리로 묶는다
    const block = size <= 160 ? 420 : size <= 320 ? 960 : 2560, k = `${block}|${Math.floor(cx / block)}|${Math.floor(cz / block)}|${d < 160}`, c = blocks.get(k);
    if (c) c.push(geo); else blocks.set(k, [geo]);
  };
  const blocks = new Map<string, THREE.BufferGeometry[]>(), root = 2560;
  for (let z = grid.z0 + root / 2; z - root / 2 < z1; z += root) for (let x = grid.x0 + root / 2; x - root / 2 < x1; x += root) await tile(x, z, root);
  const pairs: { full: THREE.Mesh; low: THREE.Mesh; x: number; z: number; r: number }[] = [];
  for (const [k, list] of blocks) {
    const tiles = list.length, per = N * N + N * 4;
    await pace.rest(); const geo = merge(list); geo.computeBoundingSphere(); for (const g of list) g.dispose();
    const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = k.endsWith('true'); mesh.matrixAutoUpdate = false; mesh.userData.land = 'full'; mesh.renderOrder = 3; /* 풀과 나무에 가려질 곳을 칠하지 않게 나중에 그린다 */ group.add(mesh);
    const thin = new THREE.BufferGeometry(), skip = soft ? coarse(N) : rough, idx = new Uint32Array(tiles * skip.length); for (let q = 0; q < tiles; q++) for (let i = 0; i < skip.length; i++) idx[q * skip.length + i] = skip[i] + q * per;
    for (const [n, a] of Object.entries(geo.attributes)) thin.setAttribute(n, a); thin.setIndex(new THREE.BufferAttribute(idx, 1)); thin.boundingSphere = geo.boundingSphere;
    const low = new THREE.Mesh(thin, material); low.receiveShadow = mesh.receiveShadow; low.matrixAutoUpdate = false; low.renderOrder = 3; low.layers.set(1); low.userData.land = 'low'; group.add(low);
    if (soft) continue; // 화면의 땅은 이미 거리에 맞춰 성기게 엮었다
    const b = geo.boundingSphere!; pairs.push({ full: mesh, low, x: b.center.x, z: b.center.z, r: b.radius });
  }
  if (site instanceof DamGround) group.add(...damMesh(field, material, tint)); else if (site) group.add(siteMesh(field, site, material, tint));
  if (cuts) { // 서는 높이는 계산값이 아니라 그린 삼각형에서 찾는다. 계산값은 삼각형 사이와 띠 가장자리에서 그림과 최대 0.5m 어긋났다
    const band = cutMesh(field, material, tint); group.add(band);
    for (const m of band.children as THREE.Mesh[]) floor.skirt({ position: m.geometry.attributes.position.array, index: m.geometry.index!.array });
    floor.over = (x, z) => floor.paved(x, z, 0, Infinity, floor.skin);
  }
  /** 물에는 늘 성긴 땅을 비추고(1번 층), 먼 덩어리는 화면에도 성긴 땅을 그린다 */
  const update = (x: number, z: number) => { for (const q of pairs) { const far = Math.hypot(q.x - x, q.z - z) - q.r > 420; if (q.full.visible === far) { q.full.visible = !far; if (far) q.low.layers.enable(0); else q.low.layers.disable(0); } } };
  return { group, update };
}

/** 이등변 직각삼각형을 반씩 쪼개 가며, 가운데 점의 어긋남(off)이 1 을 넘는 곳만 잘게 엮는다. 이웃한 삼각형 사이에 틈이 생기지 않는다(RTIN) */
const HALVES = (() => {
  const N = SEG + 1, levels: number[][][] = [], at = (x: number, y: number) => y * N + x;
  const cut = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, l: number) => {
    if (Math.abs(ax - cx) + Math.abs(ay - cy) <= 1 && (ax + bx) % 2) return;
    const mx = (ax + bx) / 2, my = (ay + by) / 2, deep = Math.abs(ax - cx) + Math.abs(ay - cy) + Math.abs(ax - bx) + Math.abs(ay - by) <= 3;
    (levels[l] ??= []).push([at(ax, ay), at(bx, by), at(mx, my), deep || (ax + cx) % 2 || (ay + cy) % 2 ? -1 : at((ax + cx) / 2, (ay + cy) / 2), deep || (bx + cx) % 2 || (by + cy) % 2 ? -1 : at((bx + cx) / 2, (by + cy) / 2)]);
    cut(cx, cy, ax, ay, mx, my, l + 1); cut(bx, by, cx, cy, mx, my, l + 1);
  };
  cut(0, 0, SEG, SEG, SEG, 0, 0); cut(SEG, SEG, 0, 0, 0, SEG, 0);
  return levels.reverse().flat();
})();
function weave(off: (a: number, b: number, m: number) => number) {
  const N = SEG + 1, E = new Float32Array(N * N), used = new Uint8Array(N * N), out: number[] = [], half = new Map<number, number[]>();
  for (const [a, b, m, l, r] of HALVES) E[m] = Math.max(E[m], off(a, b, m), l < 0 ? 0 : E[l], r < 0 ? 0 : E[r]);
  const lay = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => {
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (Number.isInteger(mx) && Number.isInteger(my) && E[my * N + mx] > 1) { lay(cx, cy, ax, ay, mx, my); lay(bx, by, cx, cy, mx, my); return; }
    const a = ay * N + ax, b = by * N + bx, c = cy * N + cx; used[a] = used[b] = used[c] = 1;
    const tri = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) < 0 ? [a, b, c] : [a, c, b];
    // 한 칸을 둘로 나눈 삼각형은 바퀴 높이를 재는 표(core/floor)와 같은 대각선으로 엮는다
    if (Math.abs(ax - bx) === 1) { const q = Math.min(ay, by) * N + Math.min(ax, bx); if (half.delete(q)) out.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); else half.set(q, tri); } else out.push(...tri);
  };
  lay(0, 0, SEG, SEG, SEG, 0); lay(SEG, SEG, 0, 0, 0, SEG); for (const tri of half.values()) out.push(...tri);
  [(i: number) => i, (i: number) => SEG * N + i, (i: number) => i * N, (i: number) => i * N + SEG].forEach((at, n) => {
    for (let i = 0, j = 1; j < N; j++) { if (!used[at(j)]) continue; const a = at(i), b = at(j), c = N * N + n * N + i, d = N * N + n * N + j; if (n === 0 || n === 3) out.push(a, b, c, b, d, c); else out.push(a, c, b, b, c, d); i = j; }
  });
  return out;
}

/** 타일 하나를 네 칸씩 건너 엮은 삼각형 차례. 치마도 같이 엮는다 */
function coarse(N: number) {
  const out: number[] = [], S = N - 1, K = 4, e = [(i: number) => i, (i: number) => S * N + i, (i: number) => i * N, (i: number) => i * N + S];
  for (let j = 0; j < S; j += K) for (let i = 0; i < S; i += K) { const a = j * N + i, b = a + K * N; out.push(a, b, a + K, a + K, b, b + K); }
  e.forEach((at, n) => { for (let i = 0; i < S; i += K) { const a = at(i), b = at(i + K), c = N * N + n * N + i, d = c + K; if (n === 0 || n === 3) out.push(a, b, c, b, d, c); else out.push(a, c, b, b, c, d); } });
  return out;
}

/** 15m 격자의 값을 텍스처로. fill 을 둘 주면 빨강과 초록에 나누어 담는다 */
function gridTexture(field: TerrainField, ...fill: ((i: number) => number)[]) {
  const { w, h } = field.data.vector.grid;
  const n = fill.length, a = new Uint8Array(w * h * n);
  for (let i = 0; i < a.length; i++) a[i] = fill[i % n](Math.floor(i / n));
  const t = own(new THREE.DataTexture(a, w, h, n > 1 ? THREE.RGFormat : THREE.RedFormat));
  t.unpackAlignment = 1;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** 짙은 숲 바닥을 깔 칸(SectionData.deep)에서, 참고 자료를 보고 숲을 두지 않기로 적은 자리(world/forest.ts 와 같은 noForest, noWood, noWoods, 넓은 noLone)를 뺀다 */
function shadeAt(field: TerrainField, deep: Uint8Array) {
  const { x0, z0, cell, w } = field.data.vector.grid, { noForest = [], noWood = [], noWoods = [], noLone = [] } = field.data.def, rows = [...noForest, ...noWood], wide = noLone.filter((q) => (q[2] ?? 0) > 45);
  return (i: number) => {
    if (!deep[i]) return 0; const x = x0 + (i % w) * cell, z = z0 + Math.floor(i / w) * cell; if (noWoods.some((q) => x > q[0] && x < q[1] && z > q[2] && z < q[3])) return 0;
    const h = rows.length || wide.length ? field.route.nearest(x, z, 170) : null; return h && (rows.some(([a, b, l, m]) => h.s > a && h.s < b && h.lateral > l && h.lateral < m) || wide.some(([a, b, far]) => h.s > a && h.s < b && h.d < far!)) ? 0 : 255;
  };
}
/** 이미 만든 땅의 재질. 땅 위에 따로 메운 흙(이화령의 벽 뒤)이 옆 풀밭과 같은 색이 되게 나누어 쓴다. 도형에는 lat(길에서 떨어진 거리)이 있어야 한다 */
export const soilOf = (land: THREE.Object3D) => { let m: THREE.Material | undefined; land.traverse((o) => { if (!m && o instanceof THREE.Mesh && o.geometry.attributes.lat) m = o.material as THREE.Material; }); return m!; };
export const shoreTexture = (f: TerrainField) => gridTexture(f, (i) => f.data.shore[i]);

/** 월드 좌표 → 격자 텍스처 좌표 (scale.xy, offset.zw) */
export function gridUv(field: TerrainField) {
  const { x0, z0, cell, w, h } = field.data.vector.grid;
  return new THREE.Vector4(1 / (cell * w), 1 / (cell * h), (-x0 / cell + 0.5) / w, (-z0 / cell + 0.5) / h);
}
const rectUv = (r: Rect) => new THREE.Vector4(1 / r.w, 1 / r.h, -r.x / r.w, -r.z / r.h);

/** 바닥 사진 재질 묶음. 0 아스팔트 1 마른풀 2 낙엽 3 자갈 4 흙 5 짧은풀 */
export interface GroundTextures { albedo: THREE.DataArrayTexture; normal: THREE.DataArrayTexture; /** SectionDef.asphalt 를 적은 구간의 아스팔트 */ asphalt?: Asphalt }
export async function loadGround(base: string, size: number): Promise<GroundTextures> {
  const names = ['asphalt', 'straw', 'litter', 'pebble', 'dirt', 'moss'];
  const pack = async (pre: string, srgb: boolean) => {
    const data = new Uint8Array(size * size * 4 * names.length), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true })!;
    const imgs = await Promise.all(names.map(async (n) => { const r = await getFile(`${base}tex/${pre}_${n}.webp`); if (!r.ok) throw new Error(`바닥 그림을 받지 못했습니다 (/tex/${n})`); return createImageBitmap(await r.blob()); })); // 그림은 다른 줄에서 풀고, 한 장씩 옮기며 쉰다
    for (const [k, im] of imgs.entries()) { g.clearRect(0, 0, size, size); g.drawImage(im, 0, 0, size, size); im.close(); data.set(g.getImageData(0, 0, size, size).data, k * size * size * 4); await new Promise((r) => setTimeout(r, 0)); }
    const t = new THREE.DataArrayTexture(data, size, size, names.length);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  };
  const [albedo, normal] = await Promise.all([pack('g', true), pack('n', false)]);
  return { albedo, normal };
}

function terrainMaterial(field: TerrainField, near: { canvas: HTMLCanvasElement; rect: Rect }, far: { canvas: HTMLCanvasElement; rect: Rect }, noise: THREE.Texture, ground: GroundTextures) {
  /** 땅에 입힌 위성 영상이 여름 것이면(scripts/routes/summer.py) 영상의 색을 그대로 살린다. 늦가을 영상은 한 가지 풀색으로 덮어 여름처럼 보이게 한다 */
  const lush = field.data.def.id === 'saejae' && /-0[6-9]-/.test(field.data.ground?.meta.date ?? '');
  const summer = field.data.def.season === 'summer', deep = summer && !!(field.data.def.undergrowth || field.data.deep), lawn = !!lawnTint(field), wide = !!field.data.def.lawn?.some((q) => q[3]), mud = field.data.def.mudflat, rev = field.data.def.revet, crag = field.data.def.crag;
  /** 가파른 면에 옆에서 입힌 무늬를 쓸지. 능내역~양수역은 확인을 마친 모습이라 그대로 둔다 */
  const side = field.data.def.id !== 'neungnae-yangsu';
  const tex = (c: HTMLCanvasElement) => { const t = own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
  const uniforms = {
    uNear: { value: tex(near.canvas) }, uFar: { value: tex(far.canvas) }, uNoise: { value: noise },
    uForest: { value: gridTexture(field, (i) => (field.data.cover[i] === 1 || field.data.cover[i] === 7 ? 255 : 0), ...(field.data.deep ? [shadeAt(field, field.data.deep)] : [])) },
    uShore: { value: shoreTexture(field) }, uGa: { value: ground.albedo }, uGn: { value: ground.normal },
    uNearUv: { value: rectUv(near.rect) }, uFarUv: { value: rectUv(far.rect) }, uGridUv: { value: gridUv(field) }, uWater: { value: field.water },
  };
  /** 북한강 강가의 자갈밭: 그 조각에만 셰이더 글이 더해진다 */
  const bars = Strands.of(field.data)?.textures() ?? []; bars.forEach((q, i) => Object.assign(uniforms, { [`uBar${i}`]: { value: q.map }, [`uBarUv${i}`]: { value: q.uv } }));
  const bored = field instanceof NamhangangField, ditched = bored && field.ditched, m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 }); m.customProgramCacheKey = () => `terrain${bored}${ditched}${lush}${summer}${!!field.data.def.turning}${lawn}${wide}${JSON.stringify([mud, rev, crag])}${bars.length || ''}`; // 조각마다 셰이더 글이 다를 수 있다
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float lat; varying vec3 vWp; varying vec3 vWn; varying float vLat;${lawn ? ' attribute vec3 lawn; varying vec3 vLawn;' : ''}${bored ? ' attribute float hole; varying float vHole;' : ''}${ditched ? ' attribute vec2 ditch; varying vec2 vDitch;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvWp = position; vWn = normal; vLat = lat;${lawn ? ' vLawn = lawn;' : ''}${bored ? ' vHole = hole;' : ''}${ditched ? ' vDitch = ditch;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; varying vec3 vWn; varying float vLat;${lawn ? ' varying vec3 vLawn;' : ''}${bored ? ' varying float vHole;' : ''}${ditched ? ' varying vec2 vDitch;' : ''}
      uniform sampler2D uNear, uFar, uNoise, uForest, uShore; uniform mediump sampler2DArray uGa, uGn;
      uniform vec4 uNearUv, uFarUv, uGridUv; uniform float uWater;${bars.map((_, i) => ` uniform sampler2D uBar${i}; uniform vec4 uBarUv${i};`).join('')} vec3 gBump = vec3(0.0); float gAo = 1.0;
      void layer(float k, vec2 p, float w, inout vec3 c, inout vec2 b, inout float sum) {
        if (w < 0.02) return; vec3 a = texture(uGa, vec3(p, k)).rgb; float h = dot(a, vec3(0.6, 0.9, 0.5)); w *= mix(1.0, h * 3.0 + 0.2, 0.7);
        c += a * w; b += (texture(uGn, vec3(p, k)).xy * 2.0 - 1.0) * w; sum += w; }`)
      .replace('#include <map_fragment>', `
      vec2 nuv = vWp.xz * uNearUv.xy + uNearUv.zw, e_ = min(nuv, 1.0 - nuv);
      float inside = smoothstep(0.0, 0.03, min(e_.x, e_.y)), dist = length(cameraPosition - vWp);
      vec3 sat = mix(texture2D(uFar, vWp.xz * uFarUv.xy + uFarUv.zw).rgb, texture2D(uNear, clamp(nuv, 0.0, 1.0)).rgb, inside);
      vec2 guv = vWp.xz * uGridUv.xy + uGridUv.zw, fuv = guv;${field.data.def.undergrowth ? ` fuv += step(${field.data.def.undergrowth.toFixed(1)}, vWp.z) * ((texture2D(uNoise, vWp.xz * 0.0083).rg - 0.5) * 38.0 + (texture2D(uNoise, vWp.xz * 0.041).gb - 0.5) * 12.0) * uGridUv.xy; /* 15m 칸의 곧은 가장자리를 흐트러뜨린다 */` : ''} float forest = smoothstep(0.3, 0.8, texture2D(uForest, fuv).r), shore = texture2D(uShore, guv).r * 255.0 - 128.0;
      // 가파른 면에 위에서 내려다본 무늬를 입히면 세로로 늘어진다. 옆에서 본 좌표로 바꾼다
      vec2 gp = vWp.xz;${side ? ' { vec3 wn_ = normalize(vWn); if (wn_.y + (texture2D(uNoise, (vWp.xy + vWp.zz) * 0.07).g - 0.5) * 0.24 < 0.66) gp = abs(wn_.x) > abs(wn_.z) ? vWp.zy : vWp.xy; }' : ''}
      vec3 n1 = texture2D(uNoise, vWp.xz * 0.0021).rgb, n2 = texture2D(uNoise, gp * 0.019).rgb, n3 = texture2D(uNoise, gp * 0.11).rgb;
      float peak = max(sat.r, max(sat.g, sat.b)); sat *= min(1.0, 0.3 / max(peak, 0.001)) * 0.35 + 0.65;
      // --- 가까운 땅: 사진 재질을 섞는다 ---
      float edge = abs(vLat), bank = 1.0 - smoothstep(0.25, 1.5, vWp.y - uWater + (n3.g - 0.5) * 0.8), steep = smoothstep(0.84, 0.66, vWn.y);
      float wDirt = max(smoothstep(2.35, 1.7, edge + (n3.g - 0.5) * 0.9) * 0.9, steep * 0.3), wPeb = bank * step(shore, 30.0);
      float wLit = forest * smoothstep(4.0, 8.0, edge + n3.r * 3.0), wMoss = smoothstep(0.5, 0.66, n2.g * 0.6 + n3.r * 0.4) * (1.0 - wLit) * 0.8;
${wide ? '      wLit *= 1.0 - 0.85 * clamp((1.0 - vLawn.b) * 1.8, 0.0, 1.0); // 피복 자료가 골짜기의 들까지 숲으로 적은 구간: 낙엽 대신 풀\n' : ''}      wDirt *= 1.0 - wPeb; wLit *= 1.0 - max(wPeb, wDirt); float wStraw = max(0.0, 1.0 - wPeb - wDirt - wLit - wMoss);
      vec3 g_ = vec3(0.0); vec2 b_ = vec2(0.0); float sum = 0.0001, k1 = 1.0 - smoothstep(18.0, 120.0, dist) * 0.8; vec2 w2 = mat2(0.8, 0.6, -0.6, 0.8) * gp;
      layer(1.0, gp * 0.42, wStraw * k1, g_, b_, sum); layer(1.0, w2 * 0.093, wStraw * (1.15 - k1), g_, b_, sum);
      layer(5.0, w2 * 0.5, wMoss, g_, b_, sum); layer(2.0, gp * 0.38, wLit * k1, g_, b_, sum); layer(2.0, w2 * 0.087, wLit * (1.1 - k1), g_, b_, sum); layer(3.0, w2 * 0.55, wPeb, g_, b_, sum); layer(4.0, gp * 0.36, wDirt, g_, b_, sum);
      g_ /= sum; b_ /= sum;
      float bump = 1.0 - smoothstep(30.0, 140.0, dist); gBump = vec3(b_.x, 0.0, -b_.y) * bump;
      g_ = mix(g_, g_ * vec3(0.62, 0.6, 0.46), wStraw); g_ = mix(g_, vec3(dot(g_, vec3(0.34))) * vec3(1.12, 0.98, 0.76), (wLit + wDirt) * 0.6); g_ *= 1.0 + wLit * 0.55;
      g_ *= 1.0 - (1.0 - wLit) * smoothstep(0.42, 0.6, texture2D(uNoise, gp * vec2(0.31, 0.27)).g) * 0.34 * smoothstep(3.0, 6.0, edge);
      { float tuft = smoothstep(0.45, 0.62, texture2D(uNoise, gp * vec2(0.083, 0.071)).r * 0.55 + n3.b * 0.45), away = smoothstep(40.0, 80.0, dist) * (1.0 - wLit); g_ = mix(g_, g_ * vec3(0.55, 0.6, 0.5), tuft * away * 0.75); g_ = mix(g_, g_ * vec3(0.94, 0.98, 0.82), away); } g_ *= vec3(0.98, 0.93, 0.8) * (0.72 + 0.5 * n1.r + 0.28 * (n2.r - 0.5)); g_ = mix(g_, g_ * vec3(0.5, 0.47, 0.42), bank * step(shore, 30.0));
      ${summer ? `{ float gs_ = dot(g_, vec3(0.3, 0.6, 0.1)); g_ = mix(g_, (0.03 + gs_ * 0.75) * vec3(${lush ? '0.47, 0.74, 0.27' : '0.8, 1.04, 0.3'}), (wStraw + wMoss) * 0.82 + wLit * 0.5);${field.data.def.undergrowth ? ` { float u_ = wLit * step(${field.data.def.undergrowth.toFixed(1)}, vWp.z); g_ = mix(g_, (0.012 + gs_ * 0.42) * mix(vec3(0.66, 1.0, 0.3), vec3(0.9, 1.06, 0.36), smoothstep(0.4, 0.65, n3.g * 0.6 + n2.r * 0.4)), u_ * 0.88); }` : ''} ${lawn ? 'g_ = mix(g_, g_ * vLawn, clamp(wStraw + wMoss, 0.0, 1.0));' : ''}
        float sl_ = dot(sat, vec3(0.3, 0.6, 0.1)), veg = ${lush ? 'forest * 0.92' : `max(forest * 0.92, 0.72 * smoothstep(${field.data.def.turning ? '0.62, 0.34' : '0.26, 0.12'}, sl_))`}; sat = mix(sat, sl_ * vec3(0.68, 1.1, 0.4), veg);${field.data.def.loam ? ` sat = mix(sat, sl_ * vec3(${field.data.def.loam.map((v) => v.toFixed(3)).join(',')}), smoothstep(0.16, 0.34, sl_) * (1.0 - forest));` : ''} }` : ''}
      ${field.data.def.canopy ? `{ float b_s = smoothstep(0.10, 0.2, dot(sat, vec3(0.333))) * smoothstep(105.0, 45.0, shore) * smoothstep(80.0, 160.0, dist); sat = mix(sat, mix(vec3(0.105, 0.135, 0.045), vec3(0.055, 0.075, 0.028), smoothstep(0.42, 0.62, n2.g * 0.5 + n3.r * 0.5)), b_s * 0.9); } // 물가의 밝은 맨땅은 여름에 풀이 덮는다` : ''}
      float satl = dot(sat, vec3(0.333)); g_ *= mix(vec3(1.0), clamp(sat / max(satl, 0.01) * vec3(0.92, 0.96, 1.2), 0.75, 1.3), ${lush ? '0.8' : '0.35'});${lush ? ' g_ *= mix(1.0, clamp(satl / 0.2, 0.6, 1.5), 0.5);' : ''}
      // --- 먼 땅: 위성 영상, 숲이면 수관 무늬 ---
      float crown = texture2D(uNoise, vWp.xz * 0.0052).b * 0.6 + texture2D(uNoise, vWp.xz * 0.0131).b * 0.4;
      sat = mix(sat, sat * vec3(0.9, 1.03, 0.84), 0.8); vec3 farc = sat * (0.72 + 0.3 * n2.g + 0.2 * (n3.g - 0.5)); farc = mix(farc, sat * vec3(0.95, 0.86, 0.72) * (0.2 + 0.85 * crown), forest * smoothstep(300.0, 1400.0, dist));
${wide ? '      farc *= vLawn;\n' : ''}      vec3 under = g_ * 0.55; // 나무 아래 그늘
      vec3 col = mix(g_, farc, smoothstep(${lush ? '40.0, 240.0' : '60.0, 420.0'}, dist) * (1.0 - forest)); col = mix(col, mix(under, farc, smoothstep(700.0, 2400.0, dist)), forest * smoothstep(20.0, 120.0, dist));
${deep ? `      float off_ = smoothstep(30.0, 42.0, edge), deep_ = forest * ${field.data.deep ? 'smoothstep(0.3, 0.8, texture2D(uForest, fuv).g) * ' : ''}smoothstep(mix(25.0, 8.0, off_), mix(90.0, 40.0, off_), dist) * 0.94; col = mix(col, mix(vec3(0.024, 0.050, 0.006), vec3(0.050, 0.092, 0.012), smoothstep(0.35, 0.65, crown * 0.45 + n2.g * 0.3 + n3.g * 0.25)), deep_); // 먼 숲은 나무 사이로 보이는 바닥도 그늘진 수관 빛으로\n` : ''}      gAo = mix(1.0, 0.85, forest * smoothstep(5.0, 9.0, edge));
${deep ? '      gAo *= 1.0 - 0.3 * deep_;\n' : ''}      ${mud ? `{ float m_ = smoothstep(${(mud.top + 0.25).toFixed(2)}, ${mud.top.toFixed(2)}, vWp.y - uWater) * step(distance(vWp.xz, vec2(${mud.at.map((v) => v.toFixed(1)).join(',')})), ${mud.r.toFixed(1)});
        vec3 mc = mix(vec3(0.205, 0.18, 0.155), vec3(0.285, 0.255, 0.225), smoothstep(0.3, 1.0, vWp.y - uWater)) * (0.8 + 0.3 * n2.g + 0.22 * n3.g); col = mix(col, mc, m_); }` : ''}
      ${rev ? `{ float up_ = vWp.y - uWater, v_ = step(${rev.x[0].toFixed(1)}, vWp.x) * step(vWp.x, ${rev.x[1].toFixed(1)}) * step(edge, 400.0) * step(9.0, edge) * smoothstep(16.0, 11.0, shore) * smoothstep(${(rev.h + 0.8).toFixed(1)}, ${rev.h.toFixed(1)}, up_ + (n3.g - 0.5) * 2.4);
        vec3 rc = mix(vec3(0.25, 0.232, 0.2), vec3(0.4, 0.375, 0.325), smoothstep(0.35, 0.65, n3.r * 0.5 + texture2D(uNoise, vWp.xz * vec2(0.31, 0.27)).g * 0.5)) * (0.72 + 0.5 * n2.g); rc *= mix(0.62, 1.0, smoothstep(0.1, 0.7, up_)); col = mix(col, rc, v_ * 0.92); }` : ''}
      ${crag ? `{ float up_ = vWp.y - uWater, v_ = smoothstep(${crag.x[0].toFixed(1)}, ${(crag.x[0] + 160).toFixed(1)}, vWp.x + (n1.g - 0.5) * 200.0) * smoothstep(${crag.x[1].toFixed(1)}, ${(crag.x[1] - 300).toFixed(1)}, vWp.x) * step(vWp.z, ${crag.z[0].toFixed(1)} + vWp.x * ${crag.z[1].toFixed(5)}) * step(9.0, edge) * smoothstep(1.5, 3.5, up_) * smoothstep(150.0, 118.0, shore);
        // 깎은 비탈: 옆으로 층진 마른 풀, 밑동과 군데군데 드러난 밝은 바위, 층을 따라 줄지은 풀 포기, 위쪽은 푸른 풀
        if (v_ > 0.004) { vec2 q_ = vec2(vWp.x, vWp.y * 2.6); float a_ = texture2D(uNoise, q_ * vec2(0.0045, 0.011)).g, b_2 = texture2D(uNoise, q_ * vec2(0.021, 0.026)).r, d_ = texture2D(uNoise, q_ * vec2(0.085, 0.11)).b, e_2 = texture2D(uNoise, q_ * vec2(0.33, 0.4)).g;
        float rock_ = smoothstep(0.56, 0.8, a_ * 0.55 + b_2 * 0.3 + d_ * 0.25 + 0.16 * smoothstep(12.0, 4.0, up_)), tuft_ = smoothstep(0.5, 0.6, d_ * 0.35 + e_2 * 0.35 + texture2D(uNoise, q_ * vec2(0.55, 0.42)).r * 0.33) * (1.0 - rock_ * 0.55), green_ = smoothstep(0.56, 0.72, b_2 * 0.5 + n2.b * 0.5 + 0.12 * smoothstep(28.0, 46.0, up_));
        vec3 dry_ = mix(vec3(0.146, 0.104, 0.052), vec3(0.226, 0.167, 0.093), e_2), cc = mix(dry_, vec3(0.29, 0.245, 0.175) * (0.72 + 0.5 * e_2), rock_); cc = mix(cc, vec3(0.052, 0.050, 0.020), tuft_ * 0.78); cc = mix(cc, vec3(0.085, 0.112, 0.032) * (0.7 + 0.6 * e_2), green_ * 0.38); col = mix(col, cc * (0.8 + 0.4 * n1.r), v_); } }` : ''}
      ${bars.length ? strandGlsl(bars.length) : ''}
      diffuseColor.rgb = col;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${bored ? '\nif (vHole < 0.0) discard; // 터널 입구' : ''}${ditched ? '\nif (abs(vDitch.x) < 1.0 && abs(vDitch.y) < 1.0) discard; // 길가 도랑' : ''}`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vWn + gBump * 0.9), 0.0)).xyz);')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= gAo; reflectedLight.indirectSpecular *= gAo * 0.35;${deep ? ' reflectedLight.directSpecular *= 1.0 - deep_; reflectedLight.indirectSpecular *= 1.0 - deep_; reflectedLight.directDiffuse *= 1.0 - 0.25 * deep_; /* 수관 밑은 햇빛에 번들거리지 않는다 */' : ''}`);
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => `${key()}${side}${!!field.data.def.canopy}${field.data.def.undergrowth ?? ''}${deep}${!!field.data.deep}${field.data.def.loam ?? ''}`;
  return m;
}
