#!/usr/bin/env python3
"""노선에서 정한 범위만 OSM 도로 위로 옮긴다. 일방통행과 회전교차로는 바른 방향으로만 지난다. 나머지 점은 그대로 둔다.

사용: python3 -I scripts/routes/onroad.py <받은 line.json> <옮긴 line.json> <A-B,A-B,...> <OSM json> [...]
  line.json  {"q": [[위도, 경도]...], "ref": [그 점에서 시작하는 선분의 OSM way 번호...]}
  A-B        받은 노선에서 옮길 범위(m). 범위 바로 바깥의 OSM 점 둘을, 받은 선에서 덜 벗어나는 찻길로 잇는다
쓰는 곳: oneway.py --roads 가 거꾸로 간다고 알린 곳과, OSM 선이 없어 공식 좌표를 쓴 곳(ref 가 0 이하).
한강처럼 자전거길 안의 작은 고리를 게임의 4m 점까지 맞춰야 하면 reline.py 를 쓴다."""
import heapq, json, math, sys

src, dst, zones, *files = sys.argv[1:]; doc = json.load(open(src)); Q, REF = [tuple(p) for p in doc['q']], doc['ref']
LA, LO = Q[len(Q) // 2]; KX, KY = 111320 * math.cos(math.radians(LA)), 110988; xy = lambda p: ((p[1] - LO) * KX, (p[0] - LA) * KY)
L = [xy(p) for p in Q]; C = [0.0]
for a, b in zip(L, L[1:]): C.append(C[-1] + math.dist(a, b))
SKIP = ('motorway', 'motorway_link', 'footway', 'steps', 'path', 'proposed', 'construction', 'corridor', 'platform', 'pedestrian')
key = lambda la, lo: (round(la, 7), round(lo, 7)); G, seen = {}, set()
for f in files:
    for e in json.load(open(f))['elements']:
        t = e.get('tags', {})
        if e['type'] != 'way' or e['id'] in seen or 'geometry' not in e or t.get('highway') in (None, *SKIP) or t.get('area') == 'yes': continue
        seen.add(e['id']); g = [key(p['lat'], p['lon']) for p in e['geometry']]; o = t.get('oneway:bicycle', t.get('oneway', 'yes' if t.get('junction') == 'roundabout' else 'no'))
        # 좁은 샛길은 찻길보다 조금 비싸게 쳐서 앞마당을 지나지 않게 한다
        k = 1.6 if t['highway'] in ('service', 'track') else 1
        for a, b in zip(g, g[1:]):
            if o != '-1': G.setdefault(a, []).append((b, e['id'], k)); G.setdefault(b, [])
            if o != 'yes': G.setdefault(b, []).append((a, e['id'], k)); G.setdefault(a, [])


def off(p, near):
    """받은 선까지의 거리(m)"""
    best = 1e9
    for a, b in near:
        dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))); best = min(best, math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t))
    return best


out, ref, last = [], [], 0
for z in zones.split(','):
    A, B = map(float, z.split('-')); i = max(k for k in range(len(Q)) if C[k] <= A and key(*Q[k]) in G); j = min(k for k in range(len(Q)) if C[k] >= B and key(*Q[k]) in G)
    near = list(zip(L[i:j], L[i + 1:j + 1])); a, b = key(*Q[i]), key(*Q[j]); D, back, h, memo = {a: 0}, {}, [(0, a)], {}
    while h:
        d, u = heapq.heappop(h)
        if u == b: break
        if d > D[u]: continue
        for v, w, k in G[u]:
            p, q = xy(u), xy(v)
            if v not in memo: memo[v] = off(q, near)
            if memo[v] > 60: continue
            c = d + math.dist(p, q) * k * (1 + (max(memo[u] if u in memo else 0, memo[v], off(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), near)) / 12) ** 2) + .01
            if c < D.get(v, 1e18): D[v] = c; back[v] = (u, w); heapq.heappush(h, (c, v))
    if b not in back: sys.exit(f'{z}: 이을 길을 찾지 못했다')
    way, tag = [b], []
    while way[-1] != a: u, w = back[way[-1]]; way.append(u); tag.append(w)
    way, tag = way[::-1], tag[::-1]; out += Q[last:i] + way[:-1]; ref += REF[last:i] + tag; last = j
    m = sum(math.dist(xy(p), xy(q)) for p, q in zip(way, way[1:])); print(f'{C[i]:.0f}~{C[j]:.0f}m → {m:.0f}m ({m - C[j] + C[i]:+.0f}), 받은 선에서 가장 먼 점 {max(off(xy(p), near) for p in way):.1f}m, 선 {len(dict.fromkeys(tag))}개')
out += Q[last:]; ref += REF[last:]; d = [0.0]
for p, q in zip(out, out[1:]): d.append(d[-1] + math.dist(xy(p), xy(q)))
print('길이', round(C[-1], 1), '→', round(d[-1], 1)); json.dump({'q': [list(p) for p in out], 'd': [round(v, 2) for v in d], 'ref': ref}, open(dst, 'w'))
