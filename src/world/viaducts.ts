import { deckLines, type LineDeck } from './deck-lines';
import * as THREE from 'three';
import { clamp, rng, toLocal } from '../core/math';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, deckSection, merge, resample, sweep, T, tint, type Station } from './geo';
import { roadWidth } from './ground-paint';
import { weathered } from './weather';
import { haunch } from './canal-east';
import { ownSpan } from '../sections/namhangang-bridges';
import { ownDeck } from './namhangang-decks';
import { buildRailway } from './namhangang-rail';
import { buildBoxDeck } from './box-viaduct';
import type { CanalBridgeDef, RailBridgeDef } from '../sections/types';

type P2 = [number, number];
export const pairs = (p: number[]): P2[] => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]);
const same = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1;

/** 끝점이 맞닿은 선분을 이어 붙인다 */
export function chains(list: P2[][]) {
  const rest = list.map((l) => l.slice()), out: P2[][] = [];
  while (rest.length) {
    let c = rest.shift()!;
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < rest.length; i++) {
        const r = rest[i], a = c[0], b = c[c.length - 1];
        if (same(b, r[0])) c = c.concat(r.slice(1));
        else if (same(b, r[r.length - 1])) c = c.concat(r.slice().reverse().slice(1));
        else if (same(a, r[r.length - 1])) c = r.concat(c.slice(1));
        else if (same(a, r[0])) c = r.slice().reverse().concat(c.slice(1));
        else continue;
        rest.splice(i, 1); again = true; break;
      }
    }
    out.push(c);
  }
  return out;
}
const lengthOf = (c: P2[]) => c.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0), 0);

export interface RailLine { path: Station[]; length: number; at(s: number): Station; nearest(x: number, z: number): { s: number; p: Station; d: number } }

function smooth(y: number[], pass: number) {
  for (let k = 0; k < pass; k++) { const s = y.slice(); for (let i = 1; i < y.length - 1; i++) y[i] = (s[i - 1] + s[i] + s[i + 1]) / 3; }
  return y;
}

