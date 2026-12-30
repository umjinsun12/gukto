import type { TerrainField } from '../core/terrain-field';
import { smoothstep } from '../core/math';
import { BED_GROUND, bedTone } from './models';

/** 화단을 노선 거리 20m 칸으로 묶어 그 자리의 것만 돌려준다. 땅의 점마다 화단 전부를 훑으면 준비가 길어진다. 순서는 적은 차례 그대로다 */
const CELL = 20;
function near<T extends { from: number; to: number }>(list: T[], pad: number): (s: number) => T[] {
  const cells = new Map<number, T[]>(), none: T[] = [];
  for (const w of list) for (let k = Math.floor((w.from - pad) / CELL); k <= Math.floor((w.to + pad) / CELL); k++) { const c = cells.get(k); if (c) c.push(w); else cells.set(k, [w]); }
  return (s) => cells.get(Math.floor(s / CELL)) ?? none;
}

/** 구간별 잔디 색(SectionDef.lawn). 범위가 없으면 null. 범위 끝 30m 와 길에서 90m 밖은 서서히 원래 색으로 돌아간다 */
export function lawnTint(field: TerrainField): ((x: number, z: number, out: number[]) => number[]) | null {
  // 마른 풀 비탈과 길섶은 심은 풀 사이로 보이는 바닥도 같은 빛이어야 한다(models.ts 의 BED_GROUND)
  const l = field.data.def.lawn ?? [], beds = (field.data.def.wayside ?? []).flatMap((w) => (w.kind === 'green' && w.leaf in BED_GROUND ? [w] : [])); if (!l.length && !beds.length) return null;
  const from = field.data.part?.from ?? 0, bedsAt = near(beds, 2); const wide = Math.max(90, ...l.map((q) => q[3] ?? 0)); return (x, z, out) => {
    out[0] = out[1] = out[2] = 1; const h = field.route.nearest(x, z, wide + 40); if (!h) return out;
    for (const [a, b, c, far = 90, ramp = far > 90 ? 160 : 30, side] of l) { const k = smoothstep(a, a + ramp, h.s) * (1 - smoothstep(b - 30, b, h.s)) * (1 - smoothstep(far > 90 ? far * 0.5 : 90, far + 40, h.d)) * (side ? smoothstep(side[0] - 2, side[0] + 2, h.lateral) * (1 - smoothstep(side[1] - 2, side[1] + 2, h.lateral)) : 1); if (k > 0) for (let i = 0; i < 3; i++) out[i] *= 1 + (c[i] - 1) * k; }
    for (const w of bedsAt(h.s)) if (h.lateral > w.lat[0] - 0.6 && h.lateral < w.lat[1] + 0.6 && h.s > w.from - 2 && h.s < w.to + 2) { const c = bedTone(field.data.def, w.leaf, h.s + from, w.lat[0] + w.lat[1] > 0 ? h.lateral - w.lat[0] : w.lat[1] - h.lateral); for (let i = 0; i < 3; i++) out[i] *= c[i]; break; }
    return out;
  };
}

/** 새 풀(models.ts 의 BEDS)을 심은 자리인지. 예전 풀은 여기에 섞지 않는다. 그런 자리가 없으면 null */
export function plantedBeds(field: TerrainField): ((s: number, l: number) => boolean) | null {
  const beds = (field.data.def.wayside ?? []).flatMap((w) => (w.kind === 'green' && w.leaf in BED_GROUND ? [w] : []));
  const bedsAt = near(beds, 0); return beds.length ? (s, l) => bedsAt(s).some((w) => s > w.from && s < w.to && l > w.lat[0] && l < w.lat[1]) : null;
}
