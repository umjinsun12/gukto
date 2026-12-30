/** 노선마다 다른 모형과 그림의 선반. 한 번 받은 것은 조각이 바뀌어도 들고 있다가,
 *  시작 화면에서 다른 노선을 골라 그 첫 조각을 다 지으면 새 노선이 쓰지 않은 것만 놓는다. 두 노선이 함께 쓰는 것은 다시 받지 않는다 */
interface Item { round: number; drop(keep: Set<unknown>): void }
const items = new Map<string, Item>();
let round = 0;

/** 쓸 때마다 부른다. drop 은 받아 둔 것을 잊고 지우는 일이다 */
export function use(key: string, drop: Item['drop']) { const q = items.get(key); if (q) q.round = round; else items.set(key, { round, drop }); }
/** 다른 노선을 골랐다 */
export function turn() { round++; }
/** 고른 노선의 첫 조각을 다 지었다. 그동안 아무도 쓰지 않은 것을 놓는다 */
export function sweep(keep: Set<unknown>) { for (const [k, q] of items) if (q.round !== round) { items.delete(k); q.drop(keep); } }
/** 받아 둔 묶음을 지운다. 아직 받는 중이면 다 받은 뒤에 지운다 */
export const discard = <T>(p: Promise<T> | null | undefined, list: (q: T) => Iterable<{ dispose(): void }>) => (keep: Set<unknown>) => { p?.then((q) => { for (const x of list(q)) { keep.delete(x); x.dispose(); } }, () => {}); };
