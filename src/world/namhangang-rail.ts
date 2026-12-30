import * as THREE from 'three';
import { clamp } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { onEnd, reroute } from '../sections/namhangang-rail-ends';
import { inYard as yardAt } from '../sections/namhangang-yards';
import { BeamBatch, box, cyl, deckSection, merge, resample, sweep, T, tint, type Station } from './geo';
import type { RailLine } from './viaducts';
import { shadeOf } from './namhangang-leaves';
import { gravel } from './namhangang-decks';
import { buildTruss, onTruss } from './bukhangang-truss';
import { buildPlatforms } from './namhangang-platforms';
import { buildRailEnds } from './namhangang-rail-ends';
import { buildYardTracks } from './namhangang-yard-tracks';
import { weathered } from './weather';

type P2 = [number, number];
const STEP = 10;
/** 자전거길 가운데에서 가까운 선로 가운데까지의 최소 거리(m). 63번 자료에서 울타리와 자갈길이 놓인 폭을 견준 어림 */
const ROOM = 6;

/** 목행교 서쪽의 흰 아치 철교: 선로의 두 끝(x, z, 높이)과 모형이 선 범위(m). scripts/assets/namhangang_spans.py 와 같은 값이다. 이 범위에는 상판과 교각을 두지 않고 선로만 잇는다 */
const ARCH = { a: [53204.9, 57660.9, 78.9], b: [53430.8, 59139.6, 74], from: -5.5, to: 1366.9 };
const onArch = (x: number, z: number) => { const { a, b } = ARCH, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = ((x - a[0]) * dx + (z - a[1]) * dz) / L, l = Math.abs((z - a[1]) * dx - (x - a[0]) * dz) / L; return l < 8 && u > -40 && u < L + 90 ? { u, y: a[2] + ((b[2] - a[2]) * Math.min(L, u)) / L - Math.max(0, u - L) * 0.012, own: u > ARCH.from - 5 && u < ARCH.to + 3 } : null; };
/** 109.0km 에서 자전거길을 비스듬히 건너는 철교. 길을 건너는 자리라 바깥으로 밀지 않는다. 밀면 상판이 길 양쪽으로 갈라져 꺾인다. 지도 선로가 참고 자료의 곧은 상판과 맞다 */
const overhead = (x: number, z: number) => Math.hypot(x - 50448, z - 52518) < 200;

/** 지금의 중앙선(경의중앙선). OSM 에 다리로 적힌 곳만 상판과 교각을 두고 나머지는 땅 위의 자갈길이다.
 *  45번(다리 상판이 자전거길보다 1m쯤 높음)과 46·63·76번(길 옆 땅 위 선로)을 보고 정했다. 터널 안은 그리지 않는다 */
