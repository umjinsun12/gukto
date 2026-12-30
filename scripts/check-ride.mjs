// 주행 논리 점검(화면 없이): node scripts/check-ride.mjs
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = (p) => v.ssrLoadModule(p);
const { neungnaeYangsu: def } = await load('/src/sections/neungnae-yangsu.ts');
const { Route } = await load('/src/core/route.ts');
const { setHeights, settleGround } = await load('/src/sections/namhangang-heights.ts'), { KEPT } = await load('/src/sections/namhangang.ts');
const { TerrainField } = await load('/src/core/terrain-field.ts');
const { RideController } = await load('/src/core/controller.ts');
const { createPlayer } = await load('/src/core/player.ts');
const { rng } = await load('/src/core/math.ts');
const { buildingObstacle } = await load('/src/world/buildings.ts');
const vector = JSON.parse(await readFile(`public/${def.dataPath}/vector.json`, 'utf8'));
const bin = new Uint8Array(await readFile(`public/${def.dataPath}/terrain.bin`)).buffer, n = vector.grid.w * vector.grid.h;
const data = { def, vector, height: new Int16Array(bin, 0, n), shore: new Uint8Array(bin, n * 2, n), cover: new Uint8Array(bin, n * 3, n) };
const route = new Route(vector.route.p, vector.route.bridge); setHeights(route, KEPT.from); settleGround(route, vector, data.height, data.cover); const field = new TerrainField(data, route);
let bad = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const mk = () => { const p = createPlayer('t', 't', def.id, '#fff'); return p; };
const idle = { throttle: 0, steer: 0, sprint: false };

