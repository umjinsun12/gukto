/** 도착 알림과 도장을 먼저 보여 주는 시간, 다음 노선까지 세는 시간(초) */
export const NOTICE = 2, COUNT = 5;
/** 도장이나 인증센터 알림이 길게 남아 있어도 이만큼만 기다린다 */
const NOTICE_MAX = 7;

/** 노선 끝에 닿은 뒤의 차례: 알림 → 5초 세기 → 다음 노선. 화면을 모르는 순수한 셈이다 */
export class Handover {
  phase: 'notice' | 'count' | 'go' = 'notice';
  private t = 0;
  /** auto 는 닿기 직전에 자동 주행이었는가. 이어진 노선에서 그대로 켠다 */
  constructor(public auto: boolean) {}
  /** 남은 초. 5, 4, 3, 2, 1 로 보인다 */
  get left() { return this.phase === 'notice' ? COUNT : this.phase === 'go' ? 0 : Math.max(0, Math.ceil(COUNT - this.t)); }
  /** 남은 시간의 몫(1 → 0) */
  get share() { return this.phase === 'notice' ? 1 : this.phase === 'go' ? 0 : Math.max(0, 1 - this.t / COUNT); }
  skip() { this.phase = 'go'; }
  /** busy 는 도장이나 도착 알림이 아직 보이는가. 차례가 바뀌면 참을 돌려준다 */
  update(dt: number, busy: boolean) {
    if (this.phase === 'go') return false;
    this.t += dt;
    if (this.phase === 'notice') { if (this.t < NOTICE || (busy && this.t < NOTICE_MAX)) return false; this.phase = 'count'; this.t = 0; return true; }
    if (this.t < COUNT) return false;
    this.phase = 'go'; return true;
  }
}
