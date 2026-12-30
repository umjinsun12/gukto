"""아라 18.45~19.65km 고촌 물류단지(지점 65~69). buildings.py 가 불러 쓴다(혼자 돌지 않는다).
좌표: 원점은 지도 바닥꼴의 길 쪽 벽에서 가까운 끝, d 는 그 벽을 따라 앞으로, x 는 오른쪽, y 는 위. 세계에서 서는 자리는 core/house-sites.ts.
바닥꼴은 OpenStreetMap, 벽의 치수는 참고 자료(2025-12)를 그 벽에 펴서 잰 값이다. 간판, 현수막, 전화번호는 만들지 않는다.
길에서 보이지 않는 벽과 참고 자료에 나오지 않는 건물(back)은 모두 어림이다."""


def make(Shell, lin, kit):
    T, M, P_, Face, sides, roof, coping = (kit[k] for k in ('T', 'M', 'P_', 'Face', 'sides', 'roof', 'coping'))
    ONE = [(0, 0), (1, 0), (1, 1), (0, 1)]
    def body(s, x0, x1, d0, d1, H, tint, mod=1.2, y=-3, cap='#c9cccc', top=True):
        """패널 벽 네 면과 지붕, 갓돌"""
        f = sides(s, x0, x1, d0, d1); W, D = x1 - x0, d1 - d0
        for k, L in (('s', W), ('n', W), ('e', D), ('w', D)): f[k].rect(0, L, y, H, 'panel', tint, mod=mod, step=14)
        if top: roof(s, x0, x1, d0, d1, H - .4); coping(s, x0, x1, d0, d1, H, cap)
        return f
    def win(f, a0, a1, h0, h1, n=2, rows=[1], frame='#aeb8bb', low='#3b4a50', bar=.07, k=.02):
        if f.s.fine: (Face(f.s, f.at(0, 0, k), f.u, f.n) if k > .02 else f).glaze(a0, a1, h0, h1, n, rows, frame, low, bar=bar, deep=.07)  # 덧댄 색판(k .03) 앞으로
        else: f.rect(a0, a1, h0, h1, 'glass', lin(low), k, uv=ONE, flat=True)
    def dock(f, a0, a1, h=4.6, y=0.):  # 하역장 문
        f.rect(a0, a1, y, y + h, 'rib', T('#8b979c'), .03, uv=[(0, 0), (0, 4), (4, 4), (4, 0)], flat=True)
        if f.s.fine: f.slab(a0 - .15, a0, y, y + h + .15, 0, .1, 'steel', M('#59646a')); f.slab(a1, a1 + .15, y, y + h + .15, 0, .1, 'steel', M('#59646a')); f.slab(a0, a1, y + h, y + h + .15, 0, .1, 'steel', M('#59646a'))

    def tj(fine):
        """지점 65 왼쪽의 흰 창고(길에서 26도 틀어져 있다). 잰 것: 앞 동 높이 29.3m 와 21m 에서 끝나는 모서리, 푸른 세로줄 둘, 청록 유리 띠, 뒤 동 높이 30.8m, 창 띠 네 줄, 10m 간격 홈통, 1층의 푸른 하역장과 흰 기둥. 어림: 앞 동의 0~8m, 뒤쪽 동"""
        s = Shell(fine); W = T('#dfe5e8'); f = body(s, -101, 0, -11, 21, 29.3, W, 1.1); e = f['e']; o = 11
        for a, w in ((o + 11.3, .5), (o + 20.6, .55), (o - 4, .5)): e.slab(a - w / 2, a + w / 2, -1, 29.2, 0, .12, 'steel', M('#4d86b8'), skip='b')
        win(e, o + 17.5, o + 19, 4.4, 28, 2, [1] * 12, '#3f8d92', '#2f7d84', .09); e.rect(o + 8.6, o + 11, 25.2, 27.6, 'rib', T('#c3cacd'), .03, uv=[(0, 0), (0, 2), (2, 2), (2, 0)], flat=True)
        e.rect(0, o + 20.3, -1, 2.6, 'panel', T('#a9c9e0'), .03, mod=1.1); [dock(e, a, a + 3.6, 4.2) for a in (o - 8.5, o + 1.2, o + 5.6)]
        b = body(s, -101, -9, 21, 70, 30.8, W, 1.1, y=11.2); q = b['e']; L = 49
        for i in range(4):
            y = 13.8 + 4.72 * i
            for a, c in ((3.2, 9), (9.4, 19), (19.4, 29), (29.4, 39), (39.4, 48)): win(q, a, c, y, y + .85, round((c - a) / 1.2), [1], '#7fa9ac', '#4f8a90', .06)
        for a in (9.2, 19.2, 29.2, 39.2): q.slab(a - .12, a + .12, 11.4, 30.4, 0, .22, 'steel', M('#c5cbce')); fine and q.slab(a - .3, a + .3, 30.1, 30.6, 0, .4, 'steel', M('#b4bbbe'))
        # 1층: 2.4m 안쪽의 푸른 벽, 앞줄 흰 기둥, 천장
        s.quad([(-9, 11.2, 21), (-11.4, 11.2, 21), (-11.4, 11.2, 70), (-9, 11.2, 70)], (0, -1, 0), 'steel', M('#c9c4b4'), step=14); g = Face(s, (-11.4, 0, 21), (0, 1), (1, 0)); g.rect(0, L, -3, 11.2, 'panel', T('#3f7fae'), mod=1.4)
        for i in range(5): a = 8.2 + 9.7 * i; s.box((-9.9, -3, 21 + a - .5), (-9, 11.2, 21 + a + .5), 'panel', T('#e2e4e2'), skip='tb', flat=False); s.box((-8.98, 1.2, 21 + a - .2), (-8.9, 11, 21 + a + .2), 'steel', M('#cfd4d5'), skip='tb', flat=True)
        for i in range(10): a = 1. + 4.85 * i; g.rect(a, a + 3.6, 1.1, 7, 'steel', M('#20282d'), .03, flat=True); g.slab(a - .1, a + 3.7, 7, 7.25, 0, .25, 'steel', M('#dfe2e1'))
        s.box((-9.6, -3, 21), (-8.2, 1.1, 70), 'concrete', P_('#a9adac'), skip='b', step=6)
        f = sides(s, -101, -9, 21, 70); f['n'].rect(0, 92, -3, 11.2, 'panel', W, mod=1.1); f['w'].rect(0, 49, -3, 11.2, 'panel', W, mod=1.1); body(s, -101, -18, 70, 91, 29, W, 1.1); return s

    def bike(fine):
        """지점 65 오른쪽의 푸른 벽과 회색 벽 건물. 잰 것: 높이 13.7m, 푸른 앞벽, 붉은 차양, 옆벽의 창 네 묶음. 어림: 앞벽의 먼 쪽, 뒤쪽"""
        s = Shell(fine); H = 13.7; BL, G, RD = T('#8fa9d4'), T('#c6cacc'), M('#a83243'); f = body(s, 0, 23, -6, 72, H, G, 1.6, cap='#d8dadb'); w, n = f['w'], f['s']; at = lambda d: 72 - d
        w.rect(0, 78, -3, H, 'panel', BL, .02, mod=1.6); s.quad([(0, H, -6), (23, H, -6), (11.5, H + .5, -6), (11.5, H + .5, -6)], (0, 0, -1), 'panel', G, flat=True)
        for d in (-1.8, -4.3): win(w, at(d + 1.15), at(d), 7.2, 10, 1, [1, 1, 1], '#c8cfd4', '#5f7f80', .08)
        w.slab(at(-.8), at(-5.3), 5.4, 6., 0, 1.3, 'steel', RD); win(w, at(-1.6), at(-4.9), -.2, 5, 4, [2, 1], '#8d989c', '#2e3b40', .08)
        for d0, d1 in ((3, 10), (22, 36), (42, 56)): w.slab(at(d1), at(d0), 6.8, 7.4, 0, 1.6, 'steel', RD); [dock(w, at(d0 + 1.2 + 4.4 * i + 3.4), at(d0 + 1.2 + 4.4 * i), 4.8) for i in range(int((d1 - d0) / 4.5))]
        for i in range(12): win(w, at(6 + 5.4 * i + 3.2), at(6 + 5.4 * i), 9.4, 10.2, 3)
        for a, c in ((6.1, 9.9), (12.1, 16)):
            for y in (9., 4.): win(n, a, c, y, y + .85, 4)
        n.slab(11.1, 11.25, -1, H, 0, .12, 'steel', M('#a4abae')); n.slab(.05, .3, -1, H - .8, 0, .2, 'steel', M('#7e878c')); return s

    def tower(fine):
        """지점 66 의 유리와 올리브색 탑, 그 앞쪽의 낮은 흰 동. 잰 것: 낮은 동 높이 16.8m 와 푸른 세로창, 유리벽 14.4~22.7m, 올리브색 벽 22.7~35.5m, 높이 28.5m, 층마다 짙은 유리, 가는 세로창 셋, 오른쪽 넓은 창. 어림: 트럭에 가린 아래 두 층, 뒤쪽"""
        s = Shell(fine); W = T('#a9adab'); f = body(s, -62, 0, 0, 14.4, 16.8, W, 4.2); e = f['e']; body(s, -62, -1, 35.5, 46, 14, W, 3)
        for h in (4.2, 7.4, 11.9): e.slab(0, 14.4, h - .05, h + .05, 0, .04, 'steel', M('#8f9694'))
        for a in (1.3, 3.3, 9.3, 10.4, 14.2): e.line(a, .2, 16.6, .05, '#8f9694')
        for a, c, n in ((.4, .9, 1), (2.0, 2.6, 1), (4.7, 6.4, 2), (7.4, 8.2, 1), (11.3, 11.8, 1), (12.8, 13.4, 1)): win(e, a, c, .4, 16.2, n, [1.4, 1, 1.4, 1, 1.4, 1], '#56707c', '#3f86b0', .07)
        for i in range(12): [win(f['s'], 58 - 4.8 * i, 60 - 4.8 * i, y, y + 2.4, 2, [1], '#8f9694', '#3f7fa8') for y in (3, 8.3, 12.8)]
        # 유리 탑: 1m 칸, 한 층 4m 를 두 줄로. 층마다 두 묶음이 짙다
        X, H, D0, D1, DM = .6, 28.5, 14.4, 35.5, 22.7; g = sides(s, X - 27, X, D0, D1); q = g['e']; roof(s, X - 27, X, D0, D1, H - .4); coping(s, X - 27, X, D0, D1, H, '#4c5a45', .3, .2)
        dark = lambda i, j: .42 if j % 2 == 1 and (i in (1, 2, 3) or i in (5, 6, 7)) else .9 + .13 * ((i * 7 + j * 3) % 4) / 3
        if fine: q.glaze(0, DM - D0, .2, H, 8, [1.9, 2.1] * 7, '#1f4a66', '#2f7fae', bar=.09, deep=.08, vary=.05, tone=dark)
        else: q.rect(0, DM - D0, -3, H, 'glass', lin('#2b719c'), uv=[(0, 0), (8, 0), (8, 14), (0, 14)]); [q.rect(a, c, 4 * i + 2.2, 4 * i + 4.1, 'glass', lin('#1c4763'), .02, uv=ONE, flat=True) for i in range(7) for a, c in ((1.04, 4.1), (5.2, 8.3))]; [q.rect(0, DM - D0, 4 * i + h, 4 * i + h + .1, 'steel', M('#1f4a66'), .03, flat=True) for i in range(7) for h in (.2, 2.1)]
        OL = T('#4d5433'); q.rect(DM - D0, D1 - D0, -3, H, 'panel', OL, mod=.95); q.rect(0, DM - D0, -3, .2, 'steel', M('#4c565a'))
        if fine: [q.line(DM - D0 + 1.2 * i, 0, H, .05, '#6d734a') for i in range(1, 11)]; [q.slab(DM - D0, D1 - D0, 1.9 * i, 1.9 * i + .05, 0, .02, 'steel', M('#6d734a')) for i in range(1, 15)]
        for a in (8.4, 11.1, 14.2): win(q, a, a + .55, 3, 25.3, 1, [1] * 11, '#9fb0b4', '#2f6f9e', .07, .03)
        for i in range(6): win(q, 15.9, 20., 3.8 + 3.95 * i, 5.5 + 3.95 * i, 4, [1], '#4d5a3a', '#3f7fae', .08, .03)
        g['s'].rect(0, 27, -3, H, 'panel', OL, mod=.95); g['n'].rect(0, 27, -3, H, 'panel', OL, mod=.95); g['w'].rect(0, D1 - D0, -3, H, 'panel', OL, mod=.95)
        for i in range(6): [win(g['n'], a, a + 3.2, 3.8 + 3.95 * i, 5.5 + 3.95 * i, 3, [1], '#4d5a3a', '#3f7fae') for a in (2, 8, 14, 20)]
        return s

    def bend(fine):
        """지점 66 정면 왼쪽, 길이 굽는 모퉁이의 흰 창고. 잰 것: 높이 약 18m, 세로 이음. 바닥꼴의 휜 앞벽은 지도에서. 어림: 창과 문"""
        s = Shell(fine); P = [(-59, -23), (-26, -68), (-20, -64), (-12, -50), (-5, -33), (-1, -15), (0, 0), (0, 12), (-1, 19), (-59, 19)]; H = 18.; W = T('#cdd1d1')
        for i, (p, q) in enumerate(zip(P, P[1:] + P[:1])):
            L = ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) ** .5; u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); f = Face(s, (p[0], 0, p[1]), u, (u[1], -u[0])); f.rect(0, L, -3, H, 'panel', W, mod=1.2); f.slab(0, L, H - .1, H + .15, 0, .1, 'steel', M('#aab0b1'))
            for k in range(1, int(L / 6)): f.line(6 * k, 0, H, .08, '#8b9396')
            if 1 < i < 8 and L > 9: win(f, 1.5, L - 1.5, 13.2, 14.2, round(L / 1.6)); [dock(f, 1.6 + 5.4 * k, 5.2 + 5.4 * k) for k in range(int((L - 2) / 5.4))]
        s.quad([(-59, H - .3, -23), (-26, H - .3, -68), (0, H - .3, 0), (-1, H - .3, 19)], (0, 1, 0), 'steel', M('#9ba1a2'), flat=True); s.quad([(-59, H - .3, -23), (-1, H - .3, 19), (-59, H - .3, 19), (-59, H - .3, 19)], (0, 1, 0), 'steel', M('#9ba1a2'), flat=True)
        s.quad([(-26, H - .3, -68), (-20, H - .3, -64), (-12, H - .3, -50), (0, H - .3, 0)], (0, 1, 0), 'steel', M('#9ba1a2'), flat=True); s.quad([(-12, H - .3, -50), (-5, H - .3, -33), (-1, H - .3, -15), (0, H - .3, 0)], (0, 1, 0), 'steel', M('#9ba1a2'), flat=True); return s

    def corner(fine):
        """지점 66 오른쪽의 흰 창고. 잰 것: 가까운 옆벽(지도의 북서쪽 벽)과 높이 약 23m. 참고 자료가 흐려 창과 이음은 어림"""
        s = Shell(fine); H = 23.; W = T('#bfc3c4'); f = body(s, 0, 40, 0, 54, H, W, 1.3); body(s, 37, 50, -10, 54, H - 2, W, 1.3)
        for k, L in (('s', 37), ('w', 54)):
            for i in range(int(L / 4.2)): f[k].slab(4.2 * i + 1.2, 4.2 * i + 1.5, 6.2, H - .6, 0, .12, 'steel', M('#9aa2a5')); win(f[k], 4.2 * i + 2.2, 4.2 * i + 3.4, 13.5, 17, 1, [1, 1], '#8e989b', '#4a565b')
            f[k].slab(0, L, 5.4, 6., 0, 1.4, 'steel', M('#7c878b')); [dock(f[k], 1.5 + 6 * i, 6 + 6 * i, 4.6) for i in range(int(L / 6))]
        return s

    def dark(fine):
        """지점 67 오른쪽의 짙은 창 칸 창고(길이 216m). 잰 것: 높이 33.6m, 폭 5.4m 의 짙은 칸과 5.5m 흰 벽, 6.7m 마다 밝은 띠창, 갈색 처마 8~9.3m, 짙은 아래층. 지점 66 에서 보이는 북서쪽은 가로로 이어진 짙은 띠. 어림: 두 모습이 바뀌는 자리(110m), 뒤쪽"""
        s = Shell(fine); H = 33.6; W = T('#e2e5e6'); DK = T('#4d5458'); f = body(s, 0, 100, 0, 216, H, W, 1.5); w, n = f['w'], f['s']; body(s, 100, 197, 161, 216, H, W, 1.5)
        for i in range(10):
            a = 2.4 + 10.9 * i; w.rect(a, a + 5.4, 10.8, 31.2, 'panel', DK, .03, mod=1.6)
            for y in (12.1, 19.8, 27.5): win(w, a, a + 5.4, y, y + 1.05, 6, [1], '#8d9699', '#b4bcbe', .06, .05)
        for f_, a0, a1 in ((w, 110, 214), (n, 2, 98)):
            for y in (10.8, 17.6, 24.4): f_.rect(a0, a1, y, y + 3.6, 'panel', DK, .03, mod=1.6); win(f_, a0 + 1, a1 - 1, y + 1.2, y + 2.3, round((a1 - a0) / 3.2), [1], '#6d777b', '#39454b', .08, .05)
        for f_, L in ((w, 216), (n, 100)):
            f_.rect(0, L, -3, 8, 'panel', DK, .03, mod=1.6); f_.slab(0, L, 8, 9.2, 0, 1.8, 'steel', M('#7a4d40'), flat=not fine)
            for i in range(int(L / 10.9)): dock(f_, 3 + 10.9 * i, 7 + 10.9 * i, 5.2)
        return s

    def louver(fine):
        """지점 67 왼쪽의 베이지 세로판 창고. 지도에는 없고 옆 창고(지도에 있음)의 앞벽 선에 맞는다. 잰 것: 높이 16.5m, 먼 끝 103.7m, 72m 부터의 판과 틈의 자리, 틈 안의 연두색 틀, 남색 가림천, 붉은 안전망(공사 중 모습). 어림: 72m 앞쪽의 판, 가림벽 뒤 아래층, 깊이"""
        s = Shell(fine); H, D0, D1 = 16.5, 44., 103.7; f = body(s, -46, -.6, D0, D1, H - .5, T('#8c9a72'), 2, cap='#b9b39f'); BE = T('#d8cfba'); LM = M('#9fb95c')
        cut = [(47.5, 48.3), (51, 52.4), (54.4, 55), (58.2, 59), (61.2, 62.6), (64.6, 65.2), (68.4, 69), (72.2, 73), (75.7, 76.2), (77.3, 78.7), (79.7, 80.5), (81.6, 82.4), (85.6, 86.3), (89.2, 90), (92.1, 92.6), (94.6, 95), (97.2, 98.6)]
        e = Face(s, (-.58, 0, 0), (0, 1), (1, 0)); e.rect(D0, D1, 0, H - .6, 'steel', M('#1d2326'), .02, step=14)
        for y, h in ((14.6, .35), (15.3, .3), (7.2, .8), (0.2, .4)): e.slab(D0, D1, y, y + h, 0, .2, 'steel', LM)
        for i, (a, c) in enumerate(cut): e.rect(a - .2, c + .5, 10, 14.5, 'steel', M('#2c3350'), .12, flat=True); i % 5 != 4 and e.rect(a - .2, c + .5, 8.2, 10, 'steel', M('#8d2f38'), .1, flat=True)
        p = [D0] + [v for q in cut for v in q] + [D1]
        for a, c in zip(p[::2], p[1::2]):
            n = max(2, round((c - a) / .22)); s.box((-.6, 0, a), (0, H + .2, c), 'rib', BE, skip='lbrnf', flat=True); s.quad([(0, 0, a), (0, 0, c), (0, H + .2, c), (0, H + .2, a)], (1, 0, 0), 'rib', BE, uv=[(0, 0), (n * .5, 0), (n * .5, 6), (0, 6)], step=6)
            for d, k in ((a, -1), (c, 1)): s.quad([(-.6, 0, d), (0, 0, d), (0, H + .2, d), (-.6, H + .2, d)], (0, 0, k), 'steel', M('#aaa28f'), flat=True)
        for k in range(12): s.box((-45 + 3.7 * k, 0, D1), (-42.4 + 3.7 * k, H, D1 + .8), 'rib', BE, skip='b', flat=True)
        return s

    def back(x0, x1, d0, d1, H, tint, wing=None, front='e'):
        def go(fine):
            """참고 자료에 나오지 않는 창고. 바닥꼴만 지도에서 왔고 높이, 창, 문은 모두 어림이라 수수하게 둔다"""
            s = Shell(fine); f = body(s, x0, x1, d0, d1, H, T(tint), 1.3); wing and body(s, *wing, T(tint), 1.3)
            for k, L in ((front, d1 - d0), ('s', x1 - x0), ('n', x1 - x0)):
                for i in range(int((L - 3) / 6)): win(f[k], 2.4 + 6 * i, 6 + 6 * i, H * .72, H * .72 + 1., 3); dock(f[k], 2.4 + 6 * i, 6 + 6 * i, 4.4)
                if fine: f[k].slab(0, L, 5.2, 5.5, 0, 1.2, 'steel', M('#8f999d')); [f[k].slab(q - .1, q + .1, 0, H - .3, 0, .16, 'steel', M('#b7bdbf'), skip='tb') for q in (1.2, L - 1.2)]
            return s
        return go

    def cold(fine):
        """지점 67 정면 오른쪽의 흰 창고(가까운 옆벽과 긴 앞벽). 잰 것: 높이 32m, 옆벽 왼쪽 위의 회색 띠, 짧은 창 둘, 10.5m 높이의 띠창, 주황 처마 줄 8.8~9.5m, 오른쪽 회색 벽. 앞벽의 회색 돌출부 두 곳은 참고 자료의 윤곽에서. 어림: 앞벽의 창, 뒤쪽"""
        s = Shell(fine); H = 32.; W, G = T('#c9cdd0'), T('#8b949b'); f = body(s, 0, 48, 0, 111, H, W, 1.3); n, w = f['s'], f['w']; at = lambda d: 111 - d
        n.rect(0, 12.6, 24.8, 29.4, 'panel', G, .02, mod=1.5); n.rect(37.5, 48, 9.7, 24.2, 'panel', G, .02, mod=1.5); n.slab(12.4, 12.7, 0, H, 0, .1, 'steel', M('#a4abaf'))
        for y in (20.7, 15.2): win(n, 3, 10, y, y + .85, 6)
        win(n, 13.4, 25.2, 10.5, 11.4, 10); win(n, 25.8, 37, 10.5, 11.4, 10); n.slab(0, 48, 8.7, 9.4, 0, 1.6, 'steel', M('#c0683a')); n.rect(0, 48, -3, 8.7, 'panel', T('#7d868b'), .02, mod=1.4); [dock(n, 2 + 5.8 * i, 6.2 + 5.8 * i, 5) for i in range(8)]
        for d, D in ((1, 8), (52, 60)): s.box((-3.2, -3, d), (0, H - .8, d + D - 1), 'panel', G, skip='rb', step=6); w_ = Face(s, (-3.2, 0, d + D - 1), (0, -1), (-1, 0)); win(w_, 2.6, 3.8, 25, 27, 1, [1, 1])
        for i in range(8): a = at(13 + 4.6 * i + 3); [win(w, a, a + 2.4, y, y + 1, 2) for y in (11, 18, 25)]
        for i in range(10): a = at(64 + 4.6 * i + 3); [win(w, a, a + 2.4, y, y + 1, 2) for y in (11, 18, 25)]
        w.slab(0, 111, 8.7, 9.4, 0, 1.6, 'steel', M('#c0683a')); [dock(w, 2 + 6.4 * i, 6.4 + 6.4 * i, 5) for i in range(16)]; return s

    def bluend(fine):
        """지점 68 오른쪽의 큰 건물. 잰 것: 높이 31.6m, 먼 끝 모서리 7.5m 를 감싼 푸른 유리, 층마다 작은 창 줄, 7.5m 높이의 필로티와 10.8m 간격의 흰 기둥. 참고 자료가 흐려 창의 크기는 어림. 어림: 가까운 쪽 절반, 뒤쪽"""
        s = Shell(fine); H, D = 31.6, 101.5; W = T('#c3c6c6'); f = body(s, 0, 96, 0, D, H, W, 1.8, y=7.5); w, n = f['w'], f['n']; at = lambda d: D - d
        for f_, a in ((w, 0), (n, 88.5)):
            if fine: f_.glaze(a, a + 7.5, 9.8, H - .1, 6, [1] * 11, '#2b6789', '#3a93c4', bar=.09, deep=.08, vary=.07)
            else: f_.rect(a, a + 7.5, 9.8, H - .1, 'glass', lin('#368ab9'), .03, uv=[(0, 0), (6, 0), (6, 11), (0, 11)])
        for y in (10.7, 18., 25.3):
            for i in range(41): win(w, 9 + 2.2 * i, 10.2 + 2.2 * i, y, y + .85, 1, [1], '#98a1a3', '#4c5a5f', .05)
            for i in range(20): win(n, 2 + 4.2 * i, 4.4 + 4.2 * i, y, y + .85, 2)
        for y in (9.7, 16.6, 24): w.slab(7.5, D, y, y + .1, 0, .05, 'steel', M('#9aa1a2'))
        # 1층 필로티
        s.quad([(0, 7.5, 0), (96, 7.5, 0), (96, 7.5, D), (0, 7.5, D)], (0, -1, 0), 'steel', M('#7c8284'), step=14); g = sides(s, 7, 89, 7, D - 7); [g[k].rect(0, L, -3, 7.5, 'panel', T('#3a4043'), mod=1.6) for k, L in (('s', 82), ('n', 82), ('e', D - 14), ('w', D - 14))]
        for i in range(8): [dock(g['w'], 4 + 10.6 * i, 9.5 + 10.6 * i, 5)]
        for i in range(10): d = D - .8 - 10.8 * i + (0 if i else 0); s.box((.1, -3, max(0, d - .75)), (1.5, 7.5, d + .75), 'panel', T('#d6d8d6'), skip='tb', step=4)
        for i in range(1, 9): s.box((10.6 * i, -3, D - 1.5), (10.6 * i + 1.5, 7.5, D - .1), 'panel', T('#d6d8d6'), skip='tb', step=4)
        return s

    def white(fine):
        """지점 68 오른쪽 건너편의 흰 건물(가까운 옆벽과 길 쪽 벽이 함께 보인다). 잰 것: 모서리 탑 6m 폭 19m 높이와 세로창, 옆벽 높이 16.8m, 띠창 10.8~13.2m, 아래 창, 옥상 난간, 길 쪽 벽의 21m 높은 부분과 두 줄 창. 어림: 옆벽이 휘어 들어가는 정도(곧게 둠), 뒤쪽"""
        s = Shell(fine); W = T('#c4c3bd'); f = body(s, 0, 50, 0, 42, 16.8, W, 5); n, w = f['s'], f['w']; body(s, 0, 27, 12, 60, 20.6, W, 5); q = Face(s, (0, 0, 60), (0, -1), (-1, 0)); at = lambda d: 60 - d
        t = body(s, -.8, 6, -.8, 4.2, 19., W, 5)['s']; win(t, 3.3, 4.3, 5.5, 14.6, 1, [1] * 7, '#8f9a99', '#3f5c5c', .07)
        win(n, 7, 13, 11, 13.2, 8, [1, 2.4], '#a7adab', '#3d484a'); win(n, 15.4, 36, 11, 12.8, 24, [1], '#8b9290', '#454f52'); win(n, 37, 48, 11, 12.8, 13, [1], '#8b9290', '#454f52'); win(n, 8, 13, 4.2, 6, 5); win(n, 19.8, 20.9, 6.3, 8.2, 1); [win(n, 24 + 6 * i, 28 + 6 * i, 3.4, 5.2, 4) for i in range(4)]
        for d in (13.8, 23.4): n.line(d, 0, 16.8, .06, '#a3a49e')
        for i in range(9): a = at(5.4 + 5.9 * i + 4.2); win(q, a, a + 4.2, 11.6, 13.2, 5, [1], '#8b9290', '#4a5456', k=.03); win(q, a, a + 4.2, 4.6, 6.8, 4, [1, 1], '#a7adab', '#4a5456', k=.03)
        for d in (12, 24.8, 41): q.slab(at(d) - .1, at(d) + .1, 0, 20.4, 0, .16, 'steel', M('#a9aaa5'), skip='tb')
        if fine:
            for y in (17.4, 17.9): s.bar((7, y, 1), (13.5, y, 1), .05, .05, 'steel', M('#8f9594')); s.bar((13.5, y, 1), (13.5, y, 9), .05, .05, 'steel', M('#8f9594'))
            for x in (7, 9.2, 11.4, 13.5): s.box((x - .03, 16.7, .97), (x + .03, 17.9, 1.03), 'steel', M('#8f9594'), skip='tb', flat=True)
        return s

    def ribbon(fine):
        """지점 68 왼쪽, 소나무 너머의 둥근 모서리 띠창 건물. 잰 것: 높은 동 24m 와 창, 앞 동 19.5m, 유리 격자 띠 16~19.5m, 그 아래 짙은 띠창, 모서리의 둥근 꺾임. 어림: 나무에 가린 1, 2층, 둥근 모서리의 반지름 8m, 길 쪽 벽의 먼 쪽"""
        import math
        s = Shell(fine); W, G = T('#c3c8ca'), T('#a9b2b7'); f = body(s, -64, -41, 0, 75, 24., W, 1.25); n = f['s']
        for a in (14, 17, 20): win(n, a, a + 2., 19.3, 21.2, 2, [1, 2], '#8e999d', '#46606e')
        win(n, 20, 22, 14.4, 16.2, 2, [1, 2], '#8e999d', '#46606e'); [win(n, 2 + 6 * i, 5 + 6 * i, y, y + 1.8, 3) for i in range(3) for y in (5, 10)]
        R, m = 8., 8 if fine else 4; P = [(-41., 0.)] + [(-R + R * math.sin(math.pi / 2 * i / m), R - R * math.cos(math.pi / 2 * i / m)) for i in range(m + 1)] + [(0., 75.)]; H = 19.5
        for i, (p, q) in enumerate(zip(P, P[1:])):
            L = math.dist(p, q); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); g = Face(s, (p[0], 0, p[1]), u, (u[1], -u[0]))
            g.rect(0, L, 14.6, 15.9, 'panel', G, mod=.65); g.rect(0, L, -3, 12.4, 'panel', W, mod=1.3); c = max(1, round(L / 1.45)); k = [(0, 0), (c, 0), (c, 1), (0, 1)]
            if fine: g.glaze(0, L, 17.6, H, c, [1, 1], '#8f9da3', '#aab9c0', bar=.06, deep=.05, vary=.05); g.glaze(0, L, 15.9, 17.6, c, [1, 1.3], '#8f9da3', '#5f7c88', bar=.06, deep=.05, vary=.12); g.glaze(0, L, 12.4, 14.6, c, [1], '#6d7a80', '#33454d', bar=.07, deep=.05, vary=.1)
            else: g.rect(0, L, 17.6, H, 'glass', lin('#a3b2b9'), uv=k); g.rect(0, L, 15.9, 17.6, 'glass', lin('#5b7681'), uv=k); g.rect(0, L, 12.4, 14.6, 'glass', lin('#33454d'), uv=k)
            g.slab(0, L, H, H + .2, 0, .08, 'steel', M('#b9c0c2')); s.quad([(p[0], H, p[1]), (q[0], H, q[1]), (-41, H, 75), (-41, H, 75)], (0, 1, 0), 'steel', M('#9ba1a2'), flat=True)
            if L > 12: [win(g, 3 + 5.5 * j, 6.4 + 5.5 * j, y, y + 1.9, 3) for j in range(int((L - 5) / 5.5)) for y in (3, 7.8)]
        Face(s, (0, 0, 75), (-1, 0), (0, 1)).rect(0, 41, -3, H, 'panel', W, mod=1.3); return s

    def navy(fine):
        """지점 69 오른쪽의 큰 창고. 길 쪽 긴 벽은 남색과 연두색 판이 번갈아 있다. 잰 것(2026-07, 2025-12 참고 자료): 높이 21m, 판의 경계와 홈통, 끝 모서리 104.7m, 가로창 세 줄, 연두 판의 문. 어림: 먼 옆벽의 판 너비, 가까운 옆벽, 뒤쪽. 현수막은 만들지 않는다"""
        s = Shell(fine); H, D = 21., 104.7; LI, NV = T('#93b53a'), T('#586590'); PIPE = M('#c3c7cc'); f = body(s, 0, 47, 0, D, H, LI, 1.6, cap='#c9ccd0'); w, n, far = f['w'], f['s'], f['n']
        B = [0, 13.2, 26.3, 52, 63, 85, 95.5, D]
        for i in range(0, 7, 2): w.rect(B[i], B[i + 1], -3, H, 'panel', NV, .03, mod=1.6)
        for a in (35.25, 11.75): far.rect(a, a + 11.75, -3, H, 'panel', NV, .03, mod=1.6)
        n.rect(0, 20, -3, H, 'panel', NV, .03, mod=1.6)
        for f_, L in ((w, [.35, 13.2, 26.3, 39, 52, 63, 74, 85, 95.5, D - .35]), (far, [46.6, 35.25, 23.5, 11.75])):
            for a in L: f_.slab(a - .13, a + .13, 0, 19.8, 0, .26, 'steel', PIPE, skip='b'); fine and f_.slab(a - .28, a + .28, 19.8, 20.3, 0, .38, 'steel', PIPE)
        for i in range(7):
            a, b = B[i], B[i + 1]; c = [a + (b - a) / 2] if b - a < 16 else [a + (b - a) * .25, a + (b - a) * .75]
            for q in c:
                for y in (1.1, 8.8, 14.9): (i == 1 and y < 2) or win(w, q - 1.75, q + 1.75, y, y + 1.2, 3, [1], '#a9b0b8', '#4d5a66', k=.05)
        w.rect(17.6, 20.6, 0, 3.6, 'rib', T('#dfe2e0'), .05, uv=[(0, 0), (0, 3), (3, 3), (3, 0)], flat=True)
        if fine: w.slab(17.4, 20.8, 3.6, 3.8, 0, 1., 'steel', M('#c9cdd0')); [w.slab(a, a + .9, .4, 1.3, 0, .4, 'steel', M('#d6d9d8')) for a in (24, 29.2, 41.5)]
        w.slab(0, D, -1, .45, 0, .08, 'concrete', P_('#9a9d9c'))
        for i in range(4):
            for y in (8.8, 14.9): win(far, 4.1 + 11.75 * i, 7.6 + 11.75 * i, y, y + 1.2, 3, k=.05)
        for a in (6, 28): win(n, a, a + 4, 14.6, 15.8, 4, k=.05)
        return s

    def backE(fine):
        """지점 69 왼쪽 뒤의 베이지색 돌벽 6층 건물. 바닥꼴은 지도. 잰 것(2026-07 참고 자료): 높이 29m, 창 24열 6줄, 동쪽 끝의 33.5m 탑. 어림: 가까운 쪽 끝과 뒤쪽, 1층. 깃발과 간판은 만들지 않는다"""
        s = Shell(fine); W = T('#cdbfa6'); D = 59.; H = 29.; f = sides(s, -37, 0, 0, D)
        for k, L in (('s', 37), ('n', 37), ('e', D), ('w', D)): f[k].rect(0, L, -3, H, 'concrete', P_('#c9bda6'), step=7)
        roof(s, -37, 0, 0, D, H - .5); coping(s, -37, 0, 0, D, H, '#b9ac93'); e = f['e']
        for k, n, x0, st in (('e', 24, 2.3, 2.15), ('s', 14, 3.2, 2.2), ('n', 12, 2.2, 2.2)):
            for y in [4.2 + 4.15 * r for r in range(6)]:
                if fine:
                    for c in range(n): win(f[k], x0 + st * c, x0 + st * c + 1.1, y, y + 2.6, 1, [1], '#8e8c84', '#3f4b50', .06)
                else: f[k].rect(x0, x0 + st * (n - 1) + 1.1, y, y + 2.6, 'glass', lin('#6f7470'), .02, uv=[(0, 0), (n, 0), (n, 1), (0, 1)], flat=True)
        for y in (3.4, 28.1): e.slab(0, D, y, y + .3, 0, .18, 'concrete', P_('#b9ac93'))
        t = sides(s, -9, .5, D - 5.5, D + .4)
        for k, L in (('s', 9.5), ('n', 9.5), ('e', 5.9), ('w', 5.9)): t[k].rect(0, L, -3, 33.5, 'concrete', P_('#c3b59b'), step=7)
        roof(s, -9, .5, D - 5.5, D + .4, 33.1); coping(s, -9, .5, D - 5.5, D + .4, 33.5, '#b9ac93')
        for a in (1.2, 2.6, 4.): win(t['e'], a, a + .7, 5, 31, 1, [1] * 8, '#8e8c84', '#46565c', .05)
        for a in (3.3, 5.6): win(t['s'], a, a + .7, 5, 31, 1, [1] * 8, '#8e8c84', '#46565c', .05)
        return s

    def grey18(fine):
        """18.36km 오른쪽의 큰 회색 물류 건물. 바닥꼴은 지도. 잰 것(2026-08 참고 자료): 높이 31m(낮은 쪽 값), 처마의 노란 띠와 양 끝 노란 테, 처마 밑의 어두운 홈과 흰 기둥, 10.6m 간격 홈통, 세로 창 띠의 폭과 높이. 어림: 나무에 가린 1층, 뒤쪽, 태양광 판의 수. 상호는 만들지 않는다"""
        s = Shell(fine); H = 31.; W, YE, BL = T('#d2d6d9'), M('#c9a63c'), T('#8593a2'); f = body(s, 0, 46.4, 0, 46.2, H, W, 1.5, cap='#c9a63c'); g = body(s, 0, 34, 46.2, 63.6, H, W, 1.5, cap='#c9a63c')
        front = Face(s, (0, 0, 63.6), (0, -1), (-1, 0))
        for q, L in ((front, 63.6), (f['s'], 46.4), (g['n'], 34.)):
            q.rect(.9, L - .9, 28.1, 29.7, 'steel', M('#3d4347'), .03, flat=True); q.slab(0, L, 29.7, 30., 0, .3, 'steel', M('#e6e7e4')); q.slab(0, L, 30., H, 0, .45, 'steel', YE); q.slab(0, .9, 0, 30., 0, .45, 'steel', YE); q.slab(L - .9, L, 0, 30., 0, .45, 'steel', YE)
            q.rect(.9, L - .9, -3, 7., 'rib', BL, .03, uv=[(0, 0), (0, 10), (L, 10), (L, 0)], flat=True); q.slab(.9, L - .9, 7., 7.6, 0, .12, 'steel', YE)
            n = round(L / 10.6); b = L / n
            for i in range(1, n): q.slab(b * i - .25, b * i + .25, 28.1, 29.7, 0, .2, 'steel', M('#e6e7e4'), skip='tb'); q.slab(b * i - .11, b * i + .11, 7.6, 28.1, 0, .2, 'steel', M('#c4c9cc'), skip='tb')
            for i in range(2 * n):
                a = b * (i + .5) / 2 - .65
                for y, z, c in ((22.6, 25.6, '#2f7f8a'), (13.3, 18.1, '#2f7f8a')): win(q, a, a + 1.3, y, z, 1, [1, 1], '#aeb8bb', c, k=.03)
                q.rect(a, a + 1.3, 18.1, 22.6, 'steel', M('#7f878d'), .03, flat=True)
        for i in range(5):
            for j in range(3):
                x, d = 5 + 13.4 * j, 5 + 11.2 * i
                if x < 30 or d < 38: s.quad([(x, H + .1, d), (x, H + 1., d + 6), (x + 10, H + 1., d + 6), (x + 10, H + .1, d)], (0, 1, 0), 'steel', M('#26364d'), flat=True)
        return s

    def shed18(fine):
        """18.33km 오른쪽 길가의 작은 네모 건물(2025-12 참고 자료): 회청색 골판 벽에 주황 띠, 옥상의 풀. 높이 4m 와 문은 어림"""
        s = Shell(fine); f = body(s, 0, 10, 0, 10, 4., T('#5a6978'), .5, cap='#6d7780')
        for k in 'nsew': f[k].rect(0, 10, 2.75, 3.05, 'steel', M('#c0662e'), .03, flat=True); win(f[k], 1.2, 3.4, 1.1, 2.3, 2, k=.05)
        f['w'].rect(5.4, 6.5, 0, 2.2, 'steel', M('#39444d'), .04, flat=True); s.quad([(.4, 3.75, .4), (.4, 3.75, 9.6), (9.6, 3.75, 9.6), (9.6, 3.75, .4)], (0, 1, 0), 'steel', M('#66753f'), flat=True)
        return s

    def arama35(fine):
        """지점 35 물 건너 언덕 위의 흰 전망 휴게 건물. 원점은 물 쪽 앞면의 왼쪽(서쪽) 끝, 바닥꼴은 지도(54.5x12m, 2026-06). 참고 자료(2015-07)에서 그 거리로 푼 것: 흰 탑 벽의 자리와 높이 11.9m, 세로 유리, 떠 있는 바닥과 그 밑의 어두운 틈, 왼쪽의 넓은 흰 띠와 물러난 창, 오른쪽의 가로로 긴 유리와 얇은 흰 지붕, 오른쪽 끝의 열린 기둥 칸. 참고 자료가 흐려 창살의 수와 뒤쪽은 어림이다"""
        s = Shell(fine); W, WD, DK = P_('#c5c6c8'), M('#cbccce'), M('#3f4448'); L, D, T0, T1 = 54.5, 12., 36.6, 40.8
        def box(x0, x1, y0, y1, d0=0., d1=D, c=W): s.box((x0, y0, d0), (x1, y1, d1), 'steel', c, step=5)
        box(.4, L - 4., -3., 2.7, 1.8, D - .5, DK); q = sides(s, 0, L, .9, D)
        # 왼쪽: 넓은 흰 띠, 물러난 창, 얇은 지붕
        box(0, T0, 2.7, 7.4, .9, D); box(-.4, T0, 2.6, 4.2, -.7, .9, WD); f = Face(s, (0, 0, .9), (1, 0), (0, -1)); f.rect(.2, T0, 4.25, 7.3, 'steel', DK, .02); [win(f, a, a + 5., 4.4, 7.2, 4, [1], '#8d9294', '#4c5357', k=.03) for a in (.5, 6.5, 12.5, 18.5, 24.5, 30.5)]; [box(a, a + .9, 4.2, 7.3, -.2, .9) for a in (5.55, 17.55, 29.55)]; box(-.8, T0, 7.3, 7.9, -1., D + .4, WD)
        # 탑
        box(T0, T1, -3., 11.9, -.7, 7.); t = Face(s, (T0, 0, -.7), (1, 0), (0, -1)); win(t, 1.35, 3., 1.2, 10.9, 2, [1] * 8, '#9da2a5', '#6d777b')
        # 오른쪽: 긴 유리, 얇은 지붕, 끝의 열린 칸
        box(T1, L, 2.4, 3.5, -.3, D, WD); box(T1, 50.4, 3.5, 8.6, .9, D); g = Face(s, (T1, 0, .9), (1, 0), (0, -1)); win(g, .2, 5.6, 3.7, 8., 5, [1, 2], '#c5c9ca', '#7f8b8e'); win(g, 6., 9.4, 3.6, 8., 3, [1], '#c9cccd', '#6f7a7d'); box(T1, 47.6, 8.5, 9.3, .1, D, WD); box(46.4, L + .4, 8.6, 9.05, -1., D, WD)
        box(50.4, L - .3, 3.5, 8.6, 6., D, DK); [box(x, x + .4, 3.5, 8.6, d, d + .4) for x in (51.2, 54.) for d in (-.5, 5.)]
        for k, l in (('n', L), ('w', D - .9)): [win(q[k], a, a + 4., 4.4, 6.6, 3, [1], '#9da2a5', '#4c5357') for a in [1. + 6. * i for i in range(int((l - 1) / 6))]]
        if fine: s.bar((T1, 4.5, -.25), (L, 4.5, -.25), .06, .06, 'steel', M('#b9bdbf')); [s.bar((T1 + 1.36 * i, 3.4, -.25), (T1 + 1.36 * i, 4.5, -.25), .05, .05, 'steel', M('#b9bdbf')) for i in range(11)]
        return s

    return dict(arama35=arama35, tj=tj, bike=bike, tower=tower, bend=bend, corner=corner, dark=dark, louver=louver, cold=cold, bluend=bluend, white=white, ribbon=ribbon, navy=navy,
                backA=back(-66, 0, 0, 44, 15, '#c9cdce', (-66, -32, 44, 55, 15)), backB=back(0, 30, 0, 65, 14, '#bfc5c7', None, 'w'), backC=back(0, 39, 0, 55, 15, '#c9cdce', (30, 39, 55, 72, 15), 'w'), backD=back(-83, 0, 0, 37, 14, '#cbcfcf', (-125, -83, 8, 30, 14)), backE=backE, grey18=grey18, shed18=shed18)
