// 북한강 노선 시험: 조각이 이어지는지, 가짜 비탈이 없는지, 땅이 길과 터널을 막지 않는지, 물 높이와 강 쪽이 맞는지
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const load = (f) => v.ssrLoadModule(f), json = async (f) => JSON.parse(await readFile(`public/data/${f}`, 'utf8'));
const { Route } = await load('/src/core/route.ts'), { BukhangangField } = await load('/src/world/bukhangang-field.ts'), /* 북한강 터널 천장 높이(bukhangang-tunnel.ts) */ CROWN = 4.9, { BukhangangField: NamhangangField } = await load('/src/world/bukhangang-field.ts'), { joinPart } = await load('/src/sections/namhangang-join.ts');
const { tunnelEdges } = await load('/src/sections/registry.ts'), { bukhangang } = await load('/src/sections/bukhangang.ts'), { STARTS } = await load('/src/routes/starts.ts'), { placeCerts } = await load('/src/core/certs.ts'), { CERT_CENTERS } = await load('/src/sections/cert-centers.ts');
const { rideAt } = await load('/src/sections/bukhangang.levels.ts');
const F = await json('bukhangang/route.json'), course = new Route(F.p, F.bridge), def = { ...bukhangang, tunnels: F.tunnels.map(([from, to, name]) => ({ from, to, name })) };
course.setEdges(tunnelEdges(def)); bukhangang.onRoute(course);
const parts = await Promise.all(F.parts.map(async (p, i) => {
  const vector = await json(`bukhangang/${p.dir}/vector.json`), bin = await readFile(`public/data/bukhangang/${p.dir}/terrain.bin`), n = vector.grid.w * vector.grid.h, j = joinPart(def, course, p, null), ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
  const data = { def: j.def, vector, height: new Int16Array(ab, 0, n), shore: new Uint8Array(ab, n * 2, n), cover: new Uint8Array(ab, n * 3, n), part: { index: i, from: j.from, route: j.route, tails: [] } };
  return { p, vector, field: new BukhangangField(data, j.route) };
}));

