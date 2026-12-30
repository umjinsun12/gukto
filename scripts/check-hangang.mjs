// 한강 구간 점검(화면 없이): node scripts/check-hangang.mjs
//   길 위에 건물이나 낮은 상판이 없는지, 조각이 바뀌는 곳에서 땅이 이어지는지, 양방향 자동 주행이 끝까지 가는지, 가짜 경사가 없는지 본다.
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => v.ssrLoadModule(p);
const { hangang: def } = await load('/src/sections/hangang.ts'), { shiftDef } = await load('/src/sections/shift.ts'), { Route, HALF } = await load('/src/core/route.ts'), { TerrainField } = await load('/src/core/terrain-field.ts');
const { RideController } = await load('/src/core/controller.ts'), { createPlayer } = await load('/src/core/player.ts'), { buildingObstacle } = await load('/src/world/buildings.ts');
const base = `public/${def.dataPath}`, f = JSON.parse(await readFile(`${base}/route.json`, 'utf8')), route = new Route(f.p, f.bridge);
// 게임이 여는 순서와 같다(sections/registry.ts): 참고 자료로 옮긴 줄과 높이를 먼저 건다
const { levelRoute, nudgeRoute } = await load('/src/sections/adjust.ts'); nudgeRoute(route, def.nudge); levelRoute(route, def.grades);
route.setEdges(def.paths.map((q) => ({ from: q.from, to: q.to, l: q.l ?? -HALF, r: q.r ?? HALF, flatL: q.flatL, flatR: q.flatR }))); route.setRings(def.rings);
let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const parts = [];
for (const p of f.parts) {
  const vector = JSON.parse(await readFile(`${base}/${p.dir}/vector.json`, 'utf8')), raw = await readFile(`${base}/${p.dir}/terrain.bin`), bin = new Uint8Array(raw).buffer, n = vector.grid.w * vector.grid.h, [a, b] = p.span, r = route.cut(a, b);
  const data = { def: shiftDef(def, a, b, route.length), vector, height: new Int16Array(bin, 0, n), shore: new Uint8Array(bin, n * 2, n), cover: new Uint8Array(bin, n * 3, n), part: { index: parts.length, from: a, route: r } }, field = new TerrainField(data, r);
  parts.push({ p, field, vector, hit: buildingObstacle(field) });
}
console.log('노선', route.length, 'm, 조각', parts.length);
// 단면이 빈틈없이 이어지는지
ok(def.paths.every((q, i) => !i || Math.abs(q.from - def.paths[i - 1].to) < 1) && def.paths.at(-1).to > route.length, '단면 표가 처음부터 끝까지 이어진다');
// 길을 막는 건물
const block = []; for (const { p, hit } of parts) for (let s = p.from; s < p.to; s += 2) for (const l of [-1.5, 0, 1.5]) { const q = route.offset(s, l); if (hit(q.x, q.z)) block.push(s); }
ok(!block.length, `길 위에 건물 없음 ${[...new Set(block)].slice(0, 12)}`);
// 머리 위 상판과의 틈
let low = 99, at = 0; const tight = [];
for (const { p, vector } of parts) for (const sp of vector.spans) for (let i = 3; i < sp.p.length; i += 3) for (let t = 0; t < 1; t += 0.25) { const x = sp.p[i - 3] + (sp.p[i] - sp.p[i - 3]) * t, z = sp.p[i - 1] + (sp.p[i + 2] - sp.p[i - 1]) * t, y = sp.p[i - 2] + (sp.p[i + 1] - sp.p[i - 2]) * t, h = route.nearest(x, z, sp.w / 2 + 1.5); if (!h || h.s < p.from || h.s > p.to || h.s > 52018) continue; // 끝 170m 는 팔당대교에 붙은 보도 위다
  const gap = y - (sp.m ? 0.7 : 1.9) - h.y; if (gap < low) { low = gap; at = h.s; } if (gap < 3) tight.push(`${Math.round(h.s)}:${gap.toFixed(1)}(${sp.n || sp.w})`); }
