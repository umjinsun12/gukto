// 건물 자리표에 적은 모형이 그 노선의 모형 파일에 있는지. 하나라도 없으면 그 자리의 조각이 통째로 만들어지지 않는다
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const { HOUSES } = await v.ssrLoadModule('/src/core/house-sites.ts');

for (const [id, all] of Object.entries(HOUSES)) for (const kit of new Set(all.map((q) => q.kit ?? id))) test(`${id}: 자리표의 건물 모형이 모두 있다 (${kit})`, async () => {
  const list = all.filter((q) => (q.kit ?? id) === kit);
  const b = await readFile(`public/models/${kit}-buildings.glb`), head = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const have = new Set(head.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name.slice(0, n.name.lastIndexOf('_'))));
  assert.deepEqual([...new Set(list.map((q) => q.model))].filter((m) => !have.has(m)), []);
});