test('조각과 길 단면은 빈틈없이 이어지고 출발 자리가 노선 안에 있다', () => {
  assert.ok(Math.abs(course.length - 71365) < 8);
  let s = 0; for (const p of F.parts) { assert.equal(p.from, s); assert.ok(p.span[0] <= Math.max(0, p.from - 330) && p.span[1] >= Math.min(course.length, p.to + 330)); s = p.to; } assert.equal(s, course.length);
  s = 0; for (const q of bukhangang.paths) { assert.equal(q.from, s, `단면 ${q.from}`); s = q.to; } assert.ok(s >= course.length);
  const seen = bukhangang.paths.flatMap((q) => q.seen ?? []); assert.deepEqual([...new Set(seen)].sort((a, b) => a - b), Array.from({ length: 244 }, (_, i) => i + 1));
  s = -1; for (const q of STARTS.bukhangang) { assert.ok(q.s > s && q.s < course.length, q.name); s = q.s; }
});
test('인증센터 네 곳이 제자리에 있다', () => {
  const c = placeCerts(course, F.origin, CERT_CENTERS).map((q) => [q.def.id, Math.round(q.s / 10) * 10]);
  assert.deepEqual(c.map((q) => q[0]), ['balgeun', 'saeteo', 'gyeonggang', 'sinmae']); [0, 14510, 40606, 71372].forEach((s, i) => assert.ok(Math.abs(c[i][1] - s) <= 40, `${c[i]}`));
});
test('가짜 비탈이 없다', () => {
  // 옛 철길 자리는 2.6%, 북한강로가 언덕을 넘는 7~9km 를 뺀 나머지는 5.2% 까지. 다리 위는 5% 까지
  // 경강교 끝의 되돌이 내리막(42.24~42.46km)은 다리에서 강가까지 내려오는 실제 비탈길이라 9% 까지
  for (let s = 0; s < course.length - 40; s += 10) { const g = Math.abs(course.at(s + 40).y - course.at(s).y) / 40, rail = (s > 14560 && s < 16150) || (s > 27956 && s < 30106) || (s > 32620 && s < 38070); assert.ok(g < (rail ? 0.027 : s > 42236 && s < 42456 ? 0.09 : 0.052), `${s}m ${(g * 100).toFixed(1)}%`); }
});
test('길은 어디서나 그 조각의 수면보다 높고, 강이 참고 자료와 같은 쪽에 있다', () => {
  for (const { p, vector } of parts) for (let s = p.from; s < p.to; s += 10) assert.ok(course.at(s).y > vector.waterLevel + 1.5, `${s}m 길 ${course.at(s).y.toFixed(1)} 물 ${vector.waterLevel}`);
  // 참고 자료에서 물이 바로 옆에 보인 자리 [거리, 쪽]
  for (const [s, side] of [[1100, 1], [5480, 1], [9200, 1], [17256, 1], [21056, 1], [43816, -1], [46416, -1], [52616, -1], [56028, 1], [59428, 1], [61528, 1], [64528, 1], [69528, 1]]) {
    const { field } = parts.find(({ p }) => s >= p.from && s < p.to), wet = (k) => Math.min(...[20, 40, 60, 80, 110, 140].map((d) => { const q = course.offset(s, k * d); return field.shore(q.x, q.z); })); assert.ok(wet(side) < -2, `${s}m 강 쪽에 물이 없다 ${wet(side)}`); assert.ok(wet(-side) > wet(side), `${s}m 강 쪽이 반대다`);
  }
});
test('땅이 길을 덮거나 터널을 막지 않는다', () => {
  let tubes = 0;
  for (const [i, { p, field }] of parts.entries()) for (let s = Math.max(0, p.from - 300); s <= Math.min(course.length, p.to + 300); s += 3) {
    rideAt(s); const c = course.at(s), [l, r] = course.edge(s); assert.ok(Math.abs(field.ground(c.x, c.z) - c.y) < 0.3, `조각 ${i} ${s}m 서는 높이`);
    for (const k of [l + 0.15, 0, r - 0.15]) {
      const q = course.offset(s, k), h = field.height(q.x, q.z), tube = def.tunnels.some((t) => s > t.from + 0.5 && s < t.to - 0.5);
      if (!tube) { if (!def.tunnels.some((t) => s > t.from - 1 && s < t.to + 1)) assert.ok(h < q.y + 0.05, `조각 ${i} ${s}m 옆 ${k}: 땅이 길보다 ${(h - q.y).toFixed(2)}m 높다`); }
      else { tubes++; assert.ok(h > q.y + CROWN + 0.8 || field.hole(q.x, q.z) < 0 || h < q.y + 0.05, `조각 ${i} ${s}m 터널 안 땅 ${(h - q.y).toFixed(1)}m`); }
    }
  }
  assert.ok(tubes > 300); assert.deepEqual(F.tunnels.map((t) => t[2]), ['야연터널', '색현터널']);
});
test('밝은광장의 물 밖 땅은 남한강 구간과 같은 높이다', async () => {
  const V = await json('neungnae-yangsu/vector.json'), b = await readFile('public/data/neungnae-yangsu/terrain.bin'), g = V.grid, at = (x, z) => b.readInt16LE(2 * (Math.round((z - g.z0) / g.cell) * g.w + Math.round((x - g.x0) / g.cell))) / 10;
  assert.deepEqual(F.origin, V.origin); const f = parts[0].field, G = f.data.vector.grid; let n = 0, far = 0;
  for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) { const x = G.x0 + i * G.cell, z = G.z0 + j * G.cell, h = f.data.height[j * G.w + i] / 10; const c = course.at(0); if (h < 26 || !(x > g.x0 && z > g.z0 && x < g.x0 + (g.w - 1) * g.cell && z < g.z0 + (g.h - 1) * g.cell) || at(x, z) < 26 || Math.hypot(x - c.x, z - c.z) > 260 || (course.nearest(x, z, 60)?.d ?? 99) < 45) continue; n++; if (Math.abs(h - at(x, z)) > 1.2) far++; }
  assert.ok(n > 200 && far / n < 0.05, `${far}/${n}`);
});
test('양방향으로 끝까지 달린다: 손으로 몰아도 건물이나 땅에 막히지 않는다', async () => {
  const { RideController } = await load('/src/core/controller.ts'), { createPlayer } = await load('/src/core/player.ts'), { buildingObstacle } = await load('/src/world/buildings.ts');
  const block = parts.map(({ field }) => buildingObstacle(field)), L = course.length;
  for (const dir of [1, -1]) for (const auto of [true, false]) {
    let aim = dir > 0 ? 10 : L - 10, i = dir > 0 ? 0 : parts.length - 1, sec = 0, dev = 0, end = ''; const c = new RideController(course, parts[i].field, block[i]), p = createPlayer('t', 't', def.id, '#fff');
    c.onAutoEnd = (w) => { end = w; }; c.flatKmh = 40; if (auto) c.timeScale = 20; c.teleport(p, dir > 0 ? 8 : L - 8); if (auto) c.setAuto(p, true);
    while (sec < 9000 && (auto ? p.auto : dir > 0 ? aim < L - 50 : aim > 50)) {
      // 손으로 몰 때는 앞으로만 가는 목표점(4m 앞)을 보고 핸들을 돌린다. 꺾인 곳에서는 속도를 줄인다
      while (!auto && aim > 0 && aim < L && Math.hypot(course.at(aim).x - p.x, course.at(aim).z - p.z) < 4) aim = Math.min(L, Math.max(0, aim + dir));
      const a = course.at(aim), d = Math.atan2(a.x - p.x, a.z - p.z) - p.heading, turn = Math.atan2(Math.sin(d), Math.cos(d));
      c.update(p, auto ? { throttle: 0, steer: 0, sprint: false } : { throttle: Math.abs(turn) > 0.25 && p.speed > 3 ? -1 : 1, steer: Math.max(-1, Math.min(1, -turn * 2.5)), sprint: false }, 1 / 30); sec += 1 / 30; dev = Math.max(dev, course.nearest(p.x, p.z, 200)?.d ?? 999);
      const { p: q } = parts[i]; if (p.s > q.to + 40 && i < parts.length - 1) i++; else if (p.s < q.from - 40 && i) i--; else continue; c.setWorld(parts[i].field, block[i]);
    }
    assert.ok(sec < 9000 && dev < 4 && (!auto || end === 'finish'), `${dir > 0 ? '정' : '역'}방향 ${auto ? '자동' : '손으로'}: ${Math.round(p.s)}m 에서 ${sec.toFixed(0)}초, 벗어남 ${dev.toFixed(1)}m`);
  }
});
