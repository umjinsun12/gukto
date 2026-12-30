// 실제 브라우저 점검: node scripts/e2e.mjs <desktop|mobile> <스크린샷 폴더>
import { chromium } from 'playwright-core';
const [mode, out] = process.argv.slice(2), mobile = mode === 'mobile';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage(); p.setDefaultTimeout(12000); const problems = [], external = [];
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${m.type()}: ${m.text()}`));
p.on('pageerror', (e) => problems.push(String(e)));
p.on('requestfailed', (r) => problems.push(`요청 실패 ${r.url()}`));
p.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) external.push(r.url()); });
let bad = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; };
const st = () => p.evaluate(() => { const { me, route } = window.__gukto; return { s: me.s, kmh: me.speed * 3.6, h: me.heading, auto: me.auto, d: route.nearest(me.x, me.z, 500).d }; });
const wait = (ms) => p.waitForTimeout(ms);
const tap = (q) => (mobile ? p.tap(q) : p.click(q));
const openMenu = async () => { if (await p.locator('#menu').isHidden()) await tap('#btn-menu'); };
const inMenu = async (q) => { await openMenu(); await p.locator(q).scrollIntoViewIfNeeded(); await tap(q); };
const jump = (i) => inMenu(`#places button:nth-child(${i})`);
const fps = async (ms) => p.evaluate((ms) => new Promise((done) => { const d = []; let l = performance.now(); const e = l + ms; const f = (n) => { d.push(n - l); l = n; if (n < e) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); done({ fps: +(1000 / (d.reduce((a, b) => a + b) / d.length)).toFixed(1), p95ms: +d[Math.floor(d.length * 0.95)].toFixed(1), maxms: +d.at(-1).toFixed(1), ratio: window.__gukto.ratio() }); } }; requestAnimationFrame(f); }), ms);

