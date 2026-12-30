import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
import { Hub } from '../server/hub.mjs';
import { clean, goodName, linky, mask, rude } from '../server/rules.mjs';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const { Outbox } = await v.ssrLoadModule('/src/together/outbox.ts');
const { Drift } = await v.ssrLoadModule('/src/together/drift.ts');
const key = (n) => n.toString(16).padStart(32, '0');
/** 시계를 손으로 돌리는 방 */
function room(limit) {
  let t = 1e12; const hub = new Hub({ now: () => t, limit });
  const join = (n, name, ip = `10.0.0.${n}`) => { const got = [], link = { send: (m) => got.push(m) }; assert.equal(hub.open(link, ip), ''); assert.ok(hub.take(link, JSON.stringify({ t: 'hi', key: key(n), name }))); return { got, link, send: (m) => hub.take(link, JSON.stringify(m)), last: (k) => got.findLast((m) => m.t === k), all: (k) => got.filter((m) => m.t === k) }; };
  return { hub, join, go: (ms) => { t += ms; } };
}

test('욕설은 가리고, 비슷하게 생긴 보통 말은 그대로 둔다', () => {
  for (const s of ['다시 빨리 가자', '역시 발이 편하네', '시발역에서 출발', '출시발표', '번개새벽 라이딩', '착한녀석', '새끼손가락', '곱씹어 보니', '이 길 보지 못했어요', '다시 바람이 분다', '병원 신설', 'grass hit', '의암호 데크길 좋네요']) assert.equal(mask(s), s);
  assert.equal(mask('시1발 뭐야'), '○○○ 뭐야'); assert.equal(mask('시 발'), '○ ○'); assert.ok(rude('개새끼')); assert.ok(rude('ㅅㅂ')); assert.ok(!mask('What the FUCK').includes('FUCK'));
});
test('링크, 초대, 전화번호는 막고 거리와 시간은 막지 않는다', () => {
  for (const s of ['https://a.b', 'abc.com 와요', 'www.x', 't.me/abc', 'ａｂｃ．ｃｏｍ', '오픈 채팅 오세요', '010-1234-5678', '@hello_1']) assert.ok(linky(s), s);
  for (const s of ['12.5km 남음', '이화령 548m', '오후 3.30에 봐요', '20.5km를 1시간 22분', '2026.12.28', '평속 25.4']) assert.ok(!linky(s), s);
});
test('보이지 않는 글자와 줄 바꿈을 없애고 글자 수를 맞춘다', () => {
  assert.equal(clean(' 가\u200b나\n\u202e다 ', 10), '가나 다'); assert.equal([...clean('😀'.repeat(300), 100)].length, 100); assert.equal(clean('\u3164\u200b', 5), '');
  assert.equal(goodName('운 영 자'), ''); assert.equal(goodName('<b>'), 'b'); assert.equal(goodName('   '), ''); assert.equal(goodName('초록바람'), '초록바람');
});
test('같은 노선의 가까운 사람에게만 자리를 알리고, 주소나 비밀 값은 보내지 않는다', () => {
  const { hub, join, go } = room(), a = join(1, '가'), b = join(2, '나'), c = join(3, '다'), d = join(4, '라');
  a.send({ t: 'at', r: 'ara', s: 1000, v: 5, d: 1 }); b.send({ t: 'at', r: 'ara', s: 1200, v: 6, d: -1 }); c.send({ t: 'at', r: 'saejae', s: 1000, v: 5, d: 1 }); d.send({ t: 'at', r: 'ara', s: 9000, v: 5, d: 1 }); go(500); hub.tick();
  assert.deepEqual(a.last('near').p, [[b.last('you').id, 1200, 6, -1, 500]]); assert.equal(c.last('near'), undefined);
  assert.deepEqual(a.last('who').p.map((x) => x[1]), ['나', '라']); assert.equal(a.last('who').n, 3); assert.deepEqual(hub.rooms(), { ara: 3, saejae: 1 });
  const text = JSON.stringify([a.got, b.got, c.got, d.got]); assert.ok(!text.includes('10.0.0.') && !text.includes(key(1)));
  b.send({ t: 'off' }); hub.tick(); assert.deepEqual(a.last('near').p, []); go(46e3); hub.tick(); assert.deepEqual(hub.rooms(), {});
});
test('이상한 자리는 받지 않는다', () => {
  const { hub, join } = room(), a = join(1, '가'); for (const m of [{ r: 'nope', s: 1, v: 1, d: 1 }, { r: 'ara', s: -1, v: 1, d: 1 }, { r: 'ara', s: '1', v: 1, d: 1 }, { r: 'ara', s: 1, v: 1e9, d: 1 }, { r: 'ara', s: 1, v: 1, d: 0 }, { r: '__proto__', s: 1, v: 1, d: 1 }]) a.send({ t: 'at', ...m });
  assert.deepEqual(hub.rooms(), {});
});
test('채팅: 간격, 같은 글, 링크, 많이 쓰면 막기', () => {
  const { join, go } = room(), a = join(1, '가'), b = join(2, '나'); go(3000);
  a.send({ t: 'at', r: 'ara', s: 5, v: 0, d: 1 }); a.send({ t: 'say', m: '안녕하세요 <img src=x>' }); const l = b.last('say'); assert.equal(l.m, '안녕하세요 <img src=x>'); assert.equal(l.r, 'ara'); assert.equal(l.name, '가');
  a.send({ t: 'say', m: '바로 또' }); assert.equal(a.last('no').why, 'gap'); go(1300); a.send({ t: 'say', m: '안녕하세요!! <img src=x>' }); assert.equal(a.last('no').why, 'same');
  go(1300); a.send({ t: 'say', m: 'https://a.b' }); assert.equal(a.last('no').why, 'link'); go(1300); a.send({ t: 'say', m: '하나' }); go(1300); a.send({ t: 'say', m: '둘' }); go(1300); a.send({ t: 'say', m: '셋' });
  assert.deepEqual([a.last('no').why, a.last('no').wait], ['mute', 30]); go(20e3); a.send({ t: 'say', m: '넷' }); assert.equal(a.last('no').why, 'mute'); go(11e3); a.send({ t: 'say', m: '다섯' }); assert.equal(b.last('say').m, '다섯');
  go(1300); a.send({ t: 'say', m: 'ㅋ'.repeat(300) }); assert.equal(b.last('say').m, 'ㅋㅋㅋㅋㅋㅋ');
});
test('한 주소를 여럿이 써도 같은 인사는 세 번까지 나간다', () => { const { join, go } = room(), l = [1, 2, 3, 4].map((n) => join(n, `이웃${n}`, '1.2.3.4')); go(3000); for (const c of l) c.send({ t: 'say', m: '안녕하세요' }); assert.deepEqual(l.map((c) => c.last('no')?.why), [undefined, undefined, undefined, 'same']); });
test('이름표를 바꿔 가며 보내도 주소로 막는다', () => {
  const { join, go } = room(), z = join(99, '보는이'); go(3000); let sent = 0;
  const l = Array.from({ length: 18 }, (_, i) => join(i + 1, `손님${i}`, '1.2.3.4')); go(3000); l.forEach((c, i) => { c.send({ t: 'say', m: `글 ${i}` }); if (!c.last('no')) sent++; }); assert.equal(sent, 15); assert.equal(z.all('say').length, 15);
});
test('연결 수와 보내는 횟수의 한도', () => {
  const { hub, join, go } = room({ sockets: 25 }); for (let i = 0; i < 20; i++) join(i + 1, 'ㄱ', '1.1.1.1'); assert.equal(hub.open({}, '1.1.1.1'), 'many'); for (let i = 0; i < 5; i++) join(50 + i, 'ㄴ', `2.2.2.${i}`); assert.equal(hub.open({}, '3.3.3.3'), 'full');
  const c = [...hub.people.values()][0]; let n = 0; while (hub.take(c.link, '{"t":"off"}') && n < 100) n++; assert.ok(n >= 14 && n <= 16, `${n}`); go(1);
  assert.equal(hub.take([...hub.people.values()][3].link, 'x'), false); assert.equal(hub.take([...hub.people.values()][4].link, '[]'), false);
});
test('운영자: 글 지우기, 끄기. 하루 지난 글은 버린다', () => {
  const { hub, join, go } = room(), a = join(1, '가'); go(3000); a.send({ t: 'say', m: '첫 글' }); const { i } = a.last('say'); assert.ok(hub.remove(i)); assert.equal(a.last('del').i, i); assert.equal(hub.lines().length, 0);
  go(1300); a.send({ t: 'say', m: '둘째 글' }); assert.equal(join(2, '나').last('you').log.length, 1); go(24 * 3600e3 + 1); assert.equal(join(3, '다').last('you').log.length, 0);
  hub.chat(false); assert.equal(a.last('chat').on, false); a.send({ t: 'say', m: '셋째 글' }); assert.equal(a.last('no').why, 'off');
});
test('같은 별명은 뒤에 수를 붙인다', () => { const { join } = room(), a = join(1, '초록바람'), b = join(2, '초록바람'), c = join(3, '운영자'); assert.equal(a.last('you').name, '초록바람'); assert.equal(b.last('you').name, '초록바람2'); assert.match(c.last('you').name, /^여행자\d{3}$/); });

