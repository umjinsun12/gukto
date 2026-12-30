// 노선을 따라 그리는 삼각형 수를 재고, 많은 곳은 무엇이 그렇게 많은지 적는다.
//   URL=http://... PTS=<지점 json> node scripts/check-tris-full.mjs <노선 id> [시작 m] [끝 m] [간격 m=200] [결과.json]
//   ROOT=<vite build 결과 폴더> 를 주면 서버 없이 그 폴더에서 바로 읽는다. 재는 동안 다른 빌드가 끼어들지 않는다
// 화면이 느리면 게임이 식생 밀도를 스스로 낮춰 값이 작게 나오므로, 밀도를 100%로 묶고 잰 자리마다 밀도를 함께 적는다
// 물 비침과 그림자는 번갈아 그려지므로 여러 프레임 가운데 큰 값을 적는다. PTS 를 주면 간격 자리에 지점 자리를 더한다
// 라이딩 화면 높이(1.85m)에서 앞을 본 것과 뒤를 본 것 가운데 큰 값. 300만 개를 넘으면 실패로 본다
// PTS 를 주면 지점마다 적힌 카메라 자리와 방향, 화면(1920x959, 세로 91.8도)으로도 잰다. 라이딩 화면보다 넓어 더 많이 보인다. ONLY=pts 면 이것만 잰다
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [id, from = '0', to = '14600', step = '200', out] = process.argv.slice(2), LIMIT = 3e6;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 1920, height: 959 }, deviceScaleFactor: 1 })).newPage();
if (process.env.ROOT) { // 서버 없이 떠 놓은 빌드 폴더에서 바로 읽는다
  const { existsSync } = await import('node:fs'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', wasm: 'application/wasm', svg: 'image/svg+xml' };
  await p.route('http://localhost:4182/**', (r) => { let f = decodeURIComponent(new URL(r.request().url()).pathname); if (f === '/') f = '/index.html'; f = process.env.ROOT + f; return existsSync(f) ? r.fulfill({ path: f, contentType: T[f.split('.').pop()] ?? 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); });
  process.env.URL = 'http://localhost:4182/';
}
await p.goto(`${process.env.URL ?? 'http://localhost:4173/'}?route=${id}`); await p.waitForSelector('#start:enabled', { timeout: 60000 }); await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 });
// 화면이 느려도 식생 밀도가 내려가지 않게 묶는다: 게임이 1초마다 재는 시간을 0 에 붙들어 둔다. 이미 내려갔으면 멈춘다
const PIN = () => { const g = window.__gukto, t = g.stats; Object.defineProperty(t, 'time', { get: () => 0, set() {}, configurable: true }); return g.tier().detail; };
{ const d = await p.evaluate(PIN); if (d !== 1) { console.log('밀도가 이미 내려감', d); process.exit(3); } }
const rows = [], pts = process.env.PTS ? JSON.parse(readFileSync(process.env.PTS, 'utf8')).지점 : [], mine = await p.evaluate((pts) => { const g = window.__gukto, r = g.route, o = g.stage.course.origin; return pts.map((q) => Math.round(Math.min(r.length - 6, Math.max(2, r.nearest((q.경도 - o[1]) * 111320 * Math.cos(o[0] * Math.PI / 180), -(q.위도 - o[0]) * 110988, 400)?.s ?? q.거리_km * 1000)))); }, pts);
const S = mine.filter((s) => s >= +from && s < +to); for (let s = +from; s < +to; s += +step) S.push(s); S.sort((a, b) => a - b); if (process.env.ONLY === 'pts') S.length = 0; console.log('자리', S.length, '지점', mine.filter((s) => s >= +from && s < +to).length);
const TUNE = existsSync(`scripts/routes/${id}-points.json`) ? JSON.parse(readFileSync(`scripts/routes/${id}-points.json`, 'utf8')) : {}, jobs = [...S.map((s) => ({ s })), ...pts.flatMap((q, i) => (mine[i] >= +from && mine[i] < +to ? [['앞', 0], ...[['왼쪽', -90], ['오른쪽', 90]].filter(([k]) => q.캡처?.includes(`${q.번호}-${k}`))].map(([k, side]) => ({ s: mine[i], pt: `${q.번호}-${k}`, side, at: [q.위도, q.경도], t: { ...TUNE[q.번호], ...TUNE[`${q.번호}-${k}`] } })) : []))].sort((a, b) => a.s - b.s);
for (const job of jobs) rows.push(...await p.evaluate(async ({ s, pt, side, at, t }) => {
  let g = window.__gukto; if (g.stage.partAt(s) !== g.stage.index || !g.stage.world) await g.jump(s); while (!g.stage.world || g.stage.waiting || g.stage.partAt(s) !== g.stage.index) await new Promise((r) => setTimeout(r, 50));
  g = window.__gukto; const r = g.route, c = r.at(s), a = r.at(Math.min(r.length, s + 12)), rows = [], next = () => new Promise((q) => requestAnimationFrame(() => q())); Object.assign(g.me, { x: c.x, y: c.y, z: c.z, s, speed: 0 });
  for (const back of pt ? [side] : [0, Math.PI]) {
    if (pt) { const o = g.stage.course.origin, x = (at[1] - o[1]) * 111320 * Math.cos(o[0] * Math.PI / 180), z = -(at[0] - o[0]) * 110988, hit = r.nearest(x, z, 400), q = Math.min(r.length, Math.max(0, (hit?.s ?? s) + (t.ds ?? 0))), base = r.at(hit?.s ?? s), e = r.offset(q, t.lat ?? 0), f = r.offset(Math.min(r.length, q + 40), t.lat ?? 0), h = r.at(q), m = r.at(Math.max(0, q - 30)), yaw = t.yaw !== undefined ? t.yaw * Math.PI / 180 : f.x === e.x ? Math.atan2(-h.tx, -h.tz) : Math.atan2(e.x - f.x, e.z - f.z); if (t.fwd) { e.x += h.tx * t.fwd; e.z += h.tz * t.fwd; } e.x += x - base.x; e.z += z - base.z; Object.assign(g.me, { x: m.x, y: m.y, z: m.z, s: Math.max(0, q - 30), speed: 0 }); g.probe.pose = { p: [e.x, (t.h ? e.y + t.h : Math.max(e.y, r.isBridge(q) ? -99 : g.height(e.x, e.z)) + 1.85), e.z], yaw: yaw - ((t.turn ?? 0) + side) * Math.PI / 180, pitch: t.pitch ?? 0.022, fov: 2 * Math.atan(959 / 2 / 465) * 180 / Math.PI }; } else
    g.probe.pose = { p: [c.x, c.y + 1.85, c.z], yaw: Math.atan2(c.x - a.x, c.z - a.z) + back, pitch: -0.02, fov: 60 }; let tri = 0; for (let i = 0, N = pt ? 32 : 12; i < N; i++) { await next(); if (i > 3) tri = Math.max(tri, g.renderer.info.render.triangles); } // 비친 화면과 그림자는 몇 프레임에 한 번 그리므로 큰 쪽을 잡는다
    const cam = g.camera, v = cam.matrixWorldInverse, P = cam.projectionMatrix, by = {};
    if (tri > 2.2e6) g.scene.traverseVisible((o) => { if (!o.isMesh || !o.geometry) return; const q = o.geometry, n = (q.index ? q.index.count : q.attributes.position.count) / 3, k = n * (o.isInstancedMesh ? o.count : 1); if (!q.boundingSphere) q.computeBoundingSphere(); const sp = (o.boundingSphere ?? q.boundingSphere).clone().applyMatrix4(o.matrixWorld), w = sp.center.clone().applyMatrix4(v); if (o.frustumCulled && w.z > sp.radius) return; const key = o.userData.what ?? `${o.isInstancedMesh ? '여럿' : '하나'} ${Math.round(n) > 9000 ? '' : Math.round(n)} ${o.material.name || ''}#${o.material.color?.getHexString?.() ?? ''} ${o.castShadow ? '그림자' : ''} ${o.name}${o.parent?.name ?? ''} ${k > 1.5e5 ? sp.center.toArray().map(Math.round) + ' r' + Math.round(sp.radius) : ''}`; by[key] = (by[key] ?? 0) + k; });
    rows.push({ detail: g.tier().detail, s, pt, back: !pt && !!back, tri, calls: g.renderer.info.render.calls, top: Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 7).map(([k, n]) => `${(n / 1e6).toFixed(2)}M ${k}`) });
  }
  return rows;
}, job));
await b.close(); rows.sort((a, b) => b.tri - a.tri); if (out) writeFileSync(out, JSON.stringify(rows));
for (const r of rows.slice(0, 8)) console.log(`${r.s}m ${r.pt ? `지점 ${r.pt} 참고 자료 화면` : r.back ? '뒤' : '앞'} ${(r.tri / 1e6).toFixed(2)}M (${r.calls}번)`, r.top);
console.log('밀도', [...new Set(rows.map((r) => r.detail))]); const over = rows.filter((r) => r.tri > LIMIT); console.log(over.length ? `FAIL 300만 개를 넘는 곳 ${over.length}` : 'PASS 300만 개를 넘는 곳 없음', '가장 큰 값', (rows[0].tri / 1e6).toFixed(2)); process.exitCode = over.length ? 1 : 0;
