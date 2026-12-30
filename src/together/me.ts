/** 이 기기에만 두는 것: 별명, 혼자 달리기, 숨긴 사람, 서버가 같은 사람인지 알아보는 비밀 값 */
export const NAME_MAX = 10;
interface Saved { name: string; key: string; /** 아직 고르지 않았으면 null */ mode: 'together' | 'alone' | null; hidden: { id: string; name: string }[]; /** 처음 알림을 이미 보였다 */ asked: boolean }
const KEY = 'gukto.together', HOW = ['느긋한', '씩씩한', '부지런한', '졸린', '반짝이는', '배고픈', '상쾌한', '든든한', '재빠른', '새침한'], WHO = ['왜가리', '수달', '고라니', '다람쥐', '물총새', '백로', '두루미', '너구리', '청둥오리', '쏘가리', '잠자리', '참새'];
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const anyName = () => `${pick(HOW)} ${pick(WHO)}`;
export class Me {
  private d: Saved;
  constructor() {
    let o: Partial<Saved> = {}; try { o = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* 저장을 막아 둔 기기에서는 이번에만 쓴다 */ }
    this.d = {
      name: typeof o.name === 'string' && o.name.trim() ? [...o.name].slice(0, NAME_MAX).join('') : anyName(), mode: o.mode === 'together' || o.mode === 'alone' ? o.mode : null,
      key: typeof o.key === 'string' && /^[0-9a-f]{32}$/.test(o.key) ? o.key : Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) => v.toString(16).padStart(2, '0')).join(''),
      hidden: Array.isArray(o.hidden) ? o.hidden.filter((h) => typeof h?.id === 'string').slice(-200) : [], asked: o.asked === true,
    };
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* 위와 같다 */ } }
  get name() { return this.d.name; } set name(v) { this.d.name = v; this.save(); }
  get mode() { return this.d.mode; } set mode(v) { this.d.mode = v; this.save(); }
  get asked() { return this.d.asked; } set asked(v) { this.d.asked = v; this.save(); }
  get key() { return this.d.key; }
  get hidden() { return this.d.hidden; }
  hides(id: string) { return this.d.hidden.some((h) => h.id === id); }
  hide(id: string, name: string) { if (!this.hides(id)) this.d.hidden.push({ id, name }); this.save(); }
  showAll() { this.d.hidden = []; this.save(); }
}
