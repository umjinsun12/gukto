// 노선이 맞닿는 자리: 앞 노선의 끝과 뒤 노선의 시작이 지도에서 얼마나 떨어져 있고 방향과 높이가 얼마나 다른지 잰다
// node scripts/check-joints.mjs
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
globalThis.fetch = async (u) => { const b = await readFile(`public/${String(u).replace(/^\//, '')}`); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer }; };
const { findSection, openCourse } = await v.ssrLoadModule('/src/sections/registry.ts'), { toGeo: geo, toLocal } = await v.ssrLoadModule('/src/core/math.ts'), { elevationAt } = await v.ssrLoadModule('/src/core/elevation.ts');
const toGeo = (...a) => { const g = geo(...a); return [g.lat, g.lon]; };
const open = async (id) => openCourse({ ...(await findSection(id)), until: undefined });
const deg = (r) => ((r * 180) / Math.PI + 360) % 360, turn = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
// 방위(북 0, 동 90). 끝 30m 를 이은 방향으로 본다
const way = (c, a, b) => { const p = c.route.at(a), q = c.route.at(b), [la, lo] = toGeo(c.origin, p.x, p.z), [lb, lp] = toGeo(c.origin, q.x, q.z); return deg(Math.atan2((lp - lo) * Math.cos((la * Math.PI) / 180), lb - la)); };
const c = {}; for (const id of ['ara', 'hangang', 'namhangang', 'saejae']) c[id] = await open(id);
for (const [a, b, name] of [['ara', 'hangang', '아라한강갑문'], ['hangang', 'namhangang', '팔당대교'], ['namhangang', 'saejae', '충주탄금대']]) {
  const A = c[a], B = c[b], L = A.route.length, e = A.route.at(L), s = B.route.at(0), ge = toGeo(A.origin, e.x, e.z), gs = toGeo(B.origin, s.x, s.z);
  const [x, z] = toLocal(ge, ...gs), h1 = way(A, L - 30, L), h2 = way(B, 0, 30);
  // 뒤 노선의 시작이 앞 노선 위 어디에 가까운지(겹쳐 있으면 되돌아가는 꼴이 된다)
  const back = A.route.nearest(...toLocal(A.origin, ...gs), 2000), fwd = B.route.nearest(...toLocal(B.origin, ...ge), 2000);
  console.log(`${name}: ${a} 끝 ${L.toFixed(0)}m (${ge.map((q) => q.toFixed(6)).join(', ')}) → ${b} 시작 (${gs.map((q) => q.toFixed(6)).join(', ')})`);
  console.log(`  거리 ${Math.hypot(x, z).toFixed(1)}m, 방향 ${h1.toFixed(0)}° → ${h2.toFixed(0)}° (차이 ${turn(h1, h2).toFixed(0)}°), 고도 ${elevationAt(A.route, L).toFixed(1)}m → ${elevationAt(B.route, 0).toFixed(1)}m`);
  console.log(`  뒤 노선 시작은 앞 노선의 s=${back?.s.toFixed(0)} 에서 ${back?.d.toFixed(1)}m, 앞 노선 끝은 뒤 노선의 s=${fwd?.s.toFixed(0)} 에서 ${fwd?.d.toFixed(1)}m`);
  // 끝 앞뒤 200m 의 모양. 되도는 길인지 본다
  const tail = [200, 150, 100, 70, 50, 40, 30, 20, 10].map((d) => `-${d}:${way(A, L - d, L - d + 10).toFixed(0)}`), head = [0, 10, 20, 30, 40, 60, 90, 140, 190].map((d) => `+${d}:${way(B, d, d + 10).toFixed(0)}`);
  console.log(`  방위 ${tail.join(' ')} | ${head.join(' ')}`);
}
await v.close();
