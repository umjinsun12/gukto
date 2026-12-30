// 세워 둔 차와 달리는 차는 두지 않는다. 낡은 열차처럼 늘 그 자리에 있는 것은 차로 치지 않는다
import assert from 'node:assert/strict'; import test from 'node:test'; import { readdirSync, readFileSync } from 'node:fs';
const dir = new URL('../src/sections/', import.meta.url);
test('노선 자료에 차가 없다', () => {
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.ts') && !['types.ts', 'adjust.ts' /* 여기의 'bus' 는 차가 아니라 지도의 정류장 지점이다 */].includes(f))) { const m = readFileSync(new URL(f, dir), 'utf8').match(/'(car|lorry|bus|van|sedan|coach|food-truck)'/); assert.ok(!m, `${f} 에 ${m?.[0]} 이 있다`); }
});
