import { COVER } from '../core/terrain-field';
import type { Route } from '../core/route';
import { levelRoute } from './adjust';
import type { SectionVector } from './types';

/** 0~68.75km 에서 길 높이를 다시 잡은 곳. 옛 고도 자료(2000년, 30m)는 길과 산비탈을 섞어 길을 3~11m 높게 적었다.
 *  새 값은 코페르니쿠스 GLO-30 에서 나무 키를 빼고, 강물이 관리 수위와 맞도록 1m 를 더한 것이다(믿을 폭 2~3m).
 *  참고 자료로 평지인지 오르막인지 확인한 곳만 바꾼다. 거리는 지금 거리(m), 높이는 해발 m, 양 끝은 원래 높이에 잇는다.
 *  옛 철길 자리는 실제 철길처럼 완만하게 이었다. 터널 안은 자료가 산 높이라 앞뒤를 이은 어림이다 */
interface Stretch { line: [number, number][]; /** 옆 물의 높이. 땅을 이보다 낮추지 않는다 */ water: number; /** 길만 바꾸고 둘레 땅은 둔다 */ road?: true; /** 길과 오른쪽 땅만 옮긴다. 왼쪽의 높은 찻길은 그대로 둔다 */ right?: true }
export const HEIGHTS: Stretch[] = [
  // 제2팔당대교 공사장(0.45~0.98km): 자전거길은 경강로보다 3m 쯤 낮은 강가로 내려간다(2026년 6월 참고 자료, 새 고도 자료에서 길 21m, 찻길 24~25m)
  { water: 8.5, right: true, line: [[444, 0], [480, 24.1], [520, 22.7], [560, 21.8], [600, 21.2], [640, 20.9], [680, 20.1], [720, 19.5], [760, 19.1], [800, 18.6], [860, 17.9], [920, 17.3], [980, 0]] },
  // 6·7번: 옹벽 밑 강가의 판판한 길. 그 뒤 옛 철길로 오른다
  { water: 8.5, line: [[1080, 0], [1200, 16.9], [1300, 16.6], [1500, 16.7], [1620, 17.1], [1700, 18.8], [1800, 22.6], [1900, 26.6], [1970, 29.2], [2050, 0]] },
  // 15~19번 봉안터널 앞뒤: 호숫가의 판판한 옛 철길
  { water: 25, line: [[3000, 0], [3400, 31.3], [3800, 30.7], [4300, 30.6], [4565, 30.5], [4835, 30.3], [5030, 30.3], [5200, 31], [5400, 32.4], [5600, 0]] },
  // 28~35번 능내역 뒤 ~ 북한강철교 앞: 물가 찻길보다 조금 높은 완만한 길
  { water: 25, line: [[7180, 0], [7300, 39.3], [7500, 40.5], [7650, 41], [7800, 40.9], [8000, 40], [8400, 37.5], [8800, 35.1], [9100, 33.8], [9400, 33.2], [9800, 33.2], [10100, 33.8], [10340, 0]] },
  // 48~60번 용담터널 끝 ~ 신원역: 부용터널 넷과 그 사이
  { water: 25, line: [[12960, 0], [13160, 39.2], [13600, 40], [13873, 39.9], [14100, 39.6], [14408, 39.1], [14633, 38.7], [14836, 38.2], [15100, 37.5], [15434, 36.4], [15571, 36], [16000, 34.7], [16300, 33.9], [16520, 33.6], [16700, 33.6], [16840, 0]] },
  // 104~106번: 산비탈 밑의 거의 평평한 길
  { water: 25, line: [[28480, 0], [28600, 36.8], [28800, 37.5], [29000, 38], [29300, 38.6], [29580, 38.9], [29680, 38.4], [29780, 36.6], [29880, 33.6], [29960, 0]] },
  // 그 안의 29.38~29.51km: 오른쪽 주차장보다 한 층 높다가 네거리로 내려온다(2026년 9월 참고 자료의 돌 축대 높이로 어림). 주차장 땅은 그대로 둔다
  { water: 25, road: true, line: [[29290, 0], [29390, 40.9], [29476, 40.9], [29511, 38.95], [29560, 0]] },
  // 131~140번 후미개고개와 그 뒤 옹벽 옆 강가 길. 고개는 새 자료 그대로다(가장 가파른 100m 가 서쪽 13.8%, 동쪽 15.4%). 공개 오르막 기록도 0.99km 에 67.4m, 최대 16.8% 다
  { water: 25, line: [[36880, 0], [37000, 36], [37050, 37.1], [37100, 39.6], [37150, 42.6], [37200, 45.6], [37250, 48.4], [37300, 50.8], [37350, 53.5], [37400, 57.1], [37450, 61.7], [37500, 66.8], [37550, 72.5], [37600, 79], [37650, 86.1], [37700, 92.5], [37750, 98], [37800, 102.8], [37850, 106.9], [37895, 108.6], [37950, 106.1], [38000, 100.8], [38050, 94.4], [38100, 87.1], [38150, 79.4], [38200, 71.8], [38250, 64.7], [38300, 58.4], [38350, 52.5], [38400, 47], [38450, 42.3], [38500, 39.4], [38550, 37.9], [38600, 37], [38700, 36.1], [38900, 35.5], [39200, 35.3], [39450, 35.6], [39600, 36], [39750, 35.2], [39860, 0]] },
  // 204~207번: 물(33m) 바로 옆 판판한 길. 다리 밑을 지난다
  { water: 33, line: [[58930, 0], [59050, 36.1], [59200, 36], [59320, 36.2], [59450, 36.9], [59600, 36.7], [59700, 36.3], [59800, 36.1], [59900, 36.7], [59980, 38], [60070, 39.8], [60150, 0]] },
  // 217·218번: 옹벽 사이로 파낸 찻길의 고개. 둘레 땅은 이미 이보다 높다
  { water: 33, road: true, line: [[63000, 0], [63100, 46.7], [63150, 47.2], [63200, 48.9], [63250, 51.2], [63300, 53.2], [63350, 53.2], [63400, 51.4], [63450, 49.4], [63500, 47.9], [63550, 46.8], [63600, 45.8], [63650, 44.6], [63720, 0]] },
];

