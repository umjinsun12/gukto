// 길 이음매 시험: 토막이 바뀌는 자리에서 포장 끝과 줄이 5cm 넘게 뛰지 않는다(모든 노선)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const { allSections, tunnelEdges } = await v.ssrLoadModule('/src/sections/registry.ts'), { namhangangEdges } = await v.ssrLoadModule('/src/sections/namhangang.ts'), { Route } = await v.ssrLoadModule('/src/core/route.ts'), { nudgeRoute } = await v.ssrLoadModule('/src/sections/adjust.ts'), { paveSection } = await v.ssrLoadModule('/src/world/trail.ts');
/** 한도(m). 늦추지 않는다: 넘으면 폭 자료를 고치거나, 참고 자료에서 끊기는 곳이면 PathDef.cut 에 까닭을 적는다 */
const JUMP = 0.05;
const json = async (f) => JSON.parse(await readFile(`public/${f}`, 'utf8')), km = (s) => (s / 1000).toFixed(3);

for (const d of await allSections()) test(`${d.id}: 이음매에서 포장 끝과 줄이 이어진다`, async () => {
  const f = d.long ? await json(`${d.dataPath}/route.json`) : (await json(`${d.dataPath}/vector.json`)).route, R = new Route(f.p, f.bridge); nudgeRoute(R, d.nudge);
  const tunnels = (f.tunnels ?? []).map(([from, to, name]) => ({ from, to, name })); if (d.paths) R.setEdges((d.id === 'namhangang' ? namhangangEdges : tunnelEdges)({ ...d, tunnels }), tunnels);
  const P = R.shape; if (!P) { console.log(`${d.id}: 단면이 하나뿐이라 이음매가 없다`); return; }
  const bad = [], cuts = [], over = []; let before = 0;
  P.seams.forEach((m, j) => {
    if (!j) return; const p = P.pieces[j - 1], n = P.pieces[j];
    assert.ok(Math.abs(p.to - n.from) < 1e-6, `${km(m.s)}km 토막이 겹치거나 비었다`);
    const shown = (q, k) => !['none', 'off'].includes(q[k] ?? 'lane'), drawn = (k) => p[k] === n[k] && shown(p, k);
    const line = (a, b) => (a && b ? Math.abs(a - b) : 0);
    // 잇기 전 자료의 뜀(고침이 하는 일의 크기)
    if (Math.max(Math.abs(p.l - n.l), Math.abs(p.r - n.r), drawn('roleL') ? line(p.lane[1], n.lane[0]) : 0, drawn('roleR') ? line(p.laneR, n.laneR) : 0) > JUMP) before++;
    if (m.cut) { assert.ok(m.cut.trim().length > 3, `${km(m.s)}km 끊는 까닭`); cuts.push(`${km(m.s)} ${m.cut}`); return; }
    // 그리는 코드가 쓰는 두 토막의 끝 단면을 그대로 견준다
    const a = paveSection(R.section(m.s, m.s - 0.01)), b = paveSection(R.section(m.s, m.s + 0.01)), A = R.section(m.s, m.s - 0.01), B = R.section(m.s, m.s + 0.01);
    const jump = { 왼쪽끝: Math.abs(a[1][0] - b[1][0]), 오른쪽끝: Math.abs(a[5][0] - b[5][0]), 왼쪽줄: drawn('roleL') ? Math.abs(A.L - B.L) : 0, 오른쪽줄: drawn('roleR') ? Math.abs(A.R - B.R) : 0 };
    for (const [k, x] of Object.entries(jump)) if (x > JUMP) bad.push(`${km(m.s)}km ${k} ${x.toFixed(2)}m`);
    // 이음매 밖에서 단면이 갑자기 바뀌지 않는지: 옮겨 가는 구간을 5cm 씩 훑는다
    let q = R.section(m.a - 0.05, m.s - 0.01); for (let s = m.a; s <= m.b + 0.05; s += 0.05) { const c = R.section(s, s < m.s ? Math.min(s, m.s - 0.01) : Math.max(s, m.s + 0.01)); for (const k of ['l', 'r']) if (Math.abs(c[k] - q[k]) > JUMP) bad.push(`${km(s)}km ${k} ${Math.abs(c[k] - q[k]).toFixed(2)}m`); q = c; const o = s < m.s ? p : n; if ((shown(o, 'roleL') && c.L < c.l - 0.01) || (shown(o, 'roleR') && c.R > c.r + 0.01)) over.push(`${km(s)}km`); }
    // 다리와 터널 안에서는 폭이 바뀌지 않는다
    for (const h of [...R.bridges, ...tunnels]) if (m.b - m.a > 0.01 && (h.name || m.s < h.from + 16 || m.s > h.to - 16) && Math.min(m.b, h.to) - Math.max(m.a, h.from) > 16) bad.push(`${km(m.s)}km 이 ${h.name ?? '다리'} 안에서 옮겨 간다`);
  });
  console.log(`${d.id}: 이음매 ${P.seams.length - 1}곳, 자료의 폭이나 줄이 ${JUMP * 100}cm 넘게 다른 곳 ${before}곳, 이은 뒤 뛰는 곳 ${bad.length}곳, 일부러 끊은 곳 ${cuts.length}곳${cuts.length ? `(${cuts.join(', ')})` : ''}`);
  // 차로를 가르는 줄(PathDef.mid)을 적은 토막에서는 오가는 두 차로의 달리는 자리(줄에서 0.8m)가 포장 안에 있고, 그 자리가 1m 에 10cm 넘게 옮겨 가지 않는다
  for (const q of P.pieces) if (q.mid) for (let s = q.from - 20; s < q.to + 20; s++) { const m = R.mid(s), [l, r] = R.edge(s); assert.ok(m - 0.8 > l + 0.35 && m + 0.8 < r - 0.35, `${km(s)}km 달리는 자리가 포장 밖`); assert.ok(Math.abs(R.mid(s + 1) - m) < 0.1, `${km(s)}km 달리는 자리가 갑자기 옮겨 간다`); }
  assert.deepEqual(bad, [], '뛰는 곳'); assert.deepEqual(over.slice(0, 5), [], '줄이 포장 밖으로 나갔다');
});

test('길바닥 셰이더의 가장자리 줄은 옮겨 가는 단면(vWr)을 따른다', async () => {
  const src = await readFile('src/world/trail.ts', 'utf8');
  assert.match(src, /bike > 0\.5 \? 1\.5 \+ \(p\.x < 0\.0 \? vWr\.x : vWr\.z\)/, '기본 회색 길의 흰 줄 자리가 박혀 있다');
});
