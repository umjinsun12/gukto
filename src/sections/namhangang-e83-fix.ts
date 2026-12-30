import { E, plants } from './namhangang-chungju-kit';
import { R } from './namhangang-85-106-kit';
import type { WorkDef } from '../world/namhangang-works';
import type { PathDef, SectionDef, WaysideDef } from './types';

/** 참고 자료(2026)에 견주어 다시 고친 네 곳. 숫자는 구간 파일의 거리(게임 거리보다 392 작다), xz 와 물가는 세계 좌표 */
const WHITE = '#dcdcd6';

/** 벼가 선 논. 이 말은 합친 판(r28 뒤)에만 있어서 그 앞의 판에서는 그냥 지나간다 */
const rice = (from: number, to: number, lat: [number, number], quad: [number, number][]) => ({ kind: 'crop', from, to, lat, look: 'rice', quad }) as unknown as WaysideDef;
/** 303번(89.28km) 왼쪽: 참고 자료에 나무갓이 없는 자리의 나무는 빼고, 나무갓이 있는 안쪽 띠와 89.29km 뒤의 덤불숲은 참고 자료(2015)처럼 낮게 둔다 */
const thin303 = (w: WaysideDef): WaysideDef[] => {
  if (w.kind !== 'trees' || w.from < 88833 || w.from > 88953 || w.lat > -9.5 || w.lat < -42) return [w];
  if (w.from > 88922 || (w.from < 88897 && w.lat > -23)) return [];
  return [{ ...w, size: +(w.size * 0.55).toFixed(2) }];
};

/** 346번(101.61km): 2026-10 참고 자료의 흰 가장자리 줄이 있는 아스팔트. 앞뒤는 콘크리트 그대로다 */
const ASPHALT_346 = [101154, 101284] as const;
const paved346 = (p: PathDef): PathDef[] => {
  const [a, b] = ASPHALT_346; if (p.to <= a || p.from >= b || p.look !== 'lone') return [p];
  const cut = [p.from, Math.max(p.from, a), Math.min(p.to, b), p.to], out: PathDef[] = [];
  for (let i = 0; i < 3; i++) if (cut[i + 1] - cut[i] > 0.5) out.push({ ...p, from: cut[i], to: cut[i + 1], ...(i === 1 ? { tone: 'grey' as const } : {}) });
  return out;
};
const LINES_346: WorkDef[] = ([-1, 1] as const).map((e) => R('trim', ASPHALT_346[0], ASPHALT_346[1], -0.14, { edge: e, w: 0.12, c: WHITE }));

/** 386번(113.25km) 왼쪽: 큰길에서 갈라져 못가로 드는 아스팔트 옆길, 그 옆 논과 돌 축대 위의 풀밭, 갈림목의 떨기(2015-09, 2026-10 참고 자료, 자리는 참고 자료) */
const SIDE_386 = { kind: 'patch', mat: 'asphalt', from: 112850, to: 112925, up: 0.04, xz: [[49135.6, 55533, 49135.2, 55541, 49135, 55548, 49136.6, 55556, 49138.6, 55566, 49141, 55586, 49143.6, 55610, 49140.2, 55610, 49137.6, 55586, 49135.2, 55566, 49133, 55556, 49130.8, 55551, 49128, 55548.4, 49121.6, 55547.4]] } as WaysideDef;
const FIELD_386: WaysideDef[] = [SIDE_386,
  rice(112845, 112900, [-8, -30], [[49137, 55543], [49144, 55541], [49145, 55606], [49171, 55606]]),
  ...[[112867.5, -9.8, 3.2], [112871, -9.2, 2.6], [112874, -8.4, 3.4], [112879, -9.4, 4.2]].map(([s, l, h]) => plants(s, l, h, 'spread-tree'))];
const old386 = (w: WaysideDef) => (w.kind === 'pave' && w.mat === 'crop' && (w.from === 112840 || w.from === 112860)) || (w.kind === 'path' && w.pts[0][0] === 112866 && w.pts[0][1] === -5)
  || (w.kind === 'trees' && w.from > 112862 && w.from < 112868 && w.lat < -11 && w.lat > -13);

/** 386번 옆길이 지나는 둑: 땅 자료에는 못이 여기까지 번져 있다 */
const DIKE: NonNullable<SectionDef['streams']>[number] = { level: 63.1, fill: true, p: [[49132, 55560], [49133, 55580], [49135.5, 55600], [49138, 55625], [49185, 55625], [49170, 55580], [49150, 55560]] };

/** 96.0~96.5km 왼쪽 물가: 땅 자료의 물가가 참고 자료보다 5~12m 안쪽이라 물가선까지 둔치로 메운다 */
const SHORE: [number, number][] = [[43138, 46088], [43150, 46100], [43170, 46112], [43184, 46126], [43195, 46142], [43205, 46158], [43210, 46175], [43212, 46195], [43213, 46210], [43219, 46224], [43225, 46238], [43229, 46250], [43236, 46258], [43244, 46267], [43252, 46277], [43257, 46287], [43266, 46297], [43274, 46307], [43289, 46317], [43300, 46329], [43310, 46341], [43317, 46350], [43324, 46359], [43337, 46367], [43350, 46373], [43361, 46380], [43368, 46389], [43373, 46402], [43379, 46420], [43387, 46440], [43396, 46460], [43406, 46480], [43416, 46500]];
const BANK: NonNullable<SectionDef['streams']>[number] = { level: 44, fill: true, p: [...SHORE.map(([x, z]): [number, number] => [x + 3, z - 2]), ...[...SHORE].reverse().map(([x, z]): [number, number] => [x - 22, z + 14])] };

export const fix83 = {
  paths: (l: PathDef[]) => l.flatMap(paved346),
  wayside: (l: WaysideDef[]) => [...l.filter((w) => !old386(w)).flatMap(thin303), ...FIELD_386],
  works: [...LINES_346, E('pole', 112868.5, 112868.5, -8.4)], streams: [BANK, DIKE],
};
