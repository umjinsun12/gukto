// 국토종주 같이 달리기 서버. 127.0.0.1 에서만 듣고, 밖과는 정적 서버의 relay.mjs 가 잇는다
import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createServer as createPipe } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Hub, LIMIT } from './hub.mjs';

const env = process.env, HERE = dirname(fileURLToPath(import.meta.url)), DATA = env.TOGETHER_DATA ?? join(HERE, 'data'), PORT = Number(env.TOGETHER_PORT ?? 4184), HOST = env.TOGETHER_HOST ?? '127.0.0.1';
/** 허용한 사이트 주소. 쉼표로 나눠 적는다. 앞에 *. 이 있으면 그 아래 주소를 모두 받는다 */
const ORIGINS = (env.TOGETHER_ORIGINS ?? 'http://localhost:*,http://127.0.0.1:*').split(',').map((s) => new RegExp(`^${s.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+')}$`, 'i'));
/** 손님 주소를 적어 주는 머리글. 앞의 서버가 고쳐 적은 것만 믿는다. 여럿이면 맨 뒤가 바로 앞 서버가 본 주소다 */
// 모든 손님이 같은 주소로 보이는 서버에서는 none 으로 둔다. 그러면 주소로 세는 한도를 쓰지 않는다
const IP = (env.TOGETHER_IP_HEADER ?? 'x-forwarded-for').toLowerCase();
mkdirSync(DATA, { recursive: true, mode: 0o700 });
// 적어 두는 것은 둘이다: 채팅을 껐는지, 그리고 이름표를 만드는 소금(다시 켜도 숨긴 사람이 그대로 숨게). 글, 자리, 주소는 적지 않는다
const SALT = join(DATA, 'salt'); if (!existsSync(SALT)) writeFileSync(SALT, randomBytes(16), { mode: 0o600 });
const hub = new Hub({ salt: readFileSync(SALT), limit: env.TOGETHER_SOCKETS ? { sockets: Number(env.TOGETHER_SOCKETS) } : {} });
const STATE = join(DATA, 'state.json'); try { hub.chatOn = JSON.parse(readFileSync(STATE, 'utf8')).chat !== false; } catch { /* 처음이면 켜 둔다 */ }

/** 시작 화면이 숨은 틀로 여는 쪽. 서버가 꺼져 있어도 콘솔 오류가 남지 않게 fetch 대신 쓴다 */
const pulse = () => `<!doctype html><meta charset="utf-8"><title>같이 달리기</title><script>parent.postMessage(${JSON.stringify({ gukto: 'together', on: hub.people.size < hub.limit.sockets, chat: hub.chatOn, rooms: hub.rooms() })},'*')</script>`;
const web = createServer((q, r) => {
  if (q.method === 'GET' && q.url.split('?')[0].endsWith('/pulse')) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }); r.end(pulse()); return; }
  r.writeHead(404); r.end();
});
web.headersTimeout = 10e3; web.requestTimeout = 10e3;
const wss = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
web.on('upgrade', (q, sock, head) => {
  sock.on('error', () => {});
  if (!q.url.split('?')[0].endsWith('/ws') || !ORIGINS.some((r) => r.test(q.headers.origin ?? ''))) { sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
  wss.handleUpgrade(q, sock, head, (ws) => {
    const ip = IP === 'none' ? '' : String(q.headers[IP] ?? '').split(',').at(-1).trim() || sock.remoteAddress || '';
    // 받지 못하고 쌓이는 연결은 끊는다
    const link = { send(m) { if (ws.readyState !== 1) return; if (ws.bufferedAmount > 65536) { ws.terminate(); return; } ws.send(JSON.stringify(m)); }, drop() { ws.close(4002, 'idle'); } };
    let alive = true;
    ws.on('error', () => {});
    const why = hub.open(link, ip); if (why) { ws.close(4000, why); setTimeout(() => ws.terminate(), 3000).unref(); return; }
    const beat = setInterval(() => { if (!alive) ws.terminate(); else { alive = false; ws.ping(); } }, 25e3), greet = setTimeout(() => { if (!hub.people.get(link)?.id) ws.terminate(); }, 10e3);
    ws.on('pong', () => { alive = true; });
    ws.on('message', (raw, binary) => { if (binary || !hub.take(link, raw.toString())) ws.close(4001, 'bad'); });
    ws.on('close', () => { clearInterval(beat); clearTimeout(greet); hub.close(link); });
  });
});
// 메모리가 넘치면 스스로 끝내고, 지켜보는 쪽(systemd)이 3초 뒤 다시 띄운다
const MEM = Number(env.TOGETHER_MB ?? 220) * 1e6; setInterval(() => { const { rss } = process.memoryUsage(); if (rss > MEM) { console.error(`메모리 ${Math.round(rss / 1e6)}MB, 다시 켭니다`); process.exit(1); } }, 10e3);
setInterval(() => hub.tick(), LIMIT.tick); setInterval(() => hub.sweep(), 60e3);

// 운영자 명령: 이 컴퓨터의 이 사용자만 열 수 있는 파일 소켓
const PIPE = env.TOGETHER_PIPE ?? join(DATA, 'ctl.sock'); if (existsSync(PIPE)) unlinkSync(PIPE);
const when = (t) => new Date(t).toLocaleTimeString('ko-KR', { hour12: false });
const COMMANDS = {
  status: () => `연결 ${hub.people.size}/${hub.limit.sockets}, 노선 ${JSON.stringify(hub.rooms())}, 채팅 ${hub.chatOn ? '켜짐' : '꺼짐'}, 글 ${hub.lines().length}, 메모리 ${Math.round(process.memoryUsage().rss / 1e6)}MB`,
  lines: (n = '20') => hub.lines().slice(-Number(n)).map((l) => `${l.i}  ${when(l.at)}  ${l.id}  ${l.name}: ${l.m}`).join('\n') || '글이 없습니다',
  rm: (i) => (hub.remove(Number(i)) ? '지웠습니다' : '그 번호의 글이 없습니다'),
  rmall: (id) => `${hub.removeAll(id)}개 지웠습니다`,
  mute: (id, min = '60') => { if (!id || !(Number(min) > 0)) return '쓰는 법: mute <이름표> [분]'; hub.mute(id, Number(min)); return `${id} 를 ${min}분 동안 막았습니다`; },
  chat: (v) => { if (v !== 'on' && v !== 'off') return '쓰는 법: chat on 또는 chat off'; hub.chat(v === 'on'); writeFileSync(STATE, JSON.stringify({ chat: hub.chatOn })); return `채팅을 ${v === 'on' ? '켰습니다' : '껐습니다'}`; },
};
createPipe((s) => { let text = ''; s.on('error', () => {}); s.on('data', (d) => { text += d; if (text.length > 1000) return s.destroy(); if (!text.includes('\n')) return; const [cmd, ...rest] = text.trim().split(/\s+/); s.end(`${Object.hasOwn(COMMANDS, cmd) ? COMMANDS[cmd](...rest) : `명령: ${Object.keys(COMMANDS).join(', ')}`}\n`); }); }).listen(PIPE, () => chmodSync(PIPE, 0o600));

web.listen(PORT, HOST, () => console.log(`같이 달리기 서버: ${HOST}:${PORT}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const w of wss.clients) w.close(1001); setTimeout(() => process.exit(0), 300); });
