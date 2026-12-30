// public 아래 파일마다 내용 해시를 적은 표(virtual:files). src/core/at.ts 가 주소에 ?v= 로 붙인다. 개발 서버와 시험에서는 빈 표다
// 해시는 sha256 의 앞 10자. 주소에 붙은 값이 내용과 함께 바뀌므로, 정적 서버는 이 파일들을 오래 캐시하게 해도 된다
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
export const hashOf = (data) => createHash('sha256').update(data).digest('hex').slice(0, 10);
export const table = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => join(e.parentPath, e.name)).sort().map((f) => [relative(dir, f).split(sep).join('/'), hashOf(readFileSync(f))]));
export const filesPlugin = () => { let dir = '', build = false; const ID = 'virtual:files'; return { name: 'files', configResolved(c) { dir = c.publicDir; build = c.command === 'build'; }, resolveId: (id) => (id === ID ? `\0${ID}` : null), load: (id) => (id === `\0${ID}` ? `export default ${build ? `JSON.parse(${JSON.stringify(JSON.stringify(table(dir)))})` : '{}'};` : null) }; };
