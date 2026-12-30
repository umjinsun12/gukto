// 시작 화면 지도의 확대와 끌기 점검: URL=http://localhost:4173 node scripts/check-map-zoom.mjs <desktop|mobile> <출력 폴더>
// 지점이 몰린 남한강 0~12.8km 를 지도만으로 모두 고를 수 있는지, 페이지 스크롤을 막지 않는지 본다.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [mode = 'desktop', out = '/tmp/check-menu'] = process.argv.slice(2), touch = mode === 'mobile', url = process.env.URL ?? 'http://localhost:4173'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }), ctx = await b.newContext(touch ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), problems = []; p.setDefaultTimeout(15000); let bad = 0; p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text())); p.on('pageerror', (e) => problems.push(String(e)));
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; }, at = (x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)), tap = (q) => (touch ? p.tap(q) : p.click(q)), wait = (t) => p.waitForTimeout(t), shot = (n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
const texts = () => p.evaluate(() => [...document.querySelectorAll('.m-map svg > g > text')].map((e) => e.textContent)), view = () => p.evaluate(() => { const m = document.querySelector('.m-map svg > g').transform.baseVal.consolidate().matrix; return { k: m.a, x: m.e, y: m.f }; });
const clash = () => p.evaluate(() => { const l = [...document.querySelectorAll('.m-map .name rect, .m-map svg > g > text')].map((e) => [e.textContent, e.getBoundingClientRect()]), o = []; l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 4 && q.top < p.bottom - 4) o.push(`${a}/${b}`); })); return o; });
const picked = () => p.evaluate(() => document.querySelector('.m-starts :checked')?.value ?? null), fingers = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) });
const open = async () => { await p.goto(`${url}/?route=namhangang`); await p.waitForFunction(() => document.querySelectorAll('.m-map .spot.cert').length > 6); await wait(300); };
await open(); const box = await p.locator('.m-map').boundingBox(), v0 = await view(), n0 = await texts(), mid = [box.x + box.width / 2, box.y + box.height / 2];
/** 컴퓨터는 마우스로, 휴대폰은 두 손가락으로 끈다 */
const pan = async (dx, dy) => { const [x, y] = mid; if (touch) { await fingers('touchStart', [[x - 40, y], [x + 40, y]]); for (let i = 1; i <= 6; i++) await fingers('touchMove', [-40, 40].map((o) => [x + o + (dx * i) / 6, y + (dy * i) / 6])); await fingers('touchEnd', []); } else { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 6 }); await p.mouse.up(); } await wait(100); };

ok(await p.locator('.m-zoom button').last().isDisabled(), '꼭 맞춘 지도에서는 − 를 누를 수 없음');
const n1 = [], c1 = []; for (let i = 0; i < 3; i++) { await tap('.m-zoom button:first-child'); await wait(120); n1.push(...await texts()); c1.push(...await clash()); }
const v1 = await view(); ok(v1.k > v0.k * 9, `+ 세 번: ${(v1.k / v0.k).toFixed(1)}배`); ok(['팔당역', '봉안터널'].every((n) => n1.includes(n)) && !n0.includes('봉안터널') && !c1.length, `숨은 이름이 나오고 겹치지 않음: ${[...new Set(n1)].join(', ')} ${c1}`); await shot('zoom-plus');
const was = await picked(); await pan(-60, 0); const v2 = await view(); ok(Math.abs(v2.x - v1.x + 60) < 12 && (await picked()) === was, `끌기: ${(v2.x - v1.x).toFixed(0)}px 옮겨지고 고른 곳은 그대로`);
// 끌어 가며 점을 하나씩 눌러 본다
const list = await p.evaluate(() => [...document.querySelectorAll('.m-starts input')].map((e) => ({ s: e.value, name: e.parentElement.querySelector('span').textContent })).filter((q) => +q.s <= 12800)), got = [];
for (const q of list) for (let n = 0; n < 14; n++) {
  const c = await p.evaluate((s) => { const r = document.querySelector(`.m-map .spot[data-s="${s}"]`)?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, q.s);
  if (c && c[0] > box.x + 20 && c[0] < box.x + box.width - 80 && c[1] > box.y + 75 && c[1] < box.y + box.height - 60) { await at(...c); await wait(50); if ((await picked()) === q.s) got.push(q.name); break; }
  const lim = (v, m) => Math.max(-m, Math.min(m, v)); await pan(c ? lim(mid[0] - c[0], 130) : -120, c ? lim(mid[1] - c[1], 100) : 0);
}
ok(got.length === list.length && list.length >= 9, `0~12.8km 지점 ${list.length}곳 가운데 ${got.length}곳을 지도에서 골랐다: ${got.join(', ')}`); await shot('zoom-dense');
await p.evaluate(() => { const l = document.querySelectorAll('.m-starts input'), e = l[l.length - 1]; e.checked = true; e.dispatchEvent(new Event('change')); }); await wait(100); const m = await p.locator('.m-map circle.pick').boundingBox(); ok(!!m && m.x > box.x && m.x < box.x + box.width && m.y > box.y && m.y < box.y + box.height, '목록에서 화면 밖의 지점을 고르면 지도가 따라간다');
if (touch) {
  const a = await view(); await cdp.send('Input.synthesizeScrollGesture', { x: 190, y: box.y + 300, yDistance: -220, gestureSourceType: 'touch', speed: 900 }); await wait(300); const top = await p.evaluate(() => document.querySelector('#home').scrollTop), z = await view(); ok(top > 120 && a.k === z.k && a.y === z.y, `한 손가락으로 밀면 페이지가 ${top.toFixed(0)}px 넘어가고 지도는 그대로`); await p.evaluate(() => { document.querySelector('#home').scrollTop = 0; });
  await tap('.m-whole'); await wait(700); const w0 = await view(); await fingers('touchStart', [[170, 300], [220, 300]]); for (let i = 1; i <= 6; i++) await fingers('touchMove', [[170 - i * 12, 300], [220 + i * 12, 300]]); await fingers('touchEnd', []); await wait(150); const w1 = await view(); ok(w1.k > w0.k * 2 && !(await p.locator('#home.picked').count()), `두 손가락으로 벌리면 ${(w1.k / w0.k).toFixed(1)}배`); await shot('zoom-korea');
} else {
  await open(); const w0 = await view(), s = await p.locator('.m-map .spot.cert').nth(3).getAttribute('data-s'), where = () => p.evaluate((s) => { const r = document.querySelector(`.m-map .spot[data-s="${s}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s), a = await where(); await p.mouse.move(...a); for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -120); await wait(40); } await wait(100); const w1 = await view(), z = await where(); ok(w1.k > w0.k * 2.5 && Math.hypot(a[0] - z[0], a[1] - z[1]) < 3, `휠: ${(w1.k / w0.k).toFixed(1)}배, 가리킨 점은 ${Math.hypot(a[0] - z[0], a[1] - z[1]).toFixed(1)}px 움직임`);
  for (let i = 0; i < 12; i++) await p.mouse.wheel(0, 120); await wait(150); ok(Math.abs((await view()).k - w0.k) < 1e-3, '휠을 되돌리면 꼭 맞춘 지도');
  await p.mouse.move(1000, 500); await p.mouse.wheel(0, 300); await wait(200); ok(await p.evaluate(() => document.querySelector('.m-side').scrollTop) > 100, '오른쪽 칸의 휠은 글을 넘긴다');
}
ok(!problems.length, `콘솔 문제 ${problems.join(' | ') || '없음'}`); await b.close(); process.exit(bad ? 1 : 0);
