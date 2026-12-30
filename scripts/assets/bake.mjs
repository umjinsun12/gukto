// 잎·풀 카드 그림 굽기: node scripts/assets/bake.mjs <작업 폴더>  (작업 폴더/src 에 원본 PNG, 결과는 작업 폴더/out/*.rgba)
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const here = dirname(fileURLToPath(import.meta.url)), work = process.argv[2], only = process.argv[3]?.split(',');
const srv = createServer(async (q, r) => {
  const u = normalize(decodeURIComponent(q.url.split('?')[0]));
  const f = u.startsWith('/three/') ? join(here, '../../node_modules/three/build', u.slice(7)) : u.startsWith('/src/') ? join(work, u) : join(here, 'bake.html');
  try { r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html'); r.end(await readFile(f)); } catch { r.statusCode = 404; r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await b.newPage();
p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log(String(e)));
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
await p.waitForFunction('window.ready', null, { timeout: 15000 });
for (const n of only ?? await p.evaluate('Object.keys(TILES)')) await writeFile(join(work, 'out', n + '.rgba'), Buffer.from(await p.evaluate((x) => window.bake(x), n), 'base64'));
await b.close(); srv.close();