/** 이웃한 도로 교량(신양수대교, 양수대교 등)과 지금의 중앙선 철도 */
export async function buildViaducts(pace: Pace, field: TerrainField, big?: RailBridgeDef) {
  const group = new THREE.Group(), { roads, rails } = field.data.vector;
  const grey = !!field.data.def.greyConcrete, concrete = grey ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color: '#8f9190' }), 0.6, 0, true) : weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color: '#aaa79d' }));
  const stone = () => grey ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true, color: '#cdd6e4' }), 0.6, 0, true) : weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true }));
  const asphalt = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, color: field.data.def.deckLines ? '#66645f' : '#5f6062' }));
  const brown = weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color: '#4a3b33' }), 0.8);
  const props: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  /** 콘크리트 바닥판 밑에 짙은 갈색 철제 보 네 줄과 가로보(8번 팔당육교) */
  const steelDeck = (path: Station[], w: number, far?: { color: string }, slab: THREE.Material = concrete) => { const near = path.map((p) => field.route.nearest(p.x, p.z, 20)).find((r) => r), own = far ?? (near && field.data.def.deckPaint?.find((q) => near.s >= q.from && near.s <= q.to)), beams = own ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: own.color }), 0.9) : brown;
    add(sweep(path, deckSection(w, 0.45), 1, true), slab); const cross = new BeamBatch(), n = Math.max(3, Math.round(w / 3)), at = (i: number) => (i / (n - 1) - 0.5) * (w - 2.2);
    for (let i = 0; i < n; i++) add(sweep(path, deckSection(0.5, 1.65).map(([a, b]) => [a + at(i), b - 0.44] as P2), 1, true), beams);
    for (const p of path) { const V = (l: number) => new THREE.Vector3(p.x - p.tz * l, p.y - 1.1, p.z + p.tx * l); cross.add(V(at(0)), V(at(n - 1)), 0.22, 0.8); }
    group.add(cross.build(beams)); add(sweep(path.map((p) => ({ ...p, y: p.y - 0.455 })), [[w / 2 - 0.6, 0], [-w / 2 + 0.6, 0]]), beams);
  };
  const support = (path: Station[], w: number, every: number, depth: number, skip?: (p: Station) => boolean, post = 0, round = false, slant = false) => {
    for (let i = every; i < path.length - 1; i += every) {
      const p = path[i], bottom = Math.min(field.natural(p.x, p.z), field.water + 20) - 4, h = p.y - depth - bottom;
      const r = field.route.nearest(p.x, p.z, 7);
      if (h < 5.5 || r || skip?.(p)) continue;
      const own = slant && field.route.nearest(p.x, p.z, 60), S = own ? own.s + (field.data.part?.from ?? 0) : -1;
      if (own && field.data.def.slantPiers!.some(([a, b]) => S >= a && S <= b)) { const e = w * 0.44, c = w * 0.13, g = new THREE.ExtrudeGeometry(new THREE.Shape([[-e, 0], [e, 0], [e, -1.1], [c, -4.4], [c * 0.9, -h], [-c * 0.9, -h], [-c, -4.4], [-e, -1.1]].map(([u, v]) => new THREE.Vector2(u, v))), { depth: 2, bevelEnabled: false }); g.translate(0, 0, -1); props.push(tint(g, '#a5a196', T(p.x, p.y - depth - 0.35, p.z, Math.atan2(p.tx, p.tz)))); continue; }
      if (round) props.push(cyl(1.15, 1.15, h, 24, '#aba79b', T(p.x, bottom + h / 2, p.z))); else props.push(box(post || Math.max(2, w * 0.45), h, 1.8, '#aba79b', T(p.x, bottom + h / 2, p.z, Math.atan2(p.tx, p.tz))));
      props.push(box(post ? post + 1.4 : w * 0.86, 1.1, 2.3, '#b6b2a6', T(p.x, p.y - depth - 0.4, p.z, Math.atan2(p.tx, p.tz))));
    }
  };

  /** 들보가 나란한 상판(72·73번), 가운데가 두꺼운 상판(79번). 밑면은 그늘져 어둡다 */
  const shade = (c: string) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: c, side: THREE.DoubleSide, envMapIntensity: 0.5 }), 0.8);
  const under = (look: CanalBridgeDef, path: Station[], w: number, paint: THREE.Material) => {
    const e = w / 2; if (look.soffit === 'hull') { const low: P2[] = [[-e, -0.45], [-e * 0.72, -0.62], [-e * 0.42, -1.3], [e * 0.42, -1.3], [e * 0.72, -0.62], [e, -0.45]]; add(sweep(path, [[-e, 0], [e, 0], ...low.slice().reverse()], 1, true), paint); add(sweep(path, low.slice(1, -1).map(([u, v]) => [u, v - 0.02] as P2)), shade('#5f5e58')); return; }
    const n = (look.soffit as { beams: number }).beams, gap = (w - 2.6) / (n - 1); const all = (look.soffit as { all?: string }).all; add(sweep(path, [[-e, 0], [e, 0], [e, -0.42], [-e, -0.42]], 1, true), all ? concrete : paint); add(sweep(path, [[-e + 0.15, -0.44], [e - 0.15, -0.44]]), shade('#3f3e39'));
    for (let i = 0; i < n; i++) { const u = -w / 2 + 1.3 + i * gap, rim = i === 0 || i === n - 1; add(sweep(path, ([[-0.34, -0.42], [0.34, -0.42], [0.12, -0.65], [0.12, -1.75], [0.32, -1.95], [0.32, -2.2], [-0.32, -2.2], [-0.32, -1.95], [-0.12, -1.75], [-0.12, -0.65]] as P2[]).map(([a, b]) => [a + u, b] as P2), 1, true), rim ? paint : shade(all ?? '#66645d')); }
    for (let i = 0; i + 1 < path.length; i++) { const p = path[i]; props.push(box((n - 1) * gap, 1.2, 0.3, '#4e4c46', T(p.x, p.y - 1.1, p.z, Math.atan2(p.tx, p.tz)))); }
  };
  /** 노선 거리로 자리를 적은 둥근 기둥과 머리보 */
  const columns = (look: CanalBridgeDef, path: Station[], hits: ({ s: number; lateral: number } | null)[], off: number, w: number) => {
    const { at, near, gap = 0, r, head } = look.posts!, drop = look.soffit === 'hull' ? 1.3 : 2.2, tee = head === 'tee', half = tee ? w / 2 - 0.7 : r * 2.1, tall = tee ? 1.9 : 1.6;
    const spots: { x: number; y: number; z: number; ry: number }[] = [];
    // 세계 좌표로 적은 교각: 그 자리에서 상판을 따라 앞뒤로 gap 마다 세운다. 땅이 상판 밑까지 올라온 곳은 뺀다
    if (near && path.length > 1) {
      const step = Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z), i0 = path.reduce((m, p, i) => (Math.hypot(p.x - near[0], p.z - near[1]) < Math.hypot(path[m].x - near[0], path[m].z - near[1]) ? i : m), 0), n = Math.ceil(((path.length - 1) * step) / gap);
      for (let k = -n; k <= n; k++) { const u = i0 + (k * gap) / step, i = Math.floor(u), f = u - i; if (i < 0 || i + 1 >= path.length) continue; const a = path[i], b = path[i + 1], x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, y = a.y + (b.y - a.y) * f - drop; if (y - tall - field.height(x, z) > 1.5) spots.push({ x, y, z, ry: Math.atan2(a.tx, a.tz) }); }
    }
    for (const S of at ?? []) {
      let k = -1; hits.forEach((h, i) => { if (h && (k < 0 || Math.abs(h.s + off - S) < Math.abs(hits[k]!.s + off - S))) k = i; }); if (k < 0 || Math.abs(hits[k]!.s + off - S) > 8) continue;
      const p = path[k], q = field.route.at(hits[k]!.s), t = (S - hits[k]!.s - off) / ((p.tx * q.tx + p.tz * q.tz) || 1), x = p.x + p.tx * t, z = p.z + p.tz * t, ry = Math.atan2(p.tx, p.tz); spots.push({ x, y: p.y - drop, z, ry });
    }
    for (const { x, y, z, ry } of spots) {
      const p = { tx: Math.sin(ry), tz: Math.cos(ry) }, low = Math.min(field.height(x, z), field.water) - 3; if (field.route.nearest(x, z, 3)) continue;
      const cap = new THREE.Shape([[-half, 0], [half, 0], [half, tee ? -0.75 : -0.7], [r * 1.05, -tall], [-r * 1.05, -tall], [-half, tee ? -0.75 : -0.7]].map(([u, v]) => new THREE.Vector2(u, v))), g = new THREE.ExtrudeGeometry(cap, { depth: r * 2.1, bevelEnabled: false }); g.translate(0, 0, -r * 1.05);
      props.push(tint(g, '#8b8b84', T(x, y, z, ry)), cyl(r, r, y - tall + 0.05 - low, 28, '#97968f', T(x, (y - tall + 0.05 + low) / 2, z)));
      if (!tee) continue; const V = (l: number, d: number, dy: number) => new THREE.Vector3(x - p.tz * l + p.tx * d, y + dy, z + p.tx * l + p.tz * d), b = beam('#55585a'), H = half + 0.75, D = r * 1.05 + 0.7; // 머리보를 두른 점검 발판
      for (const e of [-1, 1]) { for (const h of [-0.5, 0.05, 0.6]) { b.add(V(-H, e * D, h), V(H, e * D, h), 0.05); b.add(V(e * H, -D, h), V(e * H, D, h), 0.05); } for (let l = -H; l <= H + 0.01; l += H / 5) { b.add(V(l, e * D, -0.5), V(l, e * D, 0.6), 0.04); b.add(V(l, e * D, -0.5), V(l, e * r, -0.5), 0.05); } }
    }
  };
  /** 뱃길 다리의 생김새: 물 위 구간의 양 끝 사이에 주탑·아치를 세운다 */
  const ribbed = new Set<string>(), crown = (look: CanalBridgeDef, path: Station[], over: boolean[], w: number) => {
    const a = over.indexOf(true), b = over.lastIndexOf(true); if (a < 0 || b - a < 3) return;
    const V = (i: number, l: number, dy: number) => { const p = path[Math.max(0, Math.min(path.length - 1, i))]; return new THREE.Vector3(p.x - p.tz * l, p.y + dy, p.z + p.tx * l); }, c = look.color ?? '#c9c6bc', foot = (i: number, l: number, k: number) => { const t = V(i, l, -1), f = t.clone(); f.y = Math.min(field.natural(t.x, t.z), field.water) - 4; beam('#b1ada1').add(f, t, k, k); };
    // 자리를 잰 사장교: 상판 양옆에 한 쌍씩 선 주탑, 주황빛 끝, 부챗살 케이블
    if (look.pylons) { for (const q of look.pylons) {
      const lat = path.map((p) => field.route.nearest(p.x, p.z, 900)?.lateral ?? 1e9), i = lat.reduce((m, v, k) => (Math.abs(v - q.at) < Math.abs(lat[m] - q.at) ? k : m), 0), out = Math.sign(q.lean) * Math.sign(lat[Math.min(lat.length - 1, i + 3)] - lat[Math.max(0, i - 3)]), step = (n: number) => (Math.abs(q.lean) * out * n) / 8;
      const on = (d: number, l: number, dy: number) => { const u = Math.max(0, Math.min(path.length - 1.001, i + d / 8)), k = Math.floor(u); return V(k, l, dy).lerp(V(k + 1, l, dy), u - k); };
      for (const e of [-1, 1]) { const l = e * (w / 2 + 2.2), f = on(0, l, -1), t = on(step(1) * 8, l, q.up), m = f.clone().lerp(t, 0.9), h = f.clone().lerp(t, 0.5); beam('#7f7f79').add(f, h, 6.8, 6); beam('#7f7f79').add(h, m, 5.6, 5.2); beam('#9c5f1e').add(m, t, 4.4, 4.2); foot(i, l, 6); for (let k = 1; k <= 11; k++) for (const [z, far] of [[-1, 104], [1, 74]]) beam('#a9adae').add(f.clone().lerp(t, 0.42 + k * 0.045), on(out * z * far * (k / 11), e * (w / 2 - 0.1), 0.5), 0.2); }
      beam('#cfcdc5').add(on(0, -w / 2 - 3, -2.2), on(0, w / 2 + 3, -2.2), 3, 2.4);
    } return; }
    // 시천교: 상판 가운데 선 낮은 판 주탑과 가는 케이블
    for (const q of look.fins ?? []) {
      const lat = path.map((p) => field.route.nearest(p.x, p.z, 900)?.lateral ?? 1e9), i = lat.reduce((m, v, k) => (Math.abs(v - q.at) < Math.abs(lat[m] - q.at) ? k : m), 0), n = V(Math.min(path.length - 1, i + 1), 0, 0).sub(V(i, 0, 0)).setY(0).normalize(), at = (d: number, y: number) => { const v = V(i, (q.off ?? 0) * (path[i].tz > 0 ? 1 : -1), y); return v.addScaledVector(n, d); };
      beam('#a5a59d').add(at(0, -0.5), at(0, q.up * 0.55), 8.6, 1.8); beam('#a5a59d').add(at(0, q.up * 0.5), at(0, q.up), 10.6, 1.8); for (let k = 1; k <= 7; k++) for (const e of [-1, 1]) beam('#a9adae').add(at(e * 3, q.up * (0.45 + k * 0.07)), at(e * (12 + k * 6.5), 0.6), 0.12);
    }
    if (look.look === 'cable') for (const [i, dir] of [[a, 1], [b, -1]] as const) {
      for (const e of [-1, 1]) { const f = V(i, e * (w / 2 + 1), 0), t = V(i - dir, e * (w / 2 + 0.2), 34), m = f.clone().lerp(t, 0.86); beam('#d3d1c8').add(f, m, 1.9, 1.9); beam('#c9772f').add(m, t, 2, 2); foot(i, e * (w / 2 + 1), 2.6); for (let k = 1; k <= 9; k++) for (const q of [-1, 1]) { const s = V(i + q * Math.round(k * 0.62 * Math.max(1, (b - a) / 12)), e * (w / 2 - 0.1), 0.6); beam('#e4e4df').add(f.clone().lerp(t, 0.5 + k * 0.045), s, 0.14); } }
      beam('#d3d1c8').add(V(i, -w / 2 - 1, 0), V(i, w / 2 + 1, 0), 1.6, 1.6); const q = 0.62; beam('#d3d1c8').add(V(i, -w / 2 - 1, 0).lerp(V(i - dir, -w / 2, 34), q), V(i, w / 2 + 1, 0).lerp(V(i - dir, w / 2, 34), q), 1.4, 1.4);
    }
    // 두 교각 밑동에서 솟아 상판을 뚫고 올라가는 한 줄 아치
    if (look.mono) {
      if (ribbed.has(look.n)) return; ribbed.add(look.n); const { off, feet } = look.mono, lat = path.map((p) => field.route.nearest(p.x, p.z, 900)?.lateral ?? 1e9), spot = (v: number) => { for (let i = 1; i < lat.length; i++) if ((lat[i - 1] - v) * (lat[i] - v) <= 0 && Math.abs(lat[i] - lat[i - 1]) < 60) return i - 1 + (v - lat[i - 1]) / (lat[i] - lat[i - 1] || 1); return -1; };
      const [i0, i1] = feet.map(spot); if (i0 < 0 || i1 < 0) return; const n = 48, on = (i: number) => V(Math.floor(i), off, 0).lerp(V(Math.floor(i) + 1, off, 0), i - Math.floor(i)), y0 = field.water + 2, top = on((i0 + i1) / 2).y + (look.top ?? 15);
      const P = (k: number) => { const t = k / n, p = on(i0 + (i1 - i0) * t); p.y = y0 + (top - y0) * 4 * t * (1 - t); return p; };
      for (let k = 0; k < n; k++) { const p = P(k), e = 4 * Math.abs(k / n - 0.5) ** 2; beam(c).add(p, P(k + 1), 2.2, 2 + e * 1.6); const d = on(i0 + ((i1 - i0) * k) / n); if (k % 3 === 0 && p.y > d.y + 2.2) beam(c).add(p, d, 0.7); }
      return;
    }
    // 목상교: 넓은 콘크리트 아치 하나와 그 위에 둘씩 선 네모 기둥
    if (look.rib) {
      const lat = path.map((p) => field.route.nearest(p.x, p.z, 900)?.lateral ?? 1e9), spot = (v: number) => { for (let i = 1; i < lat.length; i++) if ((lat[i - 1] - v) * (lat[i] - v) <= 0 && Math.abs(lat[i] - lat[i - 1]) < 60) return i - 1 + (v - lat[i - 1]) / (lat[i] - lat[i - 1] || 1); return -1; }, [i0, i1] = look.rib.map(spot); if (i0 < 0 || i1 < 0) return;
      const n = 40, on = (i: number, l = 0, dy = 0) => V(Math.floor(i), l, dy).lerp(V(Math.floor(i) + 1, l, dy), i - Math.floor(i)), ground = (i: number) => { const p = on(i); return field.natural(p.x, p.z); }, road = field.route.nearest(on(i1).x, on(i1).z, 900)?.y ?? 0, y0 = Math.max(ground(i0) + 0.5, road + 1.2), y1 = Math.max(ground(i1) + 0.5, road + 4), top = on((i0 + i1) / 2).y - 2.3, at = (t: number) => i0 + (i1 - i0) * t, rise = (t: number) => { const b = y0 + (y1 - y0) * t; return b + (top - (y0 + y1) / 2) * 4 * t * (1 - t); };
      for (let k = 0; k < n; k++) { const P = (q: number) => { const p = on(at(q / n)); p.y = rise(q / n); return p; }; beam(c).add(P(k), P(k + 1), w * 0.62, 1.5 + 1.5 * Math.abs(2 * (k + 0.5) / n - 1) ** 2); }
      for (const t of [-0.02, 0.1, 0.21, 0.79, 0.9, 1.02]) { const d = on(at(t)), y = t < 0 || t > 1 ? ground(at(t)) - 2 : rise(t); if (d.y - y < 3) continue; for (const e of [-1, 1]) { const q = on(at(t), e * w * 0.24, -1.4), f = q.clone(); f.y = y; beam(c).add(f, q, 1.7, 1.5); } beam(c).add(on(at(t), -w * 0.36, -1.9), on(at(t), w * 0.36, -1.9), 1.5, 1.1); }
      return;
    }
    if (look.look === 'arch' || look.look === 'vault') for (const e of [-1, 1]) {
      const n = (b - a) * 2, H = look.look === 'arch' ? look.top ?? (b - a) * 8 * 0.2 : -(path[(a + b) >> 1].y - field.water - 4), P = (k: number) => { const t = k / n, i = a + (b - a) * t, i0 = Math.floor(i), p = V(i0, e * (w / 2 - 0.3), 0).lerp(V(i0 + 1, e * (w / 2 - 0.3), 0), i - i0), h = 4 * t * (1 - t); p.y += look.look === 'arch' ? H * h : H * (1 - h) - 1.4; return p; };
      for (let k = 0; k < n; k++) { beam(c).add(P(k), P(k + 1), 1.1, 1.4); if (k % 2 && k > 1) { const p = P(k), q = p.clone(), i = a + ((b - a) * k) / n; q.y = path[Math.round(i)].y; beam(c).add(p, q, look.look === 'arch' ? 0.18 : 0.8); } }
    }
    if (look.look === 'towers') { const top = look.top ?? 15, out = look.top ? 2 : 0; for (const i of [a - out * 2, b + out]) for (const e of [-1, 1]) { beam(c).add(V(i, e * (w / 2 + 1.6), -2), V(i, e * (w / 2 + 1.6), top), 3, 3); foot(i, e * (w / 2 + 1.6), 3.4); } }
    if ((look.look === 'girder' && (look.along || !look.posts)) || look.look === 'plain') { const mid = b - a > 14 ? [a, Math.round(a + (b - a) / 3), Math.round(a + ((b - a) * 2) / 3), b] : [a, b]; for (const i of mid) for (const e of [-1, 1]) { foot(i, e * w * 0.3, 2.2); } }
  };
  /** 구간에서 폭을 적은 찻길 다리의 짙은 바닥과 차선: 넓은 다리는 가운데 노란 두 줄과 차로마다 흰 점선, 한쪽만 다니는 다리는 가운데 점선 */
  const deckLanes = (path: Station[], w: number) => {
    const std = (color: string, k: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), white = std('#d2d2cc', 2), up = path.map((p) => ({ ...p, y: p.y + 0.02 })), e = w / 2 - 0.75; add(sweep(up, [[e + 0.25, 0], [-e - 0.25, 0]]), std('#54575a', 1));
    const line = (o: number, m: THREE.Material) => add(sweep(up.map((p) => ({ ...p, y: p.y + 0.015 })), [[o + 0.08, 0], [o - 0.08, 0]]), m), two = w > 12; for (const s of [-1, 1]) line(s * (e - 0.35), white); if (two) for (const s of [-1, 1]) line(s * 0.2, std('#c99a34', 2));
    const fine = resample(path.map((p) => [p.x, p.z] as P2), 1), pos: number[] = []; for (const o of two ? [-3.4, 3.4] : [0]) for (let i = 0; i + 4 < fine.length; i += 8) { const at = (k: number, l: number) => { const p = fine[k], u = Math.min(path.length - 1.001, (k / (fine.length - 1)) * (path.length - 1)), j = Math.floor(u); return [p.x - p.tz * l, path[j].y + (path[j + 1].y - path[j].y) * (u - j) + 0.04, p.z + p.tx * l]; }; pos.push(...at(i, o - 0.08), ...at(i, o + 0.08), ...at(i + 3, o - 0.08), ...at(i, o + 0.08), ...at(i + 3, o + 0.08), ...at(i + 3, o - 0.08)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(g, white);
  };
  /** 가로로 쌓은 콘크리트 판: 0.33m 마다 가는 줄, 어긋난 세로 이음매, 판마다 조금씩 다른 때. 무늬 한 장이 4m */
  const planked = (color: string) => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!, r = rng(5095); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 12; j++) { const y = (j * 512) / 12, h = 512 / 12; for (let i = 0; i < 2; i++) { const x = ((i + (j % 2) / 2) * 512) / 2; g.fillStyle = `rgba(40,34,20,${0.04 + r() * 0.08})`; g.fillRect(x, y, 256, h); if (x + 256 > 512) g.fillRect(x - 512, y, 256, h); g.fillStyle = 'rgba(30,26,18,.3)'; g.fillRect(x, y, 2, h); } g.fillStyle = 'rgba(28,24,16,.5)'; g.fillRect(0, y, 512, 3); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, y + 3, 512, 2); }
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, color, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  };
  /** 옹벽으로 막힌 굴다리: 상판 양 끝선을 따라 땅까지 내려온 벽과, 길 양옆의 안쪽 벽, 위 모서리의 비스듬한 턱 */
  const underpass = (path: Station[], w: number, q: NonNullable<CanalBridgeDef['box']>) => {
    const pos: number[] = [], uv: number[] = [], L = (path.length - 1) * Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z), quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => { const l = Math.hypot(b.x - a.x, b.z - a.z); for (const [p, u] of [[a, 0], [b, l], [c, l], [a, 0], [c, l], [d, 0]] as const) { pos.push(p.x, p.y, p.z); uv.push(u / 4, p.y / 4); } };
    const P = (d: number, e: number) => { const u = clamp((d / L) * (path.length - 1), 0, path.length - 1.001), i = Math.floor(u), a = path[i], b = path[i + 1], f = u - i, m = (k: 'x' | 'y' | 'z' | 'tx' | 'tz') => a[k] + (b[k] - a[k]) * f; return new THREE.Vector3(m('x') - m('tz') * e, m('y') - 1.3, m('z') + m('tx') * e); }, at = (p: THREE.Vector3) => field.route.nearest(p.x, p.z, q.reach + 40);
    const mouth: Record<string, THREE.Vector3> = {};
    for (const e of [-w / 2 + 0.5, w / 2 - 0.5]) {
      let last: THREE.Vector3 | null = null, was = 0;
      for (let d = 0; d <= L; d += 0.2) {
        const p = P(d, e), h = at(p), l = h?.lateral ?? 1e9; if (Math.abs(l) > q.reach) { last = null; continue; }
        const inside = l > q.lat[0] && l < q.lat[1], foot = (v: THREE.Vector3) => new THREE.Vector3(v.x, Math.min(field.height(v.x, v.z), h!.y) - 1.5, v.z);
        if (last && (was > q.lat[0] && was < q.lat[1]) !== inside) mouth[`${e > 0}${Math.abs(l - q.lat[0]) < Math.abs(l - q.lat[1])}`] = p;
        if (last && !inside) quad(foot(last), foot(p), p, last);
        last = p; was = l;
      }
    }
    for (const s of [true, false]) { const a = mouth[`true${s}`], b = mouth[`false${s}`], o = mouth[`true${!s}`]; if (!a || !b || !o) continue; const n = new THREE.Vector3(o.x - a.x, 0, o.z - a.z).normalize(), low = (v: THREE.Vector3, y: number) => new THREE.Vector3(v.x, v.y - y, v.z); if (q.planks) { const v = [low(a, 8), low(b, 8), b, a, low(a, 8), b], l = Math.hypot(b.x - a.x, b.z - a.z), i = [0, 1, 2, 0, 2, 3], m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(i.flatMap((k) => [v[k].x, v[k].y, v[k].z]), 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(i.flatMap((k) => [(k === 1 || k === 2 ? l : 0) / 4, v[k].y / 4]), 2)); m.computeVertexNormals(); add(m, planked(q.planks)); } else quad(low(a, 8), low(b, 8), b, a); quad(low(a, 0.9), low(b, 0.9), b.clone().addScaledVector(n, 1.4), a.clone().addScaledVector(n, 1.4)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); add(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, color: '#aaa69b', side: THREE.DoubleSide })));
  };
  const groups = new Map<string, P2[][]>();
  const shaped = field.data.def.bridges ?? [], from = field.data.part?.from ?? 0;
  const fits = (q: CanalBridgeDef, name: string, line: P2[]) => q.n === name && (!q.on || line.some(([x, z]) => { const h = field.route.nearest(x, z, 60); return !!h && h.s + from > q.on![0] && h.s + from < q.on![1]; }));
  // 등급 표에 없는 고속도로(motorway)는 폭이 3m 로 나와 빠진다. 구간 자료에 폭(w)을 적은 다리는 그린다
  const widths = field.data.def.deckWidths ?? {};
  for (const r of roads) if (r.b && !field.data.def.overpass?.only?.includes(r.n) && (roadWidth(r.k) >= 6 || widths[`${r.n}|${r.k}`] || shaped.some((q) => q.w && fits(q, r.n, pairs(r.p))))) {
    if (shaped.some((q) => q.own && q.n === r.n)) continue; const k = `${r.n || r.k}|${r.k}`;
    groups.set(k, [...(groups.get(k) ?? []), pairs(r.p)]);
  }
  const extra = new Map<string, BeamBatch>(), beam = (c: string) => { let b = extra.get(c); if (!b) extra.set(c, (b = new BeamBatch())); return b; };
  const lined: LineDeck[] = [];
  /** 다리 포장을 양 끝에서 3m 더 뻗어 땅의 찻길과 틈 없이 겹친다. 뻗은 끝은 땅에 눕힌다 */
  const apron = (path: Station[]) => { const out = path.map((p) => ({ ...p, y: p.y + 0.05 })), a = out[0], b = out[out.length - 1], far = (p: Station, e: number) => { const x = p.x + p.tx * 3 * e, z = p.z + p.tz * 3 * e; return { ...p, x, z, y: Math.min(p.y, field.height(x, z) + 0.06) }; }; return [far(a, -1), ...out, far(b, 1)]; };
  for (const [key, list] of groups) for (const c of chains(list)) {
    if (pace.due) await pace.rest(); const reach = field.data.def.deckReach?.[key.split('|')[0]]; if (reach) for (const [i, j] of [[0, 1], [c.length - 1, c.length - 2]]) { const [x, z] = c[i], [u, v] = c[j], d = Math.hypot(x - u, z - v); c[i] = [x + ((x - u) * reach) / d, z + ((z - v) * reach) / d]; }
    const L = lengthOf(c), kind = key.split('|')[1];
    const path = resample(c, 8), n = path.length, over_ = shaped.find((q) => q.shift && q.n === key.split('|')[0])?.shift; if (over_) for (const p of path) { const e = p.tz > 0 ? 1 : -1; p.x -= p.tz * e * over_; p.z += p.tx * e * over_; } if (ownDeck(field, key.split('|')[0], path) || (field.data.def.id === 'namhangang' && ownSpan(key.split('|')[0], path))) continue;
    // 자전거길을 실제로 넘어가는 다리만 높이 띄운다. 나란히 가는 다리는 양쪽 도로 높이를 잇는다
    const side = path.map((p) => { const h = field.route.nearest(p.x, p.z, 60); return h ? Math.sign(h.lateral) * (h.d < 40 ? 1 : 0) : 0; }), crossing = side.includes(1) && side.includes(-1);
    if (L < 60 && !crossing && !field.data.def.shortBridges) continue;
    // along 을 적은 다리: 노선 거리로 잰 높이. 범위 밖의 다리에는 모양도 적용하지 않는다
    const off = field.data.part?.from ?? 0, beside = (q: CanalBridgeDef) => path.map((p) => { const h = field.route.nearest(p.x, p.z, 60); return h && h.s + off >= q.along![0][0] && h.s + off <= q.along![q.along!.length - 1][0] ? h : null; });
    const look = shaped.find((q) => fits(q, key.split('|')[0], c) && (!q.along || beside(q).some(Boolean))), line = look?.along;
    if (look?.nudge && line) beside(look).forEach((h, i) => { if (!h) return; const q = field.route.at(h.s), s = h.s + off, k = Math.min(1, Math.min(s - line[0][0], line[line.length - 1][0] - s) / 30) * look.nudge!; path[i].x -= q.tz * k; path[i].z += q.tx * k; });
    // 지도 선이 어긋난 토막은 참고 자료에서 잰 옆 거리로 옮긴다. 양 끝 40m 에서 지도 선으로 돌아간다
    if (look?.boxDeck?.lat && line) { const l = look.boxDeck.lat, a = l[0], b = l[l.length - 1]; beside(look).forEach((h, i) => { if (!h) return; const s = h.s + off, k = clamp(Math.min(s - a[0] + 40, b[0] + 40 - s) / 40, 0, 1); if (!k) return; const j = Math.max(1, l.findIndex((q) => q[0] >= s)), [s0, l0] = l[j - 1], [s1, l1] = l[Math.min(j, l.length - 1)], want = s >= b[0] ? b[1] : l0 + ((l1 - l0) * clamp(s - s0, 0, s1 - s0)) / (s1 - s0 || 1), q = field.route.offset(h.s, h.lateral + (want - h.lateral) * k); path[i].x = q.x; path[i].z = q.z; }); path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; }); }
    for (const [x, z, slide] of look?.boxDeck?.near ?? []) if (slide && path.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) path.forEach((p) => { const k = slide * clamp((150 - Math.hypot(p.x - x, p.z - z)) / 90, 0, 1), s = p.tx > 0 ? 1 : -1; p.x -= p.tz * k * s; p.z += p.tx * k * s; });
    const hits = line && beside(look);
    if (L < 60 && !crossing && !look) continue;
    // 옹벽 굴다리: 옹벽이 이어지는 범위는 상판 끝선이 곧고 평평하다
    if (look?.box) {
      const near = path.flatMap((p, i) => ((field.route.nearest(p.x, p.z, look.box!.reach + 40)?.d ?? 1e9) < look.box!.reach ? [i] : [])), i0 = near[0], m = near.length - 1;
      if (m > 0) { const a = { ...path[i0] }, dx = path[i0 + m].x - a.x, dz = path[i0 + m].z - a.z, l = Math.hypot(dx, dz); for (let i = 0; i <= m; i++) Object.assign(path[i0 + i], { x: a.x + (dx * i) / m, z: a.z + (dz * i) / m, tx: dx / l, tz: dz / l }); }
    }
    const g = path.map((p) => field.height(p.x, p.z));
    const a = Math.max(g[0], field.water + 5), b = Math.max(g[n - 1], field.water + 5);
    const y = path.map((p, i) => {
      const t = i / (n - 1), arc = Math.min(1, Math.min(t, 1 - t) * L / 90);
      let v = a + (b - a) * t + 0.3;
      if (L > 60) v = Math.max(v, field.water + 5 + Math.max(0, (L > 180 ? 7 : 0) + (crossing ? 0 : field.data.sunk?.(p.x, p.z) ?? 0)) * arc);
      const r = field.route.nearest(p.x, p.z, look?.box ? look.box.reach + 40 : 60);
      if (r && crossing) v = Math.max(v, r.y + (look?.box ? look.box.clear + 1.5 : look?.boxDeck?.clear ?? 7.5) - Math.max(0, r.d - (look?.box?.reach ?? 12)) * 0.12);
      // 뱃길 위에서는 배가 지나는 높이까지 올린다. 물가에서 땅으로 완만하게 내려온다
      if (Array.isArray(look?.deck)) { const l = field.route.nearest(p.x, p.z, 900)?.lateral, d = look.deck; if (l !== undefined && l > d[0][0] && l < d[d.length - 1][0]) { const k = d.findIndex(([a]) => a >= l), [a0, h0] = d[k - 1], [a1, h1] = d[k]; v = Math.max(v, field.water + h0 + ((h1 - h0) * (l - a0)) / (a1 - a0)); } }
      else if (look) { const wet = field.shore(p.x, p.z); v = Math.max(v, field.water + look.h - Math.max(0, wet) * 0.07); }
      if (look?.land && r) v = Math.max(v, r.y + look.land); // 옹벽 오르막 꼭대기에 닿는 다리
      return Math.max(v, i && i < n - 1 ? g[i] + 0.3 : g[i] + 0.12);
    });
    if (line && hits) {
      const rise = (s: number) => { const k = Math.max(1, line.findIndex(([a]) => a >= s)), [a0, h0] = line[k - 1], [a1, h1] = line[Math.min(k, line.length - 1)]; return h0 + ((h1 - h0) * clamp(s - a0, 0, a1 - a0)) / (a1 - a0 || 1); };
      hits.forEach((h, i) => { if (h) y[i] = h.y + rise(h.s + off); }); const i0 = hits.findIndex(Boolean), i1 = hits.length - 1 - [...hits].reverse().findIndex(Boolean);
      for (let i = 0; i < i0; i++) y[i] = g[0] + 0.12 + ((y[i0] - g[0] - 0.12) * i) / i0; for (let i = i1 + 1; i < n; i++) y[i] = y[i1] + ((g[n - 1] + 0.12 - y[i1]) * (i - i1)) / (n - 1 - i1);
      for (let i = i0; i <= i1; i++) if (!hits[i]) y[i] = y[i - 1];
    }
    smooth(y, look ? (line ? 2 : 14) : 3);
    path.forEach((p, i) => { p.y = y[i]; });
    // 옹벽 오르막에 닿는 다리: 노선에 가까운 끝을 옹벽 안까지 곧게 잇는다. 이은 데는 옹벽 쪽 상판(ara-r38 의 ramp-fill) 밑으로 들어간다
    if (look?.land) { const far = (p: Station) => field.route.nearest(p.x, p.z, 200)?.d ?? 1e9, head = far(path[0]) < far(path[path.length - 1]), p = head ? path[0] : path[path.length - 1], k = head ? -1 : 1, more = { ...p, x: p.x + p.tx * 7.9 * k, z: p.z + p.tz * 7.9 * k, y: p.y - 0.15 }; if (head) path.unshift(more); else path.push(more); }
    const w = look?.w ?? widths[key] ?? roadWidth(kind) + 1.4;
    const over = look && path.map((p) => field.shore(p.x, p.z) < -2), tone = typeof look?.deck === 'string' ? look.deck : look?.tint ?? look?.color, paint = tone ? grey ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, color: tone }), 0.6, 0, true) : weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color: tone })) : concrete, box_ = look?.look === 'haunch' && over ? haunch(field, path, over, w, look) : null;
    if (look?.boxDeck) buildBoxDeck(field, look.boxDeck, path, w, path.map((p) => { const h = field.route.nearest(p.x, p.z, 60); return h ? h.s + off : null; }), (o) => group.add(o)); else if (box_) { props.push(...box_.piers); add(box_.deck, paint); } else if (look?.split) { const a = look.split, b = w - a - 1.3, at = (m: number, q: P2[]) => q.map(([u, v]) => [u + m, v] as P2); add(sweep(path, at(-w / 2 + a / 2, deckSection(a, 0.9)), 1, true), paint); add(sweep(path, at(w / 2 - b / 2, [[-b / 2, 0], [b / 2, 0], [b / 2, -0.7], [b / 2 - 3, -2.4], [-b / 2 + 1.6, -2.4], [-b / 2, -0.7]]), 1, true), paint); if (look.land) add(sweep(path, at(-w / 2 + a + 0.65, [[-0.75, -0.06], [0.75, -0.06], [0.75, -0.4], [-0.75, -0.4]]), 1, true), paint); } else if (look?.soffit) under(look, path, w, paint); else if (field.data.def.steelDecks?.includes(key.split('|')[0])) steelDeck(path, w, key.startsWith('목행대교') ? { color: '#3f9c94' } : key.startsWith('용담대교') ? { color: '#2d2e2f' } : undefined, key.startsWith('용담대교') ? paint : undefined); else add(sweep(path, deckSection(w, look?.look === 'girder' ? 2.8 : look?.top && look.look === 'towers' ? 5 : 1.5), 1, true), paint);
    if (widths[key] >= 9 && kind !== 'cycleway') deckLanes(path, w);
    const marked = !!field.data.def.deckLines && !look?.lanes && /^(motorway|trunk|primary|secondary)/.test(kind);
    if (look && over && !look.boxDeck && !look.posts?.near) crown(look, path, over, w);
    for (const [a, b] of look?.split ? [[-w / 2 + 0.3, -w / 2 + look.split - 0.3], [-w / 2 + look.split + 1.5, w / 2 - 0.6]] : [[-w / 2 + 0.6, w / 2 - 0.6]]) add(sweep(marked ? apron(path) : path.map((p) => ({ ...p, y: p.y + 0.05 })), [[a, 0], [b, 0]]), kind === 'cycleway' ? concrete : asphalt);
    if (look?.lanes) { const v: number[] = [], P = (i: number, t: number, l: number) => { const a = path[i], b = path[i + 1]; return [a.x + (b.x - a.x) * t - a.tz * l, a.y + (b.y - a.y) * t + 0.08, a.z + (b.z - a.z) * t + a.tx * l]; }; look.lanes.forEach((ls, k) => { for (const l of ls) for (let i = 0; i + 1 < path.length; i++) { const e = k ? 0.4 : 1, [a, b, c, d] = [P(i, 0, l - 0.09), P(i, 0, l + 0.09), P(i, e, l + 0.09), P(i, e, l - 0.09)]; v.push(...a, ...b, ...c, ...a, ...c, ...d); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#cfcdc4', roughness: 0.9, metalness: 0, side: THREE.DoubleSide }))); }
    const curb = look?.curb ?? 0.95; if (curb) for (const s of [-1, 1]) add(sweep(path, ([[-0.15, 0], [-0.15, curb], [0.15, curb], [0.15, 0]] as P2[]).map(([u, v]) => [u + s * (w / 2 - 0.2), v] as P2), 1, true), look?.piers ? paint : concrete);
    if (marked) { lined.push({ path, w, kind }); for (const p of [path[0], path[n - 1]]) props.push(box(w - 1.2, 0.02, 0.5, '#a5a195', T(p.x, p.y + 0.065, p.z, Math.atan2(p.tx, p.tz)))); }
    if (look?.boxDeck) continue;
    const set = hits && look?.pierAt, near = set ? hits.reduce((m, h, i) => (h && (m < 0 || Math.abs(h.s + off - set[0]) < Math.abs(hits[m]!.s + off - set[0])) ? i : m), -1) : -1;
    if (look?.rail) {
      const at = (d: number, l: number, h: number) => { const f = Math.min(path.length - 1.001, d / 8), i = Math.floor(f), t = f - i, p = path[i], q = path[i + 1]; return new THREE.Vector3(p.x + (q.x - p.x) * t - p.tz * l, p.y + (q.y - p.y) * t + h, p.z + (q.z - p.z) * t + p.tx * l); }, end = (path.length - 1) * 8, r = beam('#c3c8c8'), e = w / 2 - 0.2;
      for (const s of [-1, 1]) { for (let d = 0; d < end; d += 2) { r.add(at(d, s * e, 0.9), at(d, s * e, 1.55), 0.07); for (const h of [1.25, 1.55]) r.add(at(d, s * e, h), at(Math.min(end, d + 2), s * e, h), 0.07); } for (let d = s > 0 ? 0 : look.rail / 2; d < end; d += look.rail) { r.add(at(d, s * e, 0.9), at(d, s * e, 9.4), 0.14); r.add(at(d, s * e, 9.3), at(d, s * (e - 2.2), 9.6), 0.1); r.add(at(d, s * (e - 1.7), 9.5), at(d, s * (e - 2.7), 9.62), 0.28, 0.1); } }
    }
    if (set && near >= 0) { const every = Math.max(1, Math.round(set[1] / 8)); support(path.slice(near % every), w, every, 1.5, undefined, set[2]); } else if (look?.posts && (hits || look.posts.near)) columns(look, path, hits || [], off, w); else if (look?.box) underpass(path, w, look.box);
    if (!look?.bare) support(path, w, 5, 1.5, look ? (p) => field.shore(p.x, p.z) < -3 || !!box_?.near(path.indexOf(p)) : undefined, 0, look?.look === 'plain' && look.round, !look && !!field.data.def.slantPiers);
  }

  if (lined.length) group.add(...deckLines(lined));

  // --- 철도 ---
  if (field.data.def.railway) {
    const real = rails.filter((r) => !r.platform && !field.data.def.ownRails?.some(([x, z]) => Math.hypot(r.p[0] - x, r.p[1] - z) < 1)), built = buildRailway(field, chains(real.map((r) => pairs(r.p))), real); group.add(built.group);
    if (props.length) add(merge(props), stone()); for (const [c, b] of extra) group.add(b.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, color: c }))));
    return { group, line: built.line };
  }
  if (pace.due) await pace.rest();
  const ground = !!field.data.def.railOnGround;
  if (ground) {
    // 땅 위의 공항철도와, 뱃길을 넘어가는 인천 2호선 고가(다리 표시가 있는 선로)
    const twin: Station[][] = [], steel = new BeamBatch(), near = (p: Station) => field.route.nearest(p.x, p.z, 700); let best: Station[] = [];
    for (const high of [0, 1] as const) for (const c of chains(rails.filter((r) => !r.platform && !r.t && (r.b ?? 0) === high).map((r) => pairs(r.p)))) {
      let run: Station[] = []; const runs: Station[][] = []; for (const p of [...resample(c, 10), null]) { if (p && near(p)) run.push(p); else { if (run.length > 3) runs.push(run); run = []; } }
      // 두 선로가 나란한 고가는 상판 하나로 합친다(지점 27 자료: 상판과 교각이 하나)
      if (high && field.data.def.railSpan) twin.push(...runs);
      for (const path of high && field.data.def.railSpan ? [] : runs) lay(path, high, false);
    }
    const pool = twin.sort((a, b) => b.length - a.length), used = new Set<Station[]>();
    for (const a of pool) {
      if (used.has(a)) continue; used.add(a); const near = (p: Station, q: Station[]) => q.reduce((m, v) => { const d = Math.hypot(v.x - p.x, v.z - p.z); return d < m.d ? { d, v } : m; }, { d: 1e9, v: q[0] });
      const m = a[a.length >> 1], mate = pool.find((b) => !used.has(b) && near(m, b).d < 10); if (!mate) { lay(a, 1, false); continue; }
      used.add(mate); lay(a.map((p) => { const { d, v } = near(p, mate); if (d > 12) return p; const o = ((v.x - p.x) * -p.tz + (v.z - p.z) * p.tx) / 2; return { ...p, x: p.x - p.tz * o, z: p.z + p.tx * o }; }), 1, true);
    }
    function lay(path: Station[], high: 0 | 1, wide: boolean) {
        const W = wide ? 4.2 : 2.2;
        const y = smooth(path.map((p) => { const g = field.natural(p.x, p.z); const sp = field.data.def.railSpan, tall = sp && p.x > sp.x[0] && p.x < sp.x[1]; return high ? Math.max(g + 8, field.water + (tall ? sp.h - Math.max(0, field.shore(p.x, p.z) - 40) * 0.05 : 15)) : g + 0.5; }), high ? 60 : 40); path.forEach((p, i) => { p.y = high ? y[i] : Math.max(y[i], field.height(p.x, p.z) + 0.15); });
        const sp = field.data.def.railSpan;
        if (high && sp && path.some((p) => p.x > sp.x[0] && p.x < sp.x[1])) {
          const lat = path.map((p) => field.route.nearest(p.x, p.z, 700)?.lateral ?? 1e9), at = sp.piers.map((l) => lat.reduce((m, v, k) => (Math.abs(v - l) < Math.abs(lat[m] - l) ? k : m), 0));
          for (const i of at) {
            const p = path[i], ry = Math.atan2(p.tx, p.tz), low = Math.min(field.natural(p.x, p.z), field.water) - 3; props.push(box(wide ? 4.6 : 3.4, p.y - 5 - low, 2.8, '#b7b4aa', T(p.x, (p.y - 5 + low) / 2, p.z, ry)));
            const at = (n: number) => { const u = i + n / 8, k = Math.min(path.length - 2, Math.max(0, Math.floor(u))), f = u - k, a = path[k], b = path[k + 1], d = 2.2 + 3.3 * (1 - Math.min(1, Math.abs(n) / 36)) ** 1.7, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f; return ([[-W + 0.75, -2.1], [W - 0.75, -2.1], [W - 1.1, -d], [1.1 - W, -d]] as const).map(([l, h]) => [x - a.tz * l, y + h, z + a.tx * l]); }, tri: number[] = [];
            for (let n = -36; n < 36; n++) { if (i + n / 8 < 0 || i + (n + 1) / 8 > path.length - 1) continue; const q = at(n), v = at(n + 1); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; tri.push(...q[j], ...q[k], ...v[j], ...q[k], ...v[k], ...v[j]); } }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((tri.length / 3) * 2), 2)); g.computeVertexNormals(); add(g, concrete);
          }
        }
        if (high) { add(sweep(path, [[-W, 0], [W, 0], [W, -0.35], [W - 0.7, -0.8], [W - 0.75, -2.2], [0.75 - W, -2.2], [0.7 - W, -0.8], [-W, -0.35]], 1, true), concrete); for (const e of [-1, 1]) add(sweep(path, ([[-0.12, 0], [-0.12, 1], [0.12, 1], [0.12, 0]] as P2[]).map(([u, v]) => [u + e * (W - 0.1), v] as P2), 1, true), concrete); support(path, 4, 5, wide ? 3.8 : 2.4, (p) => field.shore(p.x, p.z) < -3 || !!(sp && p.x > sp.x[0] && p.x < sp.x[1] && Math.abs(field.route.nearest(p.x, p.z, 700)?.lateral ?? 1e9) < 60)); }
        else { add(sweep(path, [[-2.6, -0.5], [-1.7, 0], [1.7, 0], [2.6, -0.5]]), weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: '#8a8378' }))); if (path.length > best.length) best = path; for (let i = 2; i < path.length; i += 5) { const p = path[i]; props.push(box(0.24, 7.4, 0.24, '#7d8587', T(p.x - p.tz * 2.9, p.y + 3.6, p.z + p.tx * 2.9, Math.atan2(p.tx, p.tz))), box(3.4, 0.12, 0.12, '#7d8587', T(p.x - p.tz * 1.3, p.y + 6.4, p.z + p.tx * 1.3, Math.atan2(p.tx, p.tz)))); } }
        for (const u of wide ? [-2.62, -1.18, 1.18, 2.62] : [-0.72, 0.72]) for (let i = 0; i < path.length - 1; i++) { const q = (p: Station) => new THREE.Vector3(p.x - p.tz * u, p.y + 0.14, p.z + p.tx * u); steel.add(q(path[i]), q(path[i + 1]), 0.12, 0.18); }
    }
    group.add(steel.build(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color: '#6e6a66' }), false));
    if (best.length > 30) { const n = best.length - 1, at = (s: number): Station => { const f = clamp(s / 10, 0, n - 0.001), i = Math.floor(f), t = f - i, a = best[i], b = best[i + 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: a.tx + (b.tx - a.tx) * t, tz: a.tz + (b.tz - a.tz) * t }; }; if (props.length) add(merge(props), weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true }))); for (const [c, b] of extra) group.add(b.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, color: c })))); return { group, line: { path: best, length: n * 10, at, nearest: (x: number, z: number) => { let d0 = Infinity, k = 0; best.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < d0) { d0 = d; k = i; } }); return { s: k * 10, p: best[k], d: d0 }; } } as RailLine }; }
  }
  const main = ground ? [] : chains(rails.filter((r) => !r.platform && !r.t).map((r) => pairs(r.p)));
  const longest = main.reduce((a, b) => (lengthOf(b) > lengthOf(a) ? b : a), main[0]);
  let line: RailLine | null = null;
  const profile: Station[] = longest ? resample(longest, 10) : [];
  if (profile.length > 2) {
    if (profile[0].x > profile[profile.length - 1].x) { profile.reverse(); profile.forEach((p) => { p.tx *= -1; p.tz *= -1; }); }
    const y = smooth(profile.map((p) => clamp(field.natural(p.x, p.z) + 7, field.water + 17, field.water + 34)), 160);
    if (pace.due) await pace.rest(); const lv = big?.level;
    if (lv) {
      // 다리 앞뒤 250m 에 걸쳐 자전거길 높이로 내려온다
      profile.forEach((p, i) => { const h = field.route.nearest(p.x, p.z, 130); if (!h) return; const k = 1 - clamp(Math.max(lv.from - h.s, h.s - lv.to, 0) / 250, 0, 1); y[i] += (h.y + lv.dy - y[i]) * k * k * (3 - 2 * k); });
      for (const q of big?.low ?? []) profile.forEach((p, i) => { const h = field.route.nearest(p.x, p.z, 60); if (!h) return; const k = 1 - clamp(Math.max(q.from - h.s, h.s - q.to, 0) / 90, 0, 1); y[i] += (h.y + q.dy - y[i]) * k * k * (3 - 2 * k); });
      // 역 구내: 적어 둔 레일 높이에 맞춘다
      const gl = big?.grade?.line; if (gl) profile.forEach((p, i) => { const h = field.route.nearest(p.x, p.z, 130); if (!h) return; const [a, b] = [gl[0][0], gl[gl.length - 1][0]], k = 1 - clamp(Math.max(a - h.s, h.s - b, 0) / 70, 0, 1); if (k <= 0) return; let j = 1; while (j < gl.length - 1 && gl[j][0] < h.s) j++; const [s0, y0] = gl[j - 1], [s1, y1] = gl[j]; y[i] += (y0 + (y1 - y0) * clamp((h.s - s0) / (s1 - s0), 0, 1) - y[i]) * k * k * (3 - 2 * k); });
      smooth(y, 12);
    }
    profile.forEach((p, i) => { p.y = y[i]; });
    const at = (s: number): Station => {
      const f = clamp(s / 10, 0, profile.length - 1.001), i = Math.floor(f), t = f - i, a = profile[i], b = profile[i + 1];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: a.tx + (b.tx - a.tx) * t, tz: a.tz + (b.tz - a.tz) * t };
    };
    const nearest = (x: number, z: number) => {
      let best = Infinity, k = 0;
      profile.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; k = i; } });
      return { s: k * 10, p: profile[k], d: best };
    };
    line = { path: profile, length: (profile.length - 1) * 10, at, nearest };
    const steel = new BeamBatch();
    // 두 선로의 가운데: 기준 선로에서 옆으로 얼마나 떨어졌는지
    const twin = (s: number) => {
      const p = at(s), off: number[] = [];
      for (const c of main) if (c !== longest) for (const [x, z] of c) if (Math.abs((x - p.x) * p.tx + (z - p.z) * p.tz) < 60) { const l = (z - p.z) * p.tx - (x - p.x) * p.tz; if (Math.abs(l) < 9) off.push(l); }
      return off.length ? off.reduce((a, b) => a + b, 0) / off.length / 2 : 0;
    };
    let river: [number, number] = [0, -1];
    if (big) {
      // 북한강을 건너는 콘크리트 상자형교: 교각 위가 두껍고 가운데가 얇다. 교각 간격은 사진에서 어림한 값
      const o = field.route.offset(big.s, big.lateral), s0 = nearest(o.x, o.z).s, pos: number[] = [];
      river = [s0 - 10, s0 + big.spans * big.span + 10];
      const mid = twin(s0 + (big.spans * big.span) / 2), N = 14;
      const ring = (s: number, u: number) => {
        const p = at(s), d = 3 + 4.4 * (2 * u - 1) ** 2;
        return ([[-5.6, 0.1], [5.6, 0.1], [5.6, -0.5], [3.1, -1.1], [2.9, -d], [-2.9, -d], [-3.1, -1.1], [-5.6, -0.5]] as P2[]).map(([l, y]) => [p.x - p.tz * (l + mid), p.y + y, p.z + p.tx * (l + mid)]);
      };
      for (let k = 0; k < big.spans; k++) {
        for (let i = 0; i < N; i++) {
          const a = ring(s0 + (k + i / N) * big.span, i / N), b = ring(s0 + (k + (i + 1) / N) * big.span, (i + 1) / N);
          for (let j = 0; j < 8; j++) { const q = (j + 1) % 8; pos.push(...a[j], ...a[q], ...b[j], ...a[q], ...b[q], ...b[j]); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      add(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, color: '#aeaba2', side: THREE.DoubleSide })));
      for (let k = 0; k <= big.spans; k++) {
        const p = at(s0 + k * big.span), x = p.x - p.tz * mid, z = p.z + p.tx * mid, ry = Math.atan2(p.tx, p.tz);
        const bottom = Math.min(field.natural(x, z), field.water) - 5, h = p.y - 7.3 - bottom;
        if (h < 1) continue;
        props.push(box(7.6, h, 4.2, '#a9a69c', T(x, bottom + h / 2, z, ry)));
        if (field.natural(x, z) < field.water) props.push(box(12, 1.5, 8.5, '#6f6d66', T(x, field.water + 0.1, z, ry)));
      }
      for (const e of [-5.4, 5.4]) for (let s = s0; s < s0 + big.spans * big.span; s += 10) {
        const p = at(s), q = at(s + 10), v = (c: Station, y: number) => new THREE.Vector3(c.x - c.tz * (e + mid), c.y + y, c.z + c.tx * (e + mid));
        steel.add(v(p, 1.1), v(q, 1.1), 0.06); steel.add(v(p, 0.6), v(q, 0.6), 0.05);
      }
    }
    const inRiver = (p: Station) => { const s = nearest(p.x, p.z).s; return s > river[0] && s < river[1]; };
    // 역 구간은 역 모형의 바닥판이 대신한다
    const stops = field.data.def.landmarks.filter((l) => l.kind === 'rail-station').map((l) => { const [x, z] = toLocal(field.data.vector.origin, l.lat!, l.lon!); return nearest(x, z).s; });
    const bare = (p: Station) => { const b = big?.grade?.bare; if (!b) return false; const h = field.route.nearest(p.x, p.z, 130); return !!h && b.some(([a, c]) => h.s > a && h.s < c); };
    const atStation = (p: Station) => { const s = nearest(p.x, p.z).s; return stops.some((q) => Math.abs(s - q) < 74); };
    for (const c of main) {
      if (pace.due) await pace.rest(); const path = resample(c, 10);
      if (path.length < 3) continue;
      for (const p of path) { if (pace.due) await pace.rest(); p.y = nearest(p.x, p.z).p.y; }
      let run: Station[] = [];
      for (const p of [...path, null]) {
        if (p && !atStation(p) && !bare(p)) { run.push(p); continue; }
        if (run.length > 1) { const main = nearest(path[0].x, path[0].z).d < 7; add(sweep(run, deckSection(5.4, main ? 0.55 : 1.7), 1, true), concrete); if (main) add(sweep(run.map((p) => ({ ...p, y: p.y - 0.5 })), [[-2, 0], [2, 0], [1.6, -2.7], [-1.6, -2.7]], 1, true), concrete); }
        run = [];
      }
      for (const u of [-0.72, 0.72]) for (let i = 0; i < path.length - 1; i++) {
        if (pace.due) await pace.rest(); if ((atStation(path[i]) && nearest(path[i].x, path[i].z).d > 6) || bare(path[i])) continue; // 승강장 밖 선로는 역 모형과 겹친다
        const q = (p: Station) => new THREE.Vector3(p.x - p.tz * u, p.y + 0.12, p.z + p.tx * u);
        steel.add(q(path[i]), q(path[i + 1]), 0.12, 0.2);
      }
      // 두 선로를 함께 받치는 둥근 교각(참고 자료 18번)
      if (nearest(path[0].x, path[0].z).d < 1) for (let i = 3; i < path.length - 1; i += 3) {
        if (pace.due) await pace.rest(); const p = path[i]; if (inRiver(p) || atStation(p) || bare(p)) continue;
        const m = twin(nearest(p.x, p.z).s), x = p.x - p.tz * m, z = p.z + p.tx * m, bottom = Math.min(field.natural(x, z), field.water + 20) - 4, h = p.y - 3.9 - bottom, r = field.route.nearest(x, z, 7), ry = Math.atan2(p.tx, p.tz);
        if (h < 4.6 || r) continue;
        props.push(cyl(1, 1, h, 24, '#9f9c93', T(x, bottom + h / 2, z, ry, 0, 0, 2.6, 1, 3.3)), box(8.6, 0.7, 3.4, '#a6a39a', T(x, p.y - 3.55, z, ry)));
      }
      // 전차선 기둥
      const own = big?.mast ? path.reduce((b, p, i) => { const h = field.route.nearest(p.x, p.z, 40), d = h ? Math.abs(h.s - big.mast!) : 1e9; return d < b[0] ? [d, i] : b; }, [1e9, 2])[1] : 2;
      for (let i = own % 5; i < path.length; i += 5) {
        if (pace.due) await pace.rest(); const p = path[i];
        if (nearest(p.x, p.z).d > 1 || bare(p)) continue;
        const ry = Math.atan2(p.tx, p.tz), m = twin(nearest(p.x, p.z).s);
        for (const e of [-5.2, 5.2]) props.push(box(0.26, 7.6, 0.26, '#6d7679', T(p.x - p.tz * (m + e), p.y + 3.7, p.z + p.tx * (m + e), ry)));
        for (const y of [6.5, 7.2]) props.push(box(10.4, 0.16, 0.16, '#6d7679', T(p.x - p.tz * m, p.y + y, p.z + p.tx * m, ry)));
      }
    }
    for (const q of big?.parapet ?? []) {
      // 자전거길 쪽 가장자리의 난간: 콘크리트 턱 위에 흰 장식 난간(42번)이나 회색 가로살(45번)
      const b = new BeamBatch(), white = q.look === 'white', W = 5.3;
      for (let s = 0; s < line.length - 2; s += 2) {
        const p = at(s), n = at(s + 2), h = field.route.nearest(p.x, p.z, 60); if (!h || h.s < q.from || h.s > q.to) continue;
        const m = twin(s), v = (c: Station, e: number, y: number) => new THREE.Vector3(c.x - c.tz * (m + e), c.y + y, c.z + c.tx * (m + e)), e = Math.hypot(v(p, W, 0).x - field.route.at(h.s).x, v(p, W, 0).z - field.route.at(h.s).z) < Math.hypot(v(p, -W, 0).x - field.route.at(h.s).x, v(p, -W, 0).z - field.route.at(h.s).z) ? W : -W, c = (t: number, y: number) => v(p, e, y).lerp(v(n, e, y), t);
        b.add(c(0, 0), c(0, white ? 1.25 : 1.4), white ? 0.12 : 0.08); for (const y of white ? [0.18, 1.15] : [0.2, 0.75, 1.36]) b.add(c(0, y), c(1, y), 0.06);
        if (white) for (const t of [0.27, 0.73]) { const N = 8, o = (k: number) => { const a = (k / N) * Math.PI * 2; return c(t + Math.cos(a) * 0.17, 0.66 + Math.sin(a) * 0.36); }; for (let k = 0; k < N; k++) b.add(o(k), o(k + 1), 0.04); b.add(c(t, 0.18), c(t, 1.15), 0.035); b.add(c(t - 0.23, 0.66), c(t + 0.23, 0.66), 0.035); }
        else for (let k = 1; k < 10; k++) b.add(c(k / 10, 0.2), c(k / 10, 1.36), 0.025);
      }
      group.add(b.build(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: white ? '#d9dbd6' : '#8f9592' })));
    }
    if (pace.due) await pace.rest(); const bar = big?.barrier;
    if (bar) {
      const posts = new BeamBatch(), panes: number[] = [];
      for (let s = 0; s < line.length - 2.5; s += 2.5) {
        const p = at(s), q = at(s + 2.5), h = field.route.nearest(p.x, p.z, 60); if (!h || h.s < bar.from || h.s > bar.to || atStation(p)) continue;
        const m = twin(s); for (const e of [-4.5, 4.5]) {
          const v = (c: Station, y: number) => new THREE.Vector3(c.x - c.tz * (m + e), c.y + y, c.z + c.tx * (m + e)), a = v(p, 0.3), b = v(q, 0.3), c = v(q, 2.5), d = v(p, 2.5);
          posts.add(v(p, 0), v(p, 2.6), 0.09); posts.add(d, c, 0.09); posts.add(v(p, 0.15), v(q, 0.15), 0.12, 0.34); posts.add(v(p, 1.4), v(q, 1.4), 0.05);
          for (const o of [a, b, c, a, c, d]) panes.push(o.x, o.y, o.z);
        }
      }
      if (panes.length) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(panes, 3)); g.computeVertexNormals();
        group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, color: '#7fb0a8', transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false })), posts.build(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#a3b3b1' }), false));
      }
    }
    if (pace.due) await pace.rest(); group.add(steel.build(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color: '#6e6a66' }), false));
  }
  if (pace.due) await pace.rest();
  for (const [c, b] of extra) group.add(b.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, color: c }))));
  if (props.length) add(merge(props), weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true })));
  return { group, line };
}

