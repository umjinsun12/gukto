// 정적 서버에 붙이는 이음매. 외부 꾸러미를 쓰지 않는다. 같이 달리기 서버가 죽어도 게임 파일은 그대로 나간다
//   import { relay } from './relay.mjs';  const shared = relay(server);  요청을 다루는 함수 맨 앞에서 if (shared(req, res)) return;
import { connect } from 'node:net'; import { request } from 'node:http';
const HEAD = 16384;
export function relay(server, { port = Number(process.env.TOGETHER_PORT ?? 4184), host = '127.0.0.1', base = '/together', max = 320 } = {}) {
  let open = 0; const path = (u) => String(u).split('?')[0];
  server.on('upgrade', (q, a, head) => {
    a.on('error', () => a.destroy());
    if (path(q.url) !== `${base}/ws` || open >= max) { a.end(`HTTP/1.1 ${open >= max ? '503 Service Unavailable' : '404 Not Found'}\r\nConnection: close\r\n\r\n`); return; }
    open++; a.setTimeout(0); a.setNoDelay(true);
    const b = connect(port, host); let done = false; const end = () => { if (done) return; done = true; open--; a.destroy(); b.destroy(); };
    b.setNoDelay(true); b.setTimeout(5000, end); b.on('error', end); b.on('close', end); a.on('close', end);
    b.on('connect', () => {
      b.setTimeout(0); let text = `GET ${base}/ws HTTP/1.1\r\n`; for (let i = 0; i < q.rawHeaders.length; i += 2) text += `${q.rawHeaders[i]}: ${q.rawHeaders[i + 1]}\r\n`;
      if (text.length > HEAD) return end(); b.write(`${text}\r\n`); if (head.length) b.write(head); a.pipe(b); b.pipe(a);
    });
  });
  const down = '<!doctype html><meta charset="utf-8"><title>같이 달리기</title><script>parent.postMessage({gukto:"together",on:false,chat:false,rooms:{}},"*")</script>';
  return (q, r) => {
    if (path(q.url) !== `${base}/pulse`) return false;
    const say = (body) => { if (r.headersSent) return; r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }); r.end(q.method === 'HEAD' ? undefined : body); };
    const up = request({ host, port, path: `${base}/pulse`, timeout: 1500 }, (x) => { let t = ''; x.setEncoding('utf8'); x.on('data', (d) => { if (t.length < 5000) t += d; }); x.on('end', () => say(x.statusCode === 200 ? t : down)); x.on('error', () => say(down)); });
    up.on('timeout', () => up.destroy()); up.on('error', () => say(down)); up.end(); return true;
  };
}
