// 인증센터까지 실제로 달려 도장이 찍히는지, 도착 알림과 겹치지 않는지 본다: URL=… node scripts/check-arrive.mjs <desktop|mobile|landscape> <출력 폴더> [ara|bukhangang|saejae|namhangang|nakdong-hagudduk|hangang]
import { chromium } from 'playwright-core';
const [mode, out, route = 'ara'] = process.argv.slice(2), touch = mode !== 'desktop', size = { desktop: [1440, 900], mobile: [390, 844], landscape: [844, 390] }[mode];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] }, ...(touch ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) })).newPage(), problems = []; let bad = 0;
p.on('pageerror', (e) => problems.push(String(e))); p.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; };
await p.addInitScript(() => { window.__got = []; addEventListener('cert-arrive', (e) => window.__got.push(e.detail)); });
await p.goto(`${process.env.URL ?? 'http://localhost:4173/'}?route=${route}`); await p.waitForSelector('#start:enabled'); if (touch) await p.tap('#start'); else await p.click('#start');
await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 }); await p.waitForTimeout(800);
// 센터 170m 앞으로 옮긴 뒤 자동 주행으로 달려서 닿는다. 서해갑문은 되돌아가는 방향, 한강갑문은 앞 방향. 이화령은 6% 오르막이라 자전거가 느려(초속 2m 남짓) 90m 앞에서 달린다
const list = route === 'ara' ? [['seohae', '아라서해갑문', 175, -1], ['hangang-gate', '아라한강갑문', 20290, 1]] : route === 'saejae' ? [['suanbo', '수안보온천', 27530, 1], ['ihwaryeong', '이화령휴게소', 45255, 1], ['buljeong', '문경불정역', 67050, 1], ['sangpunggyo', '상주상풍교', 97670, 1]] : route === 'nakdong-hagudduk' ? [['nakdonggang-estuary', '낙동강하굿둑', 2790, 1]] : route === 'namhangang' ? [['neungnae', '능내역', 6170, 1], ['balgeun', '밝은광장', 10150, 1], ['yangpyeong', '양평자전거쉼터', 29317, 1], ['ipobo', '이포보', 43947, 1], ['yeojubo', '여주보', 56950, 1], ['gangcheonbo', '강천보', 67287, 1], ['binaeseom', '비내섬', 97547, 1]] : route === 'hangang' ? [['yeouido', '여의도', 13070, 1], ['gwangnaru', '광나루자전거공원', 36540, 1]] : [['saeteo', '샛터삼거리', 14310, 1], ['gyeonggang', '경강교', 40440, 1], ['sinmae', '신매대교', 71230, 1]];
// 한강과 북한강과 새재는 첫 센터 옆에서 출발하므로 출발하자마자 도장이 찍힌다. 그 카드가 사라진 뒤에 달린다
const first = { bukhangang: ['balgeun', '밝은광장'], saejae: ['tangeumdae', '충주탄금대'], hangang: ['hangang-gate', '아라한강갑문'] }[route];
if (first) { await p.waitForFunction((id) => id in JSON.parse(localStorage.getItem('gukto-stamps-v1') ?? '{}'), first[0], { timeout: 15000 }); await p.waitForSelector('#stamped img', { state: 'detached' }); ok(true, first[1] + ': 출발 자리에서 도장 찍힘'); }
for (const [id, name, s, dir] of list) {
  await p.evaluate(() => { window.__got.length = 0; });
  await p.evaluate(async ([s, dir]) => { const g = window.__gukto; await g.jump(s); g.ride.setAuto(g.me, false); const q = g.route.at(g.me.s); g.me.heading = Math.atan2(q.tx * dir, q.tz * dir); }, [s, dir]);
  await p.waitForTimeout(700); await p.waitForFunction(() => !window.__gukto.stage.waiting, null, { timeout: 60000 });
  const s0 = await p.evaluate(() => { const g = window.__gukto; g.ride.setAuto(g.me, true); return g.me.s; });
  await p.waitForSelector('#stamped img', { timeout: 40000 }); const s1 = await p.evaluate(() => window.__gukto.me.s); await p.waitForTimeout(750); // 카드는 2초만 떠 있다. 바쁜 컴퓨터에서는 그림 찍기가 그보다 오래 걸려 카드가 사라지므로 겹침부터 잰다
  const hit = await p.evaluate(() => { const c = document.querySelector('#stamped > div').getBoundingClientRect(), t = document.querySelector('#toast'), o = [...document.querySelectorAll('#toast.on, #now, #corner, #stick, #drive, #course, #pace')].filter((e) => e.checkVisibility()).filter((e) => { const r = e.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).map((e) => e.id); return { o, toast: t.classList.contains('on') ? t.textContent : null }; });
  await p.screenshot({ path: `${out}/${mode}-${id}.png` });
  const got = await p.evaluate(() => window.__got); ok(got.length === 1 && got[0].id === id && Math.abs(s1 - s0) > 40, `${name}: ${Math.abs(s1 - s0).toFixed(0)}m 달려 도착, 신호 ${got.length}번, 도장 찍힘`);
  ok(hit.toast && !hit.o.length, `도착 알림 "${hit.toast}" 와 도장 카드가 겹치지 않음: ${hit.o.join(', ') || '없음'}`); await p.waitForSelector('#stamped img', { state: 'detached' });
}
const saved = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gukto-stamps-v1') ?? '{}'))); ok(list.every(([i]) => saved.includes(i)), `수첩에 남은 도장 ${saved}`);
ok(!problems.length, `콘솔 문제 ${problems.join(' | ') || '없음'}`); await b.close(); process.exit(bad ? 1 : 0);
