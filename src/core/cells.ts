/** 네모 범위가 있는 것들을 칸에 나누어 담는다. 한 자리에 걸치는 것만 적힌 순서대로 돌려준다.
 *  땅 높이는 조각 하나를 짓는 동안 수십만 번 묻는다. 집터와 고른 바닥이 늘어도 멀리 있는 것을 훑지 않게 한다 */
export class Cells<T> {
  private readonly map = new Map<number, T[]>();
  constructor(items: readonly T[], /** [x 처음, x 끝, z 처음, z 끝] */ box: (q: T) => number[], private readonly size = 32) {
    for (const q of items) { const [x0, x1, z0, z1] = box(q).map((v) => Math.floor(v / size)); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = this.key(i, j), list = this.map.get(k); if (list) list.push(q); else this.map.set(k, [q]); } }
  }
  private key(i: number, j: number) { return (i + 4096) * 8192 + j + 4096; }
  at(x: number, z: number): readonly T[] { return this.map.get(this.key(Math.floor(x / this.size), Math.floor(z / this.size))) ?? NONE; }
}
const NONE: never[] = [];
