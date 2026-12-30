"""자연석과 돌 축대. 면마다 꺾이지 않게 점마다 노멀을 따로 셈한다.
rock 하나로 된 자연석, masonry 크기가 섞인 납작한 돌이 서로 맞물린 축대."""
import math, random
from mathutils import Vector as V, noise
from buildings_namhangang import P_
from buildings import LAYERS

def _mesh(s, G, tint, mat='plaster', wrap=True, uv=1.6, mid=None):
    """점 격자 G[줄][칸] (x, y, d) 를 매끈한 면으로. 노멀은 이웃한 면에서 고르게 낸다"""
    li = LAYERS.index(mat); R, N = len(G), len(G[0]); b = len(s.p); Q = [[V((x, y, s.d0 - d)) for x, y, d in r] for r in G]; mid = V((mid[0], mid[1], s.d0 - mid[2])) if mid else sum((q for r in Q for q in r), V()) / (R * N)
    for j in range(R):
        for i in range(N):
            l, r = (Q[j][(i - 1) % N], Q[j][(i + 1) % N]) if wrap else (Q[j][max(0, i - 1)], Q[j][min(N - 1, i + 1)]); u, w = Q[min(R - 1, j + 1)][i], Q[max(0, j - 1)][i]
            n = (r - l).cross(u - w); n = n if n.length > 1e-9 else V((0, 1, 0)); n.normalize(); n = -n if n.dot(Q[j][i] - mid) < 0 else n; p = Q[j][i]
            s.p.append(p); s.n.append(n); s.t.append([(p.x + p.z) / uv, (p.y + .35 * (p.x - p.z)) / uv]); s.c.append(tint(p, n, j / (R - 1))); s.l.append([li, 1.])
    for j in range(R - 1):
        for i in range(N if wrap else N - 1):
            k = (i + 1) % N; q = (b + j * N + i, b + j * N + k, b + (j + 1) * N + k, b + (j + 1) * N + i); A, B, D = (s.p[t] for t in (q[0], q[1], q[3])); f = (B - A).cross(D - A); f = f if f.length > 1e-9 else (s.p[q[2]] - B).cross(D - B); s.f.append(tuple(reversed(q)) if f.dot(s.n[q[0]] + s.n[q[2]]) < 0 else q)

def _tone(c, seed):
    K = P_(c); O = V((seed * 7.3, seed * 3.1, seed * 5.7))
    def f(p, n, h):
        g = noise.noise(p * .9 + O) * .16 + noise.noise(p * 3.1 + O) * .13 + noise.noise(p * 8. + O) * .08; k = (.92 + g) * (.8 + .2 * min(1, h * 4)); w = .5 + .5 * noise.noise(p * 1.4 - O); return (K[0] * k * (1 + .05 * w), K[1] * k * (1 + .015 * w), K[2] * k * (1 - .05 * w))
    return f

def rock(s, x, d, y, w, t, h, c, seed=1, turn=0., peak=0., top=(0., 0.), bump=.16, crack=.09, nu=40, nv=22, rough=1.):
    """자연석. w 너비 t 두께 h 높이(m), turn 넓은 면이 도는 각도, peak 0 둥근 머리 ~ 1 뾰족한 머리, top 꼭대기가 치우친 만큼"""
    n, m = (nu, nv) if s.fine else (12, 7); C, S = math.cos(turn), math.sin(turn); O = V((seed * 13.7, seed * 5.3, seed * 9.1)); G = []
    for j in range(m + 1):
        v = j / m; a = max(0., 1 - v ** (2.6 - 1.2 * peak)) ** (.5 + .22 * peak); row = []
        for i in range(n):
            q = math.tau * i / n; cx, cz = math.cos(q), math.sin(q); sq = (abs(cx) ** 2.9 + abs(cz) ** 2.9) ** (-1 / 2.9); u = V((cx * sq * a, v * 1.3, cz * sq * a)); f = 1 + bump * (noise.noise(u * 1.5 + O) * 1.5 + noise.noise(u * 3.3 + O) * .7 * rough) + bump * .22 * rough * noise.noise(u * 9. + O)
            z = noise.noise(V((u.x * 1.2 + u.y * 2.6, u.y * .7, u.z * 1.6)) * 1.7 - O); f -= crack * max(0., 1 - abs(z) * 11) * (.4 + .6 * a)       # 갈라진 금
            X, Z, Y = cx * sq * a * f * w / 2 + top[0] * v * v, cz * sq * a * f * t / 2 + top[1] * v * v, v * h * (1 + .1 * noise.noise(V((cx, 3, cz)) + O) * (1 - v) * v * 4)
            row.append((x + X * C - Z * S, y + Y, d + X * S + Z * C))
        G.append(row)
    _mesh(s, G, _tone(c, seed))

