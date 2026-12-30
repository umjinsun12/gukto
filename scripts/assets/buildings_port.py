"""아라 1.7~2.8km 물류단지와 5.6km, 7.98km 의 작은 건물. buildings.py 가 불러 쓴다(혼자 돌지 않는다).
좌표는 모형마다 따로다: x 는 모형이 보는 방향의 오른쪽(창고는 길 쪽), d 는 앞, y 는 위. 세계에서 서는 자리와 방향은 core/house-sites.ts.
치수는 참고 자료 5, 6, 7, 8, 9(2026-08), 20, 28(2015-07)의 카메라를 지도 바닥꼴과 맞춰 푼 뒤 화소를 벽면의 미터로 바꾼 값이다. 간판과 글자는 만들지 않는다."""
import math, random


def make(Shell, lin):
    T = lambda h, k=1.: tuple(c * k / .69 for c in lin(h))          # 패널, 골판 그림의 밝기로 나눠 참고 자료의 색이 나오게
    P_ = lambda h, k=1.: tuple(c * k / .58 for c in lin(h))         # 회벽, 콘크리트
    M = lambda h, k=1.: tuple(c * k / .68 for c in lin(h))          # 칠한 철
    K = dict(step=12)

    class Face:
        """벽 한 면. o 왼쪽 아래 점, u 벽을 따라가는 방향 (x, d), n 바깥 방향 (x, d). a 는 벽을 따라, h 는 위로, k 는 바깥으로"""
        def __init__(s, sh, o, u, n): s.s, s.o, s.u, s.n = sh, o, u, n; s.back = 'l' if n[0] > 0 else 'r' if n[0] < 0 else 'f' if n[1] < 0 else 'n'
        def at(s, a, h, k=0.): return (s.o[0] + s.u[0] * a + s.n[0] * k, s.o[1] + h, s.o[2] + s.u[1] * a + s.n[1] * k)
        def rect(s, a0, a1, h0, h1, mat, tint, k=0., mod=None, flat=False, uv=None, step=12):
            """mod: 패널 그림에서 가로 이음의 간격(m). 골판이면 mod 는 가로로 눕힌 골 네 줄의 높이"""
            if uv is None and mod: uv = [(h / mod, a / 1.) for a, h in ((a0, h0), (a1, h0), (a1, h1), (a0, h1))] if mat == 'rib' else [(a / 6, h / (mod * 4)) for a, h in ((a0, h0), (a1, h0), (a1, h1), (a0, h1))]
            s.s.quad([s.at(a0, h0, k), s.at(a1, h0, k), s.at(a1, h1, k), s.at(a0, h1, k)], (s.n[0], 0, s.n[1]), mat, tint, uv=uv, flat=flat, step=step)
        def slab(s, a0, a1, h0, h1, k0, k1, mat, tint, skip='', flat=True):
            skip = skip + (s.back if k0 <= .001 else '')
            if min(abs(s.u[0]), abs(s.u[1])) < 1e-6: s.s.box(s.at(a0, h0, k0), s.at(a1, h1, k1), mat, tint, skip=skip, flat=flat); return
            # 비스듬한 벽: 축에 맞춘 상자로는 벽 밖으로 부풀므로 벽 방향으로 짠다
            p = lambda *c: s.at(*c); N, U = (s.n[0], 0, s.n[1]), (s.u[0], 0, s.u[1]); neg = lambda v: tuple(-c for c in v)
            for k, P, n in (('o', (p(a0, h0, k1), p(a1, h0, k1), p(a1, h1, k1), p(a0, h1, k1)), N), ('t', (p(a0, h1, k0), p(a1, h1, k0), p(a1, h1, k1), p(a0, h1, k1)), (0, 1, 0)), ('b', (p(a0, h0, k0), p(a1, h0, k0), p(a1, h0, k1), p(a0, h0, k1)), (0, -1, 0)), ('0', (p(a0, h0, k0), p(a0, h0, k1), p(a0, h1, k1), p(a0, h1, k0)), neg(U)), ('1', (p(a1, h0, k0), p(a1, h0, k1), p(a1, h1, k1), p(a1, h1, k0)), U)):
                if k not in skip: s.s.quad(P, n, mat, tint, flat=flat, step=6)
        def line(s, a, h0, h1, w=.035, tint='#7d878d'): s.rect(a - w / 2, a + w / 2, h0, h1, 'steel', M(tint), .012, flat=True)
        def glaze(s, a0, a1, h0, h1, cols, rows, frame, low, high=None, bar=.07, deep=.09, vary=.12, tone=None):
            """나뉜 유리창. 유리는 벽면에, 틀은 앞으로 deep 만큼 나온다. rows 는 아래에서 위로 높이 비율"""
            w, hh = a1 - a0, h1 - h0; ys = [0]; [ys.append(ys[-1] + r * hh / sum(rows)) for r in rows]; f = M(frame); z = deep if s.s.fine else .02
            for j in range(len(rows)):
                for i in range(cols):
                    c = lin((high or low) if j == len(rows) - 1 else low); q = 1 + vary * math.sin(i * 2.4 + j * 5.1 + a0 * 3); q *= tone(i, j) if tone else 1
                    s.rect(a0 + w * i / cols, a0 + w * (i + 1) / cols, h0 + ys[j], h0 + ys[j + 1], 'glass', tuple(v * q for v in c), .006, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
            for i in range(cols + 1): a = a0 + w * i / cols; b = bar if 0 < i < cols else bar * 1.4; s.slab(a - b / 2, a + b / 2, h0, h1, 0, z, 'steel', f, skip='tb')
            for j, y in enumerate(ys): b = bar if 0 < j < len(rows) else bar * 1.4; s.slab(a0, a1, h0 + y - b / 2, h0 + y + b / 2, 0, z - .004, 'steel', f)
        def pipe(s, a, h0, h1, tint='#d9dee0', w=.13): s.slab(a - w, a + w, h0, h1, .02, .24, 'steel', M(tint), skip='b')

    def sides(s, x0, x1, d0, d1): return dict(e=Face(s, (x1, 0, d0), (0, 1), (1, 0)), w=Face(s, (x0, 0, d1), (0, -1), (-1, 0)), s=Face(s, (x0, 0, d0), (1, 0), (0, -1)), n=Face(s, (x1, 0, d1), (-1, 0), (0, 1)))
    def roof(s, x0, x1, d0, d1, y, tint='#9ba1a2'): s.quad([(x0, y, d0), (x1, y, d0), (x1, y, d1), (x0, y, d1)], (0, 1, 0), 'steel', M(tint), step=24)
    def coping(s, x0, x1, d0, d1, y, tint, w=.28, h=.14):
        for a, b in (((x0 - .05, y - .02, d0 - .05), (x1 + .05, y + h, d0 + w)), ((x0 - .05, y - .02, d1 - w), (x1 + .05, y + h, d1 + .05)), ((x0 - .05, y - .02, d0 + w), (x0 + w, y + h, d1 - w)), ((x1 - w, y - .02, d0 + w), (x1 + .05, y + h, d1 - w))): s.box(a, b, 'steel', M(tint), flat=True)
    def gable(s, x0, x1, d0, d1, eave, ridge, wall, tint, out=.35):
        """용마루가 d 방향인 박공 지붕과 두 끝의 세모 벽(wall(d, 바깥, 점들))"""
        m = (x0 + x1) / 2; g = (ridge - eave) / (m - x0)
        for a, b, n in ((x0 - out, m, (-g, 1, 0)), (x1 + out, m, (g, 1, 0))): y = eave - g * out; s.quad([(a, y, d0 - out), (b, ridge, d0 - out), (b, ridge, d1 + out), (a, y, d1 + out)], n, 'rib', tint, uv=[(0, 0), (0, abs(b - a)), ((d1 - d0) / 1., abs(b - a)), ((d1 - d0) / 1., 0)], step=24)
        for d, n in ((d0, -1), (d1, 1)): s.quad([(x0, eave, d), (x1, eave, d), (m, ridge, d), (m, ridge, d)], (0, 0, n), wall[0], wall[1], flat=True)
        for d in (d0 - out, d1 + out):
            for a in (x0 - out, x1 + out): s.bar((a, eave - g * out - .06, d), (m, ridge - .06, d), .08, .26, 'steel', M('#c3c9c9'))

    TEAL, MINT, BLUE = '#2f8069', '#5cab8e', '#2f70a6'          # 지붕 색은 최근 참고 자료

    def office(fine):
        """지점 7 왼쪽의 높은 건물(지점 5, 6 에서 멀리 보이는 흰 건물과 같다). 원점은 남동 모서리.
        2026-08 참고 자료 두 자리(교차로 남쪽과 안쪽)에서 겨눠 다시 쟀다: 바닥 19.5 x 26.1m, 높이 29.4m(남서 모서리 31m), 동쪽 벽의 큰 유리와 세로 창 띠 둘과 북동 모서리 유리, 남쪽 벽의 창 두 줄과 푸른 유리 띠와 골판. 오차는 약 0.5m.
        서쪽 벽의 창 다섯 줄은 앞서 멀리서 잰 비례 그대로다. 어림: 북쪽 벽, 나무에 가린 아래층. 옥상과 기둥판의 상호 글자는 만들지 않는다"""
        s = Shell(fine); H, HT, X, D, S = 29.4, 31., -19.5, 26.1, 5.; W, PALE, SIDE = T('#c4cdd2'), T('#dbe7eb'), T('#abb6bd'); mod = 1.9
        f = sides(s, X, 0, 0, D); e, w, so, n = f['e'], f['w'], f['s'], f['n']
        # 동쪽(길 쪽): 흰 밑동 위의 큰 유리, 가로 1.9m 패널, 창 띠 둘, 모서리 유리
        G0, G1, TOP = .5, 12.8, H - .7; blue = lambda i, j: 1 + .1 * math.sin(j * .9 + i * .35) - (.28 if j < 2 else 0)
        e.rect(0, G0, -1, H, 'panel', W, mod=mod); e.rect(G0, G1, -1, 3.4, 'plaster', P_('#cfd6d7')); e.rect(G0, G1, TOP, H, 'panel', W, mod=mod); e.glaze(G0, G1, 3.4, TOP, 12, [1.] * 15, '#2c4a5c', '#3f83a2', '#4a90ae', bar=.07, deep=.05, tone=blue)
        tone = lambda i, j: (1.15, .8, 1., .5)[j % 4]; last = G1
        for a, b in ((15.3, 16.5), (18.9, 19.9)):
            e.rect(last, a, -1, H, 'panel', W, mod=mod); e.rect(a, b, -1, 1.2, 'panel', W, mod=mod); e.rect(a, b, H - 1.8, H, 'panel', W, mod=mod); e.glaze(a, b, 1.2, H - 1.8, 1, [1.25, .65, 1.0, .9] * 3, '#27323b', '#5d7f8d', bar=.13, tone=tone); last = b
        e.rect(last, 24.3, -1, H, 'panel', W, mod=mod); e.rect(24.3, D, -1, 5.5, 'plaster', P_('#cfd6d7')); e.rect(24.3, D, H - .5, H, 'panel', W, mod=mod)
        for a in (14.1, 17.7, 21.4, 22.9): e.line(a, -1, H)
        sky = lambda i, j: (1.25, .95, 1.08)[j % 3]
        e.glaze(24.3, D, 5.5, H - .5, 1, [1.] * 12, '#5a8ea8', '#7fcbec', bar=.09, tone=sky); n.glaze(0, 2.4, 5.5, H - .5, 1, [1.] * 12, '#5a8ea8', '#7fcbec', bar=.09, tone=sky)
        n.rect(0, 2.4, -1, 5.5, 'plaster', P_('#cfd6d7')); n.rect(0, 2.4, H - .5, H, 'panel', W, mod=mod); n.rect(2.4, -X, -1, H, 'panel', SIDE, mod=mod)
        for a in range(5, 19, 3): n.line(a, -1, H)
        # 서쪽: 북쪽 끝의 푸른 유리 띠, 창 다섯 칸, 남쪽 끝의 밝은 탑
        q = D / 22.9; w.rect(0, D - S, -1, H, 'panel', T('#c6d2d8'), mod=mod); w.rect(D - S, D, -1, HT, 'panel', PALE, mod=mod); w.glaze(.97 * q, 3.65 * q, 10.4, 26.2, 2, [1.] * 8, '#5a8296', '#5f9cbc', bar=.08)
        for i, a in enumerate((5.6, 8.8, 12., 14.8, 17.5)):
            for y in (25.2, 21.2, 17.3, 13.3): w.glaze(a * q - .95, a * q + .95, y, y + 1.4, 2, [1], '#8a959b', '#33424c', bar=.06, vary=.3)
            w.line((a + 1.5) * q, -1, H) if i < 4 else None
        # 남쪽(교차로 앞 소나무 뒤): 서쪽 끝은 가로 골판, 창 두 줄 다섯 층, 동쪽 끝의 푸른 유리
        so.rect(0, 4., -1, HT, 'rib', T('#b3b9ba'), mod=.9); so.rect(4., -X, -1, H, 'panel', T('#cfd6d9'), mod=mod)
        for a in (5.6, 8.1, 10.5, 12.8, 14.3): so.line(a, -1, H)
        for a in (5.8, 10.6):
            for y in (25.9, 21.8, 17.7, 13.6, 9.5): so.glaze(a, a + 2.05, y, y + 2.15, 1, [.45, 1.], '#39434a', '#46606e', '#5b93ae', bar=.1, deep=.05)
        so.glaze(14.8, 18.3, 3.4, 28.1, 3, [1.] * 15, '#2f5c74', '#4793b6', bar=.06, deep=.05, tone=sky); so.glaze(18.3, -X, 20.6, 28.1, 1, [1.] * 5, '#2f5c74', '#4793b6', bar=.06, deep=.05, tone=sky)
        so.pipe(4.6, 0, H - .4, '#c3cacc', .1); so.pipe(13.3, 0, H - .4, '#c3cacc', .08)
        s.quad([(X, H, S), (X + 4, H, S), (X + 4, HT, S), (X, HT, S)], (0, 0, 1), 'panel', W, flat=True); s.quad([(X + 4, H, 0), (X + 4, H, S), (X + 4, HT, S), (X + 4, HT, 0)], (1, 0, 0), 'panel', W, flat=True)
        roof(s, X, X + 4, 0, S, HT - .3, TEAL); roof(s, X, 0, S, D, H - .4, TEAL); roof(s, X + 4, 0, 0, S, H - .4, TEAL); coping(s, X, X + 4, 0, S, HT, '#a9b2b7'); coping(s, X + 4, 0, 0, D, H, '#7fae9f', .2, .12); coping(s, X, X + 4, S, D, H, '#7fae9f', .2, .12)
        s.box((-9, H - .4, 15), (-4, H + 1.6, 20), 'panel', SIDE, skip='b', flat=True)
        # 길모퉁이의 흰 기둥판(글자 없이): 검은 밑동
        s.box((5.3, 0, -3.4), (6.9, 1.7, -2.4), 'steel', M('#2b2d2f'), skip='b', flat=True); s.box((5.3, 1.7, -3.4), (6.9, 8.9, -2.4), 'plaster', P_('#dfe1e2'), flat=True)
        # 북쪽 마당의 기와지붕 나무 창고(지점 7: 처마 5.3m, 용마루 7.4m). 자리는 어림
        a0, a1, b0, b1 = -33.7, -13.7, 44.7, 51.7; m = (b0 + b1) / 2; tile = T('#5f6468')
        for d, k in ((b0 - .8, -1), (b1 + .8, 1)): s.quad([(a0 - .8, 4.5, d), (a1 + .8, 4.5, d), (a1 - 1.2, 7.3, m), (a0 + 1.2, 7.3, m)], (0, 1.4, k), 'rib', tile, uv=[(0, 0), (20, 0), (18, 4), (2, 4)], flat=not fine)
        for a, c, k in ((a0 - .8, a0 + 1.2, -1), (a1 + .8, a1 - 1.2, 1)): s.quad([(a, 4.5, b0 - .8), (a, 4.5, b1 + .8), (c, 7.3, m), (c, 7.3, m)], (1.4 * k, 1.4, 0), 'rib', tile, flat=True)
        s.box((a0, 0, b0 + 1.6), (a1, 4.5, b1), 'plaster', P_('#6d5a4e'), skip='b', step=6)
        for i in range(6): a = a0 + 4 * i; s.box((a - .12, 0, b0 - .12), (a + .12, 4.6, b0 + .12), 'plaster', P_('#8a7059'), skip='b', flat=True)
        if fine:
            r = random.Random(3)
            for i in range(26): a = a0 + .6 + r.random() * 18; y = .15 + .34 * (i % 9); c = r.choice(['#b9a184', '#8b6e55', '#c9b9a2', '#6f5a4b']); s.box((a, y, b0 + .2 + r.random() * .3), (a + 1.6 + r.random() * 1.6, y + .26, b0 + 1.55), 'wood', tuple(v / q for v, q in zip(lin(c), (.36, .165, .085))), flat=True)
        return s

    def yard(fine):
        """지점 7: 마당을 두른 낮은 창고(지도의 바닥꼴). 원점은 북쪽 동의 남동 모서리. 잰 것: 처마 14.6m, 초록 차양 9.9m, 깊이 4.4m, 동쪽 벽 38m. 어림: 서쪽과 남쪽 동의 높이, 차양 밑의 문"""
        s = Shell(fine); H = 14.6; W, SH, DARK = T('#bcc7c4'), T('#b0babc'), T('#5f666a'); mod = 1.45
        f = sides(s, -121, 0, 0, 38); so = f['s']
        so.rect(0, 121, 9.6, H, 'panel', W, mod=mod); so.rect(0, 121, -1, 9.6, 'panel', DARK, mod=mod)
        f['e'].rect(0, 38, -1, H, 'panel', SH, mod=mod); f['n'].rect(0, 121, -1, H, 'panel', SH, mod=mod); f['w'].rect(0, 38, -1, H, 'panel', SH, mod=mod); roof(s, -121, 0, 0, 38, H - .3, MINT); coping(s, -121, 0, 0, 38, H, '#c3c9c8', .4, .22)
        for a in (6.3, 12.6, 18.9, 25.2, 31.5): f['e'].line(a, -1, H)
        gr = '#4f8f78'; b = s.box
        b((-86, 9.75, -4.4), (-.6, 10.0, 0), 'rib', T(MINT), flat=not fine, step=6); b((-86, 9.55, -4.55), (-.6, 10.05, -4.4), 'steel', M(gr), flat=True); b((-.6, 9.55, -4.55), (-.45, 10.05, 0), 'steel', M(gr), flat=True)
        for i in range(14):
            a = 121 - 5 - 6.1 * i; so.line(a - 2.9, 10.1, H, .05)
            if i < 13:
                so.rect(a - 5.4, a - .6, -.2, 5.6 if i % 3 else 7.2, 'steel', M('#15181a' if i % 3 != 1 else '#9aa3a6'), .02, flat=True)
                for j in range(3): so.glaze(a - 5.2 + j * 1.75, a - 5.2 + j * 1.75 + 1.4, 10.25, 11.0, 2, [1], '#8b9795', '#1f2a2c', bar=.06, deep=.05) if fine else so.rect(a - 5.2 + j * 1.75, a - 5.2 + j * 1.75 + 1.4, 10.25, 11.0, 'glass', lin('#1f2a2c'), .02, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
            if fine and i % 2 == 0: s.bar((-5 - 6.1 * i, 12.6, 0), (-5 - 6.1 * i, 10.05, -4.3), .09, .09, 'steel', M('#b9c2c0'))
        # 서쪽 동과 남쪽 동
        g = sides(s, -121, -89, -63, 0); [g[k].rect(0, L, -1, 12.5, 'panel', SH, mod=mod) for k, L in (('e', 63), ('w', 63), ('s', 32))]; roof(s, -121, -89, -63, 0, 12.3, MINT); coping(s, -121, -89, -63, 0, 12.5, '#c3c9c8', .4, .22)
        g = sides(s, -89, -13, -64.5, -45.5); [g[k].rect(0, L, -1, 11, 'panel', W, mod=mod) for k, L in (('n', 76), ('s', 76), ('e', 19))]; roof(s, -89, -13, -64.5, -45.5, 10.8, MINT); coping(s, -89, -13, -64.5, -45.5, 11, '#c3c9c8', .4, .22)
        for i in range(8): g['s'].glaze(5 + 9 * i, 9 + 9 * i, 6.5, 7.7, 3, [1], '#8b9795', '#3a4a50') if fine else g['s'].rect(5 + 9 * i, 9 + 9 * i, 6.5, 7.7, 'glass', lin('#3f4d52'), .02, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
        # 동쪽 벽 앞의 경비실(벽에서 떨어져 선다). 지붕은 어두운 모임지붕
        x, d = 9., 9.; b((x, 0, d), (x + 4.4, 3.1, d + 5), 'plaster', P_('#c9ccc8'), skip='b', step=4)
        for P, k in ((((x - .7, 3.05, d - .7), (x + 5.1, 3.05, d - .7)), (0, 1.6, -1)), (((x - .7, 3.05, d + 5.7), (x + 5.1, 3.05, d + 5.7)), (0, 1.6, 1)), (((x - .7, 3.05, d - .7), (x - .7, 3.05, d + 5.7)), (-1, 1.6, 0)), (((x + 5.1, 3.05, d - .7), (x + 5.1, 3.05, d + 5.7)), (1, 1.6, 0))): c = (x + 2.2, 4.7, d + 2.5); s.quad([*P, c, c], k, 'rib', T('#4a5356'), flat=True)
        g = Face(s, (x + 4.4, 0, d), (0, 1), (1, 0)); g.glaze(.6, 2.6, 1., 2.3, 2, [1], '#dfe3e2', '#3c4a50'); g.rect(3.3, 4.2, 0, 2.1, 'steel', M('#6c777b'), .02, flat=True); Face(s, (x, 0, d), (1, 0), (0, -1)).glaze(1., 3.4, 1., 2.3, 2, [1], '#dfe3e2', '#3c4a50')
        return s

    def stripes(fine):
        """지점 7: 세로 색 줄 무늬 건물(주황, 청록). 원점은 지도 바닥꼴의 남동 모서리. 잰 것: 높이 22m, 벽은 지도보다 8m 길 쪽, 47m 앞부터 6m 더 나온다. 색 줄의 자리는 참고 자료에서 본 흐름을 따른 어림"""
        s = Shell(fine); H, X1, X2, D1, D2 = 22., 8., 14., 47.5, 100.; G = T('#b2babc'); r = random.Random(11)
        a, b = sides(s, -42, X1, 0, D1), sides(s, -42, X2, D1, D2)
        curve = lambda d: 9.2 + 9.5 * (1 - min(1, max(0, (d - 3) / 38))) ** 1.6 + (6. * min(1, max(0, (d - D1) / 14)) if d > D1 else 0)       # 주황 물결의 윗선
        for f, L, o in ((a['e'], D1, 0), (b['e'], D2 - D1, D1), (b['s'], 0, 0)):
            if L: f.rect(0, L, 7.6, H, 'panel', G, mod=1.4); f.rect(0, L, -1, 4.2, 'steel', M('#4b565c')); f.rect(0, L, 4.2, 7.6, 'panel', T('#77848b'), mod=1.1)
            if not L: continue
            q = 0.; i = 0
            while q < L - 1:
                w = r.uniform(.75, 1.3); d = q + o; y = curve(d) + r.uniform(-.9, .9); top = min(H - 1.2, H - 3.2 + r.uniform(-1.6, 1.4) - (3 if i % 5 == 3 else 0))
                f.slab(q, q + w, 7.7, y, 0, .10, 'steel', M(r.choice(['#d9662f', '#e07a35', '#cf5a33'])), skip='b')
                if i % 2 == 0 or r.random() < .35: f.slab(q, q + w, y, max(y + .5, top), 0, .10, 'steel', M(r.choice(['#4e8f97', '#6aa7a4', '#86a44e', '#8fb7bd', '#d98a3a'] if d < 25 else ['#4e8f97', '#6aa7a4', '#8fb7bd', '#b9c4c6'])), skip='b')
                q += w + r.uniform(.12, .5); i += 1
            f.glaze(1, L - 1, 1., 4., max(3, round(L / 3)), [1], '#6d787d', '#2f4048', bar=.12); f.slab(0, L, 5.0, 5.7, 0, 1.6 if fine else 1.6, 'steel', M('#73879a'), flat=not fine)
        # 앞으로 나온 부분의 남쪽 면
        f = Face(s, (X1, 0, D1), (1, 0), (0, -1)); f.rect(0, X2 - X1, -1, H, 'panel', T('#8f999d'), mod=1.4); f.slab(3.6, 4.5, 7.7, 16, 0, .1, 'steel', M('#d9662f'), skip='b'); f.slab(1.2, 2.1, 7.7, 18, 0, .1, 'steel', M('#4e8f97'), skip='b')
        a['s'].rect(0, 50, -1, H, 'panel', G, mod=1.4); a['s'].slab(44, 50.1, 6, H + .05, 0, .12, 'steel', M('#dd7048'), skip='b', flat=False); a['e'].slab(-.1, 3., 7.6, H + .05, 0, .14, 'steel', M('#dd7048'), skip='b', flat=False)
        b['n'].rect(0, 56, -1, H, 'panel', G, mod=1.4); b['w'].rect(0, D2 - D1, -1, H, 'panel', G, mod=1.4); a['w'].rect(0, D1, -1, H, 'panel', G, mod=1.4)
        roof(s, -42, X1, 0, D1, H - .4, BLUE); roof(s, -42, X2, D1, D2, H - .4, BLUE); coping(s, -42, X1, 0, D1, H, '#b1b8b9'); coping(s, -42, X2, D1, D2, H, '#b1b8b9')
        return s

    def glass(fine):
        """지점 8 왼쪽의 옥빛 유리 건물(교차로 북서쪽). 원점은 남동 모서리. 잰 것: 높이 20.6m, 동쪽 벽 78m, 남쪽 유리벽의 동쪽 끝 2m, 창 줄 14m, 벽의 세로 덕트. 어림: 남쪽 벽의 나머지, 뒤쪽"""
        s = Shell(fine); H, X, D = 20.6, -72.5, 78.; f = sides(s, X, 0, 0, D); aqua = '#c4efec'; FR = '#8e9fa3'; L = 72.5
        so, e = f['s'], f['e']
        so.rect(0, L, 19.7, H, 'panel', T('#a9b8ba'), mod=.9); so.rect(0, L, 18.9, 19.7, 'glass', lin('#33565b'), flat=True, uv=[(0, 0), (30, 0), (30, 1), (0, 1)]); so.rect(L - 1., L, -1, H, 'panel', T('#a4b5b7'), .05, mod=2, flat=True)
        so.glaze(0, L - 1, 14.9, 18.9, 14, [1, 1], FR, '#b8e8e6', bar=.10, vary=.06); so.rect(0, L - 1, 13.3, 14.9, 'panel', T('#a5cdcc'), mod=.8); so.glaze(0, L - 1, 6.7, 13.3, 14, [1.1, .9, 1.1], FR, aqua, bar=.10, vary=.06)
        so.rect(0, L - 1, 4.3, 6.7, 'panel', T('#cce8e4'), mod=1.2); so.rect(0, L - 1, -1, 4.3, 'steel', M('#5c6c6f')); so.glaze(2, L - 4, .2, 3.6, 16, [1], '#6f8083', '#26383b', bar=.12); so.slab(0, L - .5, 4.1, 4.4, 0, 1.2, 'steel', M('#a9b8ba'))
        # 동쪽 벽: 반투명한 옥빛 판과 높은 창 줄, 세로 덕트
        lit = T('#c2e6dd'); e.rect(0, D, 3.2, H, 'panel', lit, mod=1.5); e.rect(0, D, -1, 3.2, 'panel', T('#bdd6d0'), mod=1.4)
        for i in range(1, 26): e.line(3 * i, 3.2, H, .05, '#93aba8')
        for i in range(22): e.glaze(6.2 + 3.2 * i, 8.6 + 3.2 * i, 13.3, 14.6, 2, [1], '#a9b9b4', '#9db5aa' if i % 4 else '#b0b296', bar=.07) if fine else e.rect(6.2 + 3.2 * i, 8.6 + 3.2 * i, 13.3, 14.6, 'glass', lin('#7d9288'), .02, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
        for i in range(8): e.rect(5.5 + 3.1 * i, 6.7 + 3.1 * i, .0, 2.9, 'steel', M('#5b6d70'), .02, flat=True)
        for a in (4.6, 35.5, 65.5): e.slab(a - .55, a + .55, 0, 17.05, 0, .7, 'steel', M('#7f9195'), skip='b', flat=False)
        f['n'].rect(0, L, -1, H, 'panel', lit, mod=1.5); f['w'].rect(0, D, -1, H, 'panel', lit, mod=1.5); roof(s, X, 0, 0, D, H - .4); coping(s, X, 0, 0, D, H, '#b9c8c9')
        return s

    def gables(fine):
        """지점 8 교차로 건너의 회색 박공 창고 두 동. 원점은 앞 동의 남서 모서리. 잰 것: 너비 28.2m, 처마 9.4m, 용마루 11.4m, 7.6m 위로 밝은 패널, 흰 창틀. 뒤 동은 처마 8.3m, 푸른 지붕과 지붕 환기구"""
        s = Shell(fine); A = T('#b4c3c1'); B = T('#566269'); C = T('#667178')
        for x0, x1, d0, d1, ev, rg, sp, lo, up, rf in ((0, 28.2, 0, 221, 9.4, 11.4, 7.6, B, A, T('#2f70a6')), (45.5, 77.3, -25.6, 220, 8.3, 10.8, 7.2, C, C, T('#2f70a6'))):
            f = sides(s, x0, x1, d0, d1); W, D = x1 - x0, d1 - d0
            for k, L in (('s', W), ('n', W), ('e', D), ('w', D)): f[k].rect(0, L, -1, sp, 'panel', lo, mod=1.3, step=30); f[k].rect(0, L, sp, ev, 'panel', up, mod=1.3, step=30)
            gable(s, x0, x1, d0, d1, ev, rg, ('panel', up), rf)
            for k, L in (('w', D), ('e', D)):
                n = int(L / 7.2)
                for i in range(n if fine else 0): f[k].glaze(2 + 7.2 * i, 5.4 + 7.2 * i, sp - 1.05 if x0 < 1 else 4.5, sp - .05 if x0 < 1 else 5.6, 3, [1], '#e6ebea', '#3b484e', bar=.1)
                if not fine: [f[k].rect(2 + 7.2 * i, 5.4 + 7.2 * i, sp - 1.05 if x0 < 1 else 4.5, sp - .05 if x0 < 1 else 5.6, 'steel', M('#b9c2c3'), .02, flat=True) for i in range(n)]
            for i in range(3 if x0 < 1 else 4): f['s'].glaze(.6 + 4.5 * i + (i > 1) * .3, 4. + 4.5 * i + (i > 1) * .3, 6.55, 7.5, 3, [1], '#e6ebea', '#3b484e', bar=.12) if x0 < 1 else f['s'].glaze(2 + 7.5 * i, 5.4 + 7.5 * i, 4.5, 5.6, 3, [1], '#e6ebea', '#3b484e', bar=.12)
            f['s'].rect(W / 2 - 3 + 6 * (x0 < 1), W / 2 + 2 + 6 * (x0 < 1), -.2, 5, 'steel', M('#8b9598'), .03, flat=True)
            m = (x0 + x1) / 2
            if x0 > 1:
                for i in range(20 if fine else 10): d = d0 + 6 + (12 if fine else 24) * i; s.box((m - .35, rg - .1, d - .35), (m + .35, rg + .65, d + .35), 'steel', M('#8d999d'), skip='b', flat=True); fine and s.box((m - .5, rg + .65, d - .5), (m + .5, rg + .85, d + .5), 'steel', M('#a9b3b5'), flat=True)
            else: s.box((m - .3, rg - .1, 1.5), (m + .3, rg + .5, 2.1), 'steel', M('#8d999d'), skip='b', flat=True)
        return s

    def ribbed(fine):
        """지점 9 왼쪽의 골판 창고. 원점은 북동 모서리(벽은 뒤쪽 d=-70 까지). 잰 것: 높이 13.2m, 가로 골 0.29m, 매끈한 세로 판, 푸른 창, 바깥 계단탑(벽에서 1.7m, 길이 5m, 디딤판 2.1m 와 4.75m). 어림: 창과 판의 되풀이, 다른 세 벽"""
        s = Shell(fine); H, X, D = 13.2, -81.4, 70.; W = T('#bcc6cf'); FL = M('#aeb3b1'); f = sides(s, X, 0, -D, 0); e = f['e']; E = lambda d: d + D
        def wall(g, L):
            g.rect(0, L, 1.75, H, 'panel', W, mod=.29); g.rect(0, L, 1.45, 1.75, 'steel', M('#e3e7e8'), .05, flat=True); g.rect(0, L, -1, 1.45, 'panel', T('#a4b0ad'), mod=.29)
        for g, L in ((e, D), (f['s'], 81.4), (f['w'], D), (f['n'], 81.4)): wall(g, L)
        for g, L in ((e, D), (f['s'], 81.4), (f['n'], 81.4)) if fine else ():                          # 골의 그늘진 줄. 그림으로는 비스듬히 볼 때 뭉개진다
            for i in range(int((H - .2) / .29)): y = .29 * (i + 1); g.rect(0, L, y - .02, y + .02, 'steel', M('#6f7b85'), .015, flat=True) if abs(y - 1.6) > .2 else None
        for d in (-7.72, -38.) if fine else (-7.72, -38.): a = E(d); e.rect(a - .96, a + .96, -.2, 12.75, 'steel', FL, .03, flat=True); [e.rect(a - .96, a + .96, y - .015, y + .015, 'steel', M('#7f8785'), .036, flat=True) for y in (3.0, 4.9, 6.8, 8.7, 10.6) if fine]; [e.slab(a + q - .05, a + q + .05, -.2, 12.75, 0, .07, 'steel', M('#e3e7e8'), skip='b') for q in (-.96, .96)]
        for d in (-10.6, -41.): e.glaze(E(d) - .85, E(d) + .85, 7.4, 8.8, 1, [.45, .55], '#223039', '#16242f', '#2c4a63', bar=.08, deep=.06); fine and s.quad([(.06, 8.0, d - .8), (.06, 8.0, d + .8), (.42, 7.45, d + .8), (.42, 7.45, d - .8)], (1, .7, 0), 'glass', lin('#1d3344'), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
        for d in (-24., -52., -66.): e.pipe(E(d), 0, H - .3, '#c3cacd', .09)
        roof(s, X, 0, -D, 0, H - .3); coping(s, X, 0, -D, 0, H, '#ccd3d6', .3, .16)
        # 계단탑
        g = M('#a3adb1'); dk = M('#6f7a7f'); o0, o1, d0, d1 = .3, 1.75, -10.75, -5.75; bar = s.bar; b = s.box
        def post(x, d, h):                                          # H 형강
            if not fine: b((x - .11, -.5, d - .11), (x + .11, h, d + .11), 'steel', g, skip='b', flat=True); return
            for q in (-.1, .1): b((x + q - .012, -.5, d - .11), (x + q + .012, h, d + .11), 'steel', g, skip='b', flat=True)
            b((x - .1, -.5, d - .008), (x + .1, h, d + .008), 'steel', g, skip='b', flat=True)
        for x in (o0, o1):
            for d in (d0, d1): post(x, d, 8.45)
        for y in (8.3, 4.6, 1.95):
            for x in (o0, o1): b((x - .07, y - .15, d0), (x + .07, y + .13, d1 if y > 8 else d0 + 1.6), 'steel', g, flat=True)
            for d in (d0, d1) if y > 8 else (d0,): b((o0, y - .15, d - .07), (o1, y + .13, d + .07), 'steel', g, flat=True)
        for lo, hi in ((5., 8.1), (2.1, 4.4)):
            bar((o0, lo, d0), (o1, hi, d0), .07, .07, 'steel', g); bar((o0, hi, d0), (o1, lo, d0), .07, .07, 'steel', g)
        bar((o1, 8.1, d0 + .2), (o1, 6.5, d1 - .4), .05, .05, 'steel', dk); bar((o0, 8.1, d0 + .2), (o0, 6.2, d1 - .3), .05, .05, 'steel', dk)
        m = (o0 + o1) / 2; near, far = -9.1, -7.0
        def flight(x0, x1, a, c):                                   # a, c: (d, h)
            for x in (x0, x1): bar((x, a[1] - .1, a[0]), (x, c[1] - .1, c[0]), .05, .26, 'steel', g)
            n = max(3, round(abs(c[1] - a[1]) / .19))
            for i in range(n if fine else 0): t = (i + .5) / n; d = a[0] + (c[0] - a[0]) * t; y = a[1] + (c[1] - a[1]) * t; b((x0, y - .02, d - .13), (x1, y + .02, d + .13), 'steel', dk, flat=True)
        def guard(x, pts):
            for q in (1.1, .82, .56, .3) if fine else (1.1, .5):
                for p, c in zip(pts, pts[1:]): bar((x, p[1] + q, p[0]), (x, c[1] + q, c[0]), .045, .045, 'steel', M('#b9c2c5'))
            for p in pts: b((x - .025, p[1] - .1, p[0] - .025), (x + .025, p[1] + 1.1, p[0] + .025), 'steel', M('#b9c2c5'), flat=True)
        for y in (2.1, 4.75):
            b((o0, y - .06, d0), (o1, y, near), 'steel', dk, flat=True)                                 # 가까운 쪽 참
            b((o0, y + 1.28, far), (o1, y + 1.34, d1), 'steel', dk, flat=True)                          # 먼 쪽 참
            flight(m + .03, o1 - .05, (near, y), (far, y + 1.33)); flight(o0 + .05, m - .03, (far, y + 1.33), (near, y + 2.65))
            guard(o1 + .04, [(d0, y), (near, y), ((near + far) / 2, y + .67), (far, y + 1.33), (d1, y + 1.33)]); guard(m, [(near, y), (far, y + 1.33)])
            for q in (1.1, .56): bar((o0, y + q, d0 - .1), (o1, y + q, d0 - .1), .045, .045, 'steel', M('#b9c2c5'))
        b((o0, 7.34, d0), (o1, 7.4, near), 'steel', dk, flat=True)
        b((o1, 1.84, -7.5), (o1 + .95, 1.9, d1), 'steel', dk, flat=True); flight(o1 + .05, o1 + .95, (-9.6, .1), (-7.5, 1.9)); guard(o1 + .98, [(-9.6, .1), (-7.5, 1.9), (d1, 1.9)])
        b((.02, 0, d0 + .3), (.05, 4.4, d1), 'steel', M('#3f474b'), skip='lb', flat=True)
        return s

    def row(fine):
        """지점 9 의 앞쪽으로 이어지는 창고 네 동과 길 끝의 푸른 유리 건물. 원점은 골판 창고의 북동 모서리. 잰 것: 길 쪽 벽의 윗선(12.2, 14.5, 18m), 뒤쪽 높은 동 20.5m, 푸른 건물 약 43m. 벽의 문과 창은 나무에 가려 보이지 않아 만들지 않았다"""
        s = Shell(fine); W, S, GL = T('#c0c9ca'), T('#a5b0b2'), '#9dbfbf'
        def hall(x0, x1, d0, d1, h, tint, st=W, glass=False, pitch=6.):
            f = sides(s, x0, x1, d0, d1); L, D = x1 - x0, d1 - d0; f['e'].rect(0, D, -1, h, 'panel', st, mod=1.2, step=20); f['w'].rect(0, D, -1, h, 'panel', S, mod=1.2, step=30); f['n'].rect(0, L, -1, h, 'panel', S, mod=1.2, step=30); f['s'].rect(0, L, -1, h, 'panel', tint, mod=1.2, step=30)
            for i in range(1, int(D / pitch)): f['e'].line(pitch * i, -1, h, .06)
            for i in range(2): f['e'].pipe(D * (.12 + .7 * i), 0, h - .4)
            roof(s, x0, x1, d0, d1, h - .4); coping(s, x0, x1, d0, d1, h, '#c7cdcd', .35, .2)
            if fine: f['e'].rect(.2, D - .2, h - 3.6, h - 3.5, 'steel', M('#808b8f'), .02, flat=True)
            return f
        f = hall(-80.6, -3.9, 45.4, 77, 12.2, T('#aabab7')); f['s'].glaze(56, 76.4, 3.4, 9.6, 8, [1, 1, 1, 1], '#9aa8a7', GL, bar=.09); f['e'].glaze(.3, 5.4, 3.4, 9.6, 2, [1, 1, 1, 1], '#9aa8a7', GL, bar=.09)
        hall(-24.6, 1.1, 83.3, 139.4, 14.5, W); hall(-84.6, -6.4, 209.3, 249, 18., W, pitch=7.)
        # 뒤쪽 높은 동: 박공 지붕 양옆에 벽이 올라선다
        f = sides(s, -81, -30.4, 81.8, 170); H = 18.6
        for k, L in (('s', 50.6), ('n', 50.6), ('e', 88.2), ('w', 88.2)): f[k].rect(0, L, -1, H, 'panel', T('#b3b6a8') if k in 'sn' else S, mod=1.2, step=30)
        gable(s, -81, -30.4, 81.8, 170, H, 20.8, ('panel', T('#b3b6a8')), T('#a7afb0'), 0.); f['e'].slab(0, 88.2, H - .6, 20.9, .0, .3, 'panel', T('#7f8a8f'), flat=False); f['w'].slab(0, 88.2, H - .6, 20.9, .0, .3, 'panel', T('#7f8a8f'), flat=False)
        for i in range(1, 14): f['e'].slab(6.3 * i - .06, 6.3 * i + .06, H - .6, 20.9, .3, .36, 'steel', M('#667177'), skip='tb')
        # 길 끝의 푸른 유리 건물
        f = sides(s, -72.8, -19.8, 332.5, 363); H = 43.; f['s'].rect(0, 53, -1, H, 'steel', M('#5b98cc'), step=60); f['s'].glaze(.3, 52.7, 3, H - .6, 18, [1.] * 10, '#7fb0d6', '#5fa8e2', bar=.28, deep=.12, vary=.2); f['e'].rect(0, 30.5, -1, H, 'panel', T('#c3cdd3'), mod=2., step=30)
        for i in range(10): f['e'].rect(2, 28.5, 4.4 + 3.9 * i, 6.0 + 3.9 * i, 'glass', lin('#6e8ea6'), .03, uv=[(0, 0), (8, 0), (8, 1), (0, 1)], flat=True) if i < 10 and 6 + 3.9 * i < H else None
        f['n'].rect(0, 53, -1, H, 'panel', T('#c3cdd3'), mod=2., step=60); f['w'].rect(0, 30.5, -1, H, 'panel', T('#c3cdd3'), mod=2., step=60); roof(s, -72.8, -19.8, 332.5, 363, H - .3); s.box((-55, H - .3, 340), (-34, H + 2.6, 354), 'panel', T('#b9c4ca'), skip='b', flat=True)
        return s

    IV, RED = T('#d3d4c9'), T('#7d4436')
    def hut(s, x0, x1, d0, d1, ev, rg, two=False):
        """조립식 건물 한 동: 흰 골판 벽, 붉은 박공 지붕, 작은 창"""
        f = sides(s, x0, x1, d0, d1); W, D = x1 - x0, d1 - d0
        for k, L in (('s', W), ('n', W), ('e', D), ('w', D)):
            f[k].rect(0, L, -1.5, ev, 'panel', IV, mod=30, step=12)
            for i in range(1, int(L) if s.fine else 0): f[k].line(i, -1.5, ev, .03, '#b4b5ab')
            for y in ((1.0, 3.35) if two else (1.25,)):
                for i in range(int(L / 4.2)): a = 1.6 + 4.2 * i; f[k].glaze(a, a + 1.05, y, y + .62, 2, [1], '#eef0ec', '#3a4448', bar=.05) if s.fine else f[k].rect(a, a + 1.05, y, y + .62, 'steel', M('#7c8485'), .02, flat=True)
        gable(s, x0, x1, d0, d1, ev, rg, ('panel', IV), RED, .3); m = (x0 + x1) / 2
        for d in (d0 - .34, d1 + .34): [s.bar((x, ev - .1, d), (m, rg + .02, d), .05, .2, 'steel', M('#4b3234')) for x in (x0 - .3, x1 + .3)]
        for x in (x0 - .3, x1 + .3): s.box((x - .04, ev - .32, d0 - .3), (x + .04, ev - .08, d1 + .3), 'steel', M('#6f4037'), flat=True)
        return f

    def huta(fine):
        """지점 7 오른쪽 가림막 안의 붉은 지붕 조립식 건물(문기둥 사이로 보이는 동). 원점은 남서 모서리. 참고 자료에서 잰 것: 가까운 박공벽의 방향과 폭 약 9m, 처마 2.9m, 용마루 3.75m. 어림: 자리(미니맵에서 읽음), 길이 56m, 창 자리, 뒤쪽"""
        s = Shell(fine); f = hut(s, 0, 9, 0, 56, 2.9, 3.75); f['s'].rect(7.5, 8.4, -.2, 2., 'steel', M('#e4e6e0'), .03, flat=True); return s

    def hutc(fine):
        """지점 7 오른쪽 멀리 보이는 2층 조립식 건물. 원점은 남서 모서리, d 는 동쪽으로 건물을 따라간다. 참고 자료에서 잰 것: 처마 4.6m, 붉은 지붕, 위층 창 줄, 바깥 계단 두 곳. 어림: 자리와 길이(미니맵), 뒤쪽"""
        s = Shell(fine); f = hut(s, -9, 0, 0, 46, 4.6, 5.45, True)
        for d in (3., 30.):
            s.box((0, 2.25, d), (1.5, 2.4, d + 4), 'steel', M('#4a5052'), flat=True); s.box((0, 4.3, d - .2), (1.6, 4.4, d + 4.2), 'steel', M('#c9cbc4'), flat=True); s.bar((1.3, 2.3, d), (1.3, 0, d - 4), .25, .12, 'steel', M('#4a5052'))
            for y in (2.9, 3.35): s.bar((1.45, y, d), (1.45, y, d + 4), .05, .05, 'steel', M('#4a5052')); s.bar((1.45, y, d), (1.45, y - 2.3, d - 4), .05, .05, 'steel', M('#4a5052'))
            for q in (d, d + 4): s.box((1.38, 0, q - .05), (1.48, 4.3, q + .05), 'steel', M('#6a7072'), skip='b', flat=True)
        return s

    def hutr(fine):
        """지점 8 오른쪽 가림막 위로 지붕만 보이는 적갈색 지붕 세 동(남북으로 누운 한 동은 hutq). 원점은 앞 동의 남서 모서리, d 는 동쪽. 자리와 크기, 지붕 색은 참고 자료, 높이는 어림"""
        s = Shell(fine); hut(s, -8, 0, 0, 29, 2.9, 3.6); hut(s, -8, 0, 31.5, 57.5, 2.9, 3.6); hut(s, 6.5, 14.8, 18, 44, 5., 5.8, True); return s

    def hutq(fine):
        """지점 8 오른쪽의 남북으로 누운 적갈색 지붕 동. 원점은 남서 모서리, d 는 북쪽"""
        s = Shell(fine); hut(s, 0, 8.3, 0, 31, 2.9, 3.6); return s

    def hutn(fine):
        """지점 7 과 8 사이 오른쪽의 적갈색 지붕 두 동: 길을 따라 선 것과 그 뒤로 동쪽을 향해 누운 것은 hutp. 원점은 남서 모서리. 자리와 지붕 색은 참고 자료, 높이와 창은 어림"""
        s = Shell(fine); hut(s, 0, 9, 0, 28, 2.9, 3.7); return s

    def hutp(fine): s = Shell(fine); hut(s, -8, 0, 0, 38, 2.9, 3.7); return s

    def cream(fine):
        """지점 8 오른쪽 가림막 뒤의 크림색 2층 조립식 건물. 원점은 남서 모서리(길 쪽 가까운 모서리), d 는 동쪽으로 건물을 따라간다. 참고 자료에서 잰 것: 가까운 모서리의 방향, 서쪽 벽 폭 약 8m, 한쪽으로 오르는 지붕(4.7m 에서 6.0m), 2층 복도와 난간, 바깥 계단, 창 셋. 어림: 자리와 길이 68m, 가림막에 가린 1층, 뒤쪽"""
        s = Shell(fine); X, D, L0, H0, B = -8.2, 68., 4.7, 6., -1.3; CR = T('#c3c3a8'); f = sides(s, X, B, 0, D); RAIL = M('#3f3b38')
        for k, L in (('s', B - X), ('n', B - X), ('e', D), ('w', D)):
            f[k].rect(0, L, -1.5, L0, 'panel', CR, mod=30, step=12); [f[k].line(i * 1.6, 2.6, L0, .03, '#b3b097') for i in range(1, int(L / 1.6) if fine else 0)]; f[k].rect(0, L, 2.45, 2.62, 'steel', M('#dad9c4'), .03, flat=True)
        for d, k in ((0, -1), (D, 1)): s.quad([(X, L0, d), (0, L0, d), (0, H0, d), (X, L0 + .05, d)], (0, 0, k), 'panel', CR, flat=True)
        s.quad([(0, L0 + .0, 0), (0, L0, D), (0, H0, D), (0, H0, 0)], (1, 0, 0), 'panel', T('#d3d2bd'), step=12); s.quad([(B, L0, 0), (0, L0, 0), (0, L0, D), (B, L0, D)], (0, -1, 0), 'panel', T('#a7a690'), step=12)
        s.quad([(X - .15, L0 + .06, -.15), (.1, H0 + .06, -.15), (.1, H0 + .06, D + .15), (X - .15, L0 + .06, D + .15)], (-.16, 1, 0), 'rib', T('#7d4436'), step=12); s.bar((X - .15, L0 + .02, -.12), (.1, H0 + .02, -.12), .08, .14, 'steel', M('#4d4a45'))
        a = f['s']; a.glaze(4.75, 5.6, 3.55, 4.35, 2, [1], '#eceee9', '#8b9ba8', bar=.05); a.glaze(1.75, 2.6, 4.0, 4.3, 2, [1], '#eceee9', '#30383b', bar=.05)
        s.box((B, 2.45, 0), (0, 2.6, D), 'steel', M('#8b8b80'), flat=True)
        for i in range(int(D / 6.5)):
            q = 2 + 6.5 * i; f['e'].rect(q, q + .9, 2.62, 4.5, 'steel', M('#e2e3da'), .02, flat=True); f['e'].rect(q + 2, q + 3.4, 3.5, 4.3, 'steel', M('#4a5559'), .02, flat=True); s.box((-.12, -1, q - .06), (0, L0, q + .06), 'steel', M('#d6d5c2'), skip='tb', flat=True)
        for y in ((2.9, 3.2, 3.6) if fine else (3.25, 3.6)): s.bar((-.05, y, 0), (-.05, y, D), .05, .05, 'steel', RAIL)
        for i in range(int(D / 1.3) if fine else 0): s.box((-.08, 2.6, 1.3 * i), (-.03, 3.6, 1.3 * i + .05), 'steel', RAIL, skip='tb', flat=True)
        # 서쪽 벽 앞 계단: 북쪽에서 올라와 모서리의 참에 닿는다
        s.box((B - .3, 2.45, -1.2), (0, 2.6, 0), 'steel', M('#4a4744'), flat=True); s.bar((B - .3, 2.5, -.6), (B - 3.6, 0, -.6), 1.0, .14, 'steel', M('#4a4744'))
        for d in (-1.15, -.05):
            if d < -1: s.bar((B - .3, 3.55, d), (0, 3.55, d), .05, .05, 'steel', RAIL)
            s.bar((B - .3, 3.55, d), (B - 3.6, 1.05, d), .05, .05, 'steel', RAIL)
            for i in range(9 if fine else 0): x, y = B - .3 - 3.3 * i / 8, 2.5 - 2.5 * i / 8; s.box((x - .02, y, d - .02), (x + .02, y + 1.05, d + .02), 'steel', RAIL, skip='tb', flat=True)
        s.bar((-.05, 3.55, -1.15), (-.05, 3.55, 0), .05, .05, 'steel', RAIL); return s

    def arbor(fine):
        """지점 28 화장실 너머의 크림색 목재 쉼터. 원점은 화장실과 같은 길 가운데, d 는 카메라에서 앞으로. 참고 자료에서 잰 것: 앞줄 기둥의 옆 거리 7.5m, 앞쪽 끝 61m, 먼 끝 약 88m, 바닥 단 0.45m 와 계단 세 단, 지붕 높이 3.2m, 살을 얹은 평평한 지붕. 어림: 깊이 3.5m, 기둥 간격, 뒷줄"""
        s = Shell(fine); X0, X1, D0, D1, Y, H = 7.5, 11., 61., 88., .45, 3.2; W = M('#e9e2cb'); R_ = M('#e6d2a0')
        s.box((X0 - .2, -.6, D0 - .3), (X1 + .3, Y, D1 + .3), 'concrete', P_('#b4b3ab'), skip='b', step=3)
        for i in range(2): s.box((X0 - .2 - .36 * (2 - i), -.6, D0 - .3), (X0 - .2 - .36 * (1 - i), .15 * (i + 1), D1 + .3), 'concrete', P_('#c2c1b9'), skip='b', step=6)
        n = 6
        for i in range(n + 1):
            d = D0 + (D1 - D0) * i / n
            for x in (X0 + .1, X1 - .1): s.box((x - .08, Y, d - .08), (x + .08, H - .3, d + .08), 'steel', W, skip='tb', flat=True)
            s.box((X0 - .3, H - .3, d - .06), (X1 + .3, H - .12, d + .06), 'steel', W, flat=True)
            if i < n and i % 2: s.box((X1 - .75, Y + .4, d + .5), (X1 - .3, Y + .46, d + 4), 'wood', tuple(v * .9 for v in W), flat=True); [s.box((X1 - .7, Y, d + k), (X1 - .35, Y + .4, d + k + .08), 'steel', M('#8d8f8c'), skip='tb', flat=True) for k in (.8, 3.6)]
        for x in (X0 + .1, (X0 + X1) / 2, X1 - .1): s.box((x - .05, H - .14, D0 - .4), (x + .05, H, D1 + .4), 'steel', W, flat=True)
        m = 68 if fine else 0
        for i in range(m): d = D0 - .35 + (D1 - D0 + .7) * i / (m - 1); s.box((X0 - .35, H, d - .035), (X1 + .35, H + .12, d + .035), 'steel', R_, flat=True)
        if not fine: s.box((X0 - .35, H, D0 - .4), (X1 + .35, H + .1, D1 + .4), 'steel', R_, flat=True)
        return s

    def cabin(fine):
        """지점 20: 갈색 골판 단층과 통나무풍 부스. 원점은 길 가운데, d 는 카메라에서 앞으로. 잰 것: 본채 4.5 x 4.9m 높이 4.7m, 세로 창 둘, 양여닫이문, 앞 콘크리트 단, 지붕 환기통, 부스 2.25 x 2.07m 와 지붕, 창살 창, 계량기. 바닥은 길보다 0.75m, 0.55m 높다"""
        s = Shell(fine); q = s.quad; b = s.box; BR = tuple(c / .62 for c in lin('#75604a')); X0, X1, D0, D1, Y = 3.55, 8.0, 17.6, 22.5, .75; H = Y + 4.7; uv = lambda a, h: (a / .46, h / 1.)
        def clad(P, k, along): q(P, k, 'rib', BR, uv=[uv(*c) for c in along], step=1.2)
        fx = lambda x0, x1, y0, y1, d=D0, k=-1: clad([(x0, y0, d), (x1, y0, d), (x1, y1, d), (x0, y1, d)], (0, 0, k), [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        fd = lambda d0, d1, y0, y1, x=X0, k=-1: clad([(x, y0, d0), (x, y0, d1), (x, y1, d1), (x, y1, d0)], (k, 0, 0), [(d0, y0), (d1, y0), (d1, y1), (d0, y1)])
        dx0, dx1, dh = 4.05, 5.6, Y + 2.1; fx(X0, dx0, -.6, H); fx(dx0, dx1, dh, H); fx(dx1, X1, -.6, H); fx(dx0, dx1, -.6, Y)
        sl = ((17.95, 18.65), (21.2, 21.95)); lo, hi = Y + 1.0, Y + 2.95; e = [D0, *[c for p in sl for c in p], D1]
        for i in range(0, 6, 2): fd(e[i], e[i + 1], -.6, H)
        for a, c in sl:
            fd(a, c, -.6, lo); fd(a, c, hi, H); g = Face(s, (X0 + .12, 0, c), (0, -1), (-1, 0)); g.glaze(0, c - a, lo, hi, 1, [1], '#2b2623', '#1b2126', bar=.05, deep=.03)
            for P, k in ((((a, lo), (c, lo)), (0, 1, 0)), (((a, hi), (c, hi)), (0, -1, 0)), (((a, lo), (a, hi)), (0, 0, 1)), (((c, lo), (c, hi)), (0, 0, -1))): q([(X0, P[0][1], P[0][0]), (X0, P[1][1], P[1][0]), (X0 + .12, P[1][1], P[1][0]), (X0 + .12, P[0][1], P[0][0])], k, 'steel', M('#4a3b31'), flat=True)
        fd(D0, D1, -.6, H, X1, 1); fx(X0, X1, -.6, H, D1, 1); roof(s, X0, X1, D0, D1, H - .1, '#8d8f8e'); coping(s, X0, X1, D0, D1, H, '#8a4a38', .16, .09)
        # 문: 두 짝, 12cm 안쪽
        z = D0 + .1
        for x0, x1 in ((dx0, 4.82), (4.83, dx1)): b((x0 + .03, Y, z), (x1, dh - .04, z + .05), 'steel', M('#5d3f3c'), skip='f', flat=not fine)
        for a, c in (((dx0, Y, D0 - .02), (dx0 + .05, dh, z)), ((dx1 - .05, Y, D0 - .02), (dx1, dh, z)), ((dx0, dh - .06, D0 - .02), (dx1, dh, z))): b(a, c, 'steel', M('#4a302e'), flat=True)
        if fine:
            for x in (4.74, 4.91): b((x - .018, Y + .93, z - .07), (x + .018, Y + 1.03, z), 'steel', M('#c9c9c3'), flat=True)
            b((4.70, Y + 1.2, z - .03), (4.78, Y + 1.42, z), 'steel', M('#d9d9d3'), flat=True)
        b((4.16, dh + .12, D0 - .05), (5.44, dh + .56, D0), 'steel', M('#2c50b0'), skip='f', flat=True); b((4.17, dh + .13, D0 - .055), (4.56, dh + .55, D0 - .05), 'steel', M('#dfe5ea'), skip='f', flat=True)     # 표지판(글자 없음)
        b((3.6, -.4, 16.1), (6.3, Y - .06, D0), 'concrete', P_('#b9b9b2'), skip='f', step=1)
        for i in range(10 if fine else 6):                         # 지붕 위 스테인리스 환기통(누운 통)
            n = 10 if fine else 6; t = [i * math.tau / n, (i + 1) * math.tau / n]; P = [(y_ * .2, z_ * .2) for y_, z_ in ((math.cos(k), math.sin(k)) for k in t)]; mid = (t[0] + t[1]) / 2; y0 = H + .46; d = 18.4
            q([(3.75, y0 + P[0][0], d + P[0][1]), (4.5, y0 + P[0][0], d + P[0][1]), (4.5, y0 + P[1][0], d + P[1][1]), (3.75, y0 + P[1][0], d + P[1][1])], (0, math.cos(mid), math.sin(mid)), 'steel', M('#c9cccb', 1.1), flat=True)
            for x, k in ((3.75, -1), (4.5, 1)): q([(x, y0, d), (x, y0 + P[0][0], d + P[0][1]), (x, y0 + P[1][0], d + P[1][1]), (x, y0 + P[1][0], d + P[1][1])], (k, 0, 0), 'steel', M('#4d5253'), flat=True)
        # 부스
        x0, x1, d0, d1, y = 7.45, 9.7, 14.93, 17.0, .55; e = y + 1.94; OR, OD = lin('#c08a52'), lin('#96663f'); wd = lambda c, k=1.: tuple(v * k / q for v, q in zip(c, (.36, .165, .085)))
        def boards(P0, P1, k, y0, y1, c, n):                        # 가로 널. 한 장씩 비스듬히 겹친다
            for i in range(n):
                a, c_ = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; r = 1 + .1 * math.sin(i * 7.3 + P0[0]); o = .03 if fine else 0
                q([(P0[0] + k[0] * o, a, P0[1] + k[1] * o), (P1[0] + k[0] * o, a, P1[1] + k[1] * o), (P1[0], c_, P1[1]), (P0[0], c_, P0[1])], (k[0], .1, k[1]), 'wood', tuple(v * r for v in c), uv=[(0, i / 3), (.85, i / 3), (.85, (i + 1) / 3), (0, (i + 1) / 3)], flat=True)
        for P0, P1, k in (((x0, d0), (x1, d0), (0, -1)), ((x0, d1), (x0, d0), (-1, 0)), ((x1, d0), (x1, d1), (1, 0)), ((x1, d1), (x0, d1), (0, 1))): boards(P0, P1, k, y - .6, y + .92, wd(OR), 8); boards(P0, P1, k, y + .92, e + .1, wd(OD), 9)
        for x in (x0, x1):
            for d in (d0, d1): b((x - .06, y - .6, d - .06), (x + .06, e, d + .06), 'wood', wd(OR, .9), skip='b', flat=True)
        m = (d0 + d1) / 2; rg = e + .5
        for d, k in ((d0 - .38, -1), (d1 + .38, 1)): q([(x0 - .3, e - .08, d), (x1 + .38, e - .08, d), (x1 + .38, rg, m), (x0 - .3, rg, m)], (0, 1, .45 * k), 'wood', wd(lin('#c9a47c')), uv=[(0, 0), (1.1, 0), (1.1, 1.6), (0, 1.6)]); b((x0 - .3, e - .14, d - .02), (x1 + .38, e - .04, d + .02), 'wood', wd(OD), flat=True); q([(x0 - .3, e - .12, d), (x1 + .38, e - .12, d), (x1 + .38, rg - .05, m), (x0 - .3, rg - .05, m)], (0, -1, 0), 'wood', wd(OD, .7), flat=True)
        for x, k in ((x0, -1), (x1, 1)): q([(x, e, d0), (x, e, d1), (x, rg - .05, m), (x, rg - .05, m)], (k, 0, 0), 'wood', wd(OD), flat=True)
        for x in (x0 - .3, x1 + .38):
            for d in (d0 - .38, d1 + .38): s.bar((x, e - .06, d), (x, rg + .02, m), .04, .12, 'wood', wd(OR))
        f = Face(s, (x0, 0, d0 - .035), (1, 0), (0, -1)); f.glaze(.45, 1.58, y + .92, y + 1.76, 2, [1], '#dfe2df', '#3d4c50', bar=.07, deep=.07)
        if fine:
            for i in range(9): f.slab(.45 + .1255 * (i + .5) - .008, .45 + .1255 * (i + .5) + .008, y + .92, y + 1.76, .10, .116, 'steel', M('#e9ecea'), skip='tb')
            for h in (y + 1.18, y + 1.5): f.slab(.45, 1.58, h - .008, h + .008, .10, .114, 'steel', M('#e9ecea'))
            f.slab(1.76, 2.0, y + 1.35, y + 1.71, 0, .14, 'steel', M('#b9beb9')); f.slab(1.8, 1.96, y + 1.5, y + 1.61, .14, .15, 'steel', M('#39424a'))
        g = Face(s, (x0, 0, d1), (0, -1), (-1, 0)); g.slab(.9, 1.67, y, y + 1.76, 0, .06, 'steel', M('#b9bdb8'), skip='b')      # 왼쪽 회색 문
        b((x0 - .75, y - .5, d0 + .3), (x0, y - .02, d0 + 1.5), 'concrete', P_('#b9b9b2'), skip='b', flat=True)
        return s
    kit = dict(T=T, M=M, P_=P_, Face=Face, sides=sides, roof=roof, coping=coping, gable=gable)
    return kit, dict(office=office, yard=yard, stripes=stripes, glass=glass, gables=gables, ribbed=ribbed, row=row, cabin=cabin, huta=huta, hutc=hutc, hutr=hutr, hutq=hutq, hutn=hutn, hutp=hutp, cream=cream, arbor=arbor)
