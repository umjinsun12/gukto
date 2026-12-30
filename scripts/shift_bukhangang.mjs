// 북한강 노선을 고친 뒤(scripts/reroute_bukhangang2.py) src 와 시험, 점검에 적힌 거리를 새 거리로 옮긴다. 거리를 옮기는 일은 이 파일 한 곳에서만 하고 한 번만 돌린다(두 번 돌리면 멈춘다).
// 사용: node scripts/shift_bukhangang.mjs <옮김표.json> [--dry]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { parseSync } from 'vite';
const map = JSON.parse(readFileSync(process.argv[2], 'utf8')), dry = process.argv.includes('--dry'), M = map.sites.slice(1), FIRST = M[0][0], LAST = 70900;
const nudge = 'src/sections/bukhangang.nudge.ts', done = `옮긴 노선 ${map.sites.at(-1)[3]}`;
if (readFileSync(nudge, 'utf8').includes(done)) { console.error('이미 옮겼습니다'); process.exit(1); }
/** 옛 거리 → 새 거리. 고친 자리 안은 비례로 옮기므로 따로 손본다 */
export const move = (s) => { let o = 0; for (const [a, b, c, d] of M) { if (s <= a) return s + o; if (s < b) { const k = [[a, c], ...(map.keys[a] ?? []), [b, d]], i = k.findIndex((q) => q[0] >= s), [p, q] = [k[i - 1], k[i]]; return p[1] + ((s - p[0]) * (q[1] - p[1])) / (q[0] - p[0]); } o = d - b; } return s + o; };
const fmt = (v, t) => { const n = (t.split('.')[1] ?? '').length; return String(+v.toFixed(Math.max(n, 0))); };
const names = {}, skipped = [], inside = [];
const kidsOf = (p) => (p.type === 'ArrayExpression' ? p.elements : p.type === 'CallExpression' || p.type === 'NewExpression' ? p.arguments : null), low = (k) => k?.type === 'UnaryExpression' && k.operator === '-' && k.argument.type === 'Literal' && k.argument.value > 9000;
/** 세상 좌표(z 는 −9000 보다 작다)와 함께 적힌 수이거나 난수를 만드는 곱셈의 수인가. up 은 바깥으로 차례대로 놓은 부모들 */
const world = (up) => {
  if (up[0].type === 'UnaryExpression' || (up[0].type === 'BinaryExpression' && /^[*/%]$/.test(up[0].operator))) return true;
  for (const p of up) { if (p.type === 'Property') return /^(x|z)$/.test(p.key.name ?? ''); const k = kidsOf(p); if (k) return k.some(low); if (p.type !== 'BinaryExpression' && p.type !== 'ParenthesizedExpression') return false; }
  return false;
};
const km = (t) => t.replace(/(\d{2}\.\d{1,3})(?=(~\d{2}\.\d{1,3})?km)/g, (v) => { const s = +v * 1000; return s < FIRST || s > LAST ? v : (move(s) / 1000).toFixed(v.split('.')[1].length); });
const files = [...readdirSync('src/sections').filter((f) => /^bukhangang/.test(f) && f !== 'bukhangang.nudge.ts').map((f) => `src/sections/${f}`), ...readdirSync('src/world').filter((f) => /^bukhangang/.test(f)).map((f) => `src/world/${f}`), 'tests/bukhangang.test.mjs'];
function shift(text, file, from = 0, to = text.length) {
  const { program, errors } = parseSync(file, text), out = []; if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
  const visit = (n, up) => {
    if (n.type === 'Literal' && typeof n.value === 'number' && n.start >= from && n.end <= to) {
      const t = text.slice(n.start, n.end), v = +t; if (v !== n.value) throw new Error(`${file} ${n.start}`);
      if (/^\d+(\.\d+)?$/.test(t) && v > FIRST && v < LAST) {
        const at = `${file}:${text.slice(0, n.start).split('\n').length} ${t}`;
        if (world(up)) skipped.push(at);
        else { if (M.some(([a, b]) => v > a && v < b)) inside.push(`${at}→${fmt(move(v), t)}`); const p = up[0].type === 'Property' ? up[0].key.name : up[0].type; names[p] = (names[p] ?? 0) + 1; out.push([n.start, n.end, fmt(move(v), t)]); }
      }
    }
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach((q) => q?.type && visit(q, [n, ...up.slice(0, 5)])); else if (c?.type && typeof c.type === 'string') visit(c, [n, ...up.slice(0, 5)]); }
  }; visit(program, []); out.sort((a, b) => a[0] - b[0]);
  let r = text; for (const [a, b, v] of out.reverse()) r = r.slice(0, a) + v + r.slice(b);
  return r;
}
const write = (f, t) => { if (!dry) writeFileSync(f, t); };
for (const f of files) write(f, km(shift(readFileSync(f, 'utf8'), f)));
// 여러 노선이 함께 쓰는 파일은 북한강 항목만
for (const [f, a, b] of [['src/routes/starts.ts', 'bukhangang: [', '\n  ],'], ['scripts/check-ground.mjs', 'bukhangang: [', '], ara:']]) { const t = readFileSync(f, 'utf8'), i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error(f); write(f, shift(t, f, i, j)); }
const n = readFileSync(nudge, 'utf8'), i = n.indexOf('= [') + 3, rows = []; for (let k = 0; k < map.nudge.length; k += 22) rows.push(`  ${map.nudge.slice(k, k + 22).map(([s, v]) => `[${s}, ${v}]`).join(', ')},`);
write(nudge, `/** ${done}m: scripts/shift_bukhangang.mjs 가 거리를 옮긴 표시. 고친 여섯 자리 둘레는 4m 마다 잰 값이다 */\n${km(n.slice(0, i))}\n${rows.join('\n')}\n];\n`);
console.log('이름', names); console.log('좌표라 둔 수', skipped.length); console.log('고친 자리 안', inside.length); if (dry) { writeFileSync('/tmp/bh/rr/skip.txt', skipped.join('\n')); writeFileSync('/tmp/bh/rr/inside.txt', inside.join('\n')); }
