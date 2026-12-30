"""남한강 길가 건물 모형. 다른 노선에서는 받지 않게 파일을 따로 둔다:
blender -b --factory-startup -t 4 -P scripts/assets/buildings_namhangang.py -- <public/models/namhangang-buildings.glb> [작업용 .blend]
그다음 node scripts/assets/pack_glb.mjs <만든 .glb> 로 값은 그대로 두고 눌러 담는다.
부품과 저장은 buildings.py 를 그대로 쓰고, 재질 그림(tex/bld_*)도 같은 것을 쓴다.
좌표: x 오른쪽, d 앞, y 위. 원점의 세계 좌표와 방위는 core/house-sites.ts 의 HOUSES.namhangang. 치수는 참고 자료의 초점거리 465px 로 잰 값이다.
간판은 자리와 색판만 만들고 상호, 그림, 전화번호는 넣지 않는다."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import buildings as B
Shell, lin = B.Shell, B.lin; kit = B.kit; T, M, P_, Face, sides, roof = (kit[k] for k in ('T', 'M', 'P_', 'Face', 'sides', 'roof'))
BR = lambda h, k=1.: tuple(c * k / b for c, b in zip(lin(h), lin('#be9882')))           # 벽돌 그림의 밝기로 나눠 참고 자료의 색이 나오게
BW = lambda h: tuple(c / b for c, b in zip(lin(h), lin('#92836e')))                      # 바랜 판자
def poly(s, P, n, mat, tint, uv=None): s.quad(P, n, mat, tint, uv=uv, flat=True)
def brick(w, a0, a1, h0, h1, c, k=0., z=1.): w.rect(a0, a1, h0, h1, 'buff', BR(c), k, uv=[(a / z, h / z / 1.072) for a, h in ((a0, h0), (a1, h0), (a1, h1), (a0, h1))], step=3)
def stones(w, a0, a1, h0, h1, tones, seed, holes=(), rh=.17, z=1., lo=.35, hi=.95, on=.5):
    """켜켜이 쌓은 얇은 돌. 바탕 위에 밝기가 다른 돌을 드문드문 얹는다"""
    r = random.Random(seed); y = h0
    while y < h1 - rh * .6:
        a = a0 + r.uniform(0, .3)
        while a < a1 - .25:
            L = min(r.uniform(lo, hi), a1 - a)
            if r.random() < on and not any(a < p1 and a + L > p0 and y < q1 and y + rh > q0 for p0, p1, q0, q1 in holes):
                e = r.uniform(0, 4); w.rect(a, a + L - .02, y + .012, min(y + rh, h1) - .012, 'buff', BR(r.choice(tones)), .012, uv=[(e, e), (e + L, e), (e + L, e + rh), (e, e + rh)], flat=True)
            a += L
        y += rh
def pitched(s, x0, xm, x1, d0, d1, e0, ym, e1, wall, tint, trim, out=.35, ends=(True, True), rib=True, t=.16):
    """용마루가 d 방향인 박공집의 지붕과 두 끝의 윗벽. 좌우 처마 높이가 달라도 된다"""
    g0, g1 = (ym - e0) / (xm - x0), (ym - e1) / (x1 - xm); L = d1 - d0 + 2 * out
    for a, b, ya, n in ((x0 - out, xm, e0 - g0 * out, (-g0, 1, 0)), (x1 + out, xm, e1 - g1 * out, (g1, 1, 0))):
        w = math.hypot(b - a, ym - ya); P = [(a, ya + t, d0 - out), (b, ym + t, d0 - out), (b, ym + t, d1 + out), (a, ya + t, d1 + out)]
        s.quad(P, n, 'rib' if rib else 'steel', tint, uv=[(0, 0), (0, w), (L * 1.6, w), (L * 1.6, 0)] if rib else None, step=3); s.quad([(x, y - t, d) for x, y, d in P], (-n[0], -1, 0), 'steel', trim, step=4)
        poly(s, [(a, ya, d0 - out), (a, ya, d1 + out), (a, ya + t, d1 + out), (a, ya + t, d0 - out)], (-1 if a < b else 1, 0, 0), 'steel', trim)
        for d, k in ((d0 - out, -1), (d1 + out, 1)): poly(s, [(a, ya, d), (b, ym, d), (b, ym + t, d), (a, ya + t, d)], (0, 0, k), 'steel', trim)
    for d, k, on in ((d0, -1, ends[0]), (d1, 1, ends[1])):
        lo = min(e0, e1)
        if on:
            for P in ([(x0, lo, d), (xm, lo, d), (xm, ym, d), (x0, e0, d)], [(xm, lo, d), (x1, lo, d), (x1, e1, d), (xm, ym, d)]): poly(s, P, (0, 0, k), *wall)


def hall(fine):
    """지점 60 앞의 갈색 음식점(2026-09). 원점은 앞면 왼쪽 끝. 잰 것: 본채 폭 5.8m 와 날개 4.4m, 층마다의 높이, 기운 옥상 틀(8.9~7.9m), 색띠 간판의 자리, 왼쪽 돌계단, 날개 옥상의 철 지붕, 아래 차고. 어림: 깊이와 뒤쪽, 화분에 가린 아래층"""
    s = Shell(fine); W, X, D = 5.8, 10.2, 9.; ST, SL, BN, CN = '#7d6052', ('#6d5044', '#8a6d5f', '#94796a', '#5f463d'), M('#54443d'), P_('#a19a90'); DK, GL = M('#2b2a2b'), lin('#3d4c63'); Z = 1.2
    f, g = Face(s, (0, 0, Z), (1, 0), (0, -1)), Face(s, (0, 0, 0), (1, 0), (0, -1)); l, r, b = Face(s, (0, 0, D), (0, -1), (-1, 0)), Face(s, (W, 0, Z), (0, 1), (1, 0)), Face(s, (X, 0, D), (-1, 0), (0, 1))
    brick(f, 0, W, 0, 6.2, ST); brick(l, 0, D - Z, 0, 6.2, ST); brick(r, 0, D - Z, 0, 6.2, ST); b.rect(0, X, 0, 4.4, 'steel', M('#8b7a70')); b.rect(X - W, X, 4.4, 7, 'steel', M('#8b7a70'))
    if fine: stones(f, 0, W, 0, 4., SL, 1, ((.5, 3.4, 0, 2.4), (.4, 5.3, 2.45, 3.7))); stones(f, 0, W, 4.8, 6., SL, 2, ((.9, 5.4, 4.7, 5.5),)); stones(l, 0, D - Z, 0, 6., SL, 3)
    # 3층 높이의 간판 띠와 기운 철틀
    s.box((-.1, 6.2, .55), (W + .1, 7.0, D), 'steel', BN, step=3); s.box((-.12, 7.0, .5), (W + .12, 7.62, .7), 'steel', M('#b9c6cc'), flat=True)
    g.rect(2.0, 3.6, 7.03, 7.58, 'steel', M('#d9a3bf'), -.49); g.rect(3.6, 4.05, 7.03, 7.58, 'steel', M('#d9b489'), -.49); g.rect(4.05, W, 6.95, 7.6, 'steel', M('#8b97b8'), -.48); g.rect(4., W, 6.3, 6.9, 'steel', M('#776a72'), -.54)
    if fine: [g.slab(a - .02, a + .02, 6.22, 6.98, -.56, -.5, 'steel', M('#3d312c')) for a in (.4, 1.2, 2.0, 2.8, 3.6)]
    top = lambda x: 8.95 - 1.05 * x / W; s.quad([(.3, 7.6, .75), (W, 7.6, .75), (W, top(W), 1.2), (.3, top(.3), 1.2)], (0, .3, -1), 'rib', T('#8fa09f'), step=2); s.quad([(.3, 7.6, .85), (W, 7.6, .85), (W, top(W), 1.3), (.3, top(.3), 1.3)], (0, 0, 1), 'steel', M('#7d8786'), step=3)
    s.bar((.3, top(.3), 1.2), (W, top(W), 1.2), .1, .14, 'steel', M('#6d7471'))
    if fine: [s.bar((x, 7.6, .72), (x, top(x), 1.17), .07, .07, 'steel', M('#7a8280')) for x in (.3, 1.4, 2.5, 3.6, 4.7, W)]; s.bar((.3, 8.1, .86), (W, 7.75, .8), .06, .06, 'steel', M('#7a8280'))
    # 처마: 위층은 비스듬히 나온 콘크리트, 아래층은 밝은 처마와 색띠 간판
    for y0, y1, o in ((5.85, 6.2, -.25), (3.45, 4.02, -.15)):
        s.quad([(-.35, y1, o), (W + .2, y1, o), (W + .2, y0 - .15, Z), (-.35, y0 - .15, Z)], (0, -1, -.3), 'concrete', P_('#8d8379'), step=3); s.box((-.4, y1 - .12, o - .05), (W + .2, y1 + .04, Z + .2), 'concrete', CN, step=3)
    s.box((-.35, 4.06, -.12), (W + .05, 4.86, .0), 'steel', M('#c9c5bc'), flat=True)
    for a0, a1, c in ((-.3, .7, '#8fae93'), (.7, 1.5, '#c293b0'), (1.5, 2.7, '#c9b98f'), (2.7, 3.4, '#95ab76'), (3.4, W, '#c8a982')): g.rect(a0, a1, 4.3, 4.8, 'steel', M(c), .13)
    for x in (.5, 3.05): s.box((x, 4.86, .9), (x + .5, 6., Z + .02), 'concrete', CN, flat=True)
    f.glaze(1.0, 2.9, 4.75, 5.45, 3, [1], '#4a4a50', '#3d4c68'); f.glaze(3.6, 5.3, 4.75, 5.45, 3, [1], '#4a4a50', '#3d4c68'); f.rect(.7, 5.3, 2.45, 3.6, 'steel', DK, .02); f.glaze(2.1, 4.9, 2.55, 3.4, 4, [1], '#3a3230', '#59524f')
    if fine: s.box((2.9, 3.15, .35), (3.05, 3.4, .5), 'steel', M('#d7d7d2'), flat=True)
    # 왼쪽의 돌계단과 벽돌 옆기둥, 단
    n = 12 if fine else 4
    for i in range(n): s.box((-1.3, -.3, -1.3 + 2.5 * i / n), (1.7, 2.4 * (i + 1) / n, -1.3 + 2.5 * (i + 1) / n + (.02 if i < n - 1 else 0)), 'concrete', P_('#6b625d'), skip='bf', step=3)
    s.box((-1.5, -.3, -1.5), (-1.2, 1.5, 1.2), 'buff', BR('#94503e'), skip='b'); s.box((-1.55, 1.5, -1.55), (-1.15, 1.6, 1.2), 'concrete', CN, flat=True)
    s.quad([(1.7, 0, -.3), (W, 0, -.3), (W, 1.6, .9), (1.7, 2.2, .9)], (0, .5, -1), 'steel', M('#3b4a40'), step=2)
    # 본채와 날개 사이의 세로 간판
    s.box((W + .05, 2.4, -.35), (W + .6, 5.9, -.12), 'steel', M('#cfd5da'), flat=True); g.rect(W + .13, W + .4, 2.6, 5.7, 'steel', M('#7c93b8'), .37)
    # 날개: 아래는 차고, 위는 창과 벽, 옥상의 가는 기둥과 철 지붕
    w = Face(s, (W, 0, .5), (1, 0), (0, -1)); e = Face(s, (X, 0, .5), (0, 1), (1, 0)); brick(w, 0, X - W, 2.4, 4.46, ST); brick(e, 0, D - .5, 0, 4.46, ST); w.rect(0, X - W, 0, 2.4, 'steel', DK); w.rect(.45, 3.7, .1, 2.15, 'steel', M('#aeb4b8'), .01)
    if fine: stones(w, .5, X - W, 2.45, 4.4, SL, 4, ((.7, 1.4, 2.8, 4.), (1.7, 3.1, 2.6, 4.))); stones(e, 0, D - .5, 0, 4.4, SL, 5); [w.rect(.45, 3.7, .3 + .3 * i, .33 + .3 * i, 'steel', M('#7d8387'), .015, flat=True) for i in range(6)]
    w.glaze(.75, 1.35, 2.9, 3.95, 1, [1], '#35343a', '#4b586b'); w.glaze(1.75, 3.05, 2.7, 3.95, 2, [1], '#59534f', '#6d706c'); s.box((W, 4.4, .4), (X + .12, 4.56, D), 'concrete', P_('#8d8379'), step=4); s.box((W + .3, 4.56, .45), (X + .05, 5.0, .55), 'steel', M('#5d4d47'), flat=True)
    A, C = W + .1, X + .5; h = lambda x: 6.45 - .45 * (x - A) / (C - A)
    for o, n_, c in ((.07, 1, '#9aa5a6'), (0, -1, '#6f7777')): s.quad([(A, h(A) + o, 0), (C, h(C) + o, 0), (C, h(C) + o - .1, 6.4), (A, h(A) + o - .1, 6.4)], (0, n_, 0), 'rib', T(c), step=3)
    s.bar((A, h(A), 0), (C, h(C), 0), .06, .14, 'steel', M('#7c8484')); s.bar((C, h(C), 0), (C, h(C) - .1, 6.4), .06, .14, 'steel', M('#7c8484'))
    for x in (A + .1, X - .1) if not fine else (A + .1, 7.5, 8.9, X - .1):
        for z in (.5, 6.): s.box((x - .035, 4.5, z - .035), (x + .035, h(x), z + .035), 'steel', M('#6d7373'), skip='tb', flat=True)
        s.bar((x, h(x) - .07, 0), (x, h(x) - .17, 6.4), .06, .1, 'steel', M('#6d7373'))
    s.quad([(W, 4.5, .5), (X, 4.5, .5), (X, 4.5, D), (W, 4.5, D)], (0, 1, 0), 'concrete', P_('#8f8b84'), step=4); roof(s, 0, W, .55, D, 7.01, '#7f7b76')
    # 뒤 왼쪽의 밝은 골판 건물
    v = sides(s, -2.2, .2, 4.9, 11.7); [v[k].rect(0, a, 0, 5.6, 'rib', T('#c3c9cc'), uv=[(0, 0), (a, 0), (a, 5.6), (0, 5.6)]) for k, a in (('s', 2.4), ('n', 2.4), ('w', 6.8), ('e', 6.8))]; s.box((-2.3, 5.6, 4.8), (.3, 6.15, 11.8), 'steel', M('#565f66'), step=4); return s

def shed(fine):
    """지점 60 앞마당 오른쪽의 낮은 가게(2026-09). 원점은 앞면의 먼 끝. 잰 것: 길이 7.8m, 처마 2.0m, 흰 지붕과 가는 기둥, 갈색 벽과 창. 가까운 끝의 처마는 앱의 자전거길에 걸려 1.2m 줄였다. 어림: 깊이와 뒤쪽"""
    s = Shell(fine); L, D = 6.6, 3.2; w = Face(s, (0, 0, 1.1), (1, 0), (0, -1)); BN = '#6d4f42'; w.rect(0, 6.3, 0, 2.4, 'plank_old', BW('#86695b'), step=3); RF = P_('#d8dcdc')
    for a, b in ((0, 'w'), (6.3, 'e')): s.quad([(a, 0, 1.1), (a, 0, D), (a, 2.55, D), (a, 2.4, 1.1)], (-1 if b == 'w' else 1, 0, 0), 'steel', M(BN), flat=True)
    s.quad([(0, 0, D), (6.3, 0, D), (6.3, 2.5, D), (0, 2.5, D)], (0, 0, 1), 'steel', M(BN), step=3)
    for o, n, c in ((.05, 1, RF), (0, -1, M('#8f9291'))): s.quad([(-.3, 2.02 + o, -.25), (L + .2, 2.02 + o, -.25), (L + .2, 2.55 + o, D + .2), (-.3, 2.55 + o, D + .2)], (0, n, 0), 'steel', c, step=3)
    s.box((-.3, 1.93, -.28), (L + .2, 2.09, -.24), 'steel', P_('#cfd4d4'), flat=True); [s.bar((x, 1.98, -.25), (x, 2.51, D + .2), .05, .15, 'steel', P_('#bcc1c1')) for x in (-.3, L + .2)]
    for a0, a1, k in ((.3, 1.5, 2), (1.9, 3.1, 2), (4.3, 5.9, 3)): w.glaze(a0, a1, .75, 1.95, k, [1], '#4d3a32', '#5c5f58')
    w.rect(3.3, 4.1, 0, 2.0, 'steel', M('#3a2d28'), .02); w.rect(3.4, 4.0, .9, 1.85, 'glass', lin('#6a6f69'), .03)
    for x in (0, 2.2, 4.4, 6.5): s.box((x - .06, -.2, -.16), (x + .06, 2.0, -.04), 'steel', M('#6f5b50'), skip='tb', flat=True)
    s.box((0, 1.82, -.13), (L, 1.92, -.07), 'steel', M('#6f5b50'), flat=True)
    if fine: s.box((.2, .38, .55), (2.9, .44, 1.0), 'steel', M('#a08a78'), flat=True); [s.box((x, 0, .6), (x + .06, .4, .95), 'steel', M('#6f5b50'), flat=True) for x in (.4, 1.5, 2.6)]
    return s

def white60(fine):
    """지점 60 의 흰 박공집과 그 뒤의 작은 박공집(2026-09). 원점은 박공면의 왼쪽(먼) 끝. 잰 것: 폭 9.5m, 용마루 5.3m, 처마 3m, 주황 테두리와 회색 지붕. 어림: 길이, 옆벽의 창, 뒤 집의 폭"""
    s = Shell(fine); W, L = 9.5, 9.; WH = M('#dfe1df'); f = sides(s, 0, W, 0, L)
    for k, a in (('s', W), ('n', W), ('w', L), ('e', L)): f[k].rect(0, a, 0, 3.05, 'steel', WH, step=3)
    pitched(s, 0, W / 2, W, 0, L, 3.05, 5.2, 3.05, ('steel', WH), T('#8f979b'), M('#b98a5c'), .45); s.box((W / 2 - .14, 5.28, -.5), (W / 2 + .14, 5.5, L + .5), 'steel', M('#5d646a'), step=4); f['s'].slab(W / 2 - .05, W / 2 + .05, 0, 5.1, 0, .06, 'steel', M('#8d9395'))
    if fine:
        for d in (-.47,):
            for x0, x1 in ((-.45, W / 2), (W + .45, W / 2)): s.bar((x0, 2.72, d), (x1, 4.98, d), .05, .12, 'steel', M('#d1a06b'))
    f['e'].glaze(1.2, 2.8, 1., 2.1, 2, [1], '#d8dad8', '#75848a'); f['e'].glaze(5.4, 7., 1., 2.1, 2, [1], '#d8dad8', '#75848a')
    # 뒤의 작은 집
    x0, x1, d0, d1 = -8.2, -3.2, -3.4, 5.; G = M('#a9c0ba'); g = sides(s, x0, x1, d0, d1); [g[k].rect(0, a, 0, 3.1, 'steel', G, step=3) for k, a in (('s', 5), ('n', 5), ('w', d1 - d0), ('e', d1 - d0))]; pitched(s, x0, (x0 + x1) / 2, x1, d0, d1, 3.1, 4.9, 3.1, ('steel', G), T('#c9d2d1'), M('#a9b5b3'), .3); return s

def brick60(fine):
    """지점 60 오른쪽 담 너머의 벽돌집(2026-09). 원점은 길 쪽 벽의 왼쪽 끝. 잰 것: 폭 9.4m, 왼쪽에 치우친 용마루(5.5m), 5.0m 와 3.0m 의 두 처마, 분홍 벽돌과 초록 벽. 어림: 길이, 가림막에 가린 아래쪽, 뒤쪽"""
    s = Shell(fine); W, X, L = 9.4, 2.7, 10.; K = '#c39a8c'; GN = M('#1f7d55'); WH = P_('#d5d6d2'); f = sides(s, 0, W, 0, L); y = lambda x: 5.0 + .5 * x / X if x < X else 5.5 - 2.5 * (x - X) / (W - X)
    for d, n in ((0, -1), (L, 1)):
        for a, b, mat, c in ((0, X, 'buff', BR(K)), (X, 4.6, 'buff', BR(K)), (4.6, W, 'steel', GN)): P = [(a, 0), (b, 0), (b, y(b)), (a, y(a))]; poly(s, [(p, h, d) for p, h in P], (0, 0, n), mat, c, uv=[(p, h / 1.072) for p, h in P] if mat == 'buff' else None)
    brick(f['w'], 0, L, 0, 5., K); brick(f['e'], 0, L, 0, 3., K); pitched(s, 0, X, W, 0, L, 5., 5.5, 3., None, T('#b9bebd'), WH, .5, (False, False), t=.2); f['s'].slab(4.52, 4.66, 0, y(4.6), 0, .05, 'steel', M('#c9bdb2'))
    f['s'].glaze(.9, 2.6, 1., 2.3, 2, [1], '#d5d6d2', '#5e6d70'); f['s'].rect(5.6, 6.6, 0, 2.1, 'steel', M('#8f9592'), .02); f['e'].glaze(2, 3.8, 1., 2.2, 2, [1], '#d5d6d2', '#5e6d70'); f['e'].glaze(6, 7.8, 1., 2.2, 2, [1], '#d5d6d2', '#5e6d70')
    if fine: s.box((-.05, 2.5, -.55), (1.3, 3.5, -.1), 'steel', M('#a9b3b6'), flat=True)
    return s

def tofu(fine):
    """지점 74 오른쪽의 단층 음식점과 그 옆으로 이어진 낮은 가게들(2026-09). 원점은 앞면 왼쪽 끝. 잰 것: 앞면 8.85m, 검은 바탕에 흰 가로줄이 든 간판(3.28~4.2m), 노란 줄무늬 차양, 흰 함석 지붕, 창과 문의 자리, 왼쪽 유리 덧집, 옆 깊이 5.7m. 어림: 나무에 가린 오른쪽 창, 뒤로 이어진 가게들의 칸 나눔과 깊이"""
    s = Shell(fine); W, D = 8.85, 5.7; f = sides(s, 0, W, 0, D); WL, WT = P_('#b9b8ae'), M('#d3d5d0'); BL = M('#2b2623')
    f['s'].rect(0, W, 0, 3.3, 'steel', M('#77715f'), step=2); f['w'].rect(0, D, 0, 3.3, 'steel', WL, step=3); f['n'].rect(0, W, 0, 3.3, 'steel', WL, step=3); roof(s, 0, W, 0, D, 3.3, '#8b8f8e')
    # 간판: 글자와 그림은 비운다. 가로줄은 양 끝에서 들쭉날쭉하다
    s.box((0, 3.24, -.3), (W, 4.24, -.05), 'steel', P_('#b7bbb6'), step=3); q = f['s']; q.rect(.38, W - .38, 3.36, 4.12, 'steel', BL, .305)
    for i in range(4): y = 3.44 + .19 * i; e = (.1, .5, .25, .6)[i]; q.rect(.38, .38 + e, y - .05, y + .045, 'steel', P_('#b7bbb6'), .312, flat=True); q.rect(W - .38 - e * 1.2, W - .38, y - .05, y + .045, 'steel', P_('#b7bbb6'), .312, flat=True); fine and q.rect(.38, W - .38, y + .08, y + .11, 'steel', M('#a5a29a'), .309)
    # 말린 노란 줄무늬 차양, 그 아래 흰 함석 지붕
    n = 34 if fine else 8
    for i in range(n): a, b = 1.3 + 7.5 * i / n, 1.3 + 7.5 * (i + 1) / n; s.quad([(a, 2.92, -.75), (b, 2.92, -.75), (b, 3.24, -.12), (a, 3.24, -.12)], (0, 1, -.6), 'steel', M('#c9a95a' if i % 2 else '#d9d3bd'), flat=True)
    s.bar((1.3, 2.9, -.76), (8.8, 2.9, -.76), .09, .1, 'steel', M('#c2ab72')); s.quad([(1.3, 2.86, -.75), (8.8, 2.86, -.75), (8.8, 3.2, -.05), (1.3, 3.2, -.05)], (0, -1, .5), 'steel', M('#8f7f55'), step=3)
    for o, n_, c in ((.05, 1, P_('#c9cfcf')), (0, -1, M('#8b8c88'))): s.quad([(-.1, 2.4 + o, -1.25), (8.7, 2.4 + o, -1.25), (8.7, 2.75 + o, 0), (-.1, 2.75 + o, 0)], (0, n_, -.2 * n_), 'steel', c, step=2)
    s.box((-.1, 2.34, -1.28), (8.7, 2.47, -1.24), 'steel', P_('#d5d9d8'), flat=True)
    for x in (0, 4.55, 8.6): s.box((x - .04, -.1, -1.2), (x + .04, 2.4, -1.12), 'steel', WT, skip='tb', flat=True)
    # 왼쪽부터 두 단 창, 노란 벽, 짙은 나무판과 문, 어두운 출입구, 오른쪽 창
    q.glaze(.1, 1.45, 1.75, 2.3, 2, [1], '#a9ada6', '#4a5452', bar=.045); q.glaze(.1, 1.45, .55, 1.68, 2, [1], '#a9ada6', '#6b7470', bar=.045); q.rect(1.5, 2.1, 0, 2.35, 'steel', M('#8f7c4c'), .02); q.rect(2.15, 3.35, 1.72, 2.25, 'wood', lin('#5d4a40'), .02); q.rect(2.15, 3.35, 0, 1.7, 'steel', M('#26282a'), .015)
    q.glaze(2.85, 3.8, .05, 1.6, 1, [1], '#b4b8b2', '#39403f'); q.glaze(3.4, 3.8, 1.65, 2.3, 1, [1], '#b4b8b2', '#39403f'); q.rect(3.85, 4.5, 0, 2.3, 'steel', M('#1f2020'), .02); q.rect(4.5, 4.62, 0, 2.35, 'steel', M('#9a9c97'), .05); q.glaze(4.7, 7., .75, 2.2, 3, [1], '#a9ada6', '#3a4240', bar=.045); q.glaze(7.2, 8.6, .75, 2.2, 2, [1], '#a9ada6', '#4a5452', bar=.045); q.rect(4.65, W, .3, .62, 'steel', M('#c2a24c'), .02)
    if fine: q.slab(2.1, 3.4, 2.25, 2.33, 0, .06, 'steel', WT); q.slab(2.1, 2.18, 0, 2.3, 0, .06, 'steel', WT)
    # 길 쪽 옆면: 밝은 창과 노란 아랫단
    e = f['e']; e.rect(0, D, 0, 3.3, 'steel', M('#b9bdb2'), step=3); e.rect(0, D, .1, .85, 'steel', M('#d0b045'), .02); e.glaze(.4, 1.7, 1., 2.3, 2, [1], '#d7dad6', '#7d908c'); e.rect(2., 2.9, 0, 2.2, 'steel', M('#8fa39d'), .03); e.glaze(3.2, 5.4, 1., 2.3, 3, [1], '#d7dad6', '#8a9a90'); e.slab(.1, D, 2.45, 2.55, 0, .9, 'steel', P_('#cfd4d1'))
    # 왼쪽 유리 덧집
    g = sides(s, -4.55, 0, 0, 3.2); g['s'].rect(0, 4.55, 0, .5, 'steel', M('#a4a69f')); g['s'].glaze(0, 4.5, .5, 1.65, 5, [1], '#a4a9a2', '#7c857e', bar=.045); g['s'].glaze(0, 4.5, 1.7, 2.22, 5, [1], '#a4a9a2', '#69817a', bar=.045); g['w'].rect(0, 3.2, 0, 2.3, 'steel', M('#a4a69f')); g['n'].rect(0, 4.55, 0, 2.3, 'steel', M('#a4a69f')); s.box((-4.75, 2.26, -.3), (0, 2.4, 3.4), 'steel', P_('#b9bfbd'), step=3)
    # 뒤로 이어진 가게들: 둥근 투명 차양이 있는 흰 칸, 분홍, 청록, 회색 칸
    y0 = D + .2
    for L, H, wl, tr, gl, dp in ((6., 3.1, '#cfd1cb', '#dfe2de', '#6d807f', 6.), (5., 3.3, '#c98f98', '#b9bdb8', '#4b5a5c', 7.), (6.5, 2.9, '#6fa8a4', '#9fb4b0', '#3f5052', 6.5), (7., 3.2, '#a3a5a0', '#7d8382', '#59625f', 8.)):
        v = sides(s, W - dp - .3, W - .3, y0, y0 + L); v['e'].rect(0, L, 0, H, 'steel', M(wl), step=3); v['s'].rect(0, dp, 0, H, 'steel', M(wl), step=3); v['n'].rect(0, dp, 0, H, 'steel', M(wl), step=3); v['w'].rect(0, L, 0, H, 'steel', M('#a3a5a0'), step=3); s.box((W - dp - .4, H, y0), (W - .1, H + .14, y0 + L), 'steel', M(tr), step=3)
        v['e'].glaze(.5, L * .55, .8, 2.2, 3, [1], tr, gl); v['e'].rect(L * .62, L * .62 + 1., 0, 2.15, 'steel', M('#5f6c6c'), .03); v['e'].slab(.2, L - .2, 2.4, 2.5, 0, .8, 'steel', M(tr)); y0 += L + .25
    m = 6 if fine else 3; AR = lambda i: (W + .9 - 2.7 * (1 - math.cos(math.pi * i / m)) / 2, 2.75 + .95 * math.sin(math.pi * i / m))
    for i in range(m): (xa, ya), (xb, yb) = AR(i), AR(i + 1); s.quad([(xa, ya, D + .6), (xb, yb, D + .6), (xb, yb, D + 9.), (xa, ya, D + 9.)], (ya - yb if xa > xb else 0, 1, 0) if yb < ya else (1, .6, 0), 'glass', lin('#c9d6da'), flat=True)
    return s

def corner(fine):
    """지점 74 오른쪽 모퉁이의 돌벽 건물(2026-09). 원점은 앞면 왼쪽 모서리. 잰 것: 탑 폭 4.3m 와 높이 6.73m, 모퉁이의 청록 세로창, 둥근 창, 노란 빈 간판, 날개의 창과 빨간 문틀, 흰 아치 차양, 뒤로 기울어 올라가는 흰 2층. 어림: 뒤쪽, 나무와 차에 가린 아래쪽, 날개의 오른쪽 끝"""
    s = Shell(fine); W, X, H, D = 4.32, 16.3, 5.35, 9.; ST = '#a87a48'; TN = ('#c0915a', '#8a5f36', '#b5834b', '#9b6c3d', '#cda470', '#7a5432'); f = Face(s, (0, 0, 0), (1, 0), (0, -1)); l = Face(s, (0, 0, 1.5), (0, -1), (-1, 0)); top = lambda x: 6.73 - .43 * x / W; CP = M('#6b5a48')
    fh = ((-.1, .9, .9, 5.8), (3.1, 3.95, 5.15, 5.95), (4.8, 6.65, 2.75, 3.9), (7.8, 8.7, 3.2, 3.7), (2.5, 5.5, 0, 2.2), (6., 8.05, .4, 2.), (8., 12., 0, 3.1), (10.7, 12.2, 3.2, 4.4))
    brick(f, 0, W, 0, 6.3, ST); poly(s, [(0, 6.3, 0), (W, 6.3, 0), (W, 6.3, 0), (0, 6.73, 0)], (0, 0, -1), 'buff', BR(ST), [(0, 0), (4.3, 0), (4.3, 0), (0, .4)]); brick(f, W, X, 0, H, ST); brick(l, 0, 1.5, 0, 6.4, ST); poly(s, [(0, 6.4, 0), (0, 6.4, 1.5), (0, 6.45, 1.5), (0, 6.73, 0)], (-1, 0, 0), 'buff', BR(ST))
    if fine: stones(f, 0, W, 0, 6.35, TN, 7, fh, .115, 1., .22, .7, .62); stones(f, W, X, 0, H, TN, 8, fh, .115, 1., .22, .7, .62); stones(l, 0, 1.5, 0, 6.35, TN, 9, ((.55, 1.5, .9, 5.8),), .115, 1., .22, .7, .62)
    brick(Face(s, (W, 0, 0), (0, 1), (1, 0)), 0, 1.5, H, 6.3, ST); brick(Face(s, (W, 0, 1.5), (-1, 0), (0, 1)), 0, W, 0, 6.3, ST); s.quad([(0, 6.73, 0), (W, 6.3, 0), (W, 6.2, 1.5), (0, 6.45, 1.5)], (0, 1, 0), 'steel', M('#8b8378'), flat=True)
    s.bar((-.12, 6.78, -.08), (W + .12, 6.34, -.08), .2, .1, 'steel', CP); s.bar((-.08, 6.78, -.12), (-.08, 6.5, 1.6), .2, .1, 'steel', CP); s.bar((W + .04, 6.34, -.1), (W + .04, 6.24, 1.6), .16, .1, 'steel', CP); s.box((W, H, -.1), (X + .1, H + .1, .35), 'steel', CP, step=4)
    # 모퉁이 세로창
    TL, FR = '#2f6a63', '#b4bcb7'; f.glaze(.05, .8, 1.04, 5.68, 1, [1.0, .42, .95, .85, .85, .5, .8, .85], FR, TL, deep=.06, bar=.09, vary=.22); l.glaze(.66, 1.46, 1.07, 4.3, 1, [1.0, .42, .95, .85, .85, .4], FR, '#5d9a8f', deep=.06, bar=.09, vary=.15); s.box((-.07, 1., -.07), (.06, 5.7, .06), 'steel', M(FR), flat=True)
    if fine:
        for y in (2.02, 4.52): f.slab(.12, .74, y - .3, y - .26, .05, .3, 'steel', M(FR)); s.quad([(.12, y - .28, -.28), (.74, y - .28, -.28), (.74, y + .12, -.07), (.12, y + .12, -.07)], (0, .4, -1), 'glass', lin('#6fa59b'), flat=True)
    l.slab(.7, 1.42, 4.42, 5.4, .02, .16, 'steel', M('#dba62a')); l.slab(.68, 1.44, 5.4, 5.65, .02, .16, 'steel', M('#7d6a80')); l.slab(.68, 1.44, 4.34, 4.42, .02, .17, 'steel', M('#4b4238'))
    # 둥근 창
    n = 16 if fine else 8
    for R0, R1, k, mat, c in ((0, .3, .03, 'glass', lin('#4c7f78')), (.29, .4, .07, 'steel', P_('#aab6b0'))):
        for i in range(n): a, b = math.tau * i / n, math.tau * (i + 1) / n; P = lambda r_, t: (3.53 + r_ * math.cos(t), 5.55 + r_ * math.sin(t), -k); poly(s, [P(R0, a), P(R1, a), P(R1, b), P(R0, b)], (0, 0, -1), mat, c, [(.5, .5)] * 4)
    for i in range(n): a, b = math.tau * i / n, math.tau * (i + 1) / n; poly(s, [(7.95, 2.58, -.05), (7.95 + .43 * math.cos(a), 2.58 + .43 * math.sin(a), -.05), (7.95 + .43 * math.cos(b), 2.58 + .43 * math.sin(b), -.05), (7.95, 2.58, -.05)], (0, 0, -1), 'steel', M('#c9791f'))   # 주황 둥근 빈 간판
    if fine:                                                # 옥상 안테나
        AN = M('#5a5f60'); s.box((2.94, 6.3, .7), (2.98, 8., .74), 'steel', AN, skip='b', flat=True)
        for h_, w_ in ((7.95, .55), (7.55, .8), (7.15, 1.)): s.bar((2.96 - w_, h_, .72), (2.96 + w_, h_ + .06, .72), .025, .025, 'steel', AN); [s.bar((2.96 + q * w_, h_ + .03, .5), (2.96 + q * w_, h_ + .03, .94), .02, .02, 'steel', AN) for q in (-.9, -.5, .5, .9)]
    # 날개: 흰 창, 작은 들창, 빨간 문 둘, 아래층 창
    f.glaze(4.92, 6.54, 2.85, 3.8, 2, [1], '#dfe2dd', '#3f5650', deep=.08); f.glaze(7.95, 8.55, 3.3, 3.57, 1, [1], '#dfe2dd', '#8a938c'); f.slab(7.85, 8.65, 3.62, 3.68, 0, .3, 'steel', M('#4b3d30'))
    RD = M('#b02a35')
    for a0, a1 in ((2.65, 4.05), (4.35, 5.35)): f.slab(a0, a1, 0, 2.1, 0, .06, 'steel', RD); f.rect(a0 + .14, a1 - .14, .75, 1.95, 'glass', lin('#4a4f4c'), .07)
    f.slab(1.9, 2.45, .72, .95, 0, .05, 'steel', M('#c9bfae')); f.glaze(6.15, 7.95, .55, 1.9, 2, [1], '#cfd0c8', '#3d4541'); f.glaze(10.85, 12.1, 3.3, 4.3, 2, [1], '#dfe2dd', '#3f5650'); f.glaze(12.6, 15.4, .6, 2.1, 4, [1], '#cfd0c8', '#4d5752')
    # 흰 아치 차양과 그 아래 어두운 들머리
    f.rect(8.3, 11.7, 0, 2.2, 'steel', M('#3a352f'), .015); f.rect(9.9, 10.5, 1.05, 1.55, 'steel', P_('#c9c9c2'), .04); m = 8 if fine else 4; AR = lambda i: (10. - 1.85 * math.cos(math.pi * i / m), 2.2 + .75 * math.sin(math.pi * i / m))
    for i in range(m):
        (xa, ya), (xb, yb) = AR(i), AR(i + 1); s.quad([(xa, ya, -1.3), (xb, yb, -1.3), (xb, yb, 0), (xa, ya, 0)], (xa + xb - 20., 2.5, 0), 'steel', P_('#c5c8c2'), flat=True); poly(s, [(xa, 2.2, -1.28), (xb, 2.2, -1.28), (xb, yb, -1.28), (xa, ya, -1.28)], (0, 0, -1), 'steel', P_('#b5b8b0')); s.bar((xa, ya, -1.32), (xb, yb, -1.32), .07, .09, 'steel', M('#5b544b'))
    f.slab(8.1, 11.9, 1.95, 2.2, 0, 1.33, 'steel', P_('#b9bbb4'))
    # 날개 뒤쪽 벽과 옥상, 물러난 흰 2층
    G = M('#cdcfc9'); e, k, w = Face(s, (X, 0, 0), (0, 1), (1, 0)), Face(s, (X, 0, D), (-1, 0), (0, 1)), Face(s, (6.6, 0, D), (0, -1), (-1, 0)); brick(e, 0, D, 0, H, ST); k.rect(0, X - 6.6, 0, H, 'steel', G, step=4); w.rect(0, D - 3.5, 0, H, 'steel', G, step=4); Face(s, (2.4, 0, 3.5), (0, -1), (-1, 0)).rect(0, 2., 0, H, 'steel', G); Face(s, (6.6, 0, 3.5), (-1, 0), (0, 1)).rect(0, 4.2, 0, H, 'steel', G, step=3); s.quad([(W, H, 0), (X, H, 0), (X, H, 1.5), (W, H, 1.5)], (0, 1, 0), 'concrete', P_('#8f8b84'), step=4); [s.quad([(a, H, d0), (X, H, d0), (X, H, d1), (a, H, d1)], (0, 1, 0), 'concrete', P_('#8f8b84'), step=4) for a, d0, d1 in ((2.4, 1.5, 3.5), (6.6, 3.5, D))]
    y = lambda x: 5.6 + 3.3 * (x - 6.) / 10.
    for d, n_ in ((4., -1), (D, 1)): s.quad([(6.6, H, d), (X, H, d), (X, y(X), d), (6.6, y(6.6), d)], (0, 0, n_), 'steel', P_('#c9ccc6'), step=3)
    s.quad([(X, H, 4), (X, H, D), (X, y(X), D), (X, y(X), 4)], (1, 0, 0), 'steel', P_('#c9ccc6'), step=3)
    for o, n_, c in ((.18, 1, '#6d7067'), (0, -1, '#8b8d86')): s.quad([(5.5, y(5.5) + o, 3.3), (X + .5, y(X + .5) + o, 3.3), (X + .5, y(X + .5) + o, D + .4), (5.5, y(5.5) + o, D + .4)], (-.3 * n_, n_, 0), 'steel', M(c), step=3)
    s.bar((5.5, y(5.5) + .08, 3.3), (X + .5, y(X + .5) + .08, 3.3), .06, .24, 'steel', M('#4f5048'))
    v = Face(s, (0, 0, 4.), (1, 0), (0, -1)); v.glaze(10.2, 12.7, 5.95, 6.75, 3, [1], '#e1e3de', '#56625f', deep=.05); v.glaze(13.1, 15.8, 5.95, 7.5, 3, [1], '#e1e3de', '#66736f', deep=.05); return s

def beige(fine):
    """지점 74 에서 마주 보이는 베이지 2층 건물(2026-09). 원점은 길 모퉁이 쪽 앞 모서리. 잰 것: 앞면 4.55m, 옆 깊이 5.2m, 높이 5.4m, 적갈색 테와 모퉁이의 가로줄 셋, 옆면 위층 창 셋, 앞면 아래층 창 둘, 오른쪽의 낮은 벽과 헛간. 어림: 뒤쪽과 옆면 아래층, 헛간의 깊이"""
    s = Shell(fine); W, D, H = 4.55, 5.2, 5.4; C = P_('#c9bca6'); RB = M('#a5553e'); f = sides(s, 0, W, 0, D)
    for k, a in (('s', W), ('n', W), ('w', D), ('e', D)): f[k].rect(0, a, 0, H, 'steel', C, step=2)
    s.box((-.06, H - .06, -.06), (W + .06, H + .08, D + .06), 'steel', RB, step=3); roof(s, .2, W - .2, .2, D - .2, H + .09, '#8f8c86'); a = f['s']; w = f['w']
    for y in (4.42, 4.7, 4.98): a.slab(-.05, 1.0, y, y + .16, 0, .05, 'steel', RB); w.slab(D - .75, D + .05, y, y + .16, 0, .05, 'steel', RB)
    for F, L in ((a, W), (w, D)):
        F.slab(0, L, 2.34, 2.44, 0, .04, 'steel', P_('#a99c88'))
        if fine: [F.rect(0, L, y, y + .015, 'steel', M('#a89c88'), .008, flat=True) for y in (.6, 1.2, 1.8, 3.05, 3.65, 4.25, 4.85)]; [F.rect(q, q + .015, 0, H - .1, 'steel', M('#a89c88'), .008, flat=True) for q in (.9 * i for i in range(1, int(L / .9) + 1))]
    for q in (.75, 2.05, 3.35): w.glaze(q, q + 1., 3.07, 4.05, 2, [1], '#d9dbd6', '#5e6c70')
    w.glaze(.8, 1.9, .9, 1.9, 2, [1], '#d9dbd6', '#5e6c70'); w.rect(2.6, 3.6, 0, 2.05, 'steel', M('#7d7468'), .03)
    for q0, q1 in ((1.34, 2.09), (3.04, 3.94)): a.glaze(q0, q1, .46, 1.56, 2, [.75, .35], '#e1e2dd', '#4d5b60')
    if fine: s.bar((W - .35, 2.4, -.06), (W - .35, 4.9, -.06), .05, .05, 'steel', M('#6b655c')); s.box((-.35, 0, 1.2), (0, 1.1, 1.9), 'steel', M('#b9bab4'), flat=True)
    s.box((W, 0, .4), (9.04, 2.2, .65), 'steel', C, step=2); s.box((W, 2.2, .35), (9.04, 2.3, .7), 'steel', P_('#a99c88'), flat=True); [s.bar((W, y, .5), (9., y, .5), .04, .04, 'steel', M('#8b8d88')) for y in (2.5, 2.75)]
    # 창 띠가 있는 낮은 헛간
    x0, x1, d0, d1 = 5.8, 12.4, 1.2, 8.; g = sides(s, x0, x1, d0, d1); [g[k].rect(0, q, 0, 3.05, 'steel', M('#6d6a63'), step=3) for k, q in (('n', x1 - x0), ('w', d1 - d0), ('e', d1 - d0))]; v = g['s']; v.rect(0, 6.6, 0, 2.25, 'steel', M('#3f3d39'), step=3); v.rect(0, 6.6, 2.25, 3.05, 'steel', M('#8b8578')); v.glaze(.2, 3.7, 2.35, 2.95, 5, [1], '#a69f90', '#6e716a'); v.glaze(4.1, 6.4, 1.9, 2.95, 3, [1], '#a69f90', '#6e716a'); s.box((x0 - .3, 3.05, d0 - .5), (x1 + .3, 3.25, d1 + .3), 'steel', M('#575a57'), step=3); return s

def dam(fine):
    """지점 15, 17 의 팔당댐(2014-06). 원점은 왼쪽 물가 끝의 공도교 가운데, x 는 댐을 따라 건너편으로, d 는 상류 쪽. 높이는 하류 물낯 가까이(해발 8m)에서 재고 저장할 때 DROP 만큼 내린다.
    잰 것: 지점 15 에서 기둥 간격 약 27m 와 문비 위의 빈틈, 지점 17 에서 공도교 높이(해발 32.2m), 문형 기중기의 폭 17m 와 높이 14m, 콘크리트 틀 건물, 파란 판. 길이와 작은 건물의 바닥꼴은 OSM, 높이 29m 는 한국민족문화대백과사전. 어림: 문비 수 15 와 모양, 물속, 상류 쪽, 건물 창"""
    s = Shell(fine); L, CR, X0, N = 503., 24.2, 88., 15; SP = (L - 22 - X0) / N; C, CL, CD, GT = P_('#a9a69c'), P_('#bdbab0'), P_('#8e8b83'), M('#77868f'); X1 = X0 + N * SP
    def deck(a, b):                                          # 공도교: 상판, 난간 벽
        s.box((a, CR - 1.3, -4.4), (b, CR, 4.4), 'concrete', CL, step=14)
        for z in (-4.4, 4.15): s.box((a, CR, z), (b, CR + .9, z + .25), 'concrete', P_('#c6c3ba'), skip='b', step=14)
    deck(-4, L + 6)
    # 문비 구간: 바닥 턱, 문비, 기둥, 기둥 위의 작은 상자
    s.quad([(X0, 3., -3.), (X1, 3., -3.), (X1, -3., -12.), (X0, -3., -12.)], (0, .8, -.6), 'concrete', CD, step=14); s.quad([(X0, 3., -3.), (X1, 3., -3.), (X1, 3., 4.), (X0, 3., 4.)], (0, 1, 0), 'concrete', CD, step=14); s.quad([(X0, -3, 4.), (X1, -3, 4.), (X1, 3., 4.), (X0, 3., 4.)], (0, 0, 1), 'concrete', CD, step=14)
    G = [(2.9, .2), (7.8, 1.5), (13., 1.8), (18., .9)] if fine else [(2.9, .2), (18., 1.2)]
    for i in range(N):
        a, b = X0 + SP * i + 2., X0 + SP * (i + 1) - 2.
        for (y0, z0), (y1, z1) in zip(G, G[1:]):
            for e in (0, .5): s.quad([(a, y0, z0 + e), (b, y0, z0 + e), (b, y1, z1 + e), (a, y1, z1 + e)], (0, 0, 1 if e else -1), 'steel', GT, step=8)
        s.box((a, 17.8, .7), (b, 18.2, 1.6), 'steel', M('#8f9ba1'), flat=True)
        if fine:
            for y, z in ((5.3, .85), (7.8, 1.5), (10.4, 1.65), (13., 1.8), (15.5, 1.35)): s.box((a, y - .2, z - .55), (b, y + .2, z), 'steel', M('#66757e'), skip='f', flat=True)
            for k in (.3, .7): x = a + (b - a) * k; s.bar((x, 6., -7.5), (x, 13.5, 1.4), .5, .7, 'steel', M('#66757e')); s.bar((x, 6., -7.5), (x, 5.2, .6), .5, .7, 'steel', M('#66757e'))
    for i in range(N + 1):
        x = X0 + SP * i; P = [(x - 2, -4, -13), (x + 2, -4, -13), (x + 2, 15, -11), (x - 2, 15, -11)]; s.quad(P, (0, .1, -1), 'concrete', CL, step=6); s.quad([(x - 2, 15, -11), (x + 2, 15, -11), (x + 2, CR - 1.3, -4.6), (x - 2, CR - 1.3, -4.6)], (0, .6, -.8), 'concrete', CL, step=6)
        for e, n in ((-2, -1), (2, 1)): s.quad([(x + e, -4, -13), (x + e, -4, 6), (x + e, CR - 1.3, 6), (x + e, 15, -11)], (n, 0, 0), 'concrete', C, step=8); poly(s, [(x + e, 15, -11), (x + e, CR - 1.3, 6), (x + e, CR - 1.3, 6), (x + e, CR - 1.3, -4.6)], (n, 0, 0), 'concrete', C)
        s.quad([(x - 2, -4, 6), (x + 2, -4, 6), (x + 2, CR - 1.3, 6), (x - 2, CR - 1.3, 6)], (0, 0, 1), 'concrete', C, step=8); s.box((x - 1.1, CR, 4.5), (x + 1.1, CR + 1.7, 6.), 'steel', P_('#b7b8b2'), skip='b', flat=True)
        if fine: s.box((x - .06, CR + .9, -4.35), (x + .06, CR + 7., -4.23), 'steel', M('#9ea6a8'), skip='b', flat=True); s.box((x - .1, CR + 6.9, -4.4), (x + .1, CR + 7.05, -2.4), 'steel', M('#9ea6a8'), flat=True)
    # 건너편 물 넘지 않는 둑, 왼쪽의 발전소 몸체
    s.box((X1 + 2, -4, -8), (L + 6, CR - 1.3, 5), 'concrete', C, skip='tb', step=8); f = Face(s, (-4, 0, -9.), (1, 0), (0, -1)); f.rect(0, X0 + 2, -4, CR - 2.2, 'concrete', C, step=8); s.quad([(-4, CR - 2.2, -9), (X0 - 2, CR - 2.2, -9), (X0 - 2, CR - 1.3, -4.4), (-4, CR - 1.3, -4.4)], (0, 1, 0), 'concrete', CD, step=10)
    s.quad([(-4, -4, 13), (X0, -4, 13), (X0, CR - .2, 13), (-4, CR - .2, 13)], (0, 0, 1), 'concrete', C, step=10); s.quad([(-4, CR - .2, 4.4), (X0, CR - .2, 4.4), (X0, CR - .2, 13), (-4, CR - .2, 13)], (0, 1, 0), 'concrete', C, step=10); s.quad([(X0 - 2, -4, -9), (X0 - 2, -4, 13), (X0 - 2, CR - 1.3, 13), (X0 - 2, CR - 2.2, -9)], (1, 0, 0), 'concrete', C, step=8)
    if fine: [f.slab(a, a + 1.2, -4, CR - 2.3, 0, .7, 'concrete', CL) for a in (4, 18, 32, 46, 60, 74, 88)]
    f.rect(43.5, 62.5, 14., 20.6, 'steel', M('#5f86bd'), .8, step=4); fine and [f.rect(43.5 + 3.8 * i, 43.65 + 3.8 * i, 14., 20.6, 'steel', M('#7d9cc8'), .83, flat=True) for i in range(1, 5)]
    s.box((34.6, -4, -46), (36., CR - .4, -8.9), 'concrete', C, skip='b', step=8)                          # 발전소 앞마당의 옹벽(어림)
    # 상류 쪽의 낮은 취수 시설 두 동(OSM 바닥꼴)
    for a, b in ((35, 58.9), (59.3, 83.2)): s.box((a, CR - .3, 4.8), (b, CR + 1.3, 11.9), 'concrete', CL, skip='b', step=8); fine and s.box((a + .5, CR + 1.3, 5.3), (b - .5, CR + 1.5, 11.4), 'steel', M('#7f8c90'), skip='b', step=8)
    # 콘크리트 틀 건물: 두꺼운 지붕, 트인 옆, 아래 난간 벽
    a, b, c, d = 37.6, 48.2, -14., 5.; W = P_('#adafa9'); s.box((a - .5, CR + 8., c - .5), (b + .5, CR + 10.2, d + .5), 'steel', W, step=5); s.box((a, CR + 6.9, c), (b, CR + 8., d), 'steel', P_('#adaea8'), skip='t', step=5); s.box((a, CR - 2., c), (b, CR + 2.6, d), 'steel', W, step=5)
    for x, w in ((a, 1.1), (a + 3.1, .8), (b - 1.6, 1.6)):
        for z in (c, -5., d - 1.2): s.box((x, CR + 2.6, z), (x + w, CR + 6.9, z + 1.2), 'steel', W, skip='tb', step=3)
    for z in (c + .1,): s.box((a + 3.9, CR + 5.9, z), (b - 1.6, CR + 6.9, z + .5), 'steel', P_('#adaea8'), flat=True)
    for x in (a + .4, b - 1.4):
        for z in (c + .3, c + 6): s.box((x, -2, z), (x + 1., CR - 2., z + 1.), 'concrete', C, skip='tb', step=6)
    # 문형 기중기: 푸른 회색 보, 흰 다리, 위의 가는 난간
    a, b, H = 51.2, 68.4, CR + 13.6; BL, WL = P_('#93a8b5'), P_('#d5d8d6')
    for z in (-3.7, 2.5): s.box((a - .6, H - 2.1, z), (b + .8, H, z + 1.2), 'steel', BL, step=4); [s.box((x, CR, z + .05), (x + 1.4, H - 2.1, z + 1.15), 'steel', WL, skip='b', step=4) for x in (a + .2, b - 1.8)]
    for x in (a - .6, b - .4): s.box((x, H - 1.8, -2.5), (x + 1.2, H - .3, 2.5), 'steel', BL, step=3)
    s.box((a + 4, H, -3.4), (a + 9, H + 1.5, 3.2), 'steel', P_('#c4cac9'), skip='b', step=3); s.box((b + .8, H - 1.2, -.4), (b + 4.6, H - .9, .4), 'steel', BL, flat=True)
    if fine: [s.bar((a - .6, H + y, z), (b + .8, H + y, z), .05, .05, 'steel', WL) for y in (.5, 1.) for z in (-3.6, 3.6)]; [s.bar((x, CR + 1.2, -2.6), (x, CR + 1.2, 2.6), .4, .6, 'steel', WL) for x in (a + .9, b - 1.1)]
    # 왼쪽 끝: 어두운 지붕의 낮은 관리실, 길을 가로지르는 지붕, 가는 철틀
    w = sides(s, -2.5, 10.5, -11., -4.9); [w[k].rect(0, q, CR - 3, CR + 3.7, 'steel', P_('#c9c8c0'), step=4) for k, q in (('s', 13), ('n', 13), ('w', 6.1), ('e', 6.1))]; s.box((-3.1, CR + 3.7, -11.6), (11.1, CR + 4.4, -4.4), 'steel', M('#4d565b'), step=4)
    for q in (1., 4.2, 7.4, 10.4): w['s'].glaze(q, q + 1.8, CR + 1., CR + 2.6, 2, [1], '#dcded9', '#56646a')
    s.box((-2.4, CR + 5., -4.4), (1.2, CR + 5.6, 15.), 'steel', M('#7f898d'), step=4); [s.box((-.8, CR - .2, z), (-.4, CR + 5., z + .4), 'steel', M('#9aa3a5'), skip='tb', flat=True) for z in (4.8, 9.6, 14.4)]
    for x in (12., 19.6): s.box((x - .2, CR - .2, -4.9), (x + .2, CR + 13., -4.5), 'steel', M('#a7afb0'), skip='b', flat=True)
    s.box((12., CR + 12.6, -4.9), (19.6, CR + 13., -4.5), 'steel', M('#a7afb0'), flat=True); return s
def boat(fine):
    """지점 8 오른쪽의 배 모양 식당(2015-06). 원점은 길 쪽 벽의 먼 끝. 바닥꼴과 자리는 OSM(2026-12 자료에 배 꼴로 남아 있다). 잰 것: 층마다의 높이, 비스듬한 창과 빨간 판, 둥근 창, 두 줄 난간, 들머리와 계단의 자리. 어림: 화면 밖의 가까운 끝, 뒤쪽. 현수막, 상호, 그림은 만들지 않는다"""
    s = Shell(fine); L, D = 22.9, 6.6; WH, RD, GL, HU, BR_ = M('#e3e3df'), M('#96474a'), lin('#2f5a50'), M('#7d8184'), M('#4f4644'); f = Face(s, (0, 0, 0), (1, 0), (0, -1))
    ring = [(0, 0), (L, 0), (26.4, 1.7), (25.2, 5.2), (22.3, D), (1.2, D)]
    def band(o0, o1, y0, y1, mat, c):                        # 바닥꼴을 따라 두른 벽. o 는 바깥으로 나온 만큼
        m = len(ring); cx, cz = 12.6, 3.3; q = lambda p, o: (p[0] + (o if p[0] > cx else -o) * .8, p[1] + (o if p[1] > cz else -o))
        for i in range(m):
            a, b = ring[i], ring[(i + 1) % m]; n = (b[1] - a[1], 0, -(b[0] - a[0])); A0, B0, A1, B1 = q(a, o0), q(b, o0), q(a, o1), q(b, o1); s.quad([(A0[0], y0, A0[1]), (B0[0], y0, B0[1]), (B1[0], y1, B1[1]), (A1[0], y1, A1[1])], n, mat, c, step=3)
    def cap(o, y, c, up=1): P = [(p[0] + (o if p[0] > 12.6 else -o) * .8, y, p[1] + (o if p[1] > 3.3 else -o)) for p in ring]; [poly(s, [P[0], P[i], P[i + 1], P[0]], (0, up, 0), 'steel', c) for i in range(1, len(P) - 1)]
    band(-1.1, -.15, -.4, .55, 'steel', HU); band(.12, .12, .5, 1., 'steel', WH); cap(.12, .5, HU, -1); cap(.12, 1., WH); band(-.12, -.12, 1., 2.4, 'steel', RD); band(.05, .12, 2.36, 3.4, 'steel', WH); cap(.05, 2.36, WH, -1); cap(.12, 3.4, M('#a9aca8'))
    X = lambda a: L - a
    # 비스듬한 창 넷과 흰 테. 점은 (가까운 끝에서 a, 높이)
    for P in ([(10.3, 1.02), (8.75, 1.02), (8.75, 2.34), (10.3, 2.34)], [(8.0, 1.02), (6.6, 1.02), (5.95, 2.34), (7.9, 2.34)], [(5.95, 1.02), (4.6, 1.02), (4.0, 2.34), (5.0, 2.34)], [(3.65, 1.05), (2.05, 1.05), (2.05, 2.34), (2.75, 2.34)]):
        poly(s, [(X(a), y, .1) for a, y in P], (0, 0, -1), 'glass', GL, [(0, 0), (1, 0), (1, 1), (0, 1)]); [s.bar((X(a), y, .03), (X(b), z, .03), .1, .08, 'steel', WH) for (a, y), (b, z) in zip(P, P[1:] + P[:1])]
    f.rect(X(2.0), X(1.6), 1., 2.36, 'steel', WH, -.09); s.bar((X(1.95), 2.3, .02), (X(1.35), 1.05, .02), .1, .08, 'steel', WH)
    f.rect(X(1.4), X(.8), 1.06, 2.32, 'glass', lin('#31604f'), -.09, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True); f.rect(X(.7), X(.05), 1.06, 2.32, 'glass', lin('#31604f'), -.09, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
    f.rect(L - .05, L + .12, 1., 2.36, 'steel', RD, -.05)
    for (x0, z0), (x1, z1) in ((ring[1], ring[2]), (ring[2], ring[3])):                                                           # 뱃머리 쪽 창(어림)
        l = math.hypot(x1 - x0, z1 - z0); g = Face(s, (x0, 0, z0), ((x1 - x0) / l, (z1 - z0) / l), ((z1 - z0) / l, -(x1 - x0) / l)); g.rect(.3, l - .3, 1.1, 2.3, 'glass', GL, .02, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    n = 14 if fine else 6
    for a, y, r in ((10.75, 1.63, .15), (6.1, 1.65, .2), (3.75, 1.7, .22)):
        for R0, R1, k, c, mat in ((0, r, .03, GL, 'glass'), (r, r + .07, .06, WH, 'steel')): [poly(s, [(X(a) + q * math.cos(t), y + q * math.sin(t), .12 - k) for q, t in ((R0, i * math.tau / n), (R1, i * math.tau / n), (R1, (i + 1) * math.tau / n), (R0, (i + 1) * math.tau / n))], (0, 0, -1), mat, c, [(.5, .5)] * 4) for i in range(n)]
    # 먼 쪽: 흰 벽, 들머리와 처마, 계단, 매단 고리
    f.rect(0, X(13.8), -.1, 3.4, 'steel', WH, .13, step=3); f.rect(X(13.8), X(11.2), .5, 2.4, 'steel', M('#232628'), .125); f.glaze(X(13.6), X(12.6), .55, 2.3, 1, [1], '#3a3d3e', '#4c5a5c'); s.box((X(17.2), 2.45, -1.5), (X(11.), 2.55, 0), 'steel', M('#34383a'), step=3)
    for i in range(4): s.box((X(16.) + .3 * i, .13 * i - .1, -1.6), (X(13.4) if i < 3 else X(11.2), .13 * (i + 1), -.1), 'steel', M('#2f3133'), skip='b', flat=True)
    for i in range(n): t0, t1 = i * math.tau / n, (i + 1) * math.tau / n; s.bar((X(17.8) + .3 * math.cos(t0), 3.2 + .3 * math.sin(t0), -.2), (X(17.8) + .3 * math.cos(t1), 3.2 + .3 * math.sin(t1), -.2), .09, .09, 'steel', WH)
    # 난간: 창 앞의 흰 두 줄, 지붕 위의 짙은 두 줄, 먼 쪽 옥상방과 그 난간
    for y in ((1.25, 1.5) if fine else (1.5,)): s.bar((X(11.2), y, -.14), (L, y, -.14), .035, .035, 'steel', P_('#e8e9e6'))
    if fine: [s.box((x - .02, 1., -.16), (x + .02, 1.5, -.12), 'steel', P_('#e8e9e6'), skip='b', flat=True) for x in [X(11.2) + .8 * i for i in range(15)]]
    dk = [(.9, .7), (L - .3, .7), (25.3, 2.1), (24.3, 4.9), (21.9, 5.9), (1.9, 5.9)]
    for a, b in zip(dk, dk[1:] + dk[:1]):
        for y in (3.85, 4.2): s.bar((a[0], y, a[1]), (b[0], y, b[1]), .06, .07, 'steel', BR_)
        k = max(1, round(math.dist(a, b) / (1.5 if fine else 6))); [s.box((a[0] + (b[0] - a[0]) * i / k - .05, 3.4, a[1] + (b[1] - a[1]) * i / k - .05), (a[0] + (b[0] - a[0]) * i / k + .05, 4.3, a[1] + (b[1] - a[1]) * i / k + .05), 'steel', BR_, skip='b', flat=True) for i in range(k)]
    s.box((3., 3.4, 2.), (13.5, 4.55, 5.6), 'steel', WH, skip='b', step=3); s.box((2.7, 4.55, 1.7), (13.8, 4.7, 5.9), 'steel', M('#c9cac5'), step=4); Face(s, (3., 0, 2.), (1, 0), (0, -1)).rect(.4, 3.4, 3.6, 4.4, 'steel', M('#2d3335'), .02)
    for y in (5.0, 5.35): s.bar((2.9, y, 1.9), (13.6, y, 1.9), .05, .06, 'steel', BR_); s.bar((2.9, y, 1.9), (2.9, y, 5.7), .05, .06, 'steel', BR_)
    if fine: [s.box((x - .04, 4.7, 1.86), (x + .04, 5.4, 1.94), 'steel', BR_, skip='b', flat=True) for x in (2.9, 5., 7.2, 9.3, 11.4, 13.6)]
    s.box((X(.75), -.1, -.3), (L + .15, .42, -.02), 'steel', M('#cbc6b4'), flat=True); return s

def noodle(fine):
    """지점 8 왼쪽 고가 너머의 단층 식당(2015-06). 원점은 길 쪽 앞면의 왼쪽 끝, 바닥꼴은 OSM. 잰 것: 앞면 26.8m, 처마 4m 와 용마루 6.5m, 왼쪽의 흰 박공 들머리, 처마 위에 줄지은 색판 여섯, 지붕 위 둥근 판. 어림: 뒤쪽, 화단과 차에 가린 아래쪽"""
    s = Shell(fine); L, D = 26.8, 15.; RF, W = '#43382f', M('#8d8579'); f = sides(s, 0, L, 1.6, D)
    for k, a in (('s', L), ('n', L), ('w', D - 1.6), ('e', D - 1.6)): f[k].rect(0, a, 0, 4., 'steel', W, step=4)
    y0, y1, m = 3.95, 6.5, D / 2; K = lambda r, w: [(0, 0), (w / 2.4, 0), (w / 2.4, r / 2.4), (0, r / 2.4)]
    for z0, z1, n in ((-.6, m, -1), (D + .5, m, 1)): r = math.dist((z0, y0), (z1, y1)); s.quad([(-.5, y0, z0), (L + .5, y0, z0), (L + .5, y1, z1), (-.5, y1, z1)], (0, 1, .35 * n), 'panel', T(RF), uv=[(0, 0), (L / 6, 0), (L / 6, r / 1.6), (0, r / 1.6)], step=4); s.quad([(-.5, y0 - .1, z0), (L + .5, y0 - .1, z0), (L + .5, y1 - .1, z1), (-.5, y1 - .1, z1)], (0, -1, 0), 'steel', M('#4f4741'), step=6)
    for x, n in ((-.02, -1), (L + .02, 1)): poly(s, [(x, 4., 0), (x, 4., D), (x, y1 - .1, m), (x, y1 - .1, m)], (n, 0, 0), 'steel', W)
    s.box((-.5, y0 - .22, -.72), (L + .5, y0 + .04, -.55), 'steel', M('#a5a69f'), step=4); s.quad([(6.5, 3.3, -1.7), (L, 3.3, -1.7), (L, 3.75, -.5), (6.5, 3.75, -.5)], (0, 1, -.4), 'steel', M('#9c9f99'), step=4); s.quad([(6.5, 3.26, -1.7), (L, 3.26, -1.7), (L, 3.7, -.5), (6.5, 3.7, -.5)], (0, -1, 0), 'steel', M('#5f605c'), step=6)
    f['s'].rect(6.3, L - .4, .7, 3.3, 'steel', M('#2b2a28'), .01, step=6); f['s'].glaze(6.6, L - .8, 1., 3.1, 10, [1], '#5b5048', '#3a3f3d', deep=.06); f['s'].rect(.3, 1.6, .9, 2.9, 'steel', M('#c5bfb2'), .02)
    # 흰 박공 들머리와 색판
    a, b, c = 1.6, 6.3, 3.95; WT = P_('#cfd3d6')
    poly(s, [(a, 4.05, -1.9), (b, 4.05, -1.9), (c, 6., -1.9), (c, 6., -1.9)], (0, 0, -1), 'steel', WT)
    for e in (a, b): s.quad([(e + (-.25 if e < c else .25), 3.95, -2.05), (c, 6.1, -2.05), (c, 6.1, 3.), (e + (-.25 if e < c else .25), 3.95, 3.)], (-1 if e < c else 1, 1.4, 0), 'panel', T(RF), step=3); s.bar((e, 4.02, -2.), (c, 6.05, -2.), .1, .14, 'steel', WT)
    s.box((2.4, 3.1, -1.95), (5.7, 3.95, -1.8), 'steel', M('#c9b795'), flat=True); [s.box((x, 0, -1.9), (x + .2, 4., -1.7), 'steel', M('#7a6b5c'), skip='b', flat=True) for x in (2.1, 5.7)]; f['s'].rect(2.3, 5.6, 0, 3., 'steel', M('#26282a'), .015); f['s'].glaze(3.1, 5., .05, 2.4, 2, [1], '#6a6e6d', '#4a5553')
    for i, q in enumerate(('#a8434d', '#94609c', '#bd6a4c', '#8a6f6b', '#45484a', '#c7b53b')): x = 8.2 + 1.85 * i; s.box((x, 4.22, -.95), (x + 1.55, 4.62, -.7), 'steel', M(q), flat=True)
    n = 16 if fine else 8
    for R0, R1, k, q in ((0, .62, .1, '#9b2f3f'), (.62, .85, .08, '#dcdcd8')): [poly(s, [(6.7 + 1.1 * g * math.cos(t), 7.35 + g * math.sin(t), 6.2 - k) for g, t in ((R0, i * math.tau / n), (R1, i * math.tau / n), (R1, (i + 1) * math.tau / n), (R0, (i + 1) * math.tau / n))], (0, 0, -1), 'steel', M(q)) for i in range(n)]
    s.box((6.65, 6., 6.2), (6.75, 6.8, 6.3), 'steel', M('#6a6d6e'), flat=True); s.box((13.6, 6.75, 6.4), (16.6, 7.2, 6.55), 'steel', M('#7a4a86'), flat=True); s.box((13., 7.35, 6.4), (17., 7.75, 6.5), 'steel', M('#a9593a'), flat=True); [s.box((x, 6.2, 6.42), (x + .08, 7.4, 6.5), 'steel', M('#6a6d6e'), flat=True) for x in (13.8, 16.3)]; return s

def duo(fine):
    """지점 8 앞 멀리 왼쪽의 2층 식당(2015-06). 원점은 가까운 모서리, 바닥꼴은 OSM. 잰 것: 높이 6.7m, 두꺼운 갈색 지붕띠와 층 띠, 층마다 이어진 유리, 모퉁이의 흰 빈 간판. 어림: 뒤쪽과 옆면"""
    s = Shell(fine); L, D = 19.3, 9.9; BN, OL = M('#7c6553'), M('#6f7046'); f = sides(s, 0, L, 0, D)
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): f[k].rect(0, a, 0, 6., 'steel', OL if k in 'sw' else M('#a59f90'), step=4)
    s.box((-.6, 5.7, -.7), (L + .6, 6.65, D + .5), 'steel', BN, step=4); s.box((-.5, 2.95, -.9), (L + .5, 3.75, 0), 'steel', BN, step=4); s.box((-.9, 2.95, -.9), (0, 3.75, 5.), 'steel', BN, step=4)
    f['s'].glaze(.4, L - .6, 3.8, 5.65, 11, [1], '#5f5346', '#59635f', deep=.06); f['s'].glaze(.4, L - 1.8, .3, 2.9, 8, [1], '#8a8b5c', '#5d6c68', deep=.06); f['w'].glaze(D - 4.6, D - .3, .3, 2.6, 3, [1], '#8a8b5c', '#5d6c68', deep=.06)
    f['w'].slab(D - 4.8, D + .2, 4.2, 6.2, .1, .3, 'steel', P_('#c6c8cc')); f['w'].slab(D - 4.8, D + .2, 3.75, 4.15, .1, .3, 'steel', M('#2f3557')); s.box((-.4, 6.65, .4), (.0, 8., 4.4), 'steel', M('#5a6da8'), flat=True); return s

def yellow8(fine):
    """지점 8 배 모양 식당 너머의 노란 단층 건물(2015-06). 원점은 길 쪽 앞면의 먼 끝, 바닥꼴은 OSM. 잰 것: 가까운 쪽 노란 벽과 문, 처마 3.6m, 먼 쪽 파란 지붕. 어림: 칸 나눔, 뒤쪽"""
    s = Shell(fine); L, D, X = 38.6, 7.8, 20.; Y = M('#cfae34'); f = sides(s, X, L, 0, D); g = sides(s, 0, X, .4, D)
    for F, y, c, w in ((f, 3.6, Y, L - X), (g, 3.1, M('#c3bfae'), X)):
        for k, a in (('s', w), ('n', w), ('w', D), ('e', D)): F[k].rect(0, a if k in 'sn' else a - (.4 if F is g else 0), 0, y, 'steel', c, step=4)
    s.box((X - .3, 3.6, -.5), (L + .3, 3.8, D + .3), 'steel', M('#a9a59a'), step=5); s.quad([(-.4, 3.0, -.2), (X - .3, 3.0, -.2), (X - .3, 4.3, D / 2), (-.4, 4.3, D / 2)], (0, 1, -.4), 'rib', T('#4f74a8'), step=5); s.quad([(-.4, 3.0, D + .3), (X - .3, 3.0, D + .3), (X - .3, 4.3, D / 2), (-.4, 4.3, D / 2)], (0, 1, .4), 'rib', T('#4f74a8'), step=5); poly(s, [(-.0, 3.1, .4), (0, 3.1, D), (0, 4.25, D / 2), (0, 4.25, D / 2)], (-1, 0, 0), 'steel', M('#c3bfae'))
    for a in (2., 7.2, 12.4): f['s'].glaze(a, a + 2.4, .9, 2.4, 2, [1], '#e0d9c0', '#59635f'); f['s'].rect(a + 3.1, a + 4.2, 0, 2.3, 'steel', M('#c7762e'), .02)
    for a in (1.5, 7., 13.): g['s'].glaze(a, a + 3.4, .8, 2.3, 3, [1], '#d5d5cf', '#59635f')
    f['e'].rect(1., 2.1, 0, 2.2, 'steel', M('#4e6a60'), .02); f['e'].glaze(3.4, 6.4, .9, 2.4, 2, [1], '#e0d9c0', '#59635f'); return s

def brick8(fine):
    """지점 8 앞 길가의 주황 벽 가게(2015-06). 원점은 길 쪽 벽의 왼쪽 끝, 바닥꼴은 OSM. 잰 것: 벽 높이 3m, 그 위의 노랑, 파랑, 흰 빈 간판. 어림: 문과 뒤쪽"""
    s = Shell(fine); L, D = 8.84, 6.1; f = sides(s, 0, L, 0, D); C = '#b9784e'
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): brick(f[k], 0, a, 0, 3.1, C)
    roof(s, 0, L, 0, D, 3.1, '#8a8780')
    for a, b, q in ((0, 2.9, '#cba53c'), (2.95, 5., '#5476b4'), (5.05, L, '#c9cacb')): s.box((a, 3.05, -.12), (b, 4.7, .1), 'steel', M(q), step=3)
    f['s'].rect(5.6, 8., 0, 2.5, 'steel', M('#4c4f4d'), .02); f['w'].glaze(1.6, 4.4, .9, 2.3, 3, [1], '#7a5a44', '#59635f'); s.box((-.75, 0, -.5), (-.2, 4.3, .05), 'plank', tuple(.5 for _ in range(3)), skip='b'); return s
def post37(fine):
    """지점 37 앞 오른쪽의 검은 2층 쉼터(2015-07, 지금 지도에도 이름이 있다). 원점은 카메라 쪽 앞면의 길 쪽 모서리. 잰 것: 층 높이와 회색 층 띠, 물러난 위층과 두꺼운 검은 지붕, 난간, 사다리 계단, 앞마루 울. 어림: 길이, 뒤쪽, 물 쪽 면"""
    s = Shell(fine); L, D = 7.6, 10.2; WD, BK, GY, GL = '#2f2826', M('#1f1f20'), M('#454d54'), lin('#5b6a70'); f = sides(s, .15, 6., .2, D - .3)
    for k, a in (('s', 5.85), ('n', 5.85), ('w', D - .5), ('e', D - .5)): f[k].rect(0, a, -3., 2.5, 'plank', M(WD), step=3)
    s.box((6., -3., .6), (L, 1.55, D - .3), 'plank', M(WD), skip='b', step=3); [s.box((x, 1.5, z), (x + .12, 2.5, z + .12), 'steel', BK, flat=True) for x, z in ((L - .15, .3), (L - .15, D - .5))]
    s.box((-.15, 2.46, -.35), (L + .3, 3.1, D), 'steel', GY, step=3)
    f['s'].glaze(.15, 1.2, -.25, 2.2, 1, [1], '#59636a', '#7f949c', deep=.05); f['s'].glaze(2., 3.05, 1.1, 1.85, 2, [1], '#3a3836', '#8b979a', deep=.05); f['s'].slab(3.6, 4., 1.2, 1.75, .0, .04, 'steel', M('#b9b6ab')); f['w'].glaze(1., 7.5, -.1, 2.1, 5, [1], '#2b2a2a', '#5e6e74', deep=.06); s.box((3.35, 2.0, .05), (3.45, 2.2, .2), 'steel', M('#d8d8d0'), flat=True)
    # 위층
    g = sides(s, 1.35, 4.9, 2.7, D - .6)
    for k, a in (('s', 3.55), ('n', 3.55), ('w', D - 3.3), ('e', D - 3.3)): g[k].rect(0, a, 3.1, 5.05, 'plank', M(WD), step=3)
    s.box((.8, 5., 2.2), (5.4, 5.68, D - .2), 'steel', BK, step=3)
    g['s'].glaze(.1, 1., 3.12, 4.9, 1, [1], '#5a6166', '#8fa1a6', deep=.05); g['s'].slab(1.45, 2.95, 3.75, 4.75, 0, .06, 'steel', M('#c8cbc8')); g['w'].glaze(.6, D - 3.9, 3.5, 4.8, 4, [1], '#2b2a2a', '#64757b', deep=.05); g['e'].glaze(.8, D - 4.1, 3.12, 4.8, 3, [1], '#2b2a2a', '#64757b', deep=.05)
    # 옥상 마루의 난간
    P = [(-.05, 2.2), (-.05, -.25), (L + .2, -.25), (L + .2, D - .1)]
    for a, b in zip(P, P[1:]):
        for y in (3.25, 4.25): s.bar((a[0], y, a[1]), (b[0], y, b[1]), .04, .05, 'steel', BK)
        n = max(1, round(math.dist(a, b) / (.16 if fine else 2.4))); [s.box((a[0] + (b[0] - a[0]) * i / n - .012, 3.1, a[1] + (b[1] - a[1]) * i / n - .012), (a[0] + (b[0] - a[0]) * i / n + .012, 4.25, a[1] + (b[1] - a[1]) * i / n + .012), 'steel', BK, skip='b', flat=True) for i in range(n + 1)]
    # 사다리 계단: 길 쪽 벽을 따라 앞에서 뒤로 오른다
    for x in (-.95, -.3): s.bar((x, -.3, .3), (x, 3.1, 2.9), .07, .2, 'steel', M('#8b9298'))
    for i in range(13 if fine else 0): s.box((-.95, -.1 + .25 * i, .42 + .19 * i), (-.3, -.06 + .25 * i, .66 + .19 * i), 'steel', M('#8b9298'), flat=True)
    # 앞마루와 세로살 울, 옥상의 탁자와 접은 양산, 앞의 양산 둘
    s.box((-.4, -.5, -2.6), (L, -.3, .2), 'wood', M('#5b4c42'), step=3)
    [s.box((x, -3.2, -2.45), (x + .14, -.5, -2.31), 'steel', BK, skip='b', flat=True) for x in (.4, 3.7, L - .2)]
    for y in (.0, .7): s.bar((.3, y, -2.5), (L, y, -2.5), .05, .07, 'steel', BK)
    for i in range(45 if fine else 8): x = .3 + (7.3 / (44 if fine else 7)) * i; s.box((x - .02, -.35, -2.52), (x + .02, .7, -2.48), 'steel', BK, skip='b', flat=True)
    s.box((5.1, 3.75, .7), (6.9, 3.82, 1.45), 'wood', M('#2b2725'), flat=True); [s.box((5.1, 3.5, z), (6.9, 3.55, z + .25), 'wood', M('#2b2725'), flat=True) for z in (.2, 1.7)]; [s.bar((x, 3.1, .3), (x, 3.75, 1.), .06, .08, 'wood', M('#2b2725')) for x in (5.4, 6.6)]
    k = 8 if fine else 4
    def cone(x, z, y0, y1, r, c): [poly(s, [(x + r * math.cos(i * math.tau / k), y0, z + r * math.sin(i * math.tau / k)), (x + r * math.cos((i + 1) * math.tau / k), y0, z + r * math.sin((i + 1) * math.tau / k)), (x, y1, z), (x, y1, z)], (math.cos((i + .5) * math.tau / k), 1.5, math.sin((i + .5) * math.tau / k)), 'steel', c) for i in range(k)]
    cone(6., 1.05, 4.2, 5.7, .2, M('#8a6f5a')); s.box((5.97, 3.1, 1.02), (6.03, 4.3, 1.08), 'steel', BK, flat=True)
    for x, z, q in ((1.2, -1.3, '#9c9ccb'), (-1.3, 7.5, '#dfe0de')): cone(x, z, 1.75, 2.2, 1.3, M(q)); s.box((x - .025, -.3, z - .025), (x + .025, 2.15, z + .025), 'steel', M('#c9cbc9'), skip='b', flat=True)
    return s

def bent(fine):
    """지점 20 왼쪽의 낮은 건물(2015-07, 지금 지도에 바닥꼴이 있다). 원점은 길 쪽 앞면의 왼쪽 끝. 잰 것: 처마 아래 4.4m, 얇은 처마 판, 넓은 콘크리트 기둥의 간격, 위로 물러난 담과 네모 굴뚝, 앞마루. 어림: 화면 밖 왼쪽 반과 뒤쪽, 살짝 꺾인 것은 곧게"""
    s = Shell(fine); L, D = 19.2, 8.4; CN, DK = P_('#b5b4ae'), M('#2c2623'); f = sides(s, 0, L, 1.8, D)
    for k, a in (('s', L), ('n', L), ('w', D - 1.8), ('e', D - 1.8)): f[k].rect(0, a, .7, 4.5, 'concrete' if k != 's' else 'steel', CN if k != 's' else M('#3a3a39'), step=3); f[k].rect(0, a, -1., .7, 'concrete', M('#77756f'), step=4)
    f['s'].glaze(.4, L - .4, 1.15, 4.2, 8, [1], '#2a2827', '#46524f', deep=.08); s.box((-.5, 1., -1.2), (L + .5, 1.12, 1.8), 'wood', DK, step=3); s.box((-.4, .3, -1.1), (L + .4, 1., -1.), 'wood', DK, step=3); s.box((-.4, -.6, -.7), (L + .4, .3, 1.8), 'concrete', M('#4b4843'), step=4)
    for i in range(8): x = .5 + 2.45 * i; s.box((x, 1.1, -.35), (x + 1.05, 4.45, .05), 'concrete', CN, skip='b', step=3)
    s.box((-.9, 4.4, -1.3), (L + .9, 4.62, D + .5), 'steel', M('#3b3734'), step=4); s.quad([(-.95, 4.62, -1.4), (L + .95, 4.62, -1.4), (L + .3, 5.15, .4), (-.3, 5.15, .4)], (0, 1, -.4), 'panel', T('#9d9e9a'), step=3); s.box((-.4, 4.62, .4), (L + .4, 5.15, D + .4), 'concrete', CN, step=4)
    s.box((-.2, 5.15, .7), (L - 1.6, 6.9, D - .4), 'concrete', CN, skip='b', step=3)
    for x in (2.2, 7., 11.8, 15.2): s.box((x, 5.15, .5), (x + 1.5, 7.8, 2.2), 'concrete', P_('#a7a6a1'), skip='b', step=3)
    return s

def shops44(fine):
    """지점 44 양수역 건너편의 2층 상가와 옆의 낮은 채, 뒤의 5층 건물(2015-07, 참고 자료에도 있다). 원점은 상가 앞면의 왼쪽 모서리, 바닥꼴은 참고 자료. 잰 것: 층 높이와 담 높이, 위층 창의 칸, 주황 줄과 분홍 색판, 검은 간판 자리, 5층 건물의 높이. 어림: 나무에 가린 오른쪽 날개, 뒤쪽. 상호는 만들지 않는다"""
    s = Shell(fine); W, OR, DK = M('#a9a7a1'), M('#c0562f'), M('#26272a')
    def wall(a, b): l = math.dist(a, b); u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); return Face(s, (a[0], 0, a[1]), u, (u[1], -u[0])), l
    def prism(R, y0, y1, mat, c, top): [wall(R[i], R[(i + 1) % len(R)])[0].rect(0, math.dist(R[i], R[(i + 1) % len(R)]), y0, y1, mat, c, step=3) for i in range(len(R))]; [poly(s, [(R[0][0], y1, R[0][1]), (R[i][0], y1, R[i][1]), (R[i + 1][0], y1, R[i + 1][1]), (R[0][0], y1, R[0][1])], (0, 1, 0), 'steel', top) for i in range(1, len(R) - 1)]
    A = [(0, 0), (20.8, 0), (33.6, 5.), (31., 11.7), (19., 7.3), (-2., 8.), (-1.6, .9)]; prism(A, -.6, 8.6, 'steel', W, M('#8d8c88'))
    def shop(f, l, bays, low):
        f.slab(0, l, 8.5, 8.68, -.02, .06, 'steel', M('#a3a09a')); f.slab(0, l, 7.35, 7.6, 0, .05, 'steel', OR); f.slab(0, l, 3.7, 3.85, 0, .06, 'steel', M('#a09d97'))
        for a, b in bays: f.glaze(a, b, 4.9, 6.75, max(1, round((b - a) / 1.15)), [1], '#2b2c2f', '#4b5a5c', deep=.08)
        for a, b in low: f.glaze(a, b, .25, 3.45, max(1, round((b - a) / 1.5)), [.75, 1], '#2b2c2f', '#46524f', deep=.1)
    f, l = wall(A[0], A[1]); shop(f, l, [(.7, 7.3), (7.9, 12.1), (12.35, 17.), (17.6, 20.4)], [(.6, 5.4), (6., 11.2), (11.8, 16.4), (17., 20.4)])
    for a, b in ((.4, 3.), (4.4, 7.2), (8.6, 11.6), (13.2, 16.6)): f.slab(a, b, 6.86, 7.2, .02, .1, 'steel', M('#a8616c'))
    for a, b in ((2.2, 9.4), (10.4, 14.2)): f.slab(a, b, 4.2, 4.6, .02, .14, 'steel', DK)
    for a, q in ((4.2, '#3b4f86'), (7.2, '#43508a')): f.slab(a, a + 2., 2.9, 3.35, .05, .25, 'steel', M(q))
    f, l = wall(A[1], A[2]); shop(f, l, [(.5, 6.4), (7., 13.2)], [(.5, 6.2), (6.8, 13.2)]); f, l = wall(A[6], A[0]); shop(f, l, [(.2, l - .2)], [(.2, l - .2)]); f.slab(.1, l - .1, 4.2, 4.6, .02, .1, 'steel', DK); f, l = wall(A[5], A[6]); shop(f, l, [(.6, 3.), (3.8, l - .5)], [(.6, l - .5)])
    # 옆의 낮은 채: 유리 앞면, 청록 차양, 옥상의 나무 시렁
    B = [(-2.2, 8.2), (3., 9.), (.6, 28.), (-4.6, 27.4)]; prism(B, -.6, 3.9, 'steel', M('#a9aaa8'), M('#90928f')); f, l = wall(B[3], B[0])
    for i in range(4): f.glaze(.4 + 4.8 * i, 4.7 + 4.8 * i, .2, 3., 3, [1], '#4b4e50', '#52625f', deep=.08); f.slab(.4 + 4.8 * i, 4.7 + 4.8 * i, 3.15, 3.7, .02, .14, 'steel', M(('#4c5a63', '#8d8f8e', '#3d6f78', '#a7a39a')[i]))
    for d in (9., 13.5, 18.): x = -2.2 - (d - 8.2) * .125; [s.box((x + k, 3.9, d), (x + k + .14, 6.3, d + .14), 'wood', M('#4a4038'), skip='b', flat=True) for k in (.3, 4.4)]
    for k in (.3, 2.3, 4.4): s.bar((-2.2 + k, 6.35, 8.8), (-3.5 + k, 6.35, 18.4), .12, .16, 'wood', M('#4a4038'))
    # 5층 건물: 도로 쪽 좁은 면과 긴 옆면
    C = [(-7.6, 31.2), (-3.2, 33.), (-11.4, 53.4), (-15.8, 51.6)]; prism(C, -.6, 14.4, 'steel', M('#a3a29d'), M('#8b8a86')); f, l = wall(C[0], C[1]); g, m = wall(C[3], C[0])
    for i in range(5):
        y = .9 + 2.8 * i; f.glaze(1.4, l - .5, y, y + 1.6, 2, [1], '#33373b', '#4d5f69', deep=.06)
        for j in range(5): g.glaze(1.6 + 4.1 * j, 3.6 + 4.1 * j, y, y + 1.4, 2, [1], '#33373b', '#4d5f69', deep=.06)
    f.slab(.3, l - .2, 13., 13.6, 0, .08, 'steel', M('#4b4d50')); return s

def barn76(fine):
    """지점 76 오른쪽의 크림색 창고(2026-09). 원점은 길 쪽 긴 벽의 먼 끝, 가까운 모서리가 x=22.8. 잰 것: 벽기둥 간격 5.15m, 처마 5.2m 와 용마루 8.1m, 칠이 벗겨진 두 짝 나무문 둘, 지붕 위 환기통 셋. 자리와 방위는 참고 자료와 지금 지도를 함께 맞췄다. 어림: 뒤쪽"""
    s = Shell(fine); L, D, E, R = 22.8, 12.7, 5.2, 8.1; W, V, RF = P_('#d6c8a2'), P_('#cfd0b4'), '#6f564e'; f = sides(s, 0, L, 0, D)
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): f[k].rect(0, a, -.6, E, 'steel', W if k in 'sn' else V, step=3)
    for x, n in ((-.0, -1), (L, 1)): poly(s, [(x, E, 0), (x, E, D), (x, R - .08, D / 2), (x, R - .08, D / 2)], (n, 0, 0), 'steel', V)
    m = D / 2; r = math.hypot(m + .55, R - E)
    for z0, n in ((-.55, -1), (D + .55, 1)):
        y0 = E - .25; s.quad([(-.35, y0 + .12, z0), (L + .35, y0 + .12, z0), (L + .35, R + .06, m), (-.35, R + .06, m)], (0, 1, .5 * n), 'rib', T(RF), step=3); s.quad([(-.35, y0, z0), (L + .35, y0, z0), (L + .35, R - .06, m), (-.35, R - .06, m)], (0, -1, 0), 'steel', M('#574740'), step=6); s.box((-.35, y0 - .06, z0 - .03), (L + .35, y0 + .14, z0 + .05), 'steel', M('#4d423e'), step=4)
        for x in (-.35, L + .35): s.bar((x, y0 + .06, z0), (x, R, m), .06, .16, 'steel', M('#5a4c47'))
    for i in range(5): x = L - 5.15 * i; [s.box((x - .28 if i else x - .4, -.6, z0), (x + (.12 if i else .06), E - .15, z1), 'steel', P_('#e2d6b3'), skip='b', step=3) for z0, z1 in ((-.18, 0), (D, D + .18))]
    for a in (5.45, 15.75):
        x0, x1 = L - a - 4.55, L - a; s.box((x0 - .25, 3.2, -.28), (x1 + .25, 3.36, 0), 'steel', M('#7a736a'), flat=True)
        for u0, u1 in ((x0, (x0 + x1) / 2 - .03), ((x0 + x1) / 2 + .03, x1)):
            s.box((u0, 0, -.12), (u1, 3.2, -.04), 'plank_old', BW('#b4b6b4'), skip='b', step=2)
            for y in (.35, 1.6, 2.85): s.box((u0, y, -.16), (u1, y + .16, -.11), 'plank_old', BW('#8b8a86'), flat=True)
    for a in (5.2, 11.4, 17.9): x = L - a; s.box((x - .45, R - .15, m - .4), (x + .45, R + .35, m + .4), 'steel', M('#6d625e'), skip='b', flat=True); s.box((x - .28, R + .35, m - .28), (x + .28, R + .7, m + .28), 'steel', M('#828c8c'), skip='b', flat=True); s.box((x - .45, R + .7, m - .45), (x + .45, R + 1.1, m + .45), 'steel', M('#8d9898'), flat=True); s.box((x - .2, R + 1.1, m - .2), (x + .2, R + 1.35, m + .2), 'steel', M('#828c8c'), skip='b', flat=True)
    return s

def shop75(fine):
    """지점 75 오른쪽 밭 너머의 단층 건물(2026-09, 화면 가장자리라 흐리다). 원점은 길 쪽 벽의 왼쪽 끝, 자리와 크기는 지금 지도. 잰 것: 처마 4.2m, 왼쪽의 창 둘, 오른쪽의 어두운 앞칸과 녹빛 차양. 어림: 지붕 모양, 화면 밖 오른쪽, 뒤쪽"""
    s = Shell(fine); L, D = 16., 8.; W = P_('#c6c3bb'); f = sides(s, 0, L, 0, D)
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): f[k].rect(0, a, -.6, 4.1, 'plaster', W, step=3)
    for z0, n in ((-.3, -1), (D + .3, 1)): s.quad([(-.3, 4.05, z0), (L + .3, 4.05, z0), (L + .3, 5.4, D / 2), (-.3, 5.4, D / 2)], (0, 1, .4 * n), 'rib', T('#6f7070'), step=3)
    for x, n in ((0, -1), (L, 1)): poly(s, [(x, 4.1, 0), (x, 4.1, D), (x, 5.35, D / 2), (x, 5.35, D / 2)], (n, 0, 0), 'plaster', W)
    s.box((-.3, 3.95, -.36), (L + .3, 4.08, -.28), 'steel', M('#8c8c88'), step=4)
    for a, b in ((1.65, 2.75), (4.4, 5.75)): f['s'].glaze(a, b, 1.5, 3., 2, [1], '#5d5c58', '#39403f')
    f['s'].rect(6.6, 8., 0, 4., 'steel', M('#a9a9a5'), .02); f['s'].rect(8.1, L - .4, 0, 3.3, 'steel', M('#33312f'), .02); f['s'].glaze(8.4, L - .8, .2, 2.3, 5, [1], '#77736b', '#39403f', deep=.04)
    s.quad([(8., 2.55, -2.), (L, 2.55, -2.), (L, 3.4, 0), (8., 3.4, 0)], (0, 1, -.4), 'rib', T('#7d5349'), step=3); s.quad([(8., 2.5, -2.), (L, 2.5, -2.), (L, 3.35, 0), (8., 3.35, 0)], (0, -1, 0), 'steel', M('#4b3732'), step=4); [s.box((x, -.5, -1.95), (x + .08, 2.55, -1.87), 'steel', M('#77736b'), skip='b', flat=True) for x in (8.1, 12., L - .15)]
    f['w'].glaze(3., 4.6, 1.5, 2.9, 2, [1], '#5d5c58', '#39403f'); return s

def farm72(fine):
    """지점 72 앞 오른쪽의 밤색 판자 창고와 비닐집(2026-09). 원점은 창고 앞면의 왼쪽 끝. 잰 것: 창고 폭과 높이의 비, 흰 창틀, 왼쪽 흰 칸, 비닐집의 폭과 방향. 지금 지도에 바닥꼴이 없어 거리 50m 는 창 크기로 푼 어림이다"""
    s = Shell(fine); L, D = 10.9, 6.; f = sides(s, 0, L, 0, D); g = sides(s, -3.2, 0, .6, D)
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): f[k].rect(0, a, -.4, 3.3, 'plank_old', BW('#6a5038'), step=3)
    for k, a in (('s', 3.2), ('n', 3.2), ('w', D - .6)): g[k].rect(0, a, -.4, 3., 'steel', M('#b9bcb9'), step=3)
    s.box((-.4, 3.25, -.6), (L + .4, 3.42, D + .3), 'steel', M('#5b6468'), step=4); s.box((-3.4, 2.98, .2), (-.4, 3.1, D + .3), 'steel', M('#a7acab'), step=4); f['s'].glaze(.5, 3.2, .7, 2.2, 3, [1], '#e3e3dd', '#59635f'); f['s'].rect(4.2, 5.2, 0, 2.2, 'steel', M('#a88a66'), .02); f['s'].glaze(5.8, 8.2, .7, 2.2, 3, [1], '#e3e3dd', '#59635f')
    # 비닐집: 가까운 오른쪽 모서리 (8,-15), 축은 앞에서 오른쪽으로 50도
    a = math.radians(50); ax, pr = (math.sin(a), math.cos(a)), (-math.cos(a), math.sin(a)); n = 12 if fine else 6; W, H, N = 7.9, 3.6, 16.
    q = lambda t, l: (lambda w, y: (8 + pr[0] * w + ax[0] * l, y, -15 + pr[1] * w + ax[1] * l))(W / 2 - W / 2 * math.copysign(abs(math.cos(t)) ** .75, math.cos(t)), 1.1 * min(1, math.sin(t) * 4) + (H - 1.1) * math.sin(t) ** 1.1 - .3)
    for i in range(n):
        t0, t1 = math.pi * i / n, math.pi * (i + 1) / n; m = (t0 + t1) / 2; nx, nz = -pr[0] * math.cos(m), -pr[1] * math.cos(m)
        s.quad([q(t0, 0), q(t0, N), q(t1, N), q(t1, 0)], (nx, math.sin(m) + .05, nz), 'steel', P_('#c5cfd2'), step=4)
        for l, e, c in ((0, -1, '#4b4e4b'), (N, 1, '#aab3b4')): c0, c1 = q(t0, l), q(t1, l); poly(s, [(c0[0], -.3, c0[2]), (c1[0], -.3, c1[2]), c1, c0], (ax[0] * e, 0, ax[1] * e), 'steel', M(c))
        if fine:
            for l in range(0, 17, 2): s.bar(tuple(v + o for v, o in zip(q(t0, l), (nx * .03, .03, nz * .03))), tuple(v + o for v, o in zip(q(t1, l), (nx * .03, .03, nz * .03))), .05, .05, 'steel', M('#e4e9ea'))
    return s

def gable78(fine):
    """지점 78 왼쪽 나무 너머의 흰 박공집(2026-09). 원점은 길 쪽 박공벽의 왼쪽 끝. 잰 것: 벽 폭 8m, 처마 7.4m 와 용마루 9.6m, 박공 위의 작은 창, 짙은 지붕, 어두운 아래층. 지금 지도에 바닥꼴이 없어 거리 55m 와 깊이는 어림. 벽의 글자는 만들지 않는다"""
    s = Shell(fine); L, D, E, R = 8., 10., 7.2, 9.4; W = P_('#c9d0d3'); f = sides(s, 0, L, 0, D)
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): f[k].rect(0, a, 2.9, E, 'steel', W, step=3); f[k].rect(0, a, -.8, 2.9, 'steel', M('#544a43'), step=3)
    for z, n in ((0, -1), (D, 1)): poly(s, [(0, E, z), (L, E, z), (L / 2, R, z), (L / 2, R, z)], (0, 0, n), 'steel', W)
    for x0, n in ((-.3, -1), (L + .3, 1)): s.quad([(x0, E - .1, -.3), (x0, E - .1, D + .3), (L / 2, R + .08, D + .3), (L / 2, R + .08, -.3)], (.5 * n, 1, 0), 'rib', T('#3d444b'), step=3); s.bar((x0, E - .12, -.3), (L / 2, R + .04, -.3), .08, .16, 'steel', M('#2f3439'))
    f['s'].glaze(3.1, 4.9, 7.3, 8.1, 2, [1], '#23272b', '#30383d'); f['s'].glaze(.6, L - .6, .1, 2.6, 4, [1], '#3a332e', '#46524f'); s.box((-.4, 2.75, -1.8), (L + .4, 2.95, 0), 'steel', M('#4a433d'), step=3); f['e'].glaze(1.5, 4., 4., 5.6, 2, [1], '#23272b', '#4b585d'); return s

def hall78(fine):
    """지점 78 왼쪽 멀리의 주황 기와집(2026-09, 지금 지도의 마을회관 자리). 원점은 길 쪽 벽의 왼쪽 끝. 잰 것: 지붕 폭 13m, 지붕 색. 어림: 나무에 가린 벽과 창"""
    s = Shell(fine); L, D, E, R = 13., 9.6, 4.2, 7.6; W = P_('#cdc8bb'); f = sides(s, 0, L, 0, D)
    for k, a in (('s', L), ('n', L), ('w', D), ('e', D)): f[k].rect(0, a, -.8, E, 'plaster', W, step=3)
    for z0, n in ((-.6, -1), (D + .6, 1)): s.quad([(-.5, E - .1, z0), (L + .5, E - .1, z0), (L + .5, R, D / 2), (-.5, R, D / 2)], (0, 1, .6 * n), 'rib', T('#a9543f'), step=3); s.box((-.5, E - .28, z0 - .05), (L + .5, E - .08, z0 + .05), 'steel', M('#d8d2c6'), step=4)
    for x, n in ((0, -1), (L, 1)): poly(s, [(x, E, 0), (x, E, D), (x, R - .1, D / 2), (x, R - .1, D / 2)], (n, 0, 0), 'plaster', W)
    for a in (1., 4., 9.4): f['s'].glaze(a, a + 2., 1.1, 2.7, 2, [1], '#e4e2da', '#4b585d')
    f['s'].glaze(6.8, 8.6, 0, 2.5, 2, [1], '#8b8d8c', '#4b585d'); return s
DROP = {'dam': 26.25}


if __name__ == '__main__':
    parts = {}
    for k, f, dist, skin in (('hall', hall, 4, .1), ('shed', shed, 3, .05), ('white60', white60, 4, .05), ('brick60', brick60, 4, .05), ('tofu', tofu, 4, .1), ('corner', corner, 4, .1), ('beige', beige, 4, .06), ('dam', dam, 14, .2), ('boat', boat, 3, .15), ('noodle', noodle, 5, .1), ('duo', duo, 4, .1), ('yellow8', yellow8, 4, .06), ('brick8', brick8, 4, .06), ('post37', post37, 3, .1), ('shops44', shops44, 5, .1), ('bent', bent, 4, .1), ('barn76', barn76, 4, .1), ('shop75', shop75, 4, .06), ('farm72', farm72, 4, .06), ('gable78', gable78, 4, .06), ('hall78', hall78, 4, .06)):
        for j, fine in enumerate((True, False)): parts[f'{k}_{j}'] = B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False)
        for j in (0, 1):
            for q in parts[f'{k}_{j}'].p: q.y -= DROP.get(k, 0)
    # 능내역~양수역은 앱에서 따로 된 구간이라 거기 서는 건물은 제 파일에 담는다
    own = {k: s for k, s in parts.items() if k[:-2] in ('post37', 'shops44')}; B.write({k: s for k, s in parts.items() if k not in own}, B.args[0]); B.write(own, B.args[0].replace('namhangang-', 'neungnae-yangsu-')); print({k: len(s.f) for k, s in parts.items()})
    if len(B.args) > 1: import bpy; [B.to_scene(k, s) for k, s in parts.items()]; bpy.ops.wm.save_as_mainfile(filepath=B.args[1])