/** 중앙선을 오가는 전동차. 실제 운행 시각과는 관계없다. */
export function buildTrain(line: RailLine) {
  const cars: THREE.Mesh[] = [], N = 6, CAR = 20;
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true });
  const body = [box(3, 2.9, 19.3, '#dfe3e3', T(0, 2.35, 0)), box(3.04, 0.42, 19.3, '#3aa59a', T(0, 1.25, 0)), box(3.05, 0.95, 18.2, '#2e3a44', T(0, 2.75, 0)), box(2.5, 0.35, 18, '#b9bfc0', T(0, 3.95, 0)), box(2.4, 0.7, 14, '#4a4f52', T(0, 0.6, 0))];
  for (const z of [-7, -2.4, 2.4, 7]) body.push(box(3.08, 2.2, 1.3, '#cfd5d5', T(0, 2.2, z)));
  const geo = merge(body), group = new THREE.Group();
  for (let i = 0; i < N; i++) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; group.add(m); cars.push(m); }
  const period = 75, speed = 24;
  return {
    group,
    update(t: number) {
      const k = Math.floor((t + 40) / period), u = (t + 40) % period, dir = k % 2 ? 1 : -1;
      const head = u * speed;
      cars.forEach((c, i) => {
        const d = head - i * CAR, s = dir > 0 ? d : line.length - d;
        c.visible = d > 0 && d < line.length;
        if (!c.visible) return;
        const p = line.at(s);
        c.position.set(p.x, p.y + 0.1, p.z);
        c.rotation.y = Math.atan2(p.tx, p.tz);
      });
    },
  };
}
