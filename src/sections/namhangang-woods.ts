import { COVER } from '../core/terrain-field';
import type { SectionDef, SectionVector } from './types';

/** 노선마다 채울 칸의 표. 남한강의 'own' 은 능내역~양수역 조각이다 */
const LISTS: Record<string, () => Promise<{ default: unknown }>> = { namhangang: () => import('./namhangang-woods.json'), bukhangang: () => import('./bukhangang-woods.json'), saejae: () => import('./saejae-woods.json') };

/** 남한강, 북한강, 새재의 산비탈 가운데 나무 높이 자료(canopy.png)나 지형표가 산그늘에서 비어 맨땅으로 보이던 15m 칸.
 *  고른 법: ESA WorldCover 10m(2021, CC BY 4.0, Contains modified Copernicus Sentinel data)에서 나무이고, 참고 자료의 색과 결도 숲이며, 비탈이 0.15 를 넘는 덩어리(900㎡ 이상)와, 숲에 이어진 가장자리 45m 까지 담았다.
 *  벌목지, 밭, 골프장처럼 참고 자료에서 숲이 아닌 비탈은 들어 있지 않다. 길에서 35m 안은 참고 자료로 심은 자리라 건드리지 않는다(남한강은 r32 에서 옆으로 옮긴 노선과 옮기기 전 노선 가운데 가까운 쪽으로 쟀다).
 *  칸마다 참고 자료를 따로 다시 보아, 밭, 집 마당, 무덤, 풀 비탈에 걸친 가장자리 칸도 뺐다.
 *  화면에 놓인 지붕(둘레 4m), 포장과 흙길(둘레 2.5m), 물가가 걸리는 칸도 뺐다. 지도에 있는 포장길이 지나는 칸도 비웠다. 채우면 땅 그림에 칠한 길이 수관 빛에 덮여 사라진다.
 *  새재 첫 조각(0~3.6km)은 길에서 170m 넘게 떨어진 먼 산만 채웠다.
 *  값은 조각 이름마다, 0 부터 번갈아 세는 칸 수(7비트씩 적은 수)를 base64 로 적은 것 */
export async function fillWoods(course: string, def: SectionDef, dir: string, t: { vector: SectionVector; cover: Uint8Array; canopy?: Uint8ClampedArray; deep?: Uint8Array }) {
  const list = (await LISTS[course]?.())?.default as Record<string, string> | undefined, text = list?.[dir]; if (!text) return;
  if (FLAT[course]) def.flatWoods = [...(def.flatWoods ?? []), ...FLAT[course]];
  const raw = atob(text), { x0, z0, cell, w } = t.vector.grid, c = t.vector.canopy, d = t.canopy; let k = 0, on = false, n = 0, bit = 0;
  for (let q = 0; q < raw.length; q++) {
    const b = raw.charCodeAt(q); n += (b & 127) * 2 ** bit; bit += 7; if (b & 128) continue;
    if (on) for (let e = k; e < k + n; e++) {
      if (t.cover[e] === COVER.water) continue; if (t.cover[e] !== COVER.pine) t.cover[e] = COVER.forest; if (!c || !d) continue;
      // 이 칸에 드는 5m 칸 가운데 빈 곳에만 12~16m 나무를 적는다. 둘레 숲의 가운데 값(11~17m)에 맞춘 어림
      const x = x0 + (e % w) * cell, z = z0 + Math.floor(e / w) * cell, a0 = Math.floor((x - cell / 2 - c.x0) / c.cell), b0 = Math.floor((z - cell / 2 - c.z0) / c.cell), m = Math.round(cell / c.cell);
      for (let j = Math.max(0, b0); j < Math.min(c.h, b0 + m); j++) for (let i = Math.max(0, a0); i < Math.min(c.w, a0 + m); i++) { const p = (j * c.w + i) * 4; if (d[p] >= 32 && d[p + 1] >= 115) continue; d[p] = 96 + ((i * 7 + j * 13) % 33); d[p + 1] = 230; }
    }
    k += n; on = !on; n = 0; bit = 0;
  }
  if (course === 'namhangang') t.deep = shade(t);
}

/** 짙은 바닥을 깔 칸: 나무 높이 자료에 5m 칸 아홉 가운데 넷 넘게 나무가 있는 숲. 피복 자료에만 숲인 갈대섬과 들, 포장길이 지나는 칸은 뺀다.
 *  북한강과 새재에는 쓰지 않는다. 골짜기의 들까지 숲으로 적은 곳이 많아 나무 없는 들이 까맣게 된다 */
function shade(t: { vector: SectionVector; cover: Uint8Array; canopy?: Uint8ClampedArray }) {
  const { x0, z0, cell, w, h } = t.vector.grid, c = t.vector.canopy, d = t.canopy, out = new Uint8Array(w * h); if (!c || !d) return out;
  for (let e = 0; e < out.length; e++) {
    if (t.cover[e] !== COVER.forest && t.cover[e] !== COVER.pine) continue; const i = Math.floor((x0 + (e % w) * cell - c.x0) / c.cell), j = Math.floor((z0 + Math.floor(e / w) * cell - c.z0) / c.cell); let n = 0;
    if (i < 0 || j < 0 || i >= c.w || j >= c.h) { out[e] = 255; continue; } // 높이 자료 밖에서는 피복 자료대로 나무가 선다
    for (let b = Math.max(0, j - 1); b <= Math.min(c.h - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(c.w - 1, i + 1); a++) { const p = (b * c.w + a) * 4; if (d[p] >= 28 && d[p + 1] >= 115) n++; }
    if (n > 3) out[e] = 255;
  }
  for (const r of t.vector.roads) {
    if (r.l < 0 || SOFT.has(r.k)) continue;
    for (let i = 2; i < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3)); for (let q = 0; q <= m; q++) { const x = Math.round((ax + ((bx - ax) * q) / m - x0) / cell), z = Math.round((az + ((bz - az) * q) / m - z0) / cell); if (x >= 0 && z >= 0 && x < w && z < h) out[z * w + x] = 0; } }
  }
  return out;
}
const SOFT = new Set(['track', 'cycleway', 'footway', 'path', 'steps', 'pedestrian']);

/** 새로 채운 숲이 길에 가까워 삼각형이 몰리는 곳(SectionDef.flatWoods). 길에서 38m 넘게 떨어진 나무는 그림으로만 그린다. 앞줄은 입체 그대로다 */
const FLAT: Record<string, [number, number, number, number][]> = { namhangang: [[90100, 90700, 38, 90], [93400, 98800, 38, 90], [93400, 98800, -90, -38], /* 93.91km 는 삼각형이 285만에 닿아 조금 더 앞에서부터 */ [93700, 94500, 30, 90], [93700, 94500, -90, -30]] };
