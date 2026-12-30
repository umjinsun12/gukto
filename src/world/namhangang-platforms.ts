import * as THREE from 'three';
import { clamp } from '../core/math';
import { box, merge, sweep, sweepBy, T, type Station } from './geo';
import { gravel } from './namhangang-park';
import { weathered } from './weather';

type P2 = [number, number];
/** 승강장 하나: 지붕 가운데 물받이의 두 끝(x, z), 승강기 위 유리 지붕의 자리(m), 첫머리에서 좁아지는 폭 [왼쪽, 오른쪽](m, 30m 걸쳐 제 폭이 된다) */
interface Stop { a: P2; b: P2; lift: number; thin?: [number, number] }
/** 신원역(60번)과 국수역(74번)의 승강장. 자리, 길이, 폭, 유리 지붕은 참고 자료에서 쟀고, 두 역 모두 두 선로를 사이에 둔 승강장 둘이다. 길에서 가까이 볼 수 없어 높이와 기둥은 어림이다 */
const STOPS: Stop[] = [
  { a: [5514.1, 1290.8], b: [5626.8, 1467.4], lift: 52, thin: [2.1, 3.4] }, { a: [5501.6, 1298.7], b: [5614.3, 1475.3], lift: 52, thin: [3.4, 2.7] },
  { a: [7775.4, 2444.5], b: [7977.8, 2387.8], lift: 128 }, { a: [7779.2, 2458.6], b: [7981.6, 2401.3], lift: 128 },
];
/** 지붕 반폭, 승강장 반폭, 레일에서 승강장 바닥까지(전동차 바닥 높이), 바닥에서 물받이와 처마까지(m). 높이는 어림 */
const HALF = 3.42, SLAB = 3.2, UP = 1.1, VALLEY = 3.5, EAVE = 4.25, BAY = 9;
const frame = ({ a, b }: Stop) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { L, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L }; };
/** 선로 높이에 맞춘 승강장과 흰 나비꼴 지붕. lines 는 이 조각의 선로 */
export function buildPlatforms(group: THREE.Group, lines: Station[][]) {
  const level = (x: number, z: number) => { let d0 = 14, y = NaN; for (const path of lines) for (let i = 0; i + 1 < path.length; i++) { const a = path[i], b = path[i + 1], ux = b.x - a.x, uz = b.z - a.z, t = clamp(((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz), 0, 1), d = Math.hypot(a.x + ux * t - x, a.z + uz * t - z); if (d < d0) { d0 = d; y = a.y + (b.y - a.y) * t; } } return y; };
  const roof: THREE.BufferGeometry[] = [], under: THREE.BufferGeometry[] = [], slab: THREE.BufferGeometry[] = [], yellow: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], gutter: THREE.BufferGeometry[] = [], bed: THREE.BufferGeometry[] = [], bits: THREE.BufferGeometry[] = [];
  for (const s of STOPS) {
    const { L, tx, tz } = frame(s), n = Math.round(L / 5), at = (u: number): Station => { const x = s.a[0] + tx * u, z = s.a[1] + tz * u; return { x, z, y: level(x, z) + UP, tx, tz }; };
    const way = Array.from({ length: n + 1 }, (_, i) => at((L * i) / n)); if (way.some((p) => !Number.isFinite(p.y))) continue;
    const w = (i: number, e: 0 | 1) => { const t = clamp((L * i) / n / 30, 0, 1); return s.thin ? s.thin[e] + (HALF - s.thin[e]) * t : HALF; }, eave = (k: number) => VALLEY + ((EAVE - VALLEY) * k) / HALF, ry = Math.atan2(tx, tz);
    // 지붕: 가운데 물받이로 기운 두 면. 위는 희고 아랫면은 잿빛
    for (const e of [-1, 1] as const) {
      const k = (i: number) => w(i, e < 0 ? 0 : 1), sec = (i: number, d: number): P2[] => { const o: P2[] = [[e * 0.16, VALLEY + 0.02 + d], [e * k(i), eave(k(i)) + d]]; return e < 0 ? o.reverse() : o; };
      roof.push(sweepBy(way, way.map((_, i) => sec(i, 0.1)))); under.push(sweepBy(way, way.map((_, i) => sec(i, 0))));
      roof.push(sweepBy(way, way.map((_, i) => { const o: P2[] = [[e * (k(i) + 0.02), eave(k(i)) + 0.12], [e * (k(i) + 0.02), eave(k(i)) - 0.12]]; return e < 0 ? o.reverse() : o; })));
    }
    gutter.push(sweep(way, [[0.17, VALLEY + 0.1], [0.17, VALLEY - 0.12], [-0.17, VALLEY - 0.12], [-0.17, VALLEY + 0.1], [-0.15, VALLEY - 0.02], [0.15, VALLEY - 0.02]], 1, true));
    // 승강장: 콘크리트 옆면, 바닥, 노란 줄
    slab.push(sweep(way, [[SLAB, 0], [SLAB, -0.25], [SLAB - 0.35, -0.25], [SLAB - 0.35, -2.2], [-SLAB + 0.35, -2.2], [-SLAB + 0.35, -0.25], [-SLAB, -0.25], [-SLAB, 0]], 1, true));
    for (const e of [-1, 1]) yellow.push(sweep(way, [[e * (SLAB - 1) - 0.17, 0.012], [e * (SLAB - 1) + 0.17, 0.012]]));
    for (const u of [0, L]) { const p = at(u); slab.push(new THREE.BoxGeometry(2 * SLAB - 0.7, 2.2, 0.3).applyMatrix4(T(p.x, p.y - 1.1, p.z, ry))); }
    // 두 승강장 사이의 자갈 바닥
    const mate = STOPS[STOPS.indexOf(s) + 1]; if (mate && STOPS.indexOf(s) % 2 === 0) { const o = -(mate.a[0] - s.a[0]) * tz + (mate.a[1] - s.a[1]) * tx, l = SLAB - 0.4, r = o - l, g = sweep(way, [[l, -UP - 0.2], [r, -UP - 0.2]], 2.4), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (r - l) / 2.4); bed.push(g); }
    // 기둥과 두 팔
    const N = Math.round((L - 5) / BAY); for (let i = 0; i <= N; i++) {
      const p = at(2.5 + ((L - 5) * i) / N); bits.push(box(0.26, VALLEY, 0.26, '#c9cdcd', T(p.x, p.y + VALLEY / 2 - 0.1, p.z, ry)));
      for (const e of [-1, 1]) { const m = 1.5; bits.push(box(2.9, 0.18, 0.14, '#c9cdcd', T(p.x - tz * e * m, p.y + eave(m) - 0.14, p.z + tx * e * m, ry).multiply(new THREE.Matrix4().makeRotationZ(-e * Math.atan((EAVE - VALLEY) / HALF))))); }
    }
    // 승강기 위의 유리 지붕
    const g = at(s.lift + 1.6); glass.push(new THREE.BoxGeometry(2.7, 0.5, 2.8).applyMatrix4(T(g.x, g.y + EAVE - 0.05, g.z, ry))); for (const e of [-1, 1]) roof.push(new THREE.BoxGeometry(0.12, 0.56, 3).applyMatrix4(T(g.x - tz * e * 1.4, g.y + EAVE - 0.05, g.z + tx * e * 1.4, ry)), new THREE.BoxGeometry(2.8, 0.56, 0.12).applyMatrix4(T(g.x + tx * e * 1.45, g.y + EAVE - 0.05, g.z + tz * e * 1.45, ry)));
  }
  if (!roof.length) return;
  const plain = (l: THREE.BufferGeometry[]) => merge(l.map((q) => { const g = q.index ? q.toNonIndexed() : q; g.deleteAttribute('uv'); return g; })), std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color, ...o });
  const add = (l: THREE.BufferGeometry[], m: THREE.Material, cast = true) => { const o = new THREE.Mesh(plain(l), m); o.castShadow = cast; o.receiveShadow = true; group.add(o); };
  add(roof, weathered(std('#f3f5f5', { roughness: 0.6 }), 0.5)); add(under, std('#cfd6da', { side: THREE.DoubleSide, emissive: '#3c4246' }), false); add(slab, weathered(std('#aaa79f'))); add(yellow, std('#c9a02c'), false); add(glass, std('#6f9a94', { roughness: 0.2, metalness: 0.2 }), false);
  add(gutter, std('#5f6568'), false);
  { const o = new THREE.Mesh(merge(bed), new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, map: gravel(17, [168, 160, 146]) })); o.receiveShadow = true; group.add(o); }
  const o = new THREE.Mesh(merge(bits), std('#ffffff', { vertexColors: true, roughness: 0.6 })); o.castShadow = o.receiveShadow = true; group.add(o);
}
