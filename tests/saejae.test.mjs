// 새재 노선 시험: 조각이 이어지는지, 고개의 오르막이 살아 있고 그 밖에 가짜 비탈이 없는지, 땅이 길을 덮지 않는지, 물 높이와 강 쪽이 맞는지
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const load = (f) => v.ssrLoadModule(f), json = async (f) => JSON.parse(await readFile(f, 'utf8'));
const { Route } = await load('/src/core/route.ts'), { TerrainField } = await load('/src/core/terrain-field.ts'), { shiftDef } = await load('/src/sections/shift.ts'), { toLocal } = await load('/src/core/math.ts');
const { saejae } = await load('/src/sections/saejae.ts'), { STARTS } = await load('/src/routes/starts.ts'), { placeCerts } = await load('/src/core/certs.ts'), { CERT_CENTERS } = await load('/src/sections/cert-centers.ts');
const F = await json('public/data/saejae/route.json'), CFG = await json('scripts/routes/saejae.json'), course = new Route(F.p, F.bridge);
// 앱(sections/registry.ts)과 같은 순서: 전체 노선에 단면을 넣고 조각마다 잘라 쓴다
course.setEdges((await load('/src/sections/path-edges.ts')).pathEdges(saejae.paths));
const parts = await Promise.all(F.parts.map(async (p, i) => {
  const vector = await json(`public/data/saejae/${p.dir}/vector.json`), bin = await readFile(`public/data/saejae/${p.dir}/terrain.bin`), n = vector.grid.w * vector.grid.h, ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), route = course.cut(...p.span);
  const data = { def: shiftDef(saejae, ...p.span, course.length), vector, height: new Int16Array(ab, 0, n), shore: new Uint8Array(ab, n * 2, n), cover: new Uint8Array(ab, n * 3, n), part: { index: i, from: p.span[0], route } };
  return { p, vector, field: new TerrainField(data, route) };
}));
/** 사진이 없는 지점과, 다리가 안 보여 다시 찍을 끝점 */
const BLANK = [335,
  // 노선이 아니라 나란한 찻길, 농로, 마을에서 찍어 노선의 단면이 보이지 않는 지점(272~334번). 단면은 이웃 지점을 따른다
  272, 273, 274, 275, 276, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 294, 295, 296, 297, 298, 299, 300, 301, 302, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324, 325, 326, 328, 329, 330, 332, 333, 334];
/** 참고 자료에서 강이 60m 안에 보인 지점의 [노선 거리, 쪽] */
const RIVER = [[2033, 1], [2331, 1], [2629, 1], [2928, 1], [3226, 1], [3524, 1], [3822, 1], [4120, 1], [4418, 1], [4716, 1], [5014, 1], [5313, 1], [5611, 1], [7105, 1], [7405, 1], [7704, 1], [8004, 1], [8902, 1], [9201, 1], [9501, 1], [9800, 1], [10099, 1], [10397, 1], [10695, 1], [11593, 1], [11892, 1], [12191, 1], [12490, 1], [12788, 1], [13086, 1], [13385, 1], [70004.5, 1], [70304.5, 1], [71206.5, -1], [71776.5, -1], [72105.5, -1], [72406.5, -1], [76247.5, -1], [76545.5, -1], [76842.5, -1], [78629.5, -1], [78927.5, -1], [79224.5, -1], [82795.5, -1], [83093.5, -1], [90719.5, -1], [95481.5, -1], [96373.5, -1]];

