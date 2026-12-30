// 경사, 오르막 알림, 3D 주행 시간과 계획 계산의 대조: npm test
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const [G, M, C, { Route }, { createPlayer }, K] = await Promise.all(['core/grade', 'plan/model', 'core/controller', 'core/route', 'core/player', 'core/certs'].map((p) => v.ssrLoadModule(`/src/${p}.ts`)));
const { setHeights } = await v.ssrLoadModule('/src/sections/namhangang-heights.ts'), { KEPT } = await v.ssrLoadModule('/src/sections/namhangang.ts');
const json = async (p) => JSON.parse(await readFile(`public/data/${p}`, 'utf8'));
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m ?? ''} ${a} ≠ ${b} (±${tol})`);
/** 곧은 길 위에 고도만 얹은 노선. ground 는 길 높이를 그대로 돌려준다 */
const road = (ele, step) => new Route(ele.flatMap((y, i) => [i * step, y, 0]), ele.map(() => 0));
const ride = (route, kmh = 20) => { const c = new C.RideController(route, { route, water: -1e4, ground: (x, z) => route.nearest(x, z, 500).y }, () => null); c.flatKmh = kmh; return c; };
const auto = (c, from, stop = () => false, scale = 20) => { const p = createPlayer('t', 't', 'x', '#fff'), seen = []; c.timeScale = scale; c.teleport(p, from); c.setAuto(p, true); for (let i = 0; p.auto && i < 200000 && !stop(p); i++) { c.update(p, { throttle: 0, steer: 0, sprint: false }, 1 / 60); seen.push({ s: p.s, kmh: p.speed * 3.6, grade: p.grade, walk: p.walk }); } return seen; };
const idle = { throttle: 1, steer: 0, sprint: false };
/** 1km 평지, len 만큼 pct 오르막, 200m 평지, 같은 내리막, 1km 평지 */
const hill = (pct, len = 600) => { const e = []; let y = 10; for (let s = 0; s <= 2200 + len * 2; s += 10) { e.push(y); y += s >= 1000 && s < 1000 + len ? pct / 10 : s >= 1200 + len && s < 1200 + len * 2 ? -pct / 10 : 0; } return road(e, 10); };

test('6% 오르막: 속도, 경사, 알림', () => {
  const c = ride(hill(6)), log = auto(c, 10, undefined, 1), at = (s) => log.find((q) => q.s >= s);
  near(at(1350).grade, 0.06, 0.003); near(at(1350).kmh, M.speedOnGrade(20, 0.06), 0.4); // 손계산 7.06km/h
  near(at(500).grade, 0, 1e-3); near(at(500).kmh, 20, 0.05);
  near(at(2150).grade, -0.06, 0.004); near(at(2150).kmh, 28, 0.2);                      // 내리막 상한 1.4배
  const [h, ...more] = c.climbs(); assert.equal(more.length, 0); near(h.from, 1000, 51); near(h.to, 1600, 51); near(h.gain, 33, 3); near(h.avg, 0.05, 0.005); // 고도를 고르며 꼭대기와 바닥이 조금 깎인다
  c.dir = 1; assert.equal(c.climbNear(h.from - 305), null); assert.equal(c.climbNear(h.from - 295), h); assert.equal(c.climbNear(h.to - 5), h); assert.equal(c.climbNear(h.to + 5), null);
  const back = c.climbs(-1); assert.equal(back.length, 1); near(back[0].from, 2400, 51); assert.ok(back[0].to < back[0].from);
});
test('손으로 달려도 같은 경사 계산을 쓴다', () => {
  const c = ride(hill(6)), p = createPlayer('t', 't', 'x', '#fff'); c.teleport(p, 1150);
  for (let i = 0; i < 1800; i++) c.update(p, idle, 1 / 60);
  assert.ok(p.s > 1190 && p.s < 1500, `${p.s}`); near(p.speed * 3.6, 7.06, 0.4); assert.equal(p.walk, false);
});
test('끌고 걷기는 계획의 4km/h 기준을 따른다', () => {
  const log = auto(ride(hill(14)), 900, undefined, 1), mid = log.find((q) => q.s >= 1300); near(mid.kmh, M.MODEL.walkKmh, 0.05); assert.ok(mid.walk);
  assert.ok(!log.find((q) => q.s >= 950).walk && !log.find((q) => q.s >= 1700).walk);
});
test('지하차도와 짧은 다리 턱은 오르막으로 알리지 않는다', () => {
  // 4m 내려갔다 올라오는 지하차도(100m)와 5m 높이의 다리(진입로 60m)
  const e = []; for (let s = 0; s <= 4000; s += 10) e.push(20 - 4 * Math.max(0, 1 - Math.abs(s - 1000) / 50) + 5 * Math.min(1, Math.max(0, Math.min(s - 2000, 2320 - s) / 60)));
  const c = ride(road(e, 10)); assert.equal(c.climbs().length, 0); assert.equal(c.climbs(-1).length, 0);
  for (let s = 0; s < 4000; s += 10) assert.ok(Math.abs(c.gradeAt(s)) < 0.031, `${s} ${c.gradeAt(s)}`);
});
test('실제 3D 노선: 평탄한 곳에 오르막을 만들지 않고, 소요 시간이 계획 계산과 맞는다', async () => {
  const R = await json('gukto/route.json'), A = await json('ara/route.json'), N = (await json('neungnae-yangsu/vector.json')).route;
  for (const [name, f, from, to] of [['아라', A, 0, R.sections[0].to], ['능내역~양수역', N, ...R.view3d]]) for (const kmh of [10, 20, 40]) {
    const route = new Route(f.p, f.bridge), c = ride(route, kmh), plan = M.makePlan(R.ele, R.step, R.total, { from, to, flatKmh: kmh, hoursPerDay: 12, restPerHour: 0, lunch: 0, depart: 480, margin: 0 });
    // 물매와 오르막은 게임이 쓰는 높이로 본다. 능내역~양수역은 길 높이를 새 자료로 고쳤고(sections/namhangang-heights.ts) 계획의 고도는 아직 옛 자료라, 아래의 시간 계산은 고치기 전 높이끼리 견준다
    const real = new Route(f.p, f.bridge); if (f === N) setHeights(real, KEPT.from); const g = ride(real, kmh);
    assert.equal(g.climbs(1).length + g.climbs(-1).length, 0, name);
    for (let s = 0; s < real.length; s += 25) assert.ok(Math.abs(g.gradeAt(s)) < 0.025, `${name} ${s} ${g.gradeAt(s)}`);
    // 계산식은 같고 고도 자료만 다르다. 계획의 고도에 잔 오르내림이 더 남아 있어, 느릴수록 차이가 커진다
    near(c.eta(0, route.length) / route.length / (plan.rideSec / plan.distance), 1, kmh < 20 ? 0.12 : 0.04, `${name} ${kmh}km/h m당 시간`);
  }
});
test('암사고개와 이화령: 고도 자료로 만든 길에서 오르막을 찾고 계획과 같은 시간이 걸린다', async () => {
  const R = await json('gukto/route.json');
  for (const [name, from, to, gain, avg] of [['암사고개', 58500, 63500, 40, 0.05], ['이화령', 241500, 250500, 302, 0.055]]) {
    const ele = R.ele.slice(from / R.step, to / R.step + 1), c = ride(road(ele, R.step)), h = c.climbs();
    assert.equal(h.length, 1, name); near(h[0].gain, gain, gain * 0.2, name); near(h[0].avg, avg, 0.012, name);
    const want = M.makePlan(R.ele, R.step, R.total, { from, to, flatKmh: 20, hoursPerDay: 12, restPerHour: 0, lunch: 0, depart: 480, margin: 0 }).rideSec;
    near(c.eta(0, to - from) / want, 1, 0.04, `${name} 시간`);
    const s0 = 10; auto(c, s0); near(c.trip.sec, c.eta(s0, c.goal), 0.5, `${name} 실제로 달린 시간`);
  }
});
test('시험용 언덕은 잘라 낸 조각에도 같이 들어간다', () => {
  const r = road(new Array(500).fill(5), 10); G.raiseHill(r, '6@1000'); const part = r.cut(1200, 2400);
  near(part.at(100).y, r.at(1300).y, 1e-9); near((r.at(1400).y - r.at(1300).y) / 100, 0.06, 1e-3); near(r.at(900).y, 5, 1e-9); near(r.at(2600).y, 5, 0.01);
});
test('강 건너 갈래길 인증센터는 본선 밖으로 표시한다', () => {
  const o = [37.5, 127], g = road(new Array(300).fill(5), 10), def = (id, dz) => ({ id, name: id, en: '', route: [37.5, 127 + 1000 / (111320 * Math.cos((37.5 * Math.PI) / 180))], booth: { lat: 37.5 - dz / 110988, lon: 127.0113, facing: 0 }, basis: '' });
  const [a] = K.placeCerts(g, o, [def('뚝섬', 1200)]); assert.ok(K.offRoute(a)); assert.equal(K.certWhere(a, 1), '오른쪽 1.2km'); assert.equal(K.certWhere(a, -1), '왼쪽 1.2km'); assert.equal(K.certAside(a), '본선 밖 1.2km');
  const [b] = K.placeCerts(g, o, [def('북쪽', -300)]); assert.equal(K.certWhere(b, 1), '왼쪽 300m');
});
test('인증센터 신호는 한 번 들어올 때 한 번', () => {
  const o = [37.5, 127], g = road(new Array(300).fill(5), 10), [c] = K.placeCerts(g, o, [{ id: 'x', name: '시험', en: '', route: [37.5, 127 + 1000 / (111320 * Math.cos((37.5 * Math.PI) / 180))], booth: { right: 5 }, basis: '' }]), got = [], old = globalThis.dispatchEvent;
  globalThis.dispatchEvent = (e) => { got.push([e.type, e.detail]); return true; };
  try { const w = new K.CertWatch([c]); for (let s = 700; s < 1300; s += 33) { const h = w.update(s); if (h) K.tellArrive(h, 'ara'); } } finally { globalThis.dispatchEvent = old; }
  assert.equal(got.length, 1); assert.equal(got[0][0], 'cert-arrive'); const { at, s, ...d } = got[0][1]; assert.deepEqual(d, { id: 'x', route: 'ara', name: '시험' }); near(s, 1000, 2); near(at, Date.now(), 5000);
});
test('고도 그림: 표시한 고도와 위치가 노선 자료와 같다', async () => {
  const E = await v.ssrLoadModule('/src/core/elevation.ts'), A = await json('ara/route.json'), N = (await json('neungnae-yangsu/vector.json')).route;
  for (const [name, f, relief] of [['아라', A, 5], ['능내역~양수역', N, 12]]) {
    const r = new Route(f.p, f.bridge), w = E.elevationView(r, { a: 0, b: r.length }, 500), cum = [0]; for (let i = 3; i < f.p.length; i += 3) cum.push(cum.at(-1) + Math.hypot(f.p[i] - f.p[i - 3], f.p[i + 2] - f.p[i - 1]));
    // 원래 자료의 점에서 곧바로 읽은 높이와 견준다(노선은 4m 간격으로 고르며 꺾인 곳을 조금 깎는다)
    for (const part of [0, 0.13, 0.31, 0.5, 0.77, 0.96]) { const i = Math.floor(part * (cum.length - 1)); near(E.elevationAt(r, cum[i]), f.p[i * 3 + 1], 0.6, `${name} ${cum[i].toFixed(0)}m`); }
    assert.equal(w.pts[0][0], 0); near(w.pts.at(-1)[0], r.length, 1e-6); for (let i = 1; i < w.pts.length; i++) assert.ok(w.pts[i][0] > w.pts[i - 1][0], '왼쪽에서 오른쪽으로');
    // 달리는 자리의 점이 그린 선 위에 있다: 50px 그림에서 1px 안
    for (let s = 0, i = 0; s <= r.length; s += 37) { while (i < w.pts.length - 2 && w.pts[i + 1][0] < s) i++; const [[a, p], [b, q]] = [w.pts[i], w.pts[i + 1]]; near(w.y(p + ((q - p) * (s - a)) / (b - a)) * 50, w.y(E.elevationAt(r, s)) * 50, 1, `${name} ${s}`); }
    let lo = 1e9, hi = -1e9; for (let s = 0; s <= r.length; s += 4) { const y = E.elevationAt(r, s); lo = Math.min(lo, y); hi = Math.max(hi, y); } near(w.lo.v, lo, 1e-6); near(w.hi.v, hi, 1e-6); near(E.elevationAt(r, w.hi.s), hi, 1e-6); near(hi - lo, relief, 1);
    near((w.y(hi) - w.y(lo)) / 0.68, (hi - lo) / E.MIN_RELIEF, 1e-6, '평평한 길은 낮게');
    // 달리는 사람이 서 있는 높이와 같다
    const c = ride(r), p = createPlayer('t', 't', 'x', '#fff'); for (const s of [300, 3000, r.length - 60]) { c.teleport(p, s); near(E.elevationAt(r, p.s), p.y, 0.3, `${name} 서 있는 높이 ${s}`); }
  }
});
test('고도 그림: 긴 노선에서도 좁은 언덕이 남고, 크게 보기는 앞쪽을 담는다', async () => {
  const E = await v.ssrLoadModule('/src/core/elevation.ts'), R = await json('gukto/route.json'), { from, to } = R.sections[2], r = road(R.ele.slice(from / 100 | 0, to / 100 | 0), 100), w = E.elevationView(r, { a: 0, b: r.length }, 500);
  let hi = -1e9; for (let s = 0; s <= r.length; s += 4) hi = Math.max(hi, E.elevationAt(r, s)); near(w.hi.v, hi, 1e-6); near(w.y(w.hi.v), 1, 1e-9); assert.ok(w.pts.length <= 1002);
  const L = 50000, N = E.NEAR; let q = E.nearSpan(20000, 1, L, null, false), turns = 0; assert.deepEqual(q, { a: 20000 - N * 0.1, b: 20000 + N * 0.9 });
  for (let s = 20000; s <= L; s += 10) { const n = E.nearSpan(s, 1, L, q, false); if (n !== q) turns++; q = n; assert.ok(s >= q.a && s <= q.b && q.b - q.a === N); assert.ok(q.b - s >= Math.min(L - s, N * 0.39), `앞쪽 ${q.b - s}`); } assert.equal(q.b, L); assert.ok(turns < 9);
  q = E.nearSpan(20000, -1, L, q, true); near(q.b - 20000, N * 0.1, 1e-6); for (let s = 20000; s >= 0; s -= 10) { q = E.nearSpan(s, -1, L, q, false); assert.ok(s - q.a >= Math.min(s, N * 0.39)); } assert.equal(q.a, 0);
});
