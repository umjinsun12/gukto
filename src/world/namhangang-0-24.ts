import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import map from '../sections/namhangang-0-48.json';
import { ashlar, both, every, grain, ivyFace, ivyHem, pick, put, sheet, std, tiled, turf, V, type Row } from './namhangang-0-48';
import { FORK20, shifted, YONGDAM } from '../sections/namhangang-0-48';
import { vines } from './namhangang-48-97';
import { onLine, toWorld, YARDS } from '../sections/namhangang-yards';
import { buildYardTracks } from './namhangang-yard-tracks';
import { BeamBatch, box, cyl, merge, roundAt, T } from './geo';
import { weathered } from './weather';

/** 0~24km 의 1km 자리를 참고 자료와 견주어 고친 것(2026-12-27). 자리는 참고 자료를 노선대로 편 그림에서, 모양은 참고 자료에서 읽었고 높이는 어림이다 */
const frame = (field: TerrainField, at: number, near: number) => { const R = field.route, base = at - near, P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, R.at(base + s).y + e, q.z); }, G = (s: number, l: number, e: number) => { const q = P(s, l, 0); return V(q.x, field.height(q.x, q.z) + e, q.z); }; return { R, base, P, G, rel: (s: number, l: number) => G(s, l, 0).y - R.at(base + s).y }; };
/** 여름 햇빛을 받은 잎: 그림보다 조금 밝고 누르게 */
const lush = (seed: number, big: number, holes: number) => { const m = std('#ffffff', { map: ivyFace(seed, big, holes), alphaTest: 0.5, ...both }); m.color.setRGB(1.45, 1.4, 0.95); return m; };
/** 전봇대와 그 사이의 늘어진 전깃줄 */
function poles(g: THREE.Group, at: (s: number, l: number, e: number) => THREE.Vector3, list: [number, number][], H = 10, band = false) {
  const wood = new BeamBatch(), wire = new BeamBatch(), mark = new BeamBatch(), hang = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => { const f = (k: number) => { const v = a.clone().lerp(b, k / 8); v.y -= sag * (1 - (k / 4 - 1) ** 2); return v; }; for (let k = 0; k < 8; k++) wire.add(f(k), f(k + 1), 0.022); };
  const top = (i: number, o: number, e: number) => at(list[i][0], list[i][1] + o, 0).setY(at(list[i][0], list[i][1], e).y);
  list.forEach((_, i) => { wood.add(top(i, 0, -0.5), top(i, 0, H), 0.28); for (const e of [H - 1.5, H - 0.6]) wood.add(top(i, -1.05, e), top(i, 1.05, e), 0.09); if (band) mark.add(top(i, 0, 0.35), top(i, 0, 1.75), 0.31);
    if (i + 1 < list.length) for (const [o, e, s] of [[-0.95, H - 0.5, 0.6], [0, H - 0.1, 0.6], [0.95, H - 0.5, 0.6], [-0.8, H - 1.4, 0.7], [0.8, H - 1.4, 0.7], [0.1, H - 3, 1]]) hang(top(i, o, e), top(i + 1, o, e), s); });
  g.add(wood.build(weathered(std('#96928a'), 0.5)), wire.build(std('#22242a', { roughness: 0.7 }))); if (band) g.add(mark.build(std('#c9a52c')));
}

/** 3.906~4.058km: 자전거길 아래 다산로 왼쪽의 바위 비탈과 그 앞의 갓길 마당. 바위에는 나무뿌리와 덩굴이 붙어 있다(2025-11 참고 자료) */
export function rock40(field: TerrainField, g: THREE.Group, at: number) {
  const { P, rel } = frame(field, at, 3980), S = every(3905, 4059, 3), F = map.bay40 as number[][], foot = (s: number) => pick(F, s) - shifted(s), low = (s: number) => pick(map.DY, s) - 0.3, head = (s: number) => Math.max(4.4, foot(s) - 4), rise = (s: number) => -0.1 - Math.max(0, head(s) - 7.6) * 0.59, r = rng(40);
  const rock = tiled(1024, 1024, (c) => { const k = rng(41); c.fillStyle = '#5a5347'; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1100; i++) { const x = k() * 1024, y = k() * 1024, a = 20 + k() * 90; c.fillStyle = `hsla(${26 + k() * 18},${8 + k() * 12}%,${16 + k() * 30}%,0.5)`; for (const o of [0, -1024]) for (const p of [0, -1024]) { c.beginPath(); c.moveTo(x + o, y + p); c.lineTo(x + o + a, y + p + a * 0.12 * k()); c.lineTo(x + o + a * 0.9, y + p + a * 0.34); c.lineTo(x + o + a * 0.1, y + p + a * 0.3); c.closePath(); c.fill(); } }
    for (let i = 0; i < 190; i++) { let x = k() * 1024, y = k() * 1024; c.strokeStyle = `rgba(28,24,18,${0.25 + k() * 0.4})`; c.lineWidth = 1 + k() * 3.4; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += 18 + k() * 26; y += (k() - 0.4) * 14; c.lineTo(x, y); } c.stroke(); } });
  const N = 6, rows = Array.from({ length: N + 1 }, (_, k) => S.map((s) => { const u = k / N, m = k && k < N ? 1 : 0; return P(s, head(s) + (foot(s) - head(s)) * u + ((r() - 0.5) * 0.7 + 0.55 * Math.sin(s * 0.42 + k) + 0.35 * Math.sin(s * 1.1 + k * 1.7)) * m, rise(s) + (low(s) - rise(s)) * (u + 0.06 * Math.sin(s * 0.7 + k * 2) * m)); }));
  const stone = weathered(std('#ffffff', { map: rock, ...both }), 0.5); for (let k = 0; k < N; k++) put(g, sheet(rows[k], rows[k + 1], 5), stone);
  // 벼랑 위의 풀과, 위에서 늘어진 덩굴
  put(g, sheet(S.map((s) => P(s, Math.min(4.3, head(s) - 0.1), -0.12)), rows[0], 3), weathered(std('#ffffff', { map: turf(42), ...both }), 0.7), true);
  const lift = (row: Row) => row.map((v, i) => v.clone().add(P(S[i], 1, 0).sub(P(S[i], 0, 0)).multiplyScalar(0.16)).setY(v.y + 0.12)), h = sheet(lift(rows[0]), lift(rows[2]), 4.6), v = h.attributes.uv; for (let n = 0; n < v.count; n++) v.setY(n, n % 2); put(g, h, std('#ffffff', { map: ivyHem(43), alphaTest: 0.5, ...both }));
  // 바위를 군데군데 덮은 풀과 덩굴
  for (const [seed, big, off] of [[48, 1.2, 0.35], [49, 1.8, 0.5]]) { const skin = lush(seed, big, 26), up = rows.map((q, k) => q.map((v, i) => { const o = P(S[i], 1, 0).sub(P(S[i], 0, 0)).multiplyScalar(off); return v.clone().add(o).setY(v.y + 0.1 * (k % 2)); })); for (let k = 0; k < N - 1; k++) put(g, sheet(up[k], up[k + 1], 5.3), skin); }
  // 갓길 마당의 아스팔트와 길섶의 콘크리트 턱
  const T0 = every(3968, 4052, 3), way = weathered(std('#ffffff', { map: grain('#63645f', 44), ...both }), 0.5), floor = (s: number) => pick(map.DY, s) + 0.02; put(g, sheet(T0.map((s) => P(s, foot(s) - 0.1, floor(s))), T0.map((s) => P(s, pick(map.DS, s) - shifted(s) - 3.6, floor(s) + 0.01)), 3), way, true);
  const gut = weathered(std('#a39f92', both), 0.7); put(g, sheet(S.map((s) => P(s, foot(s) - 0.05, low(s) + 0.5)), S.map((s) => P(s, foot(s) + 0.3, low(s) + 0.44)), 3), gut); put(g, sheet(S.map((s) => P(s, foot(s) + 0.3, low(s) + 0.44)), S.map((s) => P(s, foot(s) + 0.3, low(s) - 0.1)), 3), gut);
  void rel;
}

/** 5.92~6.07km 오른쪽 아래 옆길의 전봇대와 전깃줄, 굽은 곳의 가드레일(2025-11 참고 자료) */
export function lane60(field: TerrainField, g: THREE.Group, at: number) {
  const { G } = frame(field, at, 6000); poles(g, G, [[5922, 19.6], [5972, 16.6], [6006, 13.4], [6036, 13]], 9.5);
  const post = new BeamBatch(), bar = new BeamBatch(), L: [number, number][] = [[6002, 13.5], [6008, 12.9], [6014, 12.2], [6020, 11.6], [6026, 11.3]]; L.forEach(([s, l], i) => { post.add(G(s, l, -0.2), G(s, l, 0.78), 0.12); if (i) bar.add(G(L[i - 1][0], L[i - 1][1], 0.6), G(s, l, 0.6), 0.06, 0.32); });
  g.add(post.build(std('#8d9493', { metalness: 0.3, roughness: 0.6 })), bar.build(std('#b3b9b8', { metalness: 0.4, roughness: 0.5 })));
}

