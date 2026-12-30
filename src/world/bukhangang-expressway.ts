import * as THREE from 'three';
import { lerp, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import type { SectionData } from '../sections/types';
import { box, cyl, merge, sweepBy, T, tint, type Station } from './geo';

/** 5.16km 위를 높이 지나 북한강을 건너는 수도권제2순환고속도로 다리.
 *  가운데 선은 상판 위 참고 자료(2024-03) 두 줄의 한가운데, 폭은 참고 자료(24m, 나들목 쪽으로 갈수록 넓다), 교각 자리와 높이는 다리 밑 참고 자료(서쪽 2025-11, 동쪽 2026-08)의 방향이 만나는 곳에서 쟀다.
 *  상판은 하나이고 가운데 방호벽이 오가는 길을 나눈다. 상판 두께, 등 사이 거리, 산에 묻힌 양 끝은 어림이다 */
type Pt = [number, number];
/** 가운데 선의 원점과 동쪽으로 가는 방향. 아래의 u 는 이 점에서 잰 거리(m) */
const O: Pt = [2387.7, -5607.7], D: Pt = [0.6843, 0.7292], WEST = -452, EAST = 603, JOINT = -45;
/** 강 위의 네모 교각과 서쪽 둑 위의 세 기둥 교각 */
const PIERS = [12, 116, 220, 325, 430, 552], BENTS = [-45, -90, -134.5, -179, -224, -269, -314, -359, -404];
/** 상판 윗면의 높이와 폭 */
const top = (u: number) => 87.3 + u * 0.016, wide = (u: number) => 24 + 4.5 * smoothstep(20, -180, u);
const at = (u: number, l = 0): Pt => [O[0] + D[0] * u - D[1] * l, O[1] + D[1] * u + D[0] * l];
/** 상자 상판의 두께: 교각 위가 두껍고 칸 가운데가 얇다 */
const deep = (u: number) => { const p = [JOINT, ...PIERS, 601], i = Math.max(1, p.findIndex((q) => q >= u)), t = (u - p[i - 1]) / (p[i] - p[i - 1]); return i === 1 ? lerp(3, 6, t * t) : i === p.length - 1 ? lerp(6, 3, 1 - (1 - t) ** 2) : 3.2 + 2.8 * (2 * t - 1) ** 2; };
const done = new WeakSet<object>();

/** 땅에 붙어 있던 지도의 다리 줄(와 동쪽 굴 앞의 짧은 이음)을 뺀다 */
export function dropExpressway(data: SectionData) {
  const v = data.vector; if (done.has(v)) return; done.add(v);
  v.roads = v.roads.filter((r) => !(r.k === 'motorway' && r.p.every((_, i) => i % 2 || (r.p[i] > 2060 && r.p[i] < 2860 && r.p[i + 1] > -5960 && r.p[i + 1] < -5115)) && (r.b || r.p[0] > 2800)));
}
/** 고도 자료의 산은 다리가 놓이기 전 모습이라 양 끝에서 상판보다 높다. 상판 폭만큼 깎는다 */
export function expresswayGround(x: number, z: number, y: number) {
  const u = (x - O[0]) * D[0] + (z - O[1]) * D[1]; if (u < WEST - 25 || u > EAST + 14 || (u > -380 && u < 555)) return y; const l = Math.abs((z - O[1]) * D[0] - (x - O[0]) * D[1]); if (l > 45) return y;
  return Math.min(y, top(u) - (u > 0 ? 4 : 1.2) + Math.max(0, l - 15) * 1.1 + Math.max(0, WEST - u) * 1.2);
}

export function buildExpressway(route: Route, natural: (x: number, z: number) => number, water: number, mesh: (g: THREE.BufferGeometry, cast: boolean) => unknown) {
  if (!route.nearest(O[0], O[1], 2600)) return;
  const st = (u: number, l = 0, dy = 0): Station => { const [x, z] = at(u, l); return { x, y: top(u) + dy, z, tx: D[0], tz: D[1] }; }, turn = Math.atan2(D[0], D[1]);
  const put = (g: THREE.BufferGeometry, u: number, l: number, y: number) => { const [x, z] = at(u, l); return g.applyMatrix4(T(x, y, z, turn)); };
  /** 닫힌 단면을 자리마다 바꾸며 민다 */
  const run = (us: number[], color: string, section: (u: number) => Pt[]) => {
    const flip = section(us[0]).reduce((m, [x, y], i, q) => { const [X, Y] = q[(i + 1) % q.length]; return m + x * Y - X * y; }, 0) > 0;
    const g = sweepBy(us.map((u) => st(u)), us.map((u) => { const q = section(u); if (flip) q.reverse(); return [...q, q[0]]; })).toNonIndexed(); g.computeVertexNormals(); return tint(g, color);
  };
  const steps = (a: number, b: number, d: number) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
  const cuts = [WEST, -314, -179, JOINT, 64, 168, 272, 377, 490, EAST];
  for (let c = 1; c < cuts.length; c++) {
    const a = cuts[c - 1], b = cuts[c], g: THREE.BufferGeometry[] = [], boxy = a >= JOINT, us = steps(a, b, boxy ? 8.7 : 45);
    // 바닥판: 얇은 가장자리와 안쪽으로 두꺼워지는 밑면
    g.push(run(us, '#aeaca2', (u) => { const h = wide(u) / 2; return [[-h, 0], [h, 0], [h, -0.35], [h - 5.2, boxy ? -0.75 : -0.4], [-h + 5.2, boxy ? -0.75 : -0.4], [-h, -0.35]]; }));
    for (const e of [-1, 1]) {
      g.push(run(us, '#a7a59b', (u) => { const h = e * (wide(u) / 2); return [[h, 1], [h, -0.55], [h - e * 0.45, -0.3], [h - e * 0.45, 0.02], [h - e * 0.25, 1]]; }));
      g.push(run(us, '#b9bdbe', (u) => { const h = e * (wide(u) / 2 - 0.12); return [[h - 0.07, 1.42], [h + 0.07, 1.42], [h + 0.07, 1.28], [h - 0.07, 1.28]]; }));
      for (const u of steps(a, b, 6).slice(1)) g.push(put(box(0.1, 0.4, 0.1, '#a9adae'), u, e * (wide(u) / 2 - 0.12), top(u) + 1.15));
    }
    // 가운데 방호벽과 파란 띠
    g.push(run(us, '#a7a59b', () => [[-0.12, 1.15], [0.12, 1.15], [0.34, 0.02], [-0.34, 0.02]]), run(us, '#3f7fb4', () => [[-0.16, 1.12], [0.16, 1.12], [0.215, 0.84], [-0.215, 0.84]]));
    // 길 줄: 가운데 쪽 노란 줄, 바깥 흰 줄, 차로 사이의 토막
    const stripe = (l: (u: number) => number, w: number, color: string, list = us) => tint(sweepBy(list.map((u) => st(u, 0, 0.04)), list.map((u) => [[l(u) - w / 2, 0], [l(u) + w / 2, 0]] as Pt[])), color);
    for (const e of [-1, 1]) { g.push(stripe(() => e * 1.5, 0.2, '#c9a53a'), stripe((u) => e * (wide(u) / 2 - 3.1), 0.2, '#dedfda')); for (const u of steps(a, b, 20).slice(1)) g.push(stripe(() => e * 5.1, 0.18, '#dedfda', [u - 8, u])); }
    if (boxy) {
      // 상자: 위가 조금 넓고, 밑면은 교각 위에서 내려온다. 내민 바닥판 밑의 갈비
      g.push(run(us, '#98968c', (u) => { const y = -deep(u), h = wide(u) / 2 - 6.6; return [[-h, -0.7], [-h + 0.7, y], [h - 0.7, y], [h, -0.7]]; }));
      for (const u of steps(a, b, 3.4).slice(1)) for (const e of [-1, 1]) { const h = wide(u) / 2, s = new THREE.Shape([[h - 0.6, -0.36], [h - 6.65, -0.7], [h - 6.5, -1.7]].map(([x, y]) => new THREE.Vector2(x * e, y))), q = new THREE.ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: false }); g.push(tint(put(q, u, 0, top(u)), '#8f8d83')); }
    } else for (let i = 0; i < 9; i++) { const k = i / 4 - 1; g.push(run(us, '#8f8d84', (u) => { const o = k * (wide(u) / 2 - 1.5); return [[o - 0.35, -0.4], [o - 0.35, -0.7], [o - 0.12, -0.8], [o - 0.12, -2.3], [o - 0.32, -2.7], [o + 0.32, -2.7], [o + 0.12, -2.3], [o + 0.12, -0.8], [o + 0.35, -0.7], [o + 0.35, -0.4]]; })); }
    // 가로등(가는 기둥과 안쪽으로 뻗은 팔)
    for (const u of steps(a, b, 53).slice(1)) for (const e of [-1, 1]) { const l = e * (wide(u) / 2 - 0.2), v = u - (e > 0 ? 26 : 0); if (v < a) continue; g.push(put(cyl(0.07, 0.12, 10, 8, '#9da1a1'), v, l, top(v) + 5.5), put(box(2.6, 0.09, 0.09, '#9da1a1'), v, l - e * 1.3, top(v) + 10.45), put(box(0.7, 0.12, 0.28, '#8a8e8e'), v, l - e * 2.7, top(v) + 10.45)); }
    const foot = (u: number, l = 0) => { const [x, z] = at(u, l); return Math.min(natural(x, z), water - 4) - 2; };
    // 강 위의 교각: 다리와 직각으로 넓고, 좁은 면에는 세로로 깊은 홈이 있다
    for (const u of PIERS) if (u >= a && u < b) {
      const y0 = foot(u), y1 = top(u) - deep(u) + 0.1, w = 4.8, t = 2.5, n = 0.8, s = new THREE.Shape([[-w, -t], [w, -t], [w, -n], [w - 1.5, -n], [w - 1.5, n], [w, n], [w, t], [-w, t], [-w, n], [-w + 1.5, n], [-w + 1.5, -n], [-w, -n]].map(([x, y]) => new THREE.Vector2(x, y)));
      const q = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2); g.push(tint(put(q, u, 0, y0), '#a5a398')); for (let y = y1 - 9; y > y0 + 6; y -= 14) g.push(put(box(w * 2 - 0.3, 1.6, n * 2 + 0.1, '#9b998f'), u, 0, y));
    }
    // 서쪽: 둥근 기둥 셋과 머리보
    for (const u of BENTS) if (u >= a && u < b) {
      const y1 = top(u) - 2.7, h = wide(u) / 2 - 1; g.push(put(box(h * 2, 1.7, 2.3, '#a3a196'), u, 0, y1 - 0.85));
      for (const k of [-1, 0, 1]) { const l = k * h * 0.66, [x, z] = at(u, l), y0 = natural(x, z) - 1.5; if (y1 - 1.6 - y0 > 2) g.push(put(cyl(1, 1, y1 - 1.6 - y0, 18, '#aeaca1'), u, l, (y1 - 1.6 + y0) / 2)); }
    }
    // 동쪽 끝의 굴 어귀: 흰 콘크리트 벽과 굴 둘
    if (b === EAST) { const y = top(EAST); g.push(put(box(29, 14, 1.4, '#b3b1a8'), EAST, 0, y + 3)); for (const e of [-1, 1]) g.push(put(cyl(5, 5, 0.3, 24, '#24272a').rotateX(Math.PI / 2), EAST - 0.75, e * 6, y + 1.6)); }
    mesh(merge(g.map((q) => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; })), true);
  }
}
