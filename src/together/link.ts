/** 같이 달리기의 연결. 화면은 이 모양만 알고, 무엇으로 이어지는지는 모른다. 다른 서버를 쓰게 되면 homeLink 만 갈아 끼운다 */
export type Near = [id: string, s: number, v: number, dir: 1 | -1, ageMs: number];
export type Who = [id: string, name: string, s: number];
export interface Line { i: number; id: string; name: string; /** 말한 사람의 구간. 달리지 않으면 빈 글 */ r: string; m: string; at: number }
export type Refusal = 'gap' | 'same' | 'link' | 'mute' | 'busy' | 'off';
export type FromServer =
  | { t: 'you'; id: string; name: string; chat: boolean; log: Line[] } | { t: 'name'; name: string }
  | { t: 'near'; p: Near[] } | { t: 'who'; n: number; p: Who[] }
  | ({ t: 'say' } & Line) | { t: 'del'; i: number } | { t: 'chat'; on: boolean } | { t: 'no'; why: Refusal; wait?: number };
export type ToServer = { t: 'at'; r: string; s: number; v: number; d: 1 | -1 } | { t: 'off' } | { t: 'say'; m: string } | { t: 'name'; name: string };
/** 노선마다 지금 달리는 사람 수 */
export interface Pulse { on: boolean; chat: boolean; rooms: Record<string, number> }

export interface Link {
  /** 서버가 켜져 있는지와 노선마다의 사람 수를 묻는다. 닿지 못하면 on 이 거짓이다 */
  pulse(): Promise<Pulse>;
  /** 이어 둔다. 끊기면 스스로 다시 잇는다 */
  open(hello: () => { key: string; name: string }, got: (m: FromServer) => void, state: (up: boolean) => void): void;
  close(): void;
  /** 이어져 있지 않으면 버리고 거짓을 돌려준다 */
  send(m: ToServer): boolean;
}

const DOWN: Pulse = { on: false, chat: false, rooms: {} };
/** 같이 달리기 서버의 WebSocket. base 는 https://…/together */
export function homeLink(base: string): Link {
  const at = new URL(base.replace(/\/$/, ''), location.href), sock = at.href.replace(/^http/, 'ws');
  let ws: WebSocket | null = null, want: Parameters<Link['open']> | null = null, timer = 0, tries = 0, asking: Promise<Pulse> | null = null;
  /** fetch 와 WebSocket 은 서버가 꺼져 있으면 콘솔에 오류를 남긴다. 숨은 틀은 남기지 않으므로 이것으로 먼저 두드려 보고, 켜져 있을 때만 잇는다 */
  const pulse = () => (asking ??= new Promise<Pulse>((done) => {
    const f = document.createElement('iframe'); f.hidden = true; f.setAttribute('sandbox', 'allow-scripts'); f.title = ''; f.src = `${at.href}/pulse?${Date.now()}`;
    const end = (p: Pulse) => { clearTimeout(late); removeEventListener('message', hear); f.remove(); asking = null; done(p); };
    const hear = (e: MessageEvent) => { if (e.source !== f.contentWindow || e.data?.gukto !== 'together') return; const { on, chat, rooms } = e.data, n: Record<string, number> = {}; for (const [k, v] of Object.entries(rooms ?? {})) if (Number.isInteger(v)) n[k] = v as number; end({ on: on === true, chat: chat === true, rooms: n }); };
    const late = window.setTimeout(() => end(DOWN), 6000); addEventListener('message', hear); document.body.append(f);
  }));
  /** 서버를 다시 켤 때 모두 한꺼번에 몰리지 않게 간격을 흩는다 */
  const again = (least = 0) => { clearTimeout(timer); if (!want) return; const wait = Math.max(least, Math.min(120e3, 3000 * 2 ** Math.min(tries++, 6))); timer = window.setTimeout(join, wait * (0.6 + Math.random() * 0.8)); };
  const join = async () => {
    const mine = want; if (!mine || ws) return; const p = await pulse(); if (want !== mine || ws) return; if (!p.on) { again(); return; }
    const w = ws = new WebSocket(`${sock}/ws`), [hello, got, state] = mine;
    w.onopen = () => w.send(JSON.stringify({ t: 'hi', ...hello() }));
    w.onmessage = (e) => { let m: FromServer; try { m = JSON.parse(e.data); } catch { return; } if (ws !== w) return; if (m.t === 'you') { tries = 0; state(true); } got(m); };
    w.onclose = (e) => { if (ws !== w) return; ws = null; state(false); again(e.code === 4000 ? 60e3 : 0); };
  };
  return {
    pulse,
    open(...a) { want = a; tries = 0; clearTimeout(timer); void join(); },
    close() { want = null; clearTimeout(timer); const w = ws; ws = null; w?.close(1000); },
    send(m) { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(m)); return true; },
  };
}
