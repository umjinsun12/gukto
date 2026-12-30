// 개발용 화면 점검: node scripts/shot.mjs <출력폴더> <desktop|mobile> [이름:s ...]
import { chromium } from 'playwright-core';
const [out, mode, ...spots] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(mode === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[console]', m.type(), m.text().slice(0, 600)));
p.on('pageerror', (e) => console.log('[pageerror]', e.stack));
const t0 = Date.now();
await p.goto(process.env.URL ?? 'http://localhost:4180/?section=neungnae-yangsu');
await p.waitForSelector('#start:enabled', { timeout: 40000 });
console.log('load ms', Date.now() - t0);
console.log(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); }));
await p.waitForTimeout(1200);
await p.screenshot({ path: `${out}/${mode}-intro.png` });
await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 });
await p.waitForTimeout(700);
for (const x of spots) {
  const [name, s, yaw] = x.split(':');
  await p.evaluate(([s, yaw]) => { const g = window.__gukto, q = g.route.offset(+s, 0.8); Object.assign(g.me, { x: q.x, y: q.y, z: q.z, s: +s, speed: 3, heading: Math.atan2(q.tx, q.tz) + +(yaw ?? 0) }); }, [s, yaw]);
  await p.waitForTimeout(1700);
  await p.screenshot({ path: `${out}/${mode}-${name}.png` });
  console.log(name, JSON.stringify(await p.evaluate(() => ({ ...window.__gukto.stats, ratio: window.__gukto.ratio() }))));
}
await b.close();
