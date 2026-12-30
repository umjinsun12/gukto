#!/usr/bin/env python3
"""받은 노선에서 일방통행을 거스르는 곳만 OSM 의 바른 줄로 옮긴다. 옮긴 곳 밖의 4m 점은 그대로 두고, 늘어난 거리는 4m 의 배수로 맞춘다.

사용: python3 -I scripts/routes/reline.py <받은 노선 json> <옮긴 노선 json> <거리 표 ts> <A-B,A-B,...> <OSM json> [...]
  A-B 는 받은 노선에서 바꿀 범위(m). 이 안에서 노선에 붙어 있는 OSM 점 둘을 골라 일방통행을 지키는 가장 짧은 자전거길로 잇는다.
게임(src/core/route.ts)은 노선을 4m 로 나눈 뒤 여섯 번 고르게 해서 작은 고리가 안으로 줄어든다. 고른 뒤의 선이 OSM 과 맞도록 점을 거꾸로 푼다."""
import heapq, json, math, multiprocessing as mp, sys
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

src, dst, table, zones, *files = sys.argv[1:]; doc = json.load(open(src)); P = doc['p']; O = (37.55, 127.02)
KX, KY = 111320 * math.cos(math.radians(O[0])), 110988.0; xy = lambda la, lo: ((lo - O[1]) * KX, -(la - O[0]) * KY); STEP = 4.0
L = np.array([xy(*p) for p in P]); C = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]
at = lambda s: np.array([np.interp(s, C, L[:, 0]), np.interp(s, C, L[:, 1])]).T
N, G, seen = {}, {}, set()
for f in files:
    for e in json.load(open(f))['elements']:
        t = e.get('tags', {})
        if e['type'] != 'way' or e['id'] in seen or 'geometry' not in e or t.get('highway') != 'cycleway': continue
        seen.add(e['id']); g = [xy(p['lat'], p['lon']) for p in e['geometry']]
        for a, b, p, q in zip(e['nodes'], e['nodes'][1:], g, g[1:]):
            N[a], N[b] = p, q; d = math.dist(p, q)
            if t.get('oneway') != '-1': G.setdefault(a, []).append((b, d, e['id']))
            if t.get('oneway') != 'yes': G.setdefault(b, []).append((a, d, e['id']))
ids = list(N); NP = np.array([N[k] for k in ids]); fine = np.arange(0, C[-1], 1.0); F = at(fine)