console.log('노선', route.length, 'm, 교량', route.bridges.map((b) => `${Math.round(b.from)}~${Math.round(b.to)}`).join(', '));
for (const kmh of [10, 20, 40]) for (const dir of [1, -1]) {
  const times = [];
  for (const [scale, fps] of [[1, 60], [1, 20], [5, 60], [20, 60], [20, 20]]) {
    const c = new RideController(route, field, buildingObstacle(field)), p = mk();
    let end = '';
    c.onAutoEnd = (w) => { end = w; };
    c.flatKmh = kmh; c.timeScale = scale;
    c.teleport(p, dir > 0 ? 8 : route.length - 8);
    c.setAuto(p, true);
    let real = 0, dev = 0; const from = p.s, want = c.eta(from, c.goal);
    while (p.auto && real < 4000) { c.update(p, idle, 1 / fps); real += 1 / fps; dev = Math.max(dev, route.nearest(p.x, p.z, 500).d); }
    times.push(c.trip.sec);
    ok(end === 'finish' && dev < 2 && Math.abs(c.trip.sec - want) < 0.5 && Math.abs(real * scale - want) < scale / fps + 0.5 && Math.abs(c.trip.dist - Math.abs(c.goal - from)) < 0.5,
      `자동 ${kmh}km/h ${dir > 0 ? '정방향' : '역방향'} ${scale}배 ${fps}fps: 주행 ${c.trip.sec.toFixed(1)}초(예상 ${want.toFixed(1)}), 실제 ${real.toFixed(1)}초, ${c.trip.dist.toFixed(0)}m, 최대 이탈 ${dev.toFixed(2)}m`);
  }
  const simple = (route.length - 10) / (kmh / 3.6);
  ok(Math.max(...times) - Math.min(...times) < 0.5 && times[0] >= simple * 0.97 && times[0] < simple * 1.15, `  배속·프레임 수와 무관하게 같은 시간, 단순 계산 ${simple.toFixed(0)}초 대비 ${(times[0] / simple).toFixed(3)}배`);
}
{ // 길에서 벗어난 곳에서 자동 주행을 켜면 길로 돌아온다
  const c = new RideController(route, field, buildingObstacle(field)), p = mk();
  c.teleport(p, 1500); const q = route.offset(1500, 6); Object.assign(p, { x: q.x, z: q.z }); c.timeScale = 20; c.setAuto(p, true);
  for (let i = 0; i < 600; i++) c.update(p, idle, 1 / 60);
  ok(route.nearest(p.x, p.z, 50).d < 1.5 && p.s > 1500, `길 밖 6m에서 자동 주행 → 길로 복귀 (s=${p.s.toFixed(0)})`);
  c.update(p, { throttle: 0, steer: 1, sprint: false }, 1 / 60); ok(!p.auto, '조작하면 자동 주행 해제');
}
// 가장 빠를 때도 자동·수동 모두 길에서 벗어나지 않고 끝까지 간다
for (const dir of [1, -1]) {
  const c = new RideController(route, field, buildingObstacle(field)), p = mk(); c.flatKmh = 40; c.timeScale = 20; c.teleport(p, dir > 0 ? 8 : route.length - 8); c.setAuto(p, true);
  let dev = 0, real = 0, top = 0, end = ''; c.onAutoEnd = (w) => { end = w; }; const want = c.eta(p.s, c.goal);
  while (p.auto && real < 900) { c.update(p, idle, 1 / 30); real += 1 / 30; dev = Math.max(dev, route.nearest(p.x, p.z, 500).d); top = Math.max(top, p.speed * 3.6); }
  ok(end === 'finish' && dev < 2 && Math.abs(c.trip.sec - want) < 0.5, `자동 40km/h 20배 ${dir > 0 ? '정' : '역'}방향: ${c.trip.sec.toFixed(1)}초, 최고 ${top.toFixed(0)}km/h, 최대 이탈 ${dev.toFixed(2)}m`);
  const m = new RideController(route, field, buildingObstacle(field)), q = mk(); m.flatKmh = 40; m.teleport(q, dir > 0 ? 8 : route.length - 8); dev = top = real = 0;
  while ((dir > 0 ? q.s < route.length - 60 : q.s > 60) && real < 900) { m.update(q, { throttle: 1, steer: 0, sprint: true }, 1 / 30); real += 1 / 30; dev = Math.max(dev, route.nearest(q.x, q.z, 500).d); top = Math.max(top, q.speed * 3.6); }
  ok(real < 900 && dev < 3 && top <= 72.5, `수동 최고 속도 ${dir > 0 ? '정' : '역'}방향: ${real.toFixed(0)}초, 최고 ${top.toFixed(0)}km/h, 최대 이탈 ${dev.toFixed(2)}m`);
}
// 무작위 수동 조작: 물에 빠지거나, 교량 밖으로 나가거나, 값이 깨지면 실패
const r = rng(3);
let wet = 0, off = 0, nan = 0, far = 0;
for (let k = 0; k < 60; k++) {
  const c = new RideController(route, field, buildingObstacle(field)), p = mk();
  c.flatKmh = 40;
  c.teleport(p, r() * route.length);
  const input = { throttle: 1, steer: 0, sprint: true };
  for (let i = 0; i < 1800; i++) {
    if (i % 40 === 0) { input.steer = r() < 0.4 ? 0 : r() * 2 - 1; input.throttle = r() < 0.9 ? 1 : -1; }
    c.update(p, input, 1 / 30);
    const h = route.nearest(p.x, p.z, 600);
    if (![p.x, p.y, p.z, p.speed, p.heading].every(Number.isFinite)) nan++;
    if (!h || h.d > 262) far++;
    else if (h.bridge && h.d < 3.3 && Math.abs(p.y - h.y) > 1.5) off++;
    if (p.y < field.water) wet++;
  }
}
ok(!nan, '값 이상 없음'); ok(!wet, `물에 빠짐 ${wet}회`); ok(!off, `교량 높이 어긋남 ${off}회`); ok(!far, `경계 밖 ${far}회`);
for (const q of def.pois) {
  const c = new RideController(route, field, buildingObstacle(field)), p = mk();
  c.teleport(p, q.s - 45); for (let i = 0; i < 200; i++) c.update(p, { throttle: 1, steer: 0, sprint: false }, 1 / 60);
  ok(p.speed > 3 && route.nearest(p.x, p.z, 50).d < 2.5, `바로가기 ${q.name}: 도착 후 출발 가능`);
}
await v.close();
process.exit(bad ? 1 : 0);
