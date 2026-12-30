"""남한강 29.5~29.75km 양평 미술관 둘레의 큰 건물 셋: 붉은 벽과 둥근 유리의 학습센터, 색 타일 벽의 도서관, 녹슨 골판을 비스듬히 얹은 흰 벽의 미술관.
  blender -b --factory-startup -P scripts/assets/buildings_namhangang_museum.py -- public/models/namhangang-museum-buildings.glb && node scripts/assets/pack_glb.mjs public/models/namhangang-museum-buildings.glb
바닥꼴과 지붕은 참고 자료(2026-12 에 봄), 벽과 창, 높이는 2026년 9월 참고 자료에서 쟀다. 참고 자료에 보이지 않는 도서관의 남쪽과 동쪽, 미술관의 서쪽은 어림이다. 상호와 글씨는 넣지 않는다.
좌표는 묶음마다 원점에서 잰 (동, 북) m"""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_namhangang_mid import B, Shell, M, P_, S, block, rails, post
from buildings_bukhangang import edge
from mathutils.geometry import tessellate_polygon
SINK = -6.
RED, WHITE, TEAL, SKY, FRAME = '#70322f', '#e4e4e2', '#2f7f83', '#7fb3bf', '#cfd8d8'
def cap(s, R, y, c, up=1):
    """오목한 바닥꼴도 덮는 평지붕"""
    for t in tessellate_polygon([[(x, z, 0) for x, z in R]]): a, b, d = (R[i] for i in t); s.quad([(a[0], y, a[1]), (b[0], y, b[1]), (d[0], y, d[1]), (a[0], y, a[1])], (0, up, 0), S, c, flat=True)
def prism(s, R, y0, y1, wall, roof):
    F = []
    for a, b in zip(R, R[1:] + R[:1]): f, l = edge(s, a, b); f.rect(0, l, y0, y1, 'plaster', P_(wall), step=3); F.append((f, l))
    cap(s, R, y1, M(roof)); return F
def box(s, x0, x1, d0, d1, y0, y1, c, roof=None): return prism(s, [(x0, d0), (x1, d0), (x1, d1), (x0, d1)], y0, y1, c, roof or c)     # 면은 남, 동, 북, 서
def wins(F, L, y0, y1, n, w, fr=FRAME, g='#45616a'): [F.glaze(L * (i + .5) / n - w / 2, L * (i + .5) / n + w / 2, y0, y1, 2, [1], fr, g) for i in range(n)]
def curtain(s, F, a, b, y0, y1, cols, rows, fr, tones):
    """유리 벽: 칸마다 조금씩 다른 빛, 가는 살"""
    w, h = (b - a) / cols, (y1 - y0) / rows
    for i in range(cols):
        for j in range(rows): F.rect(a + w * i, a + w * (i + 1), y0 + h * j, y0 + h * (j + 1), S, M(tones[(i * 5 + j * 3 + i * j) % 7 % len(tones)]), .03, flat=True)
    if s.fine: [F.slab(a + w * i - .04, a + w * i + .04, y0, y1, .03, .1, S, M(fr)) for i in range(cols + 1)]
    [F.slab(a, b, y0 + h * j - .05, y0 + h * j + .05, .03, .1, S, M(fr)) for j in range(rows + 1)]