/** 8.97~9.013km 조안면 물가 쉼터: 왼쪽의 돌 깐 마당과 나무 계단, 검은 쇠난간, 노랑과 흰색의 과속 방지턱, 오른쪽 전봇대와 표지(2015-07 참고 자료, 자리는 최근 참고 자료) */
export function rest90(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G, R, base } = frame(field, at, 9000), up = (s: number, l: number, e: number) => { const v = P(s, l, 0); return v.setY(Math.max(v.y, G(s, l, 0).y) + e); };
  // 방지턱 둘: 길을 따라 칠한 굵은 줄이 노랑과 흰색으로 번갈아 놓인다
  for (const [a, b] of [[8975.6, 8979.2], [9004.6, 9007]]) Array.from({ length: 9 }, (_, i) => { const l = -1.62 + i * 0.53; put(g, sheet([P(a, l, 0.012), P(b, l, 0.012)], [P(a, l + 0.5, 0.012), P(b, l + 0.5, 0.012)], 2), std(i % 2 ? '#d8d6cc' : '#c9a648', { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10, side: THREE.DoubleSide }), true); });
  // 나무 계단과 난간: 마당 안쪽에서 옆 데크로 오른다
  const wood = new BeamBatch(), dark = new BeamBatch(), tread = new BeamBatch();
  for (let i = 0; i < 6; i++) tread.add(up(9000 + i * 0.36, -8.6, 0.12 + i * 0.17), up(9000 + i * 0.36, -11.6, 0.12 + i * 0.17), 0.36, 0.07);
  for (const l of [-8.5, -11.7]) { for (const [s, e] of [[9000, 0], [9002.1, 1], [9005, 1], [9008, 1], [9011, 1]]) wood.add(up(s, l, 0), up(s, l, e + 1.05), 0.14); for (const h of [0.5, 0.92]) { wood.add(up(9000, l, h), up(9002.1, l, h + 1), 0.09); wood.add(up(9002.1, l, h + 1), up(9011, l, h + 1), 0.09); } }
  tread.add(up(9002.1, -10.1, 1), up(9011, -10.1, 1), 3.2, 0.12);
  // 냇가의 검은 쇠난간
  for (let l = -7.8; l < -2; l += 0.18) dark.add(up(9012.6, l, 0.08), up(9012.6, l, 1), 0.025); for (const h of [0.08, 1]) dark.add(up(9012.6, -7.8, h), up(9012.6, -2.05, h), 0.05); for (const l of [-7.8, -5, -2.05]) dark.add(up(9012.6, l, 0), up(9012.6, l, 1.1), 0.08);
  g.add(wood.build(weathered(std('#7a4d33'), 0.5)), tread.build(weathered(std('#8a6a50'), 0.5)), dark.build(std('#2a2b2c', { metalness: 0.3 })));
  // 돌 셋을 두른 나무 밑동
  put(g, merge(Array.from({ length: 5 }, (_, i) => { const a = i * 1.26, q = up(9009, -5.2, 0.12); return new THREE.DodecahedronGeometry(0.3, 0).scale(1.2, 0.6, 0.9).applyMatrix4(T(q.x + Math.cos(a) * 0.95, q.y, q.z + Math.sin(a) * 0.95, a)); })), weathered(std('#67645b'), 0.5));
  poles(g, up, [[8973, 5.2], [9010.5, 4.3]], 9.6);
  // 과속 방지턱 세모 표지
  { const p = up(8999.5, 4.6, 0), q = R.at(base + 9000), M = T(p.x, p.y, p.z, Math.atan2(-q.tx, -q.tz)), tri = (k: number, z: number, y: number) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-k, y - k * 0.58, z, k, y - k * 0.58, z, 0, y + k * 1.16, z], 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); f.computeVertexNormals(); return f.applyMatrix4(M); };
    put(g, cyl(0.035, 0.035, 2.2, 10, '#9ba1a1', T(0, 1.1, 0)).applyMatrix4(M), std('#ffffff', { vertexColors: true })); put(g, tri(0.45, 0.04, 2.15), std('#b2352b', both)); put(g, tri(0.35, 0.05, 2.15), std('#d8a52e', both)); put(g, box(0.36, 0.1, 0.01, '#1d1d1d', T(0, 2.05, 0.056)).applyMatrix4(M), std('#ffffff', { vertexColors: true })); }
}

/** 용담대교의 교각 하나(2026-09 참고 자료 14.0km): 넓적한 외기둥이 위로 벌어져 상판을 받치고, 머리보를 점검 발판과 난간이 두른다. 치수는 상판 폭과 견준 어림 */
export function pier14(field: TerrainField, g: THREE.Group, at: number) {
  const s = at + (field.data.part?.from ?? 0), q = YONGDAM.reduce((a, b) => (Math.abs(b[0] - s) < Math.abs(a[0] - s) ? b : a)), [, x, z, turn] = q, top = field.water + 12.9, low = Math.min(field.water, field.height(x, z)) - 3, m = weathered(std('#a3a196'), 0.6), group = new THREE.Group(), bar = new BeamBatch();
  // 다리를 가로지른 옆모습: 밑동은 곧고 머리는 양쪽으로 벌어진다
  const face = new THREE.Shape([[-2.4, low - top], [2.4, low - top], [2.4, -4.2], [3.2, -2.2], [5.4, -1.1], [5.4, 0], [-5.4, 0], [-5.4, -1.1], [-3.2, -2.2], [-2.4, -4.2]].map(([u, v]) => new THREE.Vector2(u, v))), body = new THREE.ExtrudeGeometry(face, { depth: 2.6, bevelEnabled: false }); body.translate(0, 0, -1.3);
  const o = new THREE.Mesh(body, m); o.castShadow = o.receiveShadow = true; group.add(o);
  for (const e of [-2.1, 2.1]) { for (const h of [-1.4, -0.85, -0.3]) bar.add(V(-6, h, e), V(6, h, e), 0.06); for (let u = -6; u <= 6; u += 1.5) bar.add(V(u, -1.4, e), V(u, -0.3, e), 0.05); } for (const e of [-6, 6]) for (const h of [-1.4, -0.85, -0.3]) bar.add(V(e, h, -2.1), V(e, h, 2.1), 0.06); for (const e of [-1.7, 1.7]) bar.add(V(-6, -1.42, e), V(6, -1.42, e), 0.8, 0.05);
  group.add(bar.build(std('#6b7072', { metalness: 0.3, roughness: 0.6 }))); group.position.set(x, top, z); group.rotation.y = turn; g.add(group);
}

