// 건물 네모가 달리는 길에 걸치면 실패한다. 네모는 화면에 보이지 않는 벽이라, 비스듬한 길을 덮으면 달리다 까닭 없이 멈춘다.
// 여러 채를 한 모형에 담았으면 core/house-sites.ts 의 foot 하나로 덮지 말고 feet 에 채마다 적는다. feet 의 자리와 방위는 세계 기준이다(at 의 방위를 더한 값)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const real = globalThis.fetch; globalThis.fetch = async (u) => { const b = await readFile('public/' + String(u).replace(/^\//, '')).catch(() => null); return new Response(b, { status: b ? 200 : 404 }); };
after(() => { globalThis.fetch = real; return v.close(); });
const { allSections, openCourse } = await v.ssrLoadModule('/src/sections/registry.ts'), { addFootprints } = await v.ssrLoadModule('/src/core/house-sites.ts'), SECTIONS = await allSections();

/** 보이는 벽이 넓은 길의 가장자리에 정말로 붙어 있는 곳: [노선, 처음, 끝, 길 끝에서 안으로 들어온 폭(m)]. 자전거가 다니는 가운데는 비어 있다 */
const WALLS = [
  ['namhangang', 29943, 29953, 0.65], ['namhangang', 37710, 37715, 0.35], ['namhangang', 39296, 39299, 0.65], ['saejae', 72891, 72896, 0.35],
  // 새재 0.55km: 모형의 벽이 오른쪽 주차 칸 위에 서 있다. 네모는 벽과 같다
];
const inside = (p, x, z) => { let on = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[j + 1] > z !== p[i + 1] > z && x < ((p[i] - p[j]) * (z - p[j + 1])) / (p[i + 1] - p[j + 1]) + p[j]) on = !on; return on; };

for (const s of SECTIONS) test(`${s.id}: 건물 네모가 달리는 길을 막지 않는다`, async () => {
  const course = await openCourse(s), R = course.route, bad = new Map();
  for (const p of course.parts) {
    const own = p.own ? SECTIONS.find((q) => q.id === p.own) : s, dir = `public/${own.dataPath}${p.own || !p.dir ? '' : `/${p.dir}`}`;
    const vector = JSON.parse(await readFile(`${dir}/vector.json`, 'utf8')); addFootprints(own.id, R, vector);
    const boxes = vector.buildings.map((b) => { const X = b.p.filter((_, i) => i % 2 === 0), Z = b.p.filter((_, i) => i % 2 === 1); return { p: b.p, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; });
    for (let at = p.from; at < Math.min(p.to, R.length); at++) {
      const q = R.at(at), [l, r] = R.edge(at), near = boxes.filter((b) => q.x > b.x0 - 12 && q.x < b.x1 + 12 && q.z > b.z0 - 12 && q.z < b.z1 + 12); if (!near.length) continue;
      for (let i = 0, n = Math.ceil((r - l) / 0.3); i <= n; i++) {
        const lat = l + ((r - l) * i) / n, x = q.x - q.tz * lat, z = q.z + q.tx * lat, deep = Math.min(lat - l, r - lat); if (deep < 0.05) continue;
        if (WALLS.some(([id, a, b, w]) => id === s.id && at >= a && at <= b && deep <= w)) continue;
        for (const b of near) if (inside(b.p, x, z)) { const e = bad.get(b) ?? { from: at, deep: 0 }; e.to = at; e.deep = Math.max(e.deep, deep); bad.set(b, e); }
      }
    }
  }
  assert.deepEqual([...bad].map(([b, e]) => `${e.from}~${e.to}m 길 안 ${e.deep.toFixed(1)}m, 네모 가운데 ${((b.x0 + b.x1) / 2).toFixed(0)}, ${((b.z0 + b.z1) / 2).toFixed(0)}`), []);
});