def boulder(s, x, d, y, w, t, h, c, seed=1, turn=0., nu=40, nv=22):
    """캐낸 바위: 여러 면으로 깨졌지만 모서리가 닳고 겉이 거친 돌. w 너비 t 두께 h 높이(m). 둥근 덩이를 면 여남은 개로 깎되 모서리를 무디게 잇는다"""
    n, m = (nu, nv) if s.fine else (12, 7); r = random.Random(seed * 17); C, S = math.cos(turn), math.sin(turn); O = V((seed * 13.7, seed * 5.3, seed * 9.1)); G = []
    N = [(V((r.gauss(0, 1), abs(r.gauss(0, .8)) - .15, r.gauss(0, 1))).normalized(), r.uniform(.66, .92)) for _ in range(9)] + [(V((r.uniform(-.25, .25), 1, r.uniform(-.25, .25))).normalized(), r.uniform(.72, .9))]
    for j in range(m + 1):
        e = (j / m) ** .85 * math.pi / 2; row = []
        for i in range(n):
            q = math.tau * i / n; u = V((math.cos(q) * math.cos(e), math.sin(e), math.sin(q) * math.cos(e))); k = 1. + sum((max(0., u.dot(p)) / g) ** 11 for p, g in N); f = k ** (-1 / 11)
            f *= 1 + .07 * noise.noise(u * 2.2 + O) + .05 * noise.noise(u * 5.5 + O) + .022 * noise.noise(u * 13. + O); f *= 1 + (.12 if j < 1 else 0)
            X, Y, Z = u.x * f * w * .62, u.y * f * h * 1.12, u.z * f * t * .62; row.append((x + X * C - Z * S, y + Y, d + X * S + Z * C))
        G.append(row)
    _mesh(s, G, _tone(c, seed))

def _cut(P, a, b):
    """다각형 P 에서 a 쪽에 가까운 부분만 남긴다"""
    n = (b[0] - a[0], b[1] - a[1]); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g = lambda p: (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]; O = []
    for i, p in enumerate(P):
        q = P[(i + 1) % len(P)]; u, v = g(p), g(q)
        if u <= 0: O.append(p)
        if (u < 0) != (v < 0): k = u / (u - v); O.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
    return O

def masonry(s, at, L, H, tones, seed=1, size=.8, gap=.035, bulge=.16, earth='#5f5648'):
    """축대. at(u, v, k) 는 길이 u, 높이 v, 앞으로 k 만큼 나온 점, H(u) 는 그 자리의 높이. size 는 돌 너비(m)의 가운데 값"""
    r = random.Random(seed); C = []; v = 0.; top = max(H(L * i / 8) for i in range(9)); big = 1 if s.fine else 1.7; size *= big
    while v < top + size * .3:
        rh = size * r.uniform(.42, .8); u = r.uniform(-.5, .2) * size
        while u < L + size: w = size * r.choice((.5, .8, 1.1, 1.5, 1.9)); C.append((u + w / 2, (v + rh / 2 + r.uniform(-.22, .22) * rh) * 1.)); u += w
        v += rh
    N = 14 if s.fine else 7; q = 6; [s.quad([at(L * i / q, -.4, -.06), at(L * (i + 1) / q, -.4, -.06), at(L * (i + 1) / q, H(L * (i + 1) / q) - .05, -.06), at(L * i / q, H(L * i / q) - .05, -.06)], tuple(b - a for a, b in zip(at(0, 0, 0), at(0, 0, 1))), 'plaster', P_(earth), step=9) for i in range(q)]
    for i, c in enumerate(C):
        if not -.1 < c[0] < L + .1 or c[1] > H(min(L, max(0, c[0]))) + .05: continue
        P = [(c[0] - size * 1.4, -.35), (c[0] + size * 1.4, -.35), (c[0] + size * 1.4, top + .5), (c[0] - size * 1.4, top + .5)]
        for j, e in enumerate(C):
            if j != i and abs(e[0] - c[0]) < size * 3 and abs(e[1] - c[1]) < size * 2: P = _cut(P, c, e)
        if len(P) < 3: continue
        g = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); T = _tone(r.choice(tones), seed * 100 + i); B = bulge * r.uniform(.5, 1.5); O = V((i * 3.7, seed * 2.1, 0)); lip = H(min(L, max(0, g[0]))); rim = []
        for k in range(N):                                                     # 다각형 둘레를 각도로 훑어 모서리를 조금 둥글린다
            t = math.tau * k / N; e = (math.cos(t), math.sin(t)); D = []
            for a, b in zip(P, P[1:] + P[:1]):
                x = (b[0] - a[0], b[1] - a[1]); den = e[0] * x[1] - e[1] * x[0]
                if abs(den) > 1e-9: z = ((a[0] - g[0]) * x[1] - (a[1] - g[1]) * x[0]) / den; D += [z] if z > 0 else []
            D = min(D) if D else .1; rim.append((e, max(.05, D * (1. - .06 * r.random()) - gap)))
        G = []
        for f, z in ((1., -.05), (.97, .35), (.86, .72), (.6, .95), (.3, 1.), (.02, 1.)):
            G.append([])
            for e, D in rim: u, h = g[0] + e[0] * D * f, min(lip + .06, g[1] + e[1] * D * f); G[-1].append(at(u, h, z * B * (1 + .35 * noise.noise(V((u * 2.2, h * 2.2, 0)) + O)) if z > 0 else -.05))
        _mesh(s, G, lambda p, n, h: T(p, n, 1.) if h > .1 else tuple(v * .6 for v in T(p, n, 1.)), mid=at(g[0], g[1], -.5))
