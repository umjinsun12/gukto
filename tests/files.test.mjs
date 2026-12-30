import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { filesPlugin, hashOf, table } from '../scripts/files-plugin.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), src = readdirSync(`${root}src`, { recursive: true }).filter((f) => f.endsWith('.ts'));

test('자료는 at.ts 를 거쳐서만 받는다. 그래야 첫 화면을 다른 주소에 두어도 코드와 같은 서버에서 받고, 해시가 붙는다', () => {
  for (const f of src) { if (f === 'core/at.ts') continue; const t = readFileSync(`${root}src/${f}`, 'utf8');
    for (const m of t.matchAll(/(?<![\w.])fetch\([^\n]{0,80}/g)) assert.ok(!/BASE_URL|base/.test(m[0]), `${f}: ${m[0]} 는 getFile 로 받는다`);
    for (const m of t.matchAll(/new Image\(\)[^\n]{0,120}/g)) assert.match(m[0], /crossOrigin = 'anonymous'/, `${f}: 다른 주소의 그림은 crossOrigin 이 있어야 읽을 수 있다`);
    for (const m of t.matchAll(/\.src = [^;\n]*(?:BASE_URL|stampUrl)[^;\n]*/g)) assert.match(m[0], /at\(/, `${f}: ${m[0]}`); }
});
test('빌드한 코드는 자기가 온 주소에서, 내용 해시를 붙여 받는다', async () => {
  const id = '\0t', out = await build({ configFile: false, root, base: './', logLevel: 'error', plugins: [filesPlugin(), { name: 't', resolveId: (i) => (i === 't' ? id : null), load: (i) => (i === id ? "export { at } from '/src/core/at.ts';" : null) }], build: { write: false, minify: false, rolldownOptions: { input: 't', preserveEntrySignatures: 'strict', output: { entryFileNames: 'assets/t.js' } } } });
  let code = out.output.find((c) => c.type === 'chunk' && c.isEntry).code; assert.ok(code.includes('import.meta.url')); code = code.replaceAll('import.meta.url', "'https://집/assets/t.js'");
  const { at } = await import(`data:text/javascript,${encodeURIComponent(code)}`), h = new URL('https://집/').href, f = 'models/rider.glb', v = hashOf(readFileSync(`${root}public/${f}`));
  assert.equal(at(`./${f}`), `${h}${f}?v=${v}`); assert.equal(at('./data/none.json'), `${h}data/none.json`); assert.equal(at('blob:https://x/1'), 'blob:https://x/1'); assert.equal(at('https://example.com/a.js'), 'https://example.com/a.js');
});
test('표에는 public 의 모든 파일이 있다', () => { const t = table(`${root}public`); assert.ok(Object.keys(t).length > 700 && t['data/gukto/route.json'] && t['stamps/stamps.json']); for (const v of Object.values(t)) assert.match(v, /^[0-9a-f]{10}$/); });