ok(!tight.length, `머리 위 틈 최소 ${low.toFixed(1)}m (${Math.round(at)}m 자리) ${[...new Set(tight)].slice(0, 14).join(' ')}`);
// 조각 경계
let jump = 0; for (let i = 1; i < parts.length; i++) for (const l of [-12, -5, 0, 5, 12]) { const q = route.offset(parts[i].p.from, l); jump = Math.max(jump, Math.abs(parts[i].field.height(q.x, q.z) - parts[i - 1].field.height(q.x, q.z))); }
ok(jump < 0.8, `조각 경계의 땅 높이 차 최대 ${jump.toFixed(2)}m`);
// 물이 길을 덮지 않는지, 경사
let dry = 99, up = 0; const steep = []; for (const { p, field } of parts) for (let s = p.from; s < p.to; s += 10) dry = Math.min(dry, route.at(s).y - field.water);
for (let s = 0; s + 60 < route.length; s += 20) { const g = (route.at(s + 60).y - route.at(s).y) / 60; if (Math.abs(g) > 0.03) steep.push(s); if (s % 100 === 0) up += Math.max(0, route.at(Math.min(route.length, s + 100)).y - route.at(s).y); }
// 52030m 뒤는 다리 밑에서 팔당대교 상판(지형 자료 약 33m)으로 오르는 마지막 비탈이라 따로 본다
const RAMP = 52030, odd = steep.filter((s) => !(s > 39180 && s < 40880) && s < RAMP); let ramp = 0; for (let s = RAMP; s + 60 <= route.length; s += 10) ramp = Math.max(ramp, (route.at(s + 60).y - route.at(s).y) / 60); ok(ramp < 0.13, `팔당대교로 오르는 마지막 비탈 가장 가파른 곳 ${(ramp * 100).toFixed(1)}%(60m 평균), 끝 높이 ${route.at(route.length).y.toFixed(1)}m`); ok(dry > 1.5, `길은 물보다 ${dry.toFixed(1)}m 이상 높다`);
ok(odd.length < 12, `암사고개 밖의 3% 넘는 자리(60m 평균) ${odd.length}곳 ${odd.slice(0, 12)} / 오르막 합 ${up.toFixed(0)}m, 고개 ${Math.max(...Array.from({ length: 60 }, (_, i) => route.at(39300 + i * 20).y)).toFixed(1)}m`);
// 자동 주행
for (const dir of [1, -1]) {
  let i = dir > 0 ? 0 : parts.length - 1, end = ''; const c = new RideController(route, parts[i].field, parts[i].hit), me = createPlayer('t', 't', def.id, '#fff'); c.onAutoEnd = (w) => { end = w; }; c.flatKmh = 40; c.timeScale = 20;
  c.teleport(me, dir > 0 ? 8 : route.length - 8); c.setAuto(me, true); let far = 0, n = 0;
  while (!end && n++ < 60000) { c.update(me, { throttle: 0, steer: 0, sprint: false }, 1 / 20); const h = dir < 0 ? route.nearestBack(me.x, me.z, 60) : route.nearest(me.x, me.z, 60); far = Math.max(far, h?.d ?? 60); const j = parts.findIndex(({ p }) => me.s >= p.from && me.s < p.to); if (j >= 0 && j !== i) c.setWorld(parts[(i = j)].field, parts[j].hit); }
  ok(end === 'finish' && far < 3, `${dir > 0 ? '정방향' : '역방향'} 자동 주행: ${end || '못 끝냄'} ${Math.round(me.s)}m, 길에서 최대 ${far.toFixed(2)}m, 주행 시간 ${(c.trip.sec / 60).toFixed(0)}분`);
}
// 손 주행: 앞으로 가기를 누른 채 6.5m 앞을 보고 핸들만 돌린다. 옮긴 노선(17.7~19.9km)에서 막히거나 길을 벗어나는 곳이 없는지 본다
for (const dir of [1, -1]) {
  const [s0, s1] = dir > 0 ? [17600, 19950] : [19950, 17600]; let i = parts.findIndex(({ p }) => s0 >= p.from && s0 < p.to); const c = new RideController(route, parts[i].field, parts[i].hit), me = createPlayer('t', 't', def.id, '#fff'); c.teleport(me, s0);
  if (dir < 0) { const p = route.offset(s0, -0.8); Object.assign(me, { x: p.x, z: p.z, heading: me.heading + Math.PI }); c.dir = -1; } let n = 0, off = 0, at = 0, slow = 99, low = 99, sink = 0;
  while ((s1 - me.s) * dir > 0 && n++ < 14000) {
    const q = route.offset(me.s + dir * 6.5, dir * 0.8), t = q.x - me.x, u = q.z - me.z, a = Math.atan2(t, u) - me.heading, turn = Math.atan2(Math.sin(a), Math.cos(a)); c.update(me, { throttle: 1, steer: Math.max(-1, Math.min(1, -turn * 3)), sprint: false }, 1 / 30);
    const r = route.nearest(me.x, me.z, 60), d = r?.d ?? 60; if (d > off) { off = d; at = me.s; } if (n > 200) slow = Math.min(slow, Math.abs(me.speed)); if (r) { low = Math.min(low, me.y - r.y); sink = Math.max(sink, me.y - r.y); }
    const j = parts.findIndex(({ p }) => me.s >= p.from && me.s < p.to); if (j >= 0 && j !== i) c.setWorld(parts[(i = j)].field, parts[j].hit); }
  ok(n < 14000 && off < 2 && slow > 2 && low > -0.1 && sink < 0.1, `${dir > 0 ? '정방향' : '역방향'} 손 주행 ${s0}~${s1}m: ${Math.round(me.s)}m 까지, 길에서 최대 ${off.toFixed(2)}m(${Math.round(at)}m), 가장 느릴 때 ${(slow * 3.6).toFixed(0)}km/h, 길 높이와의 차 ${low.toFixed(2)}~${sink.toFixed(2)}m`);
}
// 고리: 양방향 모두 시계 반대 방향으로 돌고, 섬을 밟지 않으며, 줄이 튀지 않는지. 자동 주행과 손 주행(앞으로 가기만 누름)을 함께 본다. 손 주행은 핸들을 놓은 채라 바퀴가 섬의 낮은 턱에 0.6m까지 걸치는 것은 봐준다
for (const q of def.rings) for (const dir of [1, -1]) for (const hand of [false, true]) {
  const s0 = dir > 0 ? q.from - 30 : q.to + 30, s1 = dir > 0 ? q.to + 25 : q.from - 25, k = parts.findIndex(({ p }) => s0 >= p.from && s0 < p.to), c = new RideController(route, parts[k].field, parts[k].hit), me = createPlayer('t', 't', def.id, '#fff'); c.flatKmh = 18; c.teleport(me, s0);
  if (dir < 0) { const p = route.offset(s0, -0.8); Object.assign(me, { x: p.x, z: p.z, heading: me.heading + Math.PI }); c.dir = -1; } if (!hand) c.setAuto(me, true); me.speed = 4;
  let turn = 0, low = 99, off = 0, hop = 0, spin = 0, out = 0, last = Math.atan2(me.z - q.z, me.x - q.x), n = 0;
  while ((s1 - me.s) * dir > 0 && n++ < 1800) { const x = me.x, z = me.z, y = me.heading, was = me.speed; c.update(me, { throttle: hand ? 1 : 0, steer: 0, sprint: false }, 1 / 30); const r = Math.hypot(me.x - q.x, me.z - q.z), a = Math.atan2(me.z - q.z, me.x - q.x); if (r < q.r + 2.2) turn += Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; low = Math.min(low, r); hop = Math.max(hop, Math.hypot(me.x - x, me.z - z)); const w = me.heading - y; spin = Math.max(spin, Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) * 30); off = Math.max(off, (dir < 0 ? route.nearestBack(me.x, me.z, 60) : route.nearest(me.x, me.z, 60))?.d ?? 60); }
  const isle = q.r - 1.8, name = `고리 ${Math.round(q.from)}m ${dir > 0 ? '정' : '역'}방향 ${hand ? '손' : '자동'}`;
  ok(n < 1800 && turn < -0.5 && low > isle - (hand ? 0.6 : 0) && off < (hand ? 2.6 : 1) && hop < 0.45, `${name}: 시계 반대 방향 ${((-turn * 180) / Math.PI).toFixed(0)}도, 가운데에서 최소 ${low.toFixed(1)}m(섬 ${isle.toFixed(1)}m), 줄에서 최대 ${off.toFixed(2)}m, 한 장면에 최대 ${hop.toFixed(2)}m, 회전 ${((spin * 180) / Math.PI).toFixed(0)}도/초, ${(n / 30).toFixed(0)}초`);
}
await v.close(); process.exit(bad ? 1 : 0);
