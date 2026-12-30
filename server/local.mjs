// 이 컴퓨터에서 시험할 때 쓰는 정적 서버. relay 를 붙이는 본보기이기도 하다: node server/local.mjs [포트] [폴더]
import { createReadStream, statSync } from 'node:fs'; import { createServer } from 'node:http'; import { extname, join, normalize } from 'node:path';
import { relay } from './relay.mjs';
const [port = '4181', dir = 'dist'] = process.argv.slice(2), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const server = createServer((q, r) => {
  if (shared(q, r)) return;
  const p = join(dir, normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '')); let f = p; try { if (statSync(f).isDirectory()) f = join(f, 'index.html'); const { size } = statSync(f); r.writeHead(200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'content-length': size, 'cache-control': 'no-cache' }); createReadStream(f).pipe(r); } catch { r.writeHead(404); r.end(); }
}), shared = relay(server);
server.headersTimeout = 10e3; server.requestTimeout = 15e3; server.listen(Number(port), () => console.log(`http://localhost:${port}`));
