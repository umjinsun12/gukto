import * as THREE from 'three';
import { own } from '../core/disposer';
import { clamp, seeded, smoothstep } from '../core/math';
import type { Pace } from '../core/pace';
import { COVER, type TerrainField } from '../core/terrain-field';
import { AIR_GLSL, AIR_HAZE, AMBIENT_GLSL, SUN_COLOR, SUN_DIR, SUN_POWER } from '../render/atmosphere';
import { NamhangangField } from './namhangang-field';
import type { Tier } from '../render/tier';

/** 나무 윗면 그림 한 장이 덮는 넓이(m)와 한 변의 점 수 */
const TILE = 88, RES = 1024, CELL = 7.5;
/** 숲 표면을 두기 시작하는 노선까지의 거리(m). 그 안은 나무 모형만 둔다 */
const START = 30;
/** 산골짜기의 뿌연 공기. 보통 대기 원근보다 빨리 옅어지고 회색이 돈다. 참고 자료의 건너편 산 색에 맞춘 어림(AIR_GLSL 뒤에 붙인다) */
export const MIST_GLSL = /* glsl */ `
  vec3 mist(vec3 c, vec3 ray) {
    float dist = length(ray); vec3 a = airColor(ray / max(dist, 0.001)); a = mix(a, vec3(dot(a, vec3(0.3, 0.5, 0.2))) * vec3(0.90, 0.99, 1.06), mix(0.75, 0.25, AIR_CLEAR));
    vec3 t = exp(-dist * vec3(0.00032, 0.00034, 0.00039) * mix(1.0, 0.45, AIR_CLEAR)); return c * t + a * (1.0 - t);
  }`;

/** 둥근 나무 윗면을 촘촘히 놓은 높이 그림. rg 는 기울기, b 는 높이, a 는 나무마다 다른 색 */
/** 늘 같은 무늬라 처음 한 번만 셈한다. 그림은 조각마다 새로 올린다 */
let grown: { H: Float32Array; px: Uint8Array } | null = null;
function crowns() {
  const k = RES / TILE, { H, px } = (grown ??= grow());
  const t = own(new THREE.DataTexture(px, RES, RES, THREE.RGBAFormat)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  const at = (x: number, z: number) => H[(((Math.floor(z * k) % RES) + RES) % RES) * RES + (((Math.floor(x * k) % RES) + RES) % RES)];
  return { t, at };
}
function grow() {
  const r = seeded(77), H = new Float32Array(RES * RES), id = new Uint8Array(RES * RES), k = RES / TILE, n = Math.round(TILE / 5.0), st = TILE / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const cx = (i + 0.5 + (r() - 0.5) * 0.9) * st, cz = (j + 0.5 + (r() - 0.5) * 0.9) * st, R = 2.7 + r() * 2.0, top = 0.6 + r() * 0.4, tone = Math.floor(r() * 255), pine = r() < 0.2;
    // 나무 하나는 큰 덩어리 여럿으로 되어 있다
    const lumps = Array.from({ length: pine ? 5 : 11 }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * R * 0.78, q = R * (0.26 + r() * 0.2); return [cx + Math.cos(a) * d, cz + Math.sin(a) * d, q, top * (1 - 0.42 * (d / R) ** 2)]; });
    lumps.push([cx, cz, R * 0.55, top]);
    for (const [x, z, q, h] of lumps) {
      const i0 = Math.floor((x - q) * k), i1 = Math.ceil((x + q) * k), j0 = Math.floor((z - q) * k), j1 = Math.ceil((z + q) * k);
      for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) {
        const d = Math.hypot(u / k - x, v / k - z) / q; if (d >= 1) continue;
        const y = h - (pine ? d * 0.34 : (1 - Math.sqrt(1 - d * d)) * 0.3) - 0.06, m = ((v + RES) % RES) * RES + ((u + RES) % RES); if (y > H[m]) { H[m] = y; id[m] = pine ? tone >> 2 : 64 + ((tone * 3) >> 2); }
      }
    }
  }
  // 잎 뭉치의 잔 울퉁불퉁함
  for (let q = 0; q < 9000; q++) { const x = Math.floor(r() * RES), z = Math.floor(r() * RES), R = 2 + r() * 5, a = (r() - 0.35) * 0.09, e = Math.ceil(R); for (let v = -e; v <= e; v++) for (let u = -e; u <= e; u++) { const d = (u * u + v * v) / (R * R); if (d < 1) { const m = ((z + v + RES) % RES) * RES + ((x + u + RES) % RES); if (H[m] > 0) H[m] = clamp(H[m] + a * (1 - d), 0.02, 1); } } }
  const px = new Uint8Array(RES * RES * 4), rise = 5.5 * k * 0.5;
  for (let v = 0; v < RES; v++) for (let u = 0; u < RES; u++) {
    const m = v * RES + u, a = H[v * RES + ((u + 1) % RES)] - H[v * RES + ((u + RES - 1) % RES)], b = H[((v + 1) % RES) * RES + u] - H[((v + RES - 1) % RES) * RES + u];
    // 기울기 ±3 까지 담는다
    px[m * 4] = clamp(128 - a * rise * 42, 0, 255); px[m * 4 + 1] = clamp(128 - b * rise * 42, 0, 255); px[m * 4 + 2] = H[m] * 255; px[m * 4 + 3] = id[m];
  }
  return { H, px };
}

