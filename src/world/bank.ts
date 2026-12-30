import type { Route } from '../core/route';
import { COVER } from '../core/terrain-field';
import type { SectionDef, SectionVector } from '../sections/types';

/** 못의 가장자리를 세계 좌표로 옮긴다 */
export const pondRing = (route: Route, pts: [number, number][]) => pts.map(([s, l]) => { const p = route.offset(s, l); return [p.x, p.z] as const; });
/** 못의 가장자리까지의 거리. 안쪽이 음수 */
export function ringDistance(R: readonly (readonly [number, number])[], x: number, z: number) {
  let d = Infinity, inside = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const [ax, az] = R[j], [bx, bz] = R[i], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
    d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); if (az > z !== bz > z && x < ax + ((z - az) * ux) / uz) inside = !inside;
  }
  return inside ? -d : d;
}
/** 못 자리의 땅을 수면 아래로 파고, 둘레는 수면보다 높게 둔다. 땅 격자(15m)가 성기므로 가장자리에서 고르게 기울인다 */
function digPonds(def: SectionDef, route: Route, v: SectionVector, height: Int16Array, cover: Uint8Array) {
  const { x0, z0, cell, w, h } = v.grid;
  for (const p of def.ponds ?? []) {
    const R = pondRing(route, p.pts), xs = R.map((q) => q[0]), zs = R.map((q) => q[1]), cut = (n: number, m: number) => Math.max(0, Math.min(m - 1, n));
    for (let j = cut(Math.floor((Math.min(...zs) - 24 - z0) / cell), h); j <= cut(Math.ceil((Math.max(...zs) + 24 - z0) / cell), h); j++) for (let i = cut(Math.floor((Math.min(...xs) - 24 - x0) / cell), w); i <= cut(Math.ceil((Math.max(...xs) + 24 - x0) / cell), w); i++) {
      const d = ringDistance(R, x0 + i * cell, z0 + j * cell), k = j * w + i; if (d > 22) continue;
      if (d < 0) { height[k] = (p.y + Math.max(-2, d * 0.3)) * 10; cover[k] = COVER.water; } else { height[k] = Math.max(height[k], (p.y + Math.min(0.9, d * 0.3)) * 10); if (cover[k] === COVER.water) cover[k] = COVER.open; }
    }
  }
}

/** 물가 줄을 참고 자료에서 본 자리로 옮긴다. 지도의 물 윤곽은 난간에서 12~34m 떨어져 있지만 참고 자료에서는 난간 바로 너머가 물이다.
 *  bank 로 적은 범위에서 물가 거리와 땅 높이 표를 받은 뒤 한 번만 고친다. 건너편은 그대로 둔다. */
export function moveBank(def: SectionDef, route: Route, v: SectionVector, height: Int16Array, shore: Uint8Array, cover: Uint8Array) {
  const { x0, z0, cell, w, h } = v.grid, WIDE = def.bank?.some((b) => b.far || typeof b.fill === 'number') ? 170 : 58, mix = (v: number | [number, number], f: number) => (typeof v === 'number' ? v : v[0] + (v[1] - v[0]) * f); digPonds(def, route, v, height, cover); if (!def.bank?.length) return;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = route.nearest(x0 + i * cell, z0 + j * cell, WIDE); if (!q) continue;
    // lat 이 음수면 왼쪽 물가, 양수면 오른쪽 물가. 25m 까지는 반대쪽도 땅으로 이어 준다
    const b = def.bank.find((k) => q.s >= k.from && q.s <= k.to && q.lateral * Math.sign(mix(k.lat, 0)) >= -25 && (k.far || Math.abs(q.lateral) <= (typeof k.fill === 'number' ? 120 : 58))); if (!b) continue;
    const f = (q.s - b.from) / (b.to - b.from), lat = mix(b.lat, f), out = q.lateral * Math.sign(lat), k = j * w + i;
    // 건너편 둔치: 물에서 천천히 오르는 낮은 땅. 지도의 물이 참고 자료보다 넓은 곳
    if (b.far) { const over = out - mix(b.far, f), d = Math.max(-18, over); if (over > 0 && out < 150) { cover[k] = COVER.open; height[k] = Math.min(height[k], (v.waterLevel + 1.6) * 10); } if (over > -18 && out > Math.abs(lat) && d > shore[k] - 128) { shore[k] = 128 + Math.min(100, d); height[k] = Math.max(height[k], (v.waterLevel + Math.min(1.5, d * 0.09)) * 10); if (d > 0) cover[k] = COVER.open; continue; } }
    const land = Math.max(-18, Math.abs(lat) - out); // 양수는 땅
    // 지도의 물이 참고 자료보다 안쪽까지 들어온 곳: 물가까지 낮은 둔치로 메운다
    if (typeof b.fill === 'number' && land > 0 && out > 0 && land > shore[k] - 128) { shore[k] = 128 + Math.min(100, land); height[k] = Math.max(height[k], (v.waterLevel + Math.min(b.fill, 0.2 + land * 0.2)) * 10); cover[k] = COVER.open; continue; }
    if (b.fill && land > 0 && land > shore[k] - 128) { shore[k] = Math.min(255, 128 + land); height[k] = Math.max(height[k], (v.waterLevel + Math.min(2.2, 0.4 + land * 0.6)) * 10); if (cover[k] === COVER.water) cover[k] = COVER.open; continue; }
    if (land >= shore[k] - 128) continue;
    shore[k] = 128 + land; height[k] = Math.min(height[k], Math.max(-10, (v.waterLevel + land * 0.45) * 10)); if (land < -5) cover[k] = COVER.water;
  }
  if (def.bank.some((b) => typeof b.fill === 'number')) digPonds(def, route, v, height, cover); // 메운 둔치에 웅덩이를 다시 판다
}
