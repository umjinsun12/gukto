import { REACH_3, reach3 } from './namhangang-106-128';
import { REACH_4, reach4 } from './namhangang-112-118';
import shade from './namhangang-107-128-floor.json';
import { REACH_5, reach5 } from './namhangang-118';
import { REACH_1 } from './namhangang-68-85';
import { REACH_2 } from './namhangang-85-106';
import { bridged } from './namhangang-bridges';
import { CROSS_77, GROUND_67, VILLA_61 } from './namhangang-e67-ground';
import { reach83 } from './namhangang-e83';
import { CERT_TREES } from './namhangang-certs';
import { HOUSE_RELIEF, HOUSE_WORKS, HOUSE_YARDS } from './namhangang-houses';
import { stillPlaced, stillThere } from './namhangang-houses-mid';
import type { SectionDef } from './types';

/** 남한강 68.75km 부터 충주 탄금대까지. 땅과 길 자료는 scripts/routes/namhangang-chungju.json 으로 만들고, 길가는 15km 쯤씩 나눈 파일에 적는다 */
const REACHES = [REACH_1, REACH_2, REACH_3, REACH_4, REACH_5], START = 68748;
/** 앞 구간의 정의는 68,748m 에서 끝난다. 그 뒤로 넘어간 것은 잘라 낸다 */
const stop = <T extends { from: number; to: number }>(q: T): T => (q.from < START && q.to > START ? { ...q, to: START } : q);
export const chungjuward = (d: SectionDef): SectionDef => {
  const all = <K extends 'works' | 'wayside'>(k: K) => REACHES.flatMap((r) => r[k] as NonNullable<SectionDef[K]>[number][]), ALL: [number, number][] = [[START, 129000]];
  const whole = reach83(bridged(reach5(reach4(reach3({
    ...d, subtitle: '팔당대교에서 충주 탄금대까지',
    paths: [...(d.paths ?? []).map(stop), ...REACHES.flatMap((r) => r.paths.map((p) => (r.cut[p.from] ? { ...p, cut: r.cut[p.from] } : p)))],
    works: [...(d.works ?? []), ...all('works').filter(stillPlaced), ...HOUSE_WORKS], wayside: [...(d.wayside ?? []), ...all('wayside').filter(stillThere), ...CERT_TREES, ...HOUSE_YARDS] as SectionDef['wayside'],
    relief: [...(d.relief ?? []), ...REACHES.flatMap((r) => r.relief ?? []), ...HOUSE_RELIEF],
    ashore: [...(d.ashore ?? []), ...REACHES.flatMap((r) => r.ashore ?? [])], bridgeStyles: [...d.bridgeStyles, ...REACHES.flatMap((r) => r.bridges ?? [])],
    // 참고 자료에서 숲인데 지형표에는 풀밭으로 적힌 15m 칸(107.1~128km, 길에서 260m 안. 먼 산은 나무 높이 자료가 4m 넘는 칸). 나무는 늘지 않고 바닥만 숲 그늘 빛이 된다
    recover: { open: d.recover?.open ?? [], wood: [...(d.recover?.wood ?? []), ...shade] },
    liftPaving: [...(d.liftPaving ?? []), ...REACHES.flatMap((r) => r.lift ?? [])],
    dropRoads: [...(d.dropRoads ?? []), ...REACHES.flatMap((r) => r.drop ?? []), { from: 97280, to: 97380, lat: [-140, 3], names: ['', '비내섬'], reach: 140 }], // 비내섬 들머리: 콘크리트 길과 다리는 인증센터 모형이 그린다
    noPoles: [...(d.noPoles ?? []), ...ALL], noGuard: [...(d.noGuard ?? []), ...ALL], noGazebo: [...(d.noGazebo ?? []), ...ALL], noLone: [...(d.noLone ?? []), ...REACHES.flatMap((r) => r.own)], noThicket: [...(d.noThicket ?? []), ...ALL],
    fences: d.fences && { ...d.fences, known: [...d.fences.known, ...REACHES.flatMap((r) => r.fences ?? [])] },
  })))));
  return { ...whole, wayside: [...(whole.wayside ?? []), ...GROUND_67, ...CROSS_77, ...VILLA_61] };
};