export interface CanopyInput {
  /** 숲 표면의 잎 색에 곱하는 값. 없으면 그대로 */
  leaf?: [number, number, number];
  /** 노선까지의 거리(m). 40m 칸으로 어림한 값 */
  distAt(x: number, z: number): number;
  /** 위성에서 잰 나무 높이(m)와 덮인 정도. 자료 밖은 null */
  tall(x: number, z: number): { h: number; f: number } | null;
  /** 위성 영상의 밝기(선형)와 색. 없으면 null */
  photo(x: number, z: number): [number, number, number] | null; /** 6~9월 영상. 들도 어두워 숲과 가르는 밝기를 낮춘다(9월: 숲 0.03~0.06, 들 0.08~0.11) */ lush?: boolean;
  blocked(x: number, z: number): boolean;
  /** 숲 면을 두지 않고 나무를 한 그루씩만 세울 자리(물가 평지). 면의 가장자리가 네모나게 잘려 보이는 것을 막는다 */
  bare?(x: number, z: number): boolean;
  /** 숲 표면을 START 보다 길 가까이에서 시작할 토막(노선 거리 s). 아니면 undefined */
  start?(s: number): number | undefined;
}

/** 산을 덮은 숲: 나무 하나하나 대신 나무 높이만큼 들어 올린 울퉁불퉁한 면 한 장으로 그린다.
 *  지도의 숲과 위성에서 잰 나무 높이가 있는 곳에만 두고, 논밭·마을·물·길은 비운다 */
