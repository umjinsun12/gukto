// 현장 사진과 같은 자리, 같은 화각에서 3D 화면을 찍는다: node scripts/compare.mjs <출력폴더>
// 07 다리 사진은 사진에 적힌 좌표를 썼고, 나머지는 사진 속 원근으로 어림한 자리다.
import { chromium } from 'playwright-core';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 958 }, deviceScaleFactor: 1 })).newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[console]', m.text().slice(0, 400)));
p.on('pageerror', (e) => console.log('[pageerror]', e.message));
await p.goto(process.env.URL ?? 'http://localhost:4180/?section=neungnae-yangsu');
await p.waitForSelector('#start:enabled', { timeout: 40000 });
await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 });
await p.addStyleTag({ content: '#hud,#intro{display:none!important}' });
// s, lateral: 카메라 자리. look: 바라보는 자리(s, lateral). up: 땅 위 높이, y: 해발(지정하면 우선)
const deg = (f, h) => (2 * Math.atan(h / 2 / f) * 180) / Math.PI;
const shots = [
  { n: 'bridges-2016', h: 640, s: 4471.6, lat: -25.8, look: [4900, -21], y: 27.4, pitch: 2.7, fov: deg(745, 640) },
  { n: 'neungnae-2005', h: 958, s: 566, lat: -50, look: [567, -23], up: 2.6, pitch: 1, fov: 42 },
  { n: 'yangsu-2009', h: 958, local: ['양수역', 5, 50], up: 1.7, pitch: 7, fov: 44 },
  { n: 'ungilsan-2009', h: 958, local: ['운길산역', 1, 36], up: 1.6, pitch: 7, fov: 44 },
  { n: 'sujongsa-2026', h: 853, geo: [37.5673, 127.2995], look: [5400, 600], y: 350, pitch: -3.5, fov: 48 },
];
for (const c of shots) {
  await p.setViewportSize({ width: 1280, height: c.h });
  await p.evaluate((c) => {
    const g = window.__gukto, r = g.route;
    let x, z, tx, tz;
    if (c.local) { const f = g.fronts[c.local[0]]; const at = (u, v) => [f.x + f.rx * u + f.nx * v, f.z + f.rz * u + f.nz * v]; [x, z] = at(c.local[1], c.local[2]); [tx, tz] = at(c.local[1], 0); }
    else {
      if (c.geo) { x = (c.geo[1] - 127.31) * 111320 * Math.cos((37.538 * Math.PI) / 180); z = -(c.geo[0] - 37.538) * 110988; }
      else { const o = r.offset(c.s, c.lat); x = o.x; z = o.z; }
      const o = r.offset(c.look[0], c.look[1]); tx = o.x; tz = o.z;
    }
    const y = c.y ?? g.height(x, z) + c.up;
    const near = r.at(c.s ?? 5000); Object.assign(g.me, { x: near.x, y: near.y, z: near.z, s: c.s ?? 5000, speed: 0 });
    if (c.local) { const h = r.nearest(x, z, 800); if (h) { const q = r.at(h.s); const w = r.at(h.s - 90); Object.assign(g.me, { x: w.x, y: w.y, z: w.z, s: h.s - 90 }); } }
    g.probe.pose = { p: [x, y, z], yaw: Math.atan2(x - tx, z - tz), pitch: (c.pitch * Math.PI) / 180, fov: c.fov };
  }, c);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${c.n}.png` });
  console.log(c.n);
}
await b.close();