/** 13.9~14.1km 경강로 왼쪽의 낮은 돌벽과 그 위를 덮은 나무와 덩굴, 오른쪽 가드레일, 하얀 끊긴 가운데 줄(2026-09 참고 자료) */
export function road14(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G } = frame(field, at, 14000), S = every(13890, 14094, 4), E = map.road14 as number[][], left = (s: number) => pick(E, s) - 0.85, right = (s: number) => pick(E, s) + 9.6, y = (s: number) => G(s, pick(E, s) + 3, 0).y, W = (s: number, l: number, e: number) => P(s, l, 0).setY(y(s) + e);
  const stone = weathered(std('#ffffff', { map: ashlar(14, '#6d6a61', 7, 190, (r) => `hsl(${40 + r() * 10},${4 + r() * 5}%,${46 + r() * 12}%)`), ...both }), 0.7), top = weathered(std('#ffffff', { map: turf(141), ...both }), 0.7), cap = weathered(std('#a19c8f', both), 0.7);
  put(g, sheet(S.map((s) => W(s, left(s) - 0.12, 1.1)), S.map((s) => W(s, left(s), -0.3)), 2.2), stone); put(g, sheet(S.map((s) => W(s, left(s) - 0.42, 1.12)), S.map((s) => W(s, left(s) - 0.06, 1.12)), 3), cap);
  put(g, sheet(S.map((s) => { const b = G(s, left(s) - 4.4, 0.05); return b.y < y(s) + 1.05 ? b.setY(y(s) + 1.3) : b; }), S.map((s) => W(s, left(s) - 0.4, 1.08)), 3), top);
  // 벽 위에서 길 쪽으로 부풀어 벽을 덮고 내려온 덤불. 참고 자료에 나무 갓이 있는 자리(13.90, 13.975, 14.04km)는 높게 솟고 그 사이는 자전거길에서 다리가 보일 만큼 낮다. 14.003~14.019km 는 나무 없는 풀밭이라 아래 찻길까지 보인다(51번 자료). 맨 위는 잎이 성기다(2026-09)
  const S2 = every(13890, 14094, 1), crown = (s: number) => Math.max(...[[13901, 10], [13974, 9], [14040, 11]].map(([c, r]) => Math.exp(-(((s - c) / r) ** 2)))), tall = (s: number, k: number) => (2.9 + 3.6 * crown(s) + 0.75 * Math.sin(s * 0.31 + k) + 0.5 * Math.sin(s * 0.83 + k * 2.1)) * (1 - 0.86 * Math.exp(-(((s - 14010) / 9.5) ** 6))) * Math.min(1, 0.35 + Math.min(s - 13890, 14094 - s) / 14);
  for (const [seed, out, scale] of [[142, 0.55, 0.62], [143, 0.05, 0.85], [144, -0.7, 1.06]]) {
    const h = (s: number) => tall(s, seed) * scale, w = (s: number, a: number) => 0.28 * Math.sin(s * 0.7 + seed + a) + 0.2 * Math.sin(s * 1.7 + a * 2), row = (u: number, o: number, a: number) => S2.map((s) => W(s, left(s) + out + o + w(s, a), 0.35 + 0.3 * Math.sin(s * 0.5 + seed) * (1 - u) + h(s) * u));
    const L = [row(1, -1.5, 1), row(0.78, -0.65, 2), row(0.5, 0, 3), row(0.25, 0.1, 4), row(0, -0.25, 5)], m = std('#ffffff', { map: ivyFace(seed, 1.5, 24), alphaTest: 0.5, ...both }); m.color.setRGB(1.3, 1.24, 0.82); for (let k = 0; k < 4; k++) put(g, sheet(L[k], L[k + 1], 4.6), m);
    // 윗선의 성긴 잎: 그림의 빽빽한 쪽이 아래로 가게 뒤집어 붙인다
    const e = sheet(L[0].map((v) => v.clone().setY(v.y - 0.3)), L[0].map((v, i) => v.clone().setY(v.y + 0.35 + 0.12 * Math.sin(i * 0.6 + seed))), 9), v = e.attributes.uv; for (let n = 0; n < v.count; n++) v.setY(n, 1 - (n % 2)); const fringe = std('#ffffff', { map: ivyHem(seed + 5), alphaTest: 0.5, ...both }); fringe.color.setRGB(1.3, 1.24, 0.82); put(g, e, fringe);
  }
  // 줄: 왼쪽 흰 줄, 하얀 끊긴 가운데 줄, 오른쪽 노란 줄. 아래에 깔린 노란 가운데 줄은 아스팔트로 덮는다
  const line = (l: (s: number) => number, w: number, color: string, from: number, to: number, e: number, m = std(color, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -14, side: THREE.DoubleSide })) => { const q = every(from, to, 4); put(g, sheet(q.map((s) => G(s, l(s) - w / 2, e)), q.map((s) => G(s, l(s) + w / 2, e)), 3), m, true); };
  const face = weathered(std('#ffffff', { map: grain('#5f605e', 144), ...both }), 0.4); line((s) => pick(E, s) + 4.3, 9.4, '', 13892, 14092, 0.19, face); line((s) => pick(E, s), 0.15, '#d9d9d2', 13892, 14092, 0.2); line((s) => pick(E, s) + 8.6, 0.15, '#c9971f', 13892, 14092, 0.2); for (let s = 13894; s < 14088; s += 11.4) line((q) => pick(E, q) + 4.2, 0.15, '#d9d9d2', s, s + 3.2, 0.2);
  const post = new BeamBatch(), bar = new BeamBatch(), Q = every(13892, 14092, 4); Q.forEach((s, i) => { post.add(W(s, right(s) - 0.2, -0.5), W(s, right(s) - 0.2, 0.75), 0.13); if (i) bar.add(W(Q[i - 1], right(Q[i - 1]) - 0.3, 0.6), W(s, right(s) - 0.3, 0.6), 0.06, 0.32); }); g.add(post.build(std('#9aa09e', { metalness: 0.3, roughness: 0.6 })), bar.build(std('#b9bfbd', { metalness: 0.4, roughness: 0.5 })));
}

/** 20.9~21.045km: 철길 철망을 뒤덮은 칡(2026-09 참고 자료) */
export function kudzu210(field: TerrainField, g: THREE.Group, at: number) {
  const { base, G, P } = frame(field, at, 21000), leaf = (seed: number) => lush(seed, 2.1, 1), S = every(20903, 21043, 3);
  for (const [seed, l, H] of [[210, -4.25, 2.05], [211, -3.95, 1.5]]) { const top = S.map((s, i) => P(s, l - 0.15, H + 0.12 * Math.sin(i * 1.3 + seed) + 0.1 * Math.sin(i * 2.9))), mid = S.map((s, i) => P(s, l + 0.2 + 0.12 * Math.sin(i * 2.1), H * 0.5)), foot = S.map((s, i) => G(s, l + 0.75 + 0.2 * Math.sin(i * 1.7), 0.05)), m = leaf(seed); put(g, sheet(top, mid, 4.6), m); put(g, sheet(mid, foot, 4.6), m); }
  vines(field, g, base + 20903, base + 21043, -4.3, (s) => field.route.at(s).y + 1.6, 0.9, 212);
}

/** 23.945~24.02km 왼쪽 당곡길: 틈을 낸 콘크리트 블록 옹벽과 그 위의 풀, 길가의 전봇대(2026-09 참고 자료. 길이는 앞뒤 사진의 어림) */
export function wall240(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G } = frame(field, at, 24000), a = 23938, z = 24021, S = every(a, z, 3), L = -19.4, base = (s: number) => G(s, -18.4, 0).y, H = (s: number) => pick([[a, 1.2], [a + 10, 3.3], [z - 22, 3.4], [z - 6, 2.2], [z, 0.7]], s), W = (s: number, l: number, e: number) => P(s, l, 0).setY(base(s) + e);
  // 블록 한 켜 27cm. 블록 사이에 좁은 틈이 켜마다 엇갈려 뚫려 있다
  const block = tiled(1024, 1024, (c) => { const r = rng(240), n = 10, h = 102.4; c.fillStyle = '#9b9384'; c.fillRect(0, 0, 1024, 1024); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const x = i * 256 + (j % 2) * 128, l = 55 + r() * 9; for (const o of [0, -1024]) { c.fillStyle = `hsl(${36 + r() * 8},${8 + r() * 6}%,${l}%)`; c.fillRect(x + o + 3, j * h + 3, 250, h - 6); c.fillStyle = 'rgba(40,36,28,0.32)'; c.fillRect(x + o + 3, j * h + h - 9, 250, 6); } }
    for (let i = 0; i < 26000; i++) { c.fillStyle = r() < 0.5 ? `rgba(50,44,34,${0.05 + r() * 0.18})` : `rgba(236,228,206,${0.05 + r() * 0.2})`; c.fillRect(r() * 1024, r() * 1024, 2 + r() * 6, 1 + r() * 4); } for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const x = (i * 256 + (j % 2) * 128) % 1024; c.fillStyle = '#2b2721'; c.fillRect(x === 0 ? 0 : x - 11, j * h + 8, 22, h - 16); if (!x) c.fillRect(1013, j * h + 8, 11, h - 16); } });
  put(g, sheet(S.map((s) => W(s, L - 0.3, H(s))), S.map((s) => W(s, L, -0.3)), 2.7), weathered(std('#ffffff', { map: block, ...both }), 0.5));
  const grass = weathered(std('#ffffff', { map: turf(241), ...both }), 0.7), back = (s: number, l: number, e: number) => { const q = G(s, l, 0.06); return q.setY(Math.max(q.y, base(s) + H(s) + e)); }, r1 = S.map((s) => W(s, L - 0.3, H(s) + 0.02)), r2 = S.map((s) => back(s, L - 4, 0.35)), r3 = S.map((s) => back(s, L - 10, 0.5)), r4 = S.map((s) => G(s, L - 17, -0.2)); put(g, sheet(r2, r1, 3), grass); put(g, sheet(r3, r2, 3), grass); put(g, sheet(r4, r3, 3), grass);
  for (const s of [a, z]) put(g, sheet([W(s, L - 0.3, H(s) + 0.02), back(s, L - 4, 0.35), back(s, L - 10, 0.5)], [G(s, L - 0.3, -0.3), G(s, L - 4, -0.3), G(s, L - 10, -0.3)], 3), grass);
  const top = S.map((s, i) => W(s, L - 0.5, H(s) + 0.42 + 0.14 * Math.sin(i * 1.9))), low = S.map((s) => W(s, L + 0.1, H(s) - 0.55)), h = sheet(top, low, 4.6), v = h.attributes.uv; for (let n = 0; n < v.count; n++) v.setY(n, n % 2); put(g, h, std('#ffffff', { map: ivyHem(242), alphaTest: 0.5, ...both }));
  poles(g, G, [[23926, -12.9], [23965, -13], [24005, -13.2], [24047, -15]], 10, true);
}

