"""새재 70.8~76.8km(영강을 따라가는 새 노선)와 88.5km 의 길가 건물 가운데 따로 만든 것. 나머지 집은 표(saejae-river.txt)로 만들고, 둘 다 buildings_namhangang_yangpyeong.py 가 읽어 public/models/saejae-river-buildings.glb 로 낸다.
  blender -b --factory-startup -P scripts/assets/buildings_namhangang_yangpyeong.py -- public/models/saejae-river-buildings.glb && node scripts/assets/pack_glb.mjs public/models/saejae-river-buildings.glb
좌표는 (x, 높이, d). 원점은 건물 한가운데이고 높이 0 은 가장 가까운 노선의 높이다. 자리와 방위는 core/saejae-river-at.ts 에 있다.
바닥꼴과 지붕은 2026-12 에 본 참고 자료, 벽과 창, 높이는 2024-09(white342 는 2027-02 로 적힌 겨울 사진) 참고 자료의 방향으로 쟀다. 길에서 보이지 않는 뒷면은 어림이다. 상호와 글자는 넣지 않는다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang_homes import M, P_, S, at, block, out, sun
from buildings_namhangang_lots import Shell, lid, seams, slider, porthole, brickgable
from buildings_namhangang import brick
from buildings_saejae_mid import post
import roofs as R
def even(s):
    """칠한 벽과 지붕의 얼룩을 없앤다. steel 재질 그림의 한 점만 쓰게 해 색이 고르다"""
    for i, l in enumerate(s.l):
        if l[0] == 7: s.t[i] = [.31 + s.t[i][0] * .002, .47 + s.t[i][1] * .002]
    return s
def tri(s, P, n, c, mat=S): s.quad([*P, P[0]], n, mat, c, flat=True)
def boards(F, L, y0, y1, c, gap=.22, dark=.8, a=0., k=.012):
    """가로로 붙인 널이나 판. 멀리서는 줄을 드문드문 둔다"""
    F.rect(a, L, y0, y1, S, P_(c), k, step=3); g = gap if F.s.fine else gap * 5; [F.rect(a, L, y, y + .025, S, P_(c, dark), k + .012, flat=True) for y in [y0 + g * i for i in range(1, int((y1 - y0) / g) + 1)]]
def corr(F, L, y0, y1, c, gap=.34, dark=.82, a=0., k=.012):
    """세로 골판 벽"""
    F.rect(a, L, y0, y1, S, P_(c), k, step=3); n = max(2, round((L - a) / (gap if F.s.fine else gap * 6))); [F.rect(x, x + .06, y0, y1, S, P_(c, dark), k + .012, flat=True) for x in [a + (L - a) * i / n for i in range(1, n)]]
def pitch(s, x0, x1, d0, d1, y, rh, c, side, o=.4, t=.12, ax='d', gap=.45, seam=None):
    """두께 있는 맞배지붕. ax 는 용마루 방향"""
    q = (lambda x, h, d: (x, h, d)) if ax == 'd' else (lambda x, h, d: (d, h, x))
    a0, a1, b0, b1 = (x0, x1, d0, d1) if ax == 'd' else (d0, d1, x0, x1); m = (a0 + a1) / 2; g = rh / (m - a0); e = y - g * o + t
    for k, u in ((-1, a0 - o), (1, a1 + o)): P = [q(u, e, b0 - o), q(u, e, b1 + o), q(m, y + rh + t, b1 + o), q(m, y + rh + t, b0 - o)]; lid(s, *P, t, c, side); gap and seams(s, *P, gap, seam or side)
def flank(s, x0, x1, d0, d1, y, rh, c, ax='d', mat=S):
    """맞배지붕 밑의 세모 벽"""
    m = (x0 + x1) / 2 if ax == 'd' else (d0 + d1) / 2
    for v, n in ((d0, -1), (d1, 1)) if ax == 'd' else ((x0, -1), (x1, 1)): tri(s, [(x0, y, v), (x1, y, v), (m, y + rh, v)] if ax == 'd' else [(v, y, d0), (v, y, d1), (v, y + rh, m)], (0, 0, n) if ax == 'd' else (n, 0, 0), c, mat)
def door(F, a, y, c='#5c6166', w=.95, h=2.1): F.slab(a - .08, a + w + .08, y, y + h + .08, 0, .05, S, M('#d9d8d2')); F.slab(a, a + w, y, y + h, .05, .08, S, M(c)); F.rect(a + w - .16, a + w - .1, y + .95, y + 1.05, S, M('#c9c9c4'), .1, flat=True)
def rail(s, P, y, h, c, gap=.14, top=.05):
    for a, b in zip(P, P[1:]):
        l = math.dist(a, b); n = max(1, round(l / (gap if s.fine else 1.4))); s.bar((a[0], y + h, a[1]), (b[0], y + h, b[1]), top, top, S, M(c)); s.bar((a[0], y + .1, a[1]), (b[0], y + .1, b[1]), .03, .03, S, M(c)); [s.bar((a[0] + (b[0] - a[0]) * i / n, y, a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * i / n, y + h, a[1] + (b[1] - a[1]) * i / n), .025, .025, S, M(c)) for i in range(n + 1)]
def baluster(F, a, b, y, h, c):
    """난간벽에 낸 구멍과 배흘림 기둥"""
    F.rect(a, b, y, y + h, S, M('#4b4a47'), .012, flat=True); n = max(3, round((b - a) / .22)); [F.slab(x - .05, x + .05, y, y + h, 0, .04, S, M(c), skip='tb') for x in [a + (b - a) * (i + .5) / n for i in range(n)]]
def white342(fine):
    """71km 다리 건너 길가의 길고 낮은 흰 집. 회색 기와 맞배지붕, 길 쪽(북쪽)에 창 여섯과 흰 문"""
    s = Shell(fine); w, l, y, h = 23., 7.6, .4, 3.; x, d = w / 2, l / 2; f = block(s, -x, x, -d, d, y - 1., h, S, P_('#c9ccd0')); flank(s, -x, x, -d, d, h, 1.35, P_('#c9ccd0'), 'x'); R.gable(s, -d - .6, 0, d + .6, -x - .5, x + .5, h - .12, h + 1.5, '#84898f', 'giwa', ax='x', near=True)
    N = out(f['n'], .02); [slider(N, a, a + b, y + .95 + z, y + 2.05, '#b9bcbb', n) for a, b, z, n in ((2.1, 1., .1, 2), (4.1, 1., .1, 2), (6.6, .95, .1, 2), (8.2, .95, .1, 2), (10.9, 1.25, 0, 2), (13.6, 1.5, 0, 1))]; door(N, 16.3, y, '#c4c6c6'); s.box((-x - .02, y - 1., -d - .02), (x + .02, y + .18, d + .02), 'concrete', P_('#a5a39d'), skip='tb', step=5)
    s.box((-x - .55, h - .2, d + .5), (x + .5, h - .06, d + .62), S, M('#c2c4c3'), step=5); [slider(out(f[q], .02), a, a + 1.2, y + .95, y + 2.05, '#b9bcbb') for q, a in (('e', 3.), ('s', 3.), ('s', 9.), ('s', 15.))]; return even(s)
def tuple_dark(c, k=.8): return '#' + ''.join(f'{int(int(c[i:i + 2], 16) * k):02x}' for i in (1, 3, 5))
def grey71090(fine):
    """71.08~71.10km 붉은 기와집 뒤의 회색 벽돌집. 서쪽은 두 층, 동쪽은 세 층이고 낮은 짙은 지붕을 얹었다. 바닥꼴은 참고 자료, 층수와 벽은 2024-09 참고 자료, 길에서 안 보이는 남쪽 창은 어림"""
    s = Shell(fine); y0, C, T = 2., '#8a8b8b', '#47494c'
    def part(x0, x1, d0, d1, h, rh, w):
        t = y0 + h; f = block(s, x0, x1, d0, d1, y0 - 1.2, t, S, P_(C)); X, D = x1 - x0, d1 - d0
        for k, l in (('n', X), ('s', X), ('e', D), ('w', D)): brick(f[k], 0, l, y0, t, C, .01, .8); f[k].slab(-.04, l + .04, y0 - 1.2, y0 + .1, 0, .05, 'concrete', P_('#a3a19c')); f[k].slab(-.05, l + .05, t - .3, t, 0, .1, S, M('#33353a'))
        flank(s, x0, x1, d0, d1, t, rh, P_(C), 'x'); pitch(s, x0, x1, d0, d1, t, rh, T, '#33353a', .45, ax='x', gap=.4, seam='#3b3d40')
        for k, a, b, y in w: g = out(f[k], .02); g.slab(a - .09, b + .09, y0 + y - .09, y0 + y + 1.19, 0, .05, S, M('#e2e2de')); g.glaze(a, b, y0 + y, y0 + y + 1.1, 2, [1], '#33353a', '#4f6f8c')
        return f
    part(-13.6, -.5, -2.7, 6.3, 5.9, .9, [('n', 1.5, 2.9, .9), ('n', 6., 7.4, .9), ('n', 1.5, 2.9, 3.8), ('n', 5.2, 6.6, 3.8), ('n', 9.2, 10.6, 3.8), ('w', 1.6, 3., 3.8), ('w', 5.8, 7.2, 3.8), ('s', 3., 5., 1.), ('s', 8., 10., 3.8)])
    b = part(-.5, 14.5, -7.9, 5.1, 8.8, 1.1, [('n', 1.6, 3., 6.6), ('n', 6., 7.4, 6.6), ('n', 11., 12.4, 6.6), ('n', 6., 7.4, 3.8), ('n', 11., 12.4, 3.8), ('n', 11., 12.4, .9), ('w', 2., 3.4, 6.8), ('e', 3., 4.6, 3.8), ('e', 8., 9.6, 6.6), ('s', 3., 5., 3.8), ('s', 9., 11., 6.6)])
    s.bar((.2, y0, 5.25), (.2, y0 + 8.6, 5.25), .1, .1, S, M('#e4e4e0')); return s
def brick71095(fine):
    """71.095km 짙은 갈색 기와 벽돌집. 집 전체를 덮는 큰 박공 앞 오른쪽(북서쪽)에 낮은 박공 덩이가 나오고, 왼쪽은 벽돌 기둥이 받친 현관과 화분 놓인 턱. 왼쪽에 초록 둥근 차양"""
    s = Shell(fine); y, C, T = .65, '#a27e66', '#6a3c30'
    def body(x0, x1, d0, d1, h, rh, r1=None, o=.55):
        f = block(s, x0, x1, d0, d1, y - .9, y + h, S, P_(C)); m = (x0 + x1) / 2; r1 = r1 or d1
        for k, l in (('n', x1 - x0), ('s', x1 - x0), ('e', d1 - d0), ('w', d1 - d0)): brick(f[k], 0, l, y + .4, y + h, C, .01, .8); f[k].slab(-.04, l + .04, y - .9, y + .4, 0, .05, 'concrete', P_('#b3b0a8'))
        g = rh / (m - x0); e = y + h - g * o
        for v, n in ((d0, -1), (r1, 1)):
            brickgable(s, [(x0, y + h, v), (x1, y + h, v), (m, y + h + rh, v)], (0, 0, n), C)
            for a in (x0 - o, x1 + o): s.bar((a, e - .06, v + n * .5), (m, y + h + rh - .06, v + n * .5), .07, .24, S, M('#dedcd5')); s.bar((a, e - .2, v + n * .46), (m, y + h + rh - .2, v + n * .46), .05, .1, S, M('#c3c0b8'))
        [s.box((a - .05, e - .2, d0 - .5), (a + .05, e, r1 + .5), S, M('#dedcd5'), step=4) for a in (x0 - o, x1 + o)]; R.gable(s, x0 - o, m, x1 + o, d0 - .55, r1 + .55, e + .02, y + h + rh + .08, T, 'giwa', near=True, end=True); return f
    # x 는 동, d 는 북. 길은 북쪽
    b = body(-6., 6., -8., 3.6, 3.3, 2.1, 5.6); a = body(-6., -1.3, 3.6, 7.8, 3.05, 1.2); N, B = a['n'], b['n']
    N.glaze(1.55, 3.15, y + 1.05, y + 2.5, 2, [1], '#dcddd9', '#41585a'); N.slab(1.45, 3.25, y + .92, y + 1.05, 0, .12, S, M('#c5c1b6'))
    f = block(s, -1.3, .6, 3.6, 5.5, y - .5, y + 3.3, S, P_(C)); [brick(f[k], 0, 1.9, y, y + 3.3, C, .01, .8) for k in 'ne']; out(f['n'], .02).glaze(.45, 1.35, y + .95, y + 2.45, 1, [1], '#8f9690', '#3f6660'); s.quad([(-1.3, y + 3.28, 3.6), (6., y + 3.28, 3.6), (6., y + 3.28, 5.7), (-1.3, y + 3.28, 5.7)], (0, -1, 0), S, M('#8d8478'), step=3)
    door(out(B, .02), 3.5, y + .1, '#6b4a38'); out(B, .02).glaze(1.4, 2.8, y + .9, y + 2.4, 2, [1], '#8f9690', '#3f6660'); [post(s, x, 5.3, y, y + 3.3, .42, C) for x in (2.7, 5.7)]
    s.box((-1.3, y - .9, 3.6), (6., y + .1, 6.6), 'concrete', P_('#aaa69c'), step=3); s.box((-1.2, y - .9, 6.6), (5.4, y + .35, 7.), S, P_('#c9c6bd'), step=3); [slider(out(F, .02), p, p + 1.5, y + 1., y + 2.3, '#dcddd9') for F, p in ((b['w'], 2.), (b['w'], 7.), (b['e'], 2.), (b['e'], 7.), (b['s'], 2.), (b['s'], 8.))]
    if s.fine: [s.box((x, y + .35, 6.68), (x + .28, y + .65, 6.93), S, M(c), step=9) for x, c in ((.2, '#a9998a'), (.7, '#d2cfc6'), (1.2, '#8f6a55'), (1.7, '#bdb8ac'), (3.4, '#a9998a'), (4., '#c9c5ba'))]
    n = 8 if s.fine else 4; q = [(5.4 + 2.6 * (1 - math.cos(math.pi * i / n)) , y + 2.35 + .55 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for (u, p), (v, z) in zip(q, q[1:]): [s.quad([(u, p + k, 3.), (v, z + k, 3.), (v, z + k, 8.6), (u, p + k, 8.6)], (-(z - p) * m, (v - u) * m, 0), S, M(c), flat=True) for k, m, c in ((.0, 1, '#2f7a68'), (-.03, -1, '#4b8a7c'))]
    [post(s, x, d, -.6, y + 2.35, .07, '#c5c8c6') for x in (5.6, 10.4) for d in (3.3, 8.3)]; return s
def black71145(fine):
    """71.14km 자갈 마당을 앞에 둔 짙은 회색 단층. 윗벽은 넓은 빈 판, 아래에 흰 틀 창 셋과 큰 유리"""
    s = Shell(fine); K = '#3f4447'; y, h = .1, 4.75; f = block(s, -6, 6, -5, 5, y - .8, h, S, P_(K), '#46423f'); [corr(f[k], l, y + .1, h, K, .5, .9) for k, l in (('n', 12.), ('s', 12.), ('e', 10.), ('w', 10.))]; [f[k].slab(-.05, l + .05, h - .06, h + .1, -.2, .07, S, M('#2f3335')) for k, l in (('n', 12.), ('s', 12.), ('e', 10.), ('w', 10.))]
    N = out(f['n'], .03); N.slab(0, 12, 2.72, 2.82, 0, .05, S, M('#2d3133')); slider(N, .7, 2.3, .95, 2.5, '#e3e4e0', 2); N.glaze(2.9, 6.1, .5, 2.55, 3, [1], '#e3e4e0', '#3b484d'); N.glaze(6.5, 8.9, .5, 2.55, 2, [1], '#e3e4e0', '#3b484d'); slider(N, 9.4, 11.5, .95, 2.5, '#e3e4e0', 3); s.box((-5.6, y - .1, 5.05), (-4.8, y + .75, 5.4), S, M('#c9cbc8')); slider(out(f['w'], .03), 3., 4.6, 1., 2.4, '#e3e4e0'); door(out(f['e'], .03), 6.5, y); return s
def cafe71165(fine):
    """71.165km 너른 자갈 마당 뒤의 검은 이층 건물. 아래층은 짙은 유리, 그 위 콘크리트 띠와 난간을 두른 트인 이층, 얇고 넓은 모임지붕"""
    s = Shell(fine); K = '#2c2f31'; y, X, D = .2, 5.6, 8.6; f = block(s, -X, X, -D, D, y - .8, 3.4, S, P_('#34383a')); fr = '#1f2224'
    for k, l in (('w', 2 * D), ('n', 2 * X), ('s', 2 * X), ('e', 2 * D)): f[k].glaze(.35, l - .35, y + .25, 3.05, max(3, round(l / 1.9)), [2.2, .7], fr, '#2b373c', '#33424a', deep=.1); f[k].slab(-.02, l + .02, y - .8, y + .25, 0, .06, 'concrete', P_('#6f6c67'))
    s.box((-X - 1.3, 3.35, -D - 1.), (X + 1., 3.95, D + 1.), 'concrete', P_('#9a968e'), step=3); rail(s, [(X + .9, -D - .9), (-X - 1.2, -D - .9), (-X - 1.2, D + .9), (X + .9, D + .9)], 3.95, 1., '#3a3e40')
    # 이층: 안쪽에 물린 유리 방과 둘레 기둥
    g = block(s, -X + 2.6, X - .3, -D + 1.2, D - 1.2, 3.95, 6.25, S, P_('#3a3f42')); [g[k].glaze(.4, l - .4, 4.2, 6., max(3, round(l / 1.7)), [1], fr, '#34434a', deep=.08) for k, l in (('w', 2 * D - 2.4), ('n', 2 * X - 2.9), ('s', 2 * X - 2.9))]
    for d in [-D - .7 + (2 * D + 1.4) * i / 5 for i in range(6)]: post(s, -X - 1., d, 3.95, 6.4, .14, K)
    [post(s, x, d, 3.95, 6.4, .14, K) for x in (-1.5, 2.2, X + .6) for d in (-D - .7, D + .7)]; o, e, t = 1.3, 6.35, 8.15; x0, x1, d0, d1 = -X - 1.2 - .3, X + o - .4, -D - o, D + o; m = (x0 + x1) / 2; r = (x1 - x0) / 2; c = '#565e61'
    lid(s, (x0, e, d1), (x0, e, d0), (m, t, d0 + r), (m, t, d1 - r), .16, c, '#24282a', '#5b4b3d'); lid(s, (x1, e, d0), (x1, e, d1), (m, t, d1 - r), (m, t, d0 + r), .16, c, '#24282a', '#5b4b3d'); [lid(s, (a, e, d), (b, e, d), (m, t, q), (m, t, q), .16, c, '#24282a', '#5b4b3d') for a, b, d, q in ((x0, x1, d0, d0 + r), (x1, x0, d1, d1 - r))]
    lid(s, (x0 - .2, 5.95, d0 + 6.), (x0 - .2, 5.95, d0 - .4), (x0 + 4.4, 6.3, d0 - .4), (x0 + 4.4, 6.3, d0 + 6.), .08, '#d6d5cf', '#a9a9a4'); s.box((-X - 3., y - .7, -D + 2.), (-X, y + .3, D - 1.), S, M('#6b4a3a'), step=3); [s.bar((X + .7, y + 3.3 * i / 12, D - 4.8 + .34 * i), (X + 1.9, y + 3.3 * i / 12, D - 4.8 + .34 * i), .3, .05, S, M('#4a4e50')) for i in range(13)]; return s
def deck343(fine):
    """71.205km 길가의 작은 흰 집. 오른쪽(남서쪽) 덩이는 높고 지붕이 오른쪽으로 들리며 현관 앞이 트였고, 왼쪽은 낮은 지붕. 앞에 짙은 갈색 마루"""
    s = Shell(fine); W, K = P_('#e4e3de'), '#33373a'; y = .25; f = block(s, -3.8, -.6, -2.5, 3.5, y - .7, 3.8, S, W); g = block(s, -.6, 3.8, -1.95, 3.5, y - .7, 4.45, S, W); G = '#6b7073'
    lid(s, (-4.3, 3.75, -3.), (-.55, 3.75, -3.), (-.55, 4.75, .3), (-4.3, 4.75, .3), .22, G, '#e3e3df'); lid(s, (-.55, 3.75, 4.), (-4.3, 3.75, 4.), (-4.3, 4.75, .3), (-.55, 4.75, .3), .22, G, '#e3e3df'); s.box((-4.36, 3.72, -3.1), (-.6, 3.84, -2.98), S, M('#2b2f31'), step=4); tri(s, [(-3.8, 3.7, -2.5), (-3.8, 3.7, 3.5), (-3.8, 4.55, .3)], (-1, 0, 0), W)
    # 현관 위로 나온 높은 앞벽: 벽 기둥 둘과 인방
    D, H0 = -3.7, 2.95; s.box((-.6, y - .7, D), (-.25, 4.45, -1.95), S, W, step=3); s.box((3.4, y - .7, D), (3.8, 4.45, D + .5), S, W, step=3); s.box((-.25, H0, D), (3.8, 4.45, -1.95), S, W, step=3); s.box((-.2, H0 - .03, D + .02), (3.4, H0, -1.95), S, M('#9a7a5a')); u = lambda x: 4.55 + (x + .6) * .1
    s.quad([(-.6, 4.4, D), (3.8, 4.4, D), (3.8, u(3.8), D), (-.6, u(-.6), D)], (0, 0, -1), S, W, flat=True); s.quad([(3.8, 4.4, D), (3.8, 4.4, 3.5), (3.8, u(3.8), 3.5), (3.8, u(3.8), D)], (1, 0, 0), S, W, flat=True); s.quad([(-.6, 4.4, 3.5), (3.8, 4.4, 3.5), (3.8, u(3.8), 3.5), (-.6, u(-.6), 3.5)], (0, 0, 1), S, W, flat=True); s.quad([(-.6, 3.7, D), (-.6, 3.7, 3.5), (-.6, u(-.6), 3.5), (-.6, u(-.6), D)], (-1, 0, 0), S, W, flat=True)
    q = [(-1.05, 4.74, -4.35), (4.6, 5.3, -4.35), (4.6, 5.3, 4.), (-1.05, 4.74, 4.)]; lid(s, *q, .22, G, '#e3e3df', '#8a6a4c'); [s.bar(q[i], q[(i + 1) % 4], .1, .12, S, M('#2b2f31')) for i in range(4)]
    F = H.Face(s, (-.6, 0, D - .01), (1, 0), (0, -1)); F.glaze(2.15, 3.35, 3.75, 4.3, 1, [1], K, '#4b5d68'); B = out(g['s'], .01); door(B, .75, y, '#5f666b', 1., 2.15); B.glaze(2.35, 3.05, y + 1.25, y + 1.95, 1, [1], K, '#3f4c54'); A = out(f['s'], .01); A.rect(.02, 1.2, y + .95, y + 1.85, S, M('#4d5255'), .01, flat=True); s.fine and [A.rect(.02, 1.2, y + .95 + .1 * i, y + .97 + .1 * i, S, M('#3b3f42'), .015, flat=True) for i in range(1, 9)]; A.glaze(1.2, 1.85, y + .95, y + 1.85, 1, [1], K, '#3f4c54')
    s.box((-4.2, y - .7, -4.7), (4.5, y, -1.9), S, M('#4b3129'), step=2); s.fine and [s.bar((-4.2, y + .005, d), (4.5, y + .005, d), .015, .012, S, M('#33211c')) for d in [-4.55 + .16 * i for i in range(18)]]; s.box((.4, y - .7, -5.1), (4.2, y - .13, -4.7), S, M('#4b3129'), step=3); [slider(out(g['e'], .01), a, a + 1.1, y + 1., y + 2., K) for a in (1.2, 3.4)]; slider(out(f['w'], .01), 2.4, 3.6, y + 1., y + 2., K); slider(out(g['n'], .01), 1.4, 2.9, y + .9, y + 2.1, K); return s
def mill71410(fine):
    """71.41km 회색 골판 정미소. 서쪽 박공이 길 쪽을 보고 그 아래 큰 미닫이문, 북쪽 벽 처마 밑에 작은 창 넷. 북쪽 앞은 낡은 흰 콘크리트 창고와 노란 둥근 뚜껑, 굴뚝, 물통"""
    s = Shell(fine); C = '#c3c9cc'; y, h = .2, 6.8; f = block(s, -7.25, 7.25, -14, 14, y - .9, h, S, P_(C)); flank(s, -7.25, 7.25, -14, 14, h, 1.75, P_(C)); [corr(f[k], l, y + .3, h, C, .5, .7) for k, l in (('s', 14.5), ('n', 14.5), ('e', 28.), ('w', 28.))]; pitch(s, -7.25, 7.25, -14, 14, h, 1.75, '#8d9092', '#b9bdbd', .25, ax='d', gap=.6)
    # d 는 동남동, x 는 남남서. 박공 s 가 서쪽을 본다
    A = out(f['s'], .02); [A.slab(a, b, y, 4.7, 0, .09, S, P_('#aab0b3')) for a, b in ((.25, 7.2), (7.3, 14.25))]; [A.slab(a, b, y + v, y + v + .04, .07, .09, S, M('#767c7e')) for a, b in ((.25, 7.2), (7.3, 14.25)) for v in (1.5, 3.)]; A.slab(.1, 14.4, 4.7, 4.88, 0, .16, S, M('#7b8183'))
    N = out(f['w'], .02); [N.slab(a - .06, a + 1.36, 5.05, 6.2, 0, .05, S, M('#8b9193')) or N.rect(a, a + 1.3, 5.1, 6.15, S, M('#59676c'), .06, flat=True) for a in (13., 16.6, 20.2, 23.8)]; [f[k].slab(-.04, l + .04, y - .9, y + .35, 0, .08, 'concrete', P_('#8b8881')) for k, l in (('s', 14.5), ('w', 28.), ('e', 28.))]
    # 콘크리트 창고(길 쪽 북쪽)
    b = block(s, -12.4, -7.3, 3.5, 12.5, y - .9, 4.3, S, P_('#d3d1ca'), '#a5a39c'); b['w'].glaze(5.4, 6.6, 1.7, 2.5, 2, [1], '#7f8382', '#3e474a'); door(b['s'], 2.8, y, '#7a6a58'); s.box((-12.55, 4.2, 3.35), (-7.3, 4.4, 12.6), 'concrete', P_('#b5b3ac'), step=4)
    n = 10 if s.fine else 6
    def drum(x, d, r, y0, y1, c, dome=None):
        for i in range(n): a, e = [2 * math.pi * k / n for k in (i, i + 1)]; m = (a + e) / 2; p = lambda t, q, R=r: (x + R * math.cos(t), q, d + R * math.sin(t)); s.quad([p(a, y0), p(e, y0), p(e, y1), p(a, y1)], (math.cos(m), 0, math.sin(m)), S, P_(c), flat=True); [s.quad([p(a, y1 + r * .8 * math.sin(u), r * math.cos(u)), p(e, y1 + r * .8 * math.sin(u), r * math.cos(u)), p(e, y1 + r * .8 * math.sin(v), r * math.cos(v)), p(a, y1 + r * .8 * math.sin(v), r * math.cos(v))], (math.cos(m) * math.cos(u), math.sin((u + v) / 2) + .1, math.sin(m) * math.cos(u)), S, P_(dome), flat=True) for u, v in ((0, .6), (.6, 1.15), (1.15, 1.57))] if dome else s.quad([p(a, y1), p(e, y1), (x, y1, d), (x, y1, d)], (0, 1, 0), S, P_(c), flat=True)
    drum(-10.2, 10., 1.25, 4.3, 4.8, '#c99a2e', '#d6a22c'); drum(-9.4, -.6, 1.45, y + .5, 3.6, '#cfcabb'); s.box((-12.2, y - .9, -3.4), (-7.3, y + .5, 3.3), 'concrete', P_('#8f8c84'), step=3); [s.bar((-9.4, y + .5 + v, -.6 - 1.47), (-9.4 + .01, y + .54 + v, -.6 - 1.47), .02, .02, S, M('#8f8a7c')) for v in (.8, 1.6)]
    for x, d, t in ((-8.6, 6.4, 6.4), (-11.2, 5.2, 5.7)): s.bar((x, 4.2, d), (x, t, d), .22, .22, S, M('#6c7072')); s.box((x - .24, t, d - .24), (x + .24, t + .14, d + .24), S, M('#4e5254'))
    return even(s)
def mill71430(fine):
    """71.44km 옆 공장. 밝은 회색 지붕에 환기통 셋, 길 쪽 벽에 위아래로 긴 띠창"""
    s = Shell(fine); C = '#d3d9db'; y, h = .2, 6.3; f = block(s, -8.5, 8.5, -14, 14, y - .9, h, S, P_(C)); flank(s, -8.5, 8.5, -14, 14, h, 1.5, P_(C)); [f[k].rect(0, l, y + .3, h, S, P_(C), .012, step=3) for k, l in (('s', 17.), ('n', 17.), ('e', 28.), ('w', 28.))]; pitch(s, -8.5, 8.5, -14, 14, h, 1.5, '#a7adae', '#7f9aa6', .3, ax='d', gap=.7)
    for k, l in (('w', 28.), ('n', 17.)): G = out(f[k], .02); [G.glaze(a, a + 4., v, v + 1.15, 4, [1], '#6d7375', '#34414a') for a in ([2., 8.4, 14.8, 21.2] if l > 20 else [1.8, 11.2]) for v in (1.5, 4.4)]; s.fine and [G.slab(x, x + .03, y + .3, h, 0, .012, S, M('#9aa0a2')) for x in [1.2 * i for i in range(1, int(l / 1.2) + 1)]]
    out(f['n'], .02).slab(6.4, 10.6, y, 4., 0, .07, S, M('#8b9294')); [f[k].slab(-.04, l + .04, y - .9, y + .35, 0, .08, 'concrete', P_('#8b8881')) for k, l in (('w', 28.), ('n', 17.), ('s', 17.), ('e', 28.))]; [s.box((-1. , h + 1.3, d - .5), (0., h + 2.2, d + .5), S, M('#d3d6d5')) for d in (-9., -5., 3.5)]; return s
def longhall(s, w, l, h, rh, y, m, C='#c5cccf', bays=5.):
    """긴 공장: 옅은 회색 판벽, 처마 밑 띠창, 밝은 지붕. m 은 용마루의 d"""
    x, d = w / 2, l / 2; f = block(s, -x, x, -d, d, y - .8, h, S, P_(C)); T = '#b7bdbd'; o = .4
    for k, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        F = f[k]; F.rect(0, L, y + .4, h, S, P_(C), .012, step=6); F.slab(-.04, L + .04, y - .8, y + .4, 0, .07, 'concrete', P_('#8b8881')); n = max(2, round(L / bays)); G = out(F, .02); [G.rect(L * (j + .18) / n, L * (j + .82) / n, h - 1.9, h - .9, S, M('#4a5960'), .02, flat=True) for j in range(n)]; [G.slab(L * j / n - .05, L * j / n + .05, y + .4, h, 0, .03, S, M('#949a9c')) for j in range(n + 1)] if s.fine else None
    for q, e in ((-1, -d - o), (1, d + o)): P = [(-x - o, h, e), (x + o, h, e), (x + o, h + rh, m), (-x - o, h + rh, m)]; lid(s, *P, .14, T, '#d5d8d8'); seams(s, *P, 2.4, '#a3aaaa')
    [tri(s, [(v, h, -d), (v, h, d), (v, h + rh, m)], (n, 0, 0), P_(C)) for v, n in ((-x, -1), (x, 1))]; return f, lambda v: h + .14 + rh * (1 - abs(v - m) / ((d + o) - m if v > m else m + d + o))
def factory71630(fine):
    """71.56~71.70km 길 오른쪽의 긴 공장. 밝은 회색 지붕에 태양광 판이 길 방향으로 여러 줄, 용마루에 둥근 환기통. 벽 높이는 어림"""
    s = Shell(fine); f, Y = longhall(s, 141., 36., 7., 2.2, .1, -1.5, bays=6.)
    for v in (15.2, 10.2, 4.8, -4., -7.4, -10.8, -14.2): sun(s, -69., 67., v - .95, v + .95, Y(v - .95) + .08, Y(v + .95) + .08) if not s.fine else [sun(s, -69. + 17.1 * j, -69. + 17.1 * j + 16.6, v - .95, v + .95, Y(v - .95) + .08, Y(v + .95) + .08) for j in range(8)]
    for x in (-38., -31., -24.5, -17.6, -3.7, 3.2, 10., 17., 24., 28., 34.5, 41., 45., 52., 59., 66.): s.box((x - .5, 9.2, -2.), (x + .5, 10., -1.), S, M('#d9dcda'))
    [out(f['n'], .02).slab(a, a + 4.6, .1, 4.4, 0, .07, S, M('#8f9698')) for a in (30., 84., 118.)]; [out(f['w'], .02).slab(a, a + 5., .1, 4.6, 0, .07, S, M('#8f9698')) for a in (6., 20.)]; return s
def factory71660(fine):
    """긴 공장 남쪽에 붙은 같은 지붕의 짧은 동"""
    s = Shell(fine); f, Y = longhall(s, 42.5, 29.5, 6.6, 1.9, .1, 1.5); [sun(s, -20., 19., v - .95, v + .95, Y(v - .95) + .08, Y(v + .95) + .08) for v in (11.4, 6.4, -1.6, -4.8, -8., -11.2)]; [s.box((x - .5, 8.3, 1.), (x + .5, 9.1, 2.), S, M('#d9dcda')) for x in (-14., 13.)]; [out(f['s'], .02).slab(a, a + 4.4, .1, 4.2, 0, .07, S, M('#8f9698')) for a in (6., 18., 30.)]; return s
def cafe72775(fine):
    """72.775km 검은 상자 이층. 넓은 아래층은 처마띠 밑으로 큰 유리 셋, 그 지붕을 난간 두른 마당으로 쓰고, 물린 이층도 검은 골판"""
    s = Shell(fine); K = '#2f3335'; y = .1; f = block(s, -9.5, 9.5, -5.5, 5.5, y - .8, 3.9, S, P_(K), '#8a8d8c'); [corr(f[k], l, y + .1, 3.9, K, .4, .88) for k, l in (('n', 19.), ('s', 19.), ('e', 11.), ('w', 11.))]; s.box((-9.9, 3.1, 5.4), (9.9, 4.05, 6.3), S, M('#26292b'), step=3)
    N = out(f['n'], .03); [N.glaze(a, b, y + .15, 2.95, n, [2.1, .6], '#17191b', '#3a464c', '#46555c', deep=.1) for a, b, n in ((1., 6., 4), (6.8, 12.2, 4), (13., 18., 4))]; s.box((-9.5, y - .7, 5.5), (9.5, y + .22, 7.), S, M('#5b4132'), step=3); rail(s, [(9.6, -5.2), (9.6, 6.), (-9.6, 6.), (-9.6, -5.2)], 4.05, 1.05, '#4a4e50')
    g = block(s, -7.4, 7.4, -5.4, 1.2, 3.9, 7.5, S, P_(K)); [corr(g[k], l, 3.95, 7.5, K, .3, .84) for k, l in (('n', 14.8), ('s', 14.8), ('e', 6.6), ('w', 6.6))]; G = out(g['n'], .03); G.rect(2., 12.6, 4., 6.6, S, M('#1d2022'), .0, step=3); G.glaze(2.6, 12., 4.05, 6.3, 6, [1], '#17191b', '#3f4d54'); lid(s, (7.6, 7.35, 1.4), (-7.6, 7.35, 1.4), (-7.6, 7.65, -5.6), (7.6, 7.65, -5.6), .12, '#a7b0b0', '#26292b'); s.box((-4.6, 6.5, 1.2), (4.8, 6.65, 3.4), S, M('#3a3e40'), step=4)
    [out(f[k], .03).glaze(a, a + 1.8, 1.1, 2.6, 2, [1], '#17191b', '#3f4d54') for k, a in (('w', 2.), ('w', 6.5), ('e', 2.), ('e', 6.5), ('s', 4.), ('s', 12.))]; return s
def shelter72860(fine):
    """72.86km 강 쪽의 긴 마을 쉼터. 붉은 갈색 맞배지붕, 둥근 갈색 기둥, 처마 밑 빗살, 넓은 마루"""
    s = Shell(fine); C, T = '#5b3a2c', '#7a4438'; X = [-4.9 + 9.8 * i / 4 for i in range(5)]; [post(s, x, d, -.6, 2.75, .24, C) for x in X for d in (-2.4, 2.4)]; s.box((-5.1, .3, -2.1), (5.1, .5, 2.1), S, M('#6b4434'), step=2); s.box((-5.1, .12, -2.15), (5.1, .3, 2.15), S, M('#44291f'), skip='tb', step=4); [post(s, x, d, -.5, .3, .16, C) for x in X for d in (-1.8, 1.8)]
    if s.fine: [s.bar((x, .505, -2.1), (x, .505, 2.1), .012, .01, S, M('#432a20')) for x in [-5. + .17 * i for i in range(60)]]
    for d in (-2.4, 2.4):
        s.bar((-5.1, 2.7, d), (5.1, 2.7, d), .16, .2, S, M(C)); s.bar((-5., 2.3, d), (5., 2.3, d), .08, .08, S, M(C))
        if s.fine: [(s.bar((x, 2.32, d), (x + .34, 2.66, d), .025, .025, S, M('#6d4a39')), s.bar((x + .34, 2.32, d), (x, 2.66, d), .025, .025, S, M('#6d4a39'))) for x in [-4.9 + .327 * i for i in range(30)]]
        else: s.box((-4.9, 2.34, d - .02), (4.9, 2.6, d + .02), S, M('#6d4a39'))
    [s.bar((x, 2.75, -2.4), (x, 2.75, 2.4), .14, .16, S, M(C)) for x in X]; e, t = 2.55, 4.5
    for q in (-1, 1): P = [(-5.75, e, 3.4 * q), (5.75, e, 3.4 * q), (5.5, t, 0), (-5.5, t, 0)]; lid(s, *P, .12, T, '#4b2f27', '#6b4a3a'); s.fine and [s.bar(*[(x, e + (t - e) * k + .015, 3.4 * q * (1 - k)) for x in (-5.7, 5.7)], .03, .02, S, M('#633429')) for k in [i / 11 for i in range(1, 11)]]
    [tri(s, [(x, 2.75, -2.6), (x, 2.75, 2.6), (x, 4.25, 0)], (n, 0, 0), M('#6b4a3a')) for x, n in ((-5.2, -1), (5.2, 1))]; [s.bar((x, t - .1, 0), (x, t + .55, 0), .07, .07, S, M('#4b2f27')) for x in (-5.5, 5.5)]; s.bar((-5.55, t + .05, 0), (5.55, t + .05, 0), .2, .12, S, M('#66372d')); return s
def black72965(fine):
    """72.965km 검은 골판 이층 가게. 이층 앞에 넓은 창과 발코니, 얇은 낮은 지붕이 사방으로 나왔고 왼쪽 끝에 바깥 계단"""
    s = Shell(fine); K = '#34383a'; y, X, D = .3, 7.6, 4.6; f = block(s, -X, X, -D, D, y - .9, 7.1, S, P_(K)); [corr(f[k], l, y + .1, 7.1, K, .32, .84) for k, l in (('n', 2 * X), ('s', 2 * X), ('e', 2 * D), ('w', 2 * D))]
    N, W = out(f['n'], .03), out(f['w'], .03); N.glaze(4.2, 9.4, y + .1, 2.7, 4, [1], '#1d2022', '#34414a'); N.glaze(10.4, 14.4, y + .1, 2.7, 3, [1], '#1d2022', '#34414a'); N.glaze(7.2, 14.8, 4.35, 6.4, 5, [1], '#1d2022', '#3f5a62', '#4f6d74'); [N.glaze(a, a + .8, 4.9, 5.9, 1, [1], '#c9ccca', '#3f4d54') for a in (3.2, 5.)]; W.glaze(1., 8.2, 4.35, 6.4, 5, [1], '#1d2022', '#3f5a62', '#4f6d74'); W.glaze(1.6, 7.6, y + .1, 2.7, 4, [1], '#1d2022', '#34414a')
    s.box((-X - 1.2, 3.7, -D), (X + .2, 3.95, D + 1.25), S, M('#4a4e50'), step=3); s.box((-X - 1.2, 3.1, D + 1.15), (X * .15, 3.95, D + 1.28), S, M('#8f979b'), step=3); rail(s, [(-X - 1.1, -D), (-X - 1.1, D + 1.15), (X + .1, D + 1.15)], 3.95, 1., '#3a3e40')
    [post(s, x, D + 1.1, y - .8, 3.7, .12, K) for x in (-X - 1., -3., 1.8, X)]; o = 1.; e, t = 7.1, 8.3; x0, x1, d0, d1 = -X - o - .3, X + o, -D - o, D + o + .3; m = (d0 + d1) / 2; r = (d1 - d0) / 2; c, u = '#59646a', '#24282a'
    lid(s, (x1, e, d1), (x0, e, d1), (x0 + r, t, m), (x1 - r, t, m), .18, c, u); lid(s, (x0, e, d0), (x1, e, d0), (x1 - r, t, m), (x0 + r, t, m), .18, c, u); [lid(s, (x, e, a), (x, e, b), (q, t, m), (q, t, m), .18, c, u) for x, a, b, q in ((x0, d1, d0, x0 + r), (x1, d0, d1, x1 - r))]
    n = 14; [s.box((X + .2, y + 3.4 * i / n - .06, D - .2 - .32 * i), (X + 1.5, y + 3.4 * i / n, D + .1 - .32 * i), S, M('#5a5f61')) for i in range(n)]; [s.bar((x, y + .9, D), (x, y + 4.3, D - .32 * n), .05, .05, S, M('#3a3e40')) for x in (X + .25, X + 1.5)]; s.box((X + .2, 3.7, -D), (X + 2.8, 3.9, D - .32 * n), S, M('#4a4e50')); lid(s, (X + 3., 6., -D), (X + 3., 6., D), (X + .1, 6.4, D), (X + .1, 6.4, -D), .06, '#b98d62', '#8a6a4c'); [post(s, X + 2.8, d, y - .8, 6., .1, K) for d in (-D + .2, 0, D - .2)]; return s
def white73020(fine):
    """73.025km 흰 이층집. 난간벽과 흰 기둥살을 두른 이층의 앞은 트인 마루, 뒤는 흰 비늘판 방. 길 쪽 박공에 갈색 널을 댄 큰 맞배지붕"""
    s = Shell(fine); W = '#e0dfdc'; y, X, D, F2, U = -.8, 4.6, 6.3, 2.15, 5.4; f = block(s, -X, X, -D, D, y - .9, F2, S, P_(W)); s.box((-X - .35, F2 - .2, -D - .35), (X + .35, F2 + .05, D + .35), S, P_(W), step=3)
    for k, l in (('n', 2 * X), ('s', 2 * X), ('e', 2 * D), ('w', 2 * D)):
        o = {'n': (X + .35, D + .35, -1, 0, 0, 1), 's': (-X - .35, -D - .35, 1, 0, 0, -1), 'e': (X + .35, -D - .35, 0, 1, 1, 0), 'w': (-X - .35, D + .35, 0, -1, -1, 0)}[k]; G = H.Face(s, (o[0], 0, o[1]), o[2:4], o[4:]); L = l + .7; G.slab(0, L, F2 - .35, F2 + .95, -.16, 0, S, P_(W)); G.slab(-.04, L + .04, F2 + .95, F2 + 1.03, -.2, .05, S, P_('#e6e5e1')); [baluster(G, L * a - .75, L * a + .75, F2 + .28, .5, '#e6e5e1') for a in ((.3, .72) if l > 10 else (.5,))]
        out(f[k], .02).glaze(1.2, 2.7, y + .75, y + 2., 2, [1], '#8b8f90', '#38444a'); out(f[k], .02).glaze(l - 3., l - 1.5, y + .75, y + 2., 2, [1], '#8b8f90', '#38444a')
    r = block(s, -X + .9, .2, -2.4, D - .25, F2, U, S, P_('#dfe1e0')); [boards(r[k], l, F2, U, '#dfe1e0', .24, .86) for k, l in (('n', X - .7), ('s', X - .7), ('e', D + 2.15), ('w', D + 2.15))]; E = out(r['e'], .03); E.glaze(5., 6.2, F2 + .9, F2 + 2., 2, [1], '#7d6a55', '#38444a'); door(E, 2.4, F2 + .05, '#7a5a42')
    [post(s, x, d, F2, U, .16, '#7f8a92') for x in (-X + .1, X - .1) for d in (-D + .2, -1.5, 2.4, D - .2)]; [post(s, x, D - .5, F2, U - .1, .3, '#8a6f4c') for x in (.75, 2.6)]; pitch(s, -X, X, -D, D, U, 2.1, '#5f564f', '#50606c', .8, .1, 'd', .5); C = '#7b5138'
    for d, n in ((D + .1, 1), (-D - .1, -1)): h0 = 5.05; [tri(s, [(-X - .7, h0, d), (X + .7, h0, d), (0, 7.5, d)], (0, 0, q), M(C)) for q in (1, -1)]; s.quad([(-X - .6, h0 - .4, d), (X + .6, h0 - .4, d), (X + .6, h0 + .02, d), (-X - .6, h0 + .02, d)], (0, 0, n), S, M(C), flat=True); s.quad([(-X - .6, h0 - .4, d), (X + .6, h0 - .4, d), (X + .6, h0 + .02, d), (-X - .6, h0 + .02, d)], (0, 0, -n), S, M(C), flat=True); s.fine and [s.bar((x, h0 - .4, d + .02 * n), (x, h0 + 2.4 * (1 - abs(x) / (X + .8)), d + .02 * n), .02, .015, S, M('#5f3d2a')) for x in [-X - .4 + .3 * i for i in range(34)]]
    return s
def orange73095(fine):
    """73.1km 길보다 낮은 마당의 주황 이층집. 옥상 난간벽에 흰 기둥살, 기둥 위에 얹은 하늘빛 골판 지붕, 북동쪽에 곧은 바깥 계단"""
    s = Shell(fine); C = '#d78f22'; y, X, D, F2 = -2.5, 4.2, 3.8, .35; f = block(s, -X, X, -D, D, y - .6, F2, S, P_(C)); s.box((-X - .5, F2 - .25, -D - .5), (X + .5, F2, D + .5), S, P_(C), step=3)
    for k, l in (('n', 2 * X), ('s', 2 * X), ('e', 2 * D), ('w', 2 * D)):
        o = {'n': (X + .5, D + .5, -1, 0, 0, 1), 's': (-X - .5, -D - .5, 1, 0, 0, -1), 'e': (X + .5, -D - .5, 0, 1, 1, 0), 'w': (-X - .5, D + .5, 0, -1, -1, 0)}[k]; G = H.Face(s, (o[0], 0, o[1]), o[2:4], o[4:]); L = l + 1.; G.slab(0, L, F2 - .3, F2 + .95, -.15, 0, S, P_(C)); [baluster(G, L * a - .7, L * a + .7, F2 + .25, .5, '#dcd9cf') for a in (.28, .72)]; q = out(f[k], .02); q.glaze(1.6, 2.9, y + .8, y + 2.1, 2, [1], '#d3d5d2', '#3c474c'); k in 'nw' and q.glaze(5.4, 6.3, y + 1.1, y + 1.8, 1, [1], '#6f5a3c', '#33393b')
    for x in (-X - .2, 0, X + .2): [post(s, x, d, F2, 3.05, .11, '#a8662a') for d in (-D - .2, D + .2)]
    e, t = 3.05, 4.05; P = [(-X - 1., e, -D - 1.), (X + 1., e, -D - 1.), (X + 1., t, 0), (-X - 1., t, 0)]; Q = [(X + 1., e, D + 1.), (-X - 1., e, D + 1.), (-X - 1., t, 0), (X + 1., t, 0)]; [(lid(s, *p, .07, '#a9c3cb', '#8fa5ad', '#8a8f90'), seams(s, *p, .35, '#8fabb5')) for p in (P, Q)]; [s.bar((x, e - .05, -D - .8), (x, e - .05, D + .8), .1, .1, S, M('#a8662a')) for x in (-X - .2, 0, X + .2)]; s.bar((-X - .8, t - .1, 0), (X + .8, t - .1, 0), .1, .1, S, M('#a8662a'))
    s.fine and [s.bar((x, e, 0), (x + 1.05, t - .1, 0), .05, .05, S, M('#a8662a')) for x in (-3.8, -1.4, 1.)]
    n = 13; [s.box((X + .5, y - .5, D - .1 - .3 * i), (X + 1.7, y + 2.8 * (n - i) / n, D + .2 - .3 * i), S, P_(C), step=9) for i in range(n)]; s.quad([(X + 1.72, y + .5, D - .3 * n), (X + 1.72, y + .5, D + .2), (X + 1.72, F2 + 1., D + .2), (X + 1.72, y + .9, D - .3 * n)], (1, 0, 0), S, P_(C), flat=True); return s
def white73720(fine):
    """73.72km 돌 축대 위의 흰 단층집. 앞(동쪽)은 넓은 창 넷과 유리문, 뒤로 살짝 기운 얇은 흰 지붕이 앞으로 길게 나왔다"""
    s = Shell(fine); W = '#e6e4dc'; y, X, D = 1.1, 4.2, 11.; f = block(s, -X, X, -D, D, y - .3, 4.5, S, P_(W)); s.box((-X - .8, y - 2.6, -D - .8), (X + 2.4, y, D + .8), 'concrete', P_('#9b968b'), step=2); lid(s, (X + 1.7, 5.3, -D - .9), (X + 1.7, 5.3, D + .9), (-X - .7, 4.45, D + .9), (-X - .7, 4.45, -D - .9), .2, '#d9d8d2', '#e3e1da', '#c9c5ba')
    [s.quad([(-X, 4.3, d), (X, 4.3, d), (X, 5.1, d), (-X, 4.5, d)], (0, 0, n), S, P_(W), flat=True) for d, n in ((-D, -1), (D, 1))]; s.quad([(X, 4.4, -D), (X, 4.4, D), (X, 5.1, D), (X, 5.1, -D)], (1, 0, 0), S, P_(W), step=4)
    E = out(f['e'], .02); [E.glaze(a, b, y + z, y + 2.5, n, [1], '#4b4f50', '#38474d') for a, b, z, n in ((1.4, 3.6, .7, 2), (5., 6., 1.3, 1), (7.6, 10., .7, 2), (12.2, 15.6, .1, 3), (17.8, 20.6, .7, 2))]; rail(s, [(X + 2.3, -D - .7), (X + 2.3, D * .4), ], y, .95, '#6b7072'); [post(s, X + 1.5, d, y, 5.15, .1, '#c9cbc8') for d in (-D + .3, D - .3)]
    n = 5; [s.box((X + 2.4, y - 2.6, D * .5 + 0), (X + 2.4 + .32 * (n - i), y - .2 * (n - i) + 0 + .0, D * .5 + 1.6), S, M('#6b4a3a'), step=9) for i in range(n)]; [slider(out(f[k], .02), a, a + 1.4, y + .9, y + 2.2, '#4b4f50') for k, a in (('s', 1.2), ('s', 5.2), ('n', 1.2), ('n', 5.2), ('w', 4.), ('w', 10.), ('w', 16.))]; return s
def public76650(fine):
    """76.65km 회색 돌판 건물. 길 쪽으로 낮은 덩이, 짙은 돌판의 높은 덩이, 다시 옅은 낮은 덩이가 이어지고 창은 아래쪽에 가로로 길다. 창에는 푸른 가림막"""
    s = Shell(fine); y = -1.3
    def slabs(F, l, y0, y1, c, dx=1.25, dy=.75):
        F.rect(0, l, y0, y1, S, P_(c), .01, step=2.5)
        if s.fine: [F.rect(0, l, v, v + .018, S, P_(c, .6), .016, flat=True) for v in [y0 + dy * i for i in range(1, int((y1 - y0) / dy) + 1)]]; [F.rect(u, u + .018, y0, y1, S, P_(c, .6), .016, flat=True) for u in [dx * i for i in range(1, int(l / dx) + 1)]]
    def part(x0, x1, d0, d1, t, c):
        f = block(s, x0, x1, d0, d1, y - 1., t, 'concrete', P_(c), '#a19f96'); [slabs(f[k], l, y, t, c) for k, l in (('n', x1 - x0), ('s', x1 - x0), ('e', d1 - d0), ('w', d1 - d0))]; [s.box(a, b, S, M('#8d8e8c'), step=5) for a, b in (((x0 - .05, t, d0 - .05), (x1 + .05, t + .1, d0 + .2)), ((x0 - .05, t, d1 - .2), (x1 + .05, t + .1, d1 + .05)), ((x0 - .05, t, d0), (x0 + .2, t + .1, d1)), ((x1 - .2, t, d0), (x1 + .05, t + .1, d1)))]; return f
    a = part(-7.6, 7.2, 3.6, 7., 2.6, '#c2c3c0'); b = part(-8.25, 8.25, -7.2, 3.6, 5.7, '#888a89'); c = part(-9.8, 6.8, -24.2, -7.2, 2.7, '#c5c5c1')
    E = out(b['e'], .03); E.glaze(1.6, 8.6, y + .5, y + 1.9, 6, [1], '#d5d7d4', '#2f7fa3', '#3a8bb0'); out(a['e'], .03).glaze(1., 2.4, y + .7, y + 1.9, 2, [1], '#d5d7d4', '#3f5a62'); G = out(c['e'], .03); [G.glaze(p, p + 3.4, y + .5, y + 2.1, 3, [.35, 1], '#d5d7d4', '#2f7fa3', '#3a8bb0') for p in (1., 5.2, 9.4, 13.)]; W = out(c['w'], .03); [W.glaze(p, p + 2.4, y + .9, y + 2.2, 2, [1], '#d5d7d4', '#3f5a62') for p in (1.5, 6., 10.5)]; [out(b[k], .03).glaze(p, p + 2.4, y + .9, y + 2.2, 2, [1], '#d5d7d4', '#3f5a62') for k, p in (('w', 1.6), ('w', 6.))]; out(c['s'], .03).glaze(5., 11., y + .2, y + 2.6, 5, [1], '#8b8f90', '#38474d'); s.box((-4.6, 1.5, -26.), (2.6, 1.7, -24.2), 'concrete', P_('#b5b3ac'))
    N = 9 if s.fine else 3; X = 6.95; [s.bar((X, y + .3, d), (X, 5.7, d), .05, .05, S, M('#7f8486')) for d in (-8., -7.5)]; [s.bar((X, y + .5 + 6.4 * i / N, -8.), (X, y + .5 + 6.4 * i / N, -7.5), .03, .03, S, M('#7f8486')) for i in range(N)]; [s.box((x, 2.8, d), (x + 1.1, 3.7, d + .9), S, M('#c5c8c5')) for x, d in ((3.6, -9.), (-6., -12.))]; return s
def shed76705(fine):
    """76.7km 옅은 노란 가로 판벽 창고. 길 쪽으로 박공 셋이 이어지는데 남쪽 것이 크고 높으며 북쪽으로 낮아진다. 모서리와 처마는 파란 띠. 건물에 적힌 글자는 넣지 않는다"""
    s = Shell(fine); C, B = '#d9d8b4', '#2f62a0'; X = 11.5
    for d0, d1, h, rh, roof in ((5.4, 15.25, 3.9, .75, '#4f9cc6'), (-4.6, 5.4, 4.6, .85, '#4f9cc6'), (-15.25, -4.6, 6.1, 1.9, '#a9ccd8')):
        f = block(s, -X, X, d0, d1, -.9, h, S, P_(C)); l = d1 - d0; m = (d0 + d1) / 2
        for k, L in (('e', l), ('w', l), ('n', 2 * X), ('s', 2 * X)): boards(f[k], L, .3, h, C, .42, .74); f[k].slab(-.03, L + .03, -.9, .3, 0, .05, 'concrete', P_('#9a978e'))
        for v, n in ((X, 1), (-X, -1)): tri(s, [(v, h, d0), (v, h, d1), (v, h + rh, m)], (n, 0, 0), P_(C)); [s.bar((v + n * .04, h - .02, a), (v + n * .04, h + rh, m), .1, .2, S, M(B)) for a in (d0, d1)]
        pitch(s, -X, X, d0, d1, h, rh, roof, B, .12, .08, 'x', .9, tuple_dark(roof, .85)); [s.box((x - .12, .3, d - .12), (x + .12, h, d + .12), S, M(B), skip='tb', step=4) for x in (-X, X) for d in ((d0, d1) if d0 < -10 else (d1,))]
        E = out(f['e'], .02); [slider(E, a, a + 1.7, .55, 1., '#d5d6d0', 2) for a in ((2., 6.6) if h < 6 else (3.4,))]
    S_ = H.Face(s, (-X, 0, -15.27), (1, 0), (0, -1)); [S_.glaze(a, a + 2., 3.6, 4.7, 2, [1], '#d5d6d0', '#4b5a60') for a in (3., 10., 17.)]; S_.slab(5., 9.4, -.1, 3.4, 0, .06, S, M('#a7a893')); S_.slab(13., 21., 2.6, 2.75, 0, 2.4, S, M('#8b9092')); [post(s, x, -17.5, -.6, 2.6, .1, '#7d8284') for x in (1.7, 5.4, 9.3)]; W = H.Face(s, (-X - .02, 0, 15.25), (0, -1), (-1, 0)); [W.slab(a, a + 4., -.1, 3.3, 0, .06, S, M('#8b9294')) for a in (3., 13., 23.)]; return s
def hut(s, w, l, h, rh, wall, roof, ax, front, y=0., side='#4b4744'):
    """널을 붙인 나무 오두막. front 는 문이 있는 쪽"""
    x, d = w / 2, l / 2; f = block(s, -x, x, -d, d, y - .5, y + h, S, P_(wall)); flank(s, -x, x, -d, d, y + h, rh, P_(wall), ax); [boards(f[k], L, y + .12, y + h, wall, .2, .74) for k, L in (('n', w), ('s', w), ('e', l), ('w', l))]; pitch(s, -x, x, -d, d, y + h, rh, roof, side, .45, .1, ax, .4); s.box((-x - .02, y - .5, -d - .02), (x + .02, y + .12, d + .02), 'concrete', P_('#8d8a83'), skip='tb', step=5); [s.box((a - .07, y + .1, b - .07), (a + .07, y + h, b + .07), S, M(side), skip='tb') for a in (-x, x) for b in (-d, d)]; L = w if front in 'ns' else l; door(out(f[front], .03), L * .5 - .45, y, '#4a4f52'); return f
def hut76655(fine): s = Shell(fine); f = hut(s, 7.2, 8.6, 2.5, 1.15, '#8a4b2d', '#574c45', 'd', 's'); [slider(out(f['w'], .03), a, a + 2., .95, 2., '#3f4344', 2) for a in (1.2, 5.)]; slider(out(f['e'], .03), 3., 4.8, .95, 2., '#3f4344'); return s
def hut76668(fine): s = Shell(fine); f = hut(s, 5.2, 8.2, 2.45, 1., '#8a4b2d', '#574c45', 'd', 's'); [slider(out(f['w'], .03), a, a + 1.6, .95, 2., '#3f4344', 2) for a in (1.4, 5.)]; return s
def hut76695(fine): s = Shell(fine); f = hut(s, 7.6, 5.6, 2.7, 1.2, '#96562f', '#57504b', 'x', 'w'); slider(out(f['s'], .03), 1.2, 2.6, 1., 2., '#3f4344'); slider(out(f['n'], .03), 1.2, 2.6, 1., 2., '#3f4344'); return s
def hut76702(fine):
    s = Shell(fine); f = hut(s, 7.4, 7., 2.6, 1., '#5a2a28', '#6b7170', 'd', 'n'); W = out(f['w'], .03); W.glaze(2.2, 4., 1., 2.05, 3, [1], '#cfd1ce', '#46525a'); [W.slab(a, a + .04, .95, 2.1, .12, .15, S, M('#c9cbc8')) for a in (2.35, 2.75, 3.15, 3.55, 3.95)]; s.box((-4.4, .1, -1.6), (-3.75, .85, -.6), S, M('#c5c8c5')); return s
def roof76710(fine):
    """길 옆의 짙은 붉은 갈색 트인 쉼터"""
    s = Shell(fine); [post(s, x, d, -.6, 2.45, .16, '#4f2f2a') for x in (-2.5, 0, 2.5) for d in (-3.3, 0, 3.3)]; pitch(s, -2.6, 2.6, -3.4, 3.4, 2.45, .8, '#5a4642', '#3f2a27', .35, .1, 'd', .4); [s.bar((x, .75, -3.3), (x, .75, 3.3), .06, .1, S, M('#4f2f2a')) for x in (-2.5, 2.5)]; [s.box((x - .3, .42, -2.6), (x + .3, .5, 2.6), S, M('#7b5b45')) for x in (-1.6, 1.6)]; [post(s, x, d, -.4, .42, .1, '#4f2f2a') for x in (-1.6, 1.6) for d in (-2.3, 2.3)]; s.box((-.5, .7, -2.4), (.5, .78, 2.4), S, M('#7b5b45')); [post(s, 0, d, -.4, .7, .12, '#4f2f2a') for d in (-2., 2.)]; return s
def pump88510(fine):
    """88.51km 물가의 분홍빛 이층 양수장. 짧은 서쪽 벽은 창이 층마다 둘, 긴 남쪽 벽은 벽기둥 사이로 아래 네모 창, 위 둥근 창. 처마는 낡은 얇은 판이 나왔다"""
    s = Shell(fine); C, T = '#b5796a', '#8a4a42'; y, h, X, D = -.8, 7.3, 14.5, 6.1; f = block(s, -X, X, -D, D, y - 1., y + h, S, P_(C)); [f[k].slab(-.04, L + .04, y - 1., y + .45, 0, .06, 'concrete', P_('#8d6a60')) for k, L in (('n', 29.), ('s', 29.), ('e', 12.2), ('w', 12.2))]; [f[k].slab(-.03, L + .03, y + h - 1., y + h - .85, 0, .09, S, M('#96584c')) for k, L in (('n', 29.), ('s', 29.), ('e', 12.2), ('w', 12.2))]
    def win(F, a, b, y0, y1): F.slab(a - .16, b + .16, y0 - .22, y1 + .2, 0, .06, S, M(T)); F.glaze(a, b, y0, y1, 2, [1, 1], '#59463f', '#3a4348', deep=.1)
    W = out(f['w'], .0); [win(W, a, a + 1.2, y + v, y + v + z) for a in (2.4, 8.) for v, z in ((1.2, 1.9), (4.5, 1.25))]; E = out(f['e'], .0); [win(E, a, a + 1.2, y + v, y + v + z) for a in (2.4, 8.) for v, z in ((1.2, 1.9), (4.5, 1.25))]; Q = out(f['s'], .0)
    for i in range(8): a = 1.4 + 3.75 * i; Q.slab(a - .22, a + .22, y + 3.6, y + h - 1., 0, .28, S, M(T))
    for i in range(7):
        a = 1.4 + 3.75 * (i + .5); porthole(out(f['s'], .02), a, y + 4.9, .5, T)
        if i in (0, 4): Q.slab(a - .75, a + .75, y, y + 2.5, 0, .07, S, M('#7d8183' if i else '#8a6a5c'))
        else: win(Q, a - .6, a + .6, y + 1.2, y + 2.9)
    N = out(f['n'], .0); [win(N, 1.4 + 3.75 * (i + .5) - .6, 1.4 + 3.75 * (i + .5) + .6, y + 4.3, y + 5.5) for i in range(7)]
    # 지붕: 가운데가 살짝 높은 흰 판과 처마 밑의 드러난 살
    t = y + h + .55
    for q in (-1, 1): P = [(-X - 1., t, q * (D + 1.1)), (X + 1., t, q * (D + 1.1)), (X + 1., t + .8, 0), (-X - 1., t + .8, 0)]; lid(s, *P, .16, '#d6d8d6', '#6b4c3f', '#5d4336'); seams(s, *P, .9, '#bfc3c1')
    [tri(s, [(x, y + h, -D), (x, y + h, D), (x, t + .6, 0)], (n, 0, 0), P_(C, .8)) for x, n in ((-X, -1), (X, 1))]; [s.bar((x, y + h + .05, -D - .95), (x, y + h + .05, D + .95), .1, .14, S, M('#5d4336')) for x in [-X - .8 + (2 * X + 1.6) * i / (18 if s.fine else 6) for i in range(19 if s.fine else 7)]]; [s.bar((-X - .95, y + h + .15, d), (X + .95, y + h + .15, d), .1, .12, S, M('#5d4336')) for d in (-D - .95, D + .95)]
    s.box((8.6, y + h - .3, -D + .4), (9., t + 1., D - .4), S, M('#8b9092'), step=4); s.box((-12.5, y - .8, -11.8), (-9., y + .5, -9.6), 'concrete', P_('#9b978d')); s.box((-6.6, y - .8, -11.8), (-3.6, y + .45, -9.8), 'concrete', P_('#9b978d')); return s
RIVER = {'saejae-river': tuple((f.__name__, f, d, .1) for f, d in ((white342, 4), (brick71095, 4), (grey71090, 4), (black71145, 4), (cafe71165, 4), (deck343, 4), (mill71410, 5), (mill71430, 5), (factory71630, 6), (factory71660, 6), (cafe72775, 4), (shelter72860, 3), (black72965, 4), (white73020, 4), (orange73095, 4), (white73720, 4), (public76650, 5), (shed76705, 5), (hut76655, 3), (hut76668, 3), (hut76695, 3), (hut76702, 3), (roof76710, 3), (pump88510, 5)))}
