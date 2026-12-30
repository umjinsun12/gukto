import { getFile } from '../core/at';
import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { rng } from '../core/math';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 한강 길에서 스카이라인으로 보이는 아파트와 업무 건물. 바닥꼴과 층수는 지도, 벽의 생김새는 참고 자료를 따른다(scripts/assets/blocks_hangang.py).
 *  벽은 그림 한 장을 층과 칸마다 되풀이하고, 복도식의 난간 띠와 계단탑처럼 윤곽이 서는 것만 입체로 만든다 */
interface Block { i: number; p: number[]; h: number; n: number; t: Look; c: [string, string]; e: string; s: number; m?: [number[], number, number, number][]; /** 꼭짓점마다 다른 꼭대기 높이 */ y?: number[]; /** 땅을 낮출 m: 고도 자료가 지붕까지 재어 부푼 단지 */ d?: number }
type Look = 'cor' | 'sta' | 'tow' | 'res' | 'glass' | 'dark' | 'ofc' | 'lg' | 'gold' | 'gls' | 'slot';
type Wall = Look | 'back' | 'end' | 'plain';
/** 그림 한 장: 가로 4칸, 세로 4층. 한 칸의 너비(m) */
const BAY: Record<Wall, number> = { cor: 3.4, sta: 3.3, back: 3.4, end: 4.2, plain: 6, tow: 3.2, res: 3, glass: 3.2, dark: 3.4, ofc: 3.6, lg: 2.7, gold: 2, gls: 3.6, slot: 3.4 };
const GLOSS: Partial<Record<Wall, number>> = { glass: 0.35, dark: 0.3, lg: 0.45, gold: 0.38, res: 0.55 };

