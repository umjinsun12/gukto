import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' }), load = (p) => v.ssrLoadModule(p); test.after(() => v.close());
const { KOREA } = await load('/src/ui/korea-outline.ts'), { ROUTES, COMING } = await load('/src/routes/routes.ts'), { STARTS } = await load('/src/routes/starts.ts'), { findSection } = await load('/src/sections/registry.ts'), M = await load('/src/ui/route-map.ts');
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
globalThis.fetch = async (u) => ({ ok: true, json: async () => read(`public${u}`) });
const inside = (l, x, y) => { let c = false; for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) if (l[i + 1] > y !== l[j + 1] > y && x < ((l[j] - l[i]) * (y - l[i + 1])) / (l[j + 1] - l[i + 1]) + l[i]) c = !c; return c; };

test('한반도 윤곽: 백두산에서 부산까지 한 덩어리이고 제주, 울릉도, 독도가 있다', () => {
  const has = (l, lat, lon) => inside(l, ...M.mapPoint(lat, lon));
  for (const [n, lat, lon] of [['서울', 37.55, 127], ['평양', 39.03, 125.75], ['철원', 38.2, 127.25], ['함흥', 39.95, 127.5], ['부산', 35.2, 129.05], ['광주', 35.16, 126.85]]) assert.ok(has(KOREA[0], lat, lon), n);
  assert.ok(!has(KOREA[0], 37.5, 131)); for (const [n, lat, lon] of [['제주', 33.38, 126.55], ['울릉도', 37.5, 130.87]]) assert.ok(KOREA.some((l) => has(l, lat, lon)), n);
  const [x, y] = M.mapPoint(37.24, 131.86); assert.ok(KOREA.some((l) => Math.hypot(l[0] - x, l[1] - y) < 2), '독도');
  for (const r of ROUTES) for (let i = 0; i < r.line.length; i += 2) { const p = [r.line[i], r.line[i + 1]]; assert.ok([[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [3, 3], [-3, -3]].some(([a, b]) => KOREA.some((l) => inside(l, p[0] + a, p[1] + b))), `${r.name} ${p}`); }
});
test('지도의 선은 달리는 노선과 길이가 같고, 고른 자리에서 다시 찾은 거리가 같다', async () => {
  for (const r of ROUTES.filter((q) => q.section)) {
    const t = await M.loadTrack(r.section), def = await findSection(r.section); assert.ok(Math.abs(t.length - r.km * 1000) < 100, `${r.name} ${t.length}`); assert.equal(r.ready ? r.ready * 1000 : undefined, def.until, `${r.name} 달릴 수 있는 범위`);
    for (const f of [0.03, 0.21, 0.48, 0.77, 0.98]) { const [x, y] = M.pointAt(t, t.length * f), n = M.nearestOn(t, x, y); assert.ok(n.d < 0.001 && (Math.abs(n.s - t.length * f) < 2 || Math.hypot(...M.pointAt(t, n.s).map((c, i) => c - [x, y][i])) < 0.002), `${r.name} ${f}`); }
    for (const q of STARTS[r.section]) assert.ok(q.s < (def.until ?? t.length), q.name);
    let far = 0; for (let i = 0; i < r.line.length; i += 2) far = Math.max(far, M.nearestOn(t, r.line[i], r.line[i + 1]).d); assert.ok(far < 1, /* 전체 지도에서 1km 는 1px 이 안 된다 */ `${r.name} 전체 지도의 선이 ${far.toFixed(2)}km 어긋남`);
  }
  assert.ok(COMING.line.length > 100);
});
test('이름이 없는 자리는 가까운 지점으로 말한다', () => {
  const l = [{ name: '가', s: 0 }, { name: '나', s: 10000 }]; assert.equal(M.whereabouts(l, 600), '가 부근'); assert.equal(M.whereabouts(l, 3000), '가에서 3.0km 지난 곳'); assert.equal(M.whereabouts(l, 8000), '나 2.0km 앞'); assert.equal(M.whereabouts([], 5), '고른 자리');
});
test('뺀 안내(가는 방법, 볼거리, 화장실·물·식사, 전철과 버스)가 자료에 남아 있지 않다', () => { for (const f of readdirSync(new URL('../public/data/guide', import.meta.url))) assert.deepEqual(Object.keys(read(`public/data/guide/${f}`)).filter((k) => ['가는_방법', '볼거리', '보급', '전철_버스', '돌아오는_방법'].includes(k)), [], f); });