test('조각과 길 단면은 빈틈없이 이어지고 출발 자리가 노선 안에 있다', () => {
  assert.ok(Math.abs(course.length - 97860) < 8, `${course.length}`); assert.equal(F.tunnels, undefined);
  let s = 0; for (const p of F.parts) { assert.equal(p.from, s); assert.ok(p.span[0] <= Math.max(0, p.from - 330) && p.span[1] >= Math.min(course.length, p.to + 330)); s = p.to; } assert.equal(s, course.length);
  s = 0; for (const q of saejae.paths) { assert.equal(q.from, s, `단면 ${q.from}`); assert.ok(q.l < -0.9 && q.r > 0.9); s = q.to; } assert.ok(s >= course.length - 1);
  const seen = saejae.paths.flatMap((q) => q.seen ?? []); assert.equal(new Set(seen).size, seen.length); assert.deepEqual([...seen, ...BLANK].sort((a, b) => a - b), Array.from({ length: 362 }, (_, i) => i + 1).filter((n) => !(n >= 239 && n <= 268) && n !== 303)); // 239~268번과 303번은 옛 노선의 지점이라 없다
  s = -1; for (const q of STARTS.saejae) { assert.ok(q.s > s && q.s < course.length, q.name); s = q.s; }
});
test('시작점은 남한강 자전거길의 끝과 같은 좌표다', () => {
  // 앱의 노선은 4m 간격이라 끝은 2m 까지 모자랄 수 있다
  const [x, z] = toLocal(F.origin, 36.989413, 127.903385), a = course.at(0); assert.ok(Math.hypot(a.x - x, a.z - z) < 0.5); const [u, w] = toLocal(F.origin, 36.498749, 128.265754), b = course.at(course.length); assert.ok(Math.hypot(b.x - u, b.z - w) < 2);
});
test('인증센터 다섯 곳이 제자리에 있다', () => {
  const c = placeCerts(course, F.origin, CERT_CENTERS);
  assert.deepEqual(c.map((q) => q.def.id), ['tangeumdae', 'suanbo', 'ihwaryeong', 'buljeong', 'sangpunggyo']); [9, 27705, 45349, 67206.5, 97860].forEach((s, i) => assert.ok(Math.abs(c[i].s - s) <= 10, `${c[i].def.id} ${c[i].s}`));
});
test('고개는 실제 높이이고, 그 밖에는 가짜 비탈이 없다', () => {
  // 이화령: 능선 548m(한국민족문화대백과)의 바로 아래를 지난다. 소조령 372m 는 고도 자료로 어림한 값
  const top = (a, b) => { let m = 0; for (let s = a; s < b; s += 10) m = Math.max(m, course.at(s).y); return m; }, up = (a, b) => (course.at(b).y - course.at(a).y) / (b - a);
  assert.ok(Math.abs(top(45000, 45800) - 530) < 4, `이화령 ${top(45000, 45800)}`); assert.ok(Math.abs(top(33500, 34400) - 372) < 5, `소조령 ${top(33500, 34400)}`);
  assert.ok(up(40980, 45330) > 0.055 && up(45480, 48350) < -0.06 && up(31660, 33880) > 0.05);
  const cap = (s) => Math.max(CFG.grade.road, ...CFG.grade.steep.filter(([a, b]) => s > a - 50 && s < b + 50).map((q) => q[2]));
  for (let s = 0; s < course.length - 40; s += 10) { const g = Math.abs(course.at(s + 40).y - course.at(s).y) / 40; assert.ok(g < cap(s) + 0.004, `${s}m ${(g * 100).toFixed(1)}%`); }
});
test('길은 어디서나 그 조각의 수면보다 높고, 강이 참고 자료와 같은 쪽에 있다', () => {
  for (const { p, vector } of parts) for (let s = p.from; s < p.to; s += 10) assert.ok(course.at(s).y > vector.waterLevel + 0.4, `${s}m 길 ${course.at(s).y.toFixed(1)} 물 ${vector.waterLevel}`);
  // 참고 자료에서 달천·영강·낙동강이 바로 옆에 보인 자리 [거리, 쪽]. 물 윤곽이 지도에 있는 0~14km 와 70km 뒤만 본다
  for (const [s, side] of RIVER) {
    const { field } = parts.find(({ p }) => s >= p.from && s < p.to), base = field.data.part.from, wet = (k) => Math.min(...[20, 40, 60, 80, 110, 140, 180].map((d) => { const q = field.route.offset(s - base, k * d); return field.shore(q.x, q.z); }));
    assert.ok(wet(side) < -2, `${s}m 강 쪽에 물이 없다 ${wet(side)}`); assert.ok(wet(-side) > wet(side), `${s}m 강 쪽이 반대다`);
  }
});
test('땅이 길을 덮지 않는다', () => {
  for (const [i, { p, field }] of parts.entries()) { const [a, b] = p.span; for (let s = Math.max(a + 2, p.from - 300); s <= Math.min(b - 2, p.to + 300); s += 3) {
    const c = course.at(s), [l, r] = course.edge(s); assert.ok(Math.abs(field.ground(c.x, c.z) - c.y) < 0.3, `조각 ${i} ${s}m 서는 높이 ${(field.ground(c.x, c.z) - c.y).toFixed(2)}`);
    for (const k of [l + 0.15, 0, r - 0.15]) { const q = course.offset(s, k), h = field.height(q.x, q.z); assert.ok(h < q.y + 0.05, `조각 ${i} ${s}m 옆 ${k.toFixed(1)}: 땅이 길보다 ${(h - q.y).toFixed(2)}m 높다`); }
  } }
});
test('양방향으로 끝까지 달린다: 손으로 몰아도 건물이나 땅에 막히지 않는다', async () => {
  const { RideController } = await load('/src/core/controller.ts'), { createPlayer } = await load('/src/core/player.ts'), { buildingObstacle } = await load('/src/world/buildings.ts');
  const block = parts.map(({ field }) => buildingObstacle(field)), L = course.length;
  for (const dir of [1, -1]) for (const auto of [true, false]) {
    let aim = dir > 0 ? 10 : L - 10, i = dir > 0 ? 0 : parts.length - 1, sec = 0, dev = 0, end = '', far = 0; const c = new RideController(course, parts[i].field, block[i]), p = createPlayer('t', 't', saejae.id, '#fff');
    c.onAutoEnd = (w) => { end = w; }; c.flatKmh = 40; if (auto) c.timeScale = 20; c.teleport(p, dir > 0 ? 8 : L - 8); if (auto) c.setAuto(p, true);
    while (sec < 13000 && (auto ? p.auto : dir > 0 ? aim < L - 50 : aim > 50)) {
      while (!auto && aim > 0 && aim < L && Math.hypot(course.at(aim).x - p.x, course.at(aim).z - p.z) < 4) aim = Math.min(L, Math.max(0, aim + dir));
      const a = course.at(aim), d = Math.atan2(a.x - p.x, a.z - p.z) - p.heading, turn = Math.atan2(Math.sin(d), Math.cos(d));
      c.update(p, auto ? { throttle: 0, steer: 0, sprint: false } : { throttle: Math.abs(turn) > 0.25 && p.speed > 3 ? -1 : 1, steer: Math.max(-1, Math.min(1, -turn * 2.5)), sprint: false }, 1 / 30); sec += 1 / 30; const off = course.nearest(p.x, p.z, 200)?.d ?? 999; if (off > dev) { dev = off; far = p.s; }
      const { p: q } = parts[i]; if (p.s > q.to + 40 && i < parts.length - 1) i++; else if (p.s < q.from - 40 && i) i--; else continue; c.setWorld(parts[i].field, block[i]);
    }
    assert.ok(sec < 13000 && dev < 4 && (!auto || end === 'finish'), `${dir > 0 ? '정' : '역'}방향 ${auto ? '자동' : '손으로'}: ${Math.round(p.s)}m 에서 ${sec.toFixed(0)}초, 벗어남 ${dev.toFixed(1)}m(${Math.round(far)}m)`);
  }
});
