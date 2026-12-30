/** [처음, 끝] 이 있는 것들을 거리 100m 칸에 나누어 담는다. from~to 와 겹칠 만한 것만 적힌 차례대로 돌려준다 */
export class Spans<T extends readonly number[]> {
  private readonly cells = new Map<number, number[]>();
  constructor(private readonly list: readonly T[]) { list.forEach((q, i) => { for (let k = Math.floor(q[0] / 100); k <= Math.floor(q[1] / 100); k++) { const c = this.cells.get(k); if (c) c.push(i); else this.cells.set(k, [i]); } }); }
  over(from: number, to: number): T[] {
    const a = Math.floor(from / 100), b = Math.floor(to / 100); if (a === b) return (this.cells.get(a) ?? []).map((i) => this.list[i]);
    const at = new Set<number>(); for (let k = a; k <= b; k++) for (const i of this.cells.get(k) ?? []) at.add(i); return [...at].sort((x, y) => x - y).map((i) => this.list[i]);
  }
}