/** 18.987~19.005km 도곡터널 앞: 오른쪽 길섶의 돌망태 벽과 그 뒤 밭의 푸른 그물 울, 파란 지붕 창고, 전봇대(2015-07 참고 자료, 자리는 최근 참고 자료. 벽 높이 1.1m 는 어림) */
export function gab190(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G } = frame(field, at, 19000), S = every(18989, 19006, 1.7), L = 3.75;
  const stones = tiled(1024, 1024, (c) => { const r = rng(190); c.fillStyle = '#4a4943'; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 900; i++) { const x = r() * 1024, y = r() * 1024, a = 26 + r() * 30, b = 14 + r() * 16, t = (r() - 0.5) * 0.7; c.fillStyle = `hsl(${40 + r() * 20},${3 + r() * 6}%,${46 + r() * 26}%)`; for (const o of [-1024, 0, 1024]) for (const p of [-1024, 0, 1024]) { c.beginPath(); c.ellipse(x + o, y + p, a, b, t, 0, 6.3); c.fill(); } }
    c.strokeStyle = 'rgba(176,180,178,0.55)'; c.lineWidth = 2; for (let k = -1024; k < 2048; k += 64) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 1024, 1024); c.moveTo(k + 1024, 0); c.lineTo(k, 1024); c.stroke(); } });
  const m = weathered(std('#ffffff', { map: stones, ...both }), 0.4), y = (s: number, l: number, e: number) => P(s, l, e);
  put(g, sheet(S.map((s) => y(s, L, 1.08)), S.map((s) => y(s, L, -0.25)), 1.6), m); put(g, sheet(S.map((s) => y(s, L + 0.6, 1.08)), S.map((s) => y(s, L, 1.08)), 1.6), m); put(g, sheet(S.map((s) => y(s, L + 0.6, -0.6)), S.map((s) => y(s, L + 0.6, 1.08)), 1.6), m);
  for (const s of [S[0], S[S.length - 1]]) put(g, sheet([y(s, L, 1.08), y(s, L + 0.6, 1.08)], [y(s, L, -0.3), y(s, L + 0.6, -0.3)], 1.6), m);
  // 밭 둘레의 푸른 그물
  const net = std('#3f6472', { transparent: true, opacity: 0.62, depthWrite: false, ...both }), post = new BeamBatch(), run = (q: [number, number][]) => { put(g, sheet(q.map(([s, l]) => G(s, l, 1.15)), q.map(([s, l]) => G(s, l, 0.05)), 2), net); q.forEach(([s, l]) => post.add(G(s, l, -0.1), G(s, l, 1.3), 0.05)); };
  run([[18987, 6], [18987, 10], [18986.6, 14], [18986.4, 18]]); run([[19012.5, 6], [19011, 10], [19008.5, 14], [19006.5, 18]]); g.add(post.build(std('#55584f')));
  // 파란 골판 지붕 창고
  const y0 = G(18998.5, 15.5, 0).y, C = (s: number, l: number, e: number) => P(s, l, 0).setY(y0 + e), rib = tiled(256, 256, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#3d6da6' : '#4f80ba'; c.fillRect(i * 16, 0, 16, 256); } }), wall = weathered(std('#a9aba4', both), 0.6), blue = weathered(std('#ffffff', { map: rib, ...both }), 0.4);
  put(g, sheet([C(18991.7, 15.5, 3.5), C(19005.3, 15.5, 3.5)], [C(18991.7, 11.8, 2.75), C(19005.3, 11.8, 2.75)], 2), blue); put(g, sheet([C(18991.7, 19.2, 2.75), C(19005.3, 19.2, 2.75)], [C(18991.7, 15.5, 3.5), C(19005.3, 15.5, 3.5)], 2), blue);
  for (const l of [12.2, 18.8]) put(g, sheet([C(18992, l, 2.8), C(19005, l, 2.8)], [C(18992, l, -0.6), C(19005, l, -0.6)], 2), wall); for (const s of [18992, 19005]) put(g, sheet([C(s, 12.2, 2.8), C(s, 15.5, 3.46), C(s, 18.8, 2.8)], [C(s, 12.2, -0.6), C(s, 15.5, -0.6), C(s, 18.8, -0.6)], 2), wall);
  poles(g, G, [[18953, 5.4], [18994, 5.2], [19030, 6]], 8.5);
}

/** 19.93~20.08km 국수새터말길: 오른쪽 전봇대와 전깃줄, 20.0km 흙마당 뒤의 갈색 벽돌 창고(2026-09 참고 자료, 자리는 참고 자료. 처마 높이 3.6m 는 어림) */
export function yard200(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G } = frame(field, at, 20000); poles(g, G, [[19932, 2.6], [19975.5, 2.6], [20025.8, 2.6], [20080.5, 4]], 9.6, true);
  const y0 = G(20011, 11, 0).y, C = (s: number, l: number, e: number) => P(s, l, 0).setY(y0 + e), a = 20000.5, z = 20023.3, n = 10.4, f = 23.5;
  const brick = weathered(std('#ffffff', { map: ashlar(200, '#6d5a48', 22, 120, (r) => `hsl(${26 + r() * 8},${18 + r() * 10}%,${32 + r() * 14}%)`), ...both }), 0.4), slab = weathered(std('#aeaaa0', both), 0.7), dark = std('#3b4446', both), frameM = std('#c9ccc8', both);
  const face = (p: [number, number], q: [number, number]) => put(g, sheet([C(...p, 3.4), C(...q, 3.4)], [C(...p, -0.8), C(...q, -0.8)], 2), brick); face([a, n], [z, n]); face([z, n], [z, f]); face([a, f], [a, n]); face([z, f], [a, f]);
  const o = 0.45, r1 = [C(a - o, n - o, 3.65), C(z + o, n - o, 3.65)], r2 = [C(a - o, f + o, 3.65), C(z + o, f + o, 3.65)]; put(g, sheet(r2, r1, 3), slab); const down = (v: THREE.Vector3) => v.clone().setY(v.y - 0.28); put(g, sheet(r1, r1.map(down), 3), slab); put(g, sheet([r1[0], r2[0]], [r1[0], r2[0]].map(down), 3), slab); put(g, sheet([r1[1], r2[1]], [r1[1], r2[1]].map(down), 3), slab); put(g, sheet(r2.map(down), r1.map(down), 3), slab);
  for (const [s, w, e, h] of [[20004, 1.7, 1.1, 1], [20009.5, 1.7, 1.1, 1], [20015, 3, 0, 2.6], [20020.4, 1.2, 1.1, 1]]) { put(g, sheet([C(s - 0.07, n - 0.02, e + h + 0.07), C(s + w + 0.07, n - 0.02, e + h + 0.07)], [C(s - 0.07, n - 0.02, e - 0.07), C(s + w + 0.07, n - 0.02, e - 0.07)], 2), frameM); put(g, sheet([C(s, n - 0.04, e + h), C(s + w, n - 0.04, e + h)], [C(s, n - 0.04, e), C(s + w, n - 0.04, e)], 2), dark); }
}