def center(s):
    """학습센터. 원점 (15450, 4530)"""
    H = 17.4; T = ('#2f7f83', '#3b8f92', '#286e75'); L = ('#8fbcc6', '#7fb0bd', '#a2c8cf')
    # 남쪽의 긴 채: 붉은 서쪽 끝벽과 처마가 앞으로 나와 액자처럼 두른다
    W = prism(s, [(-28.2, 18.6), (5, 19.4), (30.5, 20.6), (30.5, 31), (5, 31), (5, 24.4), (-28.2, 23.4)], SINK, H, WHITE, '#e8eaea'); F, l = W[0]; G, g = W[1]
    s.box((-28.6, SINK, 17.), (-27.4, H + .5, 23.6), 'plaster', P_(RED), step=3); [s.box((-27.4, H - 1.1, 17. + .0), (5., H + .5, 18.9), 'plaster', P_(RED), step=3), s.box((-28.6, H, 23.1), (-6.4, H + .5, 23.6), 'plaster', P_(RED), step=4)]
    F.slab(0, l, SINK, 3.6, 0, .25, 'plaster', P_(RED)); F.slab(1., 10.5, 3.6, 6.2, 0, 1.1, 'plaster', P_('#d9dcdc')); [F.slab(a, a + 3.6, 4.2, 5.4, 1.1, 1.13, S, M('#8fb4bf')) for a in (1.8, 6.2)]
    F.rect(.6, 4.4, 6.2, H - 1.2, 'plaster', P_('#d8b9b6'), .02, step=3); curtain(s, F, 4.6, 10.4, 6.4, H - 2.2, 4, 5, '#35656a', T); F.slab(10.6, 13.2, 3.6, H - 1.2, 0, .5, 'plaster', P_('#9a9c9c')); curtain(s, F, 13.4, l - 1.5, 4.4, H - 1.6, 12, 6, '#dfe6e6', L)
    G.slab(0, g, SINK, 4.4, 0, .25, 'plaster', P_(RED)); curtain(s, G, 1.5, g - 6, 5., H - 1.4, 10, 6, '#dfe6e6', L); G.slab(g - 5.4, g - 3.2, 5, H - 1, 0, .4, 'plaster', P_('#9a9c9c')); wins(W[2][0], W[2][1], 5, 14, 2, 1.8, g=TEAL)
    s.box((6., H, 21.), (30., H + .25, 30.6), S, M('#cfd3d3'), step=4); [s.box((6.6 + 2.6 * i, H + .5, 24.6), (9. + 2.6 * i, H + .6, 30.4), S, M('#3a4f74'), step=6) for i in range(9)]
    # 가운데 채와 붉은 승강기 탑
    W = box(s, -21.5, -6.5, 23.4, 35.6, SINK, H, WHITE, '#eceeee'); N, n = W[2]; w, q = W[3]; [f.slab(0, k, SINK, 3.8, 0, .06, 'plaster', P_(RED)) for f, k in (W[2], W[3])]; w.glaze(2., 2.8, 5., 5.9, 1, [1], '#53585a', '#39444a'); w.glaze(7.8, 8.6, 4.6, 6.6, 1, [1], '#53585a', '#39444a'); w.slab(5.2, 9.4, 4.3, 4.45, 0, 1.1, S, M('#c4c8c6'))
    curtain(s, N, 2., 5., 4.6, H - 1.2, 2, 6, '#35656a', T); wins(N, n, 8, 9.6, 3, 1.4); w.slab(8., 8.35, 6., H + 1.2, 0, .35, S, M('#b9bdbd'))
    [s.box((a, H, d), (b, H + .5, e), 'plaster', P_('#e9ebea'), step=5) for a, b, d, e in ((-21.5, -21.2, 23.4, 35.6), (-21.5, -6.5, 35.3, 35.6))]; k = 14 if s.fine else 8; prism(s, [(-12.6 + 1.7 * math.cos(math.tau * i / k), 29. + 1.7 * math.sin(math.tau * i / k)) for i in range(k)], H, H + 1.3, '#cfd2d1', '#b9bcbb')
    W = box(s, -6.5, -2., 22., 38.4, SINK, 26., RED, '#8a7f73'); curtain(s, W[2][0], 1.2, 3.4, 4.6, 24., 2, 9, '#35656a', T); s.box((-6.8, 25.8, 21.7), (-1.7, 26.5, 38.7), 'plaster', P_(RED), step=4)
    # 북동쪽 채: 흰 벽 가운데의 풀빛 유리 띠와 비스듬한 유리 옥상
    W = box(s, 21., 35.8, 30.6, 37.6, SINK, 15.8, WHITE, '#d5d9da'); N, n = W[2]; [f.slab(0, k, SINK, 3.4, 0, .06, 'plaster', P_('#a9a49c')) for f, k in W]; curtain(s, N, 4., 7.2, 3.8, 15.2, 2, 6, '#35656a', T); [f.slab(-.06, k + .06, 15.4, 15.9, 0, .12, 'plaster', P_(RED)) for f, k in (W[1], W[2])]; wins(W[1][0], W[1][1], 5, 13, 2, 1.6, g=TEAL)
    s.quad([(30.6, 18.6, 30.6), (35.8, 16.4, 30.6), (35.8, 16.4, 37.6), (30.6, 18.6, 37.6)], (.4, 1, 0), S, M('#8fb8b2')); [s.bar((30.6, 18.64, 30.6 + 1.4 * i), (35.8, 16.44, 30.6 + 1.4 * i), .08, .08, S, M('#dfe4e2')) for i in range(6)]; [post(s, x, d, 15.8, y, .12, '#c9cfcf') for x, y in ((30.7, 18.5), (35.7, 16.4)) for d in (30.7, 34., 37.5)]
    # 말발굽꼴 유리 채: 붉은 밑동 9m, 위는 풀빛 유리와 흰 살
    C, R, n = (11.4, 38.), 10.7, 28 if s.fine else 14; A = [math.pi * i / n for i in range(n + 1)]; ring = lambda r, d=30.8: [(C[0] - r, d), (C[0] + r, d)] + [(C[0] + r * math.cos(a), C[1] + r * math.sin(a)) for a in A]
    Wb = prism(s, ring(R + .25), SINK, 9., RED, RED); cap(s, ring(R + .25), 9., M('#8d8a83')); W = prism(s, ring(R), 9., 22., SKY, '#96907f')
    for i, (f, l) in enumerate(W[1:]):
        for j in range(5): f.rect(0, l, 9.1 + 2.5 * j, 11.5 + 2.5 * j, S, M(('#5fa5ab', '#4c9299', '#79b7bb', '#3f8189')[(i * 5 + j * 3) % 7 % 4]), .02, flat=True); f.rect(0, l, 11.5 + 2.5 * j, 11.62 + 2.5 * j, S, M('#c9d6d6'), .03, flat=True)
        if i: f.slab(-.07, .07, 9., 22., 0, .28, S, M('#dfe5e4'))
        f.slab(-.02, l + .02, 21.6, 22.6, 0, .4, S, M('#e3e5e2'))
    [f.slab(0, l, 8.7, 9.05, 0, .12, 'plaster', P_('#622b28')) for f, l in Wb[1:]]; r = 3.3; sk = [(C[0] - r, 31.4), (C[0] + r, 31.4)] + [(C[0] + r * math.cos(a), 38.4 + r * math.sin(a)) for a in A[::2]]; prism(s, sk, 22., 23.2, '#7f9f9c', '#5fa39b')
    # 짙은 컨테이너와 옆의 붉은 창고, 남쪽의 낮은 붉은 담
    W = box(s, -30.8, -21.8, 26.4, 31., SINK, 2.6, '#5b6671', '#454b52'); [f.slab(a, a + .1, 0, 2.5, 0, .05, S, M('#47515b')) for f, k in W for a in [.5 * i for i in range(1, int(k / .5))] if s.fine]; W[3][0].glaze(1.6, 3., .9, 1.9, 2, [1], '#e8eaea', '#6d7b82'); W[2][0].glaze(5., 6.4, .9, 1.9, 2, [1], '#e8eaea', '#6d7b82'); s.box((-31.5, 2.6, 25.7), (-21.4, 2.78, 31.6), S, M('#565c62'), step=4)
