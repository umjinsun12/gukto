// 빌드에서 근거 메모만 빠지고 나머지는 한 글자도 달라지지 않는지: 원래 코드와 뺀 코드를 구문 나무로 나란히 견준다
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { parseSync } from 'vite';
import { dropMemos, memoKind } from '../scripts/drop-memos.mjs';
const KO = /[가-힣]/, files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.ts')).map((f) => `${process.cwd()}/src/${f}`);
/** 주석과 빈칸을 모두 걷은 셰이더 글 */
const plain = (t) => t.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ').trim();
test('메모만 빠지고 코드와 화면 글은 그대로다', () => {
  let memos = 0, notes = 0; const left = [];
  for (const f of files) {
    const a = readFileSync(f, 'utf8'); if (!KO.test(a)) continue; const b = dropMemos(a, f), A = parseSync(f, a), B = parseSync(f, b); assert.equal(B.errors.length, 0, f);
    const same = (x, y, kind, at) => {
      if (x instanceof RegExp) { assert.equal(String(y), String(x)); return; } if (x === null || typeof x !== 'object') { if (y !== x) assert.fail(`${f} ${at}: ${x} → ${y}`); return; }
      if (Array.isArray(x)) { if (y.length !== x.length) assert.fail(`${f} ${at}`); x.forEach((q, i) => same(q, y[i], kind, at)); return; }
      if (y.type !== x.type) assert.fail(`${f} ${at}`); kind = memoKind(x, kind);
      if (x.type === 'Literal' && typeof x.value === 'string' && kind) { if (KO.test(x.value)) { assert.equal(y.value, kind === 'cut' ? '1' : '', `${f} ${at}`); memos++; } else assert.equal(y.value, x.value); return; }
      if (x.type === 'TemplateElement' || (x.type === 'Literal' && typeof x.value === 'string')) { const lit = x.type === 'Literal', p = lit ? x.value : x.value.cooked, q = lit ? y.value : y.value.cooked;
        if (p !== q) { assert.ok(!/<\/?(p|a|b|div|span|li|ul|h\d|button|details|label|svg|table|td|text|g)[ >]/.test(p), `${f}: 화면 글`); assert.equal(plain(q), plain(p), f); notes++; }
        if (KO.test(q) && !/\/src\/(ui|plan|routes)\//.test(f) && /(?<!:)\/\/[^\n]*[가-힣]|\/\*[^*]*[가-힣]/.test(q)) left.push(`${f} ${q.slice(0, 200)}`); return; }
      for (const k in x) if (!['start', 'end', 'range', 'raw'].includes(k)) same(x[k], y[k], x.type === 'Property' && k === 'key' ? undefined : kind, k === 'value' ? (x.key?.name ?? at) : k);
    };
    same(A.program, B.program, undefined, '');
  }
  assert.deepEqual(left, [], '셰이더 글에 남은 한글 주석'); assert.ok(memos > 100 && notes > 20, `메모 ${memos}, 주석 ${notes}`); console.log(`메모 ${memos}곳, 셰이더 글 ${notes}곳`);
});
test('게임은 근거 메모를 읽지 않는다', () => {
  for (const f of files) assert.ok(!/\.basis\b(?!\()/.test(readFileSync(f, 'utf8')), f);
});
