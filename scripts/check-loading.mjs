// 기다리는 막대 점검: URL=http://localhost:4173 node scripts/check-loading.mjs <desktop|mobile> <출력 폴더> [start,slow,fail,jump,next]
// 막대가 0.2초 안에 나오는지, 뒤로 가거나 오래 멈추지 않는지, 받기에 실패하면 까닭과 다시 시도가 나오는지 본다.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [mode = 'desktop', out = '/tmp/check-loading', only] = process.argv.slice(2), touch = mode === 'mobile', url = process.env.URL ?? 'http://localhost:4173'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); let bad = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; };
const page = async (route, block) => { // block: 시작 화면이 미리 받으므로, 막을 파일은 열기 전에 막는다
  const ctx = await b.newContext(touch ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(), problems = []; p.setDefaultTimeout(90000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text())); p.on('pageerror', (e) => problems.push(String(e)));
  // 막대의 값이 바뀔 때마다 때를 적는다
  await p.addInitScript(() => { const L = (window.__bar = []); addEventListener('click', (e) => { if (e.target.closest?.('#start')) L.push({ t: performance.now(), click: true }); }, true);
    document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const r = document.querySelector('#load'); if (!r) return; const q = r.hidden ? null : { n: +r.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), text: r.querySelector('[role=status]').textContent }, z = L.at(-1); if (JSON.stringify(q) !== JSON.stringify(z?.q ?? null) || (z?.click && q)) L.push({ t: performance.now(), q }); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })); });
  if (block) await p.route(block, (r) => r.abort()); await p.goto(`${url}/?route=${route}`); await p.waitForSelector('#start:enabled'); await p.waitForTimeout(400); return { p, ctx, problems, go: () => (touch ? p.tap('#start') : p.click('#start')), riding: () => p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden && document.querySelector('#load').hidden) };
};
const read = async (p, what, from = 0) => {
  const L = (await p.evaluate(() => window.__bar)).slice(from), c = L.find((q) => q.click), S = L.filter((q) => q.q), end = L.filter((q) => !q.q && !q.click).at(-1), first = S[0]; if (c) ok(first.t - c.t < 200, `${what}: 누르고 ${Math.round(first.t - c.t)}ms 뒤 막대`);
  let still = 0, at = 0, back = 0; S.forEach((q, i) => { const n = S[i + 1] ?? end; if (n && n.t - q.t > still) { still = n.t - q.t; at = q.q.n; } if (S[i + 1] && S[i + 1].q.n < q.q.n) back++; });
  ok(!back, `${what}: 뒤로 가지 않음`); ok(still < 1500, `${what}: 가장 오래 멈춘 때 ${Math.round(still)}ms (${at}%)`); const last = S.at(-1).q.n; if (what !== '이어 달리기') ok(first.q.n < 95, `${what}: ${first.q.n}%에서 시작`); /* 다음 노선은 미리 지어 두어 거의 다 찬 채로 시작할 수 있다 */ ok(last >= 90, `${what}: ${S.length}번 바뀌고 ${last}%에서 열림, 모두 ${Math.round(end.t - (c ?? first).t)}ms`);
  console.log('   ', [...new Set(S.map((q) => q.q.text))].map((t) => `${t} ${S.find((q) => q.q.text === t).q.n}% ${Math.round(S.find((q) => q.q.text === t).t - (c ?? first).t)}ms`).join(' → '));
};
const cases = {
  async start() { for (const r of (process.env.ROUTES ?? 'ara,hangang,namhangang,saejae,bukhangang,nakdong-hagudduk').split(',')) { const { p, ctx, problems, go, riding } = await page(r); await go(); if (r === 'namhangang') { await p.waitForFunction(() => +document.querySelector('#load [role=progressbar]').getAttribute('aria-valuenow') > 45); await p.screenshot({ path: `${out}/${mode}-start.png` }); } await riding(); await read(p, r); ok(!problems.length, `${r}: 콘솔 ${problems.join(' | ') || '0'}`); await ctx.close(); } },
  // 받는 속도가 느릴 때(초속 6MB)도 막대가 멈춘 듯 보이지 않아야 한다
  async slow() { const { p, ctx, go, riding } = await page('ara'), c = await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 6e6, uploadThroughput: 1e6 }); await go(); await riding(); await read(p, '느린 통신 ara'); await ctx.close(); },
  async fail() {
    for (const [glob, want] of [['**/data/ara/**/terrain.bin*', /길과 땅/], ['**/models/trees.bin*', /모형/], ['**/tex/grass.webp*', /그림/], ['**/assets/ride-*.js*', /코드/]]) {
      const { p, ctx, go, riding } = await page('ara', glob); ok(await p.locator('#load').isHidden(), `${glob}: 미리 받기 실패는 알리지 않음`); await go(); await p.waitForSelector('#load.failed'); const why = await p.textContent('#load [role=status]'), acts = await p.locator('#load button').allTextContents(); ok(want.test(why) && acts[0] === '다시 시도', `${glob} → "${why}" [${acts}]`); if (/terrain/.test(glob)) await p.screenshot({ path: `${out}/${mode}-fail.png` });
      await p.unroute(glob); await (touch ? p.tap('#load button') : p.click('#load button')); try { await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 40000 }); ok(true, `${glob}: 다시 시도로 출발`); } catch { ok(false, `${glob}: 다시 시도해도 출발하지 못함`); } await ctx.close();
    }
  },
  async jump() { const { p, ctx, go, riding, problems } = await page('namhangang'); await go(); await riding(); const n = await p.evaluate(() => window.__bar.length); await p.keyboard.press('Digit6'); await p.waitForFunction((n) => window.__bar.slice(n).some((q) => q.q?.n > 40), n); await p.screenshot({ path: `${out}/${mode}-jump.png` }); await p.waitForFunction((n) => { const L = window.__bar.slice(n); return L.length > 2 && !L.at(-1).q; }, n); await read(p, '먼 지점', n); ok(!problems.length, `먼 지점: 콘솔 ${problems.join(' | ') || '0'}`);
    const s = await p.evaluate(() => window.__gukto.me.s); await p.route('**/data/namhangang/**', (r) => r.abort()); await p.keyboard.press('Digit1'); await p.waitForSelector('#load.failed'); ok(Math.abs(await p.evaluate(() => window.__gukto.me.s) - s) < 60, `먼 지점을 못 받으면 제자리: "${await p.textContent('#load [role=status]')}"`); await p.unroute('**/data/namhangang/**'); await p.click('#load button'); await p.waitForFunction((s) => Math.abs(window.__gukto.me.s - s) > 3000 && document.querySelector('#load').hidden, s); ok(true, '다시 시도로 옮겨 감'); await ctx.close(); },
  async next() { const { p, ctx, go, riding, problems } = await page('ara'); await go(); await riding(); const n = await p.evaluate(() => window.__bar.length); await p.evaluate(async () => { const g = window.__gukto; await g.jump(g.route.length - 40); }); await p.click('#btn-auto'); await p.waitForSelector('#next', { state: 'visible' }); await p.click('#next .go'); await p.waitForFunction(() => window.__gukto?.me.sectionId === 'hangang' && document.querySelector('#load').hidden); const shown = await p.evaluate((n) => window.__bar.slice(n).some((q) => q.q), n); if (shown) await read(p, '이어 달리기', n); else ok(true, '이어 달리기: 이미 다 지어 막대 없이 넘어감'); ok(!problems.length, `이어 달리기: 콘솔 ${problems.join(' | ') || '0'}`); await ctx.close(); },
};
for (const [k, f] of Object.entries(cases)) if (!only || only.split(',').includes(k)) try { await f(); } catch (e) { ok(false, `${k}: ${String(e).slice(0, 300)}`); }
await b.close(); process.exit(bad ? 1 : 0);
