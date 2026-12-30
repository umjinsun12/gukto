// 노선이 제 곁을 다시 지나는 곳에서 가장 가까운 자리를 고르는 일. 잘못 고르면 다른 갈래로 넘어가 맴돌거나, 길 위에 있는데도 길 밖으로 센다
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const real = globalThis.fetch; globalThis.fetch = async (u) => { const b = await readFile('public/' + String(u).replace(/^\//, '')).catch(() => null); return new Response(b, { status: b ? 200 : 404 }); };
after(() => { globalThis.fetch = real; return v.close(); });
const { allSections, openCourse } = await v.ssrLoadModule('/src/sections/registry.ts'), SECTIONS = await allSections();

for (const s of SECTIONS) test(`${s.id}: 겹치는 자리를 지나도 달리던 갈래에 머문다`, async () => {
  const R = (await openCourse(s)).route, bad = [];
  for (const u of R.unders) for (let at = Math.max(5, u.from - 30); at < Math.min(R.length - 5, u.to + 30); at++) for (const lat of [-1.5, 0, 1.5]) for (const d of [1, -1]) {
    const p = R.offset(at, lat), h = d > 0 ? R.nearest(p.x, p.z, 500, at - 1) : R.nearestBack(p.x, p.z, 500, at + 1); if (!h || Math.abs(h.s - at) > 6) bad.push(`${at} 옆 ${lat} → ${h?.s.toFixed(0)}`);
  }
  assert.deepEqual(bad, []);
});

test('새재 회전교차로: 거꾸로 돌 때 호에서 4m 안쪽으로 들어가도 건너편 노선으로 넘어가지 않는다', async () => {
  const def = SECTIONS.find((s) => s.id === 'saejae'), R = (await openCourse(def)).route;
  for (const q of def.rings) {
    let seen = 0;
    for (let s = q.from; s < q.to; s++) { const p = R.way(s, 0, -1), r = Math.hypot(p.x - q.x, p.z - q.z); if (Math.abs(r - q.r) > 0.5) continue; const k = (q.r - 4) / r, h = R.nearestBack(q.x + (p.x - q.x) * k, q.z + (p.z - q.z) * k, 500, s); seen++; assert.ok(h.back && h.d < 4.6 && Math.abs(h.s - s) < 8, `${s} → ${h.s.toFixed(0)} ${h.d.toFixed(1)}m`); }
    assert.ok(seen > 10);
  }
});

test('새재 회전교차로: 거꾸로 달리는 호는 갈라지는 끝까지 노선으로 잰다', async () => {
  const def = SECTIONS.find((s) => s.id === 'saejae'), R = (await openCourse(def)).route, bad = [];
  for (const q of def.rings) for (let s = q.from - 15; s < q.to + 15; s++) { const p = R.way(s, 0, -1), h = R.nearestBack(p.x, p.z, 500, s); if (!h || h.d > 0.3) bad.push(`${s} ${h?.d.toFixed(2)}`); }
  assert.deepEqual(bad, []);
});