/** 흰 바탕에 어두운 것만 그린다. 벽 색은 꼭짓점 색으로 곱한다 */
const paint = (w: Wall) => canvasTexture(1024, 1024, (g) => {
  const r = rng(w.length * 97 + w.charCodeAt(0) * 13), R = (c: string, x: number, y: number, a: number, b: number) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, pick = (...c: string[]) => c[Math.floor(r() * c.length)];
  R('#fff', 0, 0, 1024, 1024);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 256, y = j * 256; // 위가 윗층
    if (w === 'cor') { // 안으로 들어간 어두운 복도에 현관문과 부엌 창
      R('#5b5a57', x, y, 256, 138); R('#3f3f3e', x, y, 256, 34); R('#6d6a65', x + 26, y + 44, 62, 94); R('#35393c', x + 128, y + 48, 92, 56); R('#8b8982', x + 172, y + 48, 5, 56); R('#d9d9d6', x, y + 138, 256, 118); R('#b9b8b3', x, y + 138, 256, 7); R('#aeada8', x, y + 248, 256, 8);
    } else if (w === 'sta') { // 작은 창 둘과 넓은 창, 넷째 칸은 계단실의 세로 유리
      if (i === 3) { R('#8fa3b0', x + 62, y, 132, 256); R('#b9c6cd', x + 62, y + 96, 132, 60); R('#e8e8e6', x + 124, y, 8, 256); R('#e4e4e2', x + 62, y + 196, 132, 26); }
      else { const a = i === 1 ? 168 : 104; R('#d3d1cc', x + 128 - a / 2 - 7, y + 63, a + 14, 104); R(pick('#4a535a', '#525b61', '#3f474d'), x + 128 - a / 2, y + 70, a, 90); R('#d5d5d2', x + 125, y + 70, 6, 90); if (r() < 0.4) R('rgba(215,214,206,.5)', x + 128 - a / 2, y + 70, a / 2 - 4, 90); R('#c4c2bd', x + 128 - a / 2 - 10, y + 164, a + 20, 8); }
      R('rgba(0,0,0,.08)', x, y + 250, 256, 6);
    } else if (w === 'back') { // 발코니 새시
      R(pick('#5a666e', '#667279', '#535e66'), x + 10, y + 40, 236, 112); R('#dcdcd9', x + 86, y + 40, 6, 112); R('#dcdcd9', x + 164, y + 40, 6, 112); R('rgba(205,208,206,.45)', x + 10 + Math.floor(r() * 3) * 78, y + 40, 74, 112); R('#cfcdc8', x, y + 238, 256, 18); if (i % 2) R('#d9d7d2', x + 248, y, 8, 256);
    } else if (w === 'gls') { // 흰 벽 두 칸과 층마다 이어진 넓은 유리 두 칸
      if (i === 1 || i === 2) { R(pick('#64777a', '#708386', '#5a6d71'), x, y + 14, 256, 214); R('rgba(226,236,236,.3)', x, y + 14, 256, 60); R('#dfe3e1', x + 82, y, 7, 256); R('#dfe3e1', x + 168, y, 7, 256); R('#e9ebe9', x, y + 228, 256, 28); if (r() < 0.3) R('rgba(222,224,216,.45)', x + 89, y + 74, 79, 154); }
      else { R('#5f6a6d', x + 74, y + 84, 108, 72); R('#e2e4e2', x + 126, y + 84, 5, 72); R('rgba(0,0,0,.05)', x, y + 250, 256, 6); }
    } else if (w === 'slot') { // 발코니 새시 두 칸마다 안으로 깊이 들어간 어두운 세로 홈
      R(pick('#525d65', '#5c676f', '#4a555d'), x + 6, y + 36, 244, 124); R('#cfd0d0', x + 84, y + 36, 5, 124); R('#cfd0d0', x + 166, y + 36, 5, 124); R('rgba(200,205,206,.35)', x + 6 + Math.floor(r() * 3) * 80, y + 36, 76, 124); R('#c6c6c6', x, y + 236, 256, 20);
      if (i % 2 === 0) { R('#2f353b', x, y, 78, 256); R('#565d63', x + 78, y, 12, 256); }
    } else if (w === 'end') { R('rgba(0,0,0,.045)', x, y + 250, 256, 6); if (i === 1) { R('#59636a', x + 90, y + 84, 70, 66); R('#dadad6', x + 123, y + 84, 5, 66); } }
    else if (w === 'plain') R('rgba(0,0,0,.05)', x, y + 251, 256, 5);
    else if (w === 'tow') { // 가로로 넓은 푸른 창과 작은 창이 세로줄로 선다
      if (i % 4 === 3) R('#9aa9b3', x + 96, y + 78, 64, 92); else { R(pick('#5f7484', '#6b8191', '#586c7b'), x + 24, y + 62, 208, 126); R('#cbd2d5', x + 126, y + 62, 5, 126); R('rgba(230,236,240,.28)', x + 24, y + 62, 208, 40); }
      R('rgba(0,0,0,.09)', x, y + 246, 256, 10);
    } else if (w === 'res') { // 유리가 많은 고층: 층 띠와 세로 기둥 사이가 모두 유리
      R(pick('#62798a', '#6d8596', '#587082', '#748b9a'), x + (i % 2 ? 0 : 26), y + 26, i % 2 ? 230 : 230, 188); R('rgba(225,235,242,.3)', x + 26, y + 26, 204, 50); R('#d3dade', x + 126, y + 26, 5, 188); R('rgba(0,0,0,.1)', x, y + 240, 256, 16);
    } else if (w === 'glass') { R(pick('#8b9aa5', '#95a4ae', '#82929e'), x + 9, y + 12, 238, 232); R('rgba(60,72,82,.55)', x + 9, y + 60, 238, 126); }
    else if (w === 'dark') { R(pick('#6d7b88', '#77858f', '#64727f'), x + 4, y + 4, 248, 248); R('#474f57', x + 4, y + 176, 248, 72); }
    else if (w === 'ofc') { R('#555f68', x, y + 58, 256, 112); R('#8d959a', x + 124, y + 58, 7, 112); R('rgba(200,206,208,.4)', x + 8 + (r() < 0.5 ? 0 : 124), y + 58, 112, 112); R('rgba(0,0,0,.1)', x, y + 170, 256, 6); }
    else if (w === 'lg') { R(pick('#66727c', '#6d7983', '#5f6b75'), x + 40, y + 46, 176, 152); R('#aeb7bd', x + 125, y + 46, 5, 152); R('rgba(255,255,255,.5)', x, y + 246, 256, 5); }
    else { R(pick('#f1efe9', '#fbf9f4', '#e7e4dc', '#f6f1e6'), x, y, 256, 256); R('#8f8577', x, y, 256, 7); R('#a0968a', x, y, 5, 256); R('rgba(110,96,78,.28)', x, y + 150, 256, 102); }
  }
}, true);
const mats = new Map<Wall, THREE.Material>();
const mat = (w: Wall) => { let m = mats.get(w); if (!m) mats.set(w, m = weathered(new THREE.MeshStandardMaterial({ map: paint(w), vertexColors: true, roughness: GLOSS[w] ?? 0.88, metalness: 0 }), GLOSS[w] ? 0.12 : 0.4)); return m; };

