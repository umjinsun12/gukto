/**
 * 플레이어 상태. 화면이나 입력 장치를 모르는 순수 데이터라서 그대로 직렬화할 수 있다.
 * 나중에 다른 접속자는 네트워크로 받은 PlayerState를 PlayerStore에 넣기만 하면 아바타가 생긴다.
 */
export interface PlayerState {
  id: string;
  name: string;
  sectionId: string;
  x: number;
  y: number;
  z: number;
  /** 진행 방향(rad). 앞 = (sin h, cos h) */
  heading: number;
  /** m/s */
  speed: number;
  /** -1(왼쪽) ~ 1(오른쪽) 기울기 */
  lean: number;
  pitch: number;
  /** 진행 방향의 길 경사(0.06 = 6%). 잡음을 거른 고도에서 잰다 */
  grade: number;
  /** 오르막이 급해 내려서 끌고 걷는 중 */
  walk: boolean;
  /** 누적 주행 거리(m). 바퀴와 페달 각도에 쓴다. */
  odometer: number;
  /** 노선 시작점 기준 진행 거리 */
  s: number;
  auto: boolean;
  jersey: string;
}

export const createPlayer = (id: string, name: string, sectionId: string, jersey: string): PlayerState => ({
  id, name, sectionId, jersey, x: 0, y: 0, z: 0, heading: 0, speed: 0, lean: 0, pitch: 0, grade: 0, walk: false, odometer: 0, s: 0, auto: false,
});

export class PlayerStore {
  private readonly players = new Map<string, PlayerState>();
  constructor(readonly localId: string) {}
  get local() { return this.players.get(this.localId)!; }
  upsert(p: PlayerState) { this.players.set(p.id, p); }
  remove(id: string) { this.players.delete(id); }
  all() { return this.players.values(); }
}
