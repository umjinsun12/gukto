import '@fontsource/ibm-plex-sans-kr/500.css';
import '@fontsource/ibm-plex-sans-kr/600.css';
import '@fontsource/ibm-plex-sans-kr/700.css';
import './ui/style.css';
import './ui/menu.css';
import './ui/loading.css';
import './ui/phone.css';
import type { Ride } from './ride';
import type { Companion } from './together';
import { ROUTES } from './routes/routes';
import { SPEED_RANGE } from './core/controller';
import { Menu } from './ui/menu';
import { routeOf } from './routes/order';
import { ridingRoute } from './ui/stamps';
import { PHOTOS } from './sections/photos';
import { PhotoViewer } from './ui/photos';
import { Planner } from './ui/planner';
import { LoadBar } from './ui/loading';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

/** 시작 화면만 먼저 띄운다. 3D 코드와 자료는 노선을 골라 달리기 시작할 때 받는다. */
function boot() {
  const params = new URLSearchParams(location.search);
  let ride: Ride | null = null, busy = false; const bar = new LoadBar(document.body);
  const planner = new Planner($('#planner'), { flatKmh: () => ride?.flatKmh() ?? SPEED_RANGE.initial });
  document.querySelectorAll('.open-plan').forEach((b) => b.addEventListener('click', () => planner.open()));
  for (const k of ['help', 'credit']) document.querySelectorAll(`.open-${k}`).forEach((b) => b.addEventListener('click', () => $<HTMLDialogElement>(`#dlg-${k}`).showModal()));

  $('#photo-credit').replaceChildren(...PhotoViewer.creditList(Object.values(PHOTOS)));

  // 긴 노선 안에 끼운 짧은 구간은 ?section= 으로 따로 열 수 있다
  const asked = params.get('section'), inner = asked ? ROUTES.find((r) => r.within?.includes(asked)) : undefined;
  /** 지금 달리는 노선 id. 이어 달리면 바뀐다 */
  let riding: string | null = null;
  /** 주소의 ?route= 를 지금 노선에 맞춘다. 새로 고치거나 나눠 가져도 같은 노선이 열린다 */
  const address = (id: string) => { const u = new URL(location.href); u.searchParams.delete('section'); u.searchParams.set('route', id); return u.href; };
  const leave = () => { if (history.state?.ride) history.back(); else out(); };
  const out = () => { ride?.close(); if (riding && riding !== menu.current) menu.open(riding); else menu.show(); riding = null; };
  /** 같이 달리기. 서버 주소를 넣고 빌드했을 때만, 시작 화면을 다 띄운 다음에 받는다. 받지 못하면 혼자 달린다.
   *  서버는 이 컴퓨터에서 연 화면(localhost)을 받지 않으므로, 서버가 다른 곳에 있으면 단추를 내지 않는다 */
  let friends: Companion | null = null;
  const here = (host: string) => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(host);
  const company = () => { const url = import.meta.env.VITE_TOGETHER_URL; if (url && !(here(location.hostname) && !here(new URL(url, location.href).hostname))) import('./together').then((m) => { friends = m.together(url, $('#home'), (rooms) => menu.people(rooms)); if (ride) ride.friends = friends; }).catch((e) => console.info('같이 달리기를 받지 못했습니다', e)); };
  /** 달리기 코드와 화면. 한 번만 만든다 */
  const bringRide = async () => {
    const { Ride } = await import('./ride');
    if (!ride) { ride = new Ride({ bar, paused: () => planner.isOpen, leave, moved(section) {
      const r = routeOf(section)!; riding = r.id; ridingRoute(r.book ?? r.id); history.replaceState({ ...history.state, route: r.id }, '', address(r.id));
    } }); ride.friends = friends; }
    return ride;
  };
  const idOf = (section: string) => (inner && inner.section === section ? asked! : section);
  /** 시작 화면에서 고른 자리. 미리 받고 짓는 일은 실패해도 알리지 않는다. 시작을 누르면 그때 다시 받는다. 자료 절약을 켠 사람에게는 하지 않는다 */
  let picked: { section: string; s?: number } | null = null; const thrift = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const early = () => { if (thrift || busy) return; bringRide().then((r) => { if (busy || riding) return; if (picked) r.ahead(idOf(picked.section), idOf(picked.section) === picked.section ? picked.s : undefined); else { r.forget(); return r.common().then(() => {}); } }).catch((e) => console.info('미리 받지 못했습니다', e)); };
  const menu = new Menu($('#home'), {
    chosen(at) { picked = at; if (document.readyState === 'complete') early(); },
    async start(section, s) {
      if (busy) return;
      busy = true; menu.loading(true); bar.show('달리기 준비', () => ride?.progress ?? { k: 0, text: '달리기 화면 받는 중' });
      try {
        await (await bringRide()).open(idOf(section), idOf(section) === section ? s : undefined);
        menu.hide(); bar.hide();
        // 달리는 화면을 기록에 한 칸 쌓아, 뒤로 가기가 사이트를 떠나지 않고 노선 고르기로 오게 한다. 이어 달려도 칸은 늘지 않는다
        riding = (inner && inner.section === section ? inner : routeOf(section))?.id ?? null;
        const state = { route: riding, ride: true }, url = riding && riding !== inner?.id ? address(riding) : location.href;
        if (history.state?.ride) history.replaceState(state, '', url); else history.pushState(state, '', url);
      } catch (e) {
        console.error(e);
        const why = await import('./core/loads').then((m) => m.whatFailed(e), () => '달리기 화면의 코드를 받지 못했습니다.');
        bar.fail(why, [{ text: '다시 시도', run: () => menu.go() }, { text: '닫기', run: () => {} }]);
      }
      busy = false;
      menu.loading(false);
    },
  });
  addEventListener('popstate', (e) => {
    if (e.state?.ride || !riding || !$('#home').hidden) return;
    const id = riding; out();
    if (id !== inner?.id) history.replaceState(e.state?.route ? { ...e.state, route: id } : e.state, '', address(id));
  });
  // ?route=ara 로 노선을, ?section= 으로 3D 구간을 바로 고를 수 있다
  const want = ROUTES.find((r) => r.id === params.get('route') || (r.section && r.section === asked)) ?? inner;
  menu.open(want?.id ?? null);
  if (location.hash === '#plan') planner.open();
  // 시작 화면을 다 띄운 다음에 받기 시작한다
  const loaded = () => { early(); company(); };
  if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded, { once: true });
}
boot();
