// 남한강 노선에서 반대쪽 줄을 타던 네 곳을 옮긴 뒤에도, 옮기기 전 거리로 적은 것들이 지도 위의 같은 자리에 놓이는지 본다
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const { later, now } = await v.ssrLoadModule('/src/sections/namhangang-distance.ts'), { KEPT, namhangang } = await v.ssrLoadModule('/src/sections/namhangang.ts'), { IPOBO } = await v.ssrLoadModule('/src/sections/namhangang-weirs.ts'), { STARTS } = await v.ssrLoadModule('/src/routes/starts.ts'), { before, LOOP, onto } = await v.ssrLoadModule('/src/sections/namhangang-seomgang.ts'), { Route } = await v.ssrLoadModule('/src/core/route.ts');
const read = async (f) => JSON.parse(await readFile(f, 'utf8')), route = await read('public/data/namhangang/route.json'), table = await read('src/sections/namhangang-moved.json');
/** [번호, 옮기기 전 거리, x, z]: 참고 자료 지점 89곳. x, z 는 지점 좌표를 그대로 옮긴 값 */
const points = await read('tests/fixtures/namhangang-points.json');
const P = Array.from({ length: route.p.length / 3 }, (_, i) => [route.p[i * 3], route.p[i * 3 + 2]]), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
const at = (s) => { let i = 1; while (i < P.length - 1 && D[i] < s) i++; const t = Math.min(1, Math.max(0, (s - D[i - 1]) / (D[i] - D[i - 1] || 1))); return [0, 1].map((k) => P[i - 1][k] + (P[i][k] - P[i - 1][k]) * t); };

test('참고 자료 지점의 거리를 바꿔도 지도 위의 자리는 0.5m 안에서 같다(길을 바로잡은 4번은 8m, 59번은 1.5m)', () => {
  assert.equal(points.length, 89); // 4번은 2015년 참고 자료의 자리다. 그 뒤 제2팔당대교 공사로 길이 강 쪽으로 7.3m 옮겨졌다. 59번은 신원역 앞 노선을 포장 자전거길 가운데로 옮긴 자리다(namhangang-bends.json)
  for (const [n, s, x, z] of points) { if (n === 1) continue; const [a, b] = at(now(s)), d = Math.hypot(a - x, b - z); assert.ok(d < (n === 4 ? 8 : n === 59 ? 1.5 : 0.5), `${n}번: ${d.toFixed(2)}m`); }
});
test('거리 바꿈은 늘 커지는 방향이고, 확인받은 구간은 자기 자리에서 시작하고 끝난다', () => {
  for (let s = 1; s < 24760; s += 7) assert.ok(now(s + 7) > now(s));
  const own = route.parts.find((p) => p.own); assert.deepEqual([own.from, own.to], [KEPT.from, KEPT.to]); assert.equal(KEPT.to - KEPT.from, 6324);
});
test('일방통행 네 곳을 모두 바른 줄로 달리고, 반대쪽 줄은 늘 왼쪽에 있다', () => {
  assert.equal(table.lanes.length, 4);
  for (const q of table.lanes) { assert.ok(q.back.every(([, l]) => l < 0.05)); /* 2.95~3.0km 는 OSM 에 두 줄이지만 참고 자료(2015-06)에는 한 길뿐이라 반대쪽 줄을 그리지 않는다(namhangang-0-128.ts) */ assert.equal(namhangang.wayside.some((w) => w.kind === 'path' && w.pts[0][0] === q.back[0][0]), q.from !== 2950.2); }
});
test('가이드에 적힌 거리는 화면에 보이는 자리(0.1km)까지 바뀌지 않는다', () => { for (let s = 0; s < 24760; s += 50) assert.ok(Math.abs(now(s) - s) < 10); });

