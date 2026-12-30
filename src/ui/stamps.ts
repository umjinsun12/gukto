import { at } from '../core/at';
import './stamps.css';
import { ROUTES } from '../routes/routes';
import { addStamp, clearStamps, countIn, findStamp, finishedBy, loadStamps, readGot, STAMP_KEY, stampUrl, storageBlocked, type Got, type StampList, type StampRoute } from './stamps-store';

/** 달리는 화면이 인증센터에 닿으면 window 에 내는 신호 'cert-arrive' 의 내용 */
interface Arrive { id: string; name?: string; route?: string; at?: number }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const btn = (cls: string, text: string, on: () => void) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', on); return b; };
const day = (t: number) => { const d = new Date(t); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
const picture = (file: string, alt: string) => { const i = el('img'); i.src = at(stampUrl(file)); i.alt = alt; i.draggable = false; return i; };
/** 자리마다 조금씩 다르게 기울인다. 다시 그려도 같은 각도다 */
const tilt = (id: string) => ([...id].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xffff, 7) % 13) - 6;

/* ---------- 도장 찍기 ---------- */
let queue: Promise<void> = Promise.resolve();
/** 카드 한 장을 띄웠다 지운다. 겹치면 차례로 보인다. 누를 수 없어 주행을 막지 않는다 */
function flash(ms: number, text: string, img?: HTMLElement) {
  queue = queue.then(() => new Promise((done) => {
    let box = document.querySelector<HTMLElement>('#stamped');
    if (!box) { box = el('div'); box.id = 'stamped'; box.setAttribute('role', 'status'); document.body.append(box); }
    const card = el('div'); if (img) card.append(img); card.append(el('p', '', text)); box.replaceChildren(card);
    setTimeout(() => card.classList.add('out'), ms - 250);
    setTimeout(() => { card.remove(); done(); }, ms);
  }));
}
async function arrive(d: Arrive) {
  const list = await loadStamps(), id = list ? findStamp(list, d.id, d.name) : d.id;
  if (!id) { console.warn('도장 목록에 없는 인증센터입니다', d); return; }
  if (!addStamp(id, d.at)) return;
  changed();
  if (!list) return;
  const s = list.stamps[id], img = picture(s.file, ''); img.style.setProperty('--tilt', `${tilt(id)}deg`);
  await img.decode().catch(() => {});
  flash(2000, `${s.name} 인증센터 도장을 받았습니다`, img);
  for (const r of finishedBy(list, readGot(), id)) flash(2400, `${r.name} 도장 ${r.stamps.length}개를 모두 모았습니다`);
}

/* ---------- 수첩 ---------- */
let book: HTMLDialogElement | null = null, big: HTMLDialogElement, route = '';
const watchers: (() => void)[] = [];
const changed = () => { watchers.forEach((f) => f()); if (book?.open) void draw(); };

/** 수첩을 연다. 노선을 주지 않으면 마지막으로 보거나 달린 노선을 편다 */
export function openStamps(id?: string | null) {
  if (id) route = id;
  if (!book) {
    book = el('dialog'); book.id = 'dlg-stamps'; book.setAttribute('aria-label', '도장 수첩');
    big = el('dialog'); big.id = 'dlg-stamp'; big.setAttribute('aria-label', '도장 크게 보기');
    document.body.append(book, big);
  }
  if (!book.open) book.showModal();
  void draw(true);
}

async function draw(show = false) {
  const b = book!, list = await loadStamps();
  if (!list) { b.replaceChildren(el('h2', '', '도장 수첩'), el('p', 'note', '도장 목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'), closer()); return; }
  const got = readGot(), page = list.routes.find((r) => r.id === route) ?? list.routes[0], all = Object.keys(list.stamps);
  const top = el('header'); top.append(el('h2', '', '도장 수첩'), el('p', 's-total', `${all.length}곳 중 ${all.filter((id) => Object.hasOwn(got, id)).length}곳`));
  const nav = el('nav', 's-routes'); nav.setAttribute('aria-label', '노선');
  nav.append(...list.routes.map((r) => {
    const n = countIn(r, got), full = n === r.stamps.length, x = btn('', '', () => { route = r.id; void draw(true).then(() => b.querySelector<HTMLElement>('.s-routes .on')?.focus({ preventScroll: true })); });
    x.append(el('span', '', r.name.replace(' 자전거길', '')), el('small', full ? 'full' : '', `${n}/${r.stamps.length}`)); x.classList.toggle('on', r === page); x.setAttribute('aria-pressed', String(r === page));
    x.setAttribute('aria-label', `${r.name}, ${r.stamps.length}개 중 ${n}개${full ? ', 모두 모음' : ''}`);
    return x;
  }));
  const was = b.querySelector('.s-routes'), left = was?.scrollLeft ?? 0, down = was?.scrollTop ?? 0;
  b.replaceChildren(top, nav, sheet(list, page, got), foot());
  nav.scrollLeft = left; nav.scrollTop = down;
  if (show) { nav.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); b.querySelector('.s-page')!.scrollTop = 0; }
}

