// 낙동강하굿둑 구간 시험: 단면이 이어지는지, 인증센터 자리, 땅이 길을 덮지 않는지, 수문 앞뒤가 물인지, 두 방향으로 끝까지 달리는지, 모형의 크기
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const load = (f) => v.ssrLoadModule(f), json = async (f) => JSON.parse(await readFile(f, 'utf8'));
const { Route } = await load('/src/core/route.ts'), { TerrainField } = await load('/src/core/terrain-field.ts'), { shiftDef } = await load('/src/sections/shift.ts'), { placeCerts } = await load('/src/core/certs.ts'), { CERT_CENTERS } = await load('/src/sections/cert-centers.ts');
const { nakdongHagudduk: def } = await load('/src/sections/nakdong-hagudduk.ts'), { fromDam, pruneDam, DAM } = await load('/src/core/hagudduk-ground.ts');
const F = await json('public/data/nakdong-hagudduk/route.json'), course = new Route(F.p, F.bridge), L = course.length;
course.setEdges((await load('/src/sections/path-edges.ts')).pathEdges(def.paths));
const part = F.parts[0], vector = await json(`public/data/nakdong-hagudduk/${part.dir}/vector.json`), bin = await readFile(`public/data/nakdong-hagudduk/${part.dir}/terrain.bin`), n = vector.grid.w * vector.grid.h, ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
pruneDam(vector, course);
const field = new TerrainField({ def: shiftDef(def, 0, L, L), vector, height: new Int16Array(ab, 0, n), shore: new Uint8Array(ab, n * 2, n), cover: new Uint8Array(ab, n * 3, n), part: { index: 0, from: 0, route: course } }, course);

test('조각 하나가 노선 전체이고 단면이 빈틈없이 이어진다', () => {
  assert.equal(F.parts.length, 1); assert.ok(Math.abs(L - 2972) < 8, `${L}`); assert.equal(F.tunnels, undefined);
  let s = 0; for (const q of def.paths) { assert.equal(q.from, s); assert.ok(q.l < -0.9 && q.r > 0.9); s = q.to; } assert.ok(s >= L - 1);
});
test('인증센터는 노선 끝에서 15m 안에 있다', () => {
  const c = placeCerts(course, F.origin, CERT_CENTERS); assert.deepEqual(c.map((q) => q.def.id), ['nakdonggang-estuary']); assert.ok(L - c[0].s < 10, `${c[0].s}`);
});
test('땅이 길을 덮지 않는다', () => {
  for (let s = 0; s <= L; s += 3) { const [l, r] = course.edge(s); for (const k of [l + 0.15, 0, r - 0.15]) { const q = course.offset(s, k), h = field.height(q.x, q.z); assert.ok(h < q.y + 0.05, `${s}m 옆 ${k}: 땅이 길보다 ${(h - q.y).toFixed(2)}m 높다`); } }
});
test('수문 앞뒤와 갑문 뱃길은 물이고, 둑 양 끝과 광장은 뭍이다', () => {
  const h = (u, w) => field.height(...fromDam(u, w)) - field.water;
  for (let u = -290; u <= 190; u += 20) for (const w of [-30, 0, 20, 60, 100]) assert.ok(h(u, w) < -1, `수문 쪽 ${u},${w}: ${h(u, w).toFixed(1)}`);
  assert.ok(h(-419, -20) < -1 && h(-419, 60) < -1); for (const [u, w] of [[-539, -22], [-560, -58], [-340, -10], [240, -30]]) assert.ok(h(u, w) > 3, `${u},${w}: ${h(u, w).toFixed(1)}`);
  assert.ok(Math.abs(field.height(...fromDam(-505, 20)) - DAM.y + 5.95) < 0.1, '굴다리 바닥');
});
test('양방향으로 끝까지 달린다: 손으로 몰아도 막히지 않는다', async () => {
  const { RideController } = await load('/src/core/controller.ts'), { createPlayer } = await load('/src/core/player.ts'), { buildingObstacle } = await load('/src/world/buildings.ts');
  const block = buildingObstacle(field);
  for (const dir of [1, -1]) for (const auto of [true, false]) {
    let aim = dir > 0 ? 10 : L - 10, sec = 0, dev = 0, end = ''; const c = new RideController(course, field, block), p = createPlayer('t', 't', def.id, '#fff');
    c.onAutoEnd = (w) => { end = w; }; c.flatKmh = auto ? 40 : 30; c.teleport(p, dir > 0 ? 8 : L - 8); if (auto) c.setAuto(p, true);
    while (sec < 1500 && (auto ? p.auto : dir > 0 ? aim < L - 30 : aim > 30)) {
      while (!auto && aim > 0 && aim < L && Math.hypot(course.at(aim).x - p.x, course.at(aim).z - p.z) < 4) aim = Math.min(L, Math.max(0, aim + dir));
      const a = course.at(aim), d = Math.atan2(a.x - p.x, a.z - p.z) - p.heading, turn = Math.atan2(Math.sin(d), Math.cos(d));
      c.update(p, auto ? { throttle: 0, steer: 0, sprint: false } : { throttle: Math.abs(turn) > 0.25 && p.speed > 3 ? -1 : 1, steer: Math.max(-1, Math.min(1, -turn * 2.5)), sprint: false }, 1 / 30); sec += 1 / 30; dev = Math.max(dev, course.nearest(p.x, p.z, 200)?.d ?? 999);
    }
    assert.ok(sec < 1500 && dev < 4 && (!auto || end === 'finish'), `${dir > 0 ? '정' : '역'}방향 ${auto ? '자동' : '손으로'}: ${Math.round(p.s)}m 에서 ${sec.toFixed(0)}초, 벗어남 ${dev.toFixed(1)}m`);
  }
});
test('모형 파일은 10MB 를 넘지 않는다', async () => { assert.ok((await stat('public/models/hagudduk.glb')).size < 10e6); });
