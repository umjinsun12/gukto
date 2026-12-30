// 누가 어디를 달리는지와 채팅. 소켓과 시계는 밖에서 받는다. 자리는 지금 것 하나만 메모리에 두고 어디에도 적지 않는다
import { createHash, randomBytes } from 'node:crypto';
import { clean, goodName, linky, mask, sameKey, squeeze, TEXT_MAX } from './rules.mjs';

export const LIMIT = {
  /** 모두 합친 연결, 한 주소의 연결, 한 주소에서 1분 동안 새로 여는 연결. 휴대전화 통신사는 여러 사람이 한 주소를 쓴다 */
  sockets: 300, perAddress: 20, opensPerMinute: 40, opensAll: 600,
  /** 한 기기(이름표)의 연결 */ perKey: 4,
  /** 연결 하나가 한꺼번에 보낼 수 있는 수와 1초에 다시 차는 수 */
  burst: 16, refill: 2,
  /** 새 자리가 이만큼 오지 않으면 달리지 않는 것으로 본다 */
  stale: 45e3,
  /** 채팅: 글 사이, 15초 동안의 줄 수(사람, 주소), 같은 글을 막는 시간, 10초 동안 모두 합친 줄 수, 들어온 뒤 기다리는 시간 */
  gap: 1200, lines: 5, linesAddress: 15, same: 120e3, all: 30, settle: 2000,
  /** 같은 긴 글(글자 수)을 여러 이름표로 보낼 때 모두 합쳐 받는 수 */ long: 8, twins: 3,
  /** 이만큼 자리를 보내지 않는 연결은 끊는다 */ idle: 300e3,
  /** 두는 글의 수와 시간 */
  keep: 100, age: 24 * 3600e3, give: 30,
  /** 자리를 알려 주는 간격(tick × every). 누가 들어오거나 나가거나, 출발하거나 멈춘 노선에는 기다리지 않고 tick 에 알린다. 한 번에 알려 주는 사람 수와 거리, 목록에 싣는 사람 수 */
  tick: 500, every: 4, near: 8, reach: 1500, list: 30,
};
export const ROUTES = ['ara', 'hangang', 'namhangang', 'saejae', 'nakdong-hagudduk', 'nakdonggang', 'bukhangang', 'neungnae-yangsu'];
const MUTE = [30e3, 120e3, 300e3, 600e3];