/** 98.484~98.536km 오른쪽: 길섶에서 거의 곧게 선 짙은 바위와 흙의 비탈. 앞선 덤불 없이 맨살이고 위에서 덩굴이 늘어진다(2026-10 참고 자료. 높이 3~4.4m 는 어림) */
export function bank985(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G } = frame(field, at, 98500), a = 98482, z = 98537, S = every(a, z, 1.1), r = rng(985), N = 10, H = (s: number) => pick([[a, 0.5], [a + 5, 2.8], [a + 14, 4.1], [98508, 4.4], [98522, 3.6], [98531, 2], [z, 0.35]], s);
  const rock = tiled(1024, 1024, (c) => { const k = rng(986); c.fillStyle = '#4a443b'; c.fillRect(0, 0, 1024, 1024); const each = (f: (o: number, p: number) => void) => { for (const o of [-1024, 0, 1024]) for (const p of [-1024, 0, 1024]) f(o, p); };
    for (let i = 0; i < 900; i++) { const x = k() * 1024, y = k() * 1024, w = 30 + k() * 120, h = 8 + k() * 34, t = 0.14 + (k() - 0.5) * 0.3; c.fillStyle = `hsla(${28 + k() * 16},${7 + k() * 10}%,${16 + k() * k() * 40}%,0.5)`; each((o, p) => { c.beginPath(); c.moveTo(x + o, y + p); c.lineTo(x + o + w, y + p + w * t); c.lineTo(x + o + w * 0.86, y + p + w * t + h); c.lineTo(x + o + w * 0.12, y + p + h * 0.8); c.closePath(); c.fill(); }); }
    for (let i = 0; i < 150; i++) { let x = k() * 1024, y = k() * 1024; c.strokeStyle = `rgba(16,13,9,${0.3 + k() * 0.4})`; c.lineWidth = 1 + k() * 4; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += 14 + k() * 26; y += (k() - 0.35) * 22; c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < 5200; i++) { const x = k() * 1024, y = k() * 1024, q = 2 + k() * 5; c.fillStyle = `hsla(${22 + k() * 40},${16 + k() * 20}%,${24 + k() * 30}%,0.6)`; c.fillRect(x, y, q, q * 0.6); } });
  const wave = (s: number) => 0.42 * Math.sin(s * 0.63) + 0.34 * Math.sin(s * 1.27 + 1) + 0.24 * Math.sin(s * 0.29 + 2), jut = S.map((s) => wave(s) + (r() - 0.5) * 0.5), rows = Array.from({ length: N + 1 }, (_, k) => S.map((s, i) => { const u = k / N, m = u * (1 - u) * 4, step = Math.floor(u * 4 + 0.35 * Math.sin(s * 0.5)) / 4; return P(s, 3.9 + 1.5 * (0.55 * u + 0.45 * step) + m * (jut[i] + (r() - 0.5) * 0.24), -0.12 + H(s) * u + (k > 1 ? 0.32 * u * Math.sin(s * 0.9 + 0.6 * Math.sin(s * 0.41)) : 0)); }));
  const stone = weathered(std('#ffffff', { map: rock, ...both }), 0.35); for (let k = 0; k < N; k++) put(g, sheet(rows[k + 1], rows[k], 3.6), stone);
  // 비탈 위의 풀이 본디 땅에 이어진다
  const join = S.map((s) => { const q = G(s, 9.4, 0.04), p = P(s, 0, H(s)); return q.y < p.y - 0.4 ? q.setY(p.y - 0.4) : q; }), back = S.map((s) => G(s, 13, -0.15)), grass = weathered(std('#ffffff', { map: turf(987), ...both }), 0.7); put(g, sheet(join, rows[N], 3), grass); put(g, sheet(back, join, 3), grass);
  const top = S.map((s, i) => P(s, 5.35, H(s) + 0.3 + 0.12 * Math.sin(i * 1.9))), low = S.map((s, i) => P(s, 4.95 + 0.1 * Math.sin(i), H(s) * 0.62)), h = sheet(top, low, 4.6), v = h.attributes.uv; for (let n = 0; n < v.count; n++) v.setY(n, n % 2); put(g, h, std('#ffffff', { map: ivyHem(988), alphaTest: 0.5, ...both }));
}

/** 11.885~11.917km 오른쪽 가게들(2026-09 참고 자료, 자리는 최근 참고 자료): 분홍 차양의 낮은 가게와 검은 가게, 그 앞 모퉁이를 도는 2층 건물. 글자는 넣지 않고 높이는 어림 */
function shops119(g: THREE.Group, G: (s: number, l: number, e: number) => THREE.Vector3) {
  const y = Math.max(...[[11888, 13.2], [11899, 13.2], [11909, 13.2], [11915, 18]].map(([s, l]) => G(s, l, 0).y)) + 0.06, Q = (p: readonly number[], e: number) => G(p[0], p[1], 0).setY(y + e), flat = (c: string, rough = 0.8) => std(c, { roughness: rough, ...both });
  const stone = weathered(flat('#bdb9ad'), 0.6), glass = flat('#2a4250', 0.15), gold = flat('#c9a21c'), dark = flat('#232527', 0.6), slate = flat('#4b4f52'), rose = flat('#d06f86'), blue = flat('#24468c'), pale = flat('#d9d7cf'), aqua = flat('#5b93b4'), bar = new BeamBatch(), thin = new BeamBatch(), wood = new BeamBatch();
  const wall = (a: readonly number[], b: readonly number[], e0: number, e1: number, m: THREE.Material) => put(g, sheet([Q(a, e1), Q(b, e1)], [Q(a, e0), Q(b, e0)], 3), m), lerp = (a: readonly number[], b: readonly number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const roof = (c: readonly (readonly number[])[], e: number, m: THREE.Material) => { const v = c.map((p) => Q(p, e)), o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((p) => [p.x, p.y, p.z]), 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap((p) => [p.x / 3, p.z / 3]), 2)); o.setIndex(c.slice(2).flatMap((_, i) => [0, i + 1, i + 2])); o.computeVertexNormals(); put(g, o, m); };
  const awning = (a: readonly number[], b: readonly number[], e: number, out: number, m: THREE.Material) => { const o = (p: readonly number[]) => [p[0], p[1] - out]; put(g, sheet([Q(a, e), Q(b, e)], [Q(o(a), e - 0.55), Q(o(b), e - 0.55)], 2), m); put(g, sheet([Q(o(a), e - 0.55), Q(o(b), e - 0.55)], [Q(o(a), e - 0.8), Q(o(b), e - 0.8)], 2), m); };
  // 2층 건물: 아래층은 유리 가게, 위층은 노란 띠를 두른 긴 창
  const C = [[11899.6, 13.2], [11909.4, 13.2], [11913.6, 15.4], [11916.3, 19.2], [11917, 23], [11899.6, 20.6]];
  for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length], n = Math.max(2, Math.round(Q(a, 0).distanceTo(Q(b, 0)) / 1.5)); if (i > 3) { wall(a, b, -0.5, 7.4, stone); continue; }
    wall(a, b, -0.5, 0.25, slate); wall(a, b, 0.25, 2.75, glass); wall(a, b, 2.75, 3.7, [aqua, dark, pale, dark][i]); wall(a, b, 3.7, 4.35, stone); wall(a, b, 4.35, 4.62, gold); wall(a, b, 4.62, 6.4, glass); wall(a, b, 6.4, 7.4, stone);
    for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n), end = !k || k === n; (end ? bar : thin).add(Q(p, 4.62), Q(p, 6.4), end ? 0.5 : 0.07); (end ? bar : thin).add(Q(p, 0), Q(p, 2.75), end ? 0.4 : 0.07); } }
  roof(C, 7.4, weathered(flat('#c8c6be'), 0.6)); for (let i = 0; i < C.length; i++) thin.add(Q(C[i], 7.42), Q(C[(i + 1) % C.length], 7.42), 0.22, 0.2); awning(C[0], C[1], 2.85, 1.7, blue);
  // 낮은 가게 둘: 분홍 차양의 가게와 검은 가게. 지붕은 난간 두른 옥상이다
  const D = [[11887.2, 13.4], [11893.2, 13.4], [11899.6, 13.4], [11899.6, 19.6], [11887.2, 19.6]]; wall(D[0], D[1], -0.5, 3.7, dark); wall(D[1], D[2], -0.5, 3.7, stone); wall([11894.2, 13.37], [11895.4, 13.37], 0, 2.2, glass); wall([11896, 13.37], [11898.9, 13.37], 0.1, 2.3, slate); wall(D[2], D[3], -0.5, 3.7, stone); wall(D[3], D[4], -0.5, 3.7, stone); wall(D[4], D[0], -0.5, 3.7, dark); roof(D, 3.7, weathered(flat('#cfcdc5'), 0.6));
  awning([11893.4, 13.35], [11899.4, 13.35], 3.75, 0.9, rose); wall([11890.2, 13.3], [11893, 13.3], 3, 4.5, dark); for (let k = 0; k <= 8; k++) { const p = lerp([11887.4, 14.4], [11899.4, 14.4], k / 8), q = lerp([11887.4, 14.4], [11899.4, 14.4], (k + 1) / 8); bar.add(Q(p, 3.7), Q(p, 4.7), 0.05); if (k < 8) for (const e of [4.2, 4.7]) bar.add(Q(p, e), Q(q, e), 0.045); }
  // 옥상으로 오르는 쇠계단과 그 옆의 검은 지붕틀
  const step = new BeamBatch(); for (const l of [14.4, 15.5]) step.add(Q([11882.9, l], 0), Q([11887.1, l], 3.6), 0.08, 0.24); for (let k = 0; k < 14; k++) step.add(Q([11883 + k * 0.3, 14.4], 0.15 + k * 0.26), Q([11883 + k * 0.3, 15.5], 0.15 + k * 0.26), 0.28, 0.04); g.add(step.build(weathered(std('#8d7a3a'), 0.6)));
  const hut = new BeamBatch(), orange = new BeamBatch(); for (const s of [11883.6, 11885.6]) { for (const l of [12.9, 14]) hut.add(Q([s, l], -0.3), Q([s, l], 2.7), 0.16); orange.add(Q([s, 13.1], 1.5), Q([s, 13.8], 1.5), 0.08, 2); } for (const o of [-1, 1]) hut.add(Q([11884.6 + o * 0.75, 12.5], 2.9), Q([11884.6 + o * 0.75, 14.4], 2.9), 1.6, 0.14); g.add(hut.build(std('#262322')), orange.build(std('#b5532a')));
  // 가게 앞의 나무 탁자
  for (const s of [11901.6, 11904.6, 11907.6]) { wood.add(Q([s, 12.35], 0.74), Q([s + 1.7, 12.35], 0.74), 0.62, 0.05); for (const l of [11.8, 12.9]) wood.add(Q([s, l], 0.43), Q([s + 1.7, l], 0.43), 0.24, 0.05); for (const k of [0.25, 1.45]) { wood.add(Q([s + k, 11.8], 0.4), Q([s + k, 12.9], 0.4), 0.07); wood.add(Q([s + k, 12.35], 0), Q([s + k, 12.35], 0.72), 0.08); } }
  g.add(bar.build(std('#c4c1b6')), thin.build(std('#2c3033')), wood.build(weathered(std('#9a6f45'), 0.6)));
}

