// 노선 끝에서 다음 노선으로 이어 가기: 차례표, 세는 셈, 직접 달려 끝에 닿았을 때의 알림
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const load = (p) => v.ssrLoadModule(`/src/${p}.ts`);
const [O, { ROUTES }, { Handover, NOTICE, COUNT }, { RideController }, { Route }, { createPlayer }, { CertWatch }, { findSection, openCourse }] = await Promise.all(['routes/order', 'routes/routes', 'core/handover', 'core/controller', 'core/route', 'core/player', 'core/certs', 'sections/registry'].map(load));

test('차례: 아라 → 한강 → 남한강 → 새재, 거꾸로는 반대', () => {
  const walk = (s, d) => { const out = [s]; for (let r; (r = O.nextRoute(out.at(-1), d)); ) out.push(r.section); return out; };
  assert.deepEqual(walk('ara', 1), ['ara', 'hangang', 'namhangang', 'saejae']);
  assert.deepEqual(walk('saejae', -1), ['saejae', 'namhangang', 'hangang', 'ara']);
});
test('갈래와 짧은 구간은 이어 가지 않는다', () => {
  for (const s of ['bukhangang', 'neungnae-yangsu', 'nakdong-hagudduk', '없는 구간']) for (const d of [1, -1]) assert.equal(O.nextRoute(s, d), null, `${s} ${d}`);
});
test('낙동강 3D 구간이 생기면 새재 뒤에 저절로 이어진다', () => {
  const list = [...ROUTES, { ...ROUTES[0], id: 'nakdonggang', name: '낙동강 자전거길', section: 'nakdonggang' }];
  assert.equal(O.nextRoute('saejae', 1, list).id, 'nakdonggang'); assert.equal(O.nextRoute('nakdonggang', -1, list).id, 'saejae');
  assert.equal(O.shortName(ROUTES.find((r) => r.id === 'hangang')), '한강 자전거길');
});
test('알림을 보인 뒤 5초를 세고 넘어간다', () => {
  const h = new Handover(true), seen = []; let t = 0;
  while (h.phase !== 'go' && t < 30) { h.update(0.1, t < 3); t += 0.1; if (h.phase === 'count' && seen.at(-1) !== h.left) seen.push(h.left); }
  assert.deepEqual(seen, [5, 4, 3, 2, 1]); assert.ok(Math.abs(t - (3 + COUNT)) < 0.35, `${t}초`); assert.ok(NOTICE < 3);
  const s = new Handover(false); s.skip(); assert.equal(s.phase, 'go');
  const stuck = new Handover(false); for (let i = 0; i < 200; i++) stuck.update(0.1, true); assert.equal(stuck.phase, 'go', '알림이 남아 있어도 언젠가는 넘어간다');
});
test('직접 달려도 끝에서 한 번만 알리고, 멀어졌다 오면 다시 알린다', () => {
  const route = new Route(Array.from({ length: 101 }, (_, i) => [i * 4, 5, 0]).flat(), Array(101).fill(0));
  const c = new RideController(route, { ground: () => 5, water: -10 }, () => null), p = createPlayer('t', 't', 'x', '#fff'); let n = 0; c.onArrive = () => n++;
  const run = (sec) => { for (let i = 0; i < sec * 30; i++) c.update(p, { throttle: 1, steer: 0, sprint: false }, 1 / 30); };
  c.teleport(p, 330); Object.assign(p, { heading: Math.PI / 2 }); c.dir = 1; run(40); assert.equal(n, 1, '끝');
  p.heading = -Math.PI / 2; run(12); assert.equal(n, 1); run(120); assert.equal(n, 2, '시작점'); assert.equal(c.dir, -1);
});
test('앞 노선에서 알린 인증센터는 이어진 노선에서 또 알리지 않는다', () => {
  const c = (id, s) => ({ def: { id }, s }), list = [c('gate', 5), c('next', 400)], w = new CertWatch(list); w.skip(['gate']);
  assert.equal(w.update(6), null); let hit = null; for (let s = 6; s < 420 && !hit; s += 20) hit = w.update(s); assert.equal(hit.def.id, 'next');
});
test('덜 열린 노선만 short 이고, 끝까지 열면 저절로 풀린다', async () => {
  const old = globalThis.fetch; globalThis.fetch = async (u) => { const b = await readFile(`public/${String(u).replace(/^\//, '')}`); return { ok: true, json: async () => JSON.parse(b) }; };
  try {
    for (const id of ['ara', 'hangang', 'namhangang', 'saejae', 'bukhangang']) {
      const def = await findSection(id), c = await openCourse(def); assert.equal(c.short, def.until !== undefined && c.route.length <= def.until + 1 && c.route.length < (await openCourse({ ...def, until: undefined })).route.length, id);
      assert.equal((await openCourse({ ...def, until: undefined })).short, false); assert.equal((await openCourse({ ...def, until: 1e6 })).short, false);
    }
  } finally { globalThis.fetch = old; }
});