/** 지도에 두 줄로 나뉜 찻길이 비탈 지형을 따로 따라가 서로 높이가 달라진 자리: 두 줄과 그 옆 찻길 밑 땅을 한 높이로 고른다.
 *  line 은 가운데 난간 자리의 게임 좌표와 해발 m, left·right 는 line 이 가는 쪽으로 볼 때 고르는 폭과 거기서 원래 땅으로 돌아가는 폭 */
interface Shelf { line: [x: number, z: number, y: number][]; left: [number, number]; right: [number, number] }
const SHELVES: Shelf[] = [
  // 제2팔당대교 공사장 옆 경강로와 팔당로(2026년 6월 참고 자료: 두 방향이 같은 높이). 높이는 GLO-30 의 23~25m 와 동쪽 다리 상판 25m 에 맞춘 어림
  { left: [34, 26], right: [17, 13], line: [[-6096, -1076, 24.4], [-6040, -1026, 24.7], [-5985, -980.3, 24.9], [-5920, -929.5, 24.9], [-5840, -869.2, 24.9], [-5768, -820, 25]] },
];
/** 고른 땅의 높이와 세기(0~1). 선에서 가장 가까운 토막으로 잰다 */
function shelfAt(q: Shelf, x: number, z: number): [number, number] {
  let best = Infinity, y = 0, side = 0;
  for (let i = 1; i < q.line.length; i++) { const [ax, az, ay] = q.line[i - 1], [bx, bz, by] = q.line[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez); if (d < best) { best = d; y = ay + (by - ay) * t; side = dx * ez - dz * ex; } }
  const [full, fade] = side < 0 ? q.left : q.right, k = Math.min(1, Math.max(0, (full + fade - best) / fade)); return [y, k * k * (3 - 2 * k)];
}

/** 둘레 땅을 길과 같이 옮기는 반폭과, 원래 땅으로 돌아오는 반폭(m) */
const FULL = 30, FADE = 105;
/** 4m 점마다 길이 바뀐 높이와 물 높이 */
const moves = new WeakMap<Route, { dy: Float64Array; water: Float64Array; right: Uint8Array; shelves: Shelf[] }>();

