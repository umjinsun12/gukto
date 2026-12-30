// 나무 버팀목 시험: 막대 끝이 포장, 경계석, 배수로를 밟지 않는다
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const K = await v.ssrLoadModule('/src/core/stakes.ts'), { Route } = await v.ssrLoadModule('/src/core/route.ts'), { allSections, pathEdges } = await v.ssrLoadModule('/src/sections/registry.ts'), SECTIONS = await allSections(), { levelRoute, nudgeRoute } = await v.ssrLoadModule('/src/sections/adjust.ts');
const json = async (f) => JSON.parse(await readFile(`public/${f}`, 'utf8'));

for (const d of Object.values(SECTIONS)) test(`${d.id}: 버팀목 끝이 모두 풀밭이나 흙에 닿는다`, async () => {
  const q = d.long ? await json(`${d.dataPath}/route.json`) : (await json(`${d.dataPath}/vector.json`)).route, route = new Route(q.p, q.bridge); nudgeRoute(route, d.nudge); levelRoute(route, d.grades); if (d.paths) route.setEdges(pathEdges(d.paths));
  const hard = K.hardGround(d, route), sets = (d.wayside ?? []).flatMap(K.stakeSets).filter((w) => !route.isBridge(w.s)), bad = [], gone = []; let raw = 0, tight = 0;
  const on = (w, turn, k, d, at = hard(w.s, w.lat)) => K.LEGS[w.kind].filter((g, i) => { const [ds, dl] = K.foot(g, turn, w.size, k?.[i] ?? 1, d?.[i] ?? 0); return at(w.s + ds, w.lat + dl); }).length;
  for (const w of sets) {
    const fit = K.fitStakes(hard, w); raw += on(w, w.turn);
    if (!fit) { gone.push(w); continue; } if (Math.min(...fit.k) < 0.4) tight++;
    if (on(w, fit.turn, fit.k, fit.d)) bad.push(w);
  }
  console.log(`${d.id}: 버팀목 ${sets.length}벌, 맞추기 전 단단한 바닥을 밟던 막대 ${raw}개, 맞춘 뒤 ${bad.length}벌, 세울 흙이 없어 뺀 것 ${gone.length}벌, 바짝 세운 것 ${tight}벌`);
  if (process.env.LIST) console.log(gone.map((w) => `${w.s.toFixed(0)}/${w.lat}`).join(' '));
  assert.equal(bad.length, 0, bad.slice(0, 8).map((w) => `${(w.s / 1000).toFixed(2)}km 옆 ${w.lat}m`).join(', '));
});
