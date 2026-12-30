// 옮긴 노선이 자리를 지키는지 숫자로 본다(화면 없이): node scripts/check-reroute.mjs [받은 지점 json]
//   1) 받은 노선의 거리를 표로 바꾼 곳이 같은 좌표인지  2) 고리에서 왼쪽 섬을 밟지 않고 오른쪽으로 도는지  3) 받은 지점과 인증센터의 자리
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => v.ssrLoadModule(p);
const { Route } = await load('/src/core/route.ts'), { HAN_REBASE } = await load('/src/sections/hangang-rebase.ts'), { rebased } = await load('/src/sections/rebase.ts'), { RINGS } = await load('/src/sections/hangang-yards.ts'), { hangang: def } = await load('/src/sections/hangang.ts');
const read = async (f) => JSON.parse(await readFile(f, 'utf8')), f = await read(`public/${def.dataPath}/route.json`), now = new Route(f.p, f.bridge), O = f.origin, kx = 111320 * Math.cos((O[0] * Math.PI) / 180), P = ([la, lo]) => [(lo - O[1]) * kx, -(la - O[0]) * 110988];
let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const given = (await read('scripts/routes/hangang-line-given.json')).p.map(P), gap = given.map(([x, z]) => now.nearest(x, z, 60)?.d ?? 99), moved = gap.filter((d) => d > 0.5).length;
console.log(`받은 노선 꼭짓점 ${given.length}개 가운데 옮긴 노선에서 0.5m 넘게 떨어진 것 ${moved}개(고리와 갈라진 길)`);
const old = new Route((JSON.parse(execFileSync('git', ['show', '6da0b85:public/data/hangang/route.json'], { maxBuffer: 1e8 }))).p, []);
const gapAt = (s) => { const a = old.at(s), h = now.nearest(a.x, a.z, 60); return h?.d ?? 99; }, drift = (s) => { const a = old.at(s), b = now.at(rebased(HAN_REBASE, s)); return Math.hypot(a.x - b.x, a.z - b.z); };
// 옮긴 곳과 그 앞뒤 60m 이음은 두 선이 비켜 가거나 만나는 중이라 따로 센다
const off = []; for (let s = 0; s < old.length; s += 5) if (gapAt(s) > 0.5) off.push(s); const seam = (s) => off.some((q) => Math.abs(q - s) < 60);
let n = 0, m = 0, worst = 0, edge = 0; for (let s = 0; s < old.length; s += 10) { if (gapAt(s) > 0.5) { m++; continue; } if (seam(s)) { edge = Math.max(edge, drift(s)); continue; } n++; worst = Math.max(worst, drift(s)); }
ok(worst < 0.5, `거리 표: 그대로인 ${n}곳의 자리 차 최대 ${worst.toFixed(3)}m / 옮긴 곳 ${m}곳, 그 앞뒤 60m 이음에서는 최대 ${edge.toFixed(2)}m`);
const list = await read(process.argv[2] ?? '').catch(() => null);
if (list) { const kept = [], moved = []; for (const q of list.지점) { const [x, z] = P([q.위도, q.경도]), h = old.nearest(x, z, 60); if (!h) continue; (gapAt(h.s) > 0.5 || seam(h.s) ? moved : kept).push([q.번호, drift(h.s), gapAt(h.s)]); } ok(Math.max(...kept.map((q) => q[1])) < 0.5, `지점 ${kept.length}곳의 자리 차 최대 ${Math.max(...kept.map((q) => q[1])).toFixed(3)}m, 옮긴 곳 안의 지점 ${moved.map((q) => `${q[0]}(${q[2].toFixed(1)}m)`).join(', ')}`); }
// 고리는 게임이 달리는 줄로 본다: 참고 자료로 옮긴 줄(nudge)까지 건 노선
const { nudgeRoute } = await load('/src/sections/adjust.ts'), ride = new Route(f.p, f.bridge); nudgeRoute(ride, def.nudge);
for (const q of RINGS) { const cx = q.x, cz = -q.north; let lo = 99, turn = 0, last; for (let s = q.from; s <= q.to; s += 0.5) { const p = ride.at(s), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx); lo = Math.min(lo, d); if (d < q.r + 1 && last !== undefined) turn += Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; } const isle = q.r - q.half - 0.1; ok(lo - 0.8 > isle - 0.8 && lo > isle && turn < 0, `${q.name}: 섬 반지름 ${isle.toFixed(1)}m, 노선은 가운데에서 최소 ${lo.toFixed(1)}m, 위에서 보아 ${turn < 0 ? '시계 반대' : '시계'} 방향 ${Math.abs((turn * 180) / Math.PI).toFixed(0)}도`); }
await v.close(); process.exit(bad ? 1 : 0);