function sheet(list: StampList, r: StampRoute, got: Got) {
  const s = el('section', 's-page'), n = countIn(r, got), h = el('h3', '', r.name), info = ROUTES.find((x) => x.id === r.id);
  s.append(h);
  if (n === r.stamps.length) s.append(el('p', 's-done', `도장을 모두 모았습니다. ${day(Math.max(...r.stamps.map((id) => got[id])))}`));
  else s.append(el('p', 's-left', n ? `${n}개를 받았고 ${r.stamps.length - n}개가 남았습니다.` : `아직 받은 도장이 없습니다. 인증센터 ${r.stamps.length}곳에 도착하면 찍힙니다.`));
  if (!info?.section) s.append(el('p', 's-soon', '이 노선의 3D 길은 만들지 않았습니다.')); else if (info.part) s.append(el('p', 's-soon', `지금은 ${info.part}만 달릴 수 있습니다.`));
  const ul = el('ul');
  for (const id of r.stamps) {
    const d = list.stamps[id], li = el('li');
    if (Object.hasOwn(got, id)) {
      const b = btn('', '', () => zoom(list, id, got[id])), img = picture(d.file, ''); img.style.rotate = `${tilt(id)}deg`;
      const slot = el('span', 'slot'); slot.append(img); b.append(slot, el('b', '', d.name), el('time', '', day(got[id]))); b.setAttribute('aria-label', `${d.name} 도장 크게 보기, ${day(got[id])} 받음`); li.append(b);
    } else { const slot = el('span', 'slot'); slot.setAttribute('aria-hidden', 'true'); li.append(slot, el('b', '', d.name), el('small', '', '빈 칸')); }
    ul.append(li);
  }
  s.append(ul); return s;
}

function zoom(list: StampList, id: string, at: number) {
  const d = list.stamps[id], src = el('p', 's-src');
  if (d.kind === 'official' && d.page) { const a = el('a', '', '인증수첩 안내'); a.href = d.page; a.target = '_blank'; a.rel = 'noopener'; src.append(`도장 그림 출처: ${list.terms[d.terms].holder}, `, a, `(${d.got} 받음). 흰 바탕만 투명하게 바꿨습니다.`); }
  else src.append('실제 도장 아님. 도장 그림이 없어 이름과 노선만 넣었습니다.');
  big.replaceChildren(el('h2', '', `${d.name} 인증센터`), picture(d.file, `${d.name} 도장`), el('p', 's-when', `${day(at)} 받음`), src, closer());
  big.showModal();
}
const closer = () => { const f = el('form'); f.method = 'dialog'; f.append(el('button', '', '닫기')); return f; };

function foot() {
  const f = el('footer'), bar = el('div', 's-bar'), none = !Object.keys(readGot()).length;
  const reset = btn('s-reset', '도장 모두 지우기', () => {
    const n = Object.keys(readGot()).length, no = btn('', '그대로 두기', () => bar.replaceChildren(reset, closer()));
    bar.replaceChildren(el('p', '', `받은 도장 ${n}개를 모두 지울까요? 되돌릴 수 없습니다.`), btn('s-yes', '지우기', () => { clearStamps(); changed(); }), no); no.focus();
  });
  reset.hidden = none; bar.append(reset, closer());
  f.append(el('p', 's-fine', `미리 체험하는 수첩이며 공식 인증이 아닙니다. 실제 인증은 인증센터에서 인증수첩에 도장을 찍어 받습니다. ${storageBlocked() ? '이 브라우저에는 저장할 수 없어 창을 닫으면 사라집니다.' : '받은 도장은 이 브라우저에만 저장됩니다.'}`), bar);
  return f;
}

/* ---------- 연결 ---------- */
let ready = false;
/** 도착 신호를 듣고, class 가 open-stamps 인 버튼으로 수첩을 연다. 여러 번 불러도 한 번만 건다 */
export function initStamps() {
  if (ready) return; ready = true;
  addEventListener('cert-arrive', (e) => { const d = (e as CustomEvent<Arrive>).detail; if (d?.id) void arrive(d); });
  addEventListener('storage', (e) => { if (e.key === STAMP_KEY || e.key === null) changed(); });
  document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('.open-stamps')) openStamps(); });
}
/** 달리기 시작한 노선. 달리는 중에 수첩을 열면 이 노선을 편다 */
export const ridingRoute = (id: string) => { route = id; };

/** 시작 메뉴에 놓는 버튼. 받은 개수를 함께 보인다 */
export function stampButton(current: () => string | null) {
  initStamps();
  const b = btn('m-stamps', '', () => openStamps(current())), n = el('span');
  b.append(el('b', '', '도장 수첩'), n);
  const count = () => { const k = Object.keys(readGot()).length; n.textContent = k ? `받은 도장 ${k}개` : '인증센터에 도착하면 찍힙니다'; };
  count(); watchers.push(count); return b;
}