let data: Promise<Block[]> | null = null;
export const loadBlocks = (base: string) => (data ??= getFile(`${base}models/hangang-blocks.json`).then((r) => { if (!r.ok) throw new Error(`건물 자료를 받지 못함: ${r.status}`); return r.json() as Promise<Block[]>; }).catch((e) => { data = null; throw e; }));

/** 멀리서도 보이는 건물(SKYLINE) 가운데 이 파일이 자세히 그리는 것의 노선 거리. 이 조각에서 그리면 먼 모습은 빼야 겹치지 않는다 */
const DETAILED: Record<string, number> = { '63빌딩': 16422, 'LG트윈타워 동': 15087, 'LG트윈타워 서': 14745 };
const within = (field: TerrainField, s: number) => { const off = field.data.part?.from ?? 0; return s > off - 150 && s < off + field.route.length + 150; };
export const drawnInDetail = (field: TerrainField, name: string) => name in DETAILED && within(field, DETAILED[name]);

export async function buildBlocks(field: TerrainField, base: string, keep: Set<unknown>) {
  const group = new THREE.Group(), len = field.route.length; group.name = 'hangang-blocks';
  const list = (await loadBlocks(base)).filter((b) => within(field, b.s)); if (!list.length) return group;
  // 넓은 좌표에서 떨리지 않게 조각 한가운데를 원점으로 삼는다
  const mid = field.route.at(len / 2), cells = new Map<Wall, { pos: number[]; nor: number[]; uv: number[]; col: number[] }>(), tone = new THREE.Color();
  const cell = (w: Wall) => { let c = cells.get(w); if (!c) cells.set(w, c = { pos: [], nor: [], uv: [], col: [] }); return c; };
  type V = [number, number, number];
  /** 네 점은 바깥에서 볼 때 왼쪽 아래, 오른쪽 아래, 오른쪽 위, 왼쪽 위 */
  const quad = (w: Wall, c: string, k: number, a: V, b: V, d: V, e: V, uv: number[]) => {
    const q = cell(w), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; tone.set(c).multiplyScalar(k);
    for (const i of [0, 1, 2, 0, 2, 3]) { const p = [a, b, d, e][i]; q.pos.push(p[0] - mid.x, p[1], p[2] - mid.z); q.nor.push(n[0] / l, n[1] / l, n[2] / l); q.uv.push(uv[i * 2], uv[i * 2 + 1]); q.col.push(tone.r, tone.g, tone.b); }
  };
  /** 지붕. 기운 면은 벽과 같은 그림으로 덮는다(63빌딩의 두 날개) */
  const lid = (p: number[], ys: number[], c: string, k: number, w: Wall = 'plain') => {
    const q = cell(w), pts: THREE.Vector2[] = []; for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(p[i], p[i + 1])); tone.set(c).multiplyScalar(k);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) { const [a, b, d] = t.map((i) => pts[i]), up = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0; const o = up ? t : [t[0], t[2], t[1]], P = o.map((i) => new THREE.Vector3(pts[i].x, ys[i], pts[i].y)), nm = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(), hl = Math.hypot(nm.x, nm.z), slant = w !== 'plain' && hl > 0.05;
      for (const i of o) { q.pos.push(pts[i].x - mid.x, ys[i], pts[i].y - mid.z); q.nor.push(nm.x, nm.y, nm.z); if (slant) q.uv.push(((pts[i].x - pts[0].x) * nm.z - (pts[i].y - pts[0].y) * nm.x) / hl / BAY[w] / 4, (ys[i] - ys[0]) / 16); else q.uv.push(0.1, 0.1); q.col.push(tone.r, tone.g, tone.b); } }
  };
  /** 바닥 네모를 세운 벽. ks 는 변마다 그림 */
  const prism = (p: number[], y0: number, tops: number[], floors: number, zero: number, ks: Wall[], c: string, roof = true) => {
    const n = p.length / 2, h = Math.max(...tops) - zero;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, w = ks[i], x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[j * 2], z1 = p[j * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
      const u = w === 'plain' ? L / BAY[w] : Math.max(1, Math.round(L / BAY[w])), v = (y: number) => ((y - zero) / h) * floors / 4;
      quad(w, c, 1, [x1, y0, z1], [x0, y0, z0], [x0, tops[i], z0], [x1, tops[j], z1], [u / 4, v(y0), 0, v(y0), 0, v(tops[i]), u / 4, v(tops[j])]);
    }
    if (roof) { const bent = Math.max(...tops) - Math.min(...tops) > 1; lid(p, tops, bent ? c : '#8d8b86', 1, bent ? ks[0] : 'plain'); }
  };
  for (const b of list) {
    const n = b.p.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += b.p[i * 2] / n; z += b.p[i * 2 + 1] / n; }
    const g = field.height(x, z) - (b.d ?? 0), top = g + b.h, low = g - 6, t = b.t, tall = b.h / b.n;
    const ks: Wall[] = [...b.e].map((k) => (t === 'cor' || t === 'sta' || t === 'gls' || t === 'slot' ? (k === '0' ? 'end' : k === '1' || t === 'gls' || t === 'slot' ? t : 'back') : t));
    const tops = b.y ? b.y.map((v) => g + v) : Array<number>(n).fill(top);
    prism(b.p, low, tops, b.n, g, ks, b.c[0]);
    // 옥상 난간
    if (!b.y && t !== 'gold') { const p = b.p; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); if (L < 2) continue; const nx = (p[j * 2 + 1] - p[i * 2 + 1]) / L * 0.25, nz = -(p[j * 2] - p[i * 2]) / L * 0.25; quad('plain', b.c[0], 1.02, [p[j * 2] + nx, top - 0.5, p[j * 2 + 1] + nz], [p[i * 2] + nx, top - 0.5, p[i * 2 + 1] + nz], [p[i * 2] + nx, top + 1, p[i * 2 + 1] + nz], [p[j * 2] + nx, top + 1, p[j * 2 + 1] + nz], [L / 24, 0.02, 0, 0.02, 0, 0.03, L / 24, 0.03]); } }
    // 풍납동의 살구색: 흰 벽 칸에 몇 층씩만 붙은 조각
    if (t === 'gls') { const r = rng(b.i % 9973); for (let i = 0; i < n; i++) {
      if (ks[i] !== 'gls') continue; const j = (i + 1) % n, x0 = b.p[i * 2], z0 = b.p[i * 2 + 1], x1 = b.p[j * 2], z1 = b.p[j * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0), u = Math.max(1, Math.round(L / BAY.gls)); if (L < 9) continue; const nx = (z1 - z0) / L * 0.06, nz = -(x1 - x0) / L * 0.06;
      for (let q = 3; q < u; q += 4) if (r() < 0.75) { const f = 1 + Math.floor((0.35 + r() * 0.5) * b.n), y0 = g + f * tall, y1 = g + Math.min(b.n, f + 2 + Math.floor(r() * 2)) * tall, a0 = (q + 0.12) / u, a1 = Math.min(1, (q + 0.88) / u), X = (a: number) => x0 + (x1 - x0) * a + nx, Z = (a: number) => z0 + (z1 - z0) * a + nz; quad('plain', r() < 0.5 ? '#d2a283' : '#c98f79', 1, [X(a1), y0, Z(a1)], [X(a0), y0, Z(a0)], [X(a0), y1, Z(a0)], [X(a1), y1, Z(a1)], [0.1, 0.1, 0.02, 0.1, 0.02, 0.2, 0.1, 0.2]); }
    } }
    // 복도 난간 띠: 벽에서 1.3m 나와 그늘을 만든다
    if (t === 'cor') for (let i = 0; i < n; i++) {
      if (ks[i] !== 'cor') continue; const j = (i + 1) % n, x0 = b.p[i * 2], z0 = b.p[i * 2 + 1], x1 = b.p[j * 2], z1 = b.p[j * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 9) continue; const nx = (z1 - z0) / L * 1.3, nz = -(x1 - x0) / L * 1.3, uv = [L / 24, 0.02, 0, 0.02, 0, 0.1, L / 24, 0.1];
      for (let f = 0; f <= b.n; f++) { const y = g + f * tall - 0.25, h = f === b.n ? 0.6 : 1.45; quad('plain', b.c[0], 1, [x1 + nx, y, z1 + nz], [x0 + nx, y, z0 + nz], [x0 + nx, y + h, z0 + nz], [x1 + nx, y + h, z1 + nz], uv); quad('plain', b.c[0], 0.55, [x1, y, z1], [x0, y, z0], [x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], uv); if (f === b.n) quad('plain', b.c[0], 0.95, [x1 + nx, y + h, z1 + nz], [x0 + nx, y + h, z0 + nz], [x0, y + h, z0], [x1, y + h, z1], uv); }
      for (let q = 0; q <= Math.round(L / 6.8); q++) { const a = Math.min(1, (q * 6.8) / L), px = x0 + (x1 - x0) * a, pz = z0 + (z1 - z0) * a, wx = (x1 - x0) / L * 0.14, wz = (z1 - z0) / L * 0.14, k = 0.98; quad('plain', b.c[0], 0.92, [px + wx + nx * k, low, pz + wz + nz * k], [px - wx + nx * k, low, pz - wz + nz * k], [px - wx + nx * k, top, pz - wz + nz * k], [px + wx + nx * k, top, pz + wz + nz * k], [0.02, 0.02, 0, 0.02, 0, 0.1, 0.02, 0.1]); }
    }
    for (const [p, y0, y1] of b.m ?? []) { const q = y0 ? g + y0 : low, k = p.length / 2, w: Wall = t === 'cor' || t === 'sta' || t === 'gls' ? 'end' : 'plain'; prism(p, q, Array(k).fill(g + y1), Math.max(1, Math.round(y1 / tall)), g, Array(k).fill(y0 ? 'plain' : w), b.c[1]); }
  }
  for (const [w, c] of cells) {
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 3));
    const m = mat(w); keep.add(m); const t = (m as THREE.MeshStandardMaterial).map; if (t) keep.add(t); const o = new THREE.Mesh(q, m); o.name = `blocks-${w}`; o.position.set(mid.x, 0, mid.z); o.receiveShadow = false; group.add(o);
  }
  return group;
}