/** 진짜로 달리는 사람(where)의 소식을 every 초마다 받아 fps 로 잇는다. 가장 크게 어긋난 거리와 뒤로 간 거리 */
function follow(where, dir, { every = 2, lag = 80, fps = 30, sec = 40, from = 5 } = {}) {
  const v = (t) => Math.abs(where(t + 0.05) - where(t - 0.05)) / 0.1, d = new Drift(where(0), v(0), dir, 0, 0); let off = 0, back = 0, was = d.s, next = every;
  for (let t = 0; t < sec; t += 1 / fps) { if (t >= next) { const at = t - lag / 1000; d.hear(where(at), v(at), dir, 0, t * 1000); next += every; } d.step(1 / fps, t * 1000); back = Math.max(back, (was - d.s) * dir); was = d.s; if (t > from) off = Math.max(off, Math.abs(d.s - where(t))); } return { off, back };
}
test('2초에 한 번 오는 자리를 이어도 어긋남이 작고 뒤로 가지 않는다', () => {
  for (const fps of [5, 30, 60]) for (const dir of [1, -1]) { const a = follow((t) => 5000 + dir * 5.6 * t, dir, { fps }); assert.ok(a.off < 2.5 && a.back === 0, `${fps} ${JSON.stringify(a)}`); }
  const wave = follow((t) => 100 + 6 * t + 12 * Math.sin(t / 5), 1); assert.ok(wave.off < 5 && wave.back === 0, JSON.stringify(wave)); // 3.6~8.4m/s 로 빨라졌다 느려진다
  const stop = new Drift(100, 6, 1, 0, 0); for (let t = 0; t < 30; t += 1 / 30) stop.step(1 / 30, t * 1000); assert.ok(stop.v === 0 && stop.s < 150, `소식이 끊기면 멈춤 ${stop.s}`);
  const jump = new Drift(100, 6, 1, 0, 0); jump.hear(9000, 6, 1, 0, 1000); assert.ok(Math.abs(jump.s - 9000) < 1);
});
test('주소를 모르는 서버: 여럿이 들어와도 막지 않고, 모두 합친 한도와 이름표 한도만 남는다', () => {
  const { hub, join, go } = room(), l = Array.from({ length: 60 }, (_, i) => join(i + 1, `손님${i}`, '')); go(3000);
  for (const c of l.slice(0, 20)) c.send({ t: 'say', m: '안녕하세요' }); assert.ok(l.slice(0, 20).every((c) => !c.last('no')));
  const ad = l.slice(20, 26); for (const c of ad) c.send({ t: 'say', m: '여기로 오시면 좋은 물건이 많습니다' }); assert.equal(ad.filter((c) => c.last('no')?.why === 'same').length, 3);
  for (const c of l.slice(26, 60)) c.send({ t: 'say', m: `말 ${c.last('you').id}` }); assert.equal(l.at(-1).last('no').why, 'busy');
  for (let i = 0; i < 3; i++) join(1, '손님0', ''); const x = { send() {} }; hub.open(x, ''); assert.equal(hub.take(x, JSON.stringify({ t: 'hi', key: key(1), name: 'ㄱ' })), false);
  const few = room({ opensAll: 5 }); for (let i = 0; i < 5; i++) few.join(i + 1, 'ㄱ', ''); assert.equal(few.hub.open({}, ''), 'many'); few.go(61e3); assert.equal(few.hub.open({}, ''), '');
});
test('자리를 오래 보내지 않는 연결은 끊는다', () => { const { hub, join, go } = room(), a = join(1, '가'), b = join(2, '나'), cut = []; a.link.drop = () => cut.push('가'); b.link.drop = () => cut.push('나'); go(290e3); a.send({ t: 'at', r: 'ara', s: 5, v: 0, d: 1 }); go(20e3); hub.sweep(); assert.deepEqual(cut, ['나']); });

