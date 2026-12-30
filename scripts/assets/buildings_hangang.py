"""한강 길가 건물 모형. 아라에서는 받지 않게 파일을 따로 둔다:
blender -b --factory-startup -t 4 -P scripts/assets/buildings_hangang.py -- <public/models/hangang-buildings.glb> [작업용 .blend]
그다음 node scripts/assets/pack_glb.mjs <만든 .glb> 로 값은 그대로 두고 눌러 담는다.
부품과 저장은 buildings.py 를 그대로 쓰고, 재질 그림(tex/bld_*)도 아라와 같은 것을 쓴다.
좌표: x 오른쪽, d 앞, y 위. 원점의 세계 좌표와 방위는 core/house-sites.ts 의 HOUSES.hangang. 치수는 참고 자료의 초점거리 465px 로 잰 값이다. 간판, 표지, 상표는 만들지 않는다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import buildings as B
Shell, lin = B.Shell, B.lin; kit = B.kit; T, M, P_, Face, sides, roof = (kit[k] for k in ('T', 'M', 'P_', 'Face', 'sides', 'roof'))


def tube(s, at, L, D, H, y0, lean, rear, tint, r=.42, t=.3):
    """노란 판을 한 바퀴 두른 통. 단면은 (긴 쪽 a, 높이) 의 둥근 네모이고 깊이 k 로 민다. 앞 가장자리는 위로 갈수록 lean 만큼 나오고, 뒤는 아래가 rear 만큼 더 나온다.
    at(a, k, y) 는 모형 좌표, 뒤쪽 모서리는 둥글게 오므려 막는다"""
    n = 5 if s.fine else 1
    def ring(i): # i 만큼 안으로 들인 둥근 네모
        q = []; R = max(.03, r - i)
        for cx, cy, a0 in ((L - r, r, -90), (L - r, H - r, 0), (r, H - r, 90), (r, r, 180)):
            for j in range(n + 1): w = math.radians(a0 + 90 * j / n); q.append((cx + R * math.cos(w), cy + R * math.sin(w)))
        return q
    k0 = lambda y: -lean * y / H; k1 = lambda y: D - rear * y / H; Z = lambda p, k: at(p[0], k, y0 + p[1]); N = lambda a, k, y: tuple(v - o for v, o in zip(at(a, k, y), at(0, 0, 0)))
    o = ring(0); m = len(o); i_ = ring(t)
    for j in range(m):
        p, q = o[j], o[(j + 1) % m]; a, b = i_[j], i_[(j + 1) % m]; dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy)
        if l < 1e-4: continue
        nx, ny = dy / l, -dx / l; e = .4                                          # 뒤 모서리 둥글림
        s.quad([Z(p, k0(p[1])), Z(q, k0(q[1])), Z(q, k1(q[1]) - e), Z(p, k1(p[1]) - e)], N(nx, 0, ny), 'steel', tint, flat=l < .5, step=2)
        s.quad([Z(p, k0(p[1])), Z(q, k0(q[1])), Z(b, k0(b[1])), Z(a, k0(a[1]))], N(0, -1, 0), 'steel', tint, flat=True)       # 앞 테
        s.quad([Z(a, k0(a[1])), Z(b, k0(b[1])), Z(b, k0(b[1]) + .9), Z(a, k0(a[1]) + .9)], N(-nx, 0, -ny), 'steel', M('#4b4a47'), flat=True)  # 안쪽 면
    rr = [(0., e), (.16, .13), (.45, 0.)] if s.fine else [(0., e), (.45, 0.)]
    for (i0, z0), (i1, z1) in zip(rr, rr[1:]):
        g, h = ring(i0), ring(i1)
        for j in range(m):
            p, q, b, a = g[j], g[(j + 1) % m], h[(j + 1) % m], h[j]; dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy)
            if l < 1e-4: continue
            s.quad([Z(p, k1(p[1]) - z0), Z(q, k1(q[1]) - z0), Z(b, k1(b[1]) - z1), Z(a, k1(a[1]) - z1)], N(dy / l * .6, .8, -dx / l * .6), 'steel', tint, flat=True)
    h = ring(.45); lo, hi = min(p[1] for p in h), max(p[1] for p in h); al, ar = min(p[0] for p in h), max(p[0] for p in h); s.quad([Z((al, lo), k1(lo)), Z((ar, lo), k1(lo)), Z((ar, hi), k1(hi)), Z((al, hi), k1(hi))], N(0, 1, 0), 'steel', tint, step=2)

def toilet(fine):
    """지점 39 의 노란 화장실(2015-06). 원점은 가까운 끝 벽의 길 쪽 아래. 잰 것: 끝 벽 폭 4.5m, 높이 3.4m, 위가 길 쪽으로 0.8m 나온 앞면, 길이 약 7.2m, 검은 테의 가로창, 스테인리스 벽과 문, 분홍 바닥의 경사로. 어림: 반대쪽 끝, 뒤쪽"""
    s = Shell(fine); L, D, H = 7.2, 4.5, 3.4; Y = M('#dcb600'); at = lambda a, k, y: (k, y, a); lean = .8; tube(s, at, L, D, H, .08, lean, .45, Y, t=.1)
    # 앞벽: 0.45m 안쪽, 앞면과 나란히 기운다
    x = lambda y, k=.45: -lean * (y - .08) / H + k
    def wall(a0, a1, y0, y1, mat, tint, k=.45, uv=None): s.quad([(x(y0, k), y0, a0), (x(y0, k), y0, a1), (x(y1, k), y1, a1), (x(y1, k), y1, a0)], (-1, -.2, 0), mat, tint, uv=uv, flat=True)
    wall(.1, .5, .15, 3.2, 'steel', M('#2b2d2d')); wall(.5, 4.7, .15, 3.35, 'steel', M('#7f8283')); wall(4.7, 5.3, .15, 2.6, 'steel', M('#1d2022')); wall(4.7, 5.3, 2.6, 3.35, 'steel', M('#7f8283')); wall(5.3, 7.1, .15, 3.35, 'steel', M('#b7aa9b'))
    if fine:
        for i in range(7): a = .5 + .68 * i; wall(a - .012, a + .012, .35, 3.2, 'steel', M('#5b5e5c'), .44)
        for y in (.95, 2.3): wall(.5, 4.7, y - .01, y + .01, 'steel', M('#6b6e6b'), .44)
        for a in (2.4, 4.66, 5.28): wall(a, a + .06, .35, 2.6, 'steel', M('#3c4041'), .43)
        wall(4.5, 4.56, 1.1, 1.7, 'steel', M('#d8dad8'), .40)
    # 끝 벽의 가로창(양 끝에 같은 것으로 둔다)
    for d, n in ((0, -1), (L, 1)):
        q = lambda x0, x1, y0, y1, mat, c, k, uv=None: s.quad([(x0, y0, d + n * k), (x1, y0, d + n * k), (x1, y1, d + n * k), (x0, y1, d + n * k)], (0, 0, n), mat, c, uv=uv, flat=True)
        q(1.6, 3.65, 1.92, 2.62, 'steel', M('#24282b'), .03); q(1.74, 3.51, 2.05, 2.49, 'glass', lin('#6f8288'), .045, [(0, 0), (1, 0), (1, 1), (0, 1)])
        if fine: s.box((1.6, 2.58, d + n * .02), (3.65, 2.66, d + n * .1), 'steel', M('#24282b'), flat=True)
    # 경사로: 길 쪽 1.5m 폭, 가운데는 문 앞 평평한 곳
    pts = [(-5., -.08), (.8, .5), (5.4, .5), (10., .02)]; X0, X1 = -2.2, -.75; PK, GY = M('#b4585c'), P_('#5e6365')
    for (a, y0), (c, y1) in zip(pts, pts[1:]):
        s.quad([(X0, y0, a), (X1, y0, a), (X1, y1, c), (X0, y1, c)], (0, 1, 0), 'plaster', PK, step=2)
        for X, n in ((X0, -1), (X1, 1)): s.quad([(X, -.7, a), (X, -.7, c), (X, y1 + .12, c), (X, y0 + .12, a)], (n, 0, 0), 'concrete', GY, step=2); s.quad([(X - .07, y0 + .12, a), (X + .07, y0 + .12, a), (X + .07, y1 + .12, c), (X - .07, y1 + .12, c)], (0, 1, 0), 'concrete', GY, flat=True)
    s.box((X1, -.3, .3), (.0, .5, 5.4), 'plaster', PK, skip='b'); s.box((.4, -.7, .5), (3.9, .1, L - .5), 'concrete', P_('#4c4f4f'), skip='tb'); return s

def kiosk(fine):
    """지점 12 의 노란 매점(2015-06). 원점은 앞면 가운데의 땅. 잰 것: 노란 통의 폭 8.7m, 높이 3.2m, 1.65m 높이의 단, 닫힌 셔터와 양 끝의 짙은 틈, 앞 난간 세 줄, 오른쪽 계단과 회색 기둥 둘(6.5m). 어림: 깊이, 뒤쪽, 나무에 가린 단의 왼쪽"""
    s = Shell(fine); W, H, Y0 = 8.7, 3.2, 1.68; Y = M('#dc9c10'); tube(s, lambda a, k, y: (a - W / 2, y, k), W, 4., H, Y0, .35, .35, Y, r=.42, t=.4)
    q = lambda a0, a1, y0, y1, c, d, mat='steel', uv=None: s.quad([(a0, y0, d), (a1, y0, d), (a1, y1, d), (a0, y1, d)], (0, 0, -1), mat, c, uv=uv, flat=True)
    q(-3.75, 3.75, Y0 + .3, Y0 + 2.9, M('#2f3438'), .6); q(-2.35, 2.35, Y0 + .1, Y0 + 2.75, M('#7d726d'), .42)
    if fine:
        for a in (-2.4, 2.4): s.box((a - .06, Y0, .34), (a + .06, Y0 + 2.8, .46), 'steel', M('#4c4a4a'), flat=True)
        for i in range(1, 12): y = Y0 + .1 + .22 * i; q(-2.35, 2.35, y, y + .012, M('#565050'), .41)
        for a in (-3.05, 3.05): s.box((a - .04, Y0, .52), (a + .04, Y0 + 2.8, .58), 'steel', M('#50565a'), flat=True)
    # 단: 앞은 비스듬한 회색 판, 위 가장자리는 밝은 틀
    X0, X1, D0, D1 = -8.6, 3.3, -2., 4.6; G, LT = M('#8d9291'), M('#b3b8b7')
    s.quad([(X0, Y0, D0), (X1, Y0, D0), (X1, Y0, D1), (X0, Y0, D1)], (0, 1, 0), 'steel', M('#8b8780'), step=2); s.box((X0, Y0 - .42, D0 - .04), (X1, Y0, D0 + .1), 'steel', LT, flat=True); s.box((X0, Y0 - .3, D0 - .06), (X1, Y0 - .12, D0 - .03), 'steel', M('#4a5052'), flat=True)
    s.quad([(X0, Y0 - .42, D0 + .1), (X1, Y0 - .42, D0 + .1), (X1 + 1.3, .24, D0 - .1), (X0, .24, D0 - .1)], (0, .1, -1), 'steel', G, step=2); s.box((X0, -.2, D0 + .15), (X1 + .9, .3, D1), 'steel', M('#2c2f30'), skip='tb')
    s.box((X0 + .1, .2, D0 + .3), (X1 - .05, Y0 - .02, D1 - .1), 'steel', M('#7c8281'), skip='tb', step=3)          # 단 아래를 두른 판(어림)
    if fine: [s.box((x - .04, Y0 - .3, D0 - .08), (x + .04, Y0 - .1, D0 - .02), 'steel', LT, flat=True) for x in [X0 + 1.7 * i for i in range(8)]]
    # 계단: 오른쪽으로 내려간다
    for i in range(6): h = Y0 - .28 * (i + 1); s.box((X1 + .28 * i, h - .1, D0), (X1 + .28 * (i + 1) + .04, h, D0 + 1.8), 'steel', LT, flat=True)
    for z in (D0, D0 + 1.8): s.bar((X1, Y0 - .3, z), (X1 + 1.75, -.05, z), .06, .26, 'steel', G)
    rl = M('#9da3a3')
    if fine:
        for y in (.35, .7, 1.05): s.bar((X0, Y0 + y, D0 + .06), (X1, Y0 + y, D0 + .06), .035, .035, 'steel', rl)
        for i in range(9): x = X0 + (X1 - X0) * i / 8; s.box((x - .025, Y0, D0 + .03), (x + .025, Y0 + 1.07, D0 + .09), 'steel', rl, skip='b', flat=True)
        for z in (D0, D0 + 1.8): s.bar((X1, Y0 + 1.05, z), (X1 + 1.75, 1.0, z), .04, .04, 'steel', rl); s.box((X1 + 1.7, 0, z - .025), (X1 + 1.76, 1., z + .025), 'steel', rl, flat=True)
    else: s.quad([(X0, Y0 + 1.03, D0 + .06), (X1, Y0 + 1.03, D0 + .06), (X1, Y0 + 1.07, D0 + .06), (X0, Y0 + 1.07, D0 + .06)], (0, 0, -1), 'steel', rl, flat=True)
    for x, d in ((4.95, D0 + .2), (5.0, D0 + 6.4)): s.box((x - .2, -.3, d - .2), (x + .2, 6.5, d + .2), 'steel', M('#a2a7a6'), skip='b', step=2)
    return s

def fins(fine):
    """지점 27 오른쪽 비탈 위의 콘크리트 시설(2025-05). 원점은 가까운 끝의 길 쪽 벽면, 높이는 자전거길에서. 잰 것: 길 쪽으로 나온 기둥 셋(8.6m 간격)과 먼 끝, 윗선 15m, 두 줄의 가로보, 기둥 사이의 짙은 칸과 밝은 판, 지붕 위의 흰 설비. 참고 자료가 흐려 설비의 모양은 어림. 어림: 카메라보다 뒤쪽의 두 칸, 뒷면"""
    s = Shell(fine); N, W, H = 5, 8.6, 14.9; L = N * W; C, CD, BE, DK = P_('#beb0a0'), P_('#a39687'), P_('#cdbba6'), P_('#6b6966'); w = Face(s, (0, 0, L), (0, -1), (-1, 0)); at = lambda d: L - d
    w.rect(0, L, 3, H, 'concrete', CD, step=6); s.quad([(0, H, 0), (1.4, H, 0), (1.4, H, L), (0, H, L)], (0, 1, 0), 'concrete', C, step=8); s.quad([(1.4, 3, 0), (1.4, 3, L), (1.4, H, L), (1.4, H, 0)], (1, 0, 0), 'concrete', C, step=8)
    for d, n in ((0, -1), (L, 1)): s.quad([(0, 3, d), (1.4, 3, d), (1.4, H, d), (0, H, d)], (0, 0, n), 'concrete', C, flat=True)
    s.box((-1.15, H - .55, 0), (.1, H + .15, L), 'concrete', C, step=5); s.box((-.6, H - 1.75, 0), (0, H - 1.15, L), 'concrete', C, step=5)
    for i in range(N + 1): d = min(max(W * i, .4), L - .4); s.box((-1.3, 3, d - .4), (0, H - .5, d + .4), 'concrete', C, skip='b', step=4)
    for i in range(N):
        d = W * i; w.rect(at(d + 3.4), at(d + .5), 3, H - 1.8, 'concrete', BE, .22, step=4); w.rect(at(d + 8.1), at(d + 3.9), 3, H - 1.8, 'concrete', DK, .03, step=4)
        for a in (d + .5, d + 3.4): s.quad([(-.22, 3, a), (0, 3, a), (0, H - 1.8, a), (-.22, H - 1.8, a)], (0, 0, -1 if a < d + 1 else 1), 'concrete', C, flat=True)
        if fine:
            w.slab(at(d + 1.35), at(d + 1.1), 3, H - 1.8, .2, .3, 'concrete', CD)
            for a in (5., 6., 7.): w.slab(at(d + a + .06), at(d + a - .06), 3, H - 1.8, .03, .12, 'concrete', CD)
        s.box((-.9, H, d + 4.3), (1.1, H + 2., d + 7.7), 'steel', M('#d9d8d4'), skip='b', step=3); s.box((-.8, H, d + 2.2), (1.1, H + 1.1, d + 4.1), 'steel', M('#b9b4ad'), skip='b', flat=True)
        if fine: [s.box((-.6, H + 2., d + a), (.6, H + 2.4, d + a + .5), 'steel', M('#4c4f52'), flat=True) for a in (4.7, 5.7, 6.7)]
    return s


def toilet49(fine):
    """지점 49 오른쪽의 회색과 노란 화장실(2014-03, 지금 지도에도 같은 자리에 있다). 원점은 가까운 끝 벽의 길 쪽 아래. 잰 것: 길이 11.1m, 높이 3.4m, 깊이 4.3m, 위로 갈수록 안으로 기운 양 끝, 문 둘과 회색 판, 끝 벽의 작은 창. 어림: 뒤쪽, 반대쪽 끝의 창"""
    s = Shell(fine); L, D, H, E = 11.1, 4.3, 3.4, 1.1; Y = M('#c0921a'); lean = .3
    sh = lambda a, y: a + E * (1 - 2 * a / L) * max(0, y - .04) / H; tube(s, lambda a, k, y: (k, y, sh(a, y)), L, D, H, .04, lean, .3, Y, t=.08)
    x = lambda y, k: -lean * (y - .04) / H + k
    def wall(a0, a1, y0, y1, tint, k=.3, mat='steel'): s.quad([(x(y0, k), y0, sh(a0, y0)), (x(y0, k), y0, sh(a1, y0)), (x(y1, k), y1, sh(a1, y1)), (x(y1, k), y1, sh(a0, y1))], (-1, -.1, 0), mat, tint, flat=True)
    G, DK, DR = M('#596069'), M('#3a3e42'), M('#212427')
    wall(.08, 1.2, .12, 3.36, DK); wall(9.3, L - .08, .12, 3.36, DK); wall(2.4, 8.1, .12, 3.36, G)
    for a0, a1 in ((1.2, 2.4), (8.1, 9.3)): wall(a0, a1, .12, 2.75, DR); wall(a0, a1, 2.75, 3.36, DK)
    if fine:
        for a in (1.2, 2.36, 4.56, 8.08, 9.28): wall(a, a + .04, .12, 3.3, M('#4c4d4a'), .28)
        for a in (2.2, 8.25): wall(a, a + .03, 1.05, 1.4, M('#9da09e'), .25)
    # 끝 벽의 들창. 벽이 기운 만큼 안으로 들인다
    for e, n in ((0, -1), (1, 1)):
        d = lambda y, k: (sh(0, y) - k) if n < 0 else (sh(L, y) + k)
        q = lambda x0, x1, y0, y1, c, k, mat='steel': s.quad([(x0, y0, d(y0, k)), (x1, y0, d(y0, k)), (x1, y1, d(y1, k)), (x0, y1, d(y1, k))], (0, .2, n), mat, c, flat=True)
        q(1.7, 3.3, 1.95, 2.6, M('#1f2324'), .02); s.quad([(1.8, 2.5, d(2.5, .05)), (3.2, 2.5, d(2.5, .05)), (3.2, 2.12, d(2.12, .3)), (1.8, 2.12, d(2.12, .3))], (0, -.3, n), 'glass', lin('#7d8f95'), flat=True)
    # 건물이 바로 앉는 짙은 받침 단과 가까운 끝에서 내려가는 바닥. 단은 주차장 바닥보다 늘 높게 둔다
    X0, X1 = -1.55, D - .15; BK, LT = M('#2a2a2a'), P_('#77766f')
    s.box((X0, -1., -.15), (X1, .06, L + .15), 'steel', BK, skip='tb', step=3); s.quad([(X0, .06, -.15), (X1, .06, -.15), (X1, .06, L + .15), (X0, .06, L + .15)], (0, 1, 0), 'concrete', LT, step=2)
    R1, Y9 = .3, -.3; s.quad([(X0, Y9, -5.), (R1, Y9, -5.), (R1, .06, -.15), (X0, .06, -.15)], (0, 1, 0), 'concrete', LT, step=2)
    for X, n in ((X0, -1), (R1, 1)): s.quad([(X, -1., -5.), (X, -1., -.15), (X, .06, -.15), (X, Y9, -5.)], (n, 0, 0), 'steel', BK, step=3)
    s.quad([(X0, -1., -5.), (R1, -1., -5.), (R1, Y9, -5.), (X0, Y9, -5.)], (0, 0, -1), 'steel', BK, flat=True)
    for p in s.p: p.y += .4
    return s

def center(fine):
    """지점 41 오른쪽의 흰 안내센터(2015-08). 원점은 강 쪽 가까운 모서리의 땅. 잰 것(카메라 앞 68m 로 놓고): 앞벽 9.2m, 강 쪽 벽 17.8m, 14m 에서 12m 로 낮아지는 지붕, 5m 높이의 둘러 난 테라스, 바깥 계단, 세로 긴 창, 발코니, 강 쪽의 큰 틀과 가로창. 어림: 뒤쪽 두 벽, 나무와 매표소에 가린 아래층. 간판과 벽화의 그림은 만들지 않고 색판만 둔다"""
    s = Shell(fine); W, L = 9.2, 17.8; WH, SH, DK, GY = M('#e6e5df'), P_('#cfcfc9'), M('#30363a'), M('#a9aca9'); top = lambda x: 14.1 - 1.9 * x / W
    f = lambda x0, x1, y0, y1, mat, c, k=0.: s.quad([(x0, y0, -k), (x1, y0, -k), (x1, y1, -k), (x0, y1, -k)], (0, 0, -1), mat, c, flat=True)
    l = lambda d0, d1, y0, y1, mat, c, k=0., x=0.: s.quad([(x - k, y0, d0), (x - k, y0, d1), (x - k, y1, d1), (x - k, y1, d0)], (-1, 0, 0), mat, c, flat=True)
    # 위 두 층
    s.quad([(0, 5.8, 0), (W, 5.8, 0), (W, top(W), 0), (0, top(0), 0)], (0, 0, -1), 'steel', WH, step=3); s.quad([(0, 5.8, L), (W, 5.8, L), (W, top(W), L), (0, top(0), L)], (0, 0, 1), 'steel', WH, step=4)
    s.quad([(0, 5.8, 0), (0, 5.8, L), (0, top(0), L), (0, top(0), 0)], (-1, 0, 0), 'steel', WH, step=3); s.quad([(W, 0, 0), (W, 0, L), (W, top(W), L), (W, top(W), 0)], (1, 0, 0), 'steel', WH, step=4)
    o = .4; rt = lambda x, h: top(x) + h; A, C = -o, W + .7                       # 한쪽으로 기운 지붕판
    s.quad([(A, rt(A, .25), -o), (C, rt(C, .25), -o), (C, rt(C, .25), L + o), (A, rt(A, .25), L + o)], (.2, 1, 0), 'steel', GY, step=4); s.quad([(A, rt(A, 0), -o), (C, rt(C, 0), -o), (C, rt(C, 0), L + o), (A, rt(A, 0), L + o)], (0, -1, 0), 'steel', M('#6f7270'), step=4)
    for d, n in ((-o, -1), (L + o, 1)): s.quad([(A, rt(A, 0), d), (C, rt(C, 0), d), (C, rt(C, .25), d), (A, rt(A, .25), d)], (0, 0, n), 'steel', P_('#e2e2de'), flat=True)
    for X, n in ((A, -1), (C, 1)): s.quad([(X, rt(X, 0), -o), (X, rt(X, 0), L + o), (X, rt(X, .25), L + o), (X, rt(X, .25), -o)], (n, 0, 0), 'steel', P_('#e2e2de'), flat=True)
    # 앞벽: 세로 긴 창, 발코니와 문, 작은 창 둘
    f(.5, 1.9, 6.95, 12.15, 'steel', M('#5b6266'), .02); g = lin('#5d7377'); f(.6, 1.8, 10.15, 12.05, 'glass', g, .04); f(.6, 1.8, 8.75, 10.0, 'glass', g, .04); f(.6, 1.8, 7.05, 8.6, 'glass', g, .04)
    f(4.6, 5.55, 9.05, 11.5, 'steel', DK, .02); f(7.3, 7.95, 10.75, 11.4, 'steel', DK, .02); f(3.85, 4.55, 7.35, 8.05, 'steel', DK, .02)
    s.box((3.3, 8.75, -1.2), (7.1, 9.0, 0), 'steel', WH, flat=True); s.box((4.3, 11.55, -.8), (5.9, 11.68, 0), 'steel', GY, flat=True)
    rl = M('#8d9291')
    if fine:
        for y in (9.5, 10.0): s.bar((3.35, y, -1.15), (7.05, y, -1.15), .04, .04, 'steel', rl); [s.bar((X, y, -1.15), (X, y, 0), .04, .04, 'steel', rl) for X in (3.35, 7.05)]
        for i in range(9): X = 3.35 + 3.7 * i / 8; s.box((X - .02, 9., -1.17), (X + .02, 10., -1.13), 'steel', rl, skip='b', flat=True)
    # 강 쪽 벽: 옅은 색판, 큰 틀, 가로창과 차양, 실외기
    l(.3, 4.3, 8.6, 13.9, 'steel', P_('#b4c6cb'), .02); l(4.6, 15., 9.3, 13.4, 'steel', M('#4b5053'), .03); l(4.75, 14.85, 9.45, 13.25, 'steel', P_('#c4c5c0'), .05)
    l(3., 15., 6.95, 8.3, 'steel', DK, .03); s.box((-1., 8.5, 3.), (0, 8.62, 15.), 'steel', GY, flat=True)
    if fine:
        for d in (5., 7., 9., 11., 13.): l(d, d + .1, 6.95, 8.3, 'steel', P_('#c9cac6'), .05)
        for d in (6.7, 8.8, 10.8, 12.8): l(d, d + .06, 9.45, 13.25, 'steel', M('#777b7b'), .07)
        for d, y in ((1.8, 8.7), (3.2, 8.8)): s.box((-.75, y, d), (-.02, y + .95, d + .85), 'steel', P_('#c3c5c2'), flat=True)
    # 테라스와 아래층
    s.box((-2.5, 4.7, -2.), (W, 5.8, L + .6), 'concrete', SH, step=4)
    for a, b in (((-2.5, 5.8, -2.), (-2.38, 6.8, L + .6)), ((-2.5, 5.8, -2.), (3.6, 6.8, -1.88)), ((5.4, 5.8, -2.), (W, 6.8, -1.88)), ((-2.5, 5.8, L + .48), (0, 6.8, L + .6))): s.box(a, b, 'steel', P_('#b8ad9c'), skip='b', step=4)
    s.quad([(.1, 0, .1), (.1, 0, L), (.1, 4.7, L), (.1, 4.7, .1)], (-1, 0, 0), 'steel', WH, step=3); s.quad([(.1, 0, .1), (W, 0, .1), (W, 4.7, .1), (.1, 4.7, .1)], (0, 0, -1), 'steel', WH, step=3); s.quad([(.1, 0, L), (W, 0, L), (W, 4.7, L), (.1, 4.7, L)], (0, 0, 1), 'steel', WH, step=4)
    l(5.5, 15.5, .5, 4., 'steel', DK, .02, .1)
    if fine: [l(d, d + .1, .5, 4., 'steel', M('#7b3a31'), .05, .1) for d in (5.5, 7.5, 9.5, 11.5, 13.5, 15.4)]
    f(3.7, 4.7, .05, 2.5, 'steel', M('#9c2f28'), -.07); f(5.2, 7.6, 1., 2.6, 'steel', DK, -.07)
    for d in (-1.6, 5.4, 11.4, 17.): s.box((-2.2, -.4, d - .16), (-1.88, 4.7, d + .16), 'steel', M('#454a4c'), skip='tb', flat=True)
    # 앞의 바깥 계단: 왼쪽 아래에서 오른쪽 위로
    n = 18 if fine else 1; a0, a1 = -4.4, 4.2
    if fine:
        for i in range(n): X = a0 + (a1 - a0) * i / n; y = 5.8 * (i + 1) / n; s.box((X, y - .07, -3.5), (X + (a1 - a0) / n + .05, y, -2.05), 'concrete', SH, flat=True)
    for z in (-3.55, -2.05): s.quad([(a0, -.2, z), (a1, 5.4, z), (a1, 5.85, z), (a0, .4, z)], (0, 0, -1), 'steel', P_('#c6c8c4'), flat=True); s.bar((a0, 1.25, z), (a1, 6.75, z), .05, .05, 'steel', rl)
    s.quad([(a0, 0, -3.5), (a1, 5.5, -3.5), (a1, 5.5, -2.05), (a0, 0, -2.05)], (.3, -1, 0), 'steel', M('#6d706e'), flat=True); s.box((a1, 5.5, -3.55), (5.4, 5.8, -2.), 'concrete', SH, flat=True); s.box((5.1, -.4, -3.5), (5.35, 5.5, -3.25), 'steel', M('#454a4c'), skip='tb', flat=True); return s

def lift(fine):
    """지점 22 앞 가양구름다리의 초록 유리 승강기탑(2015-06, 지금 지도에도 승강기와 다리가 있다). 원점은 탑 가운데, 높이는 자전거길에서. 잰 것(카메라 앞 105m 로 놓고): 지름 4.7m 의 유리 통과 5.6m 의 흰 갓, 꼭대기 20m, 15m 높이의 둥근 바닥이 앞으로 돌아 오른쪽으로 내려오는 계단, 회색 기둥 셋, 찻길 위로 건너가는 다리. 어림: 오른쪽 계단 아래 구간, 다리의 폭과 찻길 건너 끝"""
    s = Shell(fine); m = 24 if fine else 10; TA = 2 * math.pi; GL, WH, ST, UN = lin('#6fb79c'), P_('#dfe3df'), M('#7f898c'), M('#4a5156')
    P = lambda r, t, y: (r * math.cos(t), y, r * math.sin(t))
    def drum(r0, r1, y0, y1, mat, c, n=m):
        for i in range(n): a, b = TA * i / n, TA * (i + 1) / n; t = (a + b) / 2; s.quad([P(r0, a, y0), P(r0, b, y0), P(r1, b, y1), P(r1, a, y1)], (math.cos(t), (r0 - r1) / max(.2, y1 - y0), math.sin(t)), mat, c, flat=True)
    def disc(r0, r1, y, n_, c, n=m):
        for i in range(n): a, b = TA * i / n, TA * (i + 1) / n; s.quad([P(r0, a, y), P(r0, b, y), P(r1, b, y), P(r1, a, y)], (0, n_, 0), 'steel', c, flat=True)
    drum(2.5, 2.5, -1., 5.2, 'concrete', P_('#9a9a92')); R = 2.35; Y0, Y1 = 5.2, 19.1; k = 8 if fine else 3
    for i in range(k): drum(R, R, Y0 + (Y1 - Y0) * i / k, Y0 + (Y1 - Y0) * (i + 1) / k, 'glass', GL if i % 2 else lin('#64ab90'))
    drum(2.45, 2.8, 19.1, 19.75, 'steel', WH); drum(2.8, 2.8, 19.75, 20.05, 'steel', P_('#c4cac6')); disc(.01, 2.8, 20.05, 1, WH); disc(2.3, 2.8, 19.1, -1, ST)
    if fine:
        for i in range(1, k): y = Y0 + (Y1 - Y0) * i / k; drum(R + .05, R + .05, y - .06, y + .06, 'steel', P_('#c3d8cf'))
        for i in range(12): a = TA * i / 12; s.box((R * math.cos(a) - .05, Y0, R * math.sin(a) - .05), (R * math.cos(a) + .05, Y1, R * math.sin(a) + .05), 'steel', P_('#b7d3c8'), skip='tb', flat=True)
    s.box((-.75, Y0, -R - .18), (.1, 14.5, -R + .3), 'steel', M('#8d9b98'), skip='b', flat=True); s.box((1.7, 14.4, -.6), (3., 17.4, 1.2), 'steel', M('#4d6b63'), flat=True)
    # 둥근 바닥(왼쪽과 앞)과 앞에서 오른쪽으로 내려오는 계단. 각은 오른쪽 0, 먼 쪽 90, 왼쪽 180, 앞 270
    RI, RO, TH = 4.2, 6.7, .6; deg = [80, 100, 120, 140, 160, 180, 200, 220, 240, 255, 270, 285, 300, 315, 330, 345, 360] if fine else [80, 120, 160, 200, 240, 270, 315, 360]
    h = lambda a: 15. if a <= 240 else 15. - 3.4 * (a - 240) / 120
    for a, b in zip(deg, deg[1:]):
        t0, t1 = math.radians(a), math.radians(b); y0, y1 = h(a), h(b); t = (t0 + t1) / 2; n = (math.cos(t), 0, math.sin(t)); ri = RI if a > 150 else 2.3
        s.quad([P(ri, t0, y0), P(RO, t0, y0), P(RO, t1, y1), P(ri, t1, y1)], (0, 1, 0), 'concrete', P_('#a5a69f'), flat=True); s.quad([P(ri, t0, y0 - TH), P(RO, t0, y0 - TH), P(RO, t1, y1 - TH), P(ri, t1, y1 - TH)], (0, -1, 0), 'steel', UN, flat=True)
        s.quad([P(RO, t0, y0 - TH), P(RO, t1, y1 - TH), P(RO, t1, y1 + .12), P(RO, t0, y0 + .12)], n, 'steel', ST, flat=True); s.quad([P(ri, t0, y0 - TH), P(ri, t1, y1 - TH), P(ri, t1, y1 + .12), P(ri, t0, y0 + .12)], (-n[0], 0, -n[2]), 'steel', ST, flat=True)
        for r in (RI, RO):
            if r == RI and a < 240: continue
            for y in ((1.25, .7) if fine else (1.25,)): s.bar(P(r, t0, y0 + y), P(r, t1, y1 + y), .06, .06, 'steel', M('#b9c0c0'))
            if fine: q = P(r, t0, y0); s.box((q[0] - .04, y0, q[2] - .04), (q[0] + .04, y0 + 1.6, q[2] + .04), 'steel', M('#8c9496'), skip='b', flat=True)
    # 오른쪽의 곧은 계단: 뒤로 가며 땅으로 내려간다
    d1 = 11.; yb = 11.6; ye = 4.6
    s.quad([(RI, yb, 0), (RO, yb, 0), (RO, ye, d1), (RI, ye, d1)], (0, 1, .5), 'concrete', P_('#a5a69f'), step=3); s.quad([(RI, yb - .6, 0), (RO, yb - .6, 0), (RO, ye - .6, d1), (RI, ye - .6, d1)], (0, -1, -.5), 'steel', UN, step=3)
    for X, n in ((RI, -1), (RO, 1)): s.quad([(X, yb - .6, 0), (X, ye - .6, d1), (X, ye + .12, d1), (X, yb + .12, 0)], (n, 0, 0), 'steel', ST, flat=True); s.bar((X, yb + 1.25, 0), (X, ye + 1.25, d1), .06, .06, 'steel', M('#b9c0c0'))
    s.box((RI, -1, d1), (RO, ye, d1 + 2.2), 'concrete', P_('#9a9a92'), skip='b')
    # 다리: 탑에서 찻길 건너로
    s.box((2.2, 13.6, 1.2), (74., 14.5, 4.4), 'steel', ST, step=8); s.quad([(2.2, 13.58, 1.2), (74., 13.58, 1.2), (74., 13.58, 4.4), (2.2, 13.58, 4.4)], (0, -1, 0), 'steel', UN, step=10)
    for z in (1.25, 4.35):
        for y in ((15.1, 15.75) if fine else (15.75,)): s.bar((3., y, z), (74., y, z), .06, .06, 'steel', M('#b9c0c0'))
        if fine: [s.box((3. + 2.2 * i, 14.5, z - .04), (3.08 + 2.2 * i, 16.1, z + .04), 'steel', M('#8c9496'), skip='b', flat=True) for i in range(32)]
    for x, z, y in ((-3.1, -4.6, 14.4), (4.05, 2.8, 13.6), (5.75, -.6, 11.), (73., 2.8, 13.6)):
        for i in range(10 if fine else 6):
            n = 10 if fine else 6; a, b = TA * i / n, TA * (i + 1) / n; r = .4; s.quad([(x + r * math.cos(a), -1., z + r * math.sin(a)), (x + r * math.cos(b), -1., z + r * math.sin(b)), (x + r * math.cos(b), y, z + r * math.sin(b)), (x + r * math.cos(a), y, z + r * math.sin(a))], (math.cos((a + b) / 2), 0, math.sin((a + b) / 2)), 'steel', ST, flat=True)
    return s


def round_store(fine):
    """12.15km 왼쪽 양화한강공원의 둥근 매점(2021년에 새로 지음. 2015년 참고 자료에는 옛 매점이 있다). 원점은 가운데의 땅, d 는 북동(강 쪽).
    바닥꼴, 층 높이, 네 면의 도형(타원 통 계단, 네모 창고, 비튼 네모, 둥근 통), 둘레의 경사로와 굽은 계단은 설계한 곳이 공개한 평면도와 단면도(지붕 12.5m 네모, 높이 8.1m)대로이고 자리와 방향은 참고 자료에서 쟀다.
    데크를 덮은 둥근 살 지붕과 길 쪽의 곧은 계단은 뒤에 덧댄 것으로 참고 자료에만 보인다. 그 높이(3.9~4.2m)와 기둥, 난간은 어림"""
    s = Shell(fine); D1, F2, RT = 1.42, 4.75, 8.1; SV, SV2 = M('#b3b8bb'), M('#9ea4a7'); DK, WEB, SOF, WD, RL, HULL = M('#3c3f42'), M('#6b7174'), M('#4c413b'), M('#80675a'), M('#767c7e'), M('#34383a'); GL = lin('#5f7f80')
    P = lambda r, a, y: (r * math.sin(math.radians(a)), y, r * math.cos(math.radians(a))); N = lambda a, k=1: (k * math.sin(math.radians(a)), 0, k * math.cos(math.radians(a)))
    def arcs(a0, a1, w): n = max(1, round((a1 - a0) / (w if fine else w * 2))); return [(a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n) for i in range(n)]
    def flat(r0, r1, a, b, y0, y1, up, mat, c): s.quad([P(r0, a, y0), P(r1, a, y0), P(r1, b, y1), P(r0, b, y1)], (0, up, 0), mat, c, flat=True)
    def band(r, a, b, lo, hi, c, k=1, mat='steel'): s.quad([P(r, a, lo[0]), P(r, b, lo[1]), P(r, b, hi[1]), P(r, a, hi[0])], N((a + b) / 2, k), mat, c, flat=True)
    def fence(A, B, h=1.1, gap=.14):                                              # 세로살 난간
        L = math.dist((A[0], A[2]), (B[0], B[2])); at = lambda t, y: (A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + y, A[2] + (B[2] - A[2]) * t)
        s.bar(at(0, h), at(1, h), .05, .04, 'steel', RL)
        if fine: s.bar(at(0, .1), at(1, .1), .03, .03, 'steel', RL)
        for i in range(m := max(1, round(L / (gap if fine else 1.1)))): q = at((i + .5) / m, 0); w = .009 if fine else .03; s.box((q[0] - w, q[1] + .1, q[2] - w), (q[0] + w, q[1] + h, q[2] + w), 'steel', RL, skip='tb', flat=True)
        for t in ((0, 1) if L > .5 else (0,)): q = at(t, 0); s.box((q[0] - .025, q[1] - .1, q[2] - .025), (q[0] + .025, q[1] + h, q[2] + .025), 'steel', RL, skip='b', flat=True)
    # 물에 뜨는 짙은 통, 둥근 데크
    for a, b in arcs(0, 360, 12): band(7.5, a, b, (-.6, -.6), (D1 - .2, D1 - .2), HULL); flat(0, 8.8, a, b, D1, D1, 1, 'wood', WD); flat(7.4, 8.8, a, b, D1 - .36, D1 - .36, -1, 'steel', HULL); band(8.8, a, b, (D1 - .36,) * 2, (D1 + .02,) * 2, WEB)
    # 경사로(북서쪽 낮은 끝 -> 강 쪽 -> 남동쪽 참), 굽은 계단
    h = lambda a: D1 * min(1, max(0, (a + 133) / 98)) * .52 if a < -27 else D1 * (.52 + .48 * min(1, max(0, (a + 19) / 82)))
    for a, b in arcs(-133, 119.5, 9):
        y0, y1 = h(a) + .03, h(b) + .03; flat(8.86, 10.2, a, b, y0, y1, 1, 'wood', WD); flat(8.86, 10.2, a, b, y0 - .25, y1 - .25, -1, 'steel', HULL)
        for r, k in ((8.86, -1), (10.2, 1)): band(r, a, b, (y0 - .25, y1 - .25), (y0 + .03, y1 + .03), WEB, k)
        fence(P(10.17, a, y0), P(10.17, b, y1))
        if b < 64: fence(P(8.8, a, D1), P(8.8, b, D1))
    n = 8
    for i in range(n): a, b = 119.5 + 15.5 * i / n, 119.5 + 15.5 * (i + 1) / n; y = D1 * (1 - (i + 1) / (n + 1)); flat(8.9, 10.2, a, b + .3, y, y, 1, 'wood', WD); s.quad([P(8.9, a, y - .01), P(10.2, a, y - .01), P(10.2, a, y + .15), P(8.9, a, y + .15)], N(a + 90), 'wood', M('#5b3a2e'), flat=True)
    for r in (8.9, 10.2): A, B = P(r, 119.5, D1), P(r, 135, .1); s.bar((A[0], A[1] - .12, A[2]), (B[0], B[1] - .05, B[2]), .05, .3, 'steel', WEB); fence(A, B)
    for a in range(-120, 130, 25): q = P(9.6, a, 0); s.box((q[0] - .08, -.6, q[2] - .08), (q[0] + .08, h(a) - .1, q[2] + .08), 'steel', WEB, skip='tb', flat=True)
    # 길 쪽: 데크 난간과 덧댄 곧은 계단
    for a, b in arcs(137, 168, 8) + arcs(178, 226, 8): fence(P(8.75, a, D1), P(8.75, b, D1))
    for i in range(8): y = D1 * (1 - (i + 1) / 9); d = -8.75 - .46 * i; s.box((.55, y - .12, d - .5), (2.25, y, d), 'wood', M('#665048'), flat=True)
    for x in (.55, 2.25): s.bar((x, D1 - .15, -8.7), (x, .1, -12.5), .06, .3, 'steel', WEB); fence((x, D1, -8.7), (x, .12, -12.5))
    # 바닥판과 지붕: 짙은 ㄷ자 테, 갈색 널 천장
    H = 6.25
    for y0, y1, c in ((F2 - .48, F2, WD), (RT - .48, RT, M('#787a74'))):
        s.quad([(-H, y1, -H), (H, y1, -H), (H, y1, H), (-H, y1, H)], (0, 1, 0), 'wood' if c == WD else 'steel', c, step=2); s.quad([(-H, y0, -H), (H, y0, -H), (H, y0, H), (-H, y0, H)], (0, -1, 0), 'wood', SOF, step=2)
        s.box((-H + .1, y0, -H + .1), (H - .1, y1, H - .1), 'steel', WEB, skip='tb', step=3)
        for y, e in ((y0, .05), (y1, -.05)):
            for a, b in (((-H, -H), (H, -H)), ((H, -H), (H, H)), ((H, H), (-H, H)), ((-H, H), (-H, -H))): s.bar((a[0], y + e, a[1]), (b[0], y + e, b[1]), .16, .07, 'steel', DK)
    if fine: [s.box((x - .1, y - .06, -H + .3), (x + .1, y + .02, H - .3), 'steel', M('#6a5e56'), skip='t', step=3) for y in (F2 - .48, RT - .48) for x in (-1.9, 1.9)]
    e = H - .22; [fence((a[0], F2, a[1]), (b[0], F2, b[1])) for a, b in (((-e, -e), (-3.7, -e)), ((-.7, -e), (e, -e)), ((e, -e), (e, e)), ((e, e), (-e, e)), ((-e, e), (-e, -e)))]
    # 두 층의 벽: 유리와 은빛 판
    for y0, y1 in ((D1, F2 - .48), (F2, RT - .48)):
        z = y1 - y0
        def wall(A, B, c=SV, seam=1.2):                                           # A 에서 B 로 갈 때 왼쪽이 바깥
            dx, dz = B[0] - A[0], B[1] - A[1]; L = math.hypot(dx, dz); nn = (dz / L, 0, -dx / L); at = lambda t, y, k=0.: (A[0] + dx * t + nn[0] * k, y, A[1] + dz * t + nn[2] * k); s.quad([at(0, y0), at(1, y0), at(1, y1), at(0, y1)], nn, 'steel', c, step=1.2)
            if fine: [s.quad([at(i / m - .008 / L, y0, .008), at(i / m + .008 / L, y0, .008), at(i / m + .008 / L, y1, .008), at(i / m - .008 / L, y1, .008)], nn, 'steel', M('#7c8386'), flat=True) for m in [round(L / seam)] for i in range(1, m)]
        def glass(A, B, cols):
            dx, dz = B[0] - A[0], B[1] - A[1]; L = math.hypot(dx, dz); nn = (dz / L, 0, -dx / L); at = lambda t, y, k=0.: (A[0] + dx * t + nn[0] * k, y, A[1] + dz * t + nn[2] * k); fr = M('#b9bebf')
            for i in range(cols): g = tuple(v * (1 + .12 * math.sin(i * 2.3 + A[0])) for v in GL); s.quad([at(i / cols, y0), at((i + 1) / cols, y0), at((i + 1) / cols, y1), at(i / cols, y1)], nn, 'glass', g, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
            for i in range(cols + 1): s.bar(at(i / cols, y0, .03), at(i / cols, y1, .03), .06, .06, 'steel', fr)
            if fine: [s.bar(at(0, y, .03), at(1, y, .03), .06, .06, 'steel', fr) for y in (y0 + .05, y1 - .3)]
        wall((-3.7, -3.7), (-1.2, -3.7)); wall((2.45, -3.7), (6.2, -3.7)); glass((-1.2, -3.55), (2.45, -3.55), 3)                  # 길 쪽
        wall((6.2, -3.7), (6.2, -1.2), SV2); wall((6.2, -1.2), (3.4, -1.2), SV2); glass((3.4, -1.2), (3.4, 2.4), 3); wall((3.4, 2.4), (3.4, 3.6), SV2)   # 남동
        wall((3.65, 3.6), (1.2, 3.6)); glass((1.2, 3.5), (-2.4, 3.5), 3); wall((-2.4, 3.6), (-3.6, 3.6), SV2)                         # 강 쪽
        wall((-3.6, 3.6), (-3.6, 3.2), SV2); glass((-3.5, .6), (-3.5, -2.5), 3); wall((-3.6, -2.5), (-3.6, -3.7), SV2)               # 북서
        q = [(-4.65, 3.65), (-6.2, 1.9), (-4.75, .1), (-3.3, 1.6)]; [wall(q[i], q[i + 1], SV if i % 2 else SV2, 1.1) for i in range(3)]; wall((-3.6, 3.2), q[0], SV2)
        c = (2.4, 4.85); r = 1.25; m = 12 if fine else 6
        for i in range(m):
            t0, t1 = (math.radians(-100 + 200 * k / m) for k in (i, i + 1)); u, v = (c[0] + r * math.sin(t0), c[1] + r * math.cos(t0)), (c[0] + r * math.sin(t1), c[1] + r * math.cos(t1)); t = (t0 + t1) / 2; s.quad([(u[0], y0, u[1]), (v[0], y0, v[1]), (v[0], y1, v[1]), (u[0], y1, u[1])], (math.sin(t), 0, math.cos(t)), 'steel', SV, flat=True)
        for x, k in ((c[0] - r, -1), (c[0] + r, 1)): s.quad([(x, y0, 3.6), (x, y0, c[1]), (x, y1, c[1]), (x, y1, 3.6)], (k, 0, 0), 'steel', SV, flat=True)
    # 타원 통 계단: 가운데 가로 틈
    X0, X1, DC = -3.6, -.8, -7.1; cx, r = (X0 + X1) / 2, (X1 - X0) / 2; m = 14 if fine else 6; pt = lambda k: (cx - r * math.cos(math.pi * k / m), DC - r * math.sin(math.pi * k / m)); ring = [(X0, -4.9)] + [pt(k) for k in range(m + 1)] + [(X1, -4.9)]
    for lo, hi in ((2.75, 4.55), (5.2, 6.75)):
        for j, (u, v) in enumerate(zip(ring, ring[1:])):
            dx, dz = v[0] - u[0], v[1] - u[1]; nn = (dz, 0, -dx); s.quad([(u[0], lo, u[1]), (v[0], lo, v[1]), (v[0], hi, v[1]), (u[0], hi, u[1])], nn, 'steel', SV, flat=True); s.quad([(u[0] * .97 + cx * .03, lo, u[1] + .04), (v[0] * .97 + cx * .03, lo, v[1] + .04), (v[0] * .97 + cx * .03, hi, v[1] + .04), (u[0] * .97 + cx * .03, hi, u[1] + .04)], (-nn[0], 0, -nn[2]), 'steel', SV2, flat=True)
    for x in (X0 + .02, X1 - .02): s.box((x - .02, 4.5, -7.1), (x + .02, 5.25, -4.9), 'steel', SV, flat=True)
    s.box((cx - .09, D1, -7.6), (cx + .09, 5.3, -7.42), 'steel', SV2, skip='b', flat=True)
    for x0, x1, ya, yb in ((X0 + .1, cx - .05, D1, 3.1), (cx + .05, X1 - .1, F2, 3.1)):
        k = 9 if fine else 1
        for i in range(k): ty = lambda t: ya + (yb - ya) * t; d0, d1 = -4.95 - 2.2 * i / k, -4.95 - 2.2 * (i + 1) / k; y = max(ty(i / k), ty((i + 1) / k)); s.box((x0, y - .05, d1), (x1, y, d0), 'wood', WD, flat=True)
    s.box((X0 + .5, 3.02, -7.95), (X1 - .5, 3.1, -7.1), 'wood', WD, flat=True)
    # 덧댄 둥근 살 지붕: 흰 살과 옅은 판. 네 활꼴이 네모 바닥판의 옆에 붙는다
    WH, PN, UD = P_('#e2e2dc'), P_('#8b959a'), M('#8f979a'); R = 9.05; yi, yo = 4.2, 3.88
    for side in range(4):
        w = math.radians(90 * side); rot = lambda u, k, y: (u * math.cos(w) + k * math.sin(w), y, -u * math.sin(w) + k * math.cos(w)); num = 22 if fine else 8; out = lambda u: math.sqrt(R * R - u * u); lim = 6.45; us = [-lim + 2 * lim * i / num for i in range(num + 1)]; yy = lambda k: yi + (yo - yi) * (k - H) / (R - H); nr = rot(0, 1, 0)
        cut = lambda u: side == 2 and -3.75 < -u < -.65                            # 타원 통이 지나는 자리
        for u, v in zip(us, us[1:]):
            if cut((u + v) / 2): continue
            for up, dy, c in ((1, 0, PN), (-1, -.03, UD)): s.quad([rot(u, H, yi + dy), rot(v, H, yi + dy), rot(v, max(H, out(v)), yy(out(v)) + dy), rot(u, max(H, out(u)), yy(out(u)) + dy)], (0, up, 0), 'steel', c, flat=True)
        for u in us:
            if not cut(u) and out(u) > H + .05: s.bar(rot(u, H, yi + .02), rot(u, out(u), yy(out(u)) + .02), .1, .1, 'steel', WH)
        for k in (7.1, 8.):
            U = min(lim, math.sqrt(R * R - k * k)); spans = [(-U, .65), (3.75, U)] if side == 2 else [(-U, U)]
            for a, b in spans:
                if fine and b > a: s.bar(rot(a, k, yy(k) + .02), rot(b, k, yy(k) + .02), .08, .08, 'steel', WH)
    for i, (a, b) in enumerate(arcs(0, 360, 15)):
        if 200 < (a + b) / 2 < 207: continue
        s.bar(P(R, a, yo + .02), P(R, b, yo + .02), .12, .2, 'steel', WH)
        if fine or i % 2 == 0: q = P(8.7, a, 0); s.box((q[0] - .04, D1, q[2] - .04), (q[0] + .04, yo, q[2] + .04), 'steel', WH, skip='tb', flat=True)
    return s


if __name__ == '__main__':
    parts = {}
    for k, f, dist, skin in (('kiosk', kiosk, 4, .05), ('toilet', toilet, 4, .05), ('fins', fins, 6, .25), ('toilet49', toilet49, 4, .05), ('center', center, 6, .1), ('lift', lift, 5, .1), ('roundStore', round_store, 4, .05)):
        for j, fine in enumerate((True, False)): parts[f'{k}_{j}'] = B.lift(B.crisp(f(fine).ao(dist, 40 if fine else 24, skin=skin)), False)
    B.write(parts, B.args[0])
    if len(B.args) > 1: import bpy; [B.to_scene(k, s) for k, s in parts.items()]; bpy.ops.wm.save_as_mainfile(filepath=B.args[1])