// --- 40.3km 노선을 양평 레포츠공원을 도는 길로 옮긴 뒤 ---
const east = await read('tests/fixtures/namhangang-points-east.json');
const near = (x, z) => { let best = [1e9, 0]; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], L = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - P[i - 1][0]) * dx + (z - P[i - 1][1]) * dz) / L)), d = Math.hypot(P[i - 1][0] + dx * t - x, P[i - 1][1] + dz * t - z); if (d < best[0]) best = [d, D[i - 1] + t * Math.sqrt(L)]; } return best; };
const xz = (la, lo) => [(lo - 127.31) * 111320 * Math.cos((37.538 * Math.PI) / 180), -(la - 37.538) * 110988];
test('24.7~50km 의 참고 자료 지점은 노선을 옮긴 뒤에도 땅 위의 같은 자리에 있다', () => {
  assert.equal(east.length, 86);
  for (const [n, s, x, z] of east) { const [a, b] = at(later(s)), d = Math.hypot(a - x, b - z); assert.ok(d < 0.5, `${n}번: ${d.toFixed(2)}m`); if (s > 40400) assert.ok(Math.abs(later(s) - s - 882.79) < 0.02, `${n}번`); if (s < 40140) assert.ok(Math.abs(later(s) - s) < 0.02, `${n}번`); }
});
test('40.3km 뒤의 이포보, 바로가기, 출발 지점, 전체 거리가 모두 옮긴 뒤의 거리를 쓴다', () => {
  const last = D[D.length - 1];
  assert.equal(route.length, 128400); assert.ok(last - route.length < 4); assert.equal(route.parts.at(-1).to, route.length);
  const [d, s] = near(IPOBO.x, IPOBO.z); assert.ok(d < 3); assert.ok(Math.abs(s - later(43228)) < 8, `이포보 인증센터 ${s}`);
  const poi = (id) => namhangang.pois.find((p) => p.id === id); for (const [id, was] of [['ipobo', 43530], ['runway', 49435]]) assert.ok(Math.abs(poi(id).s - was - 882.79) < 0.02, id);
  const start = STARTS.namhangang.find((q) => q.name === '이포보'); assert.ok(Math.abs(start.s - s) < 30, `출발 ${start.s}`);
  for (const q of STARTS.namhangang) assert.ok(q.s <= route.length); for (const p of namhangang.pois) assert.ok(p.s <= route.length);
  // 길 높이 표의 가장 높은 자리(보 어귀)와 보 앞 다리 표시도 함께 옮겨졌는지
  const top = namhangang.grades[0].reduce((a, b) => (b[1] > a[1] ? b : a)); const [hx, hz] = at(top[0]); assert.ok(Math.hypot(hx - IPOBO.x, hz - IPOBO.z) < 330);
  // 노선이 67.6km(새 거리 68,476m)까지 늘어 여주보와 강천보 인증센터를 지난다. 두 곳 모두 길가에 있어야 한다
  for (const [la, lo] of [[37.326437, 127.605239], [37.27718, 127.681021]]) assert.ok(near(...xz(la, lo))[0] < 25);
});
test('노면은 새로 도는 길에서도 끊기지 않고 겹치지 않는다', () => { const l = namhangang.paths.filter((p) => p.to > 39000 && p.from < 43000); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i].from - l[i - 1].to) < 0.02, `${l[i - 1].to} ${l[i].from}`); });

// --- 80.26km 에 섬강교 뒤의 고리를 넣은 뒤 ---
test('섬강교 고리 뒤의 노선은 넣기 전 거리로 100m 마다 지도 위의 같은 자리에 있다', async () => {
  const course = new Route(route.p, route.bridge), list = await read('tests/fixtures/namhangang-before-seomgang.json'); assert.equal(LOOP % 4, 0); assert.deepEqual(route.loops.map((q) => q[2]), [LOOP]);
  for (const [s, x, z] of list) { const p = course.at(onto(s)), d = Math.hypot(p.x - x, p.z - z); assert.ok(d < 0.2, `${s}m: ${d.toFixed(2)}m`); assert.ok(Math.abs(before(onto(s)) - s) < 1e-6); }
  // 고리는 다리 위를 한 번, 그 밑을 한 번 지난다
  assert.ok(course.unders.some((u) => u.from < 80664 && u.to > 80664)); assert.ok(course.isBridge(80240) && !course.isBridge(80664));
  const a = course.at(80664), up = course.within(a.x, a.z, 80200, 80300); assert.ok(up.d < 4 && up.y - a.y > 8);
});
test('노면은 섬강교 고리에서도 끊기지 않고 겹치지 않는다', () => { const l = namhangang.paths.filter((p) => p.to > 79000 && p.from < 82500); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i].from - l[i - 1].to) < 0.02, `${l[i - 1].to} ${l[i].from}`); });
test('안내 글의 80.3km 뒤 거리는 달리는 노선의 거리와 같다', async () => {
  const g = await read('public/data/guide/namhangang.json'), KX = 111320 * Math.cos((37.538 * Math.PI) / 180), bad = [];
  const seek = (o) => { if (!o || typeof o !== 'object') return; for (const v of Object.values(o)) seek(v); if (typeof o.km !== 'number' || o.km < 80.3 || !o.위도) return;
    const x = (o.경도 - 127.31) * KX, z = (37.538 - o.위도) * 110988, near = (s) => { const [a, b] = at(s); return Math.hypot(a - x, b - z); }; let best = o.km * 1000; for (let s = o.km * 1000 - 600; s <= Math.min(D.at(-1), o.km * 1000 + 600); s += 5) if (near(s) < near(best)) best = s; if (Math.abs(best / 1000 - o.km) > 0.06) bad.push(`${o.이름 ?? o.한줄} ${o.km} ${best}`); };
  seek(g); assert.deepEqual(bad, []); assert.equal(g.끝.km, +(D.at(-1) / 1000).toFixed(1));
});
