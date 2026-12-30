// 노면 번호와 이름이 노선끼리 겹치지 않는지. 범위는 docs/road-looks.md 의 표를 따른다
import assert from 'node:assert/strict'; import test, { after } from 'node:test'; import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' }); after(() => v.close());
const load = async (f) => Object.entries(await v.ssrLoadModule(`/src/world/${f}.ts`)).filter(([k]) => /_LOOK$/.test(k));
const tables = (await Promise.all(['canal-east', 'namhangang-tunnel', 'saejae-road'].map(load))).flat(), RANGE = { EAST_LOOK: [11, 19], NAM_LOOK: [1100, 1199], SAE_LOOK: [1200, 1299], NAK_LOOK: [1300, 1399] };
test('노면 번호와 이름이 겹치지 않는다', () => {
  const no = new Map(), name = new Map();
  for (const [t, o] of tables) for (const [k, n] of Object.entries(o)) {
    assert.ok(!no.has(n), `${n}번을 ${no.get(n)} 와 ${t}.${k} 가 함께 쓴다`); assert.ok(!name.has(k), `${k} 라는 이름을 ${name.get(k)} 와 ${t} 가 함께 쓴다`); no.set(n, `${t}.${k}`); name.set(k, t);
  }
});
test('노선마다 정한 범위 안에 있다', () => { for (const [t, o] of tables) { const r = RANGE[t]; assert.ok(r, `${t} 의 범위가 표에 없다`); for (const [k, n] of Object.entries(o)) assert.ok(n >= r[0] && n <= r[1], `${t}.${k} = ${n} 은 ${r[0]}~${r[1]} 밖이다`); } });
