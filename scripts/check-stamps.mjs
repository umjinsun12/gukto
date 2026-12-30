// 도장 수첩 점검: URL=http://localhost:4184/ node scripts/check-stamps.mjs <desktop|mobile|landscape> <출력 폴더>
// 도착 신호를 직접 내서 찍히는 연출, 저장, 수첩, 지우기를 본다. 달리는 중 메뉴의 버튼은 아직 없으면 시험용으로 끼운다.
import { chromium } from 'playwright-core';
const [mode, out] = process.argv.slice(2), touch = mode !== 'desktop'; // 시작 화면은 노선을 고르면 목록이 접힌다. 목록으로 돌아가서 도장 수첩을 연다
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(touch ? { viewport: mode === 'mobile' ? { width: 390, height: 844 } : { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage(), problems = []; p.setDefaultTimeout(12000); let bad = 0;
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text())); p.on('pageerror', (e) => problems.push(String(e))); p.on('requestfailed', (r) => problems.push(`요청 실패 ${r.url()}`));
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; }, tap = (q) => (touch ? p.tap(q) : p.click(q)), wait = (t) => p.waitForTimeout(t);
const shot = (n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
const arrive = (id, name) => p.evaluate((d) => dispatchEvent(new CustomEvent('cert-arrive', { detail: d })), { id, name, route: 'ara', s: 0 });
const wide = () => p.evaluate(() => [...document.querySelectorAll('dialog[open], dialog[open] .s-page, .m-list')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className));
await p.goto(`${process.env.URL ?? 'http://localhost:4184/'}?route=ara`);
await p.waitForSelector('#start:enabled');
await tap('.m-back');
await p.locator('.m-stamps').scrollIntoViewIfNeeded(); await shot('menu'); await tap('.m-stamps'); await p.waitForSelector('.s-page li');
ok(await p.locator('.s-page .slot').count() === 2 && await p.locator('.s-page li button').count() === 0, '처음에는 빈 칸 2개'); await shot('empty');
ok(await p.locator('.s-reset').isHidden(), '빈 수첩에는 지우기 없음'); await tap('#dlg-stamps form button');
await tap('.m-routes [data-id=ara]');
await tap('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 40000 }); await wait(900);
await p.evaluate(() => { const g = window.__gukto; g.ride.setAuto?.(g.me, true); }); await wait(600);
// 달리는 화면이 이미 도착 신호를 낼 수도 있어 비우고 시작한다
await wait(2600); await p.evaluate(() => localStorage.removeItem('gukto-stamps-v1'));
const s0 = await p.evaluate(() => window.__gukto.me.s), t0 = Date.now(); await arrive('seohae', '아라서해갑문');
await p.waitForSelector('#stamped img'); await wait(700); await shot('stamp');
const hit = await p.evaluate(() => { const c = document.querySelector('#stamped > div').getBoundingClientRect(), o = [...document.querySelectorAll('#toast.on, #now, #corner, #stick, #drive, #course')].filter((e) => e.checkVisibility()).filter((e) => { const r = e.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).map((e) => e.id); if (c.left < 0 || c.right > innerWidth) o.push('화면 밖'); return o; });
ok(!hit.length, `도장 카드와 겹치는 것: ${hit.join(', ') || '없음'}`); ok((await p.locator('#stamped p').innerText()) === '아라서해갑문 인증센터 도장을 받았습니다', '받았다는 글');
await p.waitForSelector('#stamped img', { state: 'detached' }); ok(Date.now() - t0 < 2600, `연출 ${Date.now() - t0}ms`);
const s1 = await p.evaluate(() => window.__gukto.me.s); ok(s1 > s0 + 3, `찍는 동안에도 달림 ${(s1 - s0).toFixed(0)}m`);
await arrive('seohae'); await wait(400); ok(await p.locator('#stamped img').count() === 0, '이미 받은 도장은 다시 찍지 않음');
await arrive('hangang-gate'); await p.waitForFunction(() => document.querySelector('#stamped')?.textContent.includes('모두 모았습니다'), null, { timeout: 5000 }); ok(true, await p.locator('#stamped').innerText()); await shot('complete');
await arrive('zzz', '능내역 인증센터'); await arrive('neungnae'); await arrive('gwangnaru');
await p.evaluate(() => localStorage.setItem('gukto-stamps-v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('gukto-stamps-v1')), 'damyang-dam': Date.now(), metasequoia: Date.now() })));
if (!(await p.locator('#menu .open-stamps').count())) { console.log('참고: 달리는 중 메뉴에 버튼이 없어 시험용으로 끼움'); await p.evaluate(() => { const x = document.createElement('button'); x.className = 'open-stamps'; x.textContent = '도장 수첩'; document.querySelector('#menu .links').prepend(x); }); }
await tap('#btn-menu'); await p.locator('#menu .open-stamps').scrollIntoViewIfNeeded(); await tap('#menu .open-stamps'); await p.waitForSelector('.s-page img');
ok((await p.locator('.s-page h3').innerText()) === '아라 자전거길' && await p.locator('.s-page li button').count() === 2, '달리는 노선이 펴짐'); await p.waitForFunction(() => [...document.querySelectorAll('.s-page img')].every((i) => i.complete && i.naturalWidth)); await shot('book');
await tap('.s-page li button'); await wait(200); ok((await p.locator('.s-src').innerText()).includes('자전거행복나눔') && await p.locator('.s-src a').getAttribute('href') === 'https://www.bike.go.kr/content.do?key=2006176999884', '크게 보기와 출처'); await shot('zoom'); await tap('#dlg-stamp form button');
const sizes = []; for (let i = 1; i <= 13; i++) { await tap(`.s-routes button:nth-child(${i})`); await wait(60); sizes.push(await p.locator('.s-page li').count()); if ([3, 8].includes(i)) { await wait(250); await shot(`route${i}`); } const w = await wide(); if (w.length) ok(false, `${i}쪽 가로 넘침 ${w}`); }
ok(sizes.join() === '2,4,7,4,5,12,6,7,8,5,12,5,10', `노선별 칸 ${sizes}`);
await tap('.s-routes button:nth-child(8)'); await tap('.s-page li button'); ok((await p.locator('.s-src').innerText()).startsWith('실제 도장 아님'), '자체 도장 구분'); await shot('own'); await p.keyboard.press('Escape');
await p.reload(); await p.waitForSelector('#start:enabled'); ok((await p.locator('.m-stamps span').textContent()) === '받은 도장 6개', `새로 고침 뒤 ${await p.locator('.m-stamps span').textContent()}`);
await tap('.m-back'); await tap('.m-stamps'); await tap('.s-reset'); await shot('reset'); ok(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gukto-stamps-v1'))).length) === 6, '묻는 동안 지워지지 않음');
await tap('.s-yes'); await wait(200); ok(await p.evaluate(() => localStorage.getItem('gukto-stamps-v1')) === '{}' && await p.locator('.s-page img').count() === 0, '확인 뒤 지워짐');
ok(!problems.length, `콘솔 문제 ${problems.join(' | ') || '없음'}`); await b.close(); process.exit(bad ? 1 : 0);