/** 11.74~11.99km 양수역 앞: 콘크리트 턱 위의 방음벽(아래위는 박하색 판, 가운데는 맑은 판), 보도 끝의 난간, 역 앞 둥근 네거리와 꽃밭(2026-09 참고 자료, 자리는 참고 자료, 높이는 어림) */
export function yangsu119(field: TerrainField, g: THREE.Group, at: number) {
  const { P, G } = frame(field, at, 11850), base = weathered(std('#ffffff', { map: ashlar(91, '#4c4538', 8, 200, (r) => `hsl(${36 + r() * 8},${9 + r() * 7}%,${40 + r() * 11}%)`), ...both }), 0.7), mint = std('#2ed07c', { roughness: 0.55, emissive: '#0c5a30', ...both }), clear = std('#8fb7c0', { roughness: 0.12, transparent: true, opacity: 0.42, depthWrite: false, ...both }), post = new BeamBatch(), rib = new BeamBatch(), sash = new BeamBatch(), rail = new BeamBatch(), L = -2.95;
  for (const [a, b] of [[11700, 11847], [11858, 11893.5]]) {
    const n = Math.round((b - a) / 4), S = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), band = (l: number, u: number, v: number, m: THREE.Material) => put(g, sheet(S.map((s) => P(s, l, v)), S.map((s) => P(s, l, u)), 2.4), m);
    for (const l of [L - 0.17, L + 0.17]) band(l, -0.5, 0.85, base); put(g, sheet(S.map((s) => P(s, L - 0.17, 0.85)), S.map((s) => P(s, L + 0.17, 0.85)), 2.4), base); for (const s of [a, b]) put(g, sheet([P(s, L - 0.17, 0.85), P(s, L + 0.17, 0.85)], [P(s, L - 0.17, -0.5), P(s, L + 0.17, -0.5)], 2.4), base);
    // 주차장 어귀 앞(11.833km 뒤)은 아래까지 투명하고 윗단만 초록이다
    const cut = a < 11800 ? 11832 : b, green = S.filter((s) => s <= cut + 0.1), part = (Q: number[], l0: number, u0: number, m: THREE.Material) => Q.length > 1 && put(g, sheet(Q.map((s) => P(s, L, u0)), Q.map((s) => P(s, L, l0)), 2.4), m);
    part(green, 1, 2.15, mint); part(green, 2.15, 3.2, clear); if (cut < b) part(S.filter((s) => s >= green[green.length - 1] - 0.1), 1, 3.2, clear); band(L, 3.2, 4.05, mint);
    for (const s of S) { post.add(P(s, L, 0.72), P(s, L, 4.2), 0.24); post.add(P(s, L + 0.2, 0.6), P(s, L + 0.2, 1.02), 0.4, 0.07); post.add(P(s, L, 4.2), P(s, L + 0.3, 4.32), 0.1); }
    for (let i = 1; i < S.length; i++) { const all = S[i] <= cut + 0.1; for (const e of [...(all ? [1.3, 1.6, 1.9] : []), 3.42, 3.64, 3.86, 4.05]) rib.add(P(S[i - 1], L, e), P(S[i], L, e), 0.12, 0.03); for (const e of all ? [2.15, 2.68, 3.2] : [1.02, 1.75, 2.45, 3.2]) sash.add(P(S[i - 1], L, e), P(S[i], L, e), 0.13, 0.05); const m = (S[i - 1] + S[i]) / 2; sash.add(P(m, L, all ? 2.15 : 1), P(m, L, 3.2), 0.1, 0.04); }
  }
  // 찻길의 노란 줄: 노선을 따라 끊기지 않게 한 줄로 긋는다
  const gold = std('#c9981f', { ...both, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 }); for (const [a, b, l] of [[11748, 11914, 2.35], [11752, 11913, 5.15], [11761, 11910, 7.9]]) { const S = every(a, b, 1), up = (s: number, o: number) => { const q = G(s, o, 0); return q.setY(Math.max(q.y, P(s, o, 0).y) + 0.014); }; put(g, sheet(S.map((s) => up(s, l - 0.065)), S.map((s) => up(s, l + 0.065)), 2), gold); }
  // 노란 바탕에 흰 줄이 비스듬한 횡단보도 셋(자리는 참고 자료)
  const mark = (c: string, k: number) => std(c, { ...both, polygonOffset: true, polygonOffsetFactor: -5 - k, polygonOffsetUnits: -12 - k * 2 }), gild = mark('#d9ab1e', 0), snow = mark('#dfddd5', 1), up9 = (s: number, l: number, e: number) => { const q = G(s, l, 0); return q.setY(Math.max(q.y, P(s, l, 0).y) + e); };
  for (const [a, b] of [[11840, 11844.4], [11863.9, 11868.1], [11892.5, 11896.7]]) { const S = every(a, b, 1); for (let l = 1.95; l < 8.1; l += 1.5) put(g, sheet(S.map((s) => up9(s, l, 0.018)), S.map((s) => up9(s, Math.min(8.15, l + 1.5), 0.018)), 2), gild, true); for (let k = 0; k < 7; k++) { const l = (s: number) => 2.55 + k * 0.72 + ((s - a) / (b - a)) * 0.75; put(g, sheet(S.map((s) => up9(s, l(s), 0.022)), S.map((s) => up9(s, l(s) + 0.36, 0.022)), 2), snow, true); } }
  // 턱이 한 뼘 높은 오른쪽 보도: 화강석 연석과, 붉은 벽돌이 드문드문 섞인 잿빛 블록
  const flag = tiled(1024, 1024, (c) => { const r = rng(94); c.fillStyle = '#7f7b74'; c.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const k = r(), o = (j % 2) * 64; c.fillStyle = k < 0.045 ? '#b98a68' : k < 0.12 ? '#a39a92' : `hsl(${30 + r() * 14},${3 + r() * 4}%,${66 + r() * 9}%)`; c.fillRect(i * 128 + o + 1.5, j * 64 + 1.5, 125, 61); } }), S9 = every(11761, 11911, 2), W = (l: number, e: number) => S9.map((s) => up9(s, l, e)), kerb = weathered(std('#b9b6ad', both), 0.6);
  put(g, sheet(W(8.4, 0.02), W(8.4, 0.17), 2), kerb, true); put(g, sheet(W(8.4, 0.17), W(8.62, 0.17), 2), kerb, true); for (const [a, b] of [[8.62, 10.4], [10.4, 12.2]]) put(g, sheet(W(a, 0.165), W(b, 0.165), 1.8), weathered(std('#ffffff', { map: flag, ...both }), 0.5), true); put(g, sheet(W(12.2, 0.165), W(12.2, -0.4), 2), kerb, true);
  for (const s of [11761, 11911]) put(g, sheet([up9(s, 8.4, 0.17), up9(s, 12.2, 0.17)], [up9(s, 8.4, -0.1), up9(s, 12.2, -0.1)], 2), kerb, true);
  // 골목 어귀를 가로지르는 배수구 덮개
  put(g, sheet([up9(11750.6, 8.1, 0.045), up9(11760, 8.7, 0.045)], [up9(11750.6, 8.55, 0.045), up9(11760, 9.15, 0.045)], 2), std('#5b4f44', both), true);
  // 분홍 유도선: 마지막 방지턱에서 건널목까지, 그리고 건널목 너머 네거리로. 네거리 쪽 포장은 본선 높이보다 2.5cm 낮아 그만큼 덜 띄운다
  const rose = std('#dd86a6', { ...both, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -12 }); for (const T of [[[11897.4, 3.7], [11914.3, 3.55]], [[11921, 9.4], [11932, 10], [11944, 11.4], [11953, 12.6]]]) { const S = every(T[0][0], T[T.length - 1][0], 1), up = (s: number, o: number) => { const l = pick(T, s) + o, q = G(s, l, 0); return q.setY(Math.max(q.y, P(s, l, 0).y) + (s < 11915 ? 0.02 : -0.005)); }; put(g, sheet(S.map((s) => up(s, -0.23)), S.map((s) => up(s, 0.23)), 2), rose); }
  shops119(g, G); for (const [s, l, h] of [[11757, 9.4, 9], [11763, 14.2, 11.5], [11919, 11, 10.5]]) poles(g, G, [[s, l]], h);
  // 붉은 기둥에 둥근 볼록거울 둘
  const red = new BeamBatch(); red.add(G(11861, 8.95, -0.1), G(11861, 8.95, 2.5), 0.09); red.add(G(11860.45, 8.95, 2.35), G(11861.55, 8.95, 2.35), 0.06); g.add(red.build(std('#a8242a', { roughness: 0.6 }))); for (const [s, turn] of [[11860.4, 0.6], [11861.6, -0.6]]) { const q = G(s, 8.8, 2.45), w = P(s, 0, 0).sub(P(s, 8.8, 0)).setY(0).normalize().applyAxisAngle(V(0, 1, 0), turn), disk = (r: number, d: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 24), m); o.quaternion.setFromUnitVectors(V(0, 1, 0), w); o.position.copy(q).addScaledVector(w, d); g.add(o); }; disk(0.46, 0, std('#c8772e')); disk(0.41, 0.02, std('#9fb4c2', { roughness: 0.12, metalness: 0.6 })); }
  // 보도 끝의 짙은 난간
  for (const [a, b] of [[11764, 11858], [11862, 11884]]) for (let s = a; s < b; s += 2) { post.add(G(s, 12.35, -0.2), G(s, 12.35, 1.24), 0.1); for (const e of [0.4, 0.6, 0.8, 1, 1.2]) rail.add(G(s, 12.35, e), G(Math.min(b, s + 2), 12.35, e), e > 1.1 ? 0.07 : 0.045); }
  // 둥근 네거리: 붉은 턱길과 흰 연석, 낮고 둥근 풀꽃 더미
  const C = G(11938, 27.5, 0), top = Math.max(...Array.from({ length: 12 }, (_, i) => field.height(C.x + 12 * Math.cos(i / 1.91), C.z + 12 * Math.sin(i / 1.91)))) + 0.04, ring = (a: number, b: number, e: number, f: number) => { const row = (r: number, y: number) => Array.from({ length: 49 }, (_, i) => V(C.x + r * Math.cos((i / 24) * Math.PI), y, C.z + r * Math.sin((i / 24) * Math.PI))); return sheet(row(a, top + e), row(b, top + f), 2); };
  put(g, ring(13.6, 13.6, 0, 0.14), std('#cfccc2', both)); put(g, ring(13.6, 13.3, 0.14, 0.14), std('#cfccc2', both)); put(g, ring(13.3, 11.1, 0.12, 0.13), weathered(std('#a8554a', both), 0.6)); put(g, ring(11.1, 11.1, 0.13, 0.3), std('#cfccc2', both)); put(g, ring(11.1, 10.7, 0.3, 0.3), std('#cfccc2', both)); put(g, ring(10.7, 0.1, 0.3, 0.45), weathered(std('#ffffff', { map: turf(92), ...both }), 0.7));
  const r = rng(93), tuft = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 1), std('#a3c83a', { roughness: 0.95 }), 260), M = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) { const q = 5.6 + 4.7 * r(), t = r() * 6.283, k = 0.75 + r() * 0.5; M.compose(V(C.x + q * Math.cos(t), top + 0.62, C.z + q * Math.sin(t)), new THREE.Quaternion(), V(k, k * 0.85, k)); tuft.setMatrixAt(i, M); }
  tuft.castShadow = tuft.receiveShadow = true; tuft.computeBoundingSphere();
  g.add(tuft, post.build(std('#4d565c', { roughness: 0.5, metalness: 0.2 })), rib.build(std('#1f9a5c', { roughness: 0.6 })), sash.build(std('#c9d4d6', { roughness: 0.5 })), rail.build(std('#7d8488', { roughness: 0.6, metalness: 0.2 })));
}

