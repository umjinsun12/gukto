// 시작 화면 점검: URL=http://localhost:4173 node scripts/check-menu.mjs <desktop|mobile> <출력 폴더> [노선,노선]
// 한반도 지도에서 노선을 누르고, 확대된 지도에서 가운데쯤을 눌러 출발한다. 화면에 적힌 km 와 실제로 출발한 자리를 견준다.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [mode = 'desktop', out = '/tmp/check-menu', only] = process.argv.slice(2), touch = mode === 'mobile', url = process.env.URL ?? 'http://localhost:4173'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(touch ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage(), problems = []; p.setDefaultTimeout(20000); let bad = 0;
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text())); p.on('pageerror', (e) => problems.push(String(e))); p.on('requestfailed', (r) => problems.push(`요청 실패 ${r.url()}`)); p.on('request', (r) => { if (!/^(http:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/.test(r.url())) problems.push(`외부 요청 ${r.url()}`); });
// 출발하면 다음 조각을 미리 받는다. 받는 도중에 다른 노선으로 옮기면 요청이 끊겨 실패로 잡히므로, 다 받은 뒤에 옮긴다
const flying = new Set(); p.on('request', (r) => flying.add(r)); for (const e of ['requestfinished', 'requestfailed']) p.on(e, (r) => flying.delete(r));
const calm = async () => { for (let still = 0, n = 0; still < 5 && n < 300; n++) { await p.waitForTimeout(100); still = flying.size ? 0 : still + 1; } if (flying.size) problems.push(`끝나지 않은 요청 ${flying.size}`); };
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; }, at = (x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)), tap = (q) => (touch ? p.tap(q) : p.click(q)), shot = (n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
const settled = () => p.waitForFunction(() => document.querySelector('.m-map svg > g:nth-of-type(2)').childElementCount > 0);
const now = () => p.evaluate(() => ({ name: document.querySelector('.m-now b')?.textContent, km: parseFloat(document.querySelector('.m-now span')?.textContent), radio: document.querySelector('.m-starts :checked')?.value ?? null }));
/** 겹친 이름들 */
const clash = () => p.evaluate(() => { const l = [...document.querySelectorAll('.m-map .name rect, .m-map svg > g > text')].map((e) => [e.closest('.name')?.textContent ?? e.textContent, e.getBoundingClientRect()]), box = document.querySelector('.m-map').getBoundingClientRect(), out = []; l.forEach(([a, p], i) => { if (p.left < box.left - 1 || p.right > box.right + 1 || p.top < box.top - 1 || p.bottom > box.bottom + 1) out.push(`${a} 밖`); l.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 4 && q.top < p.bottom - 4) out.push(`${a}/${b}`); }); }); return out; });
/** 고른 노선의 선에서 길이의 몫 f 에 있는 화면 자리 */
const onLine = (f) => p.evaluate((f) => { const l = document.querySelector('.m-map g.on path.line:not(.soon)'), q = l.getPointAtLength(l.getTotalLength() * f), m = l.getScreenCTM(); return [m.a * q.x + m.e, m.d * q.y + m.f]; }, f);

