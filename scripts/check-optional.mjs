// 위성 땅 그림이 없을 때 점검: node scripts/check-optional.mjs <빌드한 주소>
import { chromium } from 'playwright-core';
const url = process.argv[2], b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const bare = async () => {
  const p = await b.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/ground.*', (r) => r.abort()); await p.goto(url); await p.waitForSelector('#start:enabled', { timeout: 40000 }); await p.click('#start'); await p.waitForTimeout(500);
  ok(!errs.length && (await p.textContent('#sat')) === '', '위성 영상 파일이 없어도 열림');
};
await bare();
await b.close(); process.exit(bad ? 1 : 0);