const page = new URL(process.env.URL ?? 'http://localhost:4180/'); if (!page.search) page.search = '?section=neungnae-yangsu'; // 이 점검은 능내역~양수역 구간의 것이다. 주소만 주면 구간을 붙인다
await p.goto(page.href);
await p.waitForSelector('#start:enabled', { timeout: 40000 });
await tap('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 }); await wait(700);
const shown = await p.evaluate(() => [...document.querySelectorAll('#hud *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('#toast, #attribution, #course .marks, #course .gaps, .w, #drive button')).map((e) => e.textContent.trim()));
ok(shown.length <= 12 && !(await p.locator('#card').isVisible()) && !(await p.locator('#menu').isVisible()), `처음 화면 글자: ${shown.join(' / ')}`);

const a = await st();
if (mobile) {
  const box = await p.locator('#stick').boundingBox(), cdp = await ctx.newCDPSession(p), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await t('touchStart', cx, cy); await t('touchMove', cx, cy - 42); await wait(3500);
  const c = await st(); ok(c.kmh > 12 && c.s > a.s + 6, `조이스틱 주행 ${c.kmh.toFixed(0)}km/h, ${(c.s - a.s).toFixed(0)}m 이동`);
  await p.screenshot({ path: `${out}/${mode}-ride.png` });
  await t('touchMove', cx + 45, cy - 30); await wait(500);
  const d = await st(); ok(Math.abs(d.h - c.h) > 0.1, '조이스틱 방향 전환'); await t('touchEnd');
  await jump(2); await wait(1200);
  const cam = () => p.evaluate(() => { const c = window.__gukto.camera.position, m = window.__gukto.me; return Math.atan2(m.x - c.x, m.z - c.z); }), y0 = await cam();
  await t('touchStart', 200, 400); await t('touchMove', 120, 400); await wait(200); await t('touchEnd');
  const y1 = await cam(); ok(Math.abs(Math.sin((y1 - y0) / 2) * 2) > 0.3, `화면 밀어 둘러보기 (${Math.abs(Math.asin(Math.sin((y1 - y0) / 2)) * 2).toFixed(2)}rad)`);
} else {
  await p.keyboard.down('KeyW'); await wait(3500);
  const c = await st(); ok(c.kmh > 14 && c.kmh < 24 && c.s > a.s + 8, `W 주행 ${c.kmh.toFixed(0)}km/h, ${(c.s - a.s).toFixed(0)}m 이동`);
  await p.screenshot({ path: `${out}/${mode}-ride.png` });
  await p.keyboard.down('KeyD'); await wait(450); await p.keyboard.up('KeyD');
  const d = await st(); ok(d.h < c.h - 0.1, 'D 오른쪽 회전');
  await p.keyboard.up('KeyW'); await p.keyboard.down('KeyS'); await wait(1500);
  const e = await st(); ok(e.kmh < 3, `S 정지 (${e.kmh.toFixed(1)}km/h)`); await p.keyboard.up('KeyS');
  const cam = () => p.evaluate(() => { const c = window.__gukto.camera.position, m = window.__gukto.me; return Math.atan2(m.x - c.x, m.z - c.z); }), y0 = await cam();
  await p.mouse.move(700, 400); await p.mouse.down(); await p.mouse.move(400, 380, { steps: 5 }); await p.mouse.up(); await wait(150);
  const y1 = await cam(); ok(Math.abs(Math.sin((y1 - y0) / 2) * 2) > 0.5, `마우스로 둘러보기 (${Math.abs(Math.asin(Math.sin((y1 - y0) / 2)) * 2).toFixed(2)}rad)`); await p.mouse.wheel(0, 200);
}
// 지점 바로가기
const names = await p.locator('#places button').allTextContents();
const want = [565, 2560, 4385, 4740, 5150, 6010];
for (let i = 0; i < names.length; i++) {
  await jump(i + 1); await wait(950);
  const s = await st(), auto = await p.locator('#card').isVisible(); await tap('#btn-map');
  const card = await p.locator('#card h2').textContent(), vis = await p.locator('#card').isVisible(); await tap('#card .close');
  ok(Math.abs(s.s - (want[i] - 45)) < 12 && !auto && vis && await p.locator('#card').isHidden(), `바로가기 ${names[i]} → s=${s.s.toFixed(0)}, 설명은 지도를 누를 때만 "${card}"`);
}
// 인증센터: 남은 거리, 한 번만 뜨는 도착 알림, 지난 뒤 다음 센터, 화면 요소끼리 겹치지 않음
const cert = () => p.evaluate(() => { const e = document.querySelector('#cert'); return e.checkVisibility({ visibilityProperty: true }) ? e.textContent : ''; }), go = async (s) => { await p.evaluate((s) => { const g = window.__gukto; g.ride.teleport(g.me, s); g.ride.timeScale = 1; g.ride.setAuto(g.me, true); }, s); };
await go(200); await wait(400); ok(/^능내역 인증센터(200|210)m, 1분$/.test(await cert()), `다음 인증센터 안내: ${await cert()}`);
for (const [s, name, note] of [[360, '능내역', '능내역 인증센터 도착, 부스는 오른쪽 길가'], [4330, '밝은광장', '밝은광장 인증센터 앞, 부스는 왼쪽 90m']]) {
  await go(s); await p.waitForFunction((n) => { const t = document.querySelector('#toast'); return t.classList.contains('on') && t.textContent === n; }, note, { timeout: 9000 });
  const hit = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), b = ['#toast', '#now', '#corner', '#drive', '#course', ...(document.querySelector('#stick').checkVisibility() ? ['#stick'] : [])].map((q) => [q, r(q)]), bad = []; b.forEach(([m, x], i) => b.slice(i + 1).forEach(([n, y]) => { if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) bad.push(m + n); if (x.left < 0 || x.right > innerWidth) bad.push(m + ' 화면 밖'); })); return bad; });
  ok(!hit.length, `${name} 도착 알림 "${note}", 겹침 ${hit.join(', ') || '없음'}`); await p.screenshot({ path: `${out}/${mode}-cert-${s}.png` });
}
// 10분: 700m 에서 4385m 까지 평지 20km/h 의 힘으로 달리면 새 길 높이(namhangang-heights.ts)에서 10.48분이다. 옛 높이로는 10.57분이라 11분이었다
await go(700); await wait(400); ok((await cert()).startsWith('밝은광장 인증센터3.7km, 10분본선 밖'), `지난 뒤 다음 센터: ${await cert()}`);
await go(4600); await wait(400); ok(await cert() === '', '남은 센터가 없으면 안내를 숨김');
await p.evaluate(() => { const g = window.__gukto; g.ride.setAuto(g.me, false); });
// 실제 사진 보기
await jump(4); await wait(950);
await tap('#btn-map'); await tap('#card .photo'); await p.waitForFunction(() => { const i = document.querySelector('#dlg-photo img'); return i.complete && i.naturalWidth > 0; });
const by = await p.locator('#dlg-photo .by').innerText(); ok(by.includes('Mathew Schwartz') && by.includes('CC BY 3.0'), `사진 보기와 출처: ${by}`);
await p.screenshot({ path: `${out}/${mode}-photo.png` });
await tap('#dlg-photo .next'); ok((await p.locator('#dlg-photo .count').innerText()) === '2 / 2', '다음 사진');
await tap('#dlg-photo form button'); ok(await p.locator('#dlg-photo').isHidden(), '사진 닫기');
// 자동 주행으로 구간 끝까지
await jump(3); await wait(900);
await tap('#btn-auto'); await wait(300);
ok((await st()).auto, '자동 주행 켜짐');
const trip = () => p.evaluate(() => { const { ride, me } = window.__gukto; return { ...ride.trip, now: performance.now(), s: me.s, eta: ride.eta(me.s, ride.goal) }; });
const unfold = async () => { if (mobile && !(await p.isVisible('#pace'))) { await tap('#btn-speed'); await wait(100); } };
const wind = async (x) => { await unfold(); for (let i = 0; i < 9; i++) { const now = await p.evaluate(() => window.__gukto.ride.timeScale); if (now === x) return; await tap(`#scale button:nth-of-type(${now < x ? 2 : 1})`); } };
for (const x of [1, 20]) {
  await wind(x); await wait(200);
  const u = await trip(); await wait(3000); const w = await trip(), real = (w.now - u.now) / 1000, sim = w.sec - u.sec, v = ((w.dist - u.dist) / sim) * 3.6;
  ok(Math.abs(sim / real - x) < x * 0.06 && v > 10 && v < 28.1 && /* 내리막 상한 1.4배 */ Math.abs(u.eta - w.eta - sim) < 0.1, `${x}배: 실제 ${real.toFixed(1)}초에 주행 ${sim.toFixed(1)}초, 평균 ${v.toFixed(1)}km/h, 예상 시간이 같은 만큼 줄어듦`);
}
await jump(3); await wait(900); await wind(5);
const ms = process.env.QUICK ? 1500 : 9000, f1 = await fps(ms), mid = await st();
await p.screenshot({ path: `${out}/${mode}-auto-bridge.png` });
ok(mid.kmh > 14 && mid.d < 2, `자동 주행 ${mid.kmh.toFixed(0)}km/h, s=${mid.s.toFixed(0)}, 중심선 거리 ${mid.d.toFixed(2)}m`);
console.log('FPS', `[${mode}] 철교 자동 주행`, JSON.stringify(f1));
await jump(1); await wait(900);
console.log('FPS', `[${mode}] 능내역 숲 구간 자동 주행`, JSON.stringify(await fps(ms)));
ok((await st()).auto, '바로가기 뒤에도 자동 주행 유지');
await jump(6); await wait(500); await wind(20);
await p.waitForFunction(() => !window.__gukto.me.auto, null, { timeout: 40000 });
const end = await st(); ok(end.s > 6300, `구간 끝 도착 s=${end.s.toFixed(0)}, "${await p.locator('#toast').textContent()}"`);
// 속도 조절
{
  const flat = () => p.evaluate(() => window.__gukto.ride.flatKmh), left = () => p.locator('#course .left').textContent();
  await p.evaluate(() => { const g = window.__gukto; g.ride.teleport(g.me, 1000); }); await wait(300);
  const k0 = await flat(), l0 = await left(); await unfold(); await tap('#pace button:nth-of-type(2)'); await wait(250);
  ok(await flat() === k0 + 1, `평지 속도 + → ${await flat()}km/h`);
  const h = await p.locator('#pace button:nth-of-type(2)').boundingBox(), cdp = await ctx.newCDPSession(p), pt = { x: h.x + h.width / 2, y: h.y + h.height / 2 };
  if (mobile) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...pt, id: 1 }] }); await wait(1300); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await wait(1300); await p.mouse.up(); }
  await wait(300); const k1 = await flat(), l1 = await left(); ok(k1 >= 30 && k1 % 5 === 0 && l1 !== l0, `길게 누르면 5씩 ${k1}km/h, 도착 예상 "${l0}" → "${l1}"`);
  if (!mobile) { await p.keyboard.press('Minus'); ok(await flat() === k1 - 1, '− 키'); await p.keyboard.press('Shift+Equal'); ok(await flat() === k1, 'Shift와 + 키'); for (let i = 0; i < 9; i++) await p.keyboard.press('Shift+Equal'); ok(await flat() === 40, '상한 40km/h'); for (let i = 0; i < 9; i++) await p.keyboard.press('Shift+Minus'); ok(await flat() === 10, '하한 10km/h'); }
  const bar = await p.locator('#course .rail').boundingBox(), x = bar.x + bar.width * (4380 / 6324), y = bar.y + bar.height / 2; if (mobile) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await wait(200);
  const tip = await p.locator('#course .tip').innerText(); ok(tip.includes('밝은광장 인증센터') && tip.includes('본선 밖, 왼쪽 90m') && tip.includes('4.4km'), `막대 누르기: ${tip.replace(/\s+/g, ' ')}`);
  const cover = () => p.evaluate(() => { const r = (e) => e.getBoundingClientRect(), t = r(document.querySelector('#course .tip')); return [...document.querySelectorAll('#course .head *, #now, #drive, #corner')].filter((e) => e.checkVisibility() && e.textContent.trim()).filter((e) => { const x = r(e); return x.width && x.left < t.right && t.left < x.right && x.top < t.bottom && t.top < x.bottom; }).map((e) => e.textContent.trim().slice(0, 20)); });
  await p.screenshot({ path: `${out}/${mode}-bar.png` });
  if (mobile) {
    ok(!(await cover()).length, `세로: 지점 설명이 가리는 글 ${(await cover()).join(', ') || '없음'}`);
    await p.waitForTimeout(4300); ok(await p.locator('#course .tip').isHidden(), '지점 설명은 4초 뒤 저절로 닫힘');
    await p.setViewportSize({ width: 844, height: 390 }); await wait(500); const b2 = await p.locator('#course .rail').boundingBox(); await p.touchscreen.tap(b2.x + b2.width * 0.69, b2.y + b2.height / 2); await wait(200);
    ok(await p.locator('#course .tip').isVisible() && !(await cover()).length, `가로: 지점 설명이 가리는 글 ${(await cover()).join(', ') || '없음'}`); await p.screenshot({ path: `${out}/${mode}-bar-land.png` });
    await p.setViewportSize({ width: 390, height: 844 }); await wait(400);
  }
  const keep = await flat(); await inMenu('#btn-routes'); await tap('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 60000 }); ok(await flat() === keep && (await p.locator('#pace output').textContent()) === `${keep}km/h`, `노선을 다시 열어도 ${keep}km/h 유지`);
}
// 고도 그림: 숫자와 점이 노선 높이와 맞고, 달리는 동안 다시 그리지 않는다
{
  await go(4300); await wait(600);
  const look = () => p.evaluate(() => { const g = window.__gukto, r = (q) => document.querySelector(q).getBoundingClientRect(), me = r('#course .me'), rail = r('#course .rail'), at = (me.left + me.width / 2 - rail.left) / rail.width * g.route.length; return { s: g.me.s, at, ele: document.querySelector('#ele').textContent, y: g.route.at(g.me.s).y, ground: g.me.y, on: Math.abs(me.bottom - me.height / 2 - (r('#course .plot').bottom - parseFloat(document.querySelector('#course .me').style.bottom) / 100 * r('#course .plot').height)) }; });
  await p.evaluate(() => { window.__drawn = 0; new MutationObserver((m) => { window.__drawn += m.length; }).observe(document.querySelector('#course .all'), { childList: true, subtree: true, attributes: true }); });
  const e0 = await look(); await wait(2500); const e1 = await look(), n = await p.evaluate(() => window.__drawn);
  ok([e0, e1].every((e) => Math.abs(e.at - e.s) < 25 && Math.abs(Number(/(-?\d+)m/.exec(e.ele)[1]) - e.y) < 0.8 && Math.abs(e.ground - e.y) < 0.6 && e.on < 1.5) && e1.at > e0.at + 5, `고도 그림: ${e1.s.toFixed(0)}m 에서 ${e1.ele} (노선 ${e1.y.toFixed(1)}m), 표시 자리 ${e1.at.toFixed(0)}m`);
  ok(n === 0, `달리는 동안 그림을 다시 그린 횟수 ${n}`); await p.evaluate(() => { const g = window.__gukto; g.ride.setAuto(g.me, false); });
}
// 인증센터 신호. 전에 오토바이를 골라 둔 브라우저도 자전거로 시작한다
{
  const now = () => p.evaluate(() => { const { ride } = window.__gukto; return { flat: ride.flatKmh, eta: ride.eta(1000, 6000) }; }), b0 = await now();
  await p.evaluate(() => { const g = window.__gukto; g.ride.setAuto(g.me, false); window.__got = []; addEventListener('cert-arrive', (e) => window.__got.push(e.detail)); });
  await go(4150); await wait(600); await go(4300); /* 앞에서 이 센터에 닿은 적이 있어, 멀어졌다가 다시 다가간다 */ await p.waitForFunction(() => window.__got.length > 0, null, { timeout: 60000 }); await wait(3000);
  const got = await p.evaluate(() => window.__got), g0 = got[0] ?? {}; ok(got.length === 1 && g0.name.includes('밝은광장') && g0.id && g0.route && g0.s > 4000, `인증센터 신호 ${got.length}번 ${JSON.stringify(g0)}`);
  await p.evaluate(() => { localStorage.setItem('gukto-vehicle', 'moto'); localStorage.setItem('gukto-ride-kmh-moto', '120'); });
  await p.goto(`${p.url()}${p.url().includes('?') ? '&' : '?'}vehicle=moto`); await p.waitForSelector('#start:enabled', { timeout: 40000 }); ok(!(await p.locator('body').textContent()).includes('오토바이'), '화면 어디에도 오토바이가 없음');
  await tap('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 }); await wait(500); const b1 = await now(); ok(b1.flat === b0.flat && Math.abs(b1.eta - b0.eta) < 0.01, `오토바이가 적힌 주소와 기억으로 들어와도 자전거 ${b1.flat}km/h`);
}
if (!mobile) { await inMenu('#t-reset'); await wait(200); ok((await trip()).dist < 1, '기록 초기화'); }
// 종주 계획
await inMenu('#menu .open-plan'); await p.waitForSelector('.p-days .day'); await wait(200);
ok(await p.evaluate(() => [...document.querySelectorAll('#planner details')].every((d) => !d.open)), `계획 첫 화면: ${(await p.locator('.p-sum').innerText()).replace(/\s+/g, ' ')}, 나머지는 접힘`);
await p.screenshot({ path: `${out}/${mode}-plan.png` });
const nd = await p.locator('.p-days > .day').count(); ok(nd >= 3, `전체 노선 계획 ${nd}일`);
for (const k of ['cond', 'more']) await tap(`.p-${k} > summary`);
await p.selectOption('#planner [name=from]', { label: '수안보온천 (230km)' }); await p.selectOption('#planner [name=to]', { label: '이화령휴게소 (248km)' }); await p.fill('#planner [name=kmh]', '20'); await p.fill('#planner [name=depart]', '09:00');
const sum = await p.locator('.p-simple').textContent(); ok(sum.includes('17.6km') && sum.includes('나누면 53분'), `수안보→이화령 17.6km, 단순 계산 53분: ${sum.replace(/\s+/g, ' ').slice(0, 90)}`);
ok((await p.locator('.p-climbs').textContent()).includes('이화령'), '오르막 표에 이화령');
await p.fill('#planner [name=date]', '2026-12-26'); await p.fill('#planner [name=depart]', '16:30'); ok((await p.locator('.p-days').innerText()).includes('해 진 뒤 도착'), '해 진 뒤 도착 경고');
await tap('.p-swap'); ok((await p.locator('.day .route').last().innerText()).startsWith('수안보'), '출발지와 도착지 바꾸기');
await p.locator('.day > summary').first().click(); { const t = await p.locator('#planner').textContent(); ok((await p.locator('.day .nums').first().innerText()).includes('km') && !/편의점|급수대|화장실|자전거점|숙소/.test(t), '하루 펼치기: 거리가 보이고 편의시설과 숙소는 없음'); } // 시설 목록은 두지 않는다
const pr = await p.locator('.p-profile svg').boundingBox(); await p.locator('.p-profile svg').scrollIntoViewIfNeeded(); const pb = await p.locator('.p-profile svg').boundingBox();
if (pr) { if (mobile) await p.touchscreen.tap(pb.x + pb.width / 2, pb.y + 120); else await p.mouse.move(pb.x + pb.width / 2, pb.y + 120); if (!mobile) ok((await p.locator('.p-read').innerText()).includes('해발'), '단면도 가리키기'); }
ok(await p.evaluate(() => document.querySelector('#planner').scrollWidth <= innerWidth), '계획 화면 가로 넘침 없음');
await p.screenshot({ path: `${out}/${mode}-plan-open.png` });
await tap('.p-top .p-close'); ok(await p.locator('#planner').isHidden(), '계획 닫기');
await inMenu('#menu .open-credit'); await wait(200);
await p.screenshot({ path: `${out}/${mode}-credit.png` });
ok((await p.locator('#dlg-credit').textContent()).includes('ODbL'), '자료 출처 표시');
ok((await p.locator('#photo-credit li').count()) === 7 && (await p.locator('#sat').textContent()).includes('Copernicus'), '사진 7장과 위성 영상 출처 표시');
await tap('#dlg-credit form button');
const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); ok(!over, '가로 넘침 없음');
ok(!external.length, `외부 요청 ${external.length}건`);
ok(!problems.length, `콘솔 오류·경고 ${problems.length}건 ${problems.slice(0, 3).join(' | ')}`);
await b.close();
process.exit(bad ? 1 : 0);
