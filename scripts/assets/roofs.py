"""여러 노선이 함께 쓰는 지붕 부품: 기와(giwa)와 물결 슬레이트(wave).
골과 겹침은 재질 그림(buildings_tex.py 의 giwa, wave)이 내고, 모형은 들린 처마, 용마루와 내림마루, 처마 끝의 막새, 장식 기와만 만든다.
좌표는 다른 건물과 같다: x 오른쪽, y 위, d 앞. 점은 모두 (x, y, d)."""
import math
from mathutils import Vector as V
from buildings_hangang import B, lin, M, P_
MEAN = {'giwa': (.41, .415, .42), 'wave': (.358, .355, .318), 'redbrick': (.45, .29, .2)}                # 재질 그림의 평균 밝기(선형)
def tone(h, mat='giwa'): return tuple(a / b for a, b in zip(lin(h), MEAN[mat]))
def patch(s, f, nu, nv, up, mat, tint):
    """f(u, w) → (점, uv) 로 휜 면 하나. 노멀은 이웃 점에서 잰다. up 은 앞면이 보는 쪽"""
    li = B.LAYERS.index(mat); b = len(s.p); up = V((up[0], up[1], -up[2])); G = [[f(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)]; at = lambda j, i: V((G[j][i][0][0], G[j][i][0][1], s.d0 - G[j][i][0][2]))
    for j in range(nv + 1):
        for i in range(nu + 1):
            a = at(j, min(i + 1, nu)) - at(j, max(i - 1, 0)); k = j if a.length > 1e-4 else j - 1; a = a if a.length > 1e-4 else at(k, nu) - at(k, 0); n = a.cross(at(min(j + 1, nv), i) - at(max(j - 1, 0), i)).normalized(); n = n if n.dot(up) > 0 else -n
            s.p.append(at(j, i)); s.n.append(n); s.t.append(list(G[j][i][1])); s.c.append(tint); s.l.append([li, 1.])
    flip = (at(0, nu) - at(0, 0)).cross(at(nv, 0) - at(0, 0)).dot(up) < 0
    for j in range(nv):
        for i in range(nu): a = b + j * (nu + 1) + i; q = (a, a + 1, a + nu + 2, a + nu + 1); s.f.append(tuple(reversed(q)) if flip else q)
def plane(s, a, b, c, d, tint, mat='giwa', lift=(0, 0), sag=0., ends=None, low='#4a4038', under=True):
    """지붕 한 면(under 가 거짓이면 밑면은 만들지 않는다). a, b 는 처마의 두 끝, c, d 는 그 위(b 위가 c). lift 는 처마 두 끝이 들리는 높이, sag 는 가운데가 처지는 깊이. ends 를 주면 그 색의 막새를 처마에 줄지어 놓는다. 처마 끝의 높이를 돌려준다"""
    A, B_, C, D = map(V, (a, b, c, d)); e = (B_ - A); e.y = 0; L = e.length; e /= L; tw, th = B.TILE[mat]; m = (A + B_) / 2; q = (C + D) / 2 - m; q -= e * q.dot(e); S = max(q.length, .01); out = V((-q.x, 0, -q.z)).normalized()
    def at(u, w):
        p = A.lerp(B_, u).lerp(D.lerp(C, u), w); uv = ((p - A).dot(e) / tw, w * S / th); k = lift[0] * max(0, 1 - u / .4) ** 2 + lift[1] * max(0, (u - .6) / .4) ** 2; p.y += k * (1 - w) ** 2 - sag * 4 * w * (1 - w); return p, uv
    f = s.fine; bent = f and (max(lift) > 0 or sag > 0); patch(s, at, max(1, round(L / 1.2)) if bent else max(1, round(L / 3)) if f else 1, 4 if bent else 2 if f else 1, (out.x * .3, 1, out.z * .3), mat, tint)
    if under: s.quad([tuple(at(u, w)[0] - V((0, .09, 0))) for u, w in ((0, 0), (1, 0), (1, 1), (0, 1))], (0, -1, 0), 'steel', M(low), step=4)
    # 처마 끝 두께와 막새
    n = max(1, round(L / 1.2)) if bent else 1
    for i in range(n): p, r = at(i / n, 0)[0], at((i + 1) / n, 0)[0]; dn = V((0, .1, 0)); s.quad([tuple(p), tuple(r), tuple(r - dn), tuple(p - dn)], tuple(out), 'steel', M(low), flat=True)
    if f and ends:                                          # 수키와: 옆에서 스치듯 보면 그림만으로는 평평해 보여, 그림의 줄 위에 세 면짜리 둥근 줄을 얹는다
        c0, d0 = (C - A).dot(e), (D - A).dot(e); ks = 2 if bent else 1; hw, hh = .075, .075
        for i in range(int(L / .3 + .5)):
            x = .15 + .3 * i; top = min(1., x / d0 if d0 > 1e-6 else 1., (L - x) / (L - c0) if L - c0 > 1e-6 else 1.); R = []
            if x > L - .03 or top < .03: continue
            for z in range(ks + 1): w = top * z / ks; l0, l1 = w * d0, L * (1 - w) + w * c0; u = (x - l0) / max(l1 - l0, 1e-6); o = at(min(1, max(0, u)), w)[0]; R.append((o, w * S / th))
            g = lambda o, a, h: tuple(o + e * a + V((0, h, 0)) + (out * .05 if o is R[0][0] else V())); K = [(-hw, -.01), (-hw * .55, hh), (hw * .55, hh), (hw, -.01)]
            for (o, v0), (o1, v1) in zip(R, R[1:]):
                for (a, h), (a1, h1) in zip(K, K[1:]): q0, q1 = .125 + a / 1.2 * .9, .125 + a1 / 1.2 * .9; s.quad([g(o, a, h), g(o, a1, h1), g(o1, a1, h1), g(o1, a, h)], tuple(e * ((a + a1) / hw * .7) + V((0, 1, 0)) + out * .3), mat, tint, uv=[(q0, v0), (q1, v0), (q1, v1), (q0, v1)], flat=True)
            o = R[0][0]; s.quad([g(o, *k) for k in K], tuple(out), 'concrete', P_(ends), flat=True)
    return at
def cap(s, P, r, h, tint, end=None, base='#3c3d40', deep=0.):
    """마루: 꺾은선 P 를 따라 얹은 둥근 기와 줄. end=(색, 크기) 면 첫 점에 장식 기와를 세운다(글자는 넣지 않는다)"""
    P = [V(p) for p in P]; k = [(-1, -.25), (-.92, .35), (-.55, .82), (0, 1), (.55, .82), (.92, .35), (1, -.25)] if s.fine else [(-1, -.25), (-.7, .8), (.7, .8), (1, -.25)]; run = 0
    for a, b in zip(P, P[1:]):
        t = (b - a); L = t.length; t /= L; x = t.cross(V((0, 1, 0))).normalized(); y = x.cross(t).normalized(); y = y if y.y > 0 else -y
        for (p, q), (p1, q1) in zip(k, k[1:]):
            m = x * ((p + p1) * h) + y * ((q + q1) * r); g = lambda o, u, v: tuple(o + x * (u * r) + y * (v * h)); s.quad([g(a, p, q), g(a, p1, q1), g(b, p1, q1), g(b, p, q)], tuple(m), 'giwa', tint, uv=[((.5 + p * .22) / 4, run / 1.2), ((.5 + p1 * .22) / 4, run / 1.2), ((.5 + p1 * .22) / 4, (run + L) / 1.2), ((.5 + p * .22) / 4, (run + L) / 1.2)], flat=True)
        if deep: [s.quad([tuple(a + x * k_ * r * .8), tuple(b + x * k_ * r * .8), tuple(b + x * k_ * r * .8 - V((0, deep, 0))), tuple(a + x * k_ * r * .8 - V((0, deep, 0)))], tuple(x * k_), 'concrete', P_(base), flat=True) for k_ in (-1, 1)]
        run += L
    if end:
        c, z = end; t = P[0] - P[1]; t.y = 0; t.normalize(); x = t.cross(V((0, 1, 0))).normalized(); o = P[0] + t * .04
        for w, c1, dk in ((1., c, .0), (.74, base, .05)) if s.fine else ((1., c, 0),):
            K = [(-.5, -.42), (-.56, .25), (-.4, .62), (0, .8), (.4, .62), (.56, .25), (.5, -.42)]; g = lambda u, v, k_: tuple(o + t * k_ + V((0, 1, 0)) * ((v * w + .12 * (1 - w)) * z) + x * (u * w * z))
            for i in (0, 2, 4): s.quad([g(0, 0, .06 + dk), g(*K[i], .06 + dk), g(*K[i + 1], .06 + dk), g(*K[i + 2], .06 + dk)], tuple(t), 'concrete', P_(c1), flat=True)
            s.quad([g(0, 0, .06 + dk), g(*K[6], .06 + dk), g(*K[0], .06 + dk), g(*K[0], .06 + dk)], tuple(t), 'concrete', P_(c1), flat=True)
            if dk == 0:
                for p, q in zip(K, K[1:]): s.quad([g(*p, -.12), g(*q, -.12), g(*q, .06), g(*p, .06)], tuple(x * (p[0] + q[0]) + V((0, 1, 0)) * (p[1] + q[1])), 'concrete', P_(c), flat=True)
def giwa(s, x0, x1, d0, d1, y, h, c, o=.6, mat='giwa', cc=None, lift=.18, end=True, ends=None, sag=.06, low='#4a4038', r=.13, near='senw'):
    """모임지붕. 벽 자리 x0..x1, d0..d1 에서 처마가 o 만큼 나온다. y 처마, h 처마에서 용마루까지. near 는 길에서 보여 둥근 수키와를 모형으로 얹을 면(s 앞, e 오른쪽, n 너머, w 왼쪽)"""
    X0, X1, D0, D1 = x0 - o, x1 + o, d0 - o, d1 + o; w = min(X1 - X0, D1 - D0) / 2; long = X1 - X0 >= D1 - D0; a, b = ((X0 + w, y + h, D0 + w), (X1 - w, y + h, D0 + w)) if long else ((X0 + w, y + h, D0 + w), (X0 + w, y + h, D1 - w)); K = tone(cc or c)
    E = [(X0, y, D0), (X1, y, D0), (X1, y, D1), (X0, y, D1)]; R = [a, b, b, a] if long else [a, a, b, b]; T = tone(c, mat); ends = ends if ends is not None else c if mat == 'giwa' else None
    for i in range(4): j = (i + 1) % 4; plane(s, E[i], E[j], R[j], R[i], T, mat, (lift, lift), sag, ends if 'senw'[i] in near else None, low)
    for i in range(4): cap(s, hipline(E[i], R[i], lift, sag, s.fine), r, r * 1.15, K, (cc or c, r * 3.) if end else None)
    if math.dist(a, b) > .1: cap(s, crest(a, b, s.fine), r * 1.25, r * 1.8, K, (cc or c, r * 3.4) if end else None, deep=.3); end and cap(s, [b, tuple(V(b).lerp(V(a), .02))], r * 1.25, r * 1.8, K, (cc or c, r * 3.4))
def hipline(e, r, lift, sag, fine, n=5):
    A, C = V(e), V(r); n = n if fine else 1; P = []
    for i in range(n + 1): w = i / n; p = A.lerp(C, w); p.y += lift * (1 - w) ** 2 - sag * 4 * w * (1 - w) + .05; P.append(tuple(p))
    return P
def crest(a, b, fine, up=.16, n=8):
    """두 끝이 살짝 들린 용마루"""
    A, C = V(a), V(b); n = n if fine else 1; P = []
    for i in range(n + 1): u = i / n; p = A.lerp(C, u); p.y += up * (2 * u - 1) ** 4 + .08; P.append(tuple(p))
    return P
def paljak(s, x0, x1, d0, d1, y, gy, ty, gx0, gx1, gh, c, wood='#7a5a40', o=.75, cc=None, lift=.22, sag=.08, disc=None, low='#5b4434', r=.15, near='senw'):
    """팔작지붕, 용마루는 x 방향. 처마 y, 합각 밑 gy, 용마루 ty. 합각은 x=gx0, gx1 에 서고 폭이 2·gh 다. disc 는 합각 둘레 막새의 색"""
    X0, X1, D0, D1 = x0 - o, x1 + o, d0 - o, d1 + o; m = (D0 + D1) / 2; T, K = tone(c), tone(cc or c); E = [(X0, y, D0), (X1, y, D0), (X1, y, D1), (X0, y, D1)]; G = [(gx0, gy, m - gh), (gx1, gy, m - gh), (gx1, gy, m + gh), (gx0, gy, m + gh)]; f = .45; a, b = (gx0 - f, ty, m), (gx1 + f, ty, m)
    for i in range(4): j = (i + 1) % 4; plane(s, E[i], E[j], G[j], G[i], T, 'giwa', (lift, lift), sag, c if 'senw'[i] in near else None, low)
    for k in (-1, 1): plane(s, (gx0 - f, gy, m + k * gh), (gx1 + f, gy, m + k * gh), b, a, T, 'giwa', (0, 0), sag, None, low)
    for i in range(4): cap(s, hipline(E[i], G[i], lift, sag, s.fine), r, r * 1.3, K, (cc or c, r * 2.7))
    for x, q in ((gx0 - f, -1), (gx1 + f, 1)):
        for k in (-1, 1):
            lo, hi = V((x, gy + .04, m + k * gh)), V((x, ty + .04, m)); cap(s, [tuple(lo), tuple(hi)], r * .8, r, K, (cc or c, r * 2.2)); L = (hi - lo).length; t = (hi - lo) / L
            e0, e1 = lo + V((0, .12, 0)), hi + V((0, .16, 0)); dn = V((0, .44, 0)); s.quad([tuple(e0), tuple(e1), tuple(e1 - dn), tuple(e0 - dn)], (q, 0, 0), 'steel', M('#3a3532'), flat=True)          # 박공널
            if s.fine:                                      # 합각 둘레의 둥근 막새
                for i in range(int(L / .28)):
                    p = lo + t * (.14 + .28 * i); p.x += q * .16; p.y -= .06; g = [tuple(p + V((0, .085 * math.sin(v), .085 * math.cos(v)))) for v in [math.tau * z / 6 for z in range(6)]]; [s.quad([g[0], *[g[z] for z in zz]], (q, 0, 0), 'concrete', P_(disc or c), flat=True) for zz in ((1, 2, 3), (3, 4, 5))]
        w = gx0 if q < 0 else gx1; s.quad([(w, gy - .05, m - gh), (w, gy - .05, m + gh), (w, ty - .05, m), (w, ty - .05, m)], (q, 0, 0), 'steel', M(wood), flat=True)
        if s.fine: n = int(gh * 2 / .2); [s.box((w + q * .01 - .012, gy, m - gh + .2 * i - .012), (w + q * .01 + .012, gy + (1 - abs(.2 * i - gh) / gh) * (ty - gy) * .97, m - gh + .2 * i + .012), 'steel', M('#3f2f24'), skip='tb', flat=True) for i in range(1, n)]
    cap(s, crest(a, b, s.fine, .16), r * 1.1, r * 1.3, K, (cc or c, r * 3.4), deep=.36); cap(s, [(b[0], b[1] + .22, b[2]), tuple(V(b).lerp(V(a), .02) + V((0, .22, 0)))], r * 1.1, r * 1.3, K, (cc or c, r * 3.4))
def gable(s, x0, xm, x1, d0, d1, y, ym, c, mat='wave', cc=None, r=.11, y1=None, ax='d', low='#4a4640', end=False, sag=.03, near=True):
    """박공지붕. 용마루는 d 방향(ax='x' 이면 x 와 d 를 바꿔 읽는다). x0, x1 은 처마 끝"""
    q = (lambda x, h, d: (x, h, d)) if ax == 'd' else (lambda x, h, d: (d, h, x)); T = tone(c, mat)
    for a, h in ((x0, y), (x1, y if y1 is None else y1)): plane(s, q(a, h, d0), q(a, h, d1), q(xm, ym, d1), q(xm, ym, d0), T, mat, (0, 0), sag, c if mat == 'giwa' and near else None, low)
    a, b = q(xm, ym + .03, d0 - .03), q(xm, ym + .03, d1 + .03); cap(s, [a, b], r, r * 1.1, tone(cc or c), (cc or c, r * 3.) if end else None); end and cap(s, [b, tuple(V(b).lerp(V(a), .02))], r, r * 1.1, tone(cc or c), (cc or c, r * 3.))
