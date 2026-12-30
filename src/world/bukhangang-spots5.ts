import * as THREE from 'three';
import { rng } from '../core/math';
import { FORD } from '../sections/bukhangang.mid';
import type { SpotKit } from './bukhangang-spots';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 92번 조종천을 건너는 옛 경춘선 철교 [처음, 끝, 왼쪽 끝, 오른쪽 끝].
 *  자리·길이·폭·교각 자리는 참고 자료(화소 0.25m), 거더와 난간의 모양은 2026년 8월 참고 자료, 바닥의 줄은 2015년 7월 참고 자료를 따랐다.
 *  2015년의 나무 난간은 지금 쇠 세로살 난간으로 바뀌어 최근 모습을 따른다. 높이는 어림이다 */
export const OLD_RAIL_BRIDGE = { from: 26699.5, to: 26863.7, l: -1.95, r: 1.95 };
const PIERS = [26722.9, 26743.2, 26762.7, 26782.8, 26802.7, 26823.2, 26843.5], CAGES = [26735.8, 26763.1, 26794.4, 26823.1, 26844.1];
/** 북한강 1~104번을 최근 참고 자료와 다시 견주며 더한 시설. water 는 다리 밑 물 높이 */
export function buildSpots5({ has, V, put, mesh, group }: SpotKit, ground: (x: number, z: number) => number, water: (s: number) => number) {
  // 88번(2024년 1월 참고 자료, 2015년 7월 참고 자료): 은색 기둥에 가는 줄 일곱 난간, 줄지은 질그릇 화분, 마을 끝의 가로등
  if (has(25761) || has(25886)) {
    const bars = new BeamBatch(), wires = new BeamBatch(), l = 2.45, a = 25766, d = 2.5, n = 48; for (let i = 0; i <= n; i++) { const s = a + i * d; if (!has(s)) continue; bars.add(V(s, l, -0.2), V(s, l, 1.15), 0.06, 0.15); if (i < n && has(s + d)) for (let k = 0; k < 7; k++) wires.add(V(s, l, 0.17 + k * 0.155), V(s + d, l, 0.17 + k * 0.155), 0.022); }
    const m = weathered(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#a2a7a8' }), 0.5); group.add(bars.build(m), wires.build(m, false, true));
    // 난간 밖의 돌망태: 잿빛 막돌을 채운 낮은 턱
    const gabion = canvasTexture(512, 512, (g) => { const r = rng(88); g.fillStyle = '#4d4d49'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 520; i++) { const v = 128 + r() * 74, x = r() * 512, y = r() * 512, w = 9 + r() * 12, h = 7 + r() * 9, t = r() * 3; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + dx, y + dy, w, h, t, 0, 7); g.fill(); } } }, true), rows: [number, number][] = [[2.6, -0.5], [2.62, 0.06], [3.75, -0.02], [3.95, -1.1]], pos: number[] = [], uv: number[] = [], idx: number[] = []; let prev = -1;
    for (let s = a; s <= 25886; s += 2) { if (!has(s)) { prev = -1; continue; } const at = pos.length / 3; let u = 0; rows.forEach(([q, y], i) => { const p = V(s, q, y); if (i) u += Math.hypot(q - rows[i - 1][0], y - rows[i - 1][1]); pos.push(p.x, p.y, p.z); uv.push(u / 2, (s - a) / 2); }); if (prev >= 0) for (let i = 0; i < 3; i++) idx.push(prev + i, at + i, prev + i + 1, prev + i + 1, at + i, at + i + 1); prev = at; }
    if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map: gabion, side: THREE.DoubleSide }), 0.8)); }
    for (const [s, q] of [[25797, -2.7], [25798.5, -2.9], [25800, -3.1], [25801.3, -3.3], [25802.6, -3.4]]) if (has(s)) put(s, q, [cyl(0.2, 0.26, 0.22, 14, '#5d4c40', T(0, 0.11, 0)), cyl(0.44, 0.2, 0.34, 18, '#6b584a', T(0, 0.38, 0)), cyl(0.4, 0.4, 0.02, 18, '#43362b', T(0, 0.545, 0))], 0, V(s, q, 0, true).y);
  }
  if (has(25722)) put(25722, 4.1, [cyl(0.06, 0.1, 7.4, 12, '#b9bdbc', T(0, 3.7, 0)), box(1.9, 0.07, 0.07, '#b9bdbc', T(0.95, 7.42, 0, 0, 0, 0.06)), box(0.62, 0.1, 0.24, '#c9cccb', T(2.1, 7.5, 0)), box(0.34, 0.5, 0.24, '#a7aaa8', T(0, 1.3, 0.12))], 0, V(25722, 4.1, 0, true).y);
  const B = OLD_RAIL_BRIDGE; if (![B.from, (B.from + B.to) / 2, B.to].some(has)) return;
  type P2 = [number, number];
  /** 노선을 따라 도는 띠: (옆, 높이) 두 점 사이를 잇는다. uv 는 m/k */
  const strip = (a: number, b: number, p: P2, q: P2, k = 1, step = 2) => {
    const n = Math.max(1, Math.ceil((b - a) / step)), pos: number[] = [], uv: number[] = [], idx: number[] = [], w = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n; [p, q].forEach(([l, y], e) => { const o = V(s, l, y); pos.push(o.x, o.y, o.z); uv.push((e * w) / k, (s - B.from) / k); }); if (i < n) { const e = i * 2; idx.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const flat = (color: string, k = 0.8, side: THREE.Side = THREE.FrontSide) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color, side }), k);
  const paintOn = (color: string) => { const m = flat(color, 1, THREE.DoubleSide); m.polygonOffset = true; m.polygonOffsetFactor = -6; m.polygonOffsetUnits = -12; return m; };

  // 바닥: 길과 가로로 놓인 널. 참고 자료의 고른 짙은 회갈색
  const boards = canvasTexture(1024, 1024, (g) => {
    const r = rng(921), h = 1024 / 16; g.fillStyle = '#6a5b52'; g.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 16; j++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,232,214' : '40,22,16'},${r() * 0.1})`; g.fillRect(0, j * h, 1024, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,236,220' : '48,28,20'},${0.03 + r() * 0.05})`; g.fillRect(r() * 1024, j * h + r() * h, 80 + r() * 400, 1 + r() * 2); } g.fillStyle = 'rgba(30,22,18,0.72)'; g.fillRect(0, j * h, 1024, 4); if (j % 2) g.fillRect(r() * 1024, j * h, 3, h); }
  }, true);
  const wood = weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, map: boards, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 0.7), up = 0.014, mid = 0.1;
  mesh(strip(B.from, B.to, [B.l, up], [B.r, up], 2.4), wood);
  mesh(strip(B.from, B.to, [mid - 0.05, up + 0.008], [mid + 0.05, up + 0.008]), paintOn('#bd9a3e'));
  const ticks: THREE.BufferGeometry[] = []; for (let s = B.from + 0.4; s < B.to - 0.2; s += 0.6) ticks.push(strip(s, s + 0.07, [mid + 0.1, up + 0.008], [B.r - 0.15, up + 0.008])); mesh(merge(ticks), paintOn('#76819c'));

  // 상판 옆의 짙은 쇠 턱과 그 밑의 붉은 강판
  const dark = flat('#34373a', 0.6, THREE.DoubleSide), redSkin = flat('#a5323c', 0.7, THREE.DoubleSide), GL = -1.9, GR = 0.35, top = -0.16, low = -2;
  for (const [l, e] of [[B.l - 0.12, 0.17], [B.r + 0.12, -0.17]]) { mesh(strip(B.from, B.to, [l, 0.1], [l, -0.14]), dark); mesh(strip(B.from, B.to, [l, 0.1], [l + e, 0.1]), dark); mesh(strip(B.from, B.to, [l + e, 0.1], [l + e, 0]), dark); }
  mesh(strip(B.from, B.to, [B.l - 0.12, -0.14], [B.r + 0.12, -0.14]), redSkin);
  // 거더 두 줄. 교각마다 끊기고 틈은 5cm 쯤 비어 있다
  const red = new BeamBatch(), ends = [B.from, ...PIERS, B.to];
  for (let i = 0; i < ends.length - 1; i++) {
    const a = ends[i] + 0.12, b = ends[i + 1] - 0.12;
    for (const l of [GL, GR]) { mesh(strip(a, b, [l, top], [l, low]), redSkin, true); for (const y of [top - 0.02, low]) { mesh(strip(a, b, [l - 0.19, y], [l + 0.19, y]), redSkin); if (y === low) for (const e of [-0.19, 0.19]) mesh(strip(a, b, [l + e, y], [l + e, y + 0.09]), redSkin); } }
    const n = Math.round((b - a) / 1.45); for (let j = 0; j <= n; j++) { const s = a + ((b - a) * j) / n; for (const [l, e] of [[GL, -0.08], [GR, 0.08]]) red.add(V(s, l + e, low + 0.03), V(s, l + e, top - 0.03), 0.05, 0.15); }
    // 아래쪽 가새: 두 거더 사이를 갈지자로 잇는다
    const m = Math.round((b - a) / 2.4); for (let j = 0; j < m; j++) { const s = a + ((b - a) * j) / m, e = a + ((b - a) * (j + 1)) / m; red.add(V(s, j % 2 ? GL : GR, low + 0.06), V(e, j % 2 ? GR : GL, low + 0.06), 0.09, 0.09); red.add(V(s, GL, low + 0.06), V(s, GR, low + 0.06), 0.08, 0.08); }
    // 오른쪽으로 내민 상판을 받치는 세모 받침
    for (let s = a + 1.1; s < b; s += 2.2) { red.add(V(s, GR + 0.08, low + 0.55), V(s, B.r + 0.02, -0.26), 0.1, 0.14); red.add(V(s, GR, -0.24), V(s, B.r + 0.1, -0.24), 0.12, 0.18); }
  }

  // 난간: 2m 마다 기둥, 위아래 가로대와 가는 세로살. 왼쪽은 짙고 오른쪽은 밝은 회색
  const spokes = (c: string) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, map: canvasTexture(512, 64, (g) => { g.clearRect(0, 0, 512, 64); g.fillStyle = c; for (let i = 0; i < 14; i++) g.fillRect(12 + i * (512 / 14), 0, 7, 64); }) }); m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; return m; };
  const n = Math.round((B.to - B.from) / 2), d = (B.to - B.from) / n;
  for (const [l, c] of [[B.l - 0.02, '#4a4d50'], [B.r + 0.02, '#a3a8ab']] as const) {
    const bars = new BeamBatch(); for (let i = 0; i <= n; i++) { const s = B.from + i * d; bars.add(V(s, l, 0.02), V(s, l, 1.2), 0.08, 0.08); if (i < n) for (const [y, w] of [[1.16, 0.06], [1.02, 0.035], [0.16, 0.04]]) bars.add(V(s, l, y), V(s + d, l, y), w); }
    group.add(bars.build(flat(c, 0.5)));
    const g = strip(B.from, B.to, [l, 0.16], [l, 1.02], 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 2, i % 2); mesh(g, spokes(c));
  }
  // 왼쪽 기둥마다 바깥에 걸린 검은 화분과 낮은 풀
  const at = Array.from({ length: n - 1 }, (_, i) => B.from + (i + 1) * d).filter((s) => !CAGES.some((c) => Math.abs(c - s) < 1.4)), tuft = canvasTexture(256, 128, (g) => { const q = rng(33); g.clearRect(0, 0, 256, 128); for (let i = 0; i < 190; i++) { const x = 14 + q() * 228, y = 40 + q() * 84; g.fillStyle = ['#5d7a3c', '#6f8a48', '#48632f', '#80804c'][Math.floor(q() * 4)]; g.beginPath(); g.ellipse(x, y, 8 + q() * 7, 3 + q() * 3, q() * 3, 0, 7); g.fill(); } });
  for (const s of at) put(s, B.l - 0.22, [box(0.24, 0.24, 0.66, '#2b2c2b', T(0, 0.88, 0)), box(0.2, 0.02, 0.6, '#4a3a2c', T(0, 0.995, 0))], 0, V(s, B.l, 0).y);
  const planes: THREE.BufferGeometry[] = [], uv: number[] = []; for (const [a, w] of [[Math.PI / 2, 0.72], [Math.PI / 2 + 0.6, 0.5], [Math.PI / 2 - 0.6, 0.5]]) for (const f of [0, Math.PI]) { planes.push(tint(new THREE.PlaneGeometry(w, 0.3), '#ffffff', T(0, 0.12, 0, a + f))); uv.push(0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1); }
  const leaf = merge(planes); if (leaf.attributes.position.count * 2 === uv.length) leaf.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); else throw new Error('화분 잎의 점 수가 다릅니다');
  leaf.setAttribute('normal', new THREE.Float32BufferAttribute(uv.flatMap((_, i) => (i % 2 ? [] : [0, 1, 0])), 3));
  const im = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, alphaTest: 0.4, map: tuft }), at.length), r = rng(5); at.forEach((s, i) => { const p = V(s, B.l - 0.22, 1), q = V(s + 1, B.l - 0.22, 1); im.setMatrixAt(i, T(p.x, p.y, p.z, Math.atan2(q.x - p.x, q.z - p.z) + (r() - 0.5) * 0.2, 0, 0, 0.8 + r() * 0.4)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);

  // 왼쪽 난간 밖에 매단 붉은 점검 발판: 난간 두 줄과 거더 아래로 비스듬한 받침
  for (const s of CAGES) {
    const a = s - 0.8, b = s + 0.8, i = B.l - 0.2, o = B.l - 1.25;
    for (let k = 0; k <= 5; k++) red.add(V(a, i + ((o - i) * k) / 5, 0.62), V(b, i + ((o - i) * k) / 5, 0.62), 0.1, 0.05);
    for (const y of [1.15, 1.65]) { red.add(V(a, o, y), V(b, o, y), 0.05); for (const e of [a, b]) red.add(V(e, i, y), V(e, o, y), 0.05); }
    for (const e of [a, s, b]) red.add(V(e, o, 0.6), V(e, o, 1.65), 0.05); for (const e of [a, b]) red.add(V(e, i, 0.6), V(e, i, 1.65), 0.05);
    for (const e of [-0.3, 0.3]) { red.add(V(s + e, o + 0.1, 0.58), V(s + e - 2.2, GL - 0.1, -1.6), 0.1, 0.12); red.add(V(s + e - 0.6, i, 0.58), V(s + e - 3, i, 0), 0.08, 0.1); }
  }
  group.add(red.build(flat('#a5323c', 0.7)));

  // 흰 교각: 물길 쪽(노선과 가로) 두 끝이 둥글고 위로 좁아진다. 밑에 낮은 콘크리트 기초
  const stone: THREE.BufferGeometry[] = [], oval = (s: number, y0: number, y1: number, wide: [number, number], thick: [number, number], c: string, l = -0.8) => {
    const N = 28, pos: number[] = [], idx: number[] = [], ring = (y: number, w: number, t: number) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, x = Math.cos(a) * (t / 2), side = Math.sin(a) >= 0 ? 1 : -1, z = Math.sin(a) * (t / 2) + side * (w - t) / 2, p = V(s + x, l + z, 0); pos.push(p.x, y, p.z); } };
    ring(y0, wide[0], thick[0]); ring(y1, wide[1], thick[1]); for (let i = 0; i < N; i++) { const a = i, b = (i + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); } for (let i = 1; i < N - 1; i++) idx.push(N, N + i + 1, N + i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); stone.push(tint(g, c));
  };
  for (const s of PIERS) { const y = V(s, 0, low).y, p = V(s, -0.8, 0), w = Math.max(water(s), ground(p.x, p.z)), h = y - w; oval(s, w - 1.5, w + Math.min(0.45, h * 0.2), [6.2, 5.9], [3.2, 2.9], '#8b877c'); oval(s, w + Math.min(0.4, h * 0.18), y - 0.02, [5.1, 3.7], [2.2, 1.55], '#d3d5d3'); }
  // 양 끝의 콘크리트 교대
  for (const [s, e] of [[B.from, -1], [B.to, 1]]) put(s + e * 1.1, 0, [box(4.7, 6.5, 2, '#8a877d', T(0, -3.35 - 0.16, 0))], 0, V(s, 0, 0).y);
  mesh(merge(stone), weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 0.9), true);

  // 다리 밑을 비스듬히 지나는 낮은 콘크리트 길: 물 위로 조금 올라온 둑이고 양 끝은 땅을 따라간다
  const line = new THREE.CatmullRomCurve3(FORD.map(([q, l, y]) => V(q, l, 0).setY(y))), M = 80, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= M; i++) { const t = i / M, c = line.getPointAt(t), k = line.getTangentAt(t), L = Math.hypot(k.x, k.z), nx = -k.z / L, nz = k.x / L; for (const [o, e] of [[-2.35, -1.6], [-2.2, 0], [2.2, 0], [2.35, -1.6]]) pos.push(c.x + nx * o, c.y + e, c.z + nz * o); if (i < M) for (let j = 0; j < 3; j++) { const a = i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); const fgn = fg.toNonIndexed(); fgn.computeVertexNormals(); mesh(fgn, flat('#a5a196', 0.9, THREE.DoubleSide));
}