await p.goto(url); await settled(); await p.waitForTimeout(300); await shot('korea');
const size = await p.evaluate(() => { const r = document.querySelector('.m-map').getBoundingClientRect(); return [r.width, r.height, innerWidth, innerHeight, document.querySelector('#home').scrollWidth]; });
ok(touch ? size[0] === size[2] && size[4] <= size[2] : size[1] >= size[3] * 0.95, `지도 크기 ${size[0]}x${size[1]}, 화면 ${size[2]}x${size[3]}`);
ok(await p.locator('.m-map .land').count() === 1 && await p.locator('#start').count() === 0, '처음은 한반도 전체, 노선을 고르기 전에는 출발 단추 없음'); let c = await clash(); ok(!c.length, `전체 지도의 이름이 겹치지 않음 ${c}`);
const ids = await p.evaluate(() => [...document.querySelectorAll('.m-routes button')].map((e) => e.dataset.id)), names = await p.evaluate(() => [...document.querySelectorAll('.m-map .name[data-id]')].map((e) => ({ id: e.dataset.id, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })));
ok(ids.every((i) => names.some((n) => n.id === i && n.h >= 43.9 && n.w >= 43.9)), `지도에서 누를 이름 ${names.length}개, 모두 44px 이상`);
{ // 만드는 중인 점선은 눌러도 아무 일이 없다
  const [x, y] = await p.evaluate(() => { const l = document.querySelector('.m-map path.line.soon'), q = l.getPointAtLength(l.getTotalLength() / 2), m = l.getScreenCTM(); return [m.a * q.x + m.e, m.d * q.y + m.f]; }); await at(x, y); await p.waitForTimeout(200); ok(!(await p.locator('#home.picked').count()), '만드는 중인 점선은 고를 수 없음');
}
for (const id of only ? only.split(',') : ids) {
  await calm(); await p.goto(url); await settled();
  if (id === 'namhangang') { // 이름이 아니라 선을 눌러도 골라진다
    const [x, y] = await p.evaluate(() => { const l = document.querySelector('[data-line=namhangang] .line'), q = l.getPointAtLength(l.getTotalLength() * 0.8), m = l.getScreenCTM(); return [m.a * q.x + m.e, m.d * q.y + m.f]; }); await at(x, y);
  } else { const r = await p.locator(`.m-map .name[data-id="${id}"] rect`).boundingBox(); await at(r.x + r.width / 2, r.y + r.height / 2); }
  await p.waitForSelector('#start:enabled'); await p.waitForTimeout(700); await settled(); const title = await p.locator('.m-detail h2').textContent(), first = await now();
  await p.waitForFunction(() => document.querySelectorAll('.m-map .spot.cert').length > 0); c = await clash(); ok(!c.length && first.radio !== null, `${title}: 처음 ${first.name} ${first.km}km, 지점 ${await p.locator('.m-map .spot').count()}, 인증센터 ${await p.locator('.m-map .spot.cert').count()}, 겹친 이름 ${c}`);
  await shot(`${id}-zoom`);
  const gone = await p.evaluate(() => /가는 방법|돌아오는 방법|볼거리|화장실, 물|전철과 버스/.exec([...document.querySelectorAll('#home h3')].map((e) => e.textContent).join())?.[0]); ok(!gone, `${title}: 뺀 안내가 없음 ${gone ?? ''}`);
  // 목록에서 고르면 지도의 표시도 옮겨 간다(키보드)
  await p.locator('.m-starts summary').focus(); await p.keyboard.press('Enter'); await p.locator('.m-starts :checked').focus(); await p.keyboard.press('ArrowDown'); const k = await now(), mark = await p.locator('.m-map text.pick').textContent().catch(() => ''); ok(k.km > first.km && k.radio && mark.startsWith(k.name), `${title}: 키보드로 목록에서 ${k.name}, 지도 표시 ${mark}`); await p.keyboard.press('Escape'); await p.locator('.m-starts summary').click(); await p.evaluate(() => { document.querySelector('#home').scrollTop = 0; });
  const [x, y] = await onLine(0.47); await at(x, y); const q = await now(); c = await clash(); ok(q.km > 0 && !c.length, `${title}: 지도에서 고른 곳 ${q.name} ${q.km}km ${c}`); await shot(`${id}-picked`);
  await tap('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 60000 }); const s = await p.evaluate(() => { const { me, route } = window.__gukto; return [me.s / 1000, route.length / 1000]; });
  ok(Math.abs(s[0] - q.km) < 0.1, `${title}: 실제 출발 ${s[0].toFixed(2)}km (전체 ${s[1].toFixed(1)}km)`); if (id === 'namhangang') await shot(`${id}-riding`);
}
if (!only) { // 전체로 돌아가기: 단추, 뒤로 가기
  await calm(); await p.goto(`${url}/?route=hangang`); await p.waitForSelector('#start:enabled'); await p.waitForTimeout(300); await tap('.m-whole'); await p.waitForTimeout(700); ok(!(await p.locator('#home.picked').count()) && await p.locator('.m-map .name').count() > 0, '한반도 전체 단추');
  await tap('.m-routes [data-id=saejae]'); await p.waitForSelector('#start:enabled'); await p.goBack(); await p.waitForTimeout(700); ok(!(await p.locator('#home.picked').count()) && await p.locator('.m-list').isVisible(), '뒤로 가기로 전체 지도'); await tap('.m-common'); await p.waitForSelector('.m-guide h3'); ok(!/전철과 버스/.test(await p.locator('.m-detail').textContent()), '떠나기 전에');
}
ok(!problems.length, `콘솔과 요청 문제 ${problems.join(' | ') || '없음'}`); await b.close(); process.exit(bad ? 1 : 0);
