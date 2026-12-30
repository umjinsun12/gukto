/** 노선 가이드. public/data/guide 의 파일을 그대로 읽어 보여 준다. 없는 내용은 만들지 않는다. */
import { getFile } from '../core/at';
interface Source { 제목: string; 주소: string }
interface Item { 이름?: string; 한줄?: string; 설명?: string; 내용?: string; 상태?: string; 출처?: Source[]; 확인일?: string; km?: number | null; 시작_km?: number; 끝_km?: number; 운영?: string; 전화?: string | null; 주소?: string; 시간?: string; 거리_km?: number; 위도?: number; 경도?: number; 갈래길?: { 본선에서_갈라지는_km: number } | null }
type Guide = Record<string, unknown> & { 한줄?: string; 확인일?: string; 확인_필요?: string[] };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const cache = new Map<string, Promise<Guide | null>>();
/** 파일이 아직 없으면 null */
export function loadGuide(file: string) {
  let g = cache.get(file);
  if (!g) {
    g = getFile(`${import.meta.env.BASE_URL}data/guide/${file}`).then(async (r) => {
      // 없는 주소에 첫 화면을 돌려주는 서버가 있어 형식도 본다
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
      return (await r.json()) as Guide;
    }).catch(() => { cache.delete(file); return null; });
    cache.set(file, g);
  }
  return g;
}

const span = (i: Item) => (i.갈래길 ? `갈래길, 본선 ${i.갈래길.본선에서_갈라지는_km.toFixed(1)}km에서` : typeof i.km === 'number' ? `${i.km.toFixed(1)}km` : i.시작_km !== undefined && i.끝_km !== undefined ? `${i.시작_km.toFixed(1)}~${i.끝_km.toFixed(1)}km` : '');
const list = (v: unknown): Item[] => (Array.isArray(v) ? (v as Item[]) : []);

