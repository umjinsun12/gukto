// 남한강 긴 노선 시험: 기존 능내역~양수역 구간이 그대로 끼워졌는지, 터널이 막히지 않았는지, 가짜 비탈이 없는지
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const load = (f) => v.ssrLoadModule(f), json = async (f) => JSON.parse(await readFile(`public/data/${f}`, 'utf8'));
const { Route } = await load('/src/core/route.ts'), { TubeRoute, NamhangangField, CROWN } = await load('/src/world/namhangang-field.ts'), { joinPart } = await load('/src/sections/namhangang-join.ts');
const { namhangang, namhangangEdges, KEPT } = await load('/src/sections/namhangang.ts'), { neungnaeYangsu } = await load('/src/sections/neungnae-yangsu.ts'), { STARTS } = await load('/src/routes/starts.ts'), { levelRoute, nudgeRoute } = await load('/src/sections/adjust.ts'), { setHeights, settleGround } = await load('/src/sections/namhangang-heights.ts');
const { onto } = await load('/src/sections/namhangang-seomgang.ts');
const F = await json('namhangang/route.json'), OV = await json('neungnae-yangsu/vector.json'), course = new Route(F.p, F.bridge), oldRoute = new Route(OV.route.p, OV.route.bridge);
// 게임이 여는 순서와 같다(sections/registry.ts)
nudgeRoute(course, namhangang.nudge); levelRoute(course, namhangang.grades); setHeights(course); nudgeRoute(oldRoute, neungnaeYangsu.nudge); setHeights(oldRoute, KEPT.from);
const def = { ...namhangang, tunnels: F.tunnels.map(([from, to, name]) => ({ from, to, name })) }, info = F.parts.find((p) => p.own), own = { info, def: neungnaeYangsu, route: oldRoute };
course.setEdges(namhangangEdges(def));

