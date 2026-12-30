// 계산 함수 시험: npm test   (손으로 계산한 값은 주석에 풀이를 적었다)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const M = await v.ssrLoadModule('/src/plan/model.ts');
const R = JSON.parse(await readFile('public/data/gukto/route.json', 'utf8'));
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m ?? ''} ${a} ≠ ${b} (±${tol})`);
const flat = (km) => new Array(km * 10 + 1).fill(20);
const base = { from: 0, to: 100000, flatKmh: 20, hoursPerDay: 8, restPerHour: 10, lunch: 60, depart: 480, margin: 0 };

test('평지에서는 정한 속도 그대로', () => { for (const k of [10, 20, 30, 40]) near(M.speedOnGrade(k, 0), k, 1e-6); });

test('6% 오르막 속도: 손계산', () => {
  // v0=20km/h=5.5556m/s, mg=90×9.81=882.9N
  // 평지 힘 P0 = 5.5556×(882.9×0.008 + 0.5×1.2×0.45×5.5556²) = 5.5556×(7.0632+8.3333) = 85.54W, 오르막 ×1.4 = 119.75W
  // 오르막 저항 882.9×0.068 = 60.04N. v=1.94면 1.94×(60.04+0.27×3.76)=118.4, v=1.96이면 119.7 → 약 1.96m/s = 7.06km/h
  near(M.speedOnGrade(20, 0.06), 7.06, 0.03);
});
test('급경사는 걷는 속도, 내리막은 상한', () => {
  assert.equal(M.speedOnGrade(20, 0.2), 4);
  near(M.speedOnGrade(20, -0.08), 28, 1e-6);  // 20×1.4
  near(M.speedOnGrade(30, -0.08), 35, 1e-6);  // 30×1.4=42 → 35
  near(M.speedOnGrade(40, -0.08), 40, 1e-6);  // 평지 속도보다 느려지지는 않는다
});
test('경사가 커질수록 느려진다', () => {
  for (const k of [10, 15, 20, 30, 40]) for (let g = -0.1, p = Infinity; g < 0.15; g += 0.005) { const s = M.speedOnGrade(k, g); assert.ok(s <= p + 1e-6, `${k} ${g}`); p = s; }
});

test('하루 일정: 평지 100km, 20km/h', () => {
  // 100÷20 = 5시간. 쉬는 횟수 4번×10분=40분, 점심 60분. 08:00+5:00+0:40+1:00 = 14:40
  const p = M.makePlan(flat(100), 100, 100000, base);
  assert.equal(p.days.length, 1);
  near(p.rideSec, 18000, 1); near(p.simpleSec, 18000, 1e-6); near(p.days[0].arrive, 880, 0.1);
  assert.equal(M.hm(p.days[0].arrive), '14:40');
});
test('여러 날: 평지 100km를 하루 2시간씩', () => {
  // 하루 40km → 40, 80, 100. 첫날 08:00+2:00+0:10 = 10:10, 셋째 날 09:00
  const p = M.makePlan(flat(100), 100, 100000, { ...base, hoursPerDay: 2 });
  assert.deepEqual(p.days.map((d) => Math.round(d.to)), [40000, 80000, 100000]);
  assert.deepEqual(p.days.map((d) => M.hm(d.arrive)), ['10:10', '10:10', '09:00']);
  // 50km 지점은 둘째 날 10km = 30분 → 08:30
  const q = p.passAt(50000); assert.equal(q.day, 1); near(q.clock, 510, 0.1);
  assert.equal(p.passAt(40000).day, 0);
});
test('점심은 오전 출발로 12시를 넘길 때만', () => {
  assert.equal(M.restAfter(240, { restPerHour: 0, lunch: 60, depart: 480 }), 0);     // 정확히 12:00 도착
  assert.equal(M.restAfter(241, { restPerHour: 0, lunch: 60, depart: 480 }), 60);
  assert.equal(M.restAfter(300, { restPerHour: 0, lunch: 60, depart: 780 }), 0);     // 13:00 출발
});
test('거리 여유 5%', () => { const p = M.makePlan(flat(100), 100, 100000, { ...base, margin: 0.05 }); near(p.distance, 105000, 1e-6); near(p.rideSec, 18900, 1); });

test('언덕: 올라갔다 내려오면 평지보다 오래 걸린다', () => {
  // 1km 5% 오르막 + 1km 5% 내리막
  const e = []; for (let i = 0; i <= 20; i++) e.push(i <= 10 ? i * 5 : 100 - i * 5);
  const t = new M.Timetable(e, 100, 20);
  near(t.timeAt(2000), 1000 / (M.speedOnGrade(20, 0.05) / 3.6) + 1000 / (28 / 3.6), 0.01);
  assert.ok(t.timeAt(2000) > 360);
  near(M.climbGain(e), 50, 1e-9);
});
test('누적 상승은 ±3m 잡음을 세지 않는다', () => {
  const e = Array.from({ length: 1000 }, (_, i) => 20 + (i % 2 ? 3 : -3));
  assert.equal(M.climbGain(e), 0);
  assert.ok(e.slice(1).reduce((a, x, i) => a + Math.max(0, x - e[i]), 0) > 2900); // 그냥 더하면 약 3,000m
});
test('시간표: 거리와 시간이 서로 역함수', () => {
  for (const d of [1, -1]) { const t = new M.Timetable(R.ele, R.step, 20, d, R.total); for (let s = 0; s <= R.total; s += 7777) near(t.sAt(t.timeAt(s)), s, 0.01); near(t.advance(300000, 3600), t.sAt(t.timeAt(300000) + 3600 * d), 1e-9); }
});

test('빨리 감기: 나누어 진행해도 총 시간이 같다', () => {
  const t = new M.Timetable(R.ele, R.step, 20, 1, R.total), a = 230000, b = 260000, want = t.between(a, b);
  for (const mult of [1, 5, 20]) { let s = a, sec = 0; const dt = mult / 60; while (s < b) { s = t.advance(s, dt); sec += dt; } near(sec, want, dt + 1e-3, `×${mult}`); }
});

test('실제 노선 자료의 모양', () => {
  near(R.total / 1000, 604, 6);
  assert.equal(R.centers.length, 25);
  for (let i = 1; i < R.centers.length; i++) assert.ok(R.centers[i].s > R.centers[i - 1].s);
  for (const x of R.sections) if (x.officialKm) near((x.to - x.from) / 1000 / x.officialKm, 1, 0.06, x.name);
  const c = Object.fromEntries(R.climbs.map((x) => [x.name, x]));
  near(c['이화령'].top, 540, 15); near(c['소조령'].top, 380, 15);
  near(c['이화령'].gain, 297, 20);                       // 외부 기록: 5.02km에 297m
  near(M.climbGain(R.ele), R.check.gain, 60);
  assert.ok(R.check.rawGain > 4 * R.check.gain);         // 거르기 전 원자료는 크게 부푼다
});
test('이화령 구간은 단순 계산보다 오래 걸린다', () => {
  const p = M.makePlan(R.ele, R.step, R.total, { ...base, from: 229889, to: 247526 });
  assert.ok(p.rideSec > p.simpleSec * 1.3, `${p.rideSec / p.simpleSec}`);
});
test('반대 방향도 전체 거리는 같고 날짜 경계가 이어진다', () => {
  const f = M.makePlan(R.ele, R.step, R.total, { ...base, from: 0, to: R.total }), r = M.makePlan(R.ele, R.step, R.total, { ...base, from: R.total, to: 0 });
  near(f.distance, r.distance, 1e-6);
  for (const p of [f, r]) { near(p.days.reduce((a, d) => a + d.distance, 0), p.distance, 1); for (let i = 1; i < p.days.length; i++) assert.equal(p.days[i].from, p.days[i - 1].to); }
  assert.ok(f.rideSec > f.simpleSec && r.rideSec > r.simpleSec);
});
test('해 지는 시각: 서울 하지 19:57, 동지 17:17 부근', () => {
  near(M.sunTimes(new Date(2026, 5, 21), 37.57, 126.98).set, 19 * 60 + 57, 4);
  near(M.sunTimes(new Date(2026, 11, 22), 37.57, 126.98).set, 17 * 60 + 17, 4);
});
test('인증센터: 노선이 지나는 곳만 골라 거리 순으로 놓는다', async () => {
  const C = await v.ssrLoadModule('/src/core/certs.ts'), { CERT_CENTERS } = await v.ssrLoadModule('/src/sections/cert-centers.ts'), { Route } = await v.ssrLoadModule('/src/core/route.ts');
  const V = JSON.parse(await readFile('public/data/neungnae-yangsu/vector.json', 'utf8')), route = new Route(V.route.p, V.route.bridge);
  const list = C.placeCerts(route, V.origin, [...CERT_CENTERS].reverse().concat({ id: 'far', name: '이포보', en: '', route: [37.40747, 127.54195], booth: { right: 5 }, basis: '' }));
  assert.deepEqual(list.map((c) => c.name), ['능내역 인증센터', '밝은광장 인증센터']);
  const [a, b] = list; near(a.s, 406.2, 1); near(a.lateral, 5.4, 0.01); near(b.s, 4379.7, 1); near(b.lateral, -89, 3);
  // 능내역 부스의 정면은 길을 본다
  const q = route.at(a.s); assert.ok(Math.sin(a.ry) * (q.x - a.x) + Math.cos(a.ry) * (q.z - a.z) > 5.3);
  assert.equal(C.nextCert(list, 100, 1), a); assert.equal(C.nextCert(list, 430, 1), a); assert.equal(C.nextCert(list, 500, 1), b); assert.equal(C.nextCert(list, 4500, 1), null);
  assert.equal(C.nextCert(list, 4500, -1), b); assert.equal(C.nextCert(list, 1000, -1), a); assert.equal(C.nextCert(list, 100, -1), null);
  assert.equal(C.certWhere(a, 1), '오른쪽 길가'); assert.equal(C.certWhere(a, -1), '왼쪽 길가');
  const w = new C.CertWatch(list), run = (from, to, step) => { const hits = []; for (let s = from; (to - s) * step >= 0; s += step) { const h = w.update(s); if (h) hits.push(h.def.id); } return hits; };
  assert.deepEqual(run(300, 700, 2), ['neungnae']);      // 한 번만
  assert.deepEqual(run(700, 300, -100), ['neungnae']);   // 되돌아올 때 다시, 성기게 재도 놓치지 않는다
  assert.equal(w.update(5000), null);                    // 바로가기로 건너뛴 센터는 알리지 않는다
});
test('시각과 시간 글자', () => { assert.equal(M.hm(1500), '다음 날 01:00'); assert.equal(M.dur(3600), '1시간'); assert.equal(M.dur(5400), '1시간 30분'); assert.equal(M.dur(599), '10분'); });
