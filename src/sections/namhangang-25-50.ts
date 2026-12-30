import type { WorkDef } from '../world/namhangang-works';
import { grove } from './namhangang-0-25';
import land from './namhangang-25-50-land.json';
import slope from './namhangang-slope-30.json';
import type { ReliefDef, SectionDef, WaysideDef } from './types';

/** 25~50km 를 최근 참고 자료로 다시 훑어 더한 것. 거리는 지금 거리다. 집과 밭과 마당은 namhangang-67-land.ts 가 싣고, 여기에는 숲과 운동장 줄만 둔다.
 *  숲의 테두리는 노선을 따라 곧게 편 참고 자료에서 쟀고, 테두리 안의 자리와 키는 어림이다 */
const works = [{ type: 'east', from: 31780, to: 31892, lat: 0, look: 'marks', ...(land.marks as unknown as { mid: [number, number]; lines: [string, number, number, [number, number][]][] }) } as WorkDef];
/** 새로 잰 밭과 마당이 절반 넘게 덮는 옛 바닥(첫 점으로 가린다) */
/** 30.1~31.2km 왼쪽 강둑 비탈(옆 2~10m)은 참고 자료에서 모두 풀이다. 그늘을 포장으로 잘못 읽어 비탈로 넘어온 찻길 조각을 벽 바깥까지만 남기고(null 은 통째로 뺀다) 바꾼다 */
const offSlope = (w: WaysideDef): WaysideDef[] => { const q = w.kind === 'patch' ? (slope as Record<string, number[][] | null>)[`${w.xz[0][0]},${w.xz[0][1]}`] : undefined; return q === undefined ? [w] : q === null ? [] : [{ ...w, xz: q } as WaysideDef]; };
const covered = new Set(land.drop.map(([x, z]) => `${x},${z}`));
/** 고도 자료의 둥근 언덕이 참고 자료의 평평한 운동장과 비닐하우스를 덮는 곳. 둘레의 낮은 땅 높이로 깎는다 */
const relief: ReliefDef[] = [
  { from: 27100, to: 27138, lat: [-72, -50], dy: 0, alt: 39.8, dig: true, ramp: 8 },
  { from: 31766, to: 31904, lat: [-108, -12], dy: 0, alt: 31.1, dig: true, ramp: 10 },
  { from: 35822, to: 35882, lat: [-104, -30], dy: 0, alt: 32.2, dig: true, ramp: 10 },
  { from: 36462, to: 36508, lat: [-62, -30], dy: 0, alt: 32.6, dig: true, ramp: 8 },
  // 옛 활주로 왼쪽 풀밭: 턱이 가까워 땅 격자가 7.5cm 어긋나던 자리를 평평하게 넓힌다
  { from: 50640, to: 50680, lat: [-38, -23], dy: 0, alt: 38.5, ramp: 14 },
];
export const midward = (d: SectionDef): SectionDef => ({
  // 32.2~34.7km 강가 버드나무: 자리는 참고 자료의 수관 그대로 두고, 참고 자료(116~123번)에서 둑길 난간 너머로 강이 보이는 만큼 키를 낮춘다
  // 참고 자료의 물길: 25.5km 다리 왼쪽 개울, 32.1km 배수문 밖
  ...d, streams: [...(d.streams ?? []), ...land.streams.map((p) => ({ level: 25, p: p as [number, number][] }))], relief: [...(d.relief ?? []), ...relief], wayside: [...(d.wayside ?? []).filter((w) => !(w.kind === 'patch' && covered.has(`${w.xz[0][0]},${w.xz[0][1]}`))).flatMap(offSlope).map((w) => (w.kind === 'trees' && w.species === 'weeping' && w.from > 32200 && w.from < 34700 && w.lat > 7 ? { ...w, size: +Math.min(5, w.size * 0.58).toFixed(1) } : w)), ...grove(land.trees as [number, number, number, string][])], works: [...(d.works ?? []), ...works],
});
