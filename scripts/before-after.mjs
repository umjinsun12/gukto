// 같은 자리, 같은 시점의 화면을 찍고 첫 로딩 용량을 잰다: node scripts/before-after.mjs <출력폴더> [mobile]
import { chromium } from 'playwright-core';
const [out, mode] = process.argv.slice(2), mobile = mode === 'mobile';
const SPOTS = [['neungnae', 537, 0.9], ['paldang', 2500, 0], ['balgeun', 4310, 0.35], ['bridge', 4460, 0], ['yangsuri', 5190, 0], ['forest', 1500, 0]];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
const size = {}; let total = 0;
const cdp = await p.context().newCDPSession(p); await cdp.send('Network.enable');
const url = new Map();
cdp.on('Network.responseReceived', (e) => url.set(e.requestId, e.response.url));
cdp.on('Network.loadingFinished', (e) => { const u = url.get(e.requestId) ?? '', k = (/\.(\w+)(\?|$)/.exec(u.replace(/^https?:\/\/[^/]+/, '')) ?? [, 'html'])[1]; size[k] = (size[k] ?? 0) + e.encodedDataLength; total += e.encodedDataLength; });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[console]', m.text().slice(0, 900)));
p.on('pageerror', (e) => console.log('[pageerror]', e.stack));
const t0 = Date.now();
await p.goto(process.env.URL ?? 'http://localhost:4180/?section=neungnae-yangsu'); await p.waitForSelector('#start:enabled', { timeout: 60000 });
console.log('출발 단추까지 ms', Date.now() - t0, '받은 KB', Math.round(total / 1024), JSON.stringify(Object.fromEntries(Object.entries(size).map(([k, v]) => [k, Math.round(v / 1024)]))));
await p.waitForTimeout(500); await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 }); await p.waitForTimeout(700);
await p.addStyleTag({ content: '#hud{opacity:0!important}' });
for (const [n, s, yaw] of SPOTS) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(n)) continue;
  await p.evaluate(([s, yaw]) => { const g = window.__gukto, q = g.route.offset(s, 0.8); Object.assign(g.me, { x: q.x, y: q.y, z: q.z, s, speed: 0, heading: Math.atan2(q.tx, q.tz) + yaw }); }, [s, yaw]);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${n}.png` });
  console.log(n, JSON.stringify(await p.evaluate(() => { const s = window.__gukto.stats; return { fps: +s.fps.toFixed(1), calls: s.calls, tri: s.triangles, ratio: window.__gukto.ratio(), tier: window.__gukto.tier?.() }; })));
}
await b.close();
