// 같이 달리는 사람의 가벼운 모형(public/models/peer.bin)을 만든다: node scripts/assets/bake_peer.mjs
import { chromium } from 'playwright-core'; import { createServer } from 'vite'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const cacheDir = mkdtempSync(join(tmpdir(), 'peer-')), v = await createServer({ configFile: false, base: '/', cacheDir, server: { port: Number(process.env.PORT ?? 4181), fs: { strict: false } }, logLevel: 'warn' }); await v.listen();
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage(); p.on('pageerror', (e) => console.log(String(e))); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
try { await p.goto(`${v.resolvedUrls.local[0]}licenses/rocketbox-MIT.txt`); const run = () => p.evaluate(() => import('/scripts/assets/bake-peer.ts').then((m) => m.bake())); const r = await run().catch(async () => { await p.waitForTimeout(3000); return run(); }); writeFileSync('public/models/peer.bin', Buffer.from(r.data, 'base64')); console.log(r.info); }
finally { await b.close(); await v.close(); rmSync(cacheDir, { recursive: true }); }
