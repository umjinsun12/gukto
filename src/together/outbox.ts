import type { Refusal } from './link';

/** 서버가 정한 간격(server/hub.mjs 의 settle, gap)보다 조금 길게 잡은 것: 들어온 뒤, 앞 글 뒤(ms) */
const SETTLE = 2150, GAP = 1300;
/** 간격 때문에 돌아온 글을 다시 보내는 간격과 횟수, 답과 연결을 기다리는 시간(ms) */
const RETRY = 700, TRIES = 5, ANSWER = 5000, LINK = 12e3;
export type Fate = 'sent' | Refusal | 'lost' | 'offline';

/** 이보다 많이 밀리면 더 받지 않는다 */
const MOST = 3;

/** 보내는 글의 차례. 서버가 모두에게 돌려준 것을 보고서야 간 것으로 친다. 너무 이르면 기다렸다가 스스로 보낸다. 화면을 모른다 */
export class Outbox {
  private list: string[] = []; private timer: ReturnType<typeof setTimeout> | undefined; private late: ReturnType<typeof setTimeout> | undefined; private tries = 0; private flying = false;
  /** 이 시각 전에는 보내지 않는다. 0 이면 아직 이어지지 않았다 */ private free = 0;
  constructor(private readonly send: (m: string) => boolean, private readonly done: (text: string, fate: Fate, wait?: number) => void) {}
  /** 아직 가지 않은 글 */
  get pending(): readonly string[] { return this.list; }
  /** 너무 밀려 받지 못하면 거짓 */
  put(text: string) { if (this.list.length >= MOST) return false; this.list.push(text); if (this.list.length === 1) this.next(); return true; }

  /** 서버에 들어갔다 */
  joined() { this.free = Date.now() + SETTLE; clearTimeout(this.late); this.next(); }
  left() { this.free = 0; if (this.flying) this.end('lost'); else this.next(); }
  /** 내 글이 모두에게 갔다 */
  echoed() { if (this.flying) this.end('sent'); }
  refused(why: Refusal, wait?: number) {
    if (!this.flying) return; clearTimeout(this.late);
    if (why === 'gap' && this.tries < TRIES) { this.flying = false; this.free = Date.now() + RETRY; this.next(); } else this.end(why, wait);
  }
  private next() {
    clearTimeout(this.timer); clearTimeout(this.late); if (!this.list.length) return;
    if (!this.free) this.late = setTimeout(() => this.end('offline'), LINK); else this.timer = setTimeout(() => this.go(), Math.max(0, this.free - Date.now()));
  }
  private go() { this.tries++; this.flying = true; this.free = Date.now() + GAP; if (!this.send(this.list[0])) { this.end('lost'); return; } this.late = setTimeout(() => this.end('lost'), ANSWER); }
  /** 맨 앞 글을 끝낸다. 뒤의 글도 갈 수 없는 까닭이면 함께 돌려준다 */
  private end(fate: Fate, wait?: number) {
    clearTimeout(this.timer); clearTimeout(this.late); this.flying = false; this.tries = 0;
    const one = fate === 'sent' || fate === 'same' || fate === 'link', out = one ? this.list.splice(0, 1) : this.list.splice(0);
    for (const t of out) this.done(t, fate, wait); this.next();
  }
}
