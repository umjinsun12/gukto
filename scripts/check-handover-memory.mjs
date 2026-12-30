// 아라 ↔ 한강을 여러 번 이어 가며 메모리가 늘지 않는지 잰다: node scripts/check-handover-memory.mjs [왕복 수]
// 그래픽 메모리는 three 가 세는 형상과 그림의 수로, 자바스크립트 메모리는 쓰레기를 치운 뒤의 크기로 본다
import { chromium } from 'playwright-core';
const laps = Number(process.argv[2] ?? 4), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 960, height: 600 } })).newPage(), cdp = await p.context().newCDPSession(p); p.setDefaultTimeout(60000); let errs = 0;
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { errs++; console.log(m.text().slice(0, 300)); } }); p.on('pageerror', (e) => { errs++; console.log(String(e)); });
await p.goto(`${process.env.URL ?? 'http://localhost:4181'}/?route=ara`); await p.waitForSelector('#start:enabled'); await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden);
const peak = [], size = async () => { const m = await cdp.send('Runtime.getHeapUsage'), g = await p.evaluate(() => ({ ...window.__gukto.renderer.info.memory })); return { array: Math.round((m.backingStorageSize ?? 0) / 1e6), geometries: g.geometries, textures: g.textures }; };
/** 견줄 값: 노선 가운데에서 지금 조각과 다음 조각을 함께 들고 있을 때 */
const usual = async () => { await p.evaluate(async () => { const g = window.__gukto, c = g.route.length; const s = c * 0.45; await g.stage.prepare(s); g.ride.teleport(g.me, s); }); await p.waitForFunction(() => { const g = window.__gukto; if (g.stage.job?.world) return true; const i = g.stage.index, P = g.stage.course.parts[i]; g.ride.teleport(g.me, P.to - 60); return false; }, null, { polling: 1500 }); return size(); };
const measure = async (name) => {
  await p.waitForFunction(() => window.__gukto.stage.idle && !window.__gukto.relay().next); await p.waitForTimeout(1500);
  for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
  const m = await cdp.send('Runtime.getHeapUsage'), g = await p.evaluate(() => ({ ...window.__gukto.renderer.info.memory, programs: window.__gukto.renderer.info.programs.length }));
  const r = { name, heap: Math.round(m.usedSize / 1e6), array: Math.round((m.backingStorageSize ?? 0) / 1e6), geometries: g.geometries, textures: g.textures, programs: g.programs };
  console.log(JSON.stringify(r)); return r;
};
/** 끝 바로 앞에 놓고 넘어간 뒤, 언제나 같은 자리(노선 끝에서 2.9km 안쪽)에 서서 잰다 */
const cross = async (dir, to) => {
  await p.evaluate(async (dir) => { const g = window.__gukto, s = dir > 0 ? g.route.length - 1500 : 1500; await g.stage.prepare(s); g.ride.teleport(g.me, s); g.ride.dir = dir; }, dir); await p.waitForFunction(() => window.__gukto.relay().next?.ready); peak.push(await size());
  await p.evaluate(async (dir) => { const g = window.__gukto, s = dir > 0 ? g.route.length - 45 : 45; await g.stage.prepare(s); g.ride.teleport(g.me, s); const t = g.route.at(s); g.me.heading = Math.atan2(t.tx * dir, t.tz * dir); g.ride.dir = dir; g.ride.timeScale = 5; g.ride.setAuto(g.me, true); }, dir);
  await p.waitForSelector('#next', { state: 'visible' }); await p.click('#next .go'); await p.waitForFunction((s) => window.__gukto?.me.sectionId === s && !document.querySelector('#fade').classList.contains('on'), to);
  await p.evaluate(async (dir) => { const g = window.__gukto; g.ride.setAuto(g.me, false); const s = dir > 0 ? 300 : g.route.length - 300; g.ride.teleport(g.me, s); g.ride.dir = dir; }, dir);
};
const A = [], H = [];
for (let i = 0; i < laps; i++) { await cross(1, 'hangang'); H.push(await measure(`${i + 1} 한강`)); await cross(-1, 'ara'); A.push(await measure(`${i + 1} 아라`)); }
console.log('노선이 겹치는 때', JSON.stringify(peak)); console.log('노선 가운데에서 두 조각', JSON.stringify(await usual()));
let bad = errs; for (const L of [H, A]) for (const k of ['heap', 'array', 'geometries', 'textures', 'programs']) { const a = L[1][k], z = L.at(-1)[k], ok = z <= a * 1.05 + 5; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', L[0].name.slice(2), k, `두 번째 ${a} → 마지막 ${z}`); }
await b.close(); process.exit(bad ? 1 : 0);
