// 노선마다 첫 화면을 띄우고 콘솔 오류와 셰이더 오류를 센다. 셰이더 문법 오류는 타입 검사와 빌드로 드러나지 않는다
// URL=http://... node scripts/check-console.mjs [노선…]
import { chromium } from 'playwright-core';
const all = ['ara', 'hangang', 'namhangang', 'bukhangang', 'saejae', 'nakdong-hagudduk'], list = process.argv.slice(2), url = process.env.URL ?? 'http://localhost:4173/';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const r of list.length ? list : all) {
  const p = await b.newPage(), seen = []; p.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); seen.push((t.match(/ERROR:[^\n]*/g) ?? [t.slice(0, 300)]).slice(0, 4).join(' / ')); } }); p.on('pageerror', (e) => seen.push(String(e)));
  try { await p.goto(`${url}?route=${r}`); await p.waitForSelector('#start:enabled', { timeout: 90000 }); await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 });
    // 노선을 다섯 곳에서 본다. 토막마다 쓰는 재질이 다르다
    const L = await p.evaluate(() => window.__gukto.route.length); for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) { await p.evaluate(async (s) => { const g = window.__gukto; await g.jump(s); while (g.stage.waiting) await new Promise((q) => setTimeout(q, 50)); }, L * k); await p.waitForTimeout(700); }
  } catch (e) { seen.push(`멈춤: ${String(e).slice(0, 200)}`); }
  console.log(`${seen.length ? 'FAIL' : 'PASS'} ${r} 오류 ${seen.length}`); for (const t of [...new Set(seen)].slice(0, 5)) console.log(`  ${t}`); bad += seen.length; await p.close();
}
await b.close(); if (bad) process.exitCode = 1;