/** 진짜 서버 규칙(Hub)과 보내는 쪽(Outbox)을 한 시계로 잇는다 */
function mail(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 }); const hub = new Hub(), end = [], heard = []; let me = '', on = true;
  const box = new Outbox((m) => { if (!on) return false; hub.take(link, JSON.stringify({ t: 'say', m })); return true; }, (text, fate) => end.push([text, fate]));
  const link = { send(m) { if (m.t === 'you') { me = m.id; box.joined(); } else if (m.t === 'say' && m.id === me) { heard.push(m.m); box.echoed(); } else if (m.t === 'no') box.refused(m.why, m.wait); } };
  return { box, end, heard, join: () => { hub.open(link, ''); hub.take(link, JSON.stringify({ t: 'hi', key: key(7), name: '가' })); }, cut: () => { hub.close(link); box.left(); }, dead: () => { on = false; }, go: (ms) => { for (let i = 0; i < ms; i += 50) t.mock.timers.tick(50); } };
}
test('보내는 쪽: 잇기 전, 들어가자마자, 앞 글 바로 뒤에 보낸 글이 기다렸다가 모두 간다', (t) => {
  const m = mail(t); m.box.put('잇기 전'); m.go(1000); assert.equal(m.box.pending.length, 1); m.join(); m.go(1000); assert.deepEqual(m.end, []); m.go(1500); assert.deepEqual(m.heard, ['잇기 전']);
  for (const x of ['둘', '셋', '넷']) assert.ok(m.box.put(x)); assert.equal(m.box.put('다섯'), false); m.go(200); assert.equal(m.heard.length, 1); m.go(4500); assert.deepEqual(m.heard, ['잇기 전', '둘', '셋', '넷']); assert.ok(m.end.length === 4 && m.end.every((x) => x[1] === 'sent'));
});
test('보내는 쪽: 받지 않은 글은 까닭과 함께 돌아오고, 답이 없거나 끊겨도 돌아온다', (t) => {
  const m = mail(t); m.join(); const say = (x, ms = 2300) => { m.box.put(x); m.go(ms); return m.end.at(-1); };
  assert.deepEqual(say('하나'), ['하나', 'sent']); assert.deepEqual(say('하나'), ['하나', 'same']); assert.deepEqual(say('https://a.b'), ['https://a.b', 'link']); say('둘'); say('셋'); assert.deepEqual(say('넷'), ['넷', 'mute']);
  m.go(40e3); m.dead(); assert.deepEqual(say('끊긴 뒤'), ['끊긴 뒤', 'lost']); m.cut(); m.box.put('이어지지 않음'); m.go(13e3); assert.deepEqual(m.end.at(-1), ['이어지지 않음', 'offline']); assert.equal(m.box.pending.length, 0);
});
test('보내는 쪽: 링크 글은 그 글만 돌아오고, 끊기면 밀린 글이 모두 돌아온다', (t) => {
  const m = mail(t); m.join(); m.box.put('www.a'); m.box.put('뒤의 글'); m.go(5000); assert.deepEqual(m.end, [['www.a', 'link'], ['뒤의 글', 'sent']]);
  m.box.put('가'); m.box.put('나'); m.cut(); m.go(13e3); assert.deepEqual(m.end.slice(2), [['가', 'offline'], ['나', 'offline']]);
  t.mock.timers.reset(); t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 }); const end = [], box = new Outbox(() => true, (x, f) => end.push([x, f])); box.joined(); box.put('답 없음'); t.mock.timers.tick(2200); t.mock.timers.tick(5000); assert.deepEqual(end, [['답 없음', 'lost']]);
});
