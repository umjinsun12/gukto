"""충주탄금대 인증센터 앞(128.34~128.42km 왼쪽)의 한옥 팔각 정자와 연못 데크:
  blender -b --factory-startup -P scripts/assets/tangeumdae_pond.py -- public/models/namhangang-tangeumdae-buildings.glb && node scripts/assets/pack_glb.mjs public/models/namhangang-tangeumdae-buildings.glb
원점은 정자 한가운데의 땅. x 는 길에서 오른쪽, d 는 길을 따라 앞, y 는 위다. 자리와 방위는 sections/namhangang-107-128-look.ts 의 POND_SITE.
데크와 연못, 돌마당의 자리는 최근 참고 자료(1px 12.5cm)에서 쟀다. 정자의 높이와 폭, 난간과 기둥의 꼴은 참고 자료(2015-09, 2018-06)에서 풀었다. 데크의 높이와 다리, 물 높이, 난간살의 수는 어림이다.
기와는 새재 건물과 같은 재질(roofs.py 의 giwa)을 쓴다. 현수막과 축제 장식, 튤립 화단은 임시로 둔 것이라 넣지 않는다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_hangang import B
from buildings_bukhangang import Shell, M, P_
import roofs as R
from mathutils import Vector as V
S, C, W = 'steel', 'concrete', 'wood'
AT = (-17., 373.5); q_ = lambda P: [(l - AT[0], s - AT[1]) for l, s in P]                  # 참고 자료에서 잰 [옆 거리, 노선 거리 - 128000] 을 모형 좌표로
RED, DARK, BROWN, TILE = '#69391f', '#4d291a', '#5b3024', '#3f4246'
# ---- 부품 -------------------------------------------------------------------------------------------------------
def turn(s, c, prof, mat, tint, n=10, ph=0.):
    """세로 축 둘레로 돌린 몸. prof 는 [(반지름, 높이)…] 아래에서 위로"""
    n = n if s.fine else max(6, n // 2); at = lambda r, y, k: (c[0] + r * math.sin(ph + math.tau * k / n), y, c[1] + r * math.cos(ph + math.tau * k / n))
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        for k in range(n):
            a = ph + math.tau * (k + .5) / n; dy = y1 - y0; s.quad([at(r0, y0, k), at(r0, y0, k + 1), at(r1, y1, k + 1), at(r1, y1, k)], (math.sin(a) * dy, r0 - r1, math.cos(a) * dy), mat, tint, flat=True)
def poly(s, P, y, mat, tint, deep=0., side=None, up=1):
    """볼록하거나 별꼴인 다각형 윗면(가운데로 모은 부채)과 옆면"""
    cx, cd = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
    for a, b in zip(P, P[1:] + P[:1]):
        s.quad([(cx, y, cd), (a[0], y, a[1]), (b[0], y, b[1]), (b[0], y, b[1])], (0, up, 0), mat, tint, flat=True)
        if deep: n = (b[1] - a[1], 0, a[0] - b[0]); m = ((a[0] + b[0]) / 2 - cx) * n[0] + ((a[1] + b[1]) / 2 - cd) * n[2]; s.quad([(a[0], y - deep, a[1]), (b[0], y - deep, b[1]), (b[0], y, b[1]), (a[0], y, a[1])], n if m > 0 else (-n[0], 0, -n[2]), mat, side or tint, flat=True)
# ---- 정자 -------------------------------------------------------------------------------------------------------
N, PH = 8, math.radians(9); corner = lambda r, k: (r * math.sin(PH + math.tau * k / N), r * math.cos(PH + math.tau * k / N))
def pavilion(fine):
    s = Shell(fine); red, dark = M(RED), M(DARK); RC, FL = 2.35, .42                      # 기둥 자리의 반지름, 마루 높이
    v = lambda r, k, y: (lambda c: (c[0], y, c[1]))(corner(r, k))
    ring = lambda r0, r1, y, mat, t, up: [s.quad([v(r0, k, y), v(r0, k + 1, y), v(r1, k + 1, y), v(r1, k, y)], (0, up, 0), mat, t, flat=True) for k in range(N)]
    wall = lambda r, y0, y1, mat, t, e=1: [s.quad([v(r, k, y0), v(r, k + 1, y0), v(r, k + 1, y1), v(r, k, y1)], (e * math.sin(PH + math.tau * (k + .5) / N), 0, e * math.cos(PH + math.tau * (k + .5) / N)), mat, t, flat=True) for k in range(N)]
    # 마루: 가운데로 모은 널과 둘레 귀틀
    poly(s, [corner(RC - .02, k) for k in range(N)], FL, 'plank_old', M('#b98a63')); wall(RC + .1, FL - .22, FL + .02, S, dark); ring(RC - .1, RC + .1, FL + .02, S, red, 1); ring(0.02, RC + .1, FL - .22, S, dark, -1)
    for k in range(N):
        c = corner(RC, k); turn(s, c, [(.3, -.3), (.3, .1), (.24, .16)], C, P_('#b9b7b0'), 8); turn(s, c, [(.165, .14), (.16, 1.6), (.145, 3.02)], S, red, 12)
        a, b = v(RC, k, 0), v(RC, k + 1, 0); u = tuple(q - p for p, q in zip(a, b)); on = lambda t, y, o=0.: (a[0] + u[0] * t + math.sin(PH + math.tau * (k + .5) / N) * o, y, a[2] + u[2] * t + math.cos(PH + math.tau * (k + .5) / N) * o)
        s.bar(on(0, 2.66), on(1, 2.66), .13, .26, S, red); s.bar(on(0, 2.98), on(1, 2.98), .3, .16, S, dark); s.bar(on(-.09, 3.14), on(1.09, 3.14), .2, .18, S, red)     # 창방, 평방, 도리
        g = corner(1., k)
        for h, l, y in ((.12, .62, 2.86), (.1, .46, 2.7)): s.bar((c[0] - g[0] * .3, y, c[1] - g[1] * .3), (c[0] + g[0] * l, y + .03, c[1] + g[1] * l), .1, h, S, red, caps=True)          # 기둥머리 익공
        if k == 4: continue                                 # 데크 쪽 한 칸은 드나드는 자리
        # 계자난간: 밖으로 휜 난간동자, 뚫린 머름판, 둥근 돌난대
        s.bar(on(.05, FL + .1, .04), on(.95, FL + .1, .04), .07, .16, S, dark); s.bar(on(.05, FL + .46, .1), on(.95, FL + .46, .1), .06, .07, S, red); s.bar(on(.02, FL + .92, .3), on(.98, FL + .92, .3), .085, .085, S, M('#8a4f2c'))
        n = 5 if fine else 3
        for i in range(n):
            t = .1 + .8 * i / (n - 1); P = [on(t, FL + .02, .07), on(t, FL + .34, .1), on(t, FL + .62, .2), on(t, FL + .9, .3)]; [s.bar(p, q, .1, .09, S, red) for p, q in (zip(P, P[1:]) if fine else ((P[0], P[3]),))]
            if fine and i < n - 1: t += .4 / (n - 1); s.bar(on(t - .075, FL + .3, .06), on(t + .075, FL + .3, .06), .03, .11, S, dark)
    # 지붕: 여덟 면. 처마 끝이 들리고 가운데가 휘어 내린다
    RE, RT, Y0, Y1, LIFT, SAG = 3.72, .34, 3.3, 5.0, .3, .3; T, K = R.tone(TILE), R.tone('#383b40')
    for k in range(N):
        a, b, c, d = v(RE, k, Y0), v(RE, k + 1, Y0), v(RT, k + 1, Y1), v(RT, k, Y1); at = R.plane(s, a, b, c, d, T, 'giwa', (LIFT, LIFT), SAG, '#5a5d61', '#663822', under=False); u3 = V((0, .11, 0)); R.patch(s, lambda i, j: (at(i, j * .8)[0] - u3, (i * 2.4, j * 3)), 6 if fine else 2, 4 if fine else 1, (0, -1, 0), S, M('#6b3e24'))
        R.cap(s, R.hipline(a, d, LIFT, SAG, fine), .125, .15, K, ('#3a3d41', .23))
        # 서까래: 처마 밑의 둥근 나무와 흰 마구리
        m = 9 if fine else 4
        for i in range(m):
            t = (i + .5) / m; p = at(t, .012)[0]; o = (p.x, p.y - .16, p.z); f = .66 / RE * 1.02; q = (o[0] * (1 - f), o[1] + .2, o[2] * (1 - f)); L = math.hypot(o[0], o[2]); n = (o[0] / L, -.15, o[2] / L); s.bar(q, o, .1, .1, S, red); x = (n[2] * .056, 0, -n[0] * .056); e = tuple(o[j] + n[j] * .008 for j in range(3))
            s.quad([(e[0] - x[0], e[1] - .056, e[2] - x[2]), (e[0] + x[0], e[1] - .056, e[2] + x[2]), (e[0] + x[0], e[1] + .056, e[2] + x[2]), (e[0] - x[0], e[1] + .056, e[2] - x[2])], n, C, P_('#e6e2d6'), flat=True)
    poly(s, [corner(RC + .05, k) for k in range(N)], 3.22, S, M('#6b3e24'), up=-1)                       # 반자
    wall(RC, 3.2, 3.69, S, M('#593220'))                                                          # 도리와 지붕 사이를 막은 널
    # 절병통
    turn(s, (0, 0), [(.42, 4.9), (.5, 5.06), (.44, 5.14), (.3, 5.18), (.36, 5.3), (.52, 5.4), (.36, 5.44), (.24, 5.5), (.3, 5.62), (.2, 5.74), (.12, 5.78), (.2, 5.88), (.12, 5.98), (.07, 6.02), (.12, 6.1), (.03, 6.24), (.0, 6.36)], C, P_('#45484d'), 12); return s
# ---- 돌마당과 연못 데크 -----------------------------------------------------------------------------------------
YARD = q_([(-10., 363.2), (-14., 363.4), (-17.2, 365.2), (-20.6, 368.6), (-22., 373), (-21.8, 378), (-19.6, 385.2), (-17.4, 383.), (-13.7, 378.4), (-11.5, 375.6), (-9.7, 372.4), (-9., 369.), (-8.7, 365.6), (-8.6, 363.)])
WAYS = [q_(P) for P in ([(-17.6, 367.6), (-32.3, 360.2), (-38.7, 373.2), (-26.4, 378.6), (-30., 386.8), (-36.8, 384.4), (-44.2, 398.8), (-69., 386.8)], [(-30., 386.8), (-28.9, 387.32)], [(-49.2, 396.4), (-53.3, 408.3), (-65.9, 402.7), (-69., 409.2), (-61., 412.9)], [(-36.2, 368.), (-41.8, 365.6), (-34.8, 350.2), (-39.4, 348.2)])]
PADS = [q_(P) for P in ([(-43.7, 350.), (-40.7, 352.), (-38., 349.5), (-36.2, 344.2), (-40., 343.5)], [(-62.7, 411.9), (-59., 410.9), (-54., 414.3), (-60.5, 417.7), (-63.4, 416.)])]
POND = q_([(-25, 362), (-24.5, 357), (-24.7, 352.5), (-26.5, 349.8), (-30, 349), (-34.5, 348.6), (-38, 349.6), (-38.5, 352), (-40, 356), (-42.5, 358.6), (-47, 359.2), (-51, 361.5), (-54, 366), (-55.3, 371), (-56, 376), (-57.5, 379), (-60.5, 382), (-63.3, 385), (-64.5, 388), (-66.5, 392), (-69, 396.5), (-72, 401), (-72, 405.5), (-71, 410), (-70.5, 414), (-67, 416.2), (-63, 415), (-60.5, 411.8), (-58.5, 409.2), (-53, 409.8), (-50.5, 404), (-48.6, 399.6), (-42, 400), (-38, 399.5), (-35, 397), (-33.2, 393), (-31.6, 389), (-27.6, 386), (-25.3, 378.5), (-28, 376.3), (-31.5, 374.5), (-31.5, 370), (-30, 367), (-27, 365.5)])
TOP, WATER, HALF = .12, -1.15, .98
def legs(a, b): L = math.dist(a, b); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); return L, t, (t[1], -t[0])
RUNS = [(a, b, *legs(a, b)) for w in WAYS for a, b in zip(w, w[1:])]
def covered(p, me):
    """다른 데크나 마당 위의 점인가(난간을 두지 않는 자리)"""
    for j, (a, b, L, t, n) in enumerate(RUNS):
        u = (p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1]; w = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]
        if j != me and -HALF + .06 < u < L + HALF - .06 and abs(w) < HALF - .06: return True
    for P in PADS + [YARD]:
        o = False
        for a, b in zip(P, P[1:] + P[:1]): o ^= (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]
        if o: return True
    return False
def deck(fine):
    s = Shell(fine); br, bd = M(BROWN), M('#a08672'); poly(s, YARD, .06, C, P_('#514f4d'), .7, P_('#8b8a84'))
    for j, (a, b, L, t, n) in enumerate(RUNS):
        at = lambda u, w, y: (a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w); y = TOP + .002 * (j % 3); u0, u1 = -HALF, L + HALF; tw, th = B.TILE['plank_old']
        s.quad([at(u0, -HALF, y), at(u1, -HALF, y), at(u1, HALF, y), at(u0, HALF, y)], (0, 1, 0), 'plank_old', bd, uv=[(0, u0 / th), (0, u1 / th), (2 * HALF / tw, u1 / th), (2 * HALF / tw, u0 / th)], step=6)   # 널은 가로로 깔린다
        s.quad([at(u0, -HALF, y - .26), at(u1, -HALF, y - .26), at(u1, HALF, y - .26), at(u0, HALF, y - .26)], (0, -1, 0), S, M('#4a3a30'), flat=True)
        for w in (-HALF, HALF): s.quad([at(u0, w, y - .26), at(u1, w, y - .26), at(u1, w, y), at(u0, w, y)], (n[0] * w, 0, n[1] * w), S, br, flat=True)
        for u in (u0, u1): s.quad([at(u, -HALF, y - .26), at(u, HALF, y - .26), at(u, HALF, y), at(u, -HALF, y)], (t[0] * (u - 1), 0, t[1] * (u - 1)), S, br, flat=True)
        m = max(1, round(L / 3.2)); [s.bar(at(L * i / m, w, -2.4), at(L * i / m, w, -.12), .14, .14, S, M('#4e3a30')) for i in range(m + 1) for w in (-.8, .8)]
        # 난간: 끊기지 않는 자리마다 이어서 기둥, 가로대 셋, 난간살
        for w in (-HALF + .06, HALF - .06):
            k = int((u1 - u0) / .1); free = [not covered(at(u0 + .1 * i, w, 0)[::2], j) and (.0 <= u0 + .1 * i <= L or not covered(at(u0 + .1 * i, w * 1.0, 0)[::2], j)) for i in range(k + 1)]; i = 0
            while i <= k:
                if not free[i]: i += 1; continue
                e = i
                while e < k and free[e + 1]: e += 1
                A, Z = u0 + .1 * i, u0 + .1 * e; i = e + 1
                if Z - A < .5: continue
                c = max(1, round((Z - A) / 1.8)); [s.bar(at(A, w, TOP + h), at(Z, w, TOP + h), .07 if h < 1 else .1, .07, S, br) for h in (.2, .72, 1.02)]
                for q in range(c + 1): u = A + (Z - A) * q / c; s.box(tuple(v - o for v, o in zip(at(u, w, TOP - .2), (.06, 0, .06))), tuple(v + o for v, o in zip(at(u, w, TOP + 1.18), (.06, 0, .06))), S, br, skip='b', flat=True); fine and s.box(tuple(v - o for v, o in zip(at(u, w, TOP + 1.18), (.08, 0, .08))), tuple(v + o for v, o in zip(at(u, w, TOP + 1.24), (.08, 0, .08))), S, br, flat=True)
                if fine: [s.bar(at(A + (Z - A) * (q + f) / c, w, TOP + .2), at(A + (Z - A) * (q + f) / c, w, TOP + 1.), .05, .05, S, br) for q in range(c) for f in (.25, .5, .75)]
    for P in PADS: poly(s, P, TOP + .008, 'plank_old', bd, .3, br)
    # 연못: 물은 둘레보다 조금 크게 깔아 둑 속에 묻는다. 섬은 낮은 풀 둔덕과 가장자리 돌
    from mathutils.geometry import tessellate_polygon
    for f in tessellate_polygon([[V((x, d, 0)) for x, d in POND]]): p = [(POND[i][0], WATER, POND[i][1]) for i in f]; s.quad([*p, p[2]], (0, 1, 0), S, M('#33453f'), flat=True)
    ox, od = q_([(-45., 381.8)])[0]; el = lambda r, y, k: (ox + 4.4 * r * math.sin(math.tau * k / 14), y, od + 6. * r * math.cos(math.tau * k / 14))
    for r0, y0, r1, y1 in ((1.05, -1.6, 1., -1.), (1., -1., .72, -.55), (.72, -.55, .3, -.35), (.3, -.35, 0., -.32)): [s.quad([el(r0, y0, k), el(r0, y0, k + 1), el(r1, y1, k + 1), el(r1, y1, k)], (math.sin(math.tau * (k + .5) / 14) * .5, 1, math.cos(math.tau * (k + .5) / 14) * .5), C, P_('#55682f'), flat=True) for k in range(14)]
    # 돌마당 둘레의 화강암 걸상 셋과 검은 화분(2018년 참고 자료)
    for l, d, a in ((-17.6, 381.6, 34), (-14.6, 376.8, 34), (-11.2, 368.8, 100)):
        (x, z), = q_([(l, d)]); u = (math.sin(math.radians(a)), math.cos(math.radians(a))); s.bar((x - u[0] * .7, .46, z - u[1] * .7), (x + u[0] * .7, .46, z + u[1] * .7), .42, .12, C, P_('#b9bab8'), caps=True); [s.bar((x + u[0] * (g - .07), .23, z + u[1] * (g - .07)), (x + u[0] * (g + .07), .23, z + u[1] * (g + .07)), .4, .36, C, P_('#a9aaa8'), caps=True) for g in (-.5, .5)]
    for l, d in ((-10.4, 366.), (-11.2, 371.3), (-13.4, 375.), (-16.3, 379.5), (-19.2, 382.6)): (x, z), = q_([(l, d)]); turn(s, (x, z), [(.28, .04), (.5, .24), (.6, .5), (.64, .56), (.57, .56)], C, P_('#2f3133'), 16); turn(s, (x, z), [(.57, .5), (.42, .58), (.2, .62), (0., .63)], C, P_('#55602f'), 12)
    return s
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 20)), False) for k, f, dist in (('pavilion', pavilion, 3.), ('pond', deck, 3.)) for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
    if len(B.args) > 1: [B.to_scene(k, s) for k, s in parts.items()]; import bpy; bpy.ops.wm.save_as_mainfile(filepath=B.args[1])