/** 2.0km 갈림길(2015-06 참고 자료, 줄 자리는 최근 참고 자료): 횡단보도 뒤로 외줄 차로 둘이 노란 빗금을 사이에 두고 갈라지고, 옛 다리에서는 둘 다 난간 두른 나무 데크로 건넌다. 두 데크 사이에는 옛 철길이 남아 있다. 난간 높이는 어림 */
export function lane20(field: TerrainField, g: THREE.Group, at: number) {
  const { R, base } = frame(field, at, 2020), P = (s: number, l: number, e: number) => { const q = roundAt(R, base + s, l); return V(q.x, q.y + e, q.z); }, [A, B, END] = [2022.5, 2050, 2089];
  const soft = (T: readonly (readonly [number, number])[]) => (s: number) => { let v = 0; for (let k = -3; k <= 3; k++) v += pick(T as unknown as number[][], s + k); return v / 7; }, W = soft(FORK20.white), Y = soft(FORK20.inner), M = soft(FORK20.main), X = soft(FORK20.edge);
  const road = weathered(std('#ffffff', { map: grain('#58595b', 97), ...both }), 0.5), slab = weathered(std('#a9a79f', both), 0.6), span = (a: number, b: number) => every(a, b, 0.5);
  const strip = (a: number, b: number, u: (s: number) => number, v: (s: number) => number, m: THREE.Material, e = 0.012, f = e) => { const S = span(a, b); put(g, sheet(S.map((s) => P(s, u(s), e)), S.map((s) => P(s, v(s), f)), 2.4), m, m === road); };
  strip(1994, A, () => 1.1, X, road); strip(A, END, (s) => Y(s) - 0.3, X, road); strip(A, END, (s) => Y(s) - 0.3, (s) => Y(s) - 0.3, slab, 0.012, -0.75); strip(2019, END, X, X, slab, 0.012, -0.75); strip(A, B, (s) => Y(s) - 0.3, X, slab, -0.75);
  put(g, sheet([P(A, 1.1, 0.012), P(A, Y(A), 0.012)], [P(A, 1.1, -0.9), P(A, Y(A), -0.9)], 2.4), slab);
  // 두 데크의 널
  const plank = new BeamBatch(); for (let s = A + 0.1; s < B; s += 0.2) { plank.add(P(s, Y(s) - 0.3, 0.012), P(s, X(s), 0.012), 0.185, 0.03); plank.add(P(s, -1.45, 0.012), P(s, 1.4, 0.012), 0.185, 0.03); } g.add(plank.build(weathered(std('#9a9084'), 0.8)));
  // 두 데크 양옆의 짙은 난간과, 빗금 끝을 막은 난간
  const rail = new BeamBatch(), H = [0.24, 0.46, 0.68, 0.9]; for (const l of [() => -1.5, () => 1.42, (s: number) => Y(s) - 0.36, (s: number) => X(s) + 0.06]) for (let s = A; s < B - 0.1; s += 2.5) { const n = Math.min(B, s + 2.5); for (const q of n >= B - 0.1 ? [s, n] : [s]) rail.add(P(q, l(q), -0.1), P(q, l(q), 1.14), 0.1); for (const e of H) rail.add(P(s, l(s), e), P(n, l(n), e), 0.045); rail.add(P(s, l(s), 1.16), P(n, l(n), 1.16), 0.12, 0.05); }
  // 갈림길 앞 오른쪽 가와, 합류 앞 강 쪽의 같은 난간
  const side = (a: number, b: number, l: (s: number) => number) => { const n = Math.round((b - a) / 2.5), q = (i: number) => a + ((b - a) * i) / n; for (let i = 0; i <= n; i++) { rail.add(P(q(i), l(q(i)), -0.4), P(q(i), l(q(i)), 1.14), 0.1); if (i < n) for (const e of [...H, 1.16]) rail.add(P(q(i), l(q(i)), e), P(q(i + 1), l(q(i + 1)), e), e > 1 ? 0.09 : 0.045); } };
  side(1995, A, (s) => X(s) + 0.35); side(2246, 2343.5, soft([[2246, 6.35], [2309, 6.35], [2322, 5.4], [2332, 4.1], [2338, 3.55], [2350, 3.45]]));
  const far = Y(A) - 0.36; for (let k = 0; k <= 2; k++) { const l = 1.42 + ((far - 1.42) * k) / 2; rail.add(P(A, l, 0), P(A, l, 1.14), 0.1); } for (const e of [...H, 1.16]) rail.add(P(A, 1.42, e), P(A, far, e), 0.05); g.add(rail.build(std('#3e4846', { metalness: 0.3, roughness: 0.6 })));
  // 사이의 옛 철길: 강판 보 위에 침목과 녹슨 레일
  const mid = (s: number) => (1.42 + Y(s) - 0.36) / 2, tie = new BeamBatch(), iron = new BeamBatch(); for (let s = A + 0.4; s < B; s += 0.6) tie.add(P(s, mid(s) - 1.05, -0.22), P(s, mid(s) + 1.05, -0.22), 0.2, 0.16);
  for (let s = A + 0.2; s < B; s += 2.5) { const n = Math.min(B, s + 2.5); for (const k of [-0.72, 0.72]) { iron.add(P(s, mid(s) + k, -0.07), P(n, mid(n) + k, -0.07), 0.07, 0.14); iron.add(P(s, mid(s) + k, -0.7), P(n, mid(n) + k, -0.7), 0.3, 0.8); } } g.add(tie.build(weathered(std('#4c4034'), 0.6)), iron.build(weathered(std('#6a4a38', { roughness: 0.8 }), 0.6)));
  // 줄
  const paint = (c: string) => std(c, { ...both, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 }), white = paint('#d8d5ca'), gold = paint('#c3a550'), line = (a: number, b: number, l: (s: number) => number, m: THREE.Material) => strip(a, b, (s) => l(s) - 0.055, (s) => l(s) + 0.055, m, 0.019);
  for (const [a, b] of [[2001, A], [B, END]]) { line(a, b, () => -1.08, white); line(a, b, W, white); line(a, b, M, gold); line(a, b, Y, gold); } line(1994, 1997.6, W, white);
  // 왼쪽 비탈과 옹벽을 뒤덮은 칡덩굴(2015-06). 난간 바로 밖에서 솟아 비탈 위까지 겹겹이 이어진다
  for (const [seed, lift] of [[151, 0], [152, 0.45]]) {
    const S = every(2011.5, 2055, 1), wave = (s: number, k: number) => 0.55 * Math.sin(s * 0.55 + k * 1.7 + seed) + 0.4 * Math.sin(s * 1.31 + k * 2.9) + 0.25 * Math.sin(s * 2.3 + k * 4.1 + seed), rows = [[-2.15, -2.4], [-2.6, -0.8], [-3.2, 0.5], [-3.9, 1.3], [-4.8, 1.7], [-5.8, 2.6], [-7, 2.7], [-8.4, 3.6], [-10, 3.8], [-12, 4.7], [-14.5, 5]].map(([l, e], k) => S.map((s) => { const end = Math.min(1, (s - 2010.5) / 6, (2056.5 - s) / 5), q = P(s, l - (k > 1 ? wave(s, k) : 0), 0), h = field.height(q.x, q.z) + 0.2; return q.setY(Math.max(h, q.y - 0.3 + (e + 0.3 + wave(s, k) + (k ? lift : 0)) * end)); }));
    const m = lush(seed, 1.4, 14); for (let k = 0; k + 1 < rows.length; k++) put(g, sheet(rows[k + 1], rows[k], 3.1), m);
  }
  for (let l = -2.25; l < 2; l += 0.85) put(g, sheet([P(1997.7, l, 0.019), P(2000.7, l, 0.019)], [P(1997.7, l + 0.45, 0.019), P(2000.7, l + 0.45, 0.019)], 2), white);
  for (let s = 2006; s < A; s += 1.75) { const e = Math.min(A - 0.2, s + 0.5 * (Y(s) - M(s))), y = M(s) + (Y(e) - M(s)) * Math.min(1, (e - s) / (0.5 * (Y(s) - M(s)))); if (Y(e) - M(s) > 0.5) put(g, sheet([P(s, M(s), 0.019), P(e, y, 0.019)], [P(s + 0.17, M(s), 0.019), P(e + 0.17, y, 0.019)], 2), gold); }
}

