import type { Route } from './route';

/** 일정한 간격의 고도 목록에서 읽는 경사와 오르막. 시간표(plan/model.ts)와 같은 고도를 쓴다. */
export interface Climb { /** 시작과 꼭대기(노선 거리 m). 거꾸로 달리면 from > to */ from: number; to: number; gain: number; /** 평균 경사(0.06 = 6%) */ avg: number }

/** 알림을 낼 오르막: 15m 넘게 오르고 평균 3% 이상이거나, 40m 넘게 오르고 평균 2% 이상.
 *  다리 진입로나 둑을 오르내리는 짧은 턱은 여기에 들지 않는다 */
const DIP = 10, SHORT = { gain: 15, avg: 0.03 }, LONG = { gain: 40, avg: 0.02 };
/** 오르막을 미리 알리는 거리(m) */
export const CLIMB_AHEAD = 300;

/** s 에서 진행 방향의 경사. 앞뒤 반 칸씩 재므로 칸이 바뀌는 곳에서도 이어진다 */
export function gradeAt(ele: ArrayLike<number>, step: number, s: number, dir: 1 | -1 = 1) {
  const at = (v: number) => { const x = Math.min(ele.length - 1, Math.max(0, v / step)), i = Math.min(ele.length - 2, Math.floor(x)); return ele[i] + (ele[i + 1] - ele[i]) * (x - i); };
  const a = Math.max(0, s - step / 2), b = Math.min((ele.length - 1) * step, s + step / 2);
  return b > a ? ((at(b) - at(a)) / (b - a)) * dir : 0;
}

/** 진행 방향으로 만나는 순서의 오르막 목록 */
export function findClimbs(ele: ArrayLike<number>, step: number, dir: 1 | -1 = 1): Climb[] {
  const n = ele.length, z = Array.from({ length: n }, (_, i) => ele[dir > 0 ? i : n - 1 - i]), pos = (i: number) => (dir > 0 ? i : n - 1 - i) * step;
  const out: Climb[] = [];
  const add = (a: number, b: number) => {
    // 앞뒤의 완만한 부분을 잘라 뚜렷하게 오르는 곳만 남긴다
    const worth = (i: number, j: number) => Math.max(0, z[j] - z[i]) ** 1.5 / Math.sqrt((j - i) * step);
    for (let i = a, best = 0, end = b, from = a; i < end; i++) { const w = worth(i, end); if (w > best) { best = w; from = i; } if (i === end - 1) a = from; }
    let top = b; for (let j = b, best = 0; j > a; j--) { const w = worth(a, j); if (w > best) { best = w; top = j; } }
    const mean = (z[top] - z[a]) / ((top - a) * step), slow = (i: number) => (z[i + 1] - z[i]) / step < mean / 2;
    while (a < top - 1 && slow(a)) a++;
    while (top > a + 1 && slow(top - 1)) top--;
    const gain = z[top] - z[a], avg = gain / ((top - a) * step);
    if ((gain >= SHORT.gain && avg >= SHORT.avg) || (gain >= LONG.gain && avg >= LONG.avg)) out.push({ from: pos(a), to: pos(top), gain, avg });
  };
  let lo = 0, hi = 0, up = false;
  for (let i = 1; i < n; i++) {
    if (up) { if (z[i] > z[hi]) hi = i; else if (z[hi] - z[i] >= DIP) { add(lo, hi); up = false; lo = i; } }
    else if (z[i] < z[lo]) lo = i;
    else if (z[i] - z[lo] >= DIP) { up = true; hi = i; }
  }
  if (up) add(lo, hi);
  return out;
}

/** 지금 오르고 있거나 곧 시작하는 오르막 */
export function climbNear(list: Climb[], s: number, dir: 1 | -1, ahead = CLIMB_AHEAD) {
  return list.find((c) => (c.to - s) * dir > 0 && (c.from - s) * dir <= ahead) ?? null;
}

/** 시험용 언덕: '6@9000' 이면 9km 부터 600m 를 6% 로 오르고 200m 뒤 같은 경사로 내려온다.
 *  실제 길에 없는 높이라 주소에 ?hill= 을 적을 때만 쓴다. 조각을 자르기 전에 불러야 한다 */
export function raiseHill(route: Route, spec: string) {
  const [pct, from] = spec.split('@').map(Number); if (!(pct > 0) || !(from >= 0)) return;
  const y = (route as unknown as { y: Float64Array }).y, step = route.length / (y.length - 1), g = pct / 100, up = 600, ease = 60, flat = 200;
  let h = 0;
  for (let i = 0; i < y.length; i++) {
    const d = i * step - from, slope = (t: number) => Math.min(1, Math.max(0, Math.min(t, up - t) / ease));
    h += step * g * (slope(d) - slope(d - up - flat)); y[i] += Math.max(0, h);
  }
}
