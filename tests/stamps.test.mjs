// 도장 수첩: 목록과 파일이 맞는지, 받은 기록이 제대로 남는지
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, x) => mem.set(k, String(x)) };
const S = await v.ssrLoadModule('/src/ui/stamps-store.ts');
const { CERT_CENTERS } = await v.ssrLoadModule('/src/sections/cert-centers.ts');
const L = JSON.parse(await readFile('public/stamps/stamps.json', 'utf8'));

test('목록의 칸, 파일, 출처가 빠짐없이 맞는다', async () => {
  const files = new Set((await readdir('public/stamps')).filter((f) => f !== 'stamps.json')), used = new Set(L.routes.flatMap((r) => r.stamps));
  assert.deepEqual([...used].sort(), Object.keys(L.stamps).sort());
  for (const [id, s] of Object.entries(L.stamps)) {
    assert.ok(s.file.startsWith(`${id}.`) && files.delete(s.file), `${id} 파일`); assert.ok(L.terms[s.terms], `${id} 이용 조건`);
    if (s.kind === 'official') assert.ok(s.page && s.image && s.got && s.title && L.terms[s.terms].status === '프로젝트 주인의 결정으로 공개', `${id} 출처`); else assert.match(s.title, /실제 도장 아님/);
  }
  assert.equal(files.size, 0, `목록에 없는 파일 ${[...files]}`);
});
test('3D 인증센터는 모두 도장이 있고 이름이 같다', () => { for (const c of CERT_CENTERS) assert.equal(L.stamps[c.id]?.name, c.name, c.id); });
test('처음 받은 때를 지키고, 다 모으면 노선을 알린다', () => {
  assert.equal(S.addStamp('seohae', 1000), true); assert.equal(S.addStamp('seohae', 2000), false); assert.equal(S.readGot().seohae, 1000);
  assert.deepEqual(S.finishedBy(L, S.readGot(), 'seohae'), []);
  S.addStamp('hangang-gate', 3000); assert.deepEqual(S.finishedBy(L, S.readGot(), 'hangang-gate').map((r) => r.id), ['ara']);
  S.clearStamps(); assert.deepEqual(S.readGot(), {});
});
test('id 가 달라도 이름으로 찾고, 모르는 곳은 null', () => {
  assert.equal(S.findStamp(L, 'x', '능내역 인증센터'), 'neungnae'); assert.equal(S.findStamp(L, 'x', '없는 곳'), null); assert.equal(S.findStamp(L, 'toString'), null);
});
test('깨진 기록은 빈 수첩', () => { for (const x of ['{', 'null', '{"seohae":"a"}']) { mem.set(S.STAMP_KEY, x); assert.deepEqual(S.readGot(), {}); } });