export async function buildCanopy(pace: Pace, field: TerrainField, t: Tier, o: CanopyInput, only: true | [number, number, number?][]) {
  const gd = field.data.vector.grid, x0 = gd.x0 + 20, z0 = gd.z0 + 20, w = Math.floor(((gd.w - 1) * gd.cell - 40) / CELL), h = Math.floor(((gd.h - 1) * gd.cell - 40) / CELL);
  const crown = crowns(), s0 = field.data.part?.from ?? 0, mask = new Float32Array(w * h), tops = new Float32Array(w * h), tint = new Float32Array(w * h).fill(1), rock = new Float32Array(w * h);
  const more = (field.data.def.moreWoods ?? []).filter((m) => m[1] > gd.x0 && m[0] < gd.x0 + gd.w * gd.cell && m[3] > gd.z0 && m[2] < gd.z0 + gd.h * gd.cell);
  // 가장 가까운 노선 거리. route.nearest 는 멀리 찾을수록 몹시 느려(한 조각에 20초) 4m 마다의 점을 바로 훑는다
  const line = only === true ? [] : Array.from({ length: Math.floor(field.route.length / 4) + 1 }, (_, i) => field.route.at(i * 4)), far = (x: number, z: number) => { let d = (t.forestFar + 500) ** 2, s = -1; for (let i = 0; i < line.length; i++) { const e = (line[i].x - x) ** 2 + (line[i].z - z) ** 2; if (e < d) { d = e; s = i * 4; } } return s < 0 ? null : { s }; };
  // 범위를 적은 노선은 60m 칸마다 가장 가까운 노선 거리로 가른다
  const seen = new Map<number, number>(), on = (i: number, j: number) => { if (only === true) return 0; const a = i >> 3, b = j >> 3, k = b * 4096 + a; let v = seen.get(k); if (v === undefined) { const q = far(x0 + (a * 8 + 4) * CELL, z0 + (b * 8 + 4) * CELL); v = -1; if (q) for (const [f, e, keep] of only) if (q.s + s0 > f && q.s + s0 < e) v = Math.max(v, keep ?? 0); seen.set(k, v); } return v; };
  // 철길까지의 거리(m, 40 까지만). 선로 위는 비우고 둘레의 숲은 낮춰 전주와 열차가 묻히지 않게 한다
  const rail = new Float32Array(w * h).fill(40);
  for (const q of field.data.vector.rails) if (!q.t && !q.platform) for (let e = 2; e < q.p.length; e += 2) {
    if (pace.due) await pace.rest();
    const [ax, az, bx, bz] = q.p.slice(e - 2, e + 2), L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, lo = (a: number, b: number, o0: number) => Math.max(0, Math.floor((Math.min(a, b) - 40 - o0) / CELL)), hi = (a: number, b: number, o0: number, m: number) => Math.min(m - 1, Math.ceil((Math.max(a, b) + 40 - o0) / CELL));
    for (let j = lo(az, bz, z0); j <= hi(az, bz, z0, h); j++) for (let i = lo(ax, bx, x0); i <= hi(ax, bx, x0, w); i++) { const x = x0 + i * CELL, z = z0 + j * CELL, u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2, 0, 1), k = j * w + i; rail[k] = Math.min(rail[k], Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z)); }
  }
  for (let j = 0; j < h; j++) { pace.part(j / h, 0, 0.15); if (pace.due) await pace.rest(); for (let i = 0; i < w; i++) {
    const x = x0 + i * CELL, z = z0 + j * CELL, k = j * w + i, d = o.distAt(x, z); if (d > t.forestFar + 400) continue; const own = on(i, j); if (own < 0) continue;
    const c = field.cover(x, z); if (c === COVER.water || field.shore(x, z) < 3) continue;
    const q = o.tall(x, z), wood = c === COVER.forest || c === COVER.pine, p = o.photo(x, z), l = p ? ((p[0] + p[1] + p[2]) / 3) * (o.lush ? 1.54 : 1) : 0.07;
    const hill = () => { const a = field.natural(x + 30, z) - field.natural(x - 30, z), b = field.natural(x, z + 30) - field.natural(x, z - 30); return smoothstep(0.12, 0.24, Math.hypot(a, b) / 60) * smoothstep(0.16, 0.1, l); };
    let v = 0, y = 10.5;
    if (q) { v = q.h > 3.5 ? q.f : 0; if (v) y = q.h; }
    // 높이 자료가 통째로 빈 비탈이 있다(산그늘). 지도가 숲이고 위성 영상이 밝은 맨땅이 아니면 숲으로 본다
    if (wood && !q) v = 1;
    else if (wood && v < 0.5 && l < 0.13) v = Math.max(v, smoothstep(0.13, 0.1, l));
    else if (q) { if (v < 0.5 && c === COVER.open && d > 120 && l < 0.09) v = Math.max(v, hill()); }
    // 지도에 숲이라고 적지 않은 산: 높이 자료가 없는 먼 곳만, 가파르고 위성 영상이 어두운 갈색인 땅을 숲으로 본다
    else if (c === COVER.open && d > 500) v = hill();
    // 길을 내느라 깎은 가까운 급비탈: 빈 채로 두면 숲이 찢어진 것처럼 보인다. 낮은 덤불로 잇는다
    if (v < 0.6 && (d < 130 || (d < 400 && l < 0.16)) && c !== COVER.farm && c !== COVER.urban && Math.hypot(field.height(x + 4, z) - field.height(x - 4, z), field.height(x, z + 4) - field.height(x, z - 4)) > 4.4) { v = 1; y = 4; }
    // 위성 영상이 밝은 급비탈(드러난 바위): 성긴 숲으로 덮고 그 사이로 바위를 비친다
    if (d < 1800 && l > 0.12 && c !== COVER.farm && c !== COVER.urban && Math.hypot(field.height(x + 6, z) - field.height(x - 6, z), field.height(x, z + 6) - field.height(x, z - 6)) > 5) { if (v < 0.6) { v = 1; y = 4.5; } rock[k] = own > 0 ? 0 : 1; }
    // 건너편 물가의 띠: 버드나무와 떨기나무가 드문드문 이어진다
    if (v < 0.2 && d > 90 && c !== COVER.urban && field.shore(x, z) < 30 && Math.sin(x * 0.041 + Math.sin(z * 0.033) * 1.7) * Math.cos(z * 0.037 + Math.sin(x * 0.029)) > -0.12) { v = 1; y = 4.5; }
    if (v < 0.6 && more.some((m) => x > m[0] && x < m[1] && z > m[2] && z < m[3])) { v = 1; y = Math.max(y, 10); }
    if (v > 0.2 && d < 700 && o.blocked(x, z)) v = 0;
    if (rail[k] < 7 || (v && o.bare?.(x, z))) v = 0;
    mask[k] = v;
    // 나무를 남기는 구간의 덮개는 나무 밑의 덤불층이다: 가까이는 3m, 멀어질수록 나무 키까지 오른다
    if (own > 0) { const e = smoothstep(200, 1100, d); y = Math.min(y, 3) * (1 - e) + (q && q.h <= 3.5 ? Math.min(y, 4) : y) * e; }
    tops[k] = y * (0.3 + 0.7 * smoothstep(8, 32, rail[k]));
    if (p) tint[k] = clamp(Math.pow(l / 0.07, 0.4), 0.72, 1.22);
  } }
  // 숲속의 작은 빈칸은 메우고 가장자리는 둥글린다
  const blur = (a: Float32Array) => { const b = new Float32Array(a.length); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; b[k] = a[k] * 0.28 + (a[k - 1] + a[k + 1] + a[k - w] + a[k + w]) * 0.12 + (a[k - w - 1] + a[k - w + 1] + a[k + w - 1] + a[k + w + 1]) * 0.06; } return b; };
  const soft = blur(mask), ht = blur(blur(tops.map((v, i) => (mask[i] > 0.3 ? v : 7)))), tn = blur(tint), rk = blur(rock);
  const read = (a: Float32Array, x: number, z: number) => { const fx = clamp((x - x0) / CELL, 0, w - 1.001), fz = clamp((z - z0) / CELL, 0, h - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v; };
  const loose = (field.data.def.looseWoods ?? []).filter(([a, b]) => b > s0 && a < s0 + field.route.length);
  /** 터널 어귀처럼 숲 면을 비울 자리(그 물음이 있는 땅에서만) */
  const gate = (field as { gate?: (x: number, z: number, wide: boolean) => boolean }).gate?.bind(field);
  // 터널 입구 둘레는 비운다: 면의 칸이 낮은 길과 높은 산을 바로 이어 입구를 막는다. 칸의 대각선(휴대폰 단계 16m)보다 넓게 둔다
  const mouths = field instanceof NamhangangField ? field.mouths() : [], open = (x: number, z: number) => { let v = 1; for (const m of mouths) v = Math.min(v, smoothstep(17, 27, Math.hypot(m.x - x, m.z - z))); return v; };
  const near = (x: number, z: number) => { if (gate?.(x, z, true)) return 0; const d = o.distAt(x, z), v = mouths.length ? open(x, z) : 1; return v > 0 ? v * apart(x, z, d) : 0; };
  const apart = (x: number, z: number, d: number) => { if (loose.length && d < 200) { const q = field.route.nearest(x, z, 150); if (q && loose.some(([a, b]) => q.s + s0 > a && q.s + s0 < b)) return smoothstep(130, 148, q.d); } if (d > START + 60) return 1; const q = field.route.nearest(x, z, START + 24); if (!q) return 1; const a = o.start?.(q.s) ?? START; return smoothstep(a, a + 14, q.d); };
  /** 숲 가장자리를 네모 칸이 아니라 나무 갓처럼 들쭉날쭉하게 할 땅: 길과 물가에서 비우는 정도(0~1)를 돌려주는 물음이 있는 곳만 */
  const thin = (field as { thin?: (x: number, z: number) => number }).thin;
  const ragged = (x0: number, z0: number) => {
    const x = x0 + Math.sin(x0 * 0.31 + Math.sin(z0 * 0.17) * 1.9) * 5 + Math.sin(z0 * 0.093 + 1) * 4, z = z0 + Math.cos(z0 * 0.27 + Math.sin(x0 * 0.19) * 2.1) * 5 + Math.cos(x0 * 0.101) * 4, m = read(soft, x, z), v = (m * 2 + read(soft, x - 7, z - 4) + read(soft, x + 7, z + 4) + read(soft, x - 4, z + 7) + read(soft, x + 4, z - 7)) / 6;
    return v > 0.02 && v < 0.98 ? v + Math.sin(x0 * 0.63 + z0 * 0.31) * Math.cos(z0 * 0.57 - x0 * 0.23) * 0.16 : v;
  };
  /** 숲 표면이 덮은 정도(0~1) */
  const cover = (x: number, z: number) => { const v = smoothstep(0.3, 0.58, thin ? ragged(x, z) : read(soft, x, z)); return v > 0 ? v * near(x, z) * (thin ? thin(x, z) : 1) : 0; };

  const material = canopyMaterial(crown.t, !!field.data.def.soft, o.leaf, !!thin), group = new THREE.Group(), low = t.name === 'low' ? 1.5 : 1;
  const gx1 = x0 + (w - 1) * CELL, gz1 = z0 + (h - 1) * CELL; let count = 0;
  // 가까운 곳은 480m, 먼 곳은 960m 덩어리
  const blocks: [number, number, number][] = [], away = (x: number, z: number, b: number) => Math.max(0, o.distAt(x + b / 2, z + b / 2) - b * 0.7);
  for (let z = Math.floor(z0 / 960) * 960; z < gz1; z += 960) for (let x = Math.floor(x0 / 960) * 960; x < gx1; x += 960) if (low > 1 || away(x, z, 960) > 500) blocks.push([x, z, 960]); else for (const [a, b] of [[0, 0], [480, 0], [0, 480], [480, 480]]) blocks.push([x + a, z + b, 480]);
  for (const [bx, bz, BIG] of blocks) {
    const d = away(bx, bz, BIG); if (d > t.forestFar) continue;
    const n = Math.round(BIG / ((d < 260 ? 7.5 : d < 600 ? 12 : d < 1500 ? 20 : 34) * low)), st = BIG / n, N = n + 3, C = new Float32Array(N * N), Y = new Float32Array(N * N), G = new Float32Array(N * N); let any = false;
    for (let j = 0; j < N; j++) { if (pace.due) await pace.rest(); for (let i = 0; i < N; i++) { const x = bx + (i - 1) * st, z = bz + (j - 1) * st, k = j * N + i; if (x < x0 || z < z0 || x > gx1 || z > gz1) continue; const c = cover(x, z); C[k] = c; if (c > 0) any = true; } }
    if (!any) continue;
    for (let j = 0; j < N; j++) { if (pace.due) await pace.rest(); for (let i = 0; i < N; i++) { const x = bx + (i - 1) * st, z = bz + (j - 1) * st, k = j * N + i; G[k] = field.height(x, z); Y[k] = G[k] + (C[k] > 0 ? Math.sqrt(C[k]) * read(ht, x, z) : -1.5); if (field.pass) Y[k] = Math.min(Y[k], field.pass.lid(x, z) - 2); } }
    const M = n + 1, pos: number[] = [], nor: number[] = [], tin: number[] = [], idx: number[] = [], at = new Int32Array(M * M).fill(-1);
    const point = (i: number, j: number, drop = 0) => {
      const k = (j + 1) * N + i + 1, x = bx + i * st, z = bz + j * st, a = Y[k - 1] - Y[k + 1], b = Y[k - N] - Y[k + N], l = Math.hypot(a, 2 * st, b), top = C[k] > 0 ? read(ht, x, z) : 0;
      // 나무마다 솟고 꺼진 만큼 면도 오르내린다. 그림(TILE)과 같은 높이라 봉우리가 맞는다
      const y = Y[k] + (C[k] > 0 ? (crown.at(x, z) - 0.62) * Math.min(9, top * 0.75) * C[k] : 0) - drop;
      pos.push(x, y, z); nor.push(a / l, (2 * st) / l, b / l); tin.push(read(tn, x, z), clamp((y + drop - G[k]) / Math.max(4, top), 0, 1), read(rk, x, z), thin ? C[k] : 0); return pos.length / 3 - 1;
    };
    const v = (i: number, j: number) => { const q = j * M + i; return at[q] < 0 ? (at[q] = point(i, j)) : at[q]; }, c = (i: number, j: number) => C[(j + 1) * N + i + 1];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (!(c(i, j) > 0 || c(i + 1, j) > 0 || c(i, j + 1) > 0 || c(i + 1, j + 1) > 0)) continue;
      const a = v(i, j), b = v(i + 1, j), e = v(i, j + 1), f = v(i + 1, j + 1); if ((i + j) & 1) idx.push(a, e, b, b, e, f); else idx.push(a, e, f, a, f, b);
      // 옆 덩어리와 칸 크기가 달라 생기는 틈을 가리는 치마
      const skirt = (p: number, q: number, i0: number, j0: number, i1: number, j1: number) => { const u = point(i0, j0, 7), w_ = point(i1, j1, 7); idx.push(p, u, q, q, u, w_); };
      if (i === 0) skirt(a, e, i, j, i, j + 1); if (j === 0) skirt(b, a, i + 1, j, i, j); if (i === n - 1) skirt(f, b, i + 1, j + 1, i + 1, j); if (j === n - 1) skirt(e, f, i, j + 1, i + 1, j + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor.map((q) => Math.round(q * 127))), 3, true)); g.setAttribute('shade', new THREE.BufferAttribute(new Uint8Array(tin.map((q) => clamp(Math.round(q * 160), 0, 255))), 4, true)); g.setIndex(idx); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material); mesh.matrixAutoUpdate = false; mesh.layers.enable(1); mesh.renderOrder = 3; /* 바퀴가 닿는 바닥을 모을 때 빠진다 */ group.add(mesh); count += idx.length / 3;
  }
  /** 숲인지(길과 가까운 곳도 포함) */
  const wooded = (x: number, z: number) => read(soft, x, z) > 0.5;
  /** 숲 표면에 가리거나 깊은 물속이라 보이지 않는 땅의 삼각형을 뺀다 */
  const trim = async (ground: THREE.Group) => {
    for (const m of ground.children as THREE.Mesh[]) {
      const g = m.geometry, p = g?.attributes.position, ix = g?.index; if (!p || !ix || m.renderOrder !== 3) continue; await pace.rest();
      const hid = new Uint8Array(p.count); let any = false;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if ((p.getY(i) < field.water - 1.2 && field.shore(x, z) < -12) || (o.distAt(x, z) > START + 22 && cover(x, z) > 0.999)) { hid[i] = 1; any = true; } }
      if (!any) continue;
      const a = ix.array, keep: number[] = [];
      for (let i = 0; i < a.length; i += 3) if (!(hid[a[i]] && hid[a[i + 1]] && hid[a[i + 2]])) keep.push(a[i], a[i + 1], a[i + 2]);
      g.setIndex(keep); m.visible = keep.length > 0;
    }
  };
  /** 숲 면 위에 남길 나무의 몫. 적지 않은 곳은 0 */
  const keep = (x: number, z: number) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= w || j >= h ? 0 : Math.max(0, on(i, j)); };
  /** 숲 면이 땅에서 솟은 높이(m). 면이 없으면 0 */
  const rise = (x: number, z: number) => { const c = cover(x, z); const y = c > 0 ? Math.sqrt(c) * read(ht, x, z) : 0; return y && field.pass ? Math.max(0, Math.min(y, field.pass.lid(x, z) - 2 - field.height(x, z))) : y; };
  /** 철길에 너무 가까운 자리 */
  const track = (x: number, z: number) => read(rail, x, z) < 13;
  return { group, cover, wooded, track, trim, keep, rise, count };
}