export function buildRailway(field: TerrainField, tracks: P2[][], ways: { b?: number; t?: number; p: number[] }[]): { group: THREE.Group; line: RailLine | null } {
  const group = new THREE.Group(), route = field.route, /* 좌표가 노선마다 따로라 남한강에서만 본다 */ inYard: typeof yardAt = (x, z) => (field.data.def.id === 'namhangang' ? yardAt(x, z) : null);
  const concrete = weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color: field.data.def.greyConcrete ? '#90928f' : field.data.def.railHigh ? '#97948b' : '#b3b0a6' }), ...((field.data.def.greyConcrete ? [0.6, 0, true] : []) as [number?, number?, boolean?])), turf = weathered(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, color: '#4f5a2e' }), 1.4), ballast = weathered(new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, color: '#8f887c' }), 1.2);
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  const kind = (x: number, z: number) => { let d0 = 4, k = 0; for (const w of ways) for (let i = 0; i + 3 < w.p.length; i += 2) { const [ax, az, bx, bz] = [w.p[i], w.p[i + 1], w.p[i + 2], w.p[i + 3]], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1), d = (x - ax - ux * t) ** 2 + (z - az - uz * t) ** 2; if (d < d0) { d0 = d; k = w.t ? 2 : w.b ? 1 : 0; } } return k; };
  // 언덕에 묻혀 끊겨 보이던 토막은 참고 자료에서 잰 자리로 바꾼다(sections/namhangang-rail-ends.ts)
  const plain = (p: Station) => { const q = field.data.def.railPlain, h = q && route.nearest(p.x, p.z, 700), s = h ? h.s + (field.data.part?.from ?? 0) : -1; return !!q?.some(([a, b]) => s > a && s < b); };
  const ends = field.data.def.id === 'namhangang' || field.data.def.id === 'neungnae-yangsu' ? reroute(tracks) : { tracks, kind: () => null }, lines = ends.tracks.map((c) => resample(c, STEP)).filter((p) => p.length > 6), kinds = lines.map((p) => p.map((q) => ends.kind(q.x, q.z) ?? kind(q.x, q.z)));

  // OSM 선로가 자전거길에 겹칠 만큼 붙은 곳은 두 선로를 함께 바깥으로 민다
  const bin = new Map<number, number>(); lines.forEach((path, n) => path.forEach((p, i) => { if (kinds[n][i] === 2 || onArch(p.x, p.z) || overhead(p.x, p.z)) return; const h = route.nearest(p.x, p.z, 14); if (h && !field.data.def.railStraight?.some(([a, b]) => h.s + (field.data.part?.from ?? 0) >= a && h.s + (field.data.part?.from ?? 0) <= b) && !(field.data.def.railGirders ?? []).some((q) => q.cross && kinds[n][i] === 1 && h.s + (field.data.part?.from ?? 0) >= q.from && h.s + (field.data.part?.from ?? 0) <= q.to)) { const k = Math.round(h.s / 10); bin.set(k, Math.min(bin.get(k) ?? 99, Math.abs(h.lateral))); } }));
  // 높이 건너는 자리(railLift)에서는 밀지 않는다. 밀면 건너는 선로가 양쪽으로 꺾인다
  const lifts = field.data.def.railLift ?? [], over = (s: number) => lifts.some((q) => s > q.from - 40 && s < q.to + 40);
  const push = (s: number) => { let sum = 0; for (let k = -6; k <= 6; k++) { let m = 0; for (let j = -5; j <= 5; j++) m = Math.max(m, ROOM - (bin.get(Math.round(s / 10) + k + j) ?? 99)); sum += m; } return sum / 13; };
  for (const path of lines) for (const p of path) { const h = route.nearest(p.x, p.z, 30); if (!h || over(h.s) || onArch(p.x, p.z) || overhead(p.x, p.z)) continue; const d = push(h.s) * Math.sign(h.lateral), a = route.at(h.s); p.x -= a.tz * d; p.z += a.tx * d; }

  // 신원역과 국수역: 지도 선로를 참고 자료의 본선 자리로 옮긴다
  for (const path of lines) for (const p of path) { const q = inYard(p.x, p.z); if (q) { p.x += q.dx; p.z += q.dz; } }

  // 높이를 잰 고가(railHigh): 노선 가까운 곳의 다리만 그 높이로 올리고, 땅으로 내려가는 끝은 1m 에 4cm 씩 낮춘다
  const tall = field.data.def.railHigh, from = field.data.part?.from ?? 0, up = lines.map((p, n) => p.map((q, i) => { if (!tall || kinds[n][i] !== 1) return false; const h = route.nearest(q.x, q.z, 1500); return !!h && h.s + from >= tall.from && h.s + from <= tall.to; }));

  // 참고 자료와 어긋난 다리(railGirders 의 shift): 노선을 넘는 자리에서 선로를 직각으로 앞쪽으로 민다
  for (const q of field.data.def.railGirders ?? []) if (q.shift) for (const path of lines) { let c = -1, d0 = 30; path.forEach((p, i) => { const h = route.nearest(p.x, p.z, 30); if (h && h.s + from >= q.from && h.s + from <= q.to && h.d < d0) { d0 = h.d; c = i; } }); if (c < 0) continue; const a = route.at(route.nearest(path[c].x, path[c].z, 40)!.s), e = Math.sign(-path[c].tz * a.tx + path[c].tx * a.tz), m = path.map((p, i) => { const t = Math.max(0, 1 - (Math.abs(i - c) * STEP) / 90), k = q.shift! * e * t * t * (3 - 2 * t); return [-p.tz * k, p.tx * k]; }); path.forEach((p, i) => { p.x += m[i][0]; p.z += m[i][1]; }); }

  const arches = (field.data.def.railGirders ?? []).flatMap((q) => (q.arch && q.arch[0] >= from && q.arch[0] <= from + route.length ? [{ ...route.offset(q.arch[0] - from, q.arch[1]), r: q.arch[2] }] : []));
  const piers = (field.data.def.railGirders ?? []).flatMap((q) => (q.piers ?? []).filter(([s]) => s >= from && s <= from + route.length).map(([s, l, color, round]) => ({ ...route.offset(s - from, l), color, round })));
  const fresh = shadeOf(field.data.def), flares = (field.data.def.railGirders ?? []).filter((q) => q.flare && q.from < from + route.length && q.to > from), flared = (p: Station) => flares.length > 0 && (() => { const h = route.nearest(p.x, p.z, 90); return !!h && flares.some((q) => h.s + from >= q.from && h.s + from <= q.to); })();
  // 지도 선로의 성긴 마디를 둥글린다
  if (lifts.length) for (const path of lines) { const near = path.map((p) => { const h = route.nearest(p.x, p.z, 400); return !!h && over(h.s); }); for (let n = 0; n < 14; n++) { const q = path.map((p) => [p.x, p.z]); for (let i = 1; i < path.length - 1; i++) if (near[i]) { path[i].x = (q[i - 1][0] + q[i][0] * 2 + q[i + 1][0]) / 4; path[i].z = (q[i - 1][1] + q[i][1] * 2 + q[i + 1][1]) / 4; } } path.forEach((p, i) => { if (!near[i]) return; const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; }); }
  const round = (p: Station) => !!field.data.def.railLift?.some((q) => { if (!q.round) return false; const h = route.nearest(p.x, p.z, 200); return !!h && h.s > q.from && h.s < q.to; });
  const trussed = (p: Station) => !!field.data.def.railGirders?.some((q) => q.truss) && onTruss(p.x, p.z);
  const steel = new BeamBatch(), mast = new BeamBatch(), wire = new BeamBatch(), fences = new Map<string, BeamBatch>(), props: THREE.BufferGeometry[] = [];
  let stones: THREE.Material | null = null;
  // 상판 위로 솟은 흰 철골 아치(연풍역 옆 하천 위): 바깥쪽마다 갈비 하나와 세로 기둥, 가운데는 X자 가새로 묶는다
  const white = new BeamBatch(), ribs: THREE.Vector3[][] = [], along = (p: Station) => { const l = field.data.def.railLevel!, t = l.arch!; return ((p.x - l.at[0]) * (t.to[0] - l.at[0]) + (p.z - l.at[1]) * (t.to[1] - l.at[1])) / Math.hypot(t.to[0] - l.at[0], t.to[1] - l.at[1]); };
  const under = (p: Station) => { const a = field.data.def.railLevel?.arch; if (!a) return false; const l = field.data.def.railLevel!, d = along(p); return d > a.from + 4 && d < a.from + a.span - 4 && Math.hypot(p.x - l.at[0], p.z - l.at[1]) < 200; };
  const arch = (run: Station[], n: number, a: { from: number; span: number; rise: number }) => {
    for (const e of [-1, 1]) {
      const V = (p: Station, dy: number) => new THREE.Vector3(p.x - p.tz * e * 3.1, p.y + dy, p.z + p.tx * e * 3.1), m = run[run.length >> 1], q = V(m, 0); if (lines.some((o, k) => k !== n && o.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 3.6))) continue;
      const at = (d: number) => { for (let k = 0; k < run.length - 1; k++) { const u = along(run[k]), v = along(run[k + 1]); if ((u - d) * (v - d) <= 0 && u !== v && Math.abs(u) < 200) return V(run[k], 0).lerp(V(run[k + 1], 0), (d - u) / (v - u)); } return null; };
      const rib: THREE.Vector3[] = [], N = 16; for (let i = 0; i <= N; i++) { const b = at(a.from + (a.span * i) / N); if (!b) return; const h = a.rise * (1 - (2 * i / N - 1) ** 2), top = b.clone(); top.y += h; rib.push(top); if (i % 2 === 0 && h > 1) white.add(b, top, 0.34); if (i) white.add(rib[i - 1], top, 0.95, 1.1); }
      ribs.push(rib);
    }
    if (ribs.length === 2) { const [p, q] = ribs; for (let i = 5; i < 11; i++) { white.add(p[i], q[i + 1], 0.24); white.add(q[i], p[i + 1], 0.24); white.add(p[i], q[i], 0.24); } }
  };
  lines.forEach((path, n) => {
    const K = kinds[n], N = path.length, y = path.map((p) => field.natural(p.x, p.z) + 0.45);
    // 다리와 터널은 양쪽 땅의 높이를 잇는다
    for (let i = 0; i < N; i++) if (K[i]) { let j = i; while (j < N && K[j]) j++; const a = i ? y[i - 1] : j < N ? y[j] : y[i], b = j < N ? y[j] : a; for (let k = i; k < j; k++) y[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1); i = j; }
    // 철길은 가파를 수 없다: 격자가 굵어 깎은 자리를 못 읽은 산기슭을 낮은 쪽에 맞춘다
    for (let i = 1; i < N; i++) y[i] = Math.min(y[i], y[i - 1] + STEP * 0.015); for (let i = N - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + STEP * 0.015);
    for (let q = 0; q < 12; q++) { const s = y.slice(); for (let i = 1; i < N - 1; i++) y[i] = (s[i - 1] + s[i] + s[i + 1]) / 3; }
    path.forEach((p, i) => { const q = inYard(p.x, p.z); if (q) y[i] += (q.y - y[i]) * q.w; });
    path.forEach((p, i) => { const q = K[i] ? null : onEnd(p.x, p.z); if (q) y[i] += (q.y - y[i]) * q.w; });
    path.forEach((p, i) => { const h = onArch(p.x, p.z); if (!h) return; y[i] = h.u < 0 ? y[i] + (h.y - y[i]) * (1 + h.u / 40) : Math.max(h.y, h.u > 1496 ? y[i] : 0); if (h.own) K[i] = 3; });
    // 신원역 동쪽의 넓은 고가: 상판과 난간은 namhangang-sinwon.ts 가 그린다
    path.forEach((p, i) => { const q = inYard(p.x, p.z), v = q?.yard.viaduct; if (v && K[i] !== 2 && q.u > v.from && q.u < v.to + 4) K[i] = 3; });
    // 아치 철교 모형 끝과 이어지는 상판 사이가 벌어지지 않게 첫 점을 모형 끝에 맞춘다(125.8km)
    path.forEach((p, i) => { const h = onArch(p.x, p.z); if (!h || h.own || (K[i - 1] !== 3 && K[i + 1] !== 3) || h.u < ARCH.to) return; const { a, b } = ARCH, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = h.u - ARCH.to + 0.3; p.x -= ((b[0] - a[0]) / L) * d; p.z -= ((b[1] - a[1]) / L) * d; });
    // 지형 자료로는 알 수 없는 높은 고가: 적어 둔 높이까지 올리고, 땅에서 5m 넘게 뜬 곳은 다리로 그린다
    const lv = field.data.def.railLevel; if (lv) path.forEach((p, i) => { if (K[i] === 2) return; const d = Math.hypot(p.x - lv.at[0], p.z - lv.at[1]); if (d > lv.reach + 60) return; y[i] = Math.max(y[i], lv.y - Math.max(0, d - lv.reach) * 0.03); if (y[i] - field.natural(p.x, p.z) > 5) K[i] = 1; });
    // 새 구간에서 상판이 땅에 거의 닿은 다리 끝은 자갈길로 그린다(46번)
    if (fresh) for (let i = 0; i < N; i++) if (K[i] === 1 && y[i] - field.height(path[i].x, path[i].z) < 3.2 && fresh(path[i].x, path[i].z) > 0.01) K[i] = 0;
    path.forEach((p, i) => { const g = K[i] ? 0 : field.height(p.x, p.z) + 0.15; p.y = !K[i] && g - y[i] < 1.6 ? Math.max(y[i], g) : y[i]; });
    if (tall) for (let i = 0; i < N; i++) if (up[n][i]) { let a = i, b = i; while (a > 0 && K[a - 1] === 1) a--; while (b < N - 1 && K[b + 1] === 1) b++; const e = Math.min(a ? i - a : 99, b < N - 1 ? b - i : 99); path[i].y = Math.max(path[i].y, Math.min(tall.y, path[i].y + e * STEP * 0.04)); }
    // 강철 들보 다리(railGirders): 적은 범위만 올리고 상판 양옆 밑에 색칠한 들보를 단다
    for (const q of field.data.def.railGirders ?? []) {
      if (q.flare) {
        const top = q.flare.top; if (!top) continue; const y0 = path.map((p) => p.y);
        path.forEach((p, i) => { if (K[i] !== 1) return; const h = route.nearest(p.x, p.z, 120); if (!h) return; const s = h.s + from; if (s < q.from || s > q.to) return; let k = 1; while (k < top.length - 1 && top[k][0] < s) k++; const [a, u] = top[k - 1], [b, v] = top[k], t = Math.min(1, Math.max(0, (s - a) / (b - a))), e = Math.min(1, (s - q.from) / 150, (q.to - s) / 150); p.y = y0[i] + (h.y + u + (v - u) * t - y0[i]) * e * e * (3 - 2 * e); });
        continue;
      }
      const hit = path.map((p, i) => { if (K[i] !== 1) return false; const h = route.nearest(p.x, p.z, q.reach ?? 400); return !!h && h.s + from >= q.from && h.s + from <= q.to; });
      if (q.top) { // 노선을 넘는 자리의 높이를 맞추고 양쪽으로 2% 씩 내린다. 땅 위 선로로 이어지는 곳은 둑을 쌓는다
        let c = -1, d0 = 30; path.forEach((p, i) => { if (!hit[i]) return; const h = route.nearest(p.x, p.z, 30); if (h && h.d < d0) { d0 = h.d; c = i; } });
        if (c >= 0) { const y1 = route.at(route.nearest(path[c].x, path[c].z, 40)!.s).y + q.top, bank: Station[] = []; for (const e of [-1, 1]) for (let i = e < 0 ? c - 1 : c; i >= 0 && i < N; i += e) { const v = y1 - Math.max(0, Math.abs(i - c) * STEP - (q.truss && path[i].z > path[c].z ? 250 : 60)) * 0.02; if (v <= path[i].y) break; path[i].y = v; }
          for (let i = 0; i < N; i++) if (!K[i] && path[i].y - field.natural(path[i].x, path[i].z) > 1.6 && !((onEnd(path[i].x, path[i].z)?.w ?? 0) > 0.6)) bank.push(path[i]); for (let i = 0; i + 1 < bank.length; i++) { const a = bank[i], b = bank[i + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) > STEP * 1.5) continue; const h = Math.max(...[a, b].map((p) => p.y - field.natural(p.x, p.z))) + 1; if (q.wall) { add(sweep([a, b], [[-2.7, -h], [-2.7, 0.9], [-2.45, 0.9], [-2.45, -0.4], [2.45, -0.4], [2.45, 0.9], [2.7, 0.9], [2.7, -h]]), concrete); continue; } add(sweep([a, b], [[-3.6 - h * 1.4, -h], [-3.4, -0.7], [3.4, -0.7], [3.6 + h * 1.4, -h]]), turf); } } }
      if (q.lift) for (let i = 0; i < N; i++) if (hit[i]) { let a = i, b = i; while (a > 0 && K[a - 1] === 1) a--; while (b < N - 1 && K[b + 1] === 1) b++; path[i].y += Math.min(q.lift, Math.min(a ? i - a : 99, b < N - 1 ? b - i : 99) * STEP * 0.04); }
      for (let i = 0; i < N;) { if (!hit[i]) { i++; continue; } let j = i; while (j < N && hit[j]) j++; const part = path.slice(i, j); if (part.length > 1 && q.box) add(sweep(part, [[-1.15, -0.6], [1.15, -0.6], [1.05, -2.8], [-1.05, -2.8]], 1, true), weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: q.color, emissive: q.color, emissiveIntensity: 0.22 }), 0.6)); else if (part.length > 1) for (const e of [-1, 1]) add(sweep(part, ([[-0.16, -0.75], [0.16, -0.75], [0.16, -2.7], [-0.16, -2.7]] as P2[]).map(([u, v]) => [u + e * 2.5, v] as P2), 1, true), weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: q.color }))); i = j; }
    }
    // 흙 둑에 얹힌 선로: 길을 건너는 자리를 가운데로 땅 위 선로까지 들어 올린다
    const bank = path.map(() => 0);
    for (const q of lifts) { if (!q.bank) continue; const m = (q.from + q.to) / 2, c = route.at(m), k = path.reduce((b, p, i) => (Math.hypot(p.x - c.x, p.z - c.z) < Math.hypot(path[b].x - c.x, path[b].z - c.z) ? i : b), 0); if (Math.hypot(path[k].x - c.x, path[k].z - c.z) > 40) continue;
      path.forEach((p, i) => { const t = clamp((260 - Math.abs(i - k) * STEP) / 220, 0, 1), up = (c.y + q.up - p.y) * t * t * (3 - 2 * t); if (up > 0) { p.y += up; bank[i] = K[i] ? 0 : up; } }); }
    // 높이 건너는 고가: 다리 토막의 가운데를 들어 올린다
    for (const q of lifts) if (!q.bank) path.forEach((p, i) => { if (K[i] !== 1) return; const h = route.nearest(p.x, p.z, 700); if (!h || h.s < q.from || h.s > q.to) return; let k = 0; while (k < 12 && K[i - k - 1] === 1 && K[i + k + 1] === 1) k++; const t = k / 12; p.y += q.up * t * t * (3 - 2 * t); });
    for (let i = 0; i < N - 1;) {
      if (K[i] === 2) { i++; continue; }
      let j = i + 1; while (j < N && K[j] === K[i]) j++; const run = path.slice(i, Math.min(N, j + 1));
      if (run.length > 1) {
        if (K[i] === 1) {
          const steelBox = (field.data.def.railGirders ?? []).some((q) => q.box && run.some((p) => { const h = route.nearest(p.x, p.z, 400); return h && h.s + from >= q.from && h.s + from <= q.to; })); add(sweep(run, deckSection(4.9, steelBox ? 0.6 : lifts.some((q) => q.bank && run.some((p) => { const h = route.nearest(p.x, p.z, 30); return !!h && h.s > q.from && h.s < q.to; })) ? 0.9 : 1.7), 1, true), concrete);
          for (let k = 0; k < run.length; k++) { const p = run[k], r = route.nearest(p.x, p.z, steelBox ? 15 : 5) || (up[n][i + k] || trussed(p) ? 1 : null), low = Math.min(field.natural(p.x, p.z), field.water + 20) - 3, h = p.y - 1.7 - low; if (k % 3 === 1 && h > 4.6 && !r && !under(p) && !flared(p) && !arches.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r) && !piers.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 26) && round(p)) props.push(cyl(1.15, 1.15, h - 1, 20, '#b0ada2', T(p.x, low + h / 2 - 0.5, p.z)), box(4.6, 1.1, 2.3, '#b0ada2', T(p.x, low + h - 0.55, p.z, Math.atan2(p.tx, p.tz)))); else if (k % 3 === 1 && h > 4.6 && !r && !under(p) && !flared(p) && !arches.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r) && !piers.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 26)) props.push(box(3, h, 1.8, '#b0ada2', T(p.x, low + h / 2, p.z, Math.atan2(p.tx, p.tz)))); }
          if (lv?.arch) arch(run, n, lv.arch);
          // 바깥쪽 난간만 둔다
          for (const e of [-1, 1]) { const V = (p: Station, dy: number) => new THREE.Vector3(p.x - p.tz * e * 2.4, p.y + dy, p.z + p.tx * e * 2.4), m = run[run.length >> 1], q = V(m, 0), twin = lines.some((o, k) => k !== n && o.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 3.4)); if (twin) continue; for (let k = 0; k < run.length - 1; k++) { const cell = `${Math.floor(run[k].x / 300)},${Math.floor(run[k].z / 300)}`, fence = fences.get(cell) ?? new BeamBatch(); fences.set(cell, fence); for (const h of [0.35, 0.65, 1]) fence.add(V(run[k], h), V(run[k + 1], h), 0.05); for (let u = 0; u < 5; u++) { const a = V(run[k], 0).lerp(V(run[k + 1], 0), u / 5), b = a.clone(); b.y += 1; fence.add(a, b, 0.05); } } }
        } else if (K[i] === 3) { /* 상판과 난간은 모형 */ } else if (fresh && fresh(run[0].x, run[0].z) > 0.01) { /* 둑 위에서는 자갈이 비탈로 흘러내리지 않게 좁힌다 */ const g = sweep(run, run.some((p) => { const q = inYard(p.x, p.z), b = q?.yard.bank; return !!b && q.u > b.south[0][0] && q.u < b.south[b.south.length - 1][0]; }) ? [[-2.5, -0.55], [-1.7, 0], [1.7, 0], [2.5, -0.55]] : [[-3.8, -1.5], [-1.7, 0], [1.7, 0], [3.8, -1.5]], 2.4), u = g.attributes.uv; for (let q = 0; q < u.count; q++) u.setX(q, [0, 1.07, 2.5, 3.57][q % 4]); add(g, stones ??= new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, map: gravel(17, [168, 160, 146]) })); }
        else { const up = Math.max(...run.map((p) => p.y - field.natural(p.x, p.z))), e = lv && up > 1.5 && !lifts.some((q) => q.bank) ? up + 1 : 1.5; add(sweep(run, [[-1.7 - e * 1.4, -e], [-1.7, 0], [1.7, 0], [1.7 + e * 1.4, -e]]), ballast); const high = run.filter((_, k) => bank[i + k] > 0.4); if (high.length > 1) add(sweep(high, [[-8.6, -5], [-2.7, -0.7], [2.7, -0.7], [8.6, -5]]), weathered(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, color: '#4c5a2e' }), 1.4)); }
        for (const u of [-0.72, 0.72]) for (let k = 0; k < run.length - 1; k++) { const q = (p: Station) => new THREE.Vector3(p.x - p.tz * u, p.y + 0.12, p.z + p.tx * u); steel.add(q(run[k]), q(run[k + 1]), 0.1, 0.16); }
        for (let k = 0; k < run.length - 1; k++) if (!plain(run[k])) for (const h of [5.3, 6.3]) wire.add(new THREE.Vector3(run[k].x, run[k].y + h, run[k].z), new THREE.Vector3(run[k + 1].x, run[k + 1].y + h, run[k + 1].z), 0.03);
      }
      i = j;
    }
  });
  // 머리가 벌어진 콘크리트 기둥(railGirders 의 flare)
  for (const { flare, from: a, to: b } of flares) for (let S = flare!.first; S <= b; S += flare!.gap) {
    const s = S - from; if (S < a || s < 0 || s > route.length) continue; const o = route.at(s), near: Station[] = [];
    lines.forEach((path, n) => { let p: Station | null = null, d0 = 90; path.forEach((c, i) => { if (kinds[n][i] !== 1) return; const u = Math.abs((c.x - o.x) * o.tx + (c.z - o.z) * o.tz), d = u < STEP ? Math.hypot(c.x - o.x, c.z - o.z) : 99; if (d < d0) { d0 = d; p = c; } }); if (p) near.push(p); });
    if (!near.length) continue; const m = near.length, x = near.reduce((v, p) => v + p.x / m, 0), z = near.reduce((v, p) => v + p.z / m, 0), y = Math.min(...near.map((p) => p.y)), low = field.natural(x, z) - 1, H = y - 1.7 - low; if (H < 3) continue;
    const two = flare!.twin?.some(([u, v]) => S >= u && S <= v), w = two ? 1.25 : 1.7, top = two ? 2.5 : m > 1 ? 4.2 : 2.6, up = Math.max(0.5, H - 3.6), side: P2[] = Array.from({ length: 7 }, (_, i) => [w + (top - w) * (i / 6) ** 2.2, up + ((H - 0.7 - up) * i) / 6]), half = [[w, 0], ...side, [top, H]] as P2[];
    for (const e of two ? [-1, 1] : [0]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([...half, ...half.map(([u, v]) => [-u, v] as P2).reverse()].map(([u, v]) => new THREE.Vector2(u, v))), { depth: 1.5, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 2 }); g.translate(e * 2.7, 0, -0.75); props.push(tint(g, '#aaa79d', T(x, low, z, Math.atan2(near[0].tx, near[0].tz)))); }
  }
  // 색칠한 나팔꼴 외기둥(railGirders 의 piers): 가장 가까운 상판 밑까지 세우고 머리를 양쪽으로 벌린다
  for (const q of piers) {
    let p: Station | null = null, d0 = 40; for (const path of lines) for (const c of path) { const d = Math.hypot(c.x - q.x, c.z - q.z); if (d < d0) { d0 = d; p = c; } } if (!p) continue;
    const low = field.natural(q.x, q.z) - 1, H = p.y - 2.85 - low, up = H - 4.2;
    if (q.round) { const w = new THREE.LatheGeometry([[2.75, 0], [2.75, up - 0.6], [2.82, up], [3.05, up + 0.9], [3.45, up + 1.9], [3.7, up + 2.6], [3.75, H], [0, H]].map(([x, y]) => new THREE.Vector2(x, y)), 40); w.scale(1, 1, 0.62); props.push(tint(w, q.color, T(q.x, low, q.z, Math.atan2(p.tx, p.tz)))); continue; }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.5, 0], [1.5, 0], [1.5, up], [3.5, H - 1.6], [3.5, H], [-3.5, H], [-3.5, H - 1.6], [-1.5, up]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 2.2, bevelEnabled: false }); g.translate(0, 0, -1.1);
    const m = T(q.x, low, q.z, Math.atan2(p.tx, p.tz)); props.push(tint(g, q.color, m)); for (const e of [-1, 1]) props.push(box(0.12, up, 0.06, '#d9d6cc', m.clone().multiply(T(0, up / 2, e * 1.12)))); // 앞뒤의 세로 줄눈
  }
  for (const q of field.data.def.railGirders ?? []) if (q.truss && q.from < from + route.length && q.to > from) group.add(buildTruss(field, lines));
  // 노선에서 먼 강 위 철교의 아치(railGirders 의 bow): 상판을 매단 아치 두 줄과 가로보
  for (const q of field.data.def.railGirders ?? []) if (q.bow && q.from < from + route.length && q.to > from) {
    const [bx, bz, len, rise] = q.bow; let path: Station[] | null = null, c = 0, d0 = 60; for (const o of lines) o.forEach((p, i) => { const d = Math.hypot(p.x - bx, p.z - bz); if (d < d0) { d0 = d; path = o; c = i; } }); if (!path) continue;
    const a = (path as Station[])[c], bow = new BeamBatch(), V = (u: number, l: number, h: number) => new THREE.Vector3(bx + a.tx * u - a.tz * l, a.y + h, bz + a.tz * u + a.tx * l), y = (u: number) => rise * (1 - (2 * u / len) ** 2), n = 20;
    for (const l of [-8.2, 8.2]) for (let i = 0; i < n; i++) { const u = -len / 2 + (len * i) / n, v = u + len / n; bow.add(V(u, l, y(u)), V(v, l, y(v)), 1.1, 1.5); if (i && i % 2 === 0) bow.add(V(u, l, 0), V(u, l, y(u)), 0.3); }
    for (let i = 5; i <= 15; i += 2) { const u = -len / 2 + (len * i) / n; bow.add(V(u, -8.2, y(u)), V(u, 8.2, y(u)), 0.6, 0.8); }
    group.add(bow.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: q.color }), 0.5)));
  }
  // 전차선 기둥: 두 선로를 가로지르는 회색 문틀(63·76번). 간격 50m 는 어림
  const done: P2[] = [];
  lines.forEach((path, n) => { for (let i = 2; i < path.length; i += 5) {
    const p = path[i], st = inYard(p.x, p.z); if (kinds[n][i] >= 2 || plain(p) || (st && st.u > st.yard.gantries[0][0] - 25 && st.u < st.yard.gantries.at(-1)![0] + 20) || done.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 26) || ((field.data.def.id === 'bukhangang' ? field.height(p.x, p.z) : field.natural(p.x, p.z)) > p.y + 1.6 && !onEnd(p.x, p.z))) continue; /* 북한강은 철길 자리를 깎은 땅으로 본다 */ done.push([p.x, p.z]);
    let lo = 0, hi = 0; lines.forEach((o, k) => { if (k !== n) for (const q of o) { const dx = q.x - p.x, dz = q.z - p.z, l = -dx * p.tz + dz * p.tx; if (Math.abs(l) < 9 && Math.abs(dx * p.tx + dz * p.tz) < 6) { lo = Math.min(lo, l); hi = Math.max(hi, l); } } });
    const V = (l: number, dy: number) => new THREE.Vector3(p.x - p.tz * l, p.y + dy, p.z + p.tx * l); lo -= 2.7; hi += 2.7;
    if ([lo, hi].some((l) => { const v = V(l, 0), h = route.nearest(v.x, v.z, 8); return h && route.beside(h) < 1.9; })) continue;
    for (const l of [lo, hi]) mast.add(V(l, -0.8), V(l, 7.6), 0.26); for (const h of [6.9, 7.4]) mast.add(V(lo, h), V(hi, h), 0.12); for (let l = lo; l < hi - 0.6; l += 1.4) mast.add(V(l, 6.9), V(Math.min(hi, l + 0.7), 7.4), 0.06);
  } });
  // 두 선로를 함께 받치는 높은 고가: 깊은 콘크리트 상자, 둥근 기둥 둘과 육각꼴 머리보
  if (tall) {
    const main = lines.reduce((m, _p, n) => (up[n].filter(Boolean).length > up[m].filter(Boolean).length ? n : m), 0), P = lines[main], run = P.map((p, i) => { let m = 0; if (up[main][i]) lines.forEach((o, k) => { if (k !== main) for (const q of o) { const dx = q.x - p.x, dz = q.z - p.z, l = -dx * p.tz + dz * p.tx; if (Math.abs(l) < 7 && Math.abs(dx * p.tx + dz * p.tz) < 6) m = l / 2; } }); return up[main][i] && m ? { ...p, x: p.x - p.tz * m, z: p.z + p.tx * m } : null; });
    const q0 = route.offset(tall.pier[0] - from, tall.pier[1]); let k0 = -1; run.forEach((p, i) => { if (p && (k0 < 0 || Math.hypot(p.x - q0.x, p.z - q0.z) < Math.hypot(run[k0]!.x - q0.x, run[k0]!.z - q0.z))) k0 = i; });
    for (let i = 0; i < run.length;) { if (!run[i]) { i++; continue; } let j = i; while (j < run.length && run[j]) j++; const part = run.slice(i, j) as Station[]; if (part.length > 1) add(sweep(part, [[-3.1, -1.6], [3.1, -1.6], [2.6, -tall.deep], [-2.6, -tall.deep]], 1, true), concrete); i = j; }
    const c0 = run[k0], along = c0 ? (q0.x - c0.x) * c0.tx + (q0.z - c0.z) * c0.tz : 0, step = Math.round(tall.gap / STEP);
    for (let i = k0 % step; k0 >= 0 && i < run.length; i += step) {
      const c = run[i]; if (!c) continue; const p = { ...c, x: c.x + c.tx * along, z: c.z + c.tz * along }, low = Math.min(field.natural(p.x, p.z), field.water) - 3, head = p.y - tall.deep, ry = Math.atan2(p.tx, p.tz); if (head - low < 7) continue;
      if (route.nearest(p.x, p.z, 6)) continue;
      const cap = new THREE.Shape([[-5.2, 0], [5.2, 0], [5.2, -1.9], [3.6, -3.6], [-3.6, -3.6], [-5.2, -1.9]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(cap, { depth: 3.4, bevelEnabled: false }); g.translate(0, 0, -1.7);
      props.push(tint(g, '#9c998f', T(p.x, head, p.z, ry)));
      for (const e of [-2.8, 2.8]) props.push(cyl(1.5, 1.5, head - 3.5 - low, 28, '#99968c', T(p.x - p.tz * e, (head - 3.5 + low) / 2, p.z + p.tx * e)));
    }
  }
  const flat = (color: string, roughness = 0.8) => new THREE.MeshStandardMaterial({ roughness, metalness: 0, color });
  if (ends.tracks !== tracks) buildRailEnds(field, group); buildPlatforms(group, lines); if (field.data.def.id === 'namhangang') buildYardTracks(field, group, lines, steel, mast, wire);
  if (ribs.length) group.add(white.build(weathered(flat('#c9ccca', 0.6))));
  group.add(steel.build(flat('#6e6a66'), false), mast.build(weathered(flat('#8b9190'))), wire.build(flat('#2b2d2e'), false, true));
  // 고가 난간(굵기 5cm)은 300m 칸으로 나누어, 한 점보다 훨씬 가늘어지는 800m 밖에서는 그리지 않는다
  const bar = flat('#8d9392'); for (const f of fences.values()) { const m = f.build(bar, false), lod = new THREE.LOD(); m.computeBoundingSphere(); lod.position.copy(m.boundingSphere!.center); m.position.copy(lod.position).negate(); lod.addLevel(m, 0); lod.addLevel(new THREE.Object3D(), 800 + m.boundingSphere!.radius); group.add(lod); }
  if (props.length) add(merge(props), field.data.def.greyConcrete ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, vertexColors: true, color: '#cdd6e4' }), 0.6, 0, true) : weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, vertexColors: true })));

  const path = lines.reduce<Station[]>((a, b) => (b.length > a.length ? b : a), []); if (path.length < 30) return { group, line: null };
  const n = path.length - 1, at = (s: number): Station => { const f = clamp(s / STEP, 0, n - 0.001), i = Math.floor(f), t = f - i, a = path[i], b = path[i + 1], m = (u: number, v: number) => u + (v - u) * t; return { x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), tx: m(a.tx, b.tx), tz: m(a.tz, b.tz) }; };
  return { group, line: { path, length: n * STEP, at, nearest: (x, z) => { let d0 = Infinity, k = 0; path.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < d0) { d0 = d; k = i; } }); return { s: k * STEP, p: path[k], d: d0 }; } } };
}