/** 11.46~11.85km: 양수역 서쪽 구내의 자갈 철길 일곱 줄과 전차선 문틀, 11.52km 의 작은 기계실(2026-09 참고 자료) */
export function yard115(field: TerrainField, g: THREE.Group) {
  const yard = YARDS.find((y) => y.s === 11600)!, line = Array.from({ length: 57 }, (_, i) => { const u = -4 + i * 10, [x, z] = toWorld(yard, u, 0); return { x, z, y: onLine(yard.level, u), tx: 1, tz: 0 }; }), steel = new BeamBatch(), mast = new BeamBatch(), wire = new BeamBatch();
  buildYardTracks(field, g, [line], steel, mast, wire); g.add(steel.build(std('#6e6a66', { roughness: 0.82 }), false), mast.build(weathered(std('#8b9190'), 0.6)), wire.build(std('#2b2d2e'), false, true));
  const [x, z] = toWorld(yard, 56, -15.4), [x1, z1] = toWorld(yard, 57, -15.4), y = onLine(yard.level, 56) - 0.6, ry = Math.atan2(x1 - x, z1 - z);
  g.add(new THREE.Mesh(merge([box(3, 2.7, 4.4, '#c9cbc4', T(x, y + 1.35, z, ry)), box(3.4, 0.16, 4.8, '#dfe0da', T(x, y + 2.78, z, ry))]), std('#ffffff', { vertexColors: true })));
}

/** 17.042~17.066km: 신원리 들머리의 갈색 나무 데크 난간(2015-07 참고 자료). 바닥은 노선의 나무 포장이다 */
export function deck170(field: TerrainField, g: THREE.Group, at: number) {
  const { R, base } = frame(field, at, 17054), P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, q.y + e, q.z); }, post = new BeamBatch(), bar = new BeamBatch(), S = every(17041, 17067, 2.17);
  for (const l of [-1.62, 1.62]) S.forEach((s, i) => { post.add(P(s, l, -0.2), P(s, l, 1.12), 0.16); post.add(P(s, l, 1.12), P(s, l, 1.2), 0.21); if (i) for (const e of [0.32, 0.66, 0.98]) bar.add(P(S[i - 1], l, e), P(s, l, e), 0.08); });
  g.add(post.build(std('#5a4035', { roughness: 0.7 })), bar.build(std('#6b4c3f', { roughness: 0.65 })));
}

/** 6.314km 왼쪽: 잿빛 골판을 두르고 붉은 벽돌빛 테를 두른 납작한 화장실·쉼터 건물(2025-11 참고 자료, 자리는 참고 자료, 높이는 어림) */
export function rest63(field: TerrainField, g: THREE.Group, at: number) {
  const { P } = frame(field, at, 6314), y = Math.max(...[[6302, -17.4], [6326, -17.4], [6302, -25.4], [6326, -25.4]].map(([s, l]) => { const q = P(s, l, 0); return field.height(q.x, q.z); })) + 0.12, Q = (s: number, l: number, e: number) => P(s, l, 0).setY(y + e), a = 6302, b = 6326.4, l0 = -17.4, l1 = -25.6, metal = weathered(std('#85867c', { roughness: 0.6, metalness: 0.15, ...both }), 0.4), glass = std('#46565c', { roughness: 0.2, ...both }), seam = new BeamBatch(), frameB = new BeamBatch();
  const wall = (u: THREE.Vector3, v: THREE.Vector3, e0: number, e1: number, m: THREE.Material) => put(g, sheet([u.clone().setY(y + e1), v.clone().setY(y + e1)], [u.clone().setY(y + e0), v.clone().setY(y + e0)], 3), m), c = [Q(a, l0, 0), Q(b, l0, 0), Q(b, l1, 0), Q(a, l1, 0)];
  // 길 쪽 벽은 유리문이 줄지은 앞 토막과 막힌 뒤 토막으로 나뉜다
  wall(c[0], Q(6316, l0, 0), 2.5, 3.6, metal); wall(c[0], Q(6316, l0, 0), 0, 2.5, glass); wall(Q(6316, l0, 0), c[1], 0, 3.6, metal); for (let i = 1; i < 4; i++) wall(c[i], c[(i + 1) % 4], 0, 3.6, metal);
  put(g, sheet([Q(a - 0.3, l0 + 0.3, 3.62), Q(b + 0.3, l0 + 0.3, 3.62)], [Q(a - 0.3, l1 - 0.3, 3.62), Q(b + 0.3, l1 - 0.3, 3.62)], 3), weathered(std('#c9c7bf', both), 0.6)); put(g, sheet([Q(a - 0.5, l0 + 1.6, 0.02), Q(b + 0.5, l0 + 1.6, 0.02)], [Q(a - 0.5, l0, 0.03), Q(b + 0.5, l0, 0.03)], 2), std('#a59f92', both), true);
  for (let s = 6316.6; s < b; s += 0.6) seam.add(Q(s, l0 + 0.02, 0), Q(s, l0 + 0.02, 3.6), 0.035); for (let l = l1 + 0.6; l < l0; l += 0.6) for (const s of [a - 0.02, b + 0.02]) seam.add(Q(s, l, 0), Q(s, l, 3.6), 0.035);
  for (const s of [a, 6304.8, 6307.6, 6310.4, 6313.2, 6316, b]) frameB.add(Q(s, l0 + 0.04, 0), Q(s, l0 + 0.04, 2.5), s === b || s === 6316 ? 0.42 : 0.16); frameB.add(Q(a, l0 + 0.04, 2.5), Q(6316, l0 + 0.04, 2.5), 0.16);
  g.add(seam.build(std('#6c6d64')), frameB.build(std('#c2542f')));
}