def library(s):
    """도서관. 원점 (15385, 4575). 북쪽과 북서쪽 벽에 흰 타일이 덮이고 베이지, 갈색, 붉은 타일이 흩어진다"""
    H = 17.5; Q = [(-15., -3.2), (-8.5, -20.), (10.7, -13.5), (21, -9.8), (39.6, -10.7), (40.7, -40), (57.4, -39.4), (54.6, 3.), (54.2, 31.5), (18.4, 32.2)]
    W = prism(s, Q, SINK, H, '#dcd9d2', '#f0f1f1'); roof = [(-19.2, -2.6), (-10.6, -22.6), (10.9, -14.5), (21, -10.6), (38.7, -11.6), (39.9, -40.7), (58.1, -40), (55.4, 3), (54.9, 32.3), (18.1, 33.)]; prism(s, roof, H, H + .9, '#e9eaea', '#f3f4f4'); cap(s, roof, H - .01, M('#cfd0ce'), -1)
    tone = (['#c9b184'] * 5 + ['#d8c7a2'] * 3 + ['#7b3f34'] * 4 + ['#96503f'] * 3 + ['#5f3229'] * 2)
    def tiles(F, L, x0, x1, y0, seed, dens):
        r = random.Random(seed); w, h = 1.3, .74; n, m = int((x1 - x0) / w), int((H - .3 - y0) / h)
        if s.fine: [F.rect(x0, x1, y0 + h * j - .012, y0 + h * j + .012, S, M('#b9b6ae'), .012, flat=True) for j in range(m + 1)]
        for j in range(m):
            for i in range(n):
                t = i / n; v = (j + .5) / m; band = math.exp(-((v - .34 - .2 * math.sin(3.4 * t + .5)) / .21) ** 2)
                if r.random() < dens * band + .035: a = x0 + w * i + (w / 2 if j % 2 else 0); b = min(x1, a + w * r.choice((1, 1, 1, 2))); F.rect(a, b, y0 + h * j + .02, y0 + h * (j + 1) - .02, 'plaster', P_(r.choice(tone)), .02, flat=True)
                elif s.fine and r.random() < .1: a = x0 + w * i + (w / 2 if j % 2 else 0); F.rect(a, min(x1, a + w), y0 + h * j + .02, y0 + h * (j + 1) - .02, 'plaster', P_('#e9e5dc'), .015, flat=True)
    N, n = W[8]; D, d = W[9]                                                      # 북쪽 벽(동에서 서로), 북서쪽 비스듬한 벽(북에서 남으로)
    tiles(N, n, 9.4, n - .05, .8, 4, .68); tiles(D, d, .05, 17., .8, 9, .5); tiles(D, d, 17., d - .3, 6.4, 11, .1); [f.slab(a, b, SINK, .8, 0, .08, 'concrete', P_('#a7a49c')) for f, a, b in ((N, 9.4, n), (D, 0, 17.))]
    D.slab(17., d, 5.4, 6.1, 0, 1.6, 'plaster', P_('#e3e4e3')); D.rect(17.2, d - .2, .2, 5.4, S, M('#23282b'), .02, flat=True); [D.glaze(17.6 + 4.4 * i, 21.4 + 4.4 * i, .3, 4.6, 3, [2.4, 1], '#3a4043', '#39464c', '#4a585e') for i in range(int((d - 18.) / 4.4))]; D.slab(0, d, H - .7, H, 0, 1.2, 'plaster', P_('#e9eaea'))
    # 북동쪽 끝: 층마다 흰 틀과 가는 살, 옥상의 계단실
    N.rect(.1, 9.2, .4, H - .6, S, M('#39464e'), .02, flat=True)
    for j in range(5): y = .9 + 3.4 * j; N.slab(0, 9.3, y - .55, y + .35, 0, .9, 'plaster', P_('#e6e7e6')); s.fine and [N.slab(a, a + .09, y + .35, y + 2.85, .55, .75, S, M('#e3e5e5')) for a in [.45 * i for i in range(1, 21)]]
    [N.slab(a, a + .3, .3, H, 0, .9, 'plaster', P_('#e6e7e6')) for a in (0, 4.5, 9.)]; box(s, 45.4, 54.4, 26., 32., H + .9, H + 4., '#dfe0de', '#c9cbca')
    for i in (4, 5, 6, 7):                                                        # 보이지 않는 동쪽과 남쪽: 띠창
        f, l = W[i]; [f.glaze(1.2, l - 1.2, y, y + 1.7, max(3, round(l / 2.2)), [1], '#c3c8c8', '#4a5b63') for y in (1.2, 4.9, 8.6, 12.3)]
    for i in (1, 2, 3): f, l = W[i]; f.glaze(.6, l - .6, .4, 4.4, max(3, round(l / 2.4)), [2.6, 1], '#c3c8c8', '#4a5b63', '#5d6f77')
    y = H + .92; [cap(s, p, y, M('#8b7a6a')) for p in ([(19.2, 7.6), (24., 2.6), (38.6, -3.6), (39., 1.), (36.6, 3.6), (22, 7.6)][::1], [(20., -.4), (24.4, -6.), (38.8, -10.4), (38.8, -4.2), (27., .2)])]; s.box((45.8, y, 3.4), (54.2, y + .05, 26.), S, M('#7d6e60'), step=5); [s.box((49.2, y, d_), (52., y + .8, d_ + 4.2), S, M('#e3e5e5'), step=5) for d_ in (6.6, 17.2)]; s.box((18.4, y, 14.4), (38.6, y + .5, 17.4), S, M('#5f686b'), step=5)
