import * as THREE from 'three';
import type { Station } from './geo';

export interface LineDeck { path: Station[]; w: number; kind: string }
/** 큰 도로 다리의 차로 줄. 나란한 상판이 있으면 한 방향 상판이라 짝 쪽에 노란 줄, 바깥에 흰 줄, 사이에 끊긴 흰 줄을 긋고, 혼자면 가운데에 노란 줄을 긋는다. 자리는 상판 폭에서 잡은 어림이다 */
export function deckLines(decks: LineDeck[]): THREE.Mesh[] {
  const pos: { white: number[]; gold: number[] } = { white: [], gold: [] };
  decks.forEach(({ path, w, kind }, me) => {
    if (path.length < 2) return;
    // 짝: 같은 등급이고 36m 안에서 나란히 가는 다른 상판. 옆으로 떨어진 값과 높이를 점마다 적는다
    const twin = path.map((p) => { let best: { l: number; y: number } | null = null; decks.forEach((o, j) => { if (j === me || o.kind !== kind) return; for (const q of o.path) { const dx = q.x - p.x, dz = q.z - p.z, a = dx * p.tx + dz * p.tz, l = -dx * p.tz + dz * p.tx; if (Math.abs(a) < 6 && Math.abs(l) > 4 && Math.abs(l) < 36 && Math.abs(q.tx * p.tx + q.tz * p.tz) > 0.9 && Math.abs(q.y - p.y) < 6 && (!best || Math.abs(l) < Math.abs(best.l))) best = { l, y: q.y }; } }); return best as { l: number; y: number } | null; });
    const pairs = twin.filter((t) => t !== null), dual = pairs.length > path.length * 0.4, side = dual ? Math.sign(pairs.reduce((v, t) => v + Math.sign(t.l), 0)) || 1 : 1, gap = dual ? pairs.map((t) => Math.abs(t.l)).sort((a, b) => a - b)[Math.floor(pairs.length / 2)] : 0, link = kind.endsWith('_link');
    const edge = w / 2 - 0.95, near = Math.min(edge, Math.max(1.4, gap / 2 - 0.75));
    const lines: [keyof typeof pos, number, boolean][] = dual ? [['gold', side * near, false], ['white', -side * edge, false], ...(near + edge > 5.6 ? [['white', (side * (near - edge)) / 2, true] as [keyof typeof pos, number, boolean]] : [])]
      : link ? [['white', edge, false], ['white', -edge, false]]
      : [['white', edge, false], ['white', -edge, false], ...(w > 15 ? [['gold', 0.55, false], ['gold', -0.55, false], ['white', edge / 2 + 0.3, true], ['white', -edge / 2 - 0.3, true]] : [['gold', 0, false]]) as [keyof typeof pos, number, boolean][]];
    const at = (d: number, l: number) => { const f = Math.min(path.length - 1.001, Math.max(0, d)), i = Math.floor(f), k = f - i, a = path[i], b = path[i + 1], t = twin[i], y = a.y + (b.y - a.y) * k; return [a.x + (b.x - a.x) * k - (a.tz + (b.tz - a.tz) * k) * l, Math.max(y, t && Math.abs(t.l) < w ? Math.min(t.y, y + 0.3) : y) + 0.09, a.z + (b.z - a.z) * k + (a.tx + (b.tx - a.tx) * k) * l]; };
    const step = Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z) || 1;
    for (const [c, l, dash] of lines) for (let d = 0, n = (path.length - 1) * step; d < n - 0.5; d += dash ? 8 : step) { const e = Math.min(n, d + (dash ? 3 : step)), [a, b, p, q] = [at(d / step, l - 0.08), at(d / step, l + 0.08), at(e / step, l + 0.08), at(e / step, l - 0.08)]; pos[c].push(...a, ...b, ...p, ...a, ...p, ...q); }
  });
  return (['white', 'gold'] as const).filter((c) => pos[c].length).map((c) => { const g = new THREE.BufferGeometry(), v = pos[c]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c === 'white' ? '#cfcdc4' : '#b98a1e', roughness: 0.9, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.receiveShadow = true; return m; });
}
