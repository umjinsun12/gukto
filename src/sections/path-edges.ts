import { HALF, type Edge } from '../core/route';
import type { PathDef } from './types';

/** 초록 보행로가 왼쪽에 붙은 단면의 왼쪽 폭(m). 참고 자료에서 자전거 차로 3m 와 견준 어림값 */
const JOINT = 3.5;
/** 줄을 긋지 않는 노면. 이웃 토막의 줄은 포장 끝과 나란히 두고 끝낸다 */
const PLAIN = new Set(['grey', 'namCement', 'brickPlain', 'nhFaded', 'nhCoral', 'nhDeck', 'nhPale', 'nhLevee', 'redpath', 'slab', 'blush', 'halves', 'rose', 'long', 'sand', 'bare', 'stone']);
/** 줄의 구실: lane 은 자전거길 가장자리 줄, 나머지는 그 노면에만 있는 나눔 줄이라 다른 노면의 줄과 잇지 않는다 */
function roles(q: PathDef): [string, string] {
  const t: string = q.tone ?? '';
  if (q.look === 'plaza' || (PLAIN.has(t) && t !== 'stone')) return ['none', 'none'];
  if (t === 'greenR' || t === 'greenN') return ['lane', 'green']; if (t === 'seam') return ['seam', 'none']; if (t === 'cross' || t === 'tar') return ['none', 'none']; if (t === 'dash') return ['none', 'lane'];
  if (t === 'oneblue') return ['none', 'blue'];
  return ['lane', 'lane'];
}
/** 길 단면 자료를 노선의 단면으로. 폭과 줄을 잇는 일은 core/route.ts 의 Profile 이 한다 */
export const pathEdges = (paths: PathDef[]): Edge[] => paths.map((q) => {
  const han = !!q.han, road = q.tone === 'road' || q.tone === 'dash' || q.tone === 'bare', [roleL, roleR] = roles(q), lane: [number, number] = Array.isArray(q.lane) ? q.lane : [q.lane ?? -1.5, q.lane ?? -1.5];
  const l = q.l ?? (q.look === 'joint' ? -JOINT : road ? -2 : -HALF), r = q.r ?? (road ? 2 : HALF), laneR = q.laneR ?? 1.5, off = (role: string, out: boolean) => (role === 'lane' && out ? 'off' : role);
  /* 한강 단면의 가장자리 줄은 늘 포장 오른쪽 끝에서 16cm 안에 긋는다(world/trail.ts 의 hanLook) */ if (han) { const e = r - 0.16; return { from: q.from, to: q.to, l, r, flatL: q.flatL, flatR: q.flatR, lane: [-e, -e], laneR: e, roleL: off('lane', -e < l - 0.05), roleR: 'lane', cut: q.cut }; }
  return { from: q.from, to: q.to, l, r, flatL: q.flatL, flatR: q.flatR, lane, laneR, roleL: off(roleL, lane[0] < l - 0.05), roleR: off(roleR, laneR > r + 0.05), cut: q.cut, ease: q.ease, mid: q.mid, midOut: q.midOut };
});