/** clear 는 땅과 같은 보통 대기 원근을 쓴다(남한강: 덮개가 없는 땅이 함께 보여 안개가 다르면 얼룩진다) */
function canopyMaterial(map: THREE.Texture, clear: boolean, leaf: [number, number, number] = [1, 1, 1], ragged = false) {
  return new THREE.ShaderMaterial({
    fog: false, side: THREE.DoubleSide,
    uniforms: { uHaze: AIR_HAZE, uC: { value: map }, uLeaf: { value: new THREE.Vector3(...leaf) }, uSun: { value: SUN_DIR }, uSunC: { value: new THREE.Color().copy(SUN_COLOR).multiplyScalar(SUN_POWER) } },
    vertexShader: /* glsl */ `
      attribute vec4 shade; varying vec3 vP; varying vec3 vN; varying vec4 vS;
      void main(){ vP = position; vN = normal; vS = shade * 255.0 / 160.0; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uC; uniform vec3 uSun, uSunC, uLeaf; varying vec3 vP; varying vec3 vN; varying vec4 vS;
      ${AMBIENT_GLSL} uniform float uHaze; ${AIR_GLSL} ${MIST_GLSL}
      void main(){
        vec3 ray = vP - cameraPosition; float dist = length(ray);
        float away = smoothstep(120.0, 700.0, dist); vec3 N = normalize(vN); float side = smoothstep(0.72, 0.45, N.y); vec2 up = abs(N.x) > abs(N.z) ? vP.zy : vP.xy;
        vec4 a = texture2D(uC, vP.xz / ${TILE.toFixed(1)}), big = texture2D(uC, vec2(0.8 * vP.x - 0.6 * vP.z, 0.6 * vP.x + 0.8 * vP.z) / ${(TILE * 6.3).toFixed(1)});
        // 가파른 벽과 숲 가장자리는 옆에서 비춘 그림을 쓴다
        if (side > 0.01) a = mix(a, texture2D(uC, up / ${TILE.toFixed(1)}), side);
${ragged ? '        // 가장자리(덮은 정도가 낮은 곳)는 나무 갓 꼴로 도려낸다\n        if (vS.w < 0.22 + 0.5 * smoothstep(0.85, 0.2, a.z)) discard;' : ''}
        // 가까이서 보이는 잔가지와 잎 뭉치
        vec4 fine = texture2D(uC, mix(vec2(0.6 * vP.x + 0.8 * vP.z, 0.6 * vP.z - 0.8 * vP.x), up, step(0.5, side)) / ${(TILE / 5.7).toFixed(2)}); float close = 1.0 - smoothstep(90.0, 420.0, dist);
        vec2 sl = (a.xy * 255.0 - 128.0) / 42.0 * mix(0.62, 0.32, away) + (fine.xy * 255.0 - 128.0) / 42.0 * 0.5 * close + (big.xy * 255.0 - 128.0) / 42.0 * 0.12;
        vec3 n = normalize(N + mix(vec3(sl.x, 0.0, sl.y), abs(N.x) > abs(N.z) ? vec3(0.0, sl.y, sl.x) : vec3(sl.x, sl.y, 0.0), side));
        // 나무 사이의 틈과 숲 가장자리 아래쪽은 어둡다
        float ao = smoothstep(0.05, 0.8, a.z) * mix(0.35, 1.0, smoothstep(0.1, 0.75, vS.y)); ao = mix(ao, 0.3 + 0.62 * ao, away);
        ao *= mix(1.0, 0.45 + 0.75 * smoothstep(0.1, 0.9, fine.z), close * 0.9);
        vec3 leaf = mix(vec3(0.066, 0.080, 0.032), vec3(0.108, 0.128, 0.046), smoothstep(0.1, 0.95, a.w)); leaf *= uLeaf * vS.x * (0.8 + 0.4 * big.w);
        // 드러난 바위: 큰 얼룩 가운데만, 결은 나무 그림을 눌러 쓴다
        if (vS.z > 0.05) { vec4 q_ = texture2D(uC, up / vec2(170.0, 120.0)); float r_ = vS.z * smoothstep(0.60, 0.80, q_.w * 0.75 + a.w * 0.35) * smoothstep(0.75, 0.35, a.z * 0.7 + 0.1); leaf = mix(leaf, vec3(0.30, 0.265, 0.21) * (0.55 + 0.6 * fine.z), r_ * 0.85); ao = mix(ao, 0.8, r_ * 0.7); n = normalize(mix(n, N, r_ * 0.5)); }
        vec3 V = ray / dist; float nl = dot(n, uSun);
        vec3 light = uSunC * (max(nl, 0.0) * mix(0.45, 1.0, ao) + (max(-nl, 0.0) * 0.22 + pow(max(dot(V, uSun), 0.0), 4.0) * 0.4) * ao) + skyIrradiance(n) * mix(0.45, 1.0, ao);
        gl_FragColor = vec4(${clear ? 'aerial' : 'mist'}(leaf * light * 0.31831, ray), 1.0);
      }`,
  });
}
