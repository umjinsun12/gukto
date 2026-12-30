"""아라 0~10.4km 에서 최근 참고 자료(2026-12 에 봄)에만 보이는 시설. buildings.py 가 불러 쓴다(혼자 돌지 않는다).
좌표: 원점은 지점의 좌표, x 는 동쪽, d 는 북쪽, y 는 그 지점 길에서 위. blue8 과 huts7 만 건물 방위로 돌린 좌표다. 세계에서 서는 자리는 core/house-sites.ts.
바닥꼴과 지붕 색은 참고 자료(blue8 의 바닥꼴은 지도), 벽과 창, 높이는 길에서 찍힌 사진이 없어 모두 어림이다. 간판과 글자는 만들지 않는다."""
import math


def make(Shell, lin, kit):
    T, M, P_, Face, sides = (kit[k] for k in ('T', 'M', 'P_', 'Face', 'sides'))
    ONE = [(0, 0), (1, 0), (1, 1), (0, 1)]
    WHITE, GREY, GLASS = T('#dfe3e4'), T('#aeb6b9'), '#4d626b'
    def ccw(R): return R if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(R, R[1:] + R[:1])) > 0 else R[::-1]
    def walls(s, R):
        """바닥꼴의 벽마다 (Face, 길이). 밖에서 볼 때 왼쪽에서 오른쪽으로"""
        out = []
        for a, b in zip(R, R[1:] + R[:1]): L = math.dist(a, b); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); out.append((Face(s, (a[0], 0, a[1]), u, (u[1], -u[0])), L))
        return out
    def cap(s, R, y, mat, tint):
        """오목한 바닥꼴도 덮는 평평한 면"""
        P = list(R); cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        while len(P) > 2:
            for i in range(len(P)):
                a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]
                if cr(a, b, c) > 1e-9 and not any(q not in (a, b, c) and cr(a, b, q) >= 0 and cr(b, c, q) >= 0 and cr(c, a, q) >= 0 for q in P): break
            s.quad([(p[0], y, p[1]) for p in (a, b, c, c)], (0, 1, 0), mat, tint, flat=True); P.pop(i)
    def edge(s, R, y, w, h, tint):
        """지붕 둘레의 턱"""
        for f, L in walls(s, R): f.slab(-.06, L + .06, y, y + h, -w, .06, 'steel', M(tint))
    def win(f, a0, a1, y0, y1, n=2, fr='#c9cdcc', low=GLASS):
        if f.s.fine: f.glaze(a0, a1, y0, y1, n, [1], fr, low, bar=.07, deep=.07)
        else: f.rect(a0, a1, y0, y1, 'glass', lin(low), .02, uv=ONE, flat=True)
    def rail(s, P, y, tint, h=1.1, gap=2.):
        for a, b in zip(P, P[1:]):
            L = math.dist(a, b); n = max(1, round(L / gap)); at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            for i in range(n + 1): x, d = at(i / n); s.box((x - .05, y, d - .05), (x + .05, y + h, d + .05), 'steel', M(tint), skip='b', flat=True)
            for q in ((.3, .55, .8, h) if s.fine else (.55, h)): s.bar((a[0], y + q, a[1]), (b[0], y + q, b[1]), .05, .05, 'steel', M(tint))
    def turn(s, i0, c, deg):
        """i0 번 뒤의 점을 c 둘레로 시계 방향 deg 만큼 돌린다(d=-z)"""
        r = math.radians(deg); k, n = math.cos(r), math.sin(r)
        for i in range(i0, len(s.p)): p, q = s.p[i], s.n[i]; x, d = p.x - c[0], -p.z - c[1]; p.x, p.z = c[0] + x * k + d * n, -(c[1] - x * n + d * k); x, d = q.x, -q.z; q = q.copy(); q.x, q.z = x * k + d * n, -(-x * n + d * k); s.n[i] = q
    def shelter(s, c, deg, w, l, y, h, roof, post):
        """네 기둥에 납작한 지붕을 얹은 그늘집"""
        i0 = len(s.p); x, d = c; b = lambda p, q, m, t, **k: s.box((x + p[0], y + p[1], d + p[2]), (x + q[0], y + q[1], d + q[2]), m, t, flat=True, **k)
        for i in (-1, 1):
            for j in (-1, 1): b((i * (w / 2 - .4) - .09, 0, j * (l / 2 - .4) - .09), (i * (w / 2 - .4) + .09, h, j * (l / 2 - .4) + .09), 'steel', M(post), skip='b')
            b((-w / 2, h, i * (l / 2 - .4) - .08), (w / 2, h + .18, i * (l / 2 - .4) + .08), 'steel', M(post))
        if roof == 'glass':                                      # 흰 틀에 짙은 판 여덟 장
            b((-w / 2, h + .18, -l / 2), (w / 2, h + .26, l / 2), 'steel', M('#e3e6e5'))
            for i in range(4):
                for j in range(2): b((-w / 2 + .12 + i * w / 4, h + .26, -l / 2 + .12 + j * l / 2), (-w / 2 - .12 + (i + 1) * w / 4, h + .28, -l / 2 - .12 + (j + 1) * l / 2), 'steel', M('#4b5a61'), skip='b')
        else: b((-w / 2, h + .18, -l / 2), (w / 2, h + .32, l / 2), 'steel', M(roof))
        b((-w / 2 + .7, .42, l / 2 - .95), (w / 2 - .7, .5, l / 2 - .5), 'steel', M('#8a6a4e')); [b((e - .06, 0, l / 2 - .9), (e + .06, .42, l / 2 - .55), 'steel', M('#4d5254'), skip='tb') for e in (-w / 2 + 1, w / 2 - 1)]
        turn(s, i0, c, deg)

    def deck15(fine):
        """지점 15 광장 북쪽 물가의 전망 데크. 광장과 높이가 같은 나무 데크와 반 단 낮은 콘크리트 데크, 짙은 난간(2015년 참고 자료), 유리판을 얹은 그늘집 둘, 광장 동쪽 끝의 나무 그늘집(참고 자료)"""
        s = Shell(fine); C = ccw([(-46.6, 35.6), (-41.9, 38.3), (-39.7, 34.9), (-25.8, 45.8), (-15, 42.8), (-7.8, 47.8), (2.7, 45.1), (13.6, 48.8), (18.9, 44.3), (-36.3, 25.3), (-41.9, 23.4)]); W = ccw([(-37.5, 29.3), (-14.5, 37.), (-15.9, 40.4), (-6.9, 46.3), (2.4, 43.9), (3.2, 45.), (13.4, 48.5), (18.7, 44.3), (-36.3, 25.3)])
        for f, L in walls(s, C): f.rect(0, L, -9, -.46, 'concrete', P_('#a3a59f'), step=4); f.slab(-.1, L + .1, -.75, -.3, -.3, .1, 'concrete', P_('#c4c6c0'))
        cap(s, C, -.45, 'concrete', P_('#a9aca4'))
        for f, L in walls(s, W): f.rect(0, L, -.46, -.03, 'wood', (.4, .74, 1.2), flat=True)
        cap(s, W, -.03, 'wood', (.46, .86, 1.4))
        rail(s, [(-41.9, 23.6), (-46.4, 35.4), (-41.9, 38.0), (-39.8, 34.6), (-25.8, 45.5), (-15, 42.5), (-7.8, 47.5), (2.6, 44.8)], -.45, '#4a4d4e'); rail(s, [(2.9, 44.9), (13.5, 48.5), (18.6, 44.3)], -.03, '#4a4d4e')
        shelter(s, (-28.7, 35.0), 19.5, 4.6, 3.8, -.45, 2.5, 'glass', '#5c6163'); shelter(s, (-4.2, 42.8), 19.5, 4.6, 3.8, -.03, 2.5, 'glass', '#5c6163'); shelter(s, (33.6, 33.4), 130, 6.4, 3.4, 0, 2.6, '#8d7a66', '#6b4a38')
        return s

    def station26(fine):
        """지점 26 왼쪽, 비탈 위의 2층 건물(지도에는 수난구조대). 초록 옥상, 흰 옥탑, 서쪽 설비 마당. 찻길과 같은 높이(길보다 6.4m 위)에 앉힌다"""
        s = Shell(fine); Y = 6.4; H = Y + 7.4; R = ccw([(-27.4, -8.2), (-12.2, -8.4), (-13., -20.8), (-28.2, -20.2)]); WH = P_('#dcdfdc')
        for i, (f, L) in enumerate(walls(s, R)):
            f.rect(0, L, 0, Y, 'concrete', P_('#a7a9a4'), step=3); f.rect(0, L, Y, H, 'plaster', WH, step=3); f.slab(-.05, L + .05, Y + 3.55, Y + 3.75, 0, .08, 'steel', M('#9aa1a3')); f.slab(-.06, L + .06, H - .5, H + .12, -.25, .1, 'steel', M('#e7e9e7')); n = max(2, round(L / 3.4)); south = f.n[1] < -.7
            for v in range(2):
                for j in range(n):
                    a = L * (j + .5) / n
                    if south and v == 0 and j < 2: f.rect(a - 1.4, a + 1.4, Y + .02, Y + 3.1, 'steel', M('#b9443c'), .03, flat=True); [f.line(a + k, Y, Y + 3.1, .05, '#8e332d') for k in (-.7, 0, .7)]
                    else: win(f, a - 1., a + 1., Y + 3.7 * v + 1., Y + 3.7 * v + 2.5)
        cap(s, R, H - .35, 'plaster', P_('#3fa477')); s.box((-19, H - .4, -11.8), (-13.4, H + 2.5, -8.9), 'plaster', WH, skip='b', step=3); s.box((-18.7, H + 2.5, -11.5), (-13.7, H + 2.55, -9.2), 'plaster', P_('#3fa477'), skip='b', flat=True)
        for i in range(3): s.box((-25.6 + 2.7 * i, H - .35, -15.2), (-23.4 + 2.7 * i, H + .75, -13.8), 'steel', M('#8b9396'), skip='b', flat=True)
        # 서쪽 설비 마당: 콘크리트 단과 난간, 설비
        A = ccw([(-37.6, -3.2), (-27.9, -5.), (-28.6, -18.), (-37., -17.4)]); [f.rect(0, L, 0, Y, 'concrete', P_('#adb0ab'), step=3) for f, L in walls(s, A)]; cap(s, A, Y, 'concrete', P_('#a4a9aa')); rail(s, [(-28.2, -5.1), (-37.4, -3.4), (-36.8, -17.2)], Y, '#d5d9da')
        s.box((-36, Y, -13), (-34.2, Y + 1.9, -6), 'steel', M('#c4cbce'), skip='b', flat=True); s.box((-31.6, Y, -9), (-30.2, Y + 1.5, -6.6), 'steel', M('#5f7f9c'), skip='b', flat=True); s.box((-17.6, Y + 2.7, -8.2), (-12.4, Y + 2.85, -5.4), 'steel', M('#3f72b4'), flat=True); [s.box((x - .05, 2, -5.6), (x + .05, Y + 2.7, -5.5), 'steel', M('#9aa1a3'), skip='tb', flat=True) for x in (-17.4, -12.6)]
        return s

    def center27(fine):
        """지점 27 왼쪽의 수산물 센터: 물결치는 흰 띠 두 줄과 짙은 유리 두 층, 2층 발코니, 뒤쪽의 흰 밑동에 파란 유리를 두른 둥근 탑. 바닥꼴은 참고 자료, 모습은 공개된 사진 여러 장(물 건너, 앞마당, 찻길 쪽). 높이는 물 건너 사진에서 길이 70m 와 견주어 띠 위 9.6m, 탑 위 약 22m. 창 나눔과 뒷벽은 어림. 간판 글자는 만들지 않는다"""
        s = Shell(fine); H = 9.6; W = P_('#dddbd3'); GL, FR = '#39505f', '#20282d'
        def smooth(P, n):
            if not fine: return P
            out = []
            for i in range(len(P) - 1):
                p = [P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]]
                for k in range(n): u = k / n; out.append(tuple(.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * u + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * u * u + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * u ** 3) for j in (0, 1)))
            return out + [P[-1]]
        top = smooth([(-95.6, 1.), (-90, .7), (-84, -1.), (-78, -3.4), (-72, -6.2), (-66, -8.1), (-60, -8.6), (-54, -7.7), (-48, -6.4), (-42, -6.4), (-35, -7.4), (-27, -8.8)], 3)      # 옥상 띠
        low = smooth([(-95.8, 3.), (-90, 3.1), (-84, 1.6), (-78, -1.), (-72, -3.9), (-66, -5.1), (-60, -5.), (-54, -3.9), (-46.5, -3.1), (-39, -3.7), (-33, -4.6), (-27.4, -5.6)], 3)      # 2층 발코니 띠
        back = [(-24.9, -21.), (-51, -18.8), (-77, -17.), (-97.4, -14.6)]; R = ccw(top + back); B = ccw(low + [(-27., -8.8), *back[:3], (-97.4, -14.6), (-95.6, 1.)])
        inn = [(x, d - 1.6) for x, d in low]
        def face(P, k=0.):
            for a, b in zip(P, P[1:]): L = math.dist(a, b); u = ((a[0] - b[0]) / L, (a[1] - b[1]) / L); yield Face(s, (b[0], 0, b[1]), u, (u[1], -u[0])), L
        def glass(P, y0, y1, rows):
            for f, L in face(P): f.glaze(0, L, y0, y1, max(1, round(L / 1.05)), rows, FR, GL, '#4d6a7c', bar=.06, deep=.06) if fine else f.rect(0, L, y0, y1, 'glass', lin(GL), .02, uv=ONE, flat=True)
        glass(inn, 0, 3.7, [2.2, 1]); glass(top, 5.15, 7.9, [1])
        for P, y0, y1, k in ((low, 3.7, 5.25, .0), (top, 7.9, H, .0)):
            for f, L in face(P): f.slab(-.02, L + .02, y0, y1, -.35, .02, 'plaster', W)
        cap(s, B, 5.1, 'plaster', P_('#8f8f89')); cap(s, R, H - .25, 'plaster', P_('#7b776a'))
        for P, y in ((low, 3.72), (top, 7.92)):                                                                  # 띠 밑면
            for a, b in zip(P, P[1:]): s.quad([(a[0], y, a[1]), (b[0], y, b[1]), (b[0], y, b[1] - 1.7), (a[0], y, a[1] - 1.7)], (0, -1, 0), 'plaster', P_('#6f7070'), flat=True)
        rail(s, low if not fine else low[::2] + low[-1:], 5.25, '#3a4146', .95, 1.6); rail(s, top[::3] if fine else top, H, '#6d7376', 1.05, 1.8)
        for x, d in ((-92, 1.4), (-85, .3), (-70, -5.), (-62.5, -6.2), (-54.5, -5.), (-46.5, -4.2), (-38, -5.), (-30.5, -6.)): tube(s, (x, -.3, d), (x, 3.75, d), .24, W, 12)
        for x, d in ((-73.6, -5.4), (-51., -4.9), (-65., -6.)): s.box((x - 1.5, -.3, d - .6), (x + 1.5, 3.6, d + .9), 'plaster', W, skip='b', flat=True); s.box((x - .95, 0, d + .88), (x + .95, 2.5, d + .95), 'steel', M('#262c30'), flat=True)     # 흰 문틀 상자
        # 양 끝과 뒷벽
        for a, b in (((-27., -8.8), back[0]), (back[0], back[1]), (back[1], back[2]), (back[2], back[3]), (back[3], (-95.6, 1.))):
            L = math.dist(a, b); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); f = Face(s, (b[0], 0, b[1]), (-u[0], -u[1]), (-u[1], u[0])); f.rect(0, L, -.6, H, 'plaster', W, step=3)
            for i in range(int(L / 4.5)):
                q = L * (i + .5) / int(L / 4.5); [win(f, q - .8, q + .8, y, y + 1.5, 1, FR, GL) for y in (1.2, 5.9)]
        for (a, b), y0, y1 in ((((-95.8, 3.), (-95.6, .4)), 3.7, 5.25), (((-27.2, -8.8), (-27.4, -5.6)), 3.7, 5.25)): L = math.dist(a, b); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); f = Face(s, (a[0], 0, a[1]), u, (u[1], -u[0])); f.rect(0, L, y0, y1, 'plaster', W, flat=True); f.rect(0, L, 0, 3.7, 'glass', lin(GL), uv=ONE, flat=True)
        s.box((-87, H - .25, -12.6), (-71, H - .15, -4.8), 'concrete', P_('#a9a595'), skip='b', flat=True); s.box((-56, H - .25, -16.4), (-43.2, H - .15, -10), 'concrete', P_('#a9a595'), skip='b', flat=True); s.box((-85.6, H - .2, -10.6), (-82.4, H + 1.1, -6.8), 'glass', lin('#6f93a2'), skip='b', flat=True)
        # 둥근 탑: 모서리가 둥근 네모. 흰 밑동, 아래로 갈수록 어긋나는 파란 유리 두 단, 비스듬한 윗선
        n = 32 if fine else 12; C = (-63.8, -18.4); ring = lambda k, o=(0, 0): [(C[0] + o[0] + k * 6.2 * math.copysign(abs(math.cos(a)) ** .62, math.cos(a)), C[1] + o[1] + k * 6.2 * math.copysign(abs(math.sin(a)) ** .62, math.sin(a))) for a in [math.tau * (i + .5) / n for i in range(n)]]
        T0, T1 = 15.4, 21.3; slant = lambda p: T1 + .09 * (C[0] - p[0]) - .03 * (p[1] - C[1]); BF, B0, B1 = '#1c3047', '#2c6aa3', '#5796c4'
        for i, (f, L) in enumerate(walls(s, ring(.88))):
            f.rect(0, L, -.6, 12.2, 'plaster', W, step=3)
            if f.n[1] < -.6 and i % 3 == 0: win(f, .1, L - .1, 9.9, 12., 1, FR, GL)
        for ro, y0, y1, slope in ((ring(.97, (.3, .2)), 11.6, T0, 0), (ring(1., (-.2, -.2)), T0, T1, 1)):
            for f, L in walls(s, ro):
                a, b = f.at(0, 0), f.at(L, 0); q0, q1 = ((slant((a[0], a[2])), slant((b[0], b[2]))) if slope else (y1, y1))
                f.glaze(0, L, y0, y1 - (1.9 if slope else 0), 1, [1, 1, 1], BF, B0, B1, bar=.05, deep=.03, vary=.1) if fine else f.rect(0, L, y0, y1 - (1.9 if slope else 0), 'glass', lin(B0), uv=ONE, flat=True)
                if slope: s.quad([f.at(0, y1 - 1.9), f.at(L, y1 - 1.9), (b[0], q1, b[2]), (a[0], q0, a[2])], (f.n[0], 0, f.n[1]), 'glass', lin(B1), uv=ONE, flat=True); s.bar((a[0], q0, a[2]), (b[0], q1, b[2]), .1, .1, 'steel', M('#c9d2d8'))
            under = ro; s.quad([(C[0] - 5.2, y0, C[1] - 5.2), (C[0] + 5.2, y0, C[1] - 5.2), (C[0] + 5.2, y0, C[1] + 5.2), (C[0] - 5.2, y0, C[1] + 5.2)], (0, -1, 0), 'steel', M('#8b949a'), flat=True)
        cap(s, ring(.98, (-.2, -.2)), 20.1, 'plaster', P_('#e8eae9')); s.box((-63.5, 20.1, -24.5), (-59.7, 21.6, -20.8), 'plaster', P_('#d4d1c8'), skip='b', flat=True)
        # 발코니의 흰 파라솔 넷, 동쪽 마당의 흰 상자 둘
        for x, d in ((-41.5, -4.9), (-39.3, -5.3), (-37., -5.6), (-31.4, -6.7)): mush(s, x, d, 5.1, 1.05, 2.4, M('#eef0ef'), M('#c9cecd'))
        s.box((-23.3, -.2, -11.6), (-21.2, 2.5, -8.4), 'steel', M('#e4e6e5'), skip='b', flat=True); s.box((-15.6, -.2, -12.2), (-13.2, 2.6, -7.2), 'steel', M('#dcdfdd'), skip='b', flat=True)
        return s

    def solar27(fine):
        """지점 27 오른쪽 앞의 태양광 판 지붕 두 줄. 기둥 위에 올린 차양으로 본다(지도에는 건물이 없음). 둘레의 낮은 담과 남쪽 옹벽"""
        s = Shell(fine); Y = .3
        for f, L in walls(s, ccw([(17.6, -12.4), (50.4, -16.6), (51.8, -34.4), (17.4, -28.6)])): f.slab(0, L, -.6, 4.9 if f.n[1] < -.7 else .9, -.3, 0, 'concrete', P_('#b3b5b0'))
        for (x0, d0), (x1, d1), w in (((24.6, -13.6), (49.4, -17.2), 5.), ((20.6, -25.6), (51.4, -30.6), 5.2)):
            L = math.dist((x0, d0), (x1, d1)); u = ((x1 - x0) / L, (d1 - d0) / L); v = (u[1], -u[0]); q = lambda a, b, y: (x0 + u[0] * a + v[0] * b, y, d0 + u[1] * a + v[1] * b); z = lambda b: Y + 4. - .16 * b
            s.quad([q(0, 0, z(0)), q(L, 0, z(0)), q(L, w, z(w)), q(0, w, z(w))], (0, 1, 0), 'steel', M('#3a5c7c'), step=8); s.quad([q(0, 0, z(0) - .1), q(L, 0, z(0) - .1), q(L, w, z(w) - .1), q(0, w, z(w) - .1)], (0, -1, 0), 'steel', M('#7b858a'), step=8)
            for i in range(round(L) + 1) if fine else range(0, round(L) + 1, 3): a = L * i / round(L); s.bar(q(a, 0, z(0) + .02), q(a, w, z(w) + .02), .05, .03, 'steel', M('#b9c6cf'))
            for b in ((0, w / 3, 2 * w / 3, w) if fine else (0, w)): s.bar(q(0, b, z(b) + .02), q(L, b, z(b) + .02), .05, .05, 'steel', M('#b9c6cf'))
            for i in range(7):
                a = .6 + (L - 1.2) * i / 6; p = q(a, w * .5, 0); s.box((p[0] - .1, 0, p[2] - .1), (p[0] + .1, z(w * .5) - .25, p[2] + .1), 'steel', M('#c3c8ca'), skip='b', flat=True); s.bar(q(a, .4, z(.4) - .2), q(a, w - .4, z(w - .4) - .2), .12, .2, 'steel', M('#c3c8ca'))
        return s

    def hall29(fine):
        """지점 29 왼쪽의 초록 옥상 긴 단층 건물. 바닥꼴은 참고 자료, 옅은 회색 벽과 서쪽 벽의 문과 창은 공개된 사진 두 장에서 멀리 보이는 모습. 다른 벽의 창과 높이는 어림"""
        s = Shell(fine); H = 4.; R = ccw([(-28.1, 7.5), (-19.7, 4.7), (-26.7, -16.), (-35.3, -13.3)])
        for f, L in walls(s, R):
            f.rect(0, L, -1.2, H, 'plaster', P_('#c9cac6'), step=3); f.slab(-.02, L + .02, -1.2, .3, 0, .06, 'concrete', P_('#8f918c')); f.slab(-.03, L + .03, H - .12, H + .15, -.25, .05, 'steel', M('#e6e8e6')); west = f.n[0] < -.7; n = max(1, round(L / 3.6))
            if west:                                                 # 북쪽부터 짙은 유리, 가로창, 회색 문, 우묵한 갈색 문
                f.glaze(L * .2, L * .34, .05, 2.7, 3, [2.4, .5], '#2b3236', '#34434a', bar=.07, deep=.05) if fine else f.rect(L * .2, L * .34, .05, 2.7, 'glass', lin('#34434a'), .02, uv=ONE, flat=True)
                win(f, L * .42, L * .5, 1.9, 2.5, 2, '#2b3236'); f.rect(L * .55, L * .7, .02, 2.5, 'steel', M('#a2a6a6'), .03, flat=True); f.line(L * .625, .02, 2.5, .04, '#7d8385'); f.rect(L * .77, L * .87, .02, 2.6, 'steel', M('#2c3134'), .02, flat=True); f.rect(L * .8, L * .85, .02, 2.3, 'wood', (.95, .7, .55), .05, flat=True)
            else:
                for j in range(n): win(f, L * (j + .5) / n - .9, L * (j + .5) / n + .9, 1.1, 2.4)
        cap(s, R, H - .1, 'plaster', P_('#3f9d6e')); return s

    # ---- 시천나루 광장(지점 27~29). 원점은 저마다의 자리, 방위 0. y 는 가까운 길 노면에서 잰 높이라 아래 광장(-2.3m)과 관람석 위(+5m)는 그만큼 내리고 올린다 ----
    def tube(s, a, b, r, tint, n=8):
        """둥근 관. a, b 는 (x, y, d), r 은 두 끝의 반지름"""
        r0, r1 = r if isinstance(r, tuple) else (r, r); n = n if s.fine else 4; t = [q - p for p, q in zip(a, b)]; L = math.hypot(*t); t = [q / L for q in t]; u = (0, 0, 1) if abs(t[1]) > .95 else (0, 1, 0)
        x = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; k = math.hypot(*x); x = [q / k for q in x]; y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]]
        g = lambda o, R, i: tuple(o[j] + (x[j] * math.cos(math.tau * i / n) + y[j] * math.sin(math.tau * i / n)) * R for j in range(3))
        for i in range(n): m = [x[j] * math.cos(math.tau * (i + .5) / n) + y[j] * math.sin(math.tau * (i + .5) / n) for j in range(3)]; s.quad([g(a, r0, i), g(a, r0, i + 1), g(b, r1, i + 1), g(b, r1, i)], m, 'steel', tint, flat=True)
    def way(s, P, r, tint, n=8):
        """꺾어지는 관. 굵은 관은 이음에서 벌어지지 않게 조금 겹친다"""
        for i, (a, b) in enumerate(zip(P, P[1:])):
            e = r * .28 / math.dist(a, b) if r > .3 else 0; q = lambda t: tuple(u + (v - u) * t for u, v in zip(a, b)); tube(s, q(-e if i else 0), q(1 + e if i < len(P) - 2 else 1), r, tint, n)
    def cloth(s, N, S, C, sag, dip, tint):
        """마루마다 북쪽 끝 N, 남쪽 끝 S(둘 다 x, d, y)와 가운데 높이 C 를 주면, 마루 사이가 처지고 가장자리가 안으로 휜 막을 친다. 각 자리의 점을 주는 함수를 돌려준다"""
        def at(i, t, w):
            j = min(i + 1, len(N) - 1); lo = lambda p, q: p + (q - p) * t; e = 4 * t * (1 - t); n, z = [lo(p, q) for p, q in zip(N[i], N[j])], [lo(p, q) for p, q in zip(S[i], S[j])]; n[1] -= dip * e; z[1] += dip * e
            m = lo(C[i], C[j]); base = n[2] + (z[2] - n[2]) * w; return (n[0] + (z[0] - n[0]) * w, base + (m - (n[2] + z[2]) / 2) * 4 * w * (1 - w) - sag * e * (.35 + .65 * 4 * w * (1 - w)), n[1] + (z[1] - n[1]) * w)
        U, W = (5, 10) if s.fine else (2, 4); i0 = len(s.p)
        for i in range(len(N) - 1):
            for u in range(U):
                for w in range(W):
                    P = [at(i, a / U, b / W) for a, b in ((u, w), (u + 1, w), (u + 1, w + 1), (u, w + 1))]; p, q = [[P[2][k] - P[0][k] for k in range(3)], [P[3][k] - P[1][k] for k in range(3)]]; n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; n = n if n[1] > 0 else [-c for c in n]
                    s.quad(P, n, 'steel', tint, flat=True); s.quad([(a, y - .03, d) for a, y, d in P], [-c for c in n], 'steel', tuple(c * 1.12 for c in tint), flat=True)
        s.pale = range(i0, len(s.p)); return at

    def sail29(fine):
        """물가 아래 광장의 무대 지붕: 마루 일곱 줄의 흰 막, 막을 뚫고 솟은 흰 A자 기둥 둘과 케이블, 막 밑의 휜 관 트러스. 바닥꼴은 참고 자료, 모습은 공개된 사진. 높이는 사진의 사람과 견준 어림. 원점 (-1854, 421)"""
        s = Shell(fine); G = -2.3; X = (-19.3, -11.2, -6.2, .8, 7.6, 12.9, 20.5); w = M('#f3f5f4'); p = M('#e3e6e4')
        N = [(x, d, G + y) for x, d, y in zip(X, (5., 7.8, 8.9, 9.1, 8., 6.5, 3.), (4.5, 5.3, 5.6, 5.8, 5.6, 5.3, 4.5))]; S = [(x, d, G + y) for x, d, y in zip((-19.3, -11.8, -7., -.8, 7., 13., 20.2), (1.5, -4., -7.5, -9.1, -8., -5., -1.), (4.4, 4.9, 5., 5.1, 5., 4.9, 4.4))]
        C = [G + y for y in (4.8, 6.9, 8.1, 8.7, 8.1, 6.9, 4.8)]; at = cloth(s, N, S, C, .3, .55, w); m = 10 if fine else 4
        for i in range(7):
            j, t = (i, 0) if i < 6 else (5, 1); q = [at(j, t, k / m) for k in range(m + 1)]; way(s, [(a, y - .1, d) for a, y, d in q], .07, p, 6)
            if 0 < i < 6 and fine:                               # 막 밑의 두 겹 관과 빗살
                low = [(a, y - .12 - .75 * math.sin(math.pi * k / m) ** .5, d) for k, (a, y, d) in enumerate(q)]; way(s, low[1:-1], .055, p, 6); [s.bar(low[k], (q[k + (1 if k % 2 else -1)][0], q[k + (1 if k % 2 else -1)][1] - .1, q[k + (1 if k % 2 else -1)][2]), .05, .05, 'steel', p) for k in range(1, m)]
        for v in (.2, .5, .8): way(s, [(lambda c: (c[0], c[1] - .16, c[2]))(at(i, t, v)) for i in range(6) for t in ((0, .5) if fine else (0,))] + [(lambda c: (c[0], c[1] - .16, c[2]))(at(5, 1, v))], .06, p, 6)
        for x, d, out, far in ((-11.4, 2.6, 0, 2), (12.6, 1.2, 6, 4)):                       # A자 기둥과 케이블
            top = (x, G + 14.6, d)
            for k in (-1, 1): tube(s, (x, G - .3, d + k * 4.4), (x, G + 12.6, d + k * .25), (.2, .15), w, 10); s.box((x - .35, G - .3, d + k * 4.4 - .35), (x + .35, G + .06, d + k * 4.4 + .35), 'steel', p, skip='b', flat=True); tube(s, (x, G + 6.4, d + k * 2.2), at(min(5, 1 if out == 0 else 5), 0, .5 - k * .3), .07, p, 6)
            tube(s, (x, G + 12.4, d), top, .13, w, 10); s.bar((x, G + 4.6, d - 2.8), (x, G + 4.6, d + 2.8), .14, .14, 'steel', w)
            for e in (N[out], S[out], N[far], S[far]): s.bar((x, G + 13.9, d), (e[0], e[2] + .05, e[1]), .035, .035, 'steel', M('#c9cecd'))
        return s

    def seats29(fine):
        """관람석 맨 위의 긴 흰 막 지붕. 바닥꼴과 끝점은 참고 자료(2015년 사진의 베이지 천막 여러 장이 지금은 이것 하나). 높이는 그림자 길이로 어림. 기둥 모양은 2015년의 흰 강관을 따른 어림. 원점 (-1858, 471)"""
        s = Shell(fine); G = 5.; N = [(-24., 2.6), (-20.6, 4.), (-13.5, 3.), (-5.4, 3.), (2.5, 2.4), (12.7, 2.4), (20.2, 1.8), (25., 1.7)]; S = [(-23.2, 1.6), (-21.5, -2.), (-15., -2.3), (-8.2, -3.3), (-3.5, -3.5), (4.5, -3.5), (12.5, -4.1), (25.8, -5.1)]; S[6:7] = [(20., -4.)]
        S = [(-23.2, 1.6), (-21.5, -2.), (-15., -2.3), (-8.2, -3.3), (2., -3.5), (12.5, -4.1), (20., -4.), (25.8, -5.1)]
        at = cloth(s, [(x, d, G + 4.5) for x, d in N], [(x, d, G + 3.5) for x, d in S], [G + 4.6] * 8, .35, .45, M('#f3f5f4')); w = M('#e6e9e8')
        for i, (a, b) in enumerate(zip(N, S)):
            way(s, [(x, y - .06, d) for x, y, d in (at(min(i, 6), 0 if i < 7 else 1, k / 5) for k in range(6))], .05, w, 6)
            for (x, d), h, k in ((a, 4.5, 1), (b, 3.5, -1)):
                if i: tube(s, (x, G - .4, d + k * .35), (x, G + h + .35, d + k * .1), .075, w, 8); s.bar((x, G + h + .3, d + k * .1), (x, G + h, d), .04, .04, 'steel', w)
        return s

    def deck29(fine):
        """물 위로 나간 반달 나무 데크와 난간, 길 쪽 디딤판. 바닥꼴과 난간의 트인 자리는 참고 자료, 난간과 바랜 바닥 색은 공개된 사진. 원점 (-1934.5, 408)"""
        s = Shell(fine); A = [(-7.2, -.1), (-6.9, 1.6), (-5.6, 4.2), (-3.4, 6.), (-1., 6.5), (2., 6.3), (4.6, 5.3), (6.3, 3.), (6.9, 1.2), (7.1, -.6)]; R = ccw(A); W = (.62, .66, .66); BR = '#96543a'
        for f, L in walls(s, R): f.slab(-.03, L + .03, -.42, .02, -.12, .06, 'wood', (.8, .72, .62))
        cap(s, R, .02, 'plank_old', W); s.box((-5.5, -.2, -2.3), (1.5, .03, -.3), 'plank_old', W, skip='b', flat=True)
        for x, d in ((-5.4, 1), (-3.4, 4.6), (0, 5), (3.6, 4), (5.6, 1), (0, 1)): tube(s, (x, -8, d), (x, -.4, d), .2, P_('#8f938f'), 8)
        rail(s, A, .02, BR, 1.15, 1.6); rail(s, [(-7.2, -.1), (-1.7, -.25)], .02, BR, 1.15, 1.6); rail(s, [(1.7, -.4), (7.1, -.6)], .02, BR, 1.15, 1.6); return s

    def mush(s, x, d, y, r, h, tint, stem, band=None):
        """버섯 모양 우산. band 는 가운데 띠의 색"""
        tube(s, (x, y - .3, d), (x, y + h - .3, d), .11, stem, 8); n = 14 if s.fine else 7
        for (r0, y0), (r1, y1) in (((r, h - .35), (r * .8, h - .14)), ((r * .8, h - .14), (r * .55, h)), ((r * .55, h), (.02, h + .08)), ((r, h - .35), (.1, h - .25))):
            for i in range(n):
                a, b = math.tau * i / n, math.tau * (i + 1) / n; c = (a + b) / 2; P = [(x + q * math.cos(k), y + v, d + q * math.sin(k)) for q, v, k in ((r0, y0, a), (r0, y0, b), (r1, y1, b), (r1, y1, a))]; dn = r1 == .1; s.quad(P, (0, -1, 0) if dn else (math.cos(c) * .5, 1, math.sin(c) * .5), 'steel', tuple(q * (.7 if dn else 1) for q in (band if band and r0 == r * .8 else tint)), flat=True)
    def palm(s, x, d, y, h, seed, pot):
        """모형 야자수: 마디진 줄기와 늘어진 잎 열한 장, 화분"""
        T_ = M('#4d4840'); G_ = M('#2f6b4c'); lean = .25 * math.sin(seed)
        if pot == 'round':
            for r, a, b, c in ((1.55, -.9, .55, '#b5b5b0'), (1.3, .5, .57, '#6d675c')): tube(s, (x, y + a, d), (x, y + b, d), r, M(c), 16); Q = ccw([(x + r * math.cos(math.tau * i / 16), d + r * math.sin(math.tau * i / 16)) for i in range(16)]); cap(s, Q, y + b, 'steel', M(c))
        else: s.box((x - 1.1, y - 1., d - 1.1), (x + 1.1, y + .7, d + 1.1), 'concrete', P_('#a9aaa5'), skip='b', flat=True); s.box((x - .9, y + .65, d - .9), (x + .9, y + .72, d + .9), 'concrete', P_('#6f6a5f'), skip='b', flat=True)
        for i in range(5 if s.fine else 2): m = 5 if s.fine else 2; tube(s, (x + lean * i / m, y + .4 + h * i / m, d), (x + lean * (i + 1) / m, y + .4 + h * (i + 1) / m, d), (.17 - .012 * i, .13 - .012 * i), T_, 8)
        for k in range(11 if s.fine else 7):
            a = math.tau * k / (11 if s.fine else 7) + seed; L = 2.15 + .3 * math.sin(k * 2.3 + seed); u = (math.cos(a), math.sin(a)); v = (-u[1], u[0]); up = .55 if k % 2 else .25; m = 5 if s.fine else 3; o = (x + lean, y + .4 + h, d)
            g = lambda t, e: (o[0] + u[0] * L * t + v[0] * e, o[1] + up * math.sin(t * 2.2) - 1.25 * t ** 2.4 - abs(e) * .5, o[2] + u[1] * L * t + v[1] * e); W = (.08, .34, .4, .34, .2, .03) if m == 5 else (.08, .4, .32, .03)
            for i in range(m):
                for e in (-1, 1): P = [g(i / m, 0), g((i + 1) / m, 0), g((i + 1) / m, e * W[i + 1]), g(i / m, e * W[i])]; tn = tuple(c * (1 + .12 * math.sin(k * 3 + i)) for c in G_); s.quad(P, (0, 1, 0), 'steel', tn, flat=True); s.quad([(a, b - .01, c) for a, b, c in P], (0, -1, 0), 'steel', tuple(c * .7 for c in tn), flat=True)
    def arch(s, c, u, w, h, r, tint, n=8):
        """땅에 두 발을 디딘 둥근 관 아치. c 가운데 (x, d), u 방향"""
        way(s, [(c[0] + u[0] * w / 2 * -math.cos(math.pi * i / n), c[2] - .2 * (i in (0, n)) + h * math.sin(math.pi * i / n) ** .8, c[1] + u[1] * w / 2 * -math.cos(math.pi * i / n)) for i in range(n + 1)], r, tint, 6)

    def play28(fine):
        """길과 같은 높이의 파란 놀이터(반달 데크 앞): 파란 활 모양 그네, 붉은 손잡이 울, 나무 말뚝, 시소는 공개된 사진, 둥근 흰 우산과 마주 보는 흰 활 모양 앉을 자리는 참고 자료. 치수와 그네가 선 방향은 어림. 원점 (-1939, 425)"""
        s = Shell(fine); mush(s, -6., 4.7, 0, 1.35, 2.7, M('#eef0ee'), M('#d7dbdb')); w = P_('#dfe1de'); BL, RD = M('#2a56b8'), M('#a5303a')
        for x, k in ((-4.6, 1), (3.9, -1)):
            Q = [(x + k * 1.26 * (1 - math.cos((q - .5) * 2.2)), -6.3 + 3.4 * (q - .5)) for q in [i / 6 for i in range(7)]]; [s.bar((a[0], .2, a[1]), (b[0], .2, b[1]), .42, .42, 'concrete', w, caps=True) for a, b in zip(Q, Q[1:])]
        c = (-1.8, -4.1)
        for e in (-1, 1):
            for k in (-1, 1): way(s, [(c[0] + e * 2.15, -.2, c[1] + k * 1.25), (c[0] + e * 2., 1.5, c[1] + k * .8), (c[0] + e * 1.7, 2.7, c[1])], .07, BL, 8)
        way(s, [(c[0] - 1.9, 2.65, c[1]), (c[0] - 1., 2.85, c[1]), (c[0], 2.92, c[1]), (c[0] + 1., 2.85, c[1]), (c[0] + 1.9, 2.65, c[1])], .09, BL, 8); [s.bar((c[0] + e * .6, 2.8, c[1]), (c[0] + e * .5, .6, c[1]), .02, .02, 'steel', M('#4a4f52')) for e in (-1, 1)]; s.box((c[0] - .6, .5, c[1] - .35), (c[0] + .6, .58, c[1] + .35), 'steel', M('#23272a'), flat=True)
        for P in ([(-7.4, -2.2), (-5.4, -1.2), (-3.4, -.9)], [(1., -1.6), (2.8, -2.4), (4.2, -3.6)]):
            for a, b in zip(P, P[1:]): s.bar((a[0], .75, a[1]), (b[0], .75, b[1]), .06, .06, 'steel', RD)
            for x, d in P: tube(s, (x, -.2, d), (x, .75, d), .04, RD, 6)
        for i in range(5): x, d = 4.4 + .7 * i * .8, 1.2 - .5 * i; tube(s, (x, -.2, d), (x, .55 + .12 * (i % 3), d), .1, P_('#a5753f'), 8)
        s.bar((-2.4, .45, 3.6), (.2, .75, 4.2), .2, .1, 'steel', M('#e0a020'), caps=True); tube(s, (-1.1, -.2, 3.9), (-1.1, .55, 3.9), .09, M('#4a4f52'), 6); return s

    def play29(fine):
        """아래 광장 동쪽 놀이터와 모형 야자수 넷. 자리는 참고 자료, 모습은 공개된 사진: 갈색 탑 둘과 뾰족 지붕, 베이지 관 미끄럼틀 셋, 노란 미끄럼틀, 하늘색 버섯 우산, 색 아치, 은빛 샤워 기둥. 치수와 높이는 어림. 원점 (-1818, 425)"""
        s = Shell(fine); G = -2.3; BR, YE, BE, BL, RD = M('#6a4a35'), M('#e8b820'), M('#cdbfa4'), M('#2f6cab'), M('#c33a34'); b = s.box; r = lambda f, *a: f(*a)
        mush(s, -9.1, -1.3, G, 1.3, 3., M('#3f9fdc'), M('#e9ecec'), M('#eef2f3'))
        for i, c in enumerate(('#b8283a', '#2a4fa8', '#e0c23a', '#6d5a50', '#2f9a62')): arch(s, (-6.6 + .75 * i, 2.9 + .12 * i, G), (.35, .94), 1.7, 1.75, .06, M(c))
        def tower(x, d, w, fl, ev, rf, hip):
            for i in (-1, 1):
                for j in (-1, 1): b((x + i * w / 2 - .08, G - .3, d + j * w / 2 - .08), (x + i * w / 2 + .08, G + ev, d + j * w / 2 + .08), 'wood', (.72, .56, .45), skip='b', flat=True)
            b((x - w / 2, G + fl - .12, d - w / 2), (x + w / 2, G + fl, d + w / 2), 'wood', (.8, .62, .5), flat=True)
            for k in range(4): a, c = ((-1, -1), (1, -1), (1, 1), (-1, 1))[k], ((1, -1), (1, 1), (-1, 1), (-1, -1))[k]; q = .5 * w * 1.25; n = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); s.quad([(x + a[0] * q, G + ev - .1, d + a[1] * q), (x + c[0] * q, G + ev - .1, d + c[1] * q), (x, G + rf, d), (x, G + rf, d)], (n[0], .8, n[1]), 'steel', M('#7c93a4') if hip else M('#7a5a48'), flat=True); s.quad([(x + a[0] * q, G + ev - .12, d + a[1] * q), (x + c[0] * q, G + ev - .12, d + c[1] * q), (x, G + ev + .2, d), (x, G + ev + .2, d)], (0, -1, 0), 'wood', (.4, .32, .28), flat=True)
            for k in (-1, 1): [s.bar((x - w / 2, G + fl + y, d + k * w / 2), (x + w / 2, G + fl + y, d + k * w / 2), .06, .1, 'wood', (.8, .62, .5)) for y in (.35, .65, .95)]
        tower(.6, .8, 1.9, 1.7, 4., 6., True); tower(4., .4, 1.6, 1.4, 3.2, 4.2, False); b((1.5, G + 1.4, .1), (3.3, G + 1.5, 1.2), 'wood', (.8, .62, .5), flat=True); [s.bar((1.5, G + y, k), (3.3, G + y, k), .05, .07, 'wood', (.72, .56, .45)) for y in (1.9, 2.3) for k in (.1, 1.2)]
        b((3.3, G + 1.5, -.46), (4.7, G + 2.4, -.4), 'steel', BL, flat=True); b((-.2, G + .1, -.22), (1.4, G + 1.5, -.16), 'steel', M('#8a5f41'), flat=True)
        # 관 미끄럼틀: 서쪽으로 곧은 것, 앞쪽으로 휘감아 내려오는 것 둘
        way(s, [(-.3, G + 2.3, .8), (-1.4, G + 2.1, .7), (-3., G + 1.1, .3), (-4., G + .55, .1), (-4.7, G + .45, 0)], .42, BE, 10)
        for x, k in ((.9, -1), (4.4, 1)): way(s, [(x + k * .9 * math.sin(t * 1.25), G + 2.2 - 1.75 * t / 4, -.4 - .55 * t) for t in ([0, .6, 1.2, 1.8, 2.4, 3., 3.6, 4.] if fine else [0, 1.3, 2.7, 4.])], .42, BE, 10)
        # 노란 미끄럼틀(동쪽)
        for e in (-.32, .32): s.bar((4.8, G + 1.55, .4 + e), (8.6, G + .3, -.6 + e), .06, .28, 'steel', YE, caps=True); s.bar((8.6, G + .3, -.6 + e), (9.3, G + .25, -.75 + e), .06, .28, 'steel', YE, caps=True)
        s.quad([(4.8, G + 1.45, .08), (4.8, G + 1.45, .72), (8.6, G + .2, -.28), (8.6, G + .2, -.92)], (.3, 1, 0), 'steel', YE, flat=True); s.quad([(4.8, G + 1.41, .08), (4.8, G + 1.41, .72), (8.6, G + .16, -.28), (8.6, G + .16, -.92)], (-.3, -1, 0), 'steel', tuple(c * .7 for c in YE), flat=True)
        [tube(s, (x, G - .2, d), (x, G + 2.6, d), .06, YE, 8) for x, d in ((3., -1.), (5.2, 1.3), (-.9, 1.9), (2.2, 2.))]; way(s, [(3., G + 2.6, -1.), (3.6, G + 3., .2), (5.2, G + 2.6, 1.3)], .05, YE, 6)
        for x, d in ((-6.6, -5.6), (-3.3, -5.4), (.2, -5.)):                                     # 은빛 샤워 기둥 셋
            tube(s, (x, G - .2, d), (x, G + 2.9, d), .08, M('#b9c0c4'), 8); s.bar((x - .8, G + 2.8, d), (x + .8, G + 2.8, d), .05, .05, 'steel', M('#b9c0c4')); [tube(s, (x + k, G + 2.55, d), (x + k, G + 2.75, d), (.14, .04), M('#b9c0c4'), 8) for k in (-.8, .8)]
        way(s, [(-10.3, G - .1, -3.8), (-10.3, G + 2.6, -3.8), (-10.6, G + 2.9, -3.9), (-11., G + 2.7, -4.)], .06, YE, 8); tube(s, (6.2, G + 3.1, 1.6), (6.2, G + 3.7, 1.6), (.3, .42), M('#8fb81f'), 10); tube(s, (6.2, G - .2, 1.6), (6.2, G + 3.1, 1.6), .07, BR, 8); s.quad([(5., G + 3., -.5), (6.6, G + 2.7, -.5), (6.6, G + 2.7, .9), (5., G + 3., .9)], (.2, 1, 0), 'steel', YE, flat=True)
        for x, d, c in ((-11.7, -1.6, YE), (-10.4, -4., RD)): tube(s, (x, G - .2, d), (x, G + .4, d), .06, M('#4a4f52'), 6); s.bar((x - .45, G + .55, d), (x + .45, G + .55, d), .25, .35, 'steel', c, caps=True)   # 흔들의자
        palm(s, 15.8, -3.3, -1.95, 4.3, .4, 'box'); palm(s, 24.8, -3.9, -1.25, 4.3, 1.7, 'box'); palm(s, 39.2, -11.8, -.05, 4.2, 2.9, 'box'); palm(s, -61.8, 1.2, G, 4.5, 4.1, 'round'); return s

    def toilet28(fine):
        """지점 28 화장실 전체. 원점은 서쪽 콘크리트 덩이의 길 쪽 서쪽 모서리, d 는 동쪽. 2015년 참고 자료 세 방향에서 잰 것: 덩이 폭 2.9m 높이 4.7m, 처마 3.0~3.3m, 붉은 판벽과 가로창, 흰 벽의 세로창 둘과 문, 서쪽 문틀 벽. 긴 쪽 길이 22m 와 흰 지붕은 참고 자료(2015년보다 동쪽으로 길다). 동쪽 끝 6m 의 벽은 어림"""
        s = Shell(fine); C, C2, CR = P_('#a3a5a4'), P_('#8f9292'), P_('#e6e1d3'); q = s.quad; b = s.box; E, X1 = 22., 5.9; WD = (.5, .3, .26)
        n = 10 if fine else 4; top = lambda x: 3.4 + 1.3 * (1 - x / X1) ** 1.6; xs = [X1 * i / n for i in range(n + 1)]
        for d, k in ((0, -1), (2.9, 1)):
            for x, y in zip(xs, xs[1:]): q([(x, -.6, d), (y, -.6, d), (y, top(y), d), (x, top(x), d)], (0, 0, k), 'plaster', C, step=2)
        for x, y in zip(xs, xs[1:]): q([(x, top(x), 0), (y, top(y), 0), (y, top(y), 2.9), (x, top(x), 2.9)], (.3, 1, 0), 'plaster', P_('#e9ebea'), flat=True)
        f = Face(s, (0, 0, 2.9), (0, -1), (-1, 0)); f.rect(0, 2.9, -.6, 4.7, 'plaster', C, step=1.5); g = Face(s, (0, 0, 0), (1, 0), (0, -1)); win(f, 1.75, 2.9, 1.5, 2.1, 1, '#6d787d', '#2b3a40'); win(g, 0, .7, 1.5, 2.1, 1, '#6d787d', '#2b3a40')
        if fine: [f.rect(a - .02, a + .02, h - .02, h + .02, 'steel', M('#6f7272'), .004, flat=True) for a in (.4, .95, 1.5, 2.05, 2.6) for h in (.4, 1.2, 2.5, 3.3, 4.1)]
        # 덩이 동쪽 면의 두 문
        h = Face(s, (X1, 0, 2.9), (-1, 0), (0, 1)); [(h.rect(X1 - x - .75, X1 - x, 0, 2.15, 'glass', lin('#3f4d52'), .02, uv=ONE, flat=True), h.slab(X1 - x - .8, X1 - x + .05, 2.12, 2.2, 0, .05, 'steel', M('#8b9599'))) for x in (.55, 1.75)]
        # 서쪽 문틀 벽과 지붕
        b((.5, 2.85, -2.7), (1.7, 3.3, 0), 'plaster', C, flat=True); b((.5, -.6, -2.7), (3.6, 3.3, -2.4), 'plaster', C2, skip='b', step=2); [g.rect(x, x + .8, 0, 2.15, 'glass', lin('#3f4d52'), .02, uv=ONE, flat=True) for x in (2.9, 4.)]; win(g, 3., 3.5, 2.5, 2.9, 1, '#6d787d', '#2b3a40'); win(g, 3.9, 4.9, 2.5, 2.9, 2, '#6d787d', '#2b3a40')
        # 긴 지붕, 갈색 살 처마 밑
        b((.5, 2.97, 2.9), (X1, 3.3, E), 'plaster', C, skip='bt', step=2.5); q([(.5, 3.3, 2.9), (X1, 3.3, 2.9), (X1, 3.3, E), (.5, 3.3, E)], (0, 1, 0), 'plaster', P_('#e9ebea'), step=5); q([(.5, 2.97, 2.9), (3.2, 2.97, 2.9), (3.2, 2.97, E), (.5, 2.97, E)], (0, -1, 0), 'wood', WD, step=4)
        for a, c in (((.55, 3.3, 2.95), (.75, 3.42, E - .05)), ((X1 - .2, 3.3, 2.95), (X1, 3.42, E - .05)), ((.75, 3.3, E - .25), (X1 - .2, 3.42, E - .05))): b(a, c, 'plaster', P_('#eef0ef'), skip='b', flat=True)
        b((1.8, 3.3, 5.2), (4.3, 3.75, 8.2), 'steel', M('#d9dcda'), skip='b', flat=True); b((2.9, 3.3, 9.5), (4.7, 3.55, 18.5), 'steel', M('#b9c6c8'), skip='b', flat=True)
        if fine: [b((.62, 2.91, d), (3.1, 2.97, d + .05), 'wood', WD, skip='t', flat=True) for d in [3. + .28 * i for i in range(int((E - 3.6) / .28))]]
        # 우묵한 뒷벽: 창과 회색 문
        r = Face(s, (3.1, 0, 9.6), (0, -1), (-1, 0)); r.rect(0, 6.7, -.6, 2.97, 'plaster', CR, step=1.5); r.rect(5.95, 6.6, 0, 2.1, 'steel', M('#84918f'), .03, flat=True); win(r, 5.3, 5.75, 1.26, 2.15, 1, '#6d787d', '#34454b'); r.rect(.35, 1.3, 0, 2.15, 'glass', lin('#46565b'), .02, uv=ONE, flat=True); r.slab(.3, 1.35, 2.13, 2.22, 0, .05, 'steel', M('#8b9599'))
        # 붉은 판벽
        b((1.85, -.6, 4.6), (3.1, 2.7, 8.1), 'wood', (.4, .2, .18), skip='brt', step=2); b((1.9, 2.7, 4.75), (3.1, 2.97, 7.95), 'plaster', CR, skip='brt', flat=True); w = Face(s, (1.85, 0, 8.1), (0, -1), (-1, 0)); win(w, 1.4, 2.9, 1.74, 2.17, 1, '#8b9599', '#22312f'); [w.line(a, 0, 2.7, .02, '#2c1714') for a in (1.35, 2.95)]
        # 흰 벽
        b((1.7, -.6, 9.5), (X1, 2.97, E - .7), 'plaster', CR, skip='brt', step=1.5); b((.6, -.6, E - .7), (X1, 2.97, E), 'plaster', C, skip='bt', step=2); w = Face(s, (1.7, 0, E - .7), (0, -1), (-1, 0)); T0 = E - .7; at = lambda d: T0 - d
        for d in (10., 11.15, 17.): w.glaze(at(d + .4), at(d), .8, 2.3, 1, [1, .9, .5], '#7f8c92', '#42545b', '#8a9296', bar=.05, deep=.04) if fine else w.rect(at(d + .4), at(d), .8, 2.3, 'glass', lin('#42545b'), .02, uv=ONE, flat=True)
        w.rect(at(13.1), at(12.2), 0, 2.2, 'steel', M('#4d5552'), .01, flat=True); w.slab(at(13.15), at(13.1), 0, 2.25, 0, .03, 'steel', M('#c9c6ba')); w.rect(at(19.6), at(18.7), 0, 2.1, 'steel', M('#84918f'), .02, flat=True)
        if fine:
            for d in (9.65, 11.75): w.slab(at(d + .4), at(d), 2.3 if d > 10 else 2.1, 2.5 if d > 10 else 2.3, 0, .03, 'steel', M('#eef1f3')); w.slab(at(d + .4), at(d), 2.5 if d > 10 else 2.3, 2.54 if d > 10 else 2.34, 0, .035, 'steel', M('#3a63b0'))
            w.slab(at(10.95), at(10.65), .95, 1.4, 0, .12, 'steel', M('#c2332f'))
        q([(X1, -.6, 2.9), (X1, -.6, E), (X1, 2.97, E), (X1, 2.97, 2.9)], (1, 0, 0), 'plaster', C2, step=4); q([(0, -.6, 0), (0, -.6, 2.9), (X1, -.6, 2.9), (X1, -.6, 0)], (0, -1, 0), 'plaster', C2, flat=True); q([(-.6, .03, -2.8), (3.1, .03, -2.8), (3.1, .03, E), (-.6, .03, E)], (0, 1, 0), 'concrete', P_('#9a9c9b'), step=3); return s

    def shed27(fine):
        """지점 27~28 사이 풀밭의 작은 건물, 흰 상자, 둘레의 초록 울. 지붕의 갈색 테두리와 밝은 가운데는 참고 자료, 벽과 높이는 어림. 원점 (-2146, 427.5)"""
        s = Shell(fine); i0 = len(s.p); w = Shell; R = ccw([(-2.2, -3.6), (2.2, -3.6), (2.2, 3.6), (-2.2, 3.6)]); H = 2.7
        for f, L in walls(s, R):
            f.rect(0, L, -.5, H, 'plank_old', (.95, .9, .85), step=2); f.slab(-.02, L + .02, -.5, .2, 0, .06, 'concrete', P_('#8f918c'))
            if L > 5: win(f, 1., 2.6, 1., 2.1); win(f, L - 2.6, L - 1., 1., 2.1)
            elif f.n[1] > 0: f.rect(L / 2 - .5, L / 2 + .5, 0, 2.1, 'steel', M('#5b6467'), .03, flat=True)
        s.box((-2.8, H, -4.3), (2.8, H + .28, 4.3), 'wood', (.42, .33, .28), step=3); s.box((-2., H + .28, -3.4), (2., H + .4, 3.4), 'steel', M('#bfb8a4'), skip='b', flat=True); s.box((-.8, H + .4, -.2), (.8, H + 1., 1.5), 'steel', M('#d9d9d2'), skip='b', flat=True); turn(s, i0, (0, 0), -5)
        s.box((-12.9, 0, -5.6), (-10.7, 2.4, -2.), 'steel', M('#e9ecec'), skip='b', flat=True); [s.box((-13, .1 + k, -5.65), (-10.6, .2 + k, -1.95), 'steel', M('#c9cecd'), flat=True) for k in (0, 2.25)]; s.box((-13.6, -.4, -6.4), (-8.4, .06, -1.2), 'concrete', P_('#a4a7a0'), skip='b', flat=True)
        rail(s, [(-7.1, 5), (-6.4, -5.2), (6., -5.), (6.3, 4.6), (-7.1, 5)], 0, '#4f7a5c', 1.2, 2.); return s

    def garden27(fine):
        """시천교 서쪽 마당의 초록 틀 온실 두 채와 초록 울, 화분 상자. 자리는 참고 자료, 높이와 유리 나눔은 어림. 원점 (-2115.5, 431.5)"""
        s = Shell(fine); GR = '#3d6b52'
        for x, d in ((-2.6, .3), (2., -.2)):
            f = sides(s, x - 2., x + 2., d - 2., d + 2.)
            for k, g in f.items(): g.rect(0, 4, -.4, .5, 'concrete', P_('#a8aaa4'), flat=True); g.glaze(0, 4, .5, 2.4, 4, [1, .5], GR, '#a9bcb8', bar=.07, deep=.06) if fine else g.rect(0, 4, .5, 2.4, 'glass', lin('#a9bcb8'), flat=True, uv=ONE)
            f['n'].rect(1.5, 2.5, 0, 2.05, 'steel', M('#c5cfcc'), .07, flat=True)
            for k in (-1, 1): s.quad([(x + k * 2.1, 2.4, d - 2.1), (x, 3.1, d - 2.1), (x, 3.1, d + 2.1), (x + k * 2.1, 2.4, d + 2.1)], (k * .35, 1, 0), 'steel', M('#c4cbc8'), flat=True); [s.quad([(x - 2.05, 2.4, d + k * 2.), (x + 2.05, 2.4, d + k * 2.), (x, 3.08, d + k * 2.), (x, 3.08, d + k * 2.)], (0, 0, k), 'glass', lin('#a9bcb8'), uv=ONE, flat=True)]; [s.bar((x + k * 2.12, 2.42, d + e), (x, 3.12, d + e), .06, .06, 'steel', M(GR)) for e in ((-2.1, -.7, .7, 2.1) if fine else (-2.1, 2.1))]
            s.bar((x, 3.12, d - 2.1), (x, 3.12, d + 2.1), .08, .08, 'steel', M(GR))
        P = [(-10.6, 5.4), (10.4, 3.4), (10.4, -4.6), (-10.6, -2.6), (-10.6, 5.4)]
        rail(s, [P[0], (-1.5, 4.55)], 0, GR, 1.4, 1.8); rail(s, [(.8, 4.3), *P[1:]], 0, GR, 1.4, 1.8)
        for x0, x1, d0, d1 in ((-10, -8.2, -1.8, 1.4), (-8, -5., -2.4, -1.4), (4.6, 9.8, -4., -2.9), (8.6, 9.9, -2.6, .4)): s.box((x0, -.3, d0), (x1, .45, d1), 'wood', (.75, .66, .56), skip='b', flat=True); s.box((x0 + .1, .4, d0 + .1), (x1 - .1, .5, d1 - .1), 'plaster', P_('#5e6a46'), skip='b', flat=True)
        return s

    def kiosk27(fine):
        """시천교 밑 서쪽의 파란 지붕 작은 매점, 앞의 갈색 차양, 분홍 파라솔 둘. 자리와 지붕 색은 참고 자료, 벽과 높이는 어림. 원점 (-2106.2, 413)"""
        s = Shell(fine); f = sides(s, -2., 1.9, -.6, 1.9); H = 2.5
        for k, L in (('s', 3.9), ('n', 3.9), ('e', 2.5), ('w', 2.5)): f[k].rect(0, L, -.3, H, 'panel', T('#d3d8d8'), mod=.6, flat=True)
        f['s'].glaze(.4, 2.5, 1., 2.1, 3, [1], '#e3e6e5', '#4d626b'); f['s'].rect(2.8, 3.6, 0, 2.05, 'steel', M('#9aa5a8'), .03, flat=True); f['s'].slab(.3, 2.6, .9, .98, 0, .35, 'steel', M('#c9cecd')); s.box((-2.15, H, -.7), (2.05, H + .22, 2.05), 'steel', M('#3f78b8'), flat=True)
        for x in (-2.7, 2.8): [s.box((x - .04, -.2, d - .04), (x + .04, 2.45, d + .04), 'steel', M('#8d9294'), skip='b', flat=True) for d in (-.75, -3.4)]
        s.quad([(-2.85, 2.5, -3.5), (2.95, 2.5, -3.5), (2.95, 2.62, -.7), (-2.85, 2.62, -.7)], (0, 1, 0), 'steel', M('#8d8474'), flat=True); s.quad([(-2.85, 2.46, -3.5), (2.95, 2.46, -3.5), (2.95, 2.58, -.7), (-2.85, 2.58, -.7)], (0, -1, 0), 'steel', M('#5f5a50'), flat=True); s.box((-2.85, 2.38, -3.55), (2.95, 2.52, -3.47), 'steel', M('#7b7364'), flat=True)
        for x, d in ((.2, 3.), (-3.8, -.2)): mush(s, x, d, 0, 1., 2.3, M('#d9767f'), M('#d9dcda')); s.box((x - .4, .68, d - .4), (x + .4, .74, d + .4), 'steel', M('#e6e8e6'), flat=True)
        return s

    def blue8(fine):
        """지점 8 왼쪽의 파란 지붕 창고(위에서 보면 ㄷ 자)와 앞마당의 흰 2층 사무동. 원점은 남쪽 동의 남동 모서리, 방위는 -19.5도. 지붕 용마루와 환기구, 주황빛 처마, 북동쪽 깎인 모서리는 참고 자료"""
        s = Shell(fine); EV, RG = 10., 11.6; BL, W, LO = T('#2f70a6'), T('#bfc7c9'), T('#8b9599')
        def side(f, L, y=-3., doors=False):
            f.rect(0, L, y, 3.2, 'panel', LO, mod=1.3, step=20); f.rect(0, L, 3.2, EV, 'panel', W, mod=1.3, step=20); f.slab(-.1, L + .1, EV - .25, EV + .1, 0, .3, 'steel', M('#b0674a'))
            n = max(1, int(L / 6.5))
            for i in range(n):
                a = L * (i + .5) / n; win(f, a - 1.7, a + 1.7, 6.2, 7.4, 3, '#e1e5e4', '#33444c')
                if doors and i % 2: f.rect(a - 2, a + 2, y, 4.2 - 2, 'rib', T('#79868b'), .03, uv=[(0, 0), (0, 3), (3, 3), (3, 0)], flat=True)
            for i in range(1, int(L / 6)): f.line(6 * i, y, EV, .06, '#9aa3a6')
        def ns(x0, x1, d0, d1):                                   # 용마루가 남북으로 선 동
            m = (x0 + x1) / 2; g = RG - EV
            for a, k in ((x0 - .3, -1), (x1 + .0, 1)): s.quad([(a, EV, d0 - .3), (m, RG, d0 - .3), (m, RG, d1 + .3), (a, EV, d1 + .3)], (k * g, m - x0, 0), 'rib', BL, uv=[(0, 0), (0, 12), (d1 - d0, 12), (d1 - d0, 0)], step=24)
            for d, k in ((d0, -1), (d1, 1)): s.quad([(x0, EV, d), (x1, EV, d), (m, RG, d), (m, RG, d)], (0, 0, k), 'panel', W, flat=True)
            return [(m, d0 + (d1 - d0) * (i + .5) / 7) for i in range(7)]
        def ew(x0, x1, d0, d1, cut=0.):                           # 용마루가 동서로 누운 동. cut 은 북동쪽 깎인 모서리
            m = (d0 + d1) / 2; w = m - d0; g = RG - EV; q = lambda P, k: s.quad(P, (0, w, k * g), 'rib', BL, uv=[(p[0], abs(p[2] - m)) for p in P], step=24)
            q([(x0, EV, d0 - .3), (x1 + .3, EV, d0 - .3), (x1 + .3, RG, m), (x0, RG, m)], -1)
            if cut: e = d1 - cut * .55; y = RG - g * (e - m) / w; q([(x0, EV, d1), (x1 - cut, EV, d1), (x1 - cut, RG, m), (x0, RG, m)], 1); q([(x1 - cut, EV, d1), (x1, y, e), (x1 + .3, RG, m), (x1 - cut, RG, m)], 1)
            else: q([(x0, EV, d1 + .3), (x1 + .3, EV, d1 + .3), (x1 + .3, RG, m), (x0, RG, m)], 1)
            t = EV if not cut else y; s.quad([(x1, EV, d0), (x1, EV, d1 - cut * .55), (x1, t, d1 - cut * .55), (x1, RG, m)], (1, 0, 0), 'panel', W, flat=True)
            return [(x0 + (x1 - x0) * (i + .5) / 4, m) for i in range(4)]
        v = ns(-63.5, -40, -1.6, 91) + ew(-40, 0, 63.9, 92.4, 14.) + ew(-40, .6, 0, 29.4)
        for x, d in v: s.box((x - .45, RG - .1, d - .45), (x + .45, RG + .8, d + .45), 'steel', M('#4d6274'), skip='b', flat=True)
        for f, L, k in ((Face(s, (-63.5, 0, 91), (0, -1), (-1, 0)), 92.6, 1), (Face(s, (-63.5, 0, -1.6), (1, 0), (0, -1)), 23.5, 0), (Face(s, (-40, 0, 29.4), (0, 1), (1, 0)), 34.5, 1), (Face(s, (-40, 0, 91), (-1, 0), (0, 1)), 23.5, 0),
                        (Face(s, (-40, 0, 63.9), (1, 0), (0, -1)), 40, 1), (Face(s, (0, 0, 63.9), (0, 1), (1, 0)), 20.8, 0), (Face(s, (-14, 0, 92.4), (-1, 0), (0, 1)), 26, 0), (Face(s, (-40, 0, 0), (1, 0), (0, -1)), 40.6, 0), (Face(s, (.6, 0, 0), (0, 1), (1, 0)), 29.4, 1), (Face(s, (.6, 0, 29.4), (-1, 0), (0, 1)), 40.6, 1)): side(f, L, doors=k)
        L = math.hypot(14, 7.7); side(Face(s, (0, 0, 84.7), (-14 / L, 7.7 / L), (7.7 / L, 14 / L)), L)
        # 흰 사무동
        g = sides(s, -15.5, 1.5, 48, 60); H = 7.2
        for k, L in (('s', 17), ('n', 17), ('e', 12), ('w', 12)):
            g[k].rect(0, L, -3, H, 'panel', WHITE, mod=1.2, step=10); g[k].slab(-.05, L + .05, H - .3, H + .15, -.2, .08, 'steel', M('#eef0ef')); n = round(L / 3.2)
            for y in (.2, 3.7):
                for i in range(n): win(g[k], L * (i + .5) / n - 1, L * (i + .5) / n + 1, y + .1, y + 1.6)
        s.quad([(-15.5, H - .1, 48), (1.5, H - .1, 48), (1.5, H - .1, 60), (-15.5, H - .1, 60)], (0, 1, 0), 'steel', M('#dfe4e6'), step=12); s.box((-6.5, H - .1, 53.5), (-1., H + 1.5, 59), 'steel', M('#d3d9db'), skip='b', flat=True)
        return s
    return dict(deck15=deck15, station26=station26, center27=center27, solar27=solar27, hall29=hall29, blue8=blue8, sail29=sail29, seats29=seats29, deck29=deck29, play28=play28, play29=play29, toilet28=toilet28, shed27=shed27, garden27=garden27, kiosk27=kiosk27)