/** 길 높이를 바꾼다. off 는 이 노선의 0 이 긴 노선의 어디인지(끼운 능내역~양수역 구간). 조각을 자르기 전에 한 번만 부른다 */
export function setHeights(route: Route, off = 0) {
  const y = (route as unknown as { y: Float64Array }).y, dy = new Float64Array(y.length), water = new Float64Array(y.length), right = new Uint8Array(y.length);
  for (const q of HEIGHTS) {
    const a = q.line[0][0] - off, b = q.line[q.line.length - 1][0] - off; if (a < 40 || b > route.length - 40) continue;
    const was = y.slice(); levelRoute(route, [q.line.map(([s, h]) => [s - off, h])]); if (q.road) continue;
    for (let i = 0; i < y.length; i++) if (y[i] !== was[i]) { dy[i] += y[i] - was[i]; water[i] = q.water; right[i] = q.right ? 1 : 0; }
  }
  moves.set(route, { dy, water, right, shelves: off ? [] : SHELVES });
}

/** 길을 옮긴 만큼 둘레 땅의 지형표도 옮긴다. 길가의 비탈, 옹벽, 집, 나무는 땅과 길에서 높이를 얻으므로 함께 따라온다. 물과 물가보다 낮추지는 않는다 */
export function settleGround(route: Route, v: SectionVector, height: Int16Array, cover: Uint8Array) {
  const m = moves.get(route); if (!m) return;
  const { x0, z0, cell, w, h } = v.grid, seen = new Set<number>(), R = Math.ceil(FADE / cell);
  for (let i = 0; i < m.dy.length; i += 5) {
    if (Math.abs(m.dy[i]) < 0.05) continue; const p = route.at(i * 4), a = Math.round((p.x - x0) / cell), b = Math.round((p.z - z0) / cell); if (a < -R || b < -R || a > w + R || b > h + R) continue;
    for (let u = Math.max(0, a - R); u <= Math.min(w - 1, a + R); u++) for (let t = Math.max(0, b - R); t <= Math.min(h - 1, b + R); t++) seen.add(t * w + u);
  }
  for (const k of seen) {
    if (cover[k] === COVER.water) continue; const hit = route.nearest(x0 + (k % w) * cell, z0 + Math.floor(k / w) * cell, FADE); if (!hit) continue;
    const i = Math.min(m.dy.length - 1, Math.round(hit.s / 4)), t = Math.min(1, Math.max(0, (FADE - hit.d) / (FADE - FULL))), u = m.right[i] ? Math.min(1, Math.max(0, (hit.lateral + 14) / 12)) : 1, d = m.dy[i] * t * t * (3 - 2 * t) * u * 10, low = Math.min(height[k], (m.water[i] + 1.2) * 10);
    height[k] = Math.round(Math.max(low, height[k] + d));
  }
  for (const q of m.shelves) {
    const R = Math.max(...q.left, ...q.right) * 2, xs = q.line.map((p) => p[0]), zs = q.line.map((p) => p[1]), at = (v: number, o: number, n: number) => Math.min(n - 1, Math.max(0, Math.round((v - o) / cell)));
    if (Math.max(...xs) + R < x0 || Math.max(...zs) + R < z0 || Math.min(...xs) - R > x0 + w * cell || Math.min(...zs) - R > z0 + h * cell) continue;
    for (let j = at(Math.min(...zs) - R, z0, h); j <= at(Math.max(...zs) + R, z0, h); j++) for (let i = at(Math.min(...xs) - R, x0, w); i <= at(Math.max(...xs) + R, x0, w); i++) { const k = j * w + i; if (cover[k] === COVER.water) continue; const [y, f] = shelfAt(q, x0 + i * cell, z0 + j * cell); if (f > 0) height[k] = Math.round(height[k] + (y * 10 - height[k]) * f); }
  }
}

/** 이 자리 가까운 길이 내려간 높이(0 이하). 물 위에 띄운 나란한 찻길 다리를 길과 같이 낮추는 데 쓴다 */
export function sunkBy(route: Route) {
  const m = moves.get(route); if (!m) return undefined;
  return (x: number, z: number) => { const h = route.nearest(x, z, 250); const i = h ? Math.min(m.dy.length - 1, Math.round(h.s / 4)) : 0; return h && !m.right[i] ? Math.min(0, m.dy[i]) * Math.min(1, (250 - h.d) / 100) : 0; };
}
