// 노선 끝에서 다음 노선으로 이어 달리기를 실제 브라우저로 점검한다
// node scripts/check-handover.mjs <desktop|mobile> <스크린샷 폴더> [forward,back,buk,paldang,tangeum,manual,fail,buttons]   (주소는 URL 환경 변수, 기본 http://localhost:4181)
import { chromium } from 'playwright-core';
const [mode, out, only] = process.argv.slice(2), mobile = mode === 'mobile', base = process.env.URL ?? 'http://localhost:4181', want = only?.split(',');
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; };
const wait = (p, ms) => p.waitForTimeout(ms), tap = (p, q) => (mobile ? p.tap(q) : p.click(q));

/** 막대와 고도 그림의 내 표시가 지금 자리에 있는가 */
const pinned = async (p) => { const r = await p.evaluate(() => { const g = window.__gukto, q = document.querySelector('#course .rail').getBoundingClientRect(), m = document.querySelector('#course .me').getBoundingClientRect(), near = document.querySelector('.zoom').textContent === '전체 보기'; return { x: (m.x + m.width / 2 - q.x) / q.width, want: near ? null : g.me.s / g.route.length }; }); ok(r.want === null ? r.x < 0.05 : Math.abs(r.x - r.want) < 0.01, `막대의 내 표시 ${(r.x * 100).toFixed(1)}%${r.want === null ? '(크게 보기의 처음)' : `, 실제 ${(r.want * 100).toFixed(1)}%`}`); };
async function begin(route) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(), problems = []; p.setDefaultTimeout(45000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${m.type()}: ${m.text()}`)); p.on('pageerror', (e) => problems.push(String(e)));
  p.on('requestfailed', (r) => problems.push(`요청 실패 ${r.url()}`));
  await p.goto(`${base}/?route=${route}`); await p.waitForSelector('#start:enabled'); await tap(p, '#start');
  await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden);
  return { p, ctx, end: async (name) => { ok(!problems.length, `${name}: 콘솔 문제 ${problems.length ? problems.join(' | ').slice(0, 600) : 0}`); await ctx.close(); } };
}
const state = (p) => p.evaluate(() => { const g = window.__gukto, m = g.me; return { sec: m.sectionId, s: m.s, L: g.route.length, dir: g.ride.dir, auto: m.auto, flat: g.ride.flatKmh, scale: g.ride.timeScale, dist: g.ride.trip.dist, time: g.ride.trip.sec, url: location.search, hist: history.length, zoomed: document.querySelector('.zoom').textContent, bar: document.querySelector('#course .left').textContent, gone: document.querySelector('#course .gone').textContent, stamps: localStorage.length, relay: g.relay() }; });
/** 끝에서 left m 앞에 놓고 달리게 한다 */
const near = (p, dir, left, o = {}) => p.evaluate(async ({ dir, left, o }) => { const g = window.__gukto, s = dir > 0 ? g.route.length - left : left; await g.stage.prepare(s); g.ride.teleport(g.me, s); const t = g.route.at(s); g.me.heading = Math.atan2(t.tx * dir, t.tz * dir); g.ride.dir = dir; if (o.auto) g.ride.setAuto(g.me, true); }, { dir, left, o });
const moved = (p, sec) => p.waitForFunction((s) => window.__gukto?.me.sectionId === s && !document.querySelector('#fade').classList.contains('on'), sec);
const shot = (p, n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
const inside = (p) => p.evaluate(() => { const r = document.querySelector('#next').getBoundingClientRect(), bad = []; if (r.left < 0 || r.right > innerWidth || r.top < 0) bad.push('화면 밖'); for (const q of ['#now', '#corner', '#drive', '#course', '#stick']) { const e = document.querySelector(q); if (!e?.checkVisibility()) continue; const k = e.getBoundingClientRect(); if (k.left < r.right && r.left < k.right && k.top < r.bottom && r.top < k.bottom) bad.push(q); } return bad; });

const cases = {
  async forward() { // 아라 끝 → 한강 시작. 평지 속도, 배속, 자동 주행, 확대한 고도 그림을 바꿔 두고 이어지는지 본다
    const { p, end } = await begin('ara');
    await p.evaluate(() => document.querySelector('.zoom').click()); await near(p, 1, 700, { auto: true });
    for (let i = 0; i < 2; i++) if (!mobile) await p.keyboard.press('BracketRight'); else { if (!i) await p.locator('#btn-speed').tap(); await p.locator('#scale button').last().tap(); }
    await p.keyboard.press('Minus');
    await p.waitForFunction(() => window.__gukto.relay().next, null, { timeout: 30000 }); ok(true, '끝에 닿기 전에 다음 노선을 받기 시작함');
    const parts = await p.evaluate(() => window.__gukto.stage.idle); ok(parts, '앞 노선에는 지금 조각만 남아 있음');
    await p.waitForFunction(() => window.__gukto.relay().phase === 'notice'); const a = await state(p);
    await p.waitForFunction(() => /끝에 도착했습니다/.test(document.querySelector('#toast.on')?.textContent ?? '')); await wait(p, 300); await shot(p, '1-arrive');
    ok(await p.locator('#btn-auto').getAttribute('aria-pressed') === 'true', '기다리는 동안에도 자동 주행이 켜진 것으로 보임');
    await p.waitForSelector('#next', { state: 'visible' }); const t0 = Date.now(); await wait(p, 1300);
    ok((await p.textContent('#next h2')) === '다음: 한강 자전거길' && /^[45]초 뒤에/.test(await p.textContent('#next p')), `세기 판: ${await p.textContent('#next h2')}, ${await p.textContent('#next p')}`);
    const hit = await inside(p); ok(!hit.length, `판이 다른 조작과 겹치지 않음 ${hit.join(', ')}`); await shot(p, '2-count');
    await moved(p, 'hangang'); const took = (Date.now() - t0) / 1000, c = await state(p); await wait(p, 900); await shot(p, '3-joined'); await pinned(p); const d = await state(p);
    ok(took > 4.8 && took < 14, `세기 시작에서 한강 첫 화면까지 ${took.toFixed(1)}초`);
    ok(d.sec === 'hangang' && d.dir === 1 && d.auto && d.s < 400, `한강 시작 s=${c.s.toFixed(0)}, 자동 주행 ${d.auto}, 방향 ${d.dir}`);
    ok(d.flat === a.flat && d.scale === a.scale && a.scale > 1, `평지 ${a.flat} → ${d.flat}, 배속 ${a.scale} → ${d.scale}`);
    ok(d.dist >= a.dist && d.dist - a.dist < 400 && a.dist > 500 && d.time >= a.time, `달린 거리 ${a.dist.toFixed(0)} → ${d.dist.toFixed(0)}m, 시간 ${a.time.toFixed(0)} → ${d.time.toFixed(0)}초`);
    ok(d.zoomed === a.zoomed && d.zoomed === '전체 보기', `고도 그림 크게 보기 유지 (${d.zoomed})`); ok(/^(\d+m|0\.\dkm) 지나옴/.test(d.gone) && /^5\d\.\dkm 남음/.test(d.bar), `막대: ${d.gone}, ${d.bar}`);
    ok(d.url === '?route=hangang' && d.hist === a.hist, `주소 ${d.url}, 기록 칸 ${a.hist} → ${d.hist}`);
    await p.goBack(); await p.waitForSelector('#home', { state: 'visible' }); ok((await p.locator('.m-detail h2').textContent()).startsWith('한강') && !(await p.evaluate(() => !!window.__gukto)) && new URL(p.url()).search === '?route=hangang', `뒤로 가기 → 노선 고르기의 ${await p.locator('.m-detail h2').textContent()}`);
    await tap(p, '#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden); ok((await state(p)).sec === 'hangang', '다시 달리기 시작'); await tap(p, '#btn-menu'); await p.locator('#btn-routes').scrollIntoViewIfNeeded(); await tap(p, '#btn-routes'); await p.waitForSelector('#home', { state: 'visible' }); ok(true, '메뉴의 다른 노선 고르기로도 나옴');
    await end('아라 → 한강');
  },
  async back() { // 거꾸로: 한강 시작 → 아라 끝
    const { p, end } = await begin('hangang'); await near(p, -1, 110, { auto: true }); await p.waitForFunction(() => window.__gukto.relay().phase); const a = await state(p); ok(a.dir === -1, '한강을 거꾸로 달려 시작점에 닿음');
    await p.waitForSelector('#next', { state: 'visible' }); ok((await p.textContent('#next h2')) === '다음: 아라 자전거길', await p.textContent('#next h2')); await wait(p, 500); await shot(p, '4-back-count');
    await moved(p, 'ara'); await wait(p, 2500); const d = await state(p); await shot(p, '5-back-joined'); await pinned(p);
    ok(d.dir === -1 && d.auto && d.L - d.s > 5 && d.L - d.s < 200, `아라 끝에서 거꾸로 이어짐: 끝에서 ${(d.L - d.s).toFixed(0)}m, 방향 ${d.dir}, 자동 ${d.auto}`); ok(/^20\.\dkm 남음/.test(d.bar) && d.url === '?route=ara', `막대 ${d.bar}, 주소 ${d.url}`); await end('한강 → 아라');
  },
  async buk() { // 북한강: 이어 갈 노선이 없어 끝(신매대교)과 시작점(밝은광장) 모두에서 멈춘다
    const { p, end } = await begin('bukhangang'); await near(p, 1, 120, { auto: true }); await p.waitForFunction(() => /북한강 자전거길 끝에 도착했습니다/.test(document.querySelector('#toast.on')?.textContent ?? '')); ok(true, `끝(신매대교): ${await p.textContent('#toast')}`); await shot(p, '6-buk-end'); await wait(p, 9000);
    let s = await state(p); ok(s.sec === 'bukhangang' && !s.auto && !s.relay.next && !s.relay.phase, `9초 뒤에도 북한강 끝에 멈춤 (s=${s.s.toFixed(0)}/${s.L.toFixed(0)})`);
    await near(p, -1, 60, { auto: true }); await p.waitForFunction(() => /시작점에 도착/.test(document.querySelector('#toast.on')?.textContent ?? '')); await wait(p, 8000); s = await state(p); ok(s.sec === 'bukhangang' && !s.auto && !s.relay.next, '시작점(밝은광장)에서도 멈춤'); await end('북한강');
  },
  async paldang() { // 한강 끝 → 남한강 시작
    const { p, end } = await begin('hangang'); await near(p, 1, 60, { auto: true }); await moved(p, 'namhangang'); await wait(p, 800); const s = await state(p); await shot(p, '9-paldang'); await pinned(p); ok(s.auto && s.dir === 1 && s.s < 60 && s.url === '?route=namhangang', `남한강 시작 s=${s.s.toFixed(0)}, 주소 ${s.url}`); await end('한강 → 남한강');
  },
  async tangeum() { // 남한강 끝 ↔ 새재 시작(충주탄금대). 양쪽으로 이어진다
    const haze = () => p.evaluate(() => { let v = null; window.__gukto.scene.traverse((o) => { v ??= o.material?.uniforms?.uHaze?.value ?? null; }); return v; });
    // 두 노선의 하늘은 이음매 앞뒤 1km 에 걸쳐 1 에서 2 로 바뀐다(airAt). 이음매에서는 양쪽이 모두 1.5 쯤이어야 한다
    const joined = (v) => Math.abs(v - 1.5) < 0.08;
    const { p, end } = await begin('namhangang'); await near(p, 1, 2000); const before = await haze(); await p.waitForFunction(() => window.__gukto.relay().next?.ready); ok(await haze() === before, `새재를 미리 지어도 남한강 하늘은 그대로 (${before})`); await near(p, 1, 60, { auto: true });
    await moved(p, 'saejae'); await wait(p, 800); let s = await state(p), h = await haze(); await shot(p, '10-saejae'); await pinned(p); ok(s.auto && s.dir === 1 && s.s < 60 && joined(h), `새재 시작 s=${s.s.toFixed(0)}, 하늘이 이어짐 (${h.toFixed(2)})`);
    await near(p, -1, 60, { auto: true }); await moved(p, 'namhangang'); await wait(p, 800); s = await state(p); h = await haze(); await shot(p, '11-nam-back'); await pinned(p); ok(s.auto && s.dir === -1 && s.L > 127000 && s.L - s.s < 60 && joined(h), `거꾸로 남한강 끝 ${(s.L - s.s).toFixed(0)}m 앞, 하늘이 이어짐 (${h.toFixed(2)})`); await end('남한강 ↔ 새재');
  },
  async manual() { // 직접 달려 끝에 닿기, 바로 가기
    const { p, end } = await begin('ara'); await near(p, 1, 45);
    if (mobile) { const q = await p.locator('#stick').boundingBox(), cdp = await p.context().newCDPSession(p), x = q.x + q.width / 2, y = q.y + q.height / 2; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 40, id: 1 }] }); await p.waitForFunction(() => window.__gukto.relay().phase); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else { await p.keyboard.down('KeyW'); await p.waitForFunction(() => window.__gukto.relay().phase); await p.keyboard.up('KeyW'); }
    const a = await state(p); ok(!a.auto && a.L - a.s < 3, `직접 달려 끝에 닿음 (끝에서 ${(a.L - a.s).toFixed(1)}m)`);
    await p.waitForSelector('#next', { state: 'visible' }); await wait(p, 300); const t0 = Date.now(); await tap(p, '#next .go'); await moved(p, 'hangang'); const d = await state(p); ok(!d.auto, `바로 가기 ${((Date.now() - t0) / 1000).toFixed(1)}초, 자동 주행은 꺼진 채`); await end('직접 달리기');
  },
  async fail() { // 다음 노선을 받지 못하면 앞 노선에 그대로 남고, 까닭과 다시 시도가 나온다(알림 글 대신 기다리는 막대의 자리에)
    const { p, ctx } = await begin('ara'), stay = async () => { await p.waitForSelector('#load.failed', { state: 'visible' }); const s = await state(p); return s.sec === 'ara' && !s.relay.phase && !(await p.locator('#fade').evaluate((e) => e.classList.contains('on'))); };
    await p.route('**/data/hangang/**', (r) => r.abort()); await near(p, 1, 40, { auto: true });
    ok(await stay(), `못 받으면 아라에 남음: ${await p.textContent('#load h2')}, ${await p.textContent('#load [role=status]')}`); await tap(p, '#load button:last-child'); ok(await p.locator('#load').isHidden() && (await state(p)).sec === 'ara', '여기 남기를 누르면 그대로 남음');
    await wait(p, 8500); await near(p, 1, 40, { auto: true }); await stay(); await p.unroute('**/data/hangang/**'); await tap(p, '#load button:first-child'); await moved(p, 'hangang'); ok(true, '다시 시도를 누르면 이어짐'); await ctx.close();
  },
  async buttons() { // 여기서 멈추기, 그 뒤 되돌아 달리기
    const { p, end } = await begin('hangang'); await near(p, 1, 60, { auto: true }); await p.waitForSelector('#next', { state: 'visible' }); ok((await p.textContent('#next h2')) === '다음: 남한강 자전거길', await p.textContent('#next h2'));
    await tap(p, '#next button:first-child'); await wait(p, 7000); let s = await state(p); ok(s.sec === 'hangang' && !s.auto && !s.relay.phase && await p.locator('#next').isHidden(), '여기서 멈추기를 누르면 그대로 남음');
    await tap(p, '#btn-auto'); await wait(p, 4000); s = await state(p); ok(s.auto && s.dir === -1 && s.L - s.s > 8, `다시 자동 주행을 켜면 되돌아 달림 (끝에서 ${(s.L - s.s).toFixed(0)}m)`);
    await p.waitForFunction(() => window.__gukto.relay().next === null); ok(true, '돌아서면 미리 받은 남한강을 버림'); await end('멈추기');
  },
};
for (const [k, f] of Object.entries(cases)) if (!want || want.includes(k)) try { await f(); } catch (e) { ok(false, `${k}: ${String(e).slice(0, 400)}`); }
await b.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