def smooth(q):
    for _ in range(6): r = q.copy(); q[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
    return q


def runtime(p):
    """route.ts 와 같은 방법으로 4m 점을 만든다"""
    c = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; s = np.arange(0, c[-1] + 1e-6, STEP); return smooth(np.c_[np.interp(s, c, p[:, 0]), np.interp(s, c, p[:, 1])])


REF = doc.get('ref', [0] * (len(L) - 1))  # 마디(점 i 에서 i+1)가 놓인 OSM 선
ref_at = lambda s: REF[min(len(REF) - 1, max(0, int(np.searchsorted(C, s - .01)) - 1))]


def under(q, edge):
    """점이 놓인 OSM 선의 번호"""
    def far(a, b): t = np.clip(np.dot(q - a, b - a) / max(1e-9, np.dot(b - a, b - a)), 0, 1); return np.hypot(*(q - a - t * (b - a)))
    return min(edge, key=lambda e: far(e[0], e[1]))[2]


def solve(z):
    """범위 하나를 푼다: (시작, 끝, 새 4m 점, 마디 수, 점마다 OSM 선 번호)"""
    A, B = map(float, z.split('-')); near = np.flatnonzero((fine > A) & (fine < B)); q = F[near]; hit = []
    for k in np.flatnonzero((np.hypot(NP[:, 0] - q[:, 0].mean(), NP[:, 1] - q[:, 1].mean()) < (B - A)) if B - A < 3000 else np.ones(len(NP), bool)):
        d = np.hypot(*(q - NP[k]).T); i = int(d.argmin())
        if d[i] < .8 and ids[k] in G: hit.append((fine[near[i]], ids[k]))
    hit.sort(); (sa, a), (sb, b) = hit[0], hit[-1]; D, back, via, h = {a: 0}, {}, {}, [(0, a)]
    while h:
        d, u = heapq.heappop(h)
        if u == b: break
        for v, w, wid in G.get(u, []):
            if d + w < D.get(v, 1e9): D[v] = d + w; back[v] = u; via[v] = wid; heapq.heappush(h, (d + w, v))
    way = [b]
    while way[-1] != a: way.append(back[way[-1]])
    way = way[::-1]; T = np.array([N[k] for k in way]); edge = [(np.array(N[u]), np.array(N[v]), via[v]) for u, v in zip(way, way[1:])]; s0, s1 = math.ceil((sa - 24) / STEP) * STEP, math.floor((sb + 24) / STEP) * STEP
    # 양 끝은 받은 노선의 4m 점에서 시작하고 끝난다
    pre, post = at(np.arange(s0, sa, STEP)), at(np.arange(math.ceil(sb / STEP) * STEP, s1 + 1, STEP)); T = np.vstack([pre, T, post]); T = T[np.r_[True, np.hypot(*np.diff(T, axis=0).T) > .05]]
    c = np.r_[0, np.cumsum(np.hypot(*np.diff(T, axis=0).T))]; dense = np.linspace(0, c[-1], round(c[-1] * 4) + 1); D_ = np.c_[np.interp(dense, c, T[:, 0]), np.interp(dense, c, T[:, 1])]
    for _ in range(40): D_[1:-1] = (D_[:-2] + 2 * D_[1:-1] + D_[2:]) / 4  # 꺾인 모서리를 1m 안에서 굴린다
    ctx0, ctx1 = at(np.arange(s0 - 40, s0, STEP)), at(np.arange(s1 + STEP, s1 + 41, STEP)); lead = 10; best = None
    for n in range(round(c[-1] / STEP) - 1, round(c[-1] / STEP) + 12):
        # 꺾임각만 미지수로 두고 마디를 4m 로 고정한다. 고른 뒤의 점이 목표선에 붙고 끝점이 받은 점에 닿게 한다
        i0 = np.linspace(0, len(D_) - 1, n + 1); q0 = np.c_[np.interp(i0, np.arange(len(D_)), D_[:, 0]), np.interp(i0, np.arange(len(D_)), D_[:, 1])]; h0 = np.unwrap(np.arctan2(np.diff(q0[:, 1]), np.diff(q0[:, 0])))
        def build(h): return np.vstack([D_[:1], D_[0] + np.cumsum(np.c_[np.cos(h), np.sin(h)] * STEP, 0)])
        tan = np.gradient(D_, axis=0); tan /= np.hypot(*tan.T)[:, None]; run = {'j': None}
        def cost(h):
            p = build(h); r = smooth(np.vstack([ctx0, p, ctx1]))[lead:lead + n + 1]; j = run['j']; e = r - D_[j]; off = e[:, 0] * -tan[j, 1] + e[:, 1] * tan[j, 0]
            return np.r_[off, (p[-1] - D_[-1]) * 30, np.diff(h, 2) * .25]
        S_ = smooth(np.eye(n + 1 + 2 * lead))[lead:lead + n + 1, lead:lead + n + 1]; low = np.tril(np.ones((n + 1, n)), -1); bend = np.diff(np.eye(n), 2, axis=0) * .25
        def slope(h):
            j = run['j']; dx, dz = low * (-np.sin(h) * STEP), low * (np.cos(h) * STEP); return np.vstack([S_ @ dx * -tan[j, 1:2] + S_ @ dz * tan[j, 0:1], dx[-1:] * 30, dz[-1:] * 30, bend])
        h = h0
        for _ in range(12):
            r = smooth(np.vstack([ctx0, build(h), ctx1]))[lead:lead + n + 1]; j = np.zeros(n + 1, int); lo = 0  # 앞으로만 가며 가장 가까운 점
            for i in range(n + 1): w = D_[lo:lo + 60]; lo += int(np.hypot(*(w - r[i]).T).argmin()); j[i] = lo
            run['j'] = j if _ else np.round(i0).astype(int); h = least_squares(cost, h, jac=slope, max_nfev=12, method='lm').x
        p = build(h); r = smooth(np.vstack([ctx0, p, ctx1]))[lead:lead + n + 1]; e = np.hypot(*(cKDTree(D_).query(r)[1][:, None] * 0 + r - D_[cKDTree(D_).query(r)[1]]).T); gap = cKDTree(r).query(D_)[0].max(); turn = np.abs(np.diff(h)).max(); score = e.max() * 2 + max(0, turn - 1.1) + np.hypot(*(p[-1] - D_[-1])) * 5
        if best is None or score < best[0]: best = (score, n, p, e.max(), gap, turn)
    _, n, p, e, gap, turn = best; print(f'{s0:.0f}~{s1:.0f} → 길이 {n * STEP:.0f} (+{n * STEP - (s1 - s0):.0f}m), OSM 과 가장 벌어진 곳 {e:.2f}m, 빈틈 {gap:.2f}m, 마디 꺾임 {math.degrees(turn):.0f}도')
    return (s0, s1, p, n, [under(q, edge) if sa <= s0 + i * STEP and i * STEP < n * STEP - (s1 - sb) else ref_at(s0 + i * STEP if s0 + i * STEP < sa else s1 - (n - i) * STEP) for i, q in enumerate(p)])


with mp.get_context('fork').Pool(4) as pool: jobs = pool.map(solve, zones.split(','), 1)
new, tag, last, rows, add = [], [], 0.0, [[0, 0]], 0.0
def finer(s0, s1, p, n, add):
    """옮긴 범위 안: 받은 노선의 4m 점마다 옮긴 선에서 가장 가까운 자리를 찾고, 뒤로 가지 않게 한 뒤 꺾인 곳만 남긴다"""
    ctx = lambda a, b: at(np.arange(a, b, STEP)); r = smooth(np.vstack([ctx(s0 - 40, s0), p, ctx(s1 + STEP, s1 + 41)]))[10:11 + n]; k = np.linspace(0, n, n * 8 + 1); r = np.c_[np.interp(k, np.arange(n + 1), r[:, 0]), np.interp(k, np.arange(n + 1), r[:, 1])]; o = np.arange(s0, s1 + 1, STEP); q = at(o); v, w = np.zeros(len(o)), 0
    for i in range(len(o)):  # 앞뒤 거리에서 너무 먼 자리는 보지 않는다
        lo, hi = max(w, i * 8), min(len(r), (i + n - len(o) + 1) * 8 + 1); w = lo + int(np.hypot(*(r[lo:max(hi, lo + 1)] - q[i]).T).argmin()); v[i] = k[w] * STEP
    v[-1] = n * STEP; keep = {0, len(o) - 1}; st = [(0, len(o) - 1)]
    while st:
        a, b = st.pop(); e = np.abs(v[a:b + 1] - np.interp(o[a:b + 1], [o[a], o[b]], [v[a], v[b]])); m = a + int(e.argmax())
        if e.max() > 1.2: keep.add(m); st += [(a, m), (m, b)]
    return [[o[i], s0 + add + v[i]] for i in sorted(keep)]


for s0, s1, p, n, w in jobs:
    k = np.flatnonzero((C >= last) & (C < s0 - .01)); new += [L[i] for i in k] + list(p[:-1]); tag += [REF[i - 1] if i else 0 for i in k] + [ref_at(s0)] + w[1:-1]; rows += finer(s0, s1, p, n, add); add += n * STEP - (s1 - s0); new.append(p[-1]); tag.append(w[-1]); last = s1 + .01
k = np.flatnonzero(C > last); tag += [REF[i - 1] for i in k]; new = np.array(new + [L[i] for i in k]); rows.append([round(C[-1]), round(C[-1]) + add])
c2 = np.cumsum(np.r_[0, np.hypot(*np.diff(new, axis=0).T)]); print('전체', round(C[-1], 2), '→', round(c2[-1], 2), '차이', round(c2[-1] - C[-1] - add, 3))
R0, R1 = runtime(L), runtime(new); worst = 0
for i in range(len(R0)):
    s = i * STEP
    if any(a - 28 < s < b + 28 for a, b, *_ in jobs): continue
    k = round(np.interp(s, *zip(*rows)) / STEP); worst = max(worst, math.dist(R0[i], R1[min(k, len(R1) - 1)]))
print('옮기지 않은 4m 점의 가장 큰 어긋남', round(worst, 3), 'm')
json.dump({**{k: v for k, v in doc.items() if k not in ('p', 'ref')}, 'p': [[round(O[0] - z / KY, 8), round(O[1] + x / KX, 8)] for x, z in new], **({'ref': tag[1:]} if 'ref' in doc else {})}, open(dst, 'w'))
open(table, 'w').write('/** 받은 노선 거리(m) → 옮긴 노선 거리(m). scripts/routes/reline.py 가 만든다. 사이는 곧게 잇는다 */\nexport const HAN_REBASE: [number, number][] = ' + json.dumps([[round(a), round(b)] for a, b in rows]) + ';\n')
