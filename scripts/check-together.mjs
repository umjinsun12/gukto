// 같이 달리기 점검: 두 창을 띄워 서로 보이는지 본다. 서버와 정적 서버를 스스로 띄우고, 끝에 서버를 죽여 혼자 달리기가 그대로인지도 본다
//   VITE_TOGETHER_URL=/together 로 빌드한 폴더를 준다: PORT=4181 node scripts/check-together.mjs <desktop|mobile> <출력 폴더> <dist> [노선]
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [mode = 'desktop', out = '/tmp/check-together', dist = 'dist', id = 'ara'] = process.argv.slice(2), touch = mode === 'mobile', port = Number(process.env.PORT ?? 4181), url = `http://localhost:${port}`, data = mkdtempSync(join(tmpdir(), 'together-')); mkdirSync(out, { recursive: true });
const env = { ...process.env, TOGETHER_PORT: String(port + 10), TOGETHER_DATA: data }, run = (...a) => spawn(process.execPath, a, { env, stdio: ['ignore', 'pipe', 'inherit'] }), up = (c) => new Promise((r) => c.stdout.once('data', r));
const server = run('server/main.mjs'), web = run('server/local.mjs', String(port), dist); process.on('exit', () => { server.kill('SIGKILL'); web.kill(); rmSync(data, { recursive: true, force: true }); }); await Promise.all([up(server), up(web)]);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), problems = []; let bad = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; };
const open = async (who, name) => {
  const ctx = await b.newContext(touch ? { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); p.setDefaultTimeout(25000); p.socks = 0; p.sent = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${who}: ${m.text()}`)); p.on('pageerror', (e) => problems.push(`${who}: ${e}`)); p.on('websocket', (w) => { p.socks++; w.on('framesent', (f) => p.sent.push(f.payload)); });
  p.press_ = (q) => (touch ? p.tap(q) : p.click(q)); p.shot = (n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
  await p.goto(`${url}/?route=${id}`); await p.waitForSelector('#start:enabled'); await p.press_('#start'); await p.waitForFunction(() => window.__gukto?.stats.fps > 0); await p.waitForSelector('#together:not([hidden]) .tg-name input'); return p;
};
const people = (p) => p.evaluate(() => [...document.querySelectorAll('.tg-people li')].map((l) => l.textContent)), logs = (p) => p.evaluate(() => [...document.querySelectorAll('.tg-log li')].map((l) => [l.querySelector('b, .tg-who').textContent, l.querySelector('small').textContent, l.querySelector('p').textContent]));
const say = async (p, text) => { await p.fill('.tg-run form input', text); await p.press('.tg-run form input', 'Enter'); };
const box = (p, q) => p.evaluate((q) => { const e = document.querySelector(q), r = e?.getBoundingClientRect(); return !r || !r.width || getComputedStyle(e).visibility === 'hidden' ? null : [r.left, r.top, r.right, r.bottom]; }, q), hits = (a, b) => !!a && !!b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
const clear = async (p, when) => { const me = await box(p, '#together'); for (const q of ['#drive', '#stick', '#now', '#corner', '#course']) if (hits(me, await box(p, q))) ok(false, `${when}: 창이 ${q} 와 겹침`); ok(!!me && me[0] >= 0 && me[1] >= 0, `${when}: 창 자리 ${me?.map(Math.round)}`); };

// 처음 알림은 고르지 않고 달리면 스스로 접히고, 다시 열어도 스스로 뜨지 않는다
{ const Z = await open('다'); await Z.evaluate(() => { const g = window.__gukto; g.ride.setAuto(g.me, true); }); await Z.waitForFunction(() => document.querySelector('#together').hidden); await Z.reload(); await Z.waitForSelector('#start:enabled'); await Z.press_('#start'); await Z.waitForSelector('#btn-together:not([hidden])'); await Z.waitForTimeout(800); ok(await Z.evaluate(() => document.querySelector('#together').hidden) && Z.socks === 0, '고르지 않고 달리면 알림이 접히고 다시 뜨지 않음'); await Z.press_('#btn-together'); ok(await Z.isVisible('.tg-first .tg-go'), '단추로는 다시 열림'); await Z.context().close(); }
const A = await open('가', '초록바람'); await A.waitForTimeout(700); await A.shot('1-처음'); await clear(A, '처음 알림'); ok(A.socks === 0, '고르기 전에는 잇지 않음'); ok((await A.innerText('.tg-say')).includes('별명과 달리는 자리가 다른 사람에게 보입니다'), '알림 글');
await A.fill('.tg-name input', '초록바람'); await A.press_('.tg-first .tg-go'); await A.waitForFunction(() => document.querySelector('#btn-together .tg-n').textContent === '1명'); ok((await A.innerText('.tg-none')).includes('다른 사람이 없습니다'), '혼자일 때 가짜 사람이 없음');
const B = await open('나'); await B.fill('.tg-name input', '물빛 수달'); await B.press_('.tg-first .tg-go');
await A.waitForFunction(() => document.querySelectorAll('.tg-people li').length === 1); await B.waitForFunction(() => document.querySelectorAll('.tg-people li').length === 1); ok(true, `목록: ${await people(A)} / ${await people(B)}`);
// 나를 10m 앞에 세우고 둘 다 자동 주행
await B.evaluate(() => { const g = window.__gukto; g.ride.teleport(g.me, g.me.s + 11); }); for (const p of [A, B]) await p.evaluate(() => { const g = window.__gukto; g.ride.setAuto(g.me, true); });
await A.waitForTimeout(6000); const near = async () => { const [x, y] = await Promise.all([A, B].map((p) => p.evaluate(() => window.__gukto.me.s))), t = await A.evaluate(() => document.querySelector('.tg-people span').textContent); return [y - x, t]; }; const [gap, seen] = await near(); ok(Math.abs(parseInt(seen.replace(/\D/g, '') || '0') * (seen.startsWith('뒤') ? -1 : 1) - gap) <= 8, `실제 차이 ${gap.toFixed(1)}m, 화면에 ${seen}`);
await say(A, '안녕하세요, 저는 방금 출발했어요'); await B.waitForFunction(() => document.querySelectorAll('.tg-log li').length === 1); await say(B, '반갑습니다. 갑문까지 같이 가요'); await A.waitForFunction(() => document.querySelectorAll('.tg-log li').length === 2); await A.waitForTimeout(1500);
await say(A, '좋아요 <b>천천히</b> 갈게요'); await B.waitForFunction(() => document.querySelectorAll('.tg-log li').length === 3); ok((await logs(B))[2][2] === '좋아요 <b>천천히</b> 갈게요', `글자로만 넣음, 말한 사람의 노선 ${(await logs(B))[2][1]}`);
const s0 = await A.evaluate(() => { document.querySelector('.tg-run form input').focus(); return window.__gukto.me.auto; }); await A.keyboard.type('wasd e [ ] 1'); ok(s0 && await A.evaluate(() => window.__gukto.me.auto && window.__gukto.ride.timeScale === 1), '글을 쓰는 동안 조작 키가 먹지 않음'); await A.fill('.tg-run form input', '');
// 자판이 올라온 것처럼 보이는 높이를 줄인다(크롬과 사파리의 기본 동작). 자판 자리는 회색 네모로만 나타낸다
const keys = (h) => A.evaluate((h) => { const v = window.visualViewport; if (h) Object.defineProperty(v, 'height', { value: innerHeight - h, configurable: true }); else delete v.height; v.dispatchEvent(new Event('resize')); document.querySelector('#fake-keys')?.remove(); if (h) { const k = document.createElement('div'); k.id = 'fake-keys'; k.textContent = '휴대전화 자판 자리(시험용 표시)'; k.style.cssText = `position:fixed;inset:auto 0 0;height:${h}px;background:#c9cdd2;color:#555;z-index:9;display:grid;place-items:center;font-size:14px`; document.body.append(k); } }, h);
if (touch) await keys(320); await A.waitForTimeout(600); await A.shot('2-쓰는중'); await clear(A, '글 쓰는 중'); if (touch) { const me = await box(A, '#together'); ok(me[3] <= 780 - 320, '자판 위에 다 보임'); await keys(0); } await A.evaluate(() => document.activeElement.blur()); await A.waitForTimeout(300); await A.shot('3-채팅-뒷사람'); await B.evaluate(() => document.activeElement.blur()); await B.shot('3-채팅-앞사람'); await clear(A, '채팅');
await A.press_('.tg-close'); await A.waitForTimeout(500); await A.shot('4-접음-뒷사람'); const tag = await A.evaluate(() => [...document.querySelectorAll('#tg-tags div')].filter((e) => +e.style.opacity > 0.5).map((e) => e.textContent)); ok(tag.includes('물빛 수달'), `길 위의 별명 ${tag}`);
await say(B, '저 앞에 있어요'); await A.waitForSelector('#btn-together.new'); ok((await A.innerText('.tg-new')) === '1', '접어 두었을 때 안 읽은 수 1');
const tris = await A.evaluate(() => window.__gukto.stats.triangles); ok(tris < 2.85e6, `삼각형 ${tris}`);
// 숨기기
await A.press_('#btn-together'); await A.press_('.tg-people button'); await A.shot('5-숨기기'); await A.press_('.tg-ask .tg-go'); await A.waitForTimeout(400); ok((await people(A)).length === 0 && (await logs(A)).every((l) => l[0] === '초록바람') && !(await A.evaluate(() => document.querySelector('#tg-tags').childElementCount)), '숨긴 사람은 목록, 글, 길에서 사라짐');
await A.press_('.tg-gear'); await A.shot('6-설정'); await clear(A, '설정'); await A.evaluate(() => [...document.querySelectorAll('.tg-set button')].at(-1).click()); await A.press_('.tg-gear'); ok((await people(A)).length >= 0 && (await logs(A)).length === 4, '다시 보기');
// 시작 화면의 사람 수
const C = await (await b.newContext(touch ? { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } })).newPage(); await C.goto(url); await C.waitForSelector('.m-live'); ok((await C.innerText('.m-live')) === '2명 달리는 중', '시작 화면의 사람 수'); await C.screenshot({ path: `${out}/${mode}-7-시작화면.png` }); await C.close();
// 혼자 달리기
await A.press_('.tg-gear'); await A.evaluate(() => [...document.querySelectorAll('.tg-set > .tg-plain')][0].click()); await B.waitForFunction(() => document.querySelectorAll('.tg-people li').length === 0); const n = A.sent.length; await A.waitForTimeout(3500); ok(A.sent.length === n && (await A.innerText('#btn-together')) === '같이 달리기·채팅', '혼자 달리면 아무것도 보내지 않음');
const at = B.sent.map((x) => JSON.parse(x)); ok(at.every((m) => m.t !== 'at' || Object.keys(m).sort().join() === 'd,r,s,t,v'), `보낸 것: ${JSON.stringify(at.find((m) => m.t === 'at'))}`);
// 서버가 갑자기 죽어도 달리기는 그대로이고, 다시 이으려 할 때 콘솔 오류가 나지 않는다
server.kill('SIGKILL'); await B.waitForFunction(() => document.querySelector('#btn-together .tg-n').textContent === '잇는 중'); const q0 = await B.evaluate(() => window.__gukto.me.s); await B.waitForTimeout(9000); ok(await B.evaluate((q) => window.__gukto.me.s > q + 20 && document.querySelector('#tg-tags').childElementCount === 0, q0), '서버가 죽어도 달리기는 이어짐'); await B.shot('8-서버없음');
ok(!problems.length, `콘솔 오류 ${problems.length} ${problems.slice(0, 3)}`); await b.close(); process.exit(bad ? 1 : 0);
