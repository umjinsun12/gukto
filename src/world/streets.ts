import type { Pace } from '../core/pace';
import * as THREE from 'three';
import type { StreetMat, StreetPlan } from '../sections/types';
import type { TerrainField } from '../core/terrain-field';
import { latAt, type Lat } from '../core/street-ground';
import type { GroundTextures } from './terrain';
import { westPaving } from './canal-west';
import { T, box, cyl, merge, resample, sweep, tint, BeamBatch } from './geo';
import { board, signTexture } from './landmarks';
import { FONT, canvasTexture } from './textures';
import { pavingMaterial } from './trail';
import { weathered } from './weather';

const COLOR = { w: '#cfcdc4', y: '#c98f1c', r: '#8f4136', g: '#a59d8d', b: '#8b795c', kerb: '#b5b0a4' } as const;
/** 보도는 노선 포장보다 살짝 낮게, 찻길은 살짝 높게 깔아 건너는 자리에서 노선이 보이지 않게 하고, 줄은 그 위에 긋는다 */
const BASE = 0.11, ROAD = 0.134;

/** 노선과 나란하지 않은 찻길과 교차로(SectionDef.streets) */
export async function buildStreets(pace: Pace, field: TerrainField, ground: GroundTextures, noise: THREE.Texture, plan: StreetPlan) {
  const lots = (plan.bands ?? []).filter((q) => q.m === 'block'), /** 블록을 깐 주차장(block)은 둑 위라 땅이 솟는 데가 있어 바닥과 줄을 조금 더 띄운다. 노선 거리로 적은 줄은 그 둘레 300m 에서만 띄운다 */ LINE = lots.length ? 0.215 : 0.15, lineAt = (s: number) => (lots.some((q) => s > q.from - 300 && s < q.to + 300) ? 0.215 : 0.15), group = new THREE.Group(), route = field.route, off = field.data.part?.from ?? 0, H = (x: number, z: number, up = 0) => field.height(x, z) + up;
  const at = (s: number, l: number): [number, number] => { const p = route.offset(s - off, l); return [p.x, p.z]; };
  // --- 바닥 ---
  const mats: Record<StreetMat, THREE.Material> = { asphalt: Object.assign(pavingMaterial(ground, noise), { polygonOffsetFactor: -3, polygonOffsetUnits: -7 }), walk: westPaving('tawny'), block: westPaving('ash'), bike: weathered(new THREE.MeshStandardMaterial({ color: '#643f3b', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 }), 1.2), red: weathered(new THREE.MeshStandardMaterial({ color: '#b04a36', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 0.9), grass: new THREE.MeshStandardMaterial({ color: '#66753c', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }) };
  (mats.walk as THREE.MeshStandardMaterial).color.set('#c4b8a8');
  const soup: Record<StreetMat, number[]> = { asphalt: [], walk: [], grass: [], bike: [], red: [], block: [] };
  const tri = (m: StreetMat, a: number[], b: number[], c: number[], depth = 0): void => {
    // 땅을 따라 눕도록 긴 변부터 반으로 나눈다. 변마다 같은 자리에서 나뉘어 틈이 없다
    const d = [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1])], k = d.indexOf(Math.max(...d));
    if (d[k] > 7 && depth < 14) { const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], h = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; tri(m, p, h, r, depth + 1); tri(m, h, q, r, depth + 1); return; }
    const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0; for (const v of up ? [a, b, c] : [a, c, b]) soup[m].push(v[0], H(v[0], v[1], m === 'grass' ? BASE + 0.1 : m === 'asphalt' ? ROAD : m === 'block' ? 0.19 : m === 'bike' ? BASE + 0.03 : m === 'red' ? BASE + 0.022 : BASE), v[1]);
  };
  for (const { m, p, hole } of plan.areas) { if (pace.due) await pace.rest();  const ring = (r: number[]) => { const o: THREE.Vector2[] = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; }, w = ring(p), h = hole ? ring(hole) : [], tris = THREE.ShapeUtils.triangulateShape(w, hole ? [h] : []), v = [...w, ...h], q = (i: number) => [v[i].x, v[i].y]; for (const [a, b, c] of tris) tri(m, q(a), q(b), q(c)); }
  for (const { m, from, to, a, b } of plan.bands ?? []) for (let s = from; s < to; s += 5) { const e = Math.min(to, s + 5), n = Math.max(1, Math.ceil((latAt(b, s) - latAt(a, s)) / 5)), g = (t: number, j: number) => at(t, latAt(a, t) + ((latAt(b, t) - latAt(a, t)) * j) / n); for (let j = 0; j < n; j++) { tri(m, g(s, j), g(s, j + 1), g(e, j)); tri(m, g(s, j + 1), g(e, j + 1), g(e, j)); } }
  const yard = soup.asphalt.length; for (const { m, p } of plan.fields ?? []) { if (pace.due) await pace.rest();  const v = p.map(([s, l]) => at(s, l)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v.map(([x, z]) => new THREE.Vector2(x, z)), [])) tri(m, v[a], v[b], v[c]); }
  /** 마당에 그은 줄은 땅이 아니라 그린 마당 면을 따라 눕는다. 길가 턱에서 땅이 갑자기 꺾이는 자리에서 줄만 솟지 않게 */
  const F = soup.asphalt, onYard = (x: number, z: number) => { for (let i = yard; i < F.length; i += 9) { const D = (F[i + 5] - F[i + 8]) * (F[i] - F[i + 6]) + (F[i + 6] - F[i + 3]) * (F[i + 2] - F[i + 8]); if (Math.abs(D) < 1e-7) continue; const u = ((F[i + 5] - F[i + 8]) * (x - F[i + 6]) + (F[i + 6] - F[i + 3]) * (z - F[i + 8])) / D, v = ((F[i + 8] - F[i + 2]) * (x - F[i + 6]) + (F[i] - F[i + 6]) * (z - F[i + 8])) / D; if (u >= 0 && v >= 0 && u + v <= 1) return u * F[i + 1] + v * F[i + 4] + (1 - u - v) * F[i + 7]; } return undefined; };
  for (const m of Object.keys(soup) as StreetMat[]) {
    const pos = soup[m]; if (!pos.length) continue; const g = new THREE.BufferGeometry(), n = pos.length / 3, uv = new Float32Array(n * 2), nor = new Float32Array(n * 3), k = m === 'asphalt' ? 1 : 3.44;
    for (let i = 0; i < n; i++) { uv[i * 2] = pos[i * 3] / k; uv[i * 2 + 1] = pos[i * 3 + 2] / k; nor[i * 3 + 1] = 1; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (m === 'asphalt') g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(n).fill(1e6), 1));
    const o = new THREE.Mesh(g, mats[m]); o.receiveShadow = true; o.userData.floor = true; group.add(o);
  }
  // --- 줄과 횡단보도 ---
  const ink: number[] = [], tone: number[] = [], c = new THREE.Color();
  const quad = (q: number[][], color: string, up = LINE, lie?: (x: number, z: number) => number | undefined) => { c.set(color); const u = (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) > 0; for (const i of u ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const y = lie?.(q[i][0], q[i][1]); ink.push(q[i][0], y === undefined ? H(q[i][0], q[i][1], up) : y + up - ROAD, q[i][1]); tone.push(c.r, c.g, c.b); } };
  const stroke = (pts: [number, number][], w: number, color: string, dash?: number[], up = LINE, lie?: (x: number, z: number) => number | undefined) => {
    const st = resample(pts, dash ? 1 : 2), cum = [0]; for (let i = 1; i < st.length; i++) cum.push(cum[i - 1] + Math.hypot(st[i].x - st[i - 1].x, st[i].z - st[i - 1].z));
    for (let i = 1; i < st.length; i++) { if (dash && cum[i - 1] % (dash[0] + dash[1]) >= dash[0]) continue; const a = st[i - 1], b = st[i], h = w / 2; quad([[a.x - a.tz * h, a.z + a.tx * h], [a.x + a.tz * h, a.z - a.tx * h], [b.x + b.tz * h, b.z - b.tx * h], [b.x - b.tz * h, b.z + b.tx * h]], color, up, lie); }
  };
  const pairs = (p: number[]) => { const out: [number, number][] = []; for (let i = 0; i < p.length; i += 2) out.push([p[i], p[i + 1]]); return out; };
  const along = (from: number, to: number, l: Lat) => { const out: [number, number][] = []; for (let s = from; s < to; s += 4) out.push(at(s, latAt(l, s))); out.push(at(to, latAt(l, to))); return out; };
  for (const l of plan.lines) { if (pace.due) await pace.rest(); stroke(pairs(l.p), l.w, COLOR[l.c], l.dash, l.c === 'r' ? LINE - 0.006 : l.c === 'g' ? LINE - 0.01 : LINE); }
  for (const l of plan.rows ?? []) if (l.c !== 'kerb') { if (pace.due) await pace.rest(); stroke(along(l.from, l.to, l.at), l.w, COLOR[l.c], l.dash, lineAt(l.from) - (l.c === 'g' ? 0.01 : 0)); }
  for (const b of plan.bars ?? []) for (const [s, l, e, m] of b.l) stroke([at(s, l), at(e, m)], b.w, COLOR[b.c], undefined, lineAt(s), onYard);
  const lerp = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const zebra = [...plan.zebra, ...(plan.cross ?? []).map(({ q, n, split }) => ({ q: q.flatMap(([s, l]) => at(s, l)), n, split, up: lineAt(q[0][0]) }))];
  for (const { q, n, split, ...z } of zebra) { const up = 'up' in z ? (z.up as number) : LINE; if (pace.due) await pace.rest();  const [A, B, C, D] = pairs(q); for (let i = 0; i < n; i++) { const u = (i + 0.25) / n, v = (i + 0.75) / n, a0 = lerp(A, D, u), a1 = lerp(A, D, v), b0 = lerp(B, C, u), b1 = lerp(B, C, v); for (const [s, e] of split ? [[0, 0.46], [0.54, 1]] : [[0, 1]]) quad([lerp(a0, b0, s), lerp(a1, b1, s), lerp(a1, b1, e), lerp(a0, b0, e)], COLOR.w, up); } }
  // 바닥 화살표와 양보 표시
  for (const m of plan.marks ?? []) {
    const p = route.offset(m.s - off, m.lat), e = m.back ? -1 : 1, f = [p.tx * e, p.tz * e], put = (x: number, y: number) => [p.x + f[0] * y - f[1] * x, p.z + f[1] * y + f[0] * x], tr = (a: number[], b: number[], d: number[]) => quad([put(a[0], a[1]), put(b[0], b[1]), put(d[0], d[1]), put(d[0], d[1])], COLOR.w);
    if (m.k === 'straight') { quad([put(-0.08, 0), put(0.08, 0), put(0.08, 3.2), put(-0.08, 3.2)], COLOR.w); tr([-0.4, 3.1], [0.4, 3.1], [0, 5]); }
    else if (m.k === 'yield') for (let i = 0; i < 3; i++) for (const [x, y, w, h] of [[-0.75, 0, 0.14, 1.6], [-0.35, 0, 0.14, 1.6], [-0.55, 0.1, 0.4, 0.22], [-0.55, 0.8, 0.4, 0.2], [0, 0.5, 0.14, 1.1]]) quad([put(x + i * 0.85 - w / 2, y), put(x + i * 0.85 + w / 2, y), put(x + i * 0.85 + w / 2, y + h), put(x + i * 0.85 - w / 2, y + h)], COLOR.w);
    else { const k = m.k === 'left' ? -1 : 1; quad([put(-0.1 * k, 0), put(0.1 * k, 0), put(0.1 * k, 2.9), put(-0.1 * k, 2.9)], COLOR.w); quad([put(-0.1 * k, 2.4), put(0.1 * k, 2.4), put(0.6 * k, 3.4), put(0.6 * k, 3.8)], COLOR.w); tr([0.55 * k, 2.8], [0.55 * k, 4.4], [1.15 * k, 3.7]); }
  }
  { const g = new THREE.BufferGeometry(), n = new Float32Array(ink.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(ink, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 })); m.receiveShadow = true; m.renderOrder = 3; group.add(m); }
  // --- 턱: 횡단보도와 노선이 지나는 자리에서는 낮춘다 ---
  const parts: THREE.BufferGeometry[] = [], ends = zebra.flatMap(({ q }) => { const v = pairs(q), m = lerp(lerp(v[0], v[1], 0.5), lerp(v[3], v[2], 0.5), 0.5), r = Math.max(...v.map((a) => Math.hypot(a[0] - m[0], a[1] - m[1]))); return [{ v, m, r }]; });
  const low = (x: number, z: number) => { const h = route.nearest(x, z, 4); if (h && Math.abs(h.lateral) < 2.4) return true; return ends.some(({ v, m, r }) => { if (Math.hypot(x - m[0], z - m[1]) > r + 3) return false; const ax = v[3][0] - v[0][0], az = v[3][1] - v[0][1], L = Math.hypot(ax, az), bx = v[1][0] - v[0][0], bz = v[1][1] - v[0][1], w = Math.abs(bx * az - bz * ax) / L; return Math.abs((x - m[0]) * az - (z - m[1]) * ax) / L < w / 2 + 1.4; }); };
  const kerb = (pts: [number, number][]) => { const st = resample(pts, 2); st.forEach((q) => { q.y = H(q.x, q.z, BASE); }); let run: typeof st = [], was: boolean | null = null; const flush = () => { if (run.length > 1) { const t = was ? 0.015 : 0.1; parts.push(tint(sweep(run, [[-0.09, -0.3], [-0.09, t], [0.09, t], [0.09, -0.3]]), COLOR.kerb)); } }; for (const q of st) { const k = low(q.x, q.z); if (was !== null && k !== was) { run.push(q); flush(); run = []; } run.push(q); was = k; } flush(); };
  for (const k of plan.kerbs) { if (pace.due) await pace.rest(); kerb(pairs(k)); }
  for (const l of plan.rows ?? []) if (l.c === 'kerb') kerb(along(l.from, l.to, l.at));
  // --- 검은 쇠울타리: 붉은 갓돌을 얹은 낮은 벽돌 담 위 ---
  const bars = new BeamBatch(), V = (q: { x: number; z: number }, up: number) => new THREE.Vector3(q.x, H(q.x, q.z, up), q.z);
  for (const f of plan.fence) { if (pace.due) await pace.rest();  const st = resample(pairs(f), 2); st.forEach((q) => { q.y = H(q.x, q.z, 0); }); parts.push(tint(sweep(st, [[-0.12, -0.3], [-0.12, 0.62], [0.12, 0.62], [0.12, -0.3]]), '#8f8a7e'), tint(sweep(st, [[-0.16, 0.62], [-0.16, 0.76], [0.16, 0.76], [0.16, 0.62]]), '#7d4a40')); st.forEach((q, i) => { bars.add(V(q, 0.7), V(q, 2.15), 0.07); const e = st[i + 1]; if (!e) return; for (const h of [0.95, 1.85]) bars.add(V(q, h), V(e, h), 0.045); for (let k = 1; k < 12; k++) { const x = { x: q.x + ((e.x - q.x) * k) / 12, z: q.z + ((e.z - q.z) * k) / 12 }; bars.add(V(x, 0.82), V(x, 2.05), 0.02); } }); }
  group.add(bars.build(new THREE.MeshStandardMaterial({ color: '#2f2b29', roughness: 0.6, metalness: 0.2 })));
  if (plan.rails?.length) {
    const wood = new BeamBatch(), at3 = (q: { x: number; z: number }, up: number) => new THREE.Vector3(q.x, H(q.x, q.z, up), q.z);
    for (const f of plan.rails) { if (pace.due) await pace.rest(); const st = resample(pairs(f), 2); st.forEach((q, i) => { wood.add(at3(q, -0.3), at3(q, 1.22), 0.12); const e = st[i + 1]; if (e) for (const h of [0.38, 0.62, 0.86, 1.1]) wood.add(at3(q, h), at3(e, h), 0.035, 0.085); }); }
    group.add(wood.build(new THREE.MeshStandardMaterial({ color: '#5d4334', roughness: 0.85 })));
  }
  // --- 표지와 신호 ---
  const steel = '#9aa09f', arrow = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => { g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x + 14 * k, y - 26); g.lineTo(x - 14 * k, y); g.lineTo(x + 14 * k, y + 26); g.stroke(); };
  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, w?: number) => { g.fillStyle = '#fff'; g.font = `700 ${size}px ${FONT}`; g.fillText(t, x, y, w); };
  /** 세로로 긴 보행 신호 등. at 의 +z 가 등이 보는 쪽. 위는 켜진 빨강 */
  const walkLight = (g: THREE.BufferGeometry[], o: THREE.Group, at: THREE.Matrix4): void => {
    const add = (b: THREE.BufferGeometry) => g.push(b.applyMatrix4(at)); add(box(0.36, 0.78, 0.2, '#202324', T(0, 0, 0)));
    for (const [h, col] of [[0.19, '#5a1a14'], [-0.19, '#143026']] as const) { add(cyl(0.14, 0.14, 0.02, 14, col, T(0, h, 0.11, 0, Math.PI / 2))); add(box(0.32, 0.03, 0.16, '#202324', T(0, h + 0.17, 0.17))); }
    const red = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: '#ff3a2a' })); red.applyMatrix4(at.clone().multiply(T(0, 0.19, 0.125))); o.add(red);
  };
  for (const [x, z, brg] of plan.walks ?? []) {
    const o = new THREE.Group(), g: THREE.BufferGeometry[] = [cyl(0.085, 0.1, 3.1, 10, '#b4b4ae', T(0, 1.5, 0))]; o.position.set(x, H(x, z), z); o.rotation.y = Math.PI - (brg * Math.PI) / 180; walkLight(g, o, T(0, 2.5, 0.2));
    const m = new THREE.Mesh(merge(g.map((p) => (p.index ? p.toNonIndexed() : p))), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.15, vertexColors: true })); m.castShadow = true; o.add(m); group.add(o);
  }
  for (const [x, z, brg] of plan.lamps ?? []) { const ry = Math.PI / 2 - (brg * Math.PI) / 180, base = T(x, H(x, z), z, ry), put3 = (b: THREE.BufferGeometry) => parts.push(b.applyMatrix4(base)); put3(cyl(0.06, 0.1, 9.8, 10, '#aeb3b2', T(0, 4.8, 0))); put3(cyl(0.035, 0.045, 2.2, 8, '#aeb3b2', T(1.05, 9.9, 0, 0, 0, Math.PI / 2 + 0.2))); put3(box(0.62, 0.1, 0.24, '#5d6364', T(2.3, 10.14, 0, 0, 0, 0.12))); put3(box(0.36, 0.3, 0.36, '#a5a69f', T(0, 0.02, 0))); }
  for (const q of plan.gantry ?? []) {
    if (pace.due) await pace.rest();
    const o = new THREE.Group(), [x, z] = q.p; o.position.set(x, H(x, z), z); o.rotation.y = Math.atan2(-q.dir[0], -q.dir[1]); const a = q.arm, sgn = Math.sign(a), g: THREE.BufferGeometry[] = [];
    if (q.k === 'sign7' || q.k === 'sign8') {
      const W = q.k === 'sign7' ? 4.2 : 5, hgt = q.k === 'sign7' ? 1.65 : 1.9, y = q.k === 'sign7' ? 5.95 : 6.1, up = q.k === 'sign7' ? 2.1 : 0.9, cx = a - (sgn * W) / 2;
      const face = (tops?: [string, string]) => signTexture(1024, 390, '#1c57a8', (c2) => {
        const cells: [string, string, number, number][] = q.k === 'sign7' ? (tops ?? ['← 정서진', '북청라IC →']).map((t, i) => [t, t.includes('정서진') ? '#6b3a22' : '#1d7a4d', i * 512, 512]) : [['← 정서진', '#6b3a22', 0, 340], ['↑ 국립환경과학원', '#1d7a4d', 340, 400], ['검암역 →', '#1d7a4d', 740, 284]];
        for (const [t, col, x0, w] of cells) { c2.fillStyle = col; c2.fillRect(x0, 0, w, 116); c2.strokeStyle = '#fff'; c2.lineWidth = 5; c2.strokeRect(x0 + 5, 5, w - 10, 106); text(c2, t, x0 + w / 2, 60, 56, w - 34); }
        c2.strokeStyle = '#fff'; c2.lineWidth = 5; c2.strokeRect(5, 121, 1014, 264); arrow(c2, tops ? 190 : 60, 250, 1); arrow(c2, 964, 250, -1);
        if (q.k === 'sign7') { const mx = tops ? 570 : 490, x4 = tops ? 34 : 826; text(c2, '경인항대로', mx, 212, 100); text(c2, 'Gyeonginhang-daero', mx, 312, 52); c2.strokeRect(x4, 214, 96, 64); text(c2, '400', x4 + 48, 248, 42); } else { c2.fillStyle = '#fff'; c2.fillRect(510, 140, 4, 226); text(c2, '정서진로', 300, 212, 88); text(c2, 'Jeongseojin-ro', 300, 312, 48); text(c2, '정서진8로', 728, 212, 84, 380); text(c2, 'Jeongseojin 8-ro', 728, 312, 46); }
      });
      const b = board(face(), W, hgt, false); b.position.set(cx, y, 0.16); o.add(b); if (q.k === 'sign7') { const r = board(face(['← 북청라IC', '정서진 →']), W, hgt, false); r.position.set(cx, y, 0.04); r.rotation.y = Math.PI; o.add(r); }
      g.push(cyl(0.13, 0.17, y + up, 12, steel, T(0, (y + up) / 2, 0)), cyl(0.09, 0.09, Math.abs(a), 10, steel, T(a / 2, y + hgt / 2 + 0.16, 0, 0, 0, Math.PI / 2)), box(W, hgt, 0.06, '#8d9493', T(cx, y, 0.1)), box(0.7, 0.9, 0.5, '#8b918f', T(0, 0.45, 0, 0, 0, 0, 0.5, 1, 0.5)));
    } else if (q.k === 'turn' || q.k === 'ahead') {
      const [ko, en, name] = q.road!, ahead = q.k === 'ahead', W = ahead ? 4.1 : 4.2, hgt = ahead ? 2.35 : 1.65, y = ahead ? 5.7 : 5.95, cx = a - (sgn * W) / 2, top = ahead ? 7.7 : 8.1;
      const cell = (c2: CanvasRenderingContext2D, t: string, x0: number, y0: number, w: number, h: number, size: number) => { c2.fillStyle = t.includes('정서진') ? '#6b3022' : '#12806a'; c2.fillRect(x0, y0, w, h); c2.strokeStyle = '#fff'; c2.lineWidth = 5; c2.strokeRect(x0 + 4, y0 + 4, w - 8, h - 8); text(c2, t, x0 + w / 2, y0 + h / 2 + 3, size, w - 26); };
      const face = (tops: [string, string], k: number) => signTexture(1024, 402, '#0f4fa8', (c2) => { cell(c2, tops[0], 0, 0, 512, 132, 74); cell(c2, tops[1], 512, 0, 512, 132, 74); c2.strokeStyle = '#fff'; c2.lineWidth = 6; c2.strokeRect(4, 4, 1016, 394); const x = k < 0 ? 120 : 904; c2.lineWidth = 20; c2.beginPath(); c2.moveTo(x - 22 * k, 188); c2.lineTo(x + 22 * k, 266); c2.lineTo(x - 22 * k, 344); c2.stroke(); text(c2, ko, 512, 226, 104); text(c2, en, 512, 336, 66); });
      const map = () => signTexture(1024, 579, '#0f4fa8', (c2) => { c2.strokeStyle = '#fff'; c2.lineWidth = 6; c2.strokeRect(6, 6, 1012, 567); cell(c2, q.top![1], 650, 60, 330, 104, 72); cell(c2, q.top![0], 70, 230, 370, 104, 70); text(c2, ko, 256, 400, 92); text(c2, en, 256, 490, 54); text(c2, name, 730, 530, 50); c2.fillStyle = '#fff'; c2.fillRect(826, 200, 38, 350); c2.fillRect(520, 404, 320, 34); });
      const put = (t: THREE.Texture, w: number, h: number, x: number, yy: number, back = false) => { const b = board(t, w, h, false); b.position.set(x, yy, back ? -0.06 : 0.16); if (back) b.rotation.y = Math.PI; o.add(b); };
      if (ahead) put(map(), W, hgt, cx, y); else { put(face(q.top!, -1), W, hgt, cx, y); if (q.back) put(face(q.back, 1), W, hgt, cx, y, true); const nameTex = () => signTexture(512, 205, '#0f4fa8', (c2) => { c2.strokeStyle = '#fff'; c2.lineWidth = 5; c2.strokeRect(5, 5, 502, 195); text(c2, name, 256, 106, 88, 470); }); for (const b of [false, true]) put(nameTex(), 1.5, 0.6, sgn * 1.25, 4.55, b); g.push(box(1.5, 0.6, 0.05, '#8d9493', T(sgn * 1.25, 4.55, 0.05)), cyl(0.03, 0.03, 2, 8, steel, T(sgn * 1, 4.95, 0.05, 0, 0, Math.PI / 2))); }
      g.push(cyl(0.15, 0.18, top, 14, steel, T(0, top / 2, 0)), box(W, hgt, 0.06, '#8d9493', T(cx, y, 0.05)), box(0.75, 0.3, 0.75, '#a5a69f', T(0, 0.08, 0)));
      if (ahead) for (const h of [y - 0.7, y + 0.7]) g.push(cyl(0.08, 0.08, Math.abs(a) - W + 0.4, 10, steel, T((a - sgn * (W - 0.4)) / 2, h, 0, 0, 0, Math.PI / 2))); else g.push(cyl(0.11, 0.11, Math.abs(a) + 0.5, 12, steel, T(a / 2, y + hgt / 2 + 0.2, 0.05, 0, 0, Math.PI / 2)));
    } else {
      const y = q.bare ? 5.4 : 5.9, back = q.k === 'signal-back', lift = q.bare ? 1.5 : 0.6;
      g.push(cyl(0.11, 0.15, y + lift, 12, steel, T(0, (y + lift) / 2, 0)), cyl(0.06, 0.08, Math.abs(a), 10, steel, T(a / 2, y, 0, 0, 0, Math.PI / 2)));
      if (q.plate) { // 바깥 끝이 뾰족한 길 이름판. 앞뒤로 읽는다
        const [ko, en] = q.plate, cx = sgn * 1.02;
        for (const b of [false, true]) { const tip = (sgn < 0) !== b ? 1 : -1, t = canvasTexture(512, 168, (c2) => { c2.translate(256, 84); c2.scale(1, 1); const pent = (d: number) => { c2.beginPath(); c2.moveTo(tip * -(256 - d), 0); c2.lineTo(tip * -(206 - d * 0.6), -84 + d); c2.lineTo(tip * (256 - d), -84 + d); c2.lineTo(tip * (256 - d), 84 - d); c2.lineTo(tip * -(206 - d * 0.6), 84 - d); c2.closePath(); }; pent(0); c2.fillStyle = '#e8ecee'; c2.fill(); pent(6); c2.fillStyle = '#1746a0'; c2.fill(); c2.textAlign = 'center'; c2.textBaseline = 'middle'; text(c2, ko, tip * 22, -24, 74, 400); text(c2, en, tip * 22, 42, 40, 400); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.46), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.6 })); m.position.set(cx, y - 0.72, b ? -0.012 : 0.012); if (b) m.rotation.y = Math.PI; o.add(m); }
        g.push(cyl(0.025, 0.025, 1.5, 6, steel, T(sgn * 0.8, y - 0.4, 0, 0, 0, Math.PI / 2)), ...[0.55, 1.5].map((d) => cyl(0.014, 0.014, 0.1, 5, steel, T(sgn * d, y - 0.45, 0))));
      }
      if (q.walk) walkLight(g, o, T(sgn * 0.3, 2.75, 0, sgn * Math.PI / 2));
      for (const bx of [a - sgn * 0.7, ...(q.more ? [sgn * q.more] : [])]) { g.push(box(1.5, 0.42, 0.24, '#26292a', T(bx, y, 0.1))); if (back) continue; ['#d8261c', '#4a3a1a', '#1c3a2a', '#1c3a2a'].forEach((col, i) => g.push(cyl(0.15, 0.15, 0.04, 16, i ? col : '#3a1512', T(bx - 0.54 + i * 0.36, y, 0.23, 0, Math.PI / 2)))); const red = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), new THREE.MeshBasicMaterial({ color: '#ff3a2a' })); red.position.set(bx - 0.54, y, 0.26); o.add(red);
        if (!q.bare) { const t = canvasTexture(128, 128, (c2) => { c2.fillStyle = '#1c57a8'; c2.fillRect(0, 0, 128, 128); c2.strokeStyle = '#fff'; c2.lineWidth = 12; c2.beginPath(); c2.moveTo(78, 104); c2.lineTo(78, 52); c2.lineTo(44, 52); c2.stroke(); c2.fillStyle = '#fff'; c2.beginPath(); c2.moveTo(20, 52); c2.lineTo(50, 28); c2.lineTo(50, 76); c2.fill(); }), b = board(t, 0.75, 0.75, false); b.position.set(bx + 1.9, y - 0.1, 0.14); o.add(b); } }
    }
    const m = new THREE.Mesh(merge(g.map((p) => (p.index ? p.toNonIndexed() : p))), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.15, vertexColors: true })); m.castShadow = true; o.add(m); group.add(o);
  }
  // --- 전봇대와 전깃줄 ---
  for (const [x, z, h] of plan.poles ?? []) parts.push(cyl(0.1, 0.17, h + 0.4, 12, '#a19d93', T(x, H(x, z) + h / 2 - 0.2, z)), box(1.7, 0.09, 0.09, '#8a8f8f', T(x, H(x, z) + h - 0.35, z)));
  if (plan.wires?.length) { const cord = new BeamBatch(); for (const [x, z, h, X, Z, G2, sag, w] of plan.wires) { const y0 = H(x, z) + h, y1 = H(X, Z) + G2, p = (t: number) => new THREE.Vector3(x + (X - x) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z + (Z - z) * t); for (let i = 0; i < 12; i++) cord.add(p(i / 12), p((i + 1) / 12), w); } group.add(cord.build(new THREE.MeshStandardMaterial({ color: '#2c2d2e', roughness: 0.8 }), false, true)); }
  if (parts.length) { const m = new THREE.Mesh(merge(parts.map((p) => (p.index ? p.toNonIndexed() : p))), new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true })); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
