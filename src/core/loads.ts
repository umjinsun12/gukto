import { at } from './at';
import { DefaultLoadingManager } from 'three';

/** 받은 양을 센다. 기다리는 화면의 막대가 쓴다. 브라우저가 적어 주는 실제 파일 크기라 어림이 아니다 */
const PLACE = /\/(tex|models|assets)\//;
/** 모든 노선이 함께 쓰는 코드, 글꼴, 그림, 모형의 크기(바이트). 두 노선을 열어 겹치는 파일을 더한 값이다 */
export const COMMON = 19.5e6;
const seen = new Map<string, number>();
if (typeof PerformanceObserver !== 'undefined') try { new PerformanceObserver((l) => { for (const e of l.getEntries() as PerformanceResourceTiming[]) if (PLACE.test(e.name)) seen.set(e.name, e.decodedBodySize || e.encodedBodySize); }).observe({ type: 'resource', buffered: true }); } catch { /* 세지 못하면 받기가 끝날 때 한꺼번에 찬다 */ }
export const received = () => { let n = 0; for (const v of seen.values()) n += v; return n; };

/** 모형과 그림을 받은 수. 단계 하나가 자기 몫 안에서 얼마나 받았는지 잴 때 쓴다 */
const files = { asked: 0, got: 0 };
let lost = '';
DefaultLoadingManager.setURLModifier(at); // 모형과 그림을 받는 three 의 모든 loader 가 이 주소를 쓴다
{ const M = DefaultLoadingManager, { itemStart, itemEnd, itemError } = M;
  M.itemStart = (u) => { files.asked++; itemStart(u); }; M.itemEnd = (u) => { files.got++; itemEnd(u); }; M.itemError = (u) => { lost = u; itemError(u); }; }
export const mark = () => ({ ...files });
/** mark 뒤로 받은 몫 0~1. 더 부른 것이 없으면 0 */
export const since = (m: { asked: number; got: number }) => (files.asked > m.asked ? Math.max(0, files.got - m.got) / (files.asked - m.asked) : 0);

/** 무엇을 받지 못했는지 달리는 사람의 말로 */
export function whatFailed(e: unknown): string {
  const text = `${e instanceof Error ? e.message : ''} ${(e as { target?: { src?: string } })?.target?.src ?? ''}`, net = e instanceof TypeError || !(e instanceof Error) || /fetch|load|Load|받지 못|불러오지 못/.test(text), at = `${text} ${net ? lost : ''}`; lost = '';
  if (!navigator.onLine) return '인터넷 연결이 끊겨 길을 받지 못했습니다.';
  if (!net) return '3D 화면을 만들지 못했습니다.';
  if (/구간 자료|\/data\//.test(at)) return '길과 땅 자료를 받지 못했습니다.';
  if (/module|\.js/.test(at)) return '달리기 화면의 코드를 받지 못했습니다.';
  if (/\/models\/|나무 자료/.test(at)) return '나무와 건물 모형을 받지 못했습니다.';
  if (/\/tex\//.test(at)) return '바닥과 하늘 그림을 받지 못했습니다.';
  return '필요한 자료를 받지 못했습니다.';
}
