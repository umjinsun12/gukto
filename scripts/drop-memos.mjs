// 빌드할 때만 만든 근거 메모를 뺀다. 소스는 그대로다. 화면에 쓰는 글(text, approx, note, startNote 들)은 건드리지 않는다.
//   1) basis 의 글: 게임이 읽지 않으므로 빈 글로  2) cut 의 까닭: 게임은 있는지만 보므로 '1' 로  3) 셰이더 글 안의 한글 주석
// 무엇이 달라지는지는 tests/memos.test.mjs 가 지킨다
import { parseSync } from 'vite';
const KO = /[가-힣]/;
/** 셰이더 글에서 한글이 든 주석을 비운다. // 는 남긴다: 줄바꿈 없이 끝나는 글은 뒤에 붙는 글까지 주석이라, 지우면 뜻이 달라진다. 주소의 :// 는 주석이 아니다 */
export const bare = (t) => t.replace(/\/\*(?:(?!\*\/)[\s\S])*\*\/|(?<!:)\/\/[^\n]*/g, (c) => (!KO.test(c) ? c : c.startsWith('/*') ? ' ' : '//'));
const keyOf = (k) => k?.name ?? k?.value;
export const memoKind = (n, up) => (n.type === 'Property' && keyOf(n.key) === 'basis' ? 'basis' : (n.type === 'Property' && keyOf(n.key) === 'cut') || (n.type === 'VariableDeclarator' && n.id.name === 'CUT') ? 'cut' : up);
export const dropMemos = (code, id) => {
  if (!KO.test(code)) return code;
  const edits = [], glsl = !/\/src\/(ui|plan|routes)\//.test(id);
  const walk = (n, kind) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const q of n) walk(q, kind); return; }
    kind = memoKind(n, kind);
    if (n.type === 'Literal' && typeof n.value === 'string' && KO.test(n.value) && kind) { edits.push([n.start, n.end, kind === 'basis' ? "''" : "'1'"]); return; }
    if (glsl && n.type === 'Literal' && typeof n.value === 'string' && KO.test(n.value) && bare(n.value) !== n.value) { edits.push([n.start, n.end, JSON.stringify(bare(n.value))]); return; }
    if (n.type === 'TemplateLiteral') for (const q of n.quasis) { const raw = q.value.raw, at = code.indexOf(raw, q.start); if (glsl && KO.test(raw) && at >= 0 && at - q.start < 2 && bare(raw) !== raw) edits.push([at, at + raw.length, bare(raw)]); }
    for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k], n.type === 'Property' && k === 'key' ? undefined : kind);
  };
  const got = parseSync(id, code); if (got.errors?.length) throw new Error(`${id}: ${got.errors[0].message}`); walk(got.program);
  let out = code; for (const [a, b, t] of edits.sort((p, q) => q[0] - p[0])) out = out.slice(0, a) + t + out.slice(b);
  return out;
};
export const dropMemosPlugin = () => ({ name: 'drop-memos', apply: 'build', enforce: 'pre', transform(code, id) { const f = id.split('?')[0]; if (!/\/src\/.*\.ts$/.test(f) || id.includes('?')) return null; const t = dropMemos(code, f); return t === code ? null : { code: t, map: null }; } });
