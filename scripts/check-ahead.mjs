// 미리 짓기 점검: URL=http://localhost:4173 node scripts/check-ahead.mjs <desktop|mobile> [swap,mid,back,leak,smooth,save,fail]
// 고른 자리를 바꿔도 마지막 것으로 출발하는지, 버린 것이 남지 않는지, 짓는 동안 화면이 끊기지 않는지 본다.
import { chromium } from 'playwright-core';
const [mode = 'desktop', only] = process.argv.slice(2), touch = mode === 'mobile', url = process.env.URL ?? 'http://localhost:4173';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] }); let bad = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', `[${mode}]`, m); if (!c) bad++; };
const page = async (init) => {
  const ctx = await b.newContext(touch ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(), problems = [], asked = []; p.setDefaultTimeout(90000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text())); p.on('pageerror', (e) => problems.push(String(e))); p.on('request', (r) => asked.push(r.url()));
  if (init) await p.addInitScript(init); await p.goto(url); await p.waitForSelector('.m-routes [data-id]');
  const pick = async (r) => { if (touch && await p.locator('.m-detail #start').isVisible()) { const back = p.locator('.m-back'); if (await back.isVisible()) await back.click(); } await p.evaluate((r) => document.querySelector(`.m-routes [data-id="${r}"]`).click(), r); };
  const start = async () => { await p.waitForSelector('#start:enabled'); const t = Date.now(); await p.evaluate(() => document.querySelector('#start').click()); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden && document.querySelector('#load').hidden); return Date.now() - t; };
  return { p, ctx, problems, asked, pick, start };
};
const heap = async (p) => { const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.collectGarbage'); await c.send('HeapProfiler.collectGarbage'); const { usedSize } = await c.send('Runtime.getHeapUsage'), { backingStorageSize = 0 } = await c.send('Runtime.getHeapUsage'); return Math.round((usedSize + backingStorageSize) / 1e6); };
const memory = (p) => p.evaluate(() => { const m = window.__gukto.renderer.info.memory; return { g: m.geometries, t: m.textures }; });
const cases = {
  async swap() { // 앞의 것을 짓는 도중에 바꿔 가며 마지막 것으로 출발
    const { p, ctx, problems, pick, start } = await page(); for (const [r, wait] of [['ara', 900], ['namhangang', 2500], ['saejae', 300], ['ara', 1500], ['hangang', 600]]) { await pick(r); await p.waitForTimeout(wait); }
    const ms = await start(), at = await p.evaluate(() => window.__gukto.me.sectionId); ok(at === 'hangang', `자리를 다섯 번 바꾸고 시작: ${at}, ${ms}ms`); ok(!problems.length, `콘솔 ${problems.join(' | ') || '0'}`); await ctx.close(); },
  async mid() { // 미리 짓는 도중에 시작을 누른다. 짓던 것을 이어 받아 출발해야 한다
    for (const [r, wait] of [['bukhangang', 0], ['namhangang', 700], ['saejae', 1600]]) { const { p, ctx, problems, pick, start } = await page(); await pick(r); await p.waitForTimeout(wait); const ms = await start(), at = await p.evaluate(() => window.__gukto.me.sectionId); await p.waitForTimeout(1500); ok(at === r && !problems.length, `${r} 고르고 ${wait}ms 뒤 시작: ${at}, ${ms}ms, 콘솔 ${problems.join(' | ') || '0'}`); await ctx.close(); } },
  async back() { // 달리다가 메뉴로 돌아가 다시 시작하기를 되풀이. 같은 노선에 돌아왔을 때 메모리와 그림 자원이 늘지 않아야 한다
    const { p, ctx, problems, pick, start } = await page(), seen = []; for (let n = 0; n < 3; n++) for (const r of ['ara', 'namhangang', 'bukhangang']) { await pick(r); await p.waitForTimeout(1200); await start(); await p.waitForTimeout(2500); const at = await p.evaluate(() => window.__gukto.me.sectionId); if (at !== r) ok(false, `${r} 를 골랐는데 ${at}`); if (r === 'ara') { /* 다 지은 뒤에 센다(leak 과 같다) */ await p.waitForFunction(() => !window.__gukto.stage.win); await p.waitForTimeout(3000); } if (r === 'ara') seen.push({ ...(await memory(p)), mb: await heap(p) }); await p.evaluate(() => history.back()); await p.waitForFunction(() => !document.querySelector('#home').hidden && !window.__gukto); await p.waitForTimeout(400); }
    const [, a, z] = seen; ok(Math.abs(z.g - a.g) <= 8 && Math.abs(z.t - a.t) <= 4 && z.mb < a.mb * 1.05 + 10, `메뉴로 돌아갔다가 아홉 번 시작, 아라의 자원 ${seen.map((q) => `${q.g}/${q.t}/${q.mb}MB`).join(' → ')}`); ok(!problems.length, `콘솔 ${problems.join(' | ') || '0'}`); await ctx.close(); },
  async leak() { // 여러 번 바꾼 뒤 출발한 것과 곧바로 출발한 것의 그림 자원과 메모리가 같아야 한다
    const run = async (n) => { const { p, ctx, pick, start } = await page(); for (let i = 0; i < n; i++) { await pick(['namhangang', 'saejae', 'hangang'][i % 3]); await p.waitForTimeout(2500); } await pick('ara'); await p.waitForTimeout(3000); await start(); await p.waitForFunction(() => !window.__gukto.stage.win); /* 출발점 둘레만 지은 조각을 전부 지은 조각으로 바꾼 뒤에 센다 */ await p.waitForTimeout(6000); const q = { ...(await memory(p)), mb: await heap(p) }; await ctx.close(); return q; };
    const [a, z] = [await run(0), await run(6)]; ok(Math.abs(z.g - a.g) <= 8 && Math.abs(z.t - a.t) <= 4, `그림 자원 ${a.g}/${a.t} → ${z.g}/${z.t}`); ok(z.mb < a.mb * 1.15 + 20, `메모리 ${a.mb} → ${z.mb}MB`); },
  async smooth() { // 짓는 동안 화면 간격과 누르기 응답
    const { p, ctx, pick } = await page(); await pick('namhangang'); await p.waitForSelector('#start:enabled');
    const f = await p.evaluate(() => new Promise((done) => { const T = [], t0 = performance.now(); let z = t0; const step = (t) => { T.push(t - z); z = t; document.querySelector('.m-detail').parentElement.scrollTop = ((t - t0) / 4) % 400; if (t - t0 < 6000) requestAnimationFrame(step); else done(T.slice(1)); }; requestAnimationFrame(step); }));
    const s = [...f].sort((a, b) => a - b), over = f.filter((x) => x > 100).length; ok(s.at(-1) < 260 && over <= 5, `짓는 6초 동안 화면 간격 가운데 ${s[s.length >> 1].toFixed(0)}ms, 95% ${s[Math.floor(s.length * 0.95)].toFixed(0)}ms, 가장 긴 ${s.at(-1).toFixed(0)}ms, 0.1초 넘은 ${over}번`); await ctx.close(); },
  async save() { // 자료 절약이면 미리 받지 않는다
    const { p, ctx, asked, pick, start } = await page(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } })); await pick('ara'); await p.waitForTimeout(2500); const n = asked.filter((u) => /\/models\/|\/tex\/|terrain\.bin|ride-/.test(u)).length; ok(!n, `자료 절약: 미리 받은 파일 ${n}`); ok((await start()) > 0, '자료 절약: 눌러서 출발'); await ctx.close(); },
  async fail() { // 미리 받다 실패해도 조용하고, 누르면 다시 받는다
    const { p, ctx, pick, start } = await page(); await p.route('**/data/ara/**/terrain.bin*', (r) => r.abort()); await pick('ara'); await p.waitForTimeout(2500); ok(await p.locator('#load').isHidden(), '미리 받기 실패는 알리지 않음'); await p.unroute('**/data/ara/**/terrain.bin*'); ok((await start()) > 0, '누르면 다시 받아 출발'); await ctx.close(); },
};
for (const [k, f] of Object.entries(cases)) if (!only || only.split(',').includes(k)) try { await f(); } catch (e) { ok(false, `${k}: ${String(e).slice(0, 300)}`); }
await b.close(); process.exit(bad ? 1 : 0);