test('기존 구간은 긴 노선의 같은 자리에 그대로 있다', () => {
  assert.deepEqual([info.from, info.to], [KEPT.from, KEPT.to]); assert.equal(info.to - info.from, oldRoute.length);
  for (let s = 0; s <= oldRoute.length; s += 4) { const a = oldRoute.at(s), b = course.at(info.from + s), tol = s < 30 || s > oldRoute.length - 30 ? 0.25 : 0.01; assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < tol, `${s}m: ${Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)}`); }
  const j = joinPart(def, course, info, own); assert.equal(j.route, oldRoute); assert.equal(j.from, KEPT.from);
  for (const k of ['wayside', 'fences', 'paths', 'surfaces', 'bridgeStyles', 'relief', 'redPave', 'landmarks', 'railBridge', 'long']) assert.equal(j.def[k], neungnaeYangsu[k], k);
});
test('조각은 빈틈없이 이어지고 메뉴의 출발 자리가 노선 안에 있다', () => {
  let s = 0; for (const p of F.parts) { assert.equal(p.from, s); assert.ok(p.span[0] <= Math.max(0, p.from - 330) && p.span[1] >= Math.min(course.length, p.to + 330)); s = p.to; } assert.equal(s, course.length);
  for (const q of STARTS.namhangang) assert.ok(q.s >= 0 && q.s < course.length, q.name);
});
test('옛 철길은 완만하고 어디에도 가짜 비탈이 없다', () => {
  // 찻길로 내려가는 곳(팔당대교 램프, 아신역 앞)만 5%, 철길 자리는 2.5% 까지. 후미개고개(37.0~38.6km)는 찻길로 넘는 실제 고개라 15.6% 까지(잰 값 40m 에서 15.3%, 100m 에서 15.2%).
  //   근거: 코페르니쿠스 GLO-30 에서 나무 키를 뺀 길의 가장 가파른 100m 가 서쪽 13.8%, 동쪽 15.4%(펴기 전 자료 16.9%)이고, 공개 오르막 기록은 0.99km 에 67.4m 를 올라 평균 6.8%, 최대 16.8% 다. 참고 자료 132~137번에서 긴 오르막과 굽은 내리막을 확인했다. 공식 측량은 아니다
  //    기존 구간은 이미 확인한 값이라 두지 않는다
  // 강천보 동쪽 끝(68.21~68.36km)은 마당에서 돌아 상판 밑을 지나 물가로 내려가는 실제 비탈이라 11.5% 까지(잰 값 11.2%).
  //   길이: 참고 자료(1px 12.5cm)에서 마당 끝부터 널을 박은 콘크리트가 끝나는 곳까지 82m, 물가 길에 닿는 곳까지 127m.
  //   높이: 물가 길 39.3m 는 보 위 물의 관리 수위 38m 에 참고 자료(2015-08, 234번)에서 본 물과 길의 차를 더한 어림. 상판 52.6m 는 참고 자료에서 잰 어림(인증센터 앞 47m + 5.6m)이고 받은 고도 자료의 노선은 같은 자리가 54.4m 다.
  //   상판 높이의 어림 탓이 아닌 까닭: 마당 끝에서 상판 북쪽 끝까지 46m 뿐인데 그 밑을 자전거로 지난다. 머리 위 2.5m 와 상판·트러스 두께만 빼도 5m 넘게 내려와야 해서 11% 안팎이 된다
  // 68.75km 뒤의 실제 비탈. 땅 높이는 코페르니쿠스 GLO-30 에서 나무 키를 뺀 값이고(강천보 위 물 38m 로 기준을 확인), 40m 물매의 한도를 자리마다 따로 둔다. 물매를 이 한도에 맞춰 깎지 않는다
  const HILLS = [
    [77730, 78180, 0.09, '창남이고개 서쪽. 고도 자료 85m → 117m'],
    [78330, 79050, 0.092, '창남이고개 동쪽. 공개 주행 기록 118m → 61.3m, 최대 9%'],
    [80430, 80600, 0.09, '섬강로 횡단도에서 선유길로 내려가는 비탈. 상판과 다리 밑 길의 높이 차 약 9m, 물매는 참고 자료에서 어림'],
    [89280, 89420, 0.068, '강둑 끝에서 벼랑길로 오르는 자리. 고도 자료와 304·305번 참고 자료의 강 건너 물가 각도(46m → 57m)'],
    [98920, 99940, 0.108, '새바지길 고개. 고도 자료 61m → 108m → 70m, 340번에서 산을 깎은 마루'],
    [111370, 111490, 0.07, '강둑에서 조정지댐 어귀로 오르는 자리. 고도 자료 59m → 67m'],
    [115320, 115780, 0.068, '김생로 고개 내리막. 고도 자료 91m → 65m'],
    [119660, 119750, 0.058, '김생로 오르막. 고도 자료 66m → 93m'],
    [120310, 120780, 0.063, '김생로 두 고개 사이. 고도 자료 93m → 84m → 98m'],
    [121200, 121490, 0.082, '김생로 고개 내리막. 고도 자료 98m → 71m'],
  ].map(([a, b, ...k]) => (a > 81000 ? [onto(a), onto(b), ...k] : [a, b, ...k])); // 81km 뒤는 섬강교 고리를 넣기 전 거리
  for (let s = 0; s < course.length - 40; s += 10) { const hill = HILLS.find(([a, b]) => s >= a && s <= b); if (hill) { assert.ok(Math.abs(course.at(s + 40).y - course.at(s).y) / 40 < hill[2], `${s}m ${hill[3]}`); continue; } if (s > KEPT.from - 60 && s < KEPT.to + 60) continue; const g = Math.abs(course.at(s + 40).y - course.at(s).y) / 40, railway = (s > 2100 && s < 16300) || (s > 17000 && s < 19800) || (s > 21600 && s < 24200); const pass = s > 36980 && s < 38560, weir = s >= 68210 && s <= 68330; assert.ok(g < (railway ? 0.025 : pass ? 0.156 : weir ? 0.115 : 0.055), `${s}m ${(g * 100).toFixed(1)}%`); }
});
test('땅이 길을 덮거나 터널을 막지 않는다', async () => {
  for (const [i, p] of F.parts.entries()) {
    const base = p.own ? 'neungnae-yangsu' : `namhangang/${p.dir}`, vector = p.own ? OV : await json(`${base}/vector.json`), bin = await readFile(`public/data/${base}/terrain.bin`), n = vector.grid.w * vector.grid.h, j = joinPart(def, course, p, own);
    const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), data = { def: j.def, vector, height: new Int16Array(ab, 0, n), shore: new Uint8Array(ab, n * 2, n), cover: new Uint8Array(ab, n * 3, n), part: { index: i, from: j.from, route: j.route, keep: !!p.own, tails: j.tails } };
    settleGround(course, vector, data.height, data.cover); const field = new NamhangangField(data, j.route); let tubes = 0;
    for (let s = Math.max(0, p.from - 300); s <= Math.min(course.length, p.to + 300); s += 3) {
      const c = course.at(s), [l, r] = course.edge(s); assert.ok(Math.abs(field.ground(c.x, c.z, s) - c.y) < 0.3, `조각 ${i} ${s}m 서는 높이`);
      for (const k of [l + 0.15, 0, r - 0.15]) {
        const q = course.offset(s, k), h = field.height(q.x, q.z), tube = def.tunnels.some((t) => s > t.from + 0.5 && s < t.to - 0.5);
        if (!tube) { if (!def.tunnels.some((t) => s > t.from - 1 && s < t.to + 1)) assert.ok(h < q.y + 0.05, `조각 ${i} ${s}m 옆 ${k}: 땅이 길보다 ${(h - q.y).toFixed(2)}m 높다`); }
        else { tubes++; assert.ok(h > q.y + CROWN + 0.8 || field.hole(q.x, q.z) < 0 || h < q.y + 0.05, `조각 ${i} ${s}m 터널 안 땅 ${(h - q.y).toFixed(1)}m`); }
      }
    }
    if ((i < 1 || i > 2) && def.tunnels.some((t) => t.to > p.from && t.from < p.to)) assert.ok(tubes > 0);
  }
});
test('터널 안은 풀과 나무에게는 길이 아니고 달리는 사람에게는 길이다', () => {
  const r = new TubeRoute(course, 4000, 5400, [{ from: 573.9, to: 843.6 }]), a = r.at(700), b = r.at(300);
  assert.equal(r.nearest(a.x, a.z, 40), null); assert.ok(r.through(a.x, a.z, 40).d < 0.1); assert.ok(r.nearest(b.x, b.z, 40).d < 0.1); assert.ok(r.isBridge(700) && !r.isBridge(300)); assert.ok(r.nearest(a.x, a.z, 400));
});
