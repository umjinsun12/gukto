import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { vinylAlong, vinylIn } from './vinyl';

/** 새재의 비닐하우스: 지도의 윤곽과, 지도에 빠진 줄(wayside 의 prop greenhouse. lat 은 동의 가운데) */
export async function saejaeVinyl(pace: Pace, field: TerrainField) {
  // 충주 봉방동 들(9~11번)의 하우스는 푸르고 둥글게 땅까지 내려온다
  const look = (field.data.part?.from ?? 0) < 6000 ? { wall: 0.24, blue: 0.8 } : {};
  const list: ReturnType<typeof vinylIn> = [];
  for (const b of field.data.vector.buildings) if (b.k === 'greenhouse' && b.p.length >= 6 && (field.route.nearest(b.p[0], b.p[1], 9)?.d ?? 99) >= 6) { if (pace.due) await pace.rest(); list.push(...vinylIn(b.p, look)); }
  return [
    ...list,
    ...(field.data.def.wayside ?? []).flatMap((w) => (w.kind === 'prop' && w.type === 'greenhouse' && w.to ? vinylAlong(field, { from: w.s, to: w.to, lat: w.lat, ...look, vents: w.to - w.s > 60 }) : [])),
  ];
}