def museum(s):
    """미술관. 원점 (15385, 4575). 흰 벽 위에 녹슨 골판이 비스듬한 선을 그리며 얹히고, 북동쪽 모서리가 뾰족하게 솟는다"""
    H = 13.8; W = prism(s, [(6., 40.4), (.7, 47.), (-3.8, 53.4), (-7.6, 59.2), (-15., 52.6), (-20.4, 59.2), (-38.2, 46.), (-32., 31.4), (-19.3, 40.2)], SINK, H - .6, '#e2e0d8', '#dfe6ec'); RU = ('#7a4530', '#875036', '#6f3e2b')
    def rust(i, a, b, y0, y1, top=H, out=.55):
        """벽의 a~b 에서 아랫선이 y0 에서 y1 로 오르는 골판. 위로 갈수록 조금 앞으로 기운다"""
        F, l = W[i]; b = min(b, l); n = max(2, round((b - a) / (1.1 if s.fine else 2.4))); m = 3 if s.fine else 1
        for k in range(n):
            p, q = a + (b - a) * k / n, a + (b - a) * (k + 1) / n; yp, yq = y0 + (y1 - y0) * k / n, y0 + (y1 - y0) * (k + 1) / n
            if isinstance(top, tuple): tp, tq = top[0] + (top[1] - top[0]) * k / n, top[0] + (top[1] - top[0]) * (k + 1) / n
            else: tp = tq = top
            for j in range(m): u, v = j / m, (j + 1) / m; z = lambda t: .06 + out * t; F.poly([(p, yp + (tp - yp) * u, z(u)), (q, yq + (tq - yq) * u, z(u)), (q, yq + (tq - yq) * v, z(v)), (p, yp + (tp - yp) * v, z(v))], RU[(k * 3 + j) % 3])
            F.poly([(p, yp, 0), (q, yq, 0), (q, yq, .08), (p, yp, .08)], '#4d2c22', down=True); F.poly([(p, tp, 0), (q, tq, 0), (q, tq, .06 + out), (p, tp, .06 + out)], '#7a3d2c', down=False, up=True)
    rust(0, 0, 99, 5.1, 11.6, (14.3, 13.6), .8); rust(8, 0, 99, 10.4, 5.1, (13., 14.3), .8); rust(2, 0, 99, 9.4, 10.6, 13.2); rust(3, 0, 99, 9.8, 10.4, 13.); rust(4, 0, 99, 10, 10, 13.); rust(5, 0, 99, 10, 10, 13.)
    W[1][0].rect(.05, 2.9, .6, 12.4, S, M('#39464a'), .02, flat=True); [W[1][0].slab(a, a + .1, .6, 12.6, .02, .14, S, M('#6b4a3c')) for a in (.05, 1.4, 2.8)]; rust(1, 3., 99, 8.6, 9.6, 13.2)
    F, l = W[0]; F.glaze(1.6, 3.9, 1.5, 4.8, 2, [2.3, 1], '#4b9a82', '#3f5f5c', '#5a7f7a'); F.glaze(4.3, 8., 1.9, 4.8, 3, [1.9, 1], '#4b9a82', '#3f5f5c', '#5a7f7a'); F.slab(1.2, 4.2, SINK, 1.4, 0, 2.2, 'concrete', P_('#b1ada3')); [F.slab(1.2, 4.2, SINK, 1.4 - .28 * i, 2.2 + .34 * (i - 1), 2.2 + .34 * i, 'concrete', P_('#a8a49a')) for i in range(1, 5)]
    F, l = W[8]; F.glaze(l - 2.2, l - .5, .8, 5., 2, [2.4, 1], '#8a4a38', '#4c6266', '#5d757a'); [F.glaze(3. + 5. * i, 5.4 + 5. * i, 2., 4.4, 2, [1], '#dfe2e0', '#4c6266') for i in range(4)]
    for i in (2, 3, 6): f, k = W[i]; wins(f, k, 2., 4., max(1, round(k / 5)), 1.8)
    # 서쪽의 여덟 모 채: 옥상이 우묵하다
    O = [(-26.7, 22.5), (-31.6, 31.2), (-41.5, 44.2), (-61.8, 30.4), (-61.8, 26.6), (-50.2, 7.), (-43.4, 5.), (-27.6, 15.)]; W2 = prism(s, O, SINK, 11., '#e2e0d8', '#e4e9ed'); c = (-44.6, 24.4); inn = [(c[0] + (x - c[0]) * .66, c[1] + (z - c[1]) * .66) for x, z in O]; cap(s, inn, 11.04, M('#c7ccce')); prism(s, [(-51.6, 26.4), (-44., 16.4), (-38.4, 21.4), (-45.8, 31.)], 11., 13.4, '#6b5b50', '#74655a')
    for f, k in W2: wins(f, k, 2., 4.6, max(1, round(k / 4.4)), 2.2); wins(f, k, 6.4, 8.6, max(1, round(k / 4.4)), 2.2); f.slab(-.05, k + .05, 10.2, 11.5, 0, .3, S, M('#8f4934'))
def poly(F, P, c, down=False, up=False):
    """벽 틀 위의 네 점 (옆, 높이, 앞)"""
    f = F.at; Q = [f(*p) for p in P]; F.s.quad(Q, (0, -1, 0) if down else (0, 1, 0) if up else (F.n[0], 0, F.n[1]), S, M(c), flat=True)
type(prism(Shell(False), [(0, 0), (1, 0), (0, 1)], 0, 1, RED, RED)[0][0]).poly = poly
if __name__ == '__main__':
    P = {}
    for k, f in (('center', center), ('library', library), ('museum', museum)):
        for j, fine in enumerate((True, False)): s = Shell(fine); f(s); B.crisp(s.ao(4, 16 if fine else 10, skin=.1)); P[f'{k}_{j}'] = s
    B.write(P, B.args[0]); print({k: len(s.f) for k, s in P.items()})
