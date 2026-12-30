#!/usr/bin/env python3
"""노선이 OSM 의 일방통행 자전거길과 회전교차로를 거꾸로 지나는 곳을 찾는다.

사용: python3 -I scripts/routes/oneway.py <노선 json> <OSM json> [OSM json ...] [--game]
  --game 은 게임(src/core/route.ts)처럼 4m 로 나누어 고르게 한 선으로 견준다. 작은 고리를 넣은 노선은 이것으로 본다
  노선 json  {"p": [[위도, 경도], ...]}. 달리는 순서대로 적는다
  OSM json   Overpass 의 'out body geom' 결과. 노선 둘레의 highway 선이 들어 있으면 된다
나오는 줄: 시작~끝(노선 거리 m)  바름|거꾸로  이름  OSM 선 번호
  지도에서 2.5m 안에 놓인 선 가운데 방향이 가장 나란한 것과 견준다. 바르게 가는 일방통행도 함께 적고, 갈림목에서 스친 6m 아래는 적지 않는다."""
import json, math, sys

ROADS = ('cycleway', 'path', 'footway', 'service', 'living_street', 'unclassified', 'residential', 'track')


def scan(line, files, tol=2.5, game=False):
    la0, lo0 = line[0]; kx, ky = 111320 * math.cos(math.radians(la0)), 110988
    xy = lambda la, lo: ((lo - lo0) * kx, (la - la0) * ky)
    L = [xy(*p) for p in line]; seg, seen, grid = [], set(), {}
    for f in files:
        for e in json.load(open(f))['elements']:
            t = e.get('tags', {})
            if e['type'] != 'way' or e['id'] in seen or 'geometry' not in e or t.get('highway') not in ROADS: continue
            seen.add(e['id']); g = [xy(p['lat'], p['lon']) for p in e['geometry']]; o = t.get('oneway:bicycle', t.get('oneway')); one = o in ('yes', '-1') or t.get('junction') == 'roundabout'
            if o == '-1': g = g[::-1]
            seg += [(a, b, one, e['id'], t.get('name', '')) for a, b in zip(g, g[1:]) if a != b]
    for k, (a, b, *_) in enumerate(seg):
        n = int(math.dist(a, b) / 15) + 1
        for i in range(n + 1): grid.setdefault((int((a[0] + (b[0] - a[0]) * i / n) // 30), int((a[1] + (b[1] - a[1]) * i / n) // 30)), set()).add(k)
    if game:
        c = [0.0]
        for a, b in zip(L, L[1:]): c.append(c[-1] + math.dist(a, b))
        p, j = [], 1
        for i in range(int(c[-1] // 4) + 1):
            while j < len(c) - 1 and c[j] < i * 4: j += 1
            t = min(1, max(0, (i * 4 - c[j - 1]) / (c[j] - c[j - 1] or 1))); p.append((L[j - 1][0] + (L[j][0] - L[j - 1][0]) * t, L[j - 1][1] + (L[j][1] - L[j - 1][1]) * t))
        for _ in range(6): p = p[:1] + [((a[0] + 2 * b[0] + d[0]) / 4, (a[1] + 2 * b[1] + d[1]) / 4) for a, b, d in zip(p, p[1:], p[2:])] + p[-1:]
        L = p
    s, out = 0.0, []
    for a, b in zip(L, L[1:]):
        d = math.dist(a, b)
        if d < .01: continue
        ux, uy = (b[0] - a[0]) / d, (b[1] - a[1]) / d; n = max(1, int(d / 2))
        for i in range(n):
            x, z = a[0] + (b[0] - a[0]) * (i + .5) / n, a[1] + (b[1] - a[1]) * (i + .5) / n; best = None
            for q in {(int(x // 30) + i_, int(z // 30) + j_) for i_ in (-1, 0, 1) for j_ in (-1, 0, 1)}:
                for k in grid.get(q, ()):
                    A, B, one, wid, nm = seg[k]; l = math.dist(A, B); vx, vy = (B[0] - A[0]) / l, (B[1] - A[1]) / l; t = max(0, min(l, (x - A[0]) * vx + (z - A[1]) * vy)); e = math.hypot(x - A[0] - vx * t, z - A[1] - vy * t); dot = vx * ux + vy * uy
                    if abs(dot) > .6 and e < tol and (best is None or e < best[0]): best = (e, one, dot > 0, wid, nm)
            if best and best[1]:
                m = s + (4 if game else d) * (i + .5) / n
                if out and out[-1][2] == best[2] and m - out[-1][1] < 12: out[-1][1] = m; out[-1][4].add(best[3])
                else: out.append([m, m, best[2], best[4], {best[3]}])
        s += 4 if game else d
    return [q for q in out if q[1] - q[0] > 6]


if __name__ == '__main__':
    a = [q for q in sys.argv[1:] if q != '--game']
    if len(a) < 2: sys.exit(__doc__)
    r = scan(json.load(open(a[0]))['p'], a[1:], game='--game' in sys.argv)
    for a, b, ok, nm, ids in r: print(f'{a:.0f}~{b:.0f}', '바름' if ok else '거꾸로', nm or '(이름 없음)', ' '.join(map(str, sorted(ids)[:6])))
    print('거꾸로 가는 곳', sum(not q[2] for q in r))