function sources(i: Item) {
  const p = el('p', 'g-src');
  p.append('출처: ');
  (i.출처 ?? []).forEach((s, k) => {
    if (k) p.append(', ');
    if (/^https?:\/\//.test(s.주소)) { const a = el('a', '', s.제목); a.href = s.주소; a.target = '_blank'; a.rel = 'noopener'; p.append(a); } else p.append(s.제목);
  });
  if (i.확인일) p.append(` (${i.확인일} 확인)`);
  return p;
}
function body(i: Item) {
  const d = el('div', 'g-body');
  for (const t of [i.설명 ?? i.내용, i.운영 && `운영: ${i.운영}`, i.주소 && `주소: ${i.주소}`, i.전화 && `전화: ${i.전화}`]) if (t) d.append(el('p', '', t));
  if (i.상태 === '확인 필요') d.append(el('p', 'g-check', '일부를 공식 자료로 확인하지 못했습니다. 가기 전에 확인하세요.'));
  if (i.출처?.length) d.append(sources(i));
  return d;
}
function entry(i: Item) {
  const d = el('details'), s = el('summary'), at = span(i);
  s.append(el('b', '', i.이름 ?? i.한줄 ?? ''));
  if (at) s.append(el('span', 'at', at));
  if (i.상태 && i.상태 !== '확인') s.append(el('em', '', i.상태));
  if (i.이름 && i.한줄) s.append(el('small', '', i.한줄));
  d.append(s, body(i));
  return d;
}

const isItem = (v: unknown): v is Item => !!v && typeof v === 'object' && !Array.isArray(v) && ('내용' in v || '설명' in v || '한줄' in v);
const TITLES: Record<string, string> = { 인증제: '인증제와 도장', 규칙: '지켜야 할 규칙', 준비물: '준비물', 비상_연락처: '비상 연락처' };
type Section = (title: string, ...nodes: Node[]) => void;
const sections = (root: HTMLElement): Section => (title, ...nodes) => { if (!nodes.length) return; const s = el('section'); s.append(el('h3', '', title), ...nodes); root.append(s); };

/** 노선과 상관없는 안내(공통.json). 묶음마다 항목을 이어 붙인다 */
export function renderCommon(root: HTMLElement, g: Guide | null) {
  root.replaceChildren();
  if (!g) { root.append(el('p', 'g-wait', '안내를 준비하고 있습니다.')); return; }
  const group = sections(root), nodes = (v: unknown): Node[] => (Array.isArray(v) ? (v as unknown[]).filter(isItem).map(entry) : isItem(v) ? [v.이름 ? entry(v) : body(v)] : v && typeof v === 'object' ? Object.values(v).flatMap(nodes) : []);
  for (const [k, t] of Object.entries(TITLES)) group(t, ...nodes(g[k]));
  tail(group, root, g);
}
function tail(group: Section, root: HTMLElement, g: Guide) {
  if (g.확인_필요?.length) { const ul = el('ul', 'g-todo'); for (const t of g.확인_필요) ul.append(el('li', '', t)); group('아직 확인하지 못한 것', ul); }
  const p = el('p', 'g-date', `${g.확인일 ? `가이드 확인일 ${g.확인일}. 떠나기 전에 공식 안내를 한 번 더 보세요. ` : ''}일부 위치: `), a = el('a', '', '© OpenStreetMap 기여자'); a.href = 'https://www.openstreetmap.org/copyright'; a.target = '_blank'; a.rel = 'noopener';
  p.append(a, ' (ODbL)'); root.append(p);
}

export function renderGuide(root: HTMLElement, g: Guide | null) {
  root.replaceChildren();
  if (!g) { root.append(el('p', 'g-wait', '가이드를 준비하고 있습니다.')); return; }
  const group = sections(root), intro = g.소개 as Item | undefined;
  if (intro?.내용) group('어떤 길인가', body(intro));
  group('인증센터', ...list(g.인증센터).map(entry));
  group('구간별 안내', ...list(g.구간안내).map(entry));
  group('갈림길과 조심할 곳', ...list(g.갈림길과_주의).map(entry));
  const hard = g.난이도 as (Item & { 체감?: string; 공식_단계?: string }) | undefined, hills = g.오르막 as (Item & { 구간?: Item[] }) | undefined;
  group('난이도와 노면', ...(['난이도', '오르막', '노면'] as const).flatMap((k) => { const i = g[k] as Item | undefined; return i?.내용 ? [entry({ ...i, 이름: k === '난이도' && hard?.체감 ? `난이도: ${hard.체감}` : k, 한줄: k === '난이도' && hard?.공식_단계 ? `공식 안내 ${hard.공식_단계}` : undefined })] : []; }), ...list(hills?.구간).map(entry));
  group('추천 코스', ...list(g.추천코스).map((i) => entry({ ...i, 한줄: [i.한줄, i.시간].filter(Boolean).join('. ') })));
  group('계절과 날씨', ...list(g.계절과_날씨).map(entry));
  tail(group, root, g);
}

/** 지도에 찍을 인증센터. 본선 옆 갈래길에 있는 곳은 뺀다 */
export const certSpots = (g: Guide | null) => (g ? list(g.인증센터).flatMap((i) => (i.이름 && i.위도 && i.경도 && !i.갈래길 ? [{ name: i.이름, lat: i.위도, lon: i.경도 }] : [])) : []);

/** 달리면서 띄울 짧은 글(조심할 곳). 갈래길에 있어 km 가 없는 곳은 뺀다 */
export interface Note { name: string; line: string; km: number; lat: number; lon: number }
export async function rideNotes(file: string): Promise<Note[]> {
  const g = await loadGuide(file);
  return g ? list(g.갈림길과_주의).flatMap((i) => (i.이름 && i.한줄 && typeof i.km === 'number' && i.위도 && i.경도 ? [{ name: i.이름, line: i.한줄, km: i.km, lat: i.위도, lon: i.경도 }] : [])) : [];
}
