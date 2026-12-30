// 길 위로 넘어온 풀과 덤불 점검
// URL=http://... node scripts/check-overgrow.mjs <노선> [처음 m=0] [끝 m] [간격 m=18]
// 달리는 자리마다 둘레 7m 의 잎 모형(심은 자리마다 하나인 InstancedMesh)의 꼭짓점이 포장 안쪽으로 얼마나 들어왔는지 잰다.
// 노선과 나란한 옆길(sections/hangang-*.ts 의 yards.ways)도 같은 잣대로 재되, 옆길은 1m 높이까지만 보고 찻길(dark)은 뺀다. 길마다 가운데 선과 반폭을 world/hangang-yards.ts 가 남긴다
// CARS=1 을 주면 위의 검사 대신 노선 45m 안의 지도 찻길(field.roads)을 3m 마다 재어, 노면 위 0.12~1.6m 의 잎이 노면 폭의 절반을 넘게 덮은 토막을 적는다. 간격은 쓰지 않고, 노선의 다리 밑은 뺀다. 먼 풀은 솎고 키워 그리므로 50m 씩 바로 위에서 잰다
// 포장 위 3cm~2.4m 사이만 본다. 포장 끝에서 15cm 넘게 들어온 꼭짓점이 12개를 넘으면 실패로 적는다
import { chromium } from 'playwright-core';
const [route = 'namhangang', from = '0', to = '1e9', step = '18'] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage();
await p.goto(`${process.env.URL ?? 'http://localhost:4173/'}?${route === 'neungnae-yangsu' ? 'section' : 'route'}=${route}`); await p.waitForSelector('#start:enabled', { timeout: 90000 }); await p.click('#start'); await p.waitForFunction(() => window.__gukto, null, { timeout: 90000 });
const L = await p.evaluate(() => window.__gukto.route.length), rows = [];
if (process.env.CARS) {
  const all = [];
  for (let s = +from; s < Math.min(+to, L); s += 50) all.push(...await p.evaluate(async ([s, end]) => {
    const g = window.__gukto; for (let i = 0; i < 12; i++) { if (g.stage.partAt(s) === g.stage.index && Math.abs(g.me.s - s) < 60 && !g.stage.waiting) break; await g.jump(s); await new Promise((q) => setTimeout(q, 120)); }
    const m = g.route.at(Math.min(g.route.length, s + 25)), c = m; Object.assign(g.me, { x: m.x, y: m.y, z: m.z, s: s + 25, speed: 0 }); g.probe.pose = { p: [c.x, c.y + 140, c.z], yaw: 0, pitch: -Math.PI / 2 + 1e-4, fov: 60 }; for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
    const w = g.stage.world, f = w.field, base = w.part?.from ?? 0, P = [], C = 6, grid = new Map();
    f.roads.ways.forEach((q, id) => { if (q.own) return; for (let i = 0; i < q.x.length - 1; i++) { const dx = q.x[i + 1] - q.x[i], dz = q.z[i + 1] - q.z[i], n = Math.hypot(dx, dz), parts = Math.max(1, Math.round(n / 3)); for (let k = 0; k < parts; k++) {
      const u = k / parts, x = q.x[i] + dx * u, z = q.z[i] + dz * u; if (Math.abs(x - c.x) > 100 || Math.abs(z - c.z) > 100) continue; const h = f.route.nearest(x, z, 46); if (!h || h.d > 45 || h.bridge) continue; const at = h.s + base; if (at < s || at >= Math.min(end, s + 50)) continue;
      const e = f.route.edge(h.s); if (h.lateral > e[0] - q.half && h.lateral < e[1] + q.half) continue; P.push({ id, k: q.k, half: q.half, x, z, y: q.y[i] + (q.y[i + 1] - q.y[i]) * u, tx: dx / n, tz: dz / n, s: Math.round(at), l: h.lateral, hit: new Set() }); } } });
    P.forEach((q, i) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = `${Math.floor(q.x / C) + a},${Math.floor(q.z / C) + b}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(i); } });
    w.scene.updateMatrixWorld(); if (P.length) w.scene.traverse((o) => { const M = [].concat(o.material ?? [])[0]; if (!o.isInstancedMesh || !(M.alphaTest > 0) || (M.alphaMap && !M.map) || Object.hasOwn(o, 'onBeforeShadow') || !o.count) return; for (let u = o; u; u = u.parent) if (!u.visible) return;
      const G = o.geometry.attributes.position, A = o.instanceMatrix.array, W = o.matrixWorld.elements, jump = Math.max(1, Math.floor(G.count / 60));
      for (let i = 0; i < o.count; i++) { const e = A.subarray(i * 16, i * 16 + 16), ox = e[12] + W[12], oz = e[14] + W[14]; if (Math.abs(ox - c.x) > 110 || Math.abs(oz - c.z) > 110) continue;
        for (let k = 0; k < G.count; k += jump) { const x = G.getX(k), y = G.getY(k), z = G.getZ(k), X = e[0] * x + e[4] * y + e[8] * z + ox, Y = e[1] * x + e[5] * y + e[9] * z + e[13] + W[13], Z = e[2] * x + e[6] * y + e[10] * z + oz;
          let best = null, least = 99; for (const I of grid.get(`${Math.floor(X / C)},${Math.floor(Z / C)}`) ?? []) { const q = P[I]; if (Math.abs((X - q.x) * q.tx + (Z - q.z) * q.tz) > 1.6) continue; const l = -(X - q.x) * q.tz + (Z - q.z) * q.tx; if (Math.abs(l) < q.half - 0.3 && Math.abs(l) < least) { least = Math.abs(l); best = [q, l]; } }
          if (best && Y - best[0].y > 0.12 && Y - best[0].y < 1.6) best[0].hit.add(Math.floor(best[1])); } } });
    return P.map((q) => [q.s, +q.l.toFixed(1), q.k, q.id, +(q.hit.size / Math.max(1, Math.floor(2 * q.half - 0.6))).toFixed(2), Math.round(q.x), Math.round(q.z), base]); }, [s, Math.min(+to, L)]));
  await b.close(); const cars = [], last = new Map(), deep = all.filter((r) => r[4] >= 0.5).sort((x, y) => x[0] - y[0]);
  for (const r of deep) { const k = `${r[7]} ${r[3]}`, e = last.get(k); if (e && r[0] - e.b <= 30) { e.b = r[0]; e.n++; e.l0 = Math.min(e.l0, r[1]); e.l1 = Math.max(e.l1, r[1]); } else { const q = { a: r[0], b: r[0], n: 1, k: r[2], l0: r[1], l1: r[1], x: r[5], z: r[6] }; last.set(k, q); cars.push(q); } }
  const long = cars.filter((e) => e.n >= 3); for (const e of long) console.log(`  ${e.a}~${e.b}m 옆 ${e.l0}~${e.l1}m 덮인 길이 ${e.n * 3}m (${e.x}, ${e.z}) ${e.k}`);
  console.log(long.length ? 'FAIL' : 'PASS', `${route} 옆 찻길 ${all.length * 3}m 가운데 잎이 덮은 곳 ${long.length}토막 ${long.reduce((n, e) => n + e.n * 3, 0)}m`); process.exit(long.length ? 1 : 0);
}
for (let s = +from; s < Math.min(+to, L); s += 900) rows.push(...await p.evaluate(async ([a, z, step]) => {
  const g = window.__gukto, out = [], tick = () => new Promise(requestAnimationFrame); let seen = null, fresh = null, list = [], ways = [];
  for (let s = a; s < z; s += step) {
    if (Math.abs(g.me.s - s) > 900 || g.stage.partAt(s) !== g.stage.index) await g.jump(s); while (g.stage.waiting) await new Promise((q) => setTimeout(q, 30));
    const w = g.stage.world, R = w.route, base = w.part?.from ?? 0, m = g.route.at(s); Object.assign(g.me, { x: m.x, y: m.y, z: m.z, s, speed: 0 }); g.probe.pose = { p: [m.x, m.y + 1.85, m.z], yaw: Math.atan2(-m.tx, -m.tz), pitch: 0, fov: 91 }; await tick(); if (fresh !== w) { fresh = w; for (let i = 0; i < 40; i++) await tick(); }
    if (w !== seen) { seen = w; ways = []; } { /* 풀 포기(world/grass.ts)는 다가갈 때 칸마다 새로 만들어지므로 자리마다 목록을 다시 뽑는다. 조각마다 한 번만 뽑으면 나중에 생긴 풀을 보지 못한다 */ list = []; if (!ways.length) w.scene.traverse((o) => o.userData.ways && ways.push(...o.userData.ways)); w.scene.updateMatrixWorld(); /* 그림자에만 쓰는 사본(world/scatter.ts 의 casts)은 화면에 그리지 않으므로 뺀다. 함께 세면 같은 나무를 두세 번 센다 */ w.scene.traverse((o) => { if (o.isInstancedMesh && o.material.alphaTest > 0 && !(o.material.alphaMap && !o.material.map) /* 철망 울타리는 잎이 아니다 */ && !Object.hasOwn(o, 'onBeforeShadow')) list.push(o); }); }
    const sides = [-1, -0.5, 0, 0.5, 1].map((k) => s + (k * step) / 2).map((q) => (q >= base && q <= base + R.length ? R.edge(q - base) : g.route.edge(Math.min(g.route.length, Math.max(0, q))))), l = Math.max(...sides.map((q) => q[0])), r = Math.min(...sides.map((q) => q[1])), hit = [0, 0], deep = [0, 0]; const l0 = l, r0 = r; let sHit = 0, sDeep = 0, tall = 0;
    // 이 자리 둘레의 옆길 마디
    const near = ways.flatMap((q) => q.p.slice(1).flatMap((b, i) => { const a = q.p[i], x = (a[0] + b[0]) / 2 - m.x, z = (a[2] + b[2]) / 2 - m.z; return Math.abs(x * m.tx + z * m.tz) <= step / 2 + 1 && Math.abs(-x * m.tz + z * m.tx) < 20 ? [{ a, b, h: q.h, x: a[0], z: a[2], tx: (b[0] - a[0]), tz: (b[2] - a[2]), n: Math.hypot(b[0] - a[0], b[2] - a[2]) }] : []; }));
    /** 옆길 안쪽으로 들어온 깊이. 밖이면 0 */
    const inSide = (x, y, z) => { for (const q of near) { const u = ((x - q.x) * q.tx + (z - q.z) * q.tz) / q.n / q.n; if (u < 0 || u > 1) continue; const l = Math.abs(-(x - q.x) * q.tz + (z - q.z) * q.tx) / q.n, up = y - (q.a[1] + (q.b[1] - q.a[1]) * u); if (l < q.h - 0.15 && up > 0.03 && up < 1) return q.h - l; /* 달리는 길과 옆길 사이의 좁은 틈에서 45cm 넘게 자란 풀은 옆길을 가린다 */ const v = -(x - m.x) * m.tz + (z - m.z) * m.tx, c = -(q.x - m.x) * m.tz + (q.z - m.z) * m.tx; if (up > 0.45 && up < 1.2 && Math.abs(c) < 6.5 && Math.sign(c) === Math.sign(v) && Math.abs(v) > (c < 0 ? -l0 : r0) && Math.abs(v) < Math.abs(c)) tall++; } return 0; };
    list.forEach((o) => { if (!o.visible || !o.count) return; for (let u = o; u; u = u.parent) if (!u.visible) return;
      const P = o.geometry.attributes.position, A = o.instanceMatrix.array, W = o.matrixWorld.elements, n = P.count, jump = Math.max(1, Math.floor(n / 160)); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const S = o.geometry.boundingSphere, reach = S.radius + S.center.length();
      for (let i = 0; i < o.count; i++) { const e = A.subarray(i * 16, i * 16 + 16), ox = e[12] + W[12] - m.x, oz = e[14] + W[14] - m.z; if (near.length && Math.abs(ox * m.tx + oz * m.tz) <= step / 2 + 0.5 && Math.abs(-ox * m.tz + oz * m.tx) < 24) { const R1 = reach * Math.hypot(e[0], e[1], e[2]) + 1; if (near.some((q) => Math.hypot((q.a[0] + q.b[0]) / 2 - m.x - ox, (q.a[2] + q.b[2]) / 2 - m.z - oz) < q.h + q.n / 2 + R1)) for (let k = 0; k < n; k += jump) { const x = P.getX(k), y = P.getY(k), q = P.getZ(k), d = inSide(e[0] * x + e[4] * y + e[8] * q + ox + m.x, e[1] * x + e[5] * y + e[9] * q + e[13] + W[13], e[2] * x + e[6] * y + e[10] * q + oz + m.z); if (d > 0.15) { sHit++; if (d > sDeep) sDeep = d; } } } if (Math.abs(ox * m.tx + oz * m.tz) > step / 2 + 0.5 || Math.abs(-ox * m.tz + oz * m.tx) > 7) continue; const at = -ox * m.tz + oz * m.tx, far = reach * Math.hypot(Math.max(Math.abs(e[0]), Math.abs(e[8])), Math.max(Math.abs(e[4]), Math.abs(e[5])), Math.max(Math.abs(e[2]), Math.abs(e[10]))); if (at < 0 ? at + far < l + 0.15 : at - far > r - 0.15) continue;
        for (let k = 0; k < n; k += jump) { const x = P.getX(k), y = P.getY(k), q = P.getZ(k), wx = e[0] * x + e[4] * y + e[8] * q + ox, wy = e[1] * x + e[5] * y + e[9] * q + e[13] + W[13] - m.y, wz = e[2] * x + e[6] * y + e[10] * q + oz; if (wy < 0.03 || wy > 2.4 || Math.abs(wx * m.tx + wz * m.tz) > step / 2) continue;
          const lat = -wx * m.tz + wz * m.tx, rough = lat < 0 ? lat - l : r - lat; if (rough <= 0.15) continue;
          // 굽은 길에서 헛짚지 않게, 걸린 꼭짓점만 노선에 투영해 다시 잰다
          const h = g.route.nearest(wx + m.x, wz + m.z, 12); if (!h) continue; /* 노선의 처음과 끝 너머는 길이 없다. 거기 선 풀을 끝 점에 대고 재면 포장을 덮은 것으로 잘못 센다 */ if (h.s < 0.01 || h.s > g.route.length - 0.5) continue; const [hl, hr] = h.s >= base && h.s <= base + R.length ? R.edge(h.s - base) : g.route.edge(h.s), k2 = h.lateral < 0 ? 0 : 1, d = k2 ? hr - h.lateral : h.lateral - hl; if (d > 0.15) { hit[k2]++; if (d > deep[k2]) deep[k2] = d; } } } });
    out.push([Math.round(s), ...hit, +deep[0].toFixed(2), +deep[1].toFixed(2), sHit, +sDeep.toFixed(2), tall]);
  } return out; }, [s, Math.min(s + 900, +to, L), +step]));
await b.close(); if (process.env.OUT) (await import('node:fs')).writeFileSync(process.env.OUT, rows.map((r) => r.join(' ')).join('\n')); let bad = 0; const runs = [];
// 참고 자료에서 실제로 길 위로 넘어온 자리만 예외로 둔다. side 0 왼쪽, 1 오른쪽. deep 보다 깊으면 예외에서도 실패다
const REAL = [
  { route: 'namhangang', side: 1, from: 10262, to: 10300, deep: 0.45, why: '37번 자료: 오른쪽 난간의 덩굴이 포장 끝을 덮었다' },
  { route: 'namhangang', side: 0, from: 10352, to: 10372, deep: 0.6, why: '38번 자료: 왼쪽 난간까지 올라온 떨기나무가 다리 들머리로 넘어왔다' },
];
for (const k of [0, 1]) for (const r of rows) { if (r[1 + k] <= 12) continue; const real = REAL.find((q) => q.route === route && q.side === k && r[0] >= q.from && r[0] <= q.to && r[3 + k] <= q.deep); if (real) { console.log(`  예외 ${r[0]}m ${k ? '오른쪽' : '왼쪽'} ${r[3 + k]}m (${real.why})`); continue; } bad++; const e = runs.at(-1); if (e && e.k === k && r[0] - e.b < +step * 2.5) { e.b = r[0]; e.n = Math.max(e.n, r[1 + k]); e.d = Math.max(e.d, r[3 + k]); } else runs.push({ k, a: r[0], b: r[0], n: r[1 + k], d: r[3 + k] }); }
for (const e of runs) console.log(`  ${e.a}~${e.b}m ${e.k ? '오른쪽' : '왼쪽'} 꼭짓점 ${e.n}, 가장 깊이 ${e.d}m`);
const side = rows.filter((r) => r[5] > 12); for (const r of side) console.log(`  ${r[0]}m 옆길 꼭짓점 ${r[5]}, 가장 깊이 ${r[6]}m`); bad += side.length;
const veil = rows.filter((r) => r[7] > 40); if (veil.length) console.log(`  참고: 두 길 사이 틈의 키 큰 풀 ${veil.map((r) => `${r[0]}m(${r[7]})`).join(' ')}`);
console.log(bad ? 'FAIL' : 'PASS', `${route} ${rows.length}곳 가운데 포장을 덮은 곳 ${bad}`); if (bad) process.exitCode = 1;
