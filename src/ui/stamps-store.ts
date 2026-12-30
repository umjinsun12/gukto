/** 도장 수첩의 자료. 화면은 stamps.ts 에 있다. 목록은 public/stamps/stamps.json, 받은 기록은 브라우저에만 둔다. */
import { getFile } from '../core/at';
export interface Stamp { name: string; file: string; /** own 은 이름만 넣은 자체 도장으로, 실제 도장이 아니다 */ kind: 'official' | 'own'; title: string; page?: string; image?: string; got?: string; terms: string }
export interface StampRoute { id: string; name: string; stamps: string[] }
export interface StampList { routes: StampRoute[]; stamps: Record<string, Stamp>; terms: Record<string, { holder: string }> }
/** 받은 도장. 센터 id 마다 처음 받은 때(ms) 하나만 남긴다 */
export type Got = Record<string, number>;

export const STAMP_KEY = 'gukto-stamps-v1';

let list: Promise<StampList | null> | null = null;
export const stampUrl = (file: string) => `${import.meta.env.BASE_URL}stamps/${file}`;
/** 받지 못하면 null 이고, 다음에 부를 때 다시 받는다 */
export function loadStamps() {
  return list ??= getFile(stampUrl('stamps.json')).then((r) => { if (!r.ok) throw new Error(`stamps.json ${r.status}`); return r.json() as Promise<StampList>; })
    .catch((e) => { console.error('도장 목록을 받지 못했습니다', e); list = null; return null; });
}

/** 저장이 막힌 브라우저에서는 창을 닫을 때까지만 들고 있는다 */
let memory: Got = {}, blocked = false;
export const storageBlocked = () => blocked;
export function readGot(): Got {
  if (blocked) return { ...memory };
  let raw: string | null;
  try { raw = localStorage.getItem(STAMP_KEY); } catch { blocked = true; return { ...memory }; }
  try {
    const v: unknown = JSON.parse(raw ?? '{}');
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => Number.isFinite(e[1]))) : {};
  } catch { return {}; } // 깨진 기록은 빈 수첩으로 본다
}
function write(got: Got) {
  memory = got;
  try { localStorage.setItem(STAMP_KEY, JSON.stringify(got)); } catch { blocked = true; }
}
/** 처음 받는 도장이면 적고 true. 다른 창에서 받은 것을 덮지 않게 그때마다 다시 읽는다 */
export function addStamp(id: string, at = Date.now()) {
  const got = readGot(); if (Object.hasOwn(got, id)) return false;
  write({ ...got, [id]: at }); return true;
}
export const clearStamps = () => write({});

/** 도착 신호의 센터를 목록에서 찾는다. id 가 다르면 이름으로 찾는다 */
export function findStamp(l: StampList, id: string, name = '') {
  if (Object.hasOwn(l.stamps, id)) return id;
  const plain = (s: string) => s.replace(/인증센터|\s/g, ''), n = plain(name);
  return n ? Object.keys(l.stamps).find((k) => plain(l.stamps[k].name) === n) ?? null : null;
}
export const countIn = (r: StampRoute, got: Got) => r.stamps.filter((id) => Object.hasOwn(got, id)).length;
/** 이 도장으로 막 다 모은 노선 */
export const finishedBy = (l: StampList, got: Got, id: string) => l.routes.filter((r) => r.stamps.includes(id) && countIn(r, got) === r.stamps.length);