export class Hub {
  people = new Map(); // 연결 → 사람
  log = [];
  chatOn = true;
  #salt; #home = randomBytes(16); #next = 1; #addr = new Map(); #mute = new Map(); #said = new Map(); #all = []; #turn = 0; #hot = new Set(); #opens = [];
  constructor({ now = Date.now, routes = ROUTES, limit = {}, salt = randomBytes(16) } = {}) { this.#salt = salt; this.now = now; this.routes = new Set(routes); this.limit = { ...LIMIT, ...limit }; this.#next = Math.floor(now() / 1000) * 100 % 1e12; }

  #hash(salt, v) { return createHash('sha256').update(salt).update(v).digest('base64url').slice(0, 10); }
  /** 접속 주소는 켤 때마다 바뀌는 소금을 섞은 꼴로만 들고 있는다. IPv6 은 앞 64비트까지 같은 집으로 본다 */
  addressKey(ip) { const v = String(ip).replace(/^::ffff:/, ''); return this.#hash(this.#home, v.includes(':') ? v.split(':').slice(0, 4).join(':') : v); }

  /** 새 연결. 받을 수 없으면 까닭을 돌려준다. ip 가 비었으면 주소로 세지 않는다(손님 주소를 알 수 없는 서버) */
  open(link, ip) {
    const t = this.now(), k = ip ? this.addressKey(ip) : '', a = this.#addr.get(k) ?? { n: 0, opens: [] };
    this.#opens = this.#opens.filter((x) => t - x < 60e3); if (this.#opens.length >= this.limit.opensAll) return 'many';
    a.opens = a.opens.filter((x) => t - x < 60e3);
    if (this.people.size >= this.limit.sockets) return 'full';
    if (k && (a.n >= this.limit.perAddress || a.opens.length >= this.limit.opensPerMinute)) return 'many';
    this.#opens.push(t); if (k) { a.n++; a.opens.push(t); this.#addr.set(k, a); }
    this.people.set(link, { link, addr: k, id: '', name: '', at: t, tokens: this.limit.burst, last: t, lastSay: 0, ride: null, sig: '', seen: t });
    return '';
  }
  close(link) {
    const c = this.people.get(link); if (!c) return; this.people.delete(link); if (c.ride) this.#hot.add(c.ride.r);
    const a = this.#addr.get(c.addr); if (a) a.n--;
  }

  /** 받은 글 하나. 거짓이면 연결을 끊는다 */
  take(link, raw) {
    const c = this.people.get(link); if (!c) return false;
    const t = this.now(); c.tokens = Math.min(this.limit.burst, c.tokens + ((t - c.last) / 1000) * this.limit.refill); c.last = t;
    if (--c.tokens < 0) return false;
    let m; try { m = JSON.parse(raw); } catch { return false; }
    if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
    if (!c.id) { if (m.t !== 'hi' || typeof m.key !== 'string' || !/^[0-9a-f]{32}$/.test(m.key)) return false; return this.#hi(c, m); }
    if (m.t === 'at') this.#at(c, m); else if (m.t === 'off') { if (c.ride) this.#hot.add(c.ride.r); c.ride = null; } else if (m.t === 'say') this.#say(c, m); else if (m.t === 'name') { this.#name(c, m.name); link.send({ t: 'name', name: c.name }); }
    return true;
  }
  #hi(c, m) {
    // 기기의 비밀 값에서 만든 이름표. 다시 들어와도 같아서 숨긴 사람이 그대로 숨는다. 비밀 값은 되돌려 볼 수 없다
    const id = this.#hash(this.#salt, m.key); if ([...this.people.values()].filter((o) => o.id === id).length >= this.limit.perKey) return false; c.id = id; this.#name(c, m.name);
    c.link.send({ t: 'you', id: c.id, name: c.name, chat: this.chatOn, log: this.chatOn ? this.lines().slice(-this.limit.give) : [] }); return true;
  }
  #name(c, want) {
    const base = goodName(want) || c.name || `여행자${100 + (parseInt(createHash('sha1').update(c.id).digest('hex').slice(0, 6), 16) % 900)}`, used = new Set([...this.people.values()].filter((o) => o !== c && o.id !== c.id).map((o) => o.name));
    let n = base; for (let i = 2; used.has(n); i++) n = `${[...base].slice(0, 8).join('')}${i}`;
    c.name = n; c.sig = '';
  }
  #at(c, m) {
    c.seen = this.now();
    const s = m.s, v = m.v, d = m.d;
    if (!this.routes.has(m.r) || !Number.isFinite(s) || !Number.isFinite(v) || s < 0 || s > 5e5 || v < 0 || v > 400 || (d !== 1 && d !== -1)) return;
    if (c.ride?.r !== m.r) { c.sig = ''; if (c.ride) this.#hot.add(c.ride.r); }
    if (c.ride?.r !== m.r || c.ride.d !== d || (c.ride.v > 0.3) !== (v > 0.3)) this.#hot.add(m.r);
    c.ride = { r: m.r, s: Math.round(s), v: Math.round(v * 10) / 10, d, at: this.now() };
  }

  #no(c, why, wait) { c.link.send({ t: 'no', why, wait }); }
  #say(c, m) {
    const t = this.now(), L = this.limit;
    if (!this.chatOn) return this.#no(c, 'off');
    if (t - c.at < L.settle || t - c.lastSay < L.gap) return this.#no(c, 'gap');
    const text = squeeze(clean(m.m, TEXT_MAX)); if (!text) return;
    const mu = this.#mute.get(c.id); if (mu && t - mu.at > 3600e3 && mu.until < t) this.#mute.delete(c.id);
    if (mu?.until > t) return this.#no(c, 'mute', Math.ceil((mu.until - t) / 1000));
    c.lastSay = t;
    // 막은 글도 줄 수에 넣는다. 이름표를 바꿔 가며 보내도 주소로 한 번 더 센다
    const mine = this.#count(c.id, t), home = c.addr ? this.#count(c.addr, t) : [], every = this.#count('*', t), key = sameKey(text), over = mine.filter((x) => t - x.at < 15e3).length >= L.lines || home.filter((x) => t - x.at < 15e3).length >= L.linesAddress;
    if (over) { const n = Math.min((this.#mute.get(c.id)?.n ?? 0) + 1, MUTE.length), ms = MUTE[n - 1]; this.#mute.set(c.id, { until: t + ms, n, at: t }); return this.#no(c, 'mute', ms / 1000); }
    const same = mine.some((x) => x.key === key) || home.filter((x) => x.key === key).length >= 3 || (key.length >= L.long && every.filter((x) => x.key === key).length >= L.twins); // 짧은 인사는 여럿이 같은 말을 할 수 있다
    mine.push({ key, at: t }); home.push({ key, at: t }); every.push({ key, at: t });
    if (same) return this.#no(c, 'same');
    if (linky(text)) return this.#no(c, 'link');
    this.#all = this.#all.filter((x) => t - x < 10e3); if (this.#all.length >= L.all) return this.#no(c, 'busy'); this.#all.push(t);
    const line = { t: 'say', i: this.#next++, id: c.id, name: c.name, r: c.ride?.r ?? '', m: mask(text), at: t };
    this.log.push(line); if (this.log.length > L.keep) this.log.shift();
    this.#cast(line);
  }
  #count(k, t) { const l = (this.#said.get(k) ?? []).filter((x) => t - x.at < this.limit.same); this.#said.set(k, l); return l; }
  #cast(m) { for (const c of this.people.values()) if (c.id) c.link.send(m); }
  lines() { const t = this.now(); this.log = this.log.filter((l) => t - l.at < this.limit.age); return this.log; }

  /** 노선마다 달리는 사람 수. 같은 기기의 두 창은 한 사람이다 */
  rooms() { const out = {}, t = this.now(), seen = new Set(); for (const c of this.people.values()) if (c.ride && t - c.ride.at < this.limit.stale && !seen.has(c.id)) { seen.add(c.id); out[c.ride.r] = (out[c.ride.r] ?? 0) + 1; } return out; }

  /** 가까운 사람의 자리. 목록은 6초에 한 번, 바뀐 것이 있을 때만 */
  tick() {
    const t = this.now(), L = this.limit, by = new Map(), all4 = ++this.#turn % L.every === 0, list = this.#turn % (L.every * 3) === 0, hot = this.#hot; this.#hot = new Set();
    for (const c of this.people.values()) {
      if (c.ride && t - c.ride.at > L.stale) c.ride = null;
      if (c.ride) { if (!by.has(c.ride.r)) by.set(c.ride.r, []); by.get(c.ride.r).push(c); }
    }
    for (const [r, all] of by) {
      if (!all4 && !hot.has(r)) continue;
      all.sort((a, b) => a.ride.s - b.ride.s);
      all.forEach((c, i) => {
        // 줄 세운 뒤 양쪽으로 넓혀 가며 가까운 차례로 고른다
        const pick = []; let a = i - 1, b = i + 1; const seen = new Set([c.id]);
        while (pick.length < L.list && (a >= 0 || b < all.length)) {
          const da = a >= 0 ? c.ride.s - all[a].ride.s : Infinity, db = b < all.length ? all[b].ride.s - c.ride.s : Infinity, o = da <= db ? all[a--] : all[b++];
          if (!seen.has(o.id)) { seen.add(o.id); pick.push(o); }
        }
        const near = pick.filter((o) => Math.abs(o.ride.s - c.ride.s) < L.reach).slice(0, L.near).map(({ id, ride: q }) => [id, q.s, q.v, q.d, t - q.at]);
        if (near.length || c.had) c.link.send({ t: 'near', p: near }); c.had = near.length > 0;
        const who = pick.map((o) => [o.id, o.name, o.ride.s]), n = new Set(all.map((o) => o.id)).size, sig = JSON.stringify([n, who.map((x) => [x[0], x[1], Math.round(x[2] / 100)])]);
        if ((list || hot.has(r) || !c.sig) && sig !== c.sig) { c.sig = sig; c.link.send({ t: 'who', n, p: who }); }
      });
    }
  }
  /** 가끔: 오래된 글과 셈을 버린다 */
  sweep() {
    const t = this.now(); this.lines(); for (const c of [...this.people.values()]) if (t - c.seen > this.limit.idle) c.link.drop?.();
    for (const [k, l] of this.#said) if (!l.some((x) => t - x.at < this.limit.same)) this.#said.delete(k);
    for (const [k, m] of this.#mute) if (t - m.at > 3600e3 && m.until < t) this.#mute.delete(k);
    for (const [k, a] of this.#addr) if (!a.n && !a.opens.some((x) => t - x < 60e3)) this.#addr.delete(k);
  }

  // --- 운영자 ---
  remove(i) { const n = this.log.length; this.log = this.log.filter((l) => l.i !== i); if (this.log.length === n) return false; this.#cast({ t: 'del', i }); return true; }
  removeAll(id) { const gone = this.log.filter((l) => l.id === id); for (const l of gone) this.remove(l.i); return gone.length; }
  mute(id, minutes) { this.#mute.set(id, { until: this.now() + minutes * 60e3, n: MUTE.length, at: this.now() }); }
  chat(on) { this.chatOn = on; if (!on) this.log = []; this.#cast({ t: 'chat', on }); }
}
