"""새재 0~16km 길가 건물에 쓰는 모형. 표 saejae-north.txt 가 자리와 크기를 정하고 buildings_namhangang_yangpyeong.py 가 읽어 public/models/saejae-north-buildings.glb 로 낸다.
바닥꼴과 지붕 색은 2026-12 에 본 참고 자료, 벽과 창, 높이는 참고 자료의 방향으로 쟀다. 길에서 보이지 않는 벽과 높이는 어림이다. 상호와 글자는 넣지 않는다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang import brick
from buildings_namhangang_homes import M, P_, S, block, out
from buildings_namhangang_lots import lid
from buildings_bukhangang_gapyeong import prism
from buildings_saejae_mid import post
from buildings_saejae_river import boards, corr, door, pitch, flank
from buildings_saejae_village import base, sash, bricks
J = lambda w, l: (('s', w), ('n', w), ('e', l), ('w', l))
def arc(w, h, low, n): return [(-w / 2 * math.cos(math.pi * i / n), h * low + h * (1 - low) * math.sin(math.pi * i / n)) for i in range(n + 1)]
def vinyl(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """비닐 온실: 둥근 비닐 지붕과 얇은 살, 양 끝의 막과 문. 여러 동이 나란히 서므로 면을 아낀다"""
    n = 10 if s.lod < 1 else 6; P = [(-w / 2, y - sink)] + [(a, y + h) for a, h in arc(w, F, .42, n)] + [(w / 2, y - sink)]; z = l / 2; C = M(roof)
    for j, ((a, p), (b, q)) in enumerate(zip(P, P[1:])):
        N = (p - q, b - a, 0); s.quad([(a, p, -z), (b, q, -z), (b, q, z), (a, p, z)], N, S, M('#7f8c88') if j in (0, len(P) - 2) else C, flat=True); [s.quad([(a, p, v), (b, q, v), (b, y - sink, v), (a, y - sink, v)], (0, 0, m), S, M(wall), flat=True) for v, m in ((-z, -1), (z, 1))]
        if s.lod < 2: m = max(3, round(l / (3. if s.lod < 1 else 6.))); [s.quad([(a * 1.006, p + .02, v), (b * 1.006, q + .02, v), (b * 1.006, q + .02, v + .07), (a * 1.006, p + .02, v + .07)], N, S, M('#9aa5a1'), flat=True) for v in [-z + (l - .07) * t / m for t in range(m + 1)]]
    for v, m in ((-z - .03, -1), (z + .03, 1)): s.quad([(-.75, y, v), (.75, y, v), (.75, y + 2., v), (-.75, y + 2., v)], (0, 0, m), S, M('#7f8b87'), flat=True); s.lod < 2 and s.bar((-w * .47, y + F * .42, v), (w * .47, y + F * .42, v), .06, .06, S, M('#a9b2af'))
def lodge(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """긴 단층 가건물(사무동, 숙소): 판벽, 되풀이되는 문과 창, 얇은 맞배지붕, 콘크리트 밑단"""
    x, z = w / 2 - .4, l / 2 - .4; e = y + F; f = block(s, -x, x, -z, z, y - sink, e, S, P_(wall)); r = min(1.5, .13 * w + .2); flank(s, -x, x, -z, z, e, r, P_(wall)); pitch(s, -x, x, -z, z, e, r, roof, '#dfe3e2', .4, gap=.9 if s.lod < 1 else 0, seam='#5f7f9c' if roof[:3] in ('#2b', '#3d') else '#a9adac'); base(s, f, 2 * x, 2 * z, y, sink)
    for q, L in J(2 * x, 2 * z):
        G = out(f[q], .03); s.lod < 2 and [f[q].rect(a, a + .04, y + .35, e, S, P_(wall, .8), .02, flat=True) for a in [L * j / max(2, round(L / 1.2)) for j in range(1, max(2, round(L / 1.2)))]]
        if q in 'ew':
            m = max(1, round(L / 6.)); u = L / m
            for j in range(m): (j + i) % 2 == 0 and door(G, u * j + .5, y + .05, '#8b9294'); sash(G, u * (j + .5) - .4, u * (j + .5) + 1.2, y + 1., y + 2.1)
        elif L > 5: sash(G, L * .3, L * .3 + 1.4, y + 1., y + 2.1)
def cargo(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """컨테이너. F 는 층수. 골진 벽과 모서리 기둥, 문과 창"""
    for v in range(int(F)):
        y0 = y + .12 + 2.6 * v; x, z = w / 2, l / 2; f = block(s, -x, x, -z, z, y0, y0 + 2.5, S, P_(wall), roof)
        for q, L in J(w, l):
            corr(f[q], L, y0 + .1, y0 + 2.4, wall, .3, .86); G = out(f[q], .04)
            if L > 4: door(G, L * .62, y0 + .08, '#8b9294', .9, 2.); sash(G, L * .2, L * .2 + 1.3, y0 + 1., y0 + 1.9, sill=False)
        [s.bar((a, y0, b), (a, y0 + 2.52, b), .14, .14, S, P_(wall, .75)) for a in (-x, x) for b in (-z, z)]
    s.box((-w / 2 + .1, y - sink, -l / 2 + .1), (w / 2 - .1, y + .12, l / 2 - .1), 'concrete', P_('#8f8c85'), step=4)
def ledge(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """평지붕 둘레에 기와를 두른 양옥. 지붕 칸은 기와색/옥상색"""
    a, _, c = roof.partition('/'); bricks(s, i, w, l, F, wall, a, 'e', y, sink, face, d); e = y + 3. * int(F) + .4; s.quad([(-w / 2 + 1., e, -l / 2 + 1.), (w / 2 - 1., e, -l / 2 + 1.), (w / 2 - 1., e, l / 2 - 1.), (-w / 2 + 1., e, l / 2 - 1.)], (0, 1, 0), S, P_(c or '#2f9a68'), step=3)
def tent(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """15.7km 나무 데크 위의 캔버스 천막집. F 는 데크 높이. 앞은 천막 끝에 엇갈려 세운 통나무 둘과 가로대, 위에 덧친 색 천"""
    x, z = w / 2, l / 2; X = x + .7; Y = y + F; T = '#6f5440'; Z0, Z1 = (-z - 1.7, z + .4) if face == 's' else (-z - .4, z + 1.7); k = -1 if face == 's' else 1; W = P_(wall)
    s.box((-X, Y - .22, Z0), (X, Y, Z1), S, M('#7b5f48'), step=3); [post(s, a, b, y - sink, Y - .2, .14, T) for a in (-X + .15, X - .15) for b in (Z0 + .15, (Z0 + Z1) / 2, Z1 - .15)]
    h, r = 1.9, 1.75; f = block(s, -x, x, -z, z, Y, Y + h, S, W); flank(s, -x, x, -z, z, Y + h, r, W); pitch(s, -x, x, -z, z, Y + h, r, roof, roof, .3, t=.05, gap=0)
    G = out(f['s' if k < 0 else 'n'], .03); G.rect(w / 2 - .75, w / 2 + .75, Y + .05, Y + 2., S, P_(wall, .82), .0, flat=True); [G.rect(a, a + .8, Y + .9, Y + 1.6, S, M('#6f746f'), .0, flat=True) for a in (.5, w - 1.3)]
    if s.lod < 2: v = (z + .45) * k; [s.bar((m * (x - .1), Y, v), (-m * .22, Y + h + r + .3, v), .1, .1, S, M(T)) for m in (-1, 1)]; [s.bar((m * (x - .05), Y, v), (m * .2, Y + 1.9, v), .09, .09, S, M(T)) for m in (-1, 1)]
    e = Z0 if k < 0 else Z1                                                                                                    # 데크 앞 난간
    for a, b in (((-X, e), (X, e)), ((-X, e), (-X, e - k * 2.)), ((X, e), (X, e - k * 2.))): [s.bar((a[0], Y + c, a[1]), (b[0], Y + c, b[1]), .06, .06, S, M('#c9ccc9')) for c in ((.45, .75, 1.05) if s.lod < 1 else (1.05,))]
    [s.bar((a, Y, e), (a, Y + 1.05, e), .07, .07, S, M('#c9ccc9')) for a in (-X, -X / 3, X / 3, X)]
def ring(s, r0, r1, y0, y1, wall, top, n):
    """둥근 수조의 벽: 바깥, 안, 윗면"""
    A = [(math.cos(math.tau * j / n), math.sin(math.tau * j / n)) for j in range(n)]
    for (a, b), (c, d) in zip(A, A[1:] + A[:1]): N = (a + c, 0, b + d); [s.quad([(a * r, y0, b * r), (c * r, y0, d * r), (c * r, y1, d * r), (a * r, y1, b * r)], (N[0] * m, 0, N[2] * m), 'concrete', P_(wall), flat=True) for r, m in ((r1, 1), (r0, -1))]; s.quad([(a * r0, y1, b * r0), (c * r0, y1, d * r0), (c * r1, y1, d * r1), (a * r1, y1, b * r1)], (0, 1, 0), 'concrete', P_(top), flat=True)
    return A
def basin(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """하수처리장의 둥근 수조: 낮은 콘크리트 벽, 짙은 물, 가운데 기둥까지 놓인 좁은 다리와 난간"""
    n = 32 if s.lod < 2 else 18; r = w / 2; A = ring(s, r - .45, r, y - sink, y + F, wall, '#b9b6ad', n); ring(s, r - 1.5, r - 1.3, y, y + F - .15, wall, '#a9a69d', n)
    for (a, b), (c, e) in zip(A, A[1:] + A[:1]): s.quad([(a * r, y + F - .55, b * r), (c * r, y + F - .55, e * r), (0, y + F - .55, 0), (0, y + F - .55, 0)], (0, 1, 0), S, M(roof), flat=True)
    s.box((0, y + F - .1, -.5), (r, y + F + .1, .5), S, M('#8d9296'), step=3); s.box((-.8, y, -.8), (.8, y + F + .5, .8), 'concrete', P_('#a9a69d'), step=4); s.lod < 2 and [s.bar((0, y + F + h, v), (r, y + F + h, v), .05, .05, S, M('#c9ccc9')) for v in (-.5, .5) for h in (.6, 1.1)]
    s.lod < 2 and [s.bar((a * (r - .2), y + F + 1., b * (r - .2)), (c * (r - .2), y + F + 1., e * (r - .2)), .05, .05, S, M('#a9b0b2')) for (a, b), (c, e) in zip(A, A[1:] + A[:1])]
KIND = {'R': vinyl, 'E': lodge, 'F': cargo, 'I': ledge, 'Z': basin, '^': tent}
# ---- 한 곳에만 쓰는 모형. (s, 폭, 길이, 높이, 바닥, 묻힌 밑) ----
def gym65(s, w, l, F, y, b):
    """0.68km 왼쪽 큰 체육관. 옅은 회청색 가로 골판 벽, 세로 물받이, 짙은 처마 테, 양 끝이 기운 흰 막의 둥근 지붕"""
    x, z = w / 2, l / 2; C = '#98a9b5'; e = y + F; f = block(s, -x, x, -z, z, b, e, S, P_(C)); base(s, f, w, l, y, y - b, '#9d9a92', .6)
    for q, L in J(w, l):
        boards(f[q], L, y + .6, e, C, .45, .9); m = round(L / 6.4); [f[q].slab(L * j / m - .12, L * j / m + .12, y, e, 0, .16, S, M('#d9dedf')) for j in range(1, m)]; f[q].slab(-.1, L + .1, e - .35, e + .25, 0, .22, S, M('#4d575d')); G = out(f[q], .05)
        if q in 'ew': G.glaze(L * .56, L * .56 + 5., y + .1, y + 3., 4, [2.3], '#d9dcda', '#46545c'); G.slab(L * .56 - .5, L * .56 + 5.5, y + 3.1, y + 3.35, 0, 1.6, S, M('#8b9496'))
        else: door(G, L * .2, y + .1, '#5c6166', 1.6, 2.3)
    m, n = (12, 18) if s.lod < 2 else (8, 8); W = M('#e3e7e8'); up = lambda u, v: e + .2 + 6.2 * (1 - (2 * u - 1) ** 2) ** .8 * min(1, 1 - (1 - min(1, min(v, 1 - v) * 4.4)) ** 2)
    P = lambda a, c: (-x + w * a / m, up(a / m, c / n), -z + l * c / n)
    for a in range(m):
        for c in range(n):
            A, B_, C_, D = P(a, c), P(a + 1, c), P(a + 1, c + 1), P(a, c + 1); N = (-(B_[1] - A[1]) * (l / n), (w / m) * (l / n), -(D[1] - A[1]) * (w / m)); s.quad([A, B_, C_, D], N, S, W, flat=True)
    if s.lod < 2: [s.bar(P(a, c), P(a + 1, c), .12, .1, S, M('#c3cacc')) for c in range(2, n - 1, 2) for a in range(m)]
def garage65(s, w, l, F, y, b):
    """0.62km 오른쪽 단층 정비소. 앞(n)은 높은 흰 앞벽과 트인 칸 둘, 뒤로 검은 둥근 지붕"""
    x, z = w / 2, l / 2; h = y + F; W = P_('#e3e4e1'); [s.box(p, q, S, W, step=3) for p, q in (((-x, b, -z), (-x + .2, h, z)), ((x - .2, b, -z), (x, h, z)), ((-x, b, -z), (x, h, -z + .2)), ((-.3, b, z - .4), (.3, h, z)), ((-x, y + 3., z - .4), (x, h + 1.5, z)))]; s.box((-x, b, -z), (x, y + .05, z), 'concrete', P_('#8d8a83'), step=3); s.box((-x - .1, h + 1.4, z - .5), (x + .1, h + 1.55, z + .1), S, M('#8b9294'), step=4)
    n = 8; Q = [(a, h + v) for a, v in arc(w, 1.9, .05, n)]; [s.quad([(a, p, -z), (c, q, -z), (c, q, z - .3), (a, p, z - .3)], (p - q, c - a, 0), S, M('#33383b'), flat=True) for (a, p), (c, q) in zip(Q, Q[1:])]; [s.quad([(a, p, -z), (c, q, -z), (c, h - .1, -z), (a, h - .1, -z)], (0, 0, -1), S, W, flat=True) for (a, p), (c, q) in zip(Q, Q[1:])]
    s.box((-x + .5, y, -z + .5), (-x + 3., y + 1.1, -z + 1.2), S, M('#a2392f'), step=4); s.box((x - 2.4, y, -z + .4), (x - .6, y + 1.9, -z + .9), S, M('#4f6f8e'), step=4)
def digest(s, w, l, F, y, b):
    """하수처리장의 소화조: 흰 콘크리트 원통, 아래 붉은 벽돌 띠, 위 난간과 가운데 뚜껑"""
    r = w / 2; n = 32; A = [(math.cos(math.tau * j / n), math.sin(math.tau * j / n)) for j in range(n)]; prism(s, [(a * r, c * r) for a, c in A], b, y + 2.4, '#8f5548', '#8f5548'); prism(s, [(a * r * .985, c * r * .985) for a, c in A], y + 2.4, y + F, '#d3d2ca', '#b9b6ad')
    for h in (2.4, F - .3): [s.bar((a * r, y + h, c * r), (d * r, y + h, e * r), .25, .3, S, M('#e0dfd8')) for (a, c), (d, e) in zip(A, A[1:] + A[:1])]
    prism(s, [(a * r * .3, c * r * .3) for a, c in A[::2]], y + F, y + F + 1.3, '#9aa3a5', '#8b9496'); k = r * .95; [s.bar((a * k, y + F + v, c * k), (d * k, y + F + v, e * k), .06, .06, S, M('#a9b0b2')) for (a, c), (d, e) in zip(A, A[1:] + A[:1]) for v in (.55, 1.05)]; [s.bar((a * k, y + F, c * k), (a * k, y + F + 1.05, c * k), .06, .06, S, M('#a9b0b2')) for a, c in A[::2]]
    s.box((r - .2, y, -1.), (r + 1.6, y + F + .1, 1.), 'concrete', P_('#c3c2ba'), step=3)
def globe(s, w, F, y, b, wall, roof, seam):
    r = w / 2; n, m = 28, 5; q = lambda t, v: (r * math.cos(math.pi / 2 * v / m) * math.cos(math.tau * t / n), y + F * .35 + F * .65 * math.sin(math.pi / 2 * v / m), r * math.cos(math.pi / 2 * v / m) * math.sin(math.tau * t / n)); prism(s, [q(t, 0)[::2] for t in range(n)], b, y + F * .35, wall, wall)
    for t in range(n):
        for v in range(m): a, c, d, e = q(t, v), q(t + 1, v), q(t + 1, v + 1), q(t, v + 1); s.quad([a, c, d, e], (a[0] + c[0], F * (v + .5) / m * 2, a[2] + c[2]), S, M(roof), flat=True); s.fine and t % 2 == 0 and s.bar(a, e, .1, .08, S, M(seam))
def dome0(s, w, l, F, y, b): globe(s, w, F, y, b, '#c9c8c0', '#e0e4e4', '#c3c9ca')
def dome1(s, w, l, F, y, b): globe(s, w, F, y, b, '#c9c8c0', '#5fa79c', '#4a8d83')
def coil(s, w, l, F, y, b):
    """1.88km 둥근 건물: 원통 벽을 따라 도는 바깥 비탈길과 가운데의 낮은 고깔지붕"""
    r = w / 2; n = 32; A = [(math.cos(math.tau * j / n), math.sin(math.tau * j / n)) for j in range(n)]; prism(s, [(a * r * .82, c * r * .82) for a, c in A], b, y + F, '#d3d2ca', '#a9a69d')
    for j, ((a, c), (d, e)) in enumerate(zip(A, A[1:] + A[:1])):
        h0, h1 = y + .3 + (F - 1.) * j / n, y + .3 + (F - 1.) * (j + 1) / n; s.quad([(a * r, h0, c * r), (d * r, h1, e * r), (d * r * .8, h1, e * r * .8), (a * r * .8, h0, c * r * .8)], (0, 1, 0), 'concrete', P_('#9d9a92'), flat=True); s.quad([(a * r, b, c * r), (d * r, b, e * r), (d * r, h1 + .9, e * r), (a * r, h0 + .9, c * r)], (a + d, 0, c + e), S, P_('#c9c8c0'), flat=True)
        s.quad([(a * r * .6, y + F + .05, c * r * .6), (d * r * .6, y + F + .05, e * r * .6), (0, y + F + 2., 0), (0, y + F + 2., 0)], (a, 3, c), S, M('#7d8a8c'), flat=True)
def pool(s, w, l, F, y, b):
    """위에 태양광 판을 덮은 긴 콘크리트 수조"""
    x, z = w / 2, l / 2; s.box((-x, b, -z), (x, y + F, z), 'concrete', P_('#b3b0a7'), step=6); m = round(w / 4.4); n = max(3, round(l / 9))
    for j in range(m):
        a = -x + w * (j + .5) / m
        for k in range(n): v = -z + l * (k + .5) / n; q = l / n * .45; s.quad([(a - 1.5, y + F + .7, v - q), (a + 1.5, y + F + 1.5, v - q), (a + 1.5, y + F + 1.5, v + q), (a - 1.5, y + F + .7, v + q)], (-.25, 1, 0), S, M('#33475c'), flat=True); s.quad([(a - 1.5, y + F + .68, v - q), (a + 1.5, y + F + 1.48, v - q), (a + 1.5, y + F + 1.48, v + q), (a - 1.5, y + F + .68, v + q)], (.25, -1, 0), S, M('#8d9296'), flat=True); [post(s, a + c, v, y + F, y + F + h, .1, '#a9b0b2') for c, h in ((-1.2, .75), (1.2, 1.4))]
def mall81(s, w, l, F, y, b):
    """8.09km 오른쪽 삼층 벽돌 상가. 동서로 뻗은 낮은 박공, 서쪽(w)은 분홍빛 판벽, 길 쪽(n)과 동쪽(e)은 얼룩진 갈색 벽돌, 뒤에 연두빛 이층 부속채"""
    x, z = w / 2, l / 2; e = y + 9.8; B = '#94705f'; f = block(s, -x, x, -z, z, b, e, S, P_(B)); flank(s, -x, x, -z, z, e, 1.9, P_(B), 'x'); pitch(s, -x, x, -z, z, e, 1.9, '#54595c', '#3b4043', .35, ax='x', gap=1.2); [brick(f[q], 0, L, y + .3, e, B, .01, .9) for q, L in J(w, l) if q != 'w']; f['w'].rect(0, l, y + .3, e, S, P_('#b8958a'), .02, step=3); base(s, f, w, l, y, y - b)
    s.quad([(-x - .02, e, -z), (-x - .02, e, z), (-x - .02, e + 1.88, 0), (-x - .02, e + 1.88, 0)], (-1, 0, 0), S, P_('#b8958a'), flat=True); G = out(f['e'], .03); g = '#2f3336'
    G.glaze(1.4, 4.4, y + .1, y + 2.6, 2, [2.1], g, '#39434a'); G.glaze(8.4, 12.2, y + .1, y + 2.6, 3, [2.1], g, '#39434a'); G.slab(.6, l - .6, y + 3., y + 3.3, 0, .9, S, M('#3b3f42')); [G.glaze(a, a + 2.1, y + 4.4, y + 5.6, 2, [1], g, '#46545a') for a in (1.6, 6., 11.)]; [G.glaze(a, a + 1.1, y + 7.4, y + 8.5, 1, [1], g, '#46545a') for a in (2., 4., 9., 11.4)]
    G = out(f['n'], .03); G.glaze(1.6, 5.2, y + .1, y + 2.6, 3, [2.1], g, '#39434a'); [G.glaze(a, a + 1.6, h, h + 1.3, 2, [1], g, '#46545a') for a in (2., 7., 12.) for h in (y + 4.3, y + 7.4)]; G = out(f['w'], .04); G.glaze(2.4, 6.6, y + 4., y + 5.6, 3, [1], g, '#4f7f7c'); G.slab(2.2, 6.8, y + 5.7, y + 5.95, 0, .7, S, M('#a8423a')); [G.glaze(a, a + 1., y + 7.6, y + 8.7, 1, [1], g, '#4f7f7c') for a in (4., 10.)]
    c = block(s, -x + 1., x - 1., -z - 7., -z - .02, b, y + 6.2, S, P_('#b3b9a6'), '#c3c7c2'); boards(c['e'], 7., y + .3, y + 6.2, '#b3b9a6', .5, .92); boards(c['w'], 7., y + .3, y + 6.2, '#b3b9a6', .5, .92); boards(c['s'], 2 * x - 2., y + .3, y + 6.2, '#b3b9a6', .5, .92); sash(out(c['e'], .03), 2., 3.4, y + 3.8, y + 4.8)
def cafe81(s, w, l, F, y, b):
    """8.13km 오른쪽 이층 카페. 아래층은 갈색 벽돌과 통유리, 위층은 검은 틀의 유리 상자, 서쪽(x-)에 두 층 높이의 검은 벽. 앞은 n, 동쪽은 옥상 마당"""
    x, z = w / 2, l / 2; B = '#8f6a58'; K = '#26282b'; f = block(s, -x, x, -z, z, b, y + 3.9, S, P_(B), '#8d8a83'); [brick(f[q], 0, L, y + .2, y + 3.9, B, .01, .9) for q, L in J(w, l)]; G = out(f['n'], .03); [G.glaze(a, a + 3.6, y + 1.6 if a < 4 else y + .1, y + 3., 3, [1], K, '#4b5b60') for a in (1., 5.6, 10.2, 14.8)]; G.slab(0, w, y + 3.75, y + 3.98, 0, .1, S, M('#4d4a46'))
    x1 = x - 8.; g = block(s, -x, x1, -z, z - .4, y + 3.9, y + 8.4, S, M(K), '#5d6266'); L = x1 + x; Q = out(g['n'], .03); Q.glaze(1., L - 5., y + 4.6, y + 7.4, 5, [1, 2], K, '#5c7075'); [out(g[q], .03).glaze(1.2, a - 1.2, y + 4.6, y + 7.4, 4, [1, 2], K, '#5c7075') for q, a in (('e', l - .4), ('s', L), ('w', l - .4))]
    s.box((-x - .1, y + 8.2, -z - .1), (x1 + .4, y + 9.1, z + .5), S, M(K), step=3); s.box((-x - .1, b, z - .4), (-x + 4.6, y + 8.4, z + .3), S, M(K), step=3); q = H.Face(s, (-x + 4.6, 0, z + .32), (-1, 0), (0, 1)); q.glaze(.5, 4.1, y + .1, y + 7.2, 3, [2.6, 4.], '#3b4043', '#4b5b60')
    for a, c in (((x1, z - .1), (x - .1, z - .1)), ((x - .1, z - .1), (x - .1, -z + .1)), ((x - .1, -z + .1), (x1, -z + .1))): s.bar((a[0], y + 4.95, a[1]), (c[0], y + 4.95, c[1]), .06, .06, S, M('#a9b0b2')); s.quad([(a[0], y + 3.95, a[1]), (c[0], y + 3.95, c[1]), (c[0], y + 4.85, c[1]), (a[0], y + 4.85, a[1])], (c[1] - a[1] or 0, 0, 1), S, M('#93a3a5'), flat=True)
    s.box((-x + .3, y + 9.1, -z + 1.), (-x + 3., y + 10.2, -z + 3.), S, M('#a9adac'), step=4)
def tan85(s, w, l, F, y, b):
    """8.51km 오른쪽 삼층 벽돌집. 앞은 n. 왼쪽(x+)은 창이 작은 벽돌벽, 가운데는 짙은 판벽과 통유리, 오른쪽(x-) 끝 3.4m 는 이층. 뒤와 층 높이는 어림"""
    x, z = w / 2, l / 2; B = '#b39c88'; K = '#4b4e54'; x1 = -x + 3.4; T = y + F; L = w - 3.4
    f = block(s, x1, x, -z, z, b, T, S, P_(B), '#b9bab4'); g = block(s, -x, x1, -z + .3, z - .3, b, y + 6.7, S, P_(B), '#8d8f8b')
    for q, a in (('n', L), ('s', L), ('e', l), ('w', l)): brick(f[q], 0, a, y - .1, T, B, .01, .9)
    for q, a in (('n', 3.4), ('s', 3.4), ('w', l - .6)): brick(g[q], 0, a, y - .1, y + 6.7, B, .01, .9)
    N = out(f['n'], .03); N.rect(5.2, L, y - .1, T, S, M(K), .02); W = '#26282b'; C = '#4b5b60'
    N.glaze(5.7, 7.7, y + 2.8, y + 8.9, 1, [1.6, .8, 1.6], W, C); N.slab(5.1, 7.9, y + 2.5, y + 2.65, 0, 1.2, S, M('#3b3d40')); door(N, 6.2, y + .05, '#5a4a40', 1.1, 2.2)
    for a, c in ((8.4, 11.7), (12.6, 15.8)): N.glaze(a, c, y + .3, y + 2.7, 3, [2.4, 1], W, C); N.glaze(a, c, y + 3.7, y + 5.8, 3, [1], W, C)
    brick(out(f['n'], .05), 11.8, 12.5, y - .1, y + 6.4, B, .02, .9); N.glaze(9.4, 10.8, y + 7.3, y + 8.7, 2, [1], W, C)
    s.lod < 2 and [N.slab(12.7 + .28 * j, 12.75 + .28 * j, y + 6.5, y + 7.5, .05, .1, S, M(W)) for j in range(11)]; N.slab(12.6, 15.8, y + 7.5, y + 7.56, .03, .12, S, M(W)); N.glaze(13.2, 15., y + 6.5, y + 8.5, 2, [1], W, C); N.slab(11.3, L + .5, y + 8.9, y + 9.2, 0, .8, S, M('#a9acaa'))
    for a in (1.2, 3.4): [N.glaze(a, a + .9, y + h, y + h + .6, 2, [1], W, C) for h in (1.3, 4.6)]
    G = out(g['n'], .03); [G.glaze(a, a + .95, y + h, y + h + 1.6, 1, [1, .7], W, '#4f6b68') for a in (.6, 1.95) for h in (.7, 4.1)]; G = out(g['w'], .03); [sash(G, a, a + 1.4, y + h, y + h + 1.5, W) for a in (1.4, 6.6) for h in (.9, 4.2)]
    G = out(f['e'], .03); G.glaze(5., 6., y + 1.5, y + 7.6, 1, [1, 1, 1], W, C); [sash(G, a, a + 1., y + 7.2, y + 8.5, W) for a in (2., 8.2)]; G.slab(4., 8.6, y + 2.7, y + 2.85, 0, 2.2, S, M('#5a4438')); s.lod < 2 and [G.slab(a, a + .1, y - .2, y + 2.7, 2.05, 2.15, S, M('#5a4438')) for a in (4.05, 8.45)]
    G = out(f['s'], .03); [sash(G, a, a + 1.4, y + h, y + h + 1.3, W) for a in (2., 7.4, 12.6) for h in (1., 4.2, 7.3)]
    for a, c, e in ((x1, x, T), (-x, x1, y + 6.7)): [s.box(p, q, S, P_('#c9c6bc'), step=4) for p, q in (((a, e - .05, z - .25), (c, e + .3, z)), ((a, e - .05, -z), (c, e + .3, -z + .25)))]
    s.box((x - .25, T - .05, -z), (x, T + .3, z), S, P_('#c9c6bc'), step=4); s.box((x1, T - .05, -z), (x1 + .25, T + .3, z), S, P_('#c9c6bc'), step=4); s.box((x - 6.2, T, -1.6), (x - .3, T + .9, 2.2), S, M('#2f5fae'), step=4)
def red85(s, w, l, F, y, b):
    """8.48km 오른쪽 이층 붉은 벽돌 가게. 앞은 n. 아래층 앞은 짙은 판벽과 유리문, 위층은 흰 창, 지붕은 앞이 높은 푸른 회색 강판 한 장. 뒤와 높이는 어림"""
    x, z = w / 2 - .4, l / 2 - .5; B = '#7d4f45'; K = '#33302f'; T = y + F; L, D = 2 * x, 2 * z; f = block(s, -x, x, -z, z, b, T - .9, S, P_(B)); [brick(f[q], 0, a, y - .1, T - .9, B, .01, .9) for q, a in J(L, D)]
    f['n'].rect(0, L, T - .9, T, S, P_(B), 0); [s.quad([(m * x, T - .9, -z), (m * x, T - .9, z), (m * x, T, z), (m * x, T - .9, -z)], (m, 0, 0), S, P_(B), flat=True) for m in (-1, 1)]
    P = [(-x - .4, T + .12, z + .5), (x + .4, T + .12, z + .5), (x + .4, T - .85, -z - .5), (-x - .4, T - .85, -z - .5)]; lid(s, *P, .14, '#7f938d', '#3f4446')
    N = out(f['n'], .03); N.rect(0, L, y - .1, y + 2.9, S, M(K), .02); N.slab(0, L, y + 2.85, y + 3.05, 0, .5, S, M('#2a2827')); N.glaze(5.2, 8.2, y + .1, y + 2.4, 3, [2, .7], '#c9ccc9', '#4b5b60'); [N.glaze(a, a + 1.8, y + 1., y + 2.3, 2, [1], '#8b8f8e', '#4b5b60') for a in (1.6, 10.4)]
    [sash(N, a, a + c, y + 3.9, y + 3.9 + h, '#e6e6e2') for a, c, h in ((1.4, 1.9, 1.2), (5.4, .9, .7), (7.2, .9, .7), (10.8, 1.7, 1.2))]
    for q in 'ew': G = out(f[q], .03); [sash(G, a, a + 1.7, y + h, y + h + 1.2, '#e6e6e2') for a in (1.8, 7.) for h in (1., 3.9)]
    s.box((x - 5., T - .5, z - 3.4), (x - 1.6, T + .75, z - .6), S, M('#cfc6c4'), step=4)
def black81(s, w, l, F, y, b):
    """8.18km 오른쪽 검은 앞면의 단층 가게. 앞(n) 위쪽은 넓은 검은 판, 아래는 통유리와 얇은 차양"""
    x, z = w / 2, l / 2; K = '#2a2c2f'; f = block(s, -x, x, -z, z, b, y + 3.6, S, P_('#6d7276'), '#a9adac'); [corr(f[q], L, y + .3, y + 3.6, '#6d7276', .4) for q, L in J(w, l) if q != 'n']; s.box((-x - .2, y + 2.9, z - .3), (x + .2, y + 5., z + .2), S, M(K), step=3); s.box((-x - .3, y + 2.75, z - .3), (x + .9, y + 2.92, z + 1.5), S, M(K), step=3); G = out(f['n'], .05); G.glaze(.5, w - 3.6, y + .1, y + 2.7, 6, [2.1], K, '#46545a'); G.glaze(w - 3.2, w - .5, y + .1, y + 2.7, 2, [2.1], K, '#39434a'); [post(s, a, z + 1.3, y, y + 2.8, .1, K) for a in (-x, x + .6)]; base(s, f, w, l, y, y - b)
def stack81(s, w, l, F, y, b):
    """8.18km 회색 컨테이너를 두 단으로 쌓은 채. 서쪽(w)에 이층으로 오르는 철 계단"""
    cargo(s, 0, w, l, 2, '#8d959b', '#9aa1a4', 'f', y, y - b, 'n', 0); x, z = w / 2, l / 2; n = 12
    for j in range(n): v = z - .4 * j; s.box((-x - 1.05, y + .24 * j, v - .4), (-x - .05, y + .24 * j + .06, v), S, M('#7d8386'), step=4)
    [s.bar((q, y + h, z), (q, y + 2.9 + h, z - .4 * n), .06 if h else .1, .06 if h else .22, S, M('#7d8386')) for q in (-x - 1.05, -x - .06) for h in (0, 1.)]; s.box((-x - 1.05, y + 2.65, -z), (-x, y + 2.75, z - .4 * n), S, M('#7d8386'), step=4)
def farm82(s, w, l, F, y, b):
    """8.21km 오른쪽 담장 안의 단층 박공집(2023-03 참고 자료). 길 쪽(n)이 옅은 미색 박공벽. 용마루 서쪽은 짙은 회색, 동쪽은 풀빛 도는 회색 지붕. 서쪽에 옅은 하늘색 덧지붕. 창과 높이는 어림"""
    x, z = w / 2 - .5, l / 2 - .4; e = y + 2.7; h = e + 1.9; C = '#d3cebb'; f = block(s, -x, x, -z, z, b, e, S, P_(C)); flank(s, -x, x, -z, z, e, 1.9, P_(C)); base(s, f, 2 * x, 2 * z, y, y - b)
    [lid(s, (0, h + .1, -z - .4), (0, h + .1, z + .4), (k * (x + .5), e - .05, z + .4), (k * (x + .5), e - .05, -z - .4), .14, c, '#4a4f52') for k, c in ((-1, '#454b4f'), (1, '#7f867c'))]
    G = out(f['n'], .03); sash(G, x * .5, x * .5 + 1.5, y + 1., y + 2.1); G = out(f['w'], .03); door(G, z, y + .05, '#8b9294'); lid(s, (-x - 2.9, y + 2.2, -1.9), (-x - 2.9, y + 2.2, 2.2), (-x, y + 2.5, 2.2), (-x, y + 2.5, -1.9), .06, '#b9cdd0', '#8f9a9c'); [post(s, -x - 2.8, v, y, y + 2.2, .07, '#8f9694') for v in (-1.8, 2.1)]
def row82(s, w, l, F, y, b):
    """8.22km 담장 안쪽에 붙은 낮은 헛간 셋: 녹슨 골판, 회색, 옅은 회색 지붕. 높이와 벽은 어림"""
    x = w / 2; z = l / 2
    for a, c, h, r in ((-x, -x + 5.2, 2.3, '#85604a'), (-x + 6.4, -x + 9.6, 2.1, '#5f676b'), (-x + 9.8, x, 2.2, '#8a9294')):
        block(s, a + .15, c - .15, -z + .15, z - .15, b, y + h - .15, S, P_('#a9a69c')); lid(s, (a, y + h + .25, z), (c, y + h + .25, z), (c, y + h, -z), (a, y + h, -z), .07, r, '#5a5f61')
def lathe0(s, Q, n, c, mat=S):
    """[반지름, 높이] 를 이어 돌린 몸"""
    A = [(math.cos(math.tau * j / n), math.sin(math.tau * j / n)) for j in range(n + 1)]
    for (p, h), (q, k) in zip(Q, Q[1:]):
        for a, b in zip(A, A[1:]): s.quad([(a[0] * p, h, a[1] * p), (b[0] * p, h, b[1] * p), (b[0] * q, k, b[1] * q), (a[0] * q, k, a[1] * q)], ((a[0] + b[0]) * (k - h), 2 * (p - q) + .01, (a[1] + b[1]) * (k - h)), mat, c, flat=True)
def flame0(s, w, l, F, y, b):
    """0.155km 둥근 잔디 가운데의 흰 조형물(참고 자료 2026-10): 잿빛 돌판을 두른 원뿔대 위에서 가늘어지는 줄기, 꼭대기에서 마주 보고 오므라드는 두 꽃잎, 안쪽 가장자리는 금빛. 높이는 어림이다"""
    n = 24 if s.fine else 10; r = w / 2; W, G = M('#d3d2cc'), M('#b9822f')
    lathe0(s, [(r, b), (r, y + .12), (r * .8, y + .95)], n, P_('#8f959b'), 'concrete'); lathe0(s, [(r * .8, y + .95), (r * .56, y + 1.), (r * .36, y + 1.35), (r * .22, y + 2.), (.46, y + 2.9), (.34, y + 3.7), (.3, y + 4.2)], n, W)
    C = [(.1, 4.0), (.34, 4.45), (.74, 4.95), (1., 5.45), (1.02, 5.9), (.82, 6.25), (.5, 6.5)]; m = 6 if s.fine else 2
    for k in (-1, 1):
        for j, ((p, h), (q, g)) in enumerate(zip(C, C[1:])):
            for i in range(m):
                e = lambda i_, p_, h_, t: ((.62 * math.sin(math.pi * min(1, (h_ - 3.6) / 3.2))) * (2 * i_ / m - 1), y + h_, k * (p_ - t - .22 * (2 * i_ / m - 1) ** 2)); a, c, d, f = e(i, p, h, 0), e(i + 1, p, h, 0), e(i + 1, q, g, 0), e(i, q, g, 0); s.quad([a, c, d, f], (0, (p - q) * .8, k * (g - h)), S, W, flat=True); a, c, d, f = e(i, p, h, .1), e(i + 1, p, h, .1), e(i + 1, q, g, .1), e(i, q, g, .1); s.quad([a, c, d, f], (0, (q - p) * .8, -k * (g - h)), S, W, flat=True)
            for i in (0, m): s.bar(e(i, p, h, .05), e(i, q, g, .05), .12, .14, S, G)
def mast0(s, w, l, F, y, b):
    """0.167km 깃대. 깃발의 무늬는 넣지 않는다"""
    lathe0(s, [(w / 2, b), (w / 2, y + .1), (.5, y + .28), (.24, y + .8), (.1, y + .95)], 8, P_('#b9b8b2'), 'concrete'); lathe0(s, [(.075, y + .9), (.04, y + F), (.0, y + F + .1)], 8 if s.fine else 4, M('#c9cccb'))
    [s.quad([(x0, y + F - .1 - d0, z0), (x1, y + F - .1 - d1, z1), (x1, y + F - 1.2 - d1, z1), (x0, y + F - 1.2 - d0, z0)], (0, 0, k), S, M('#dfe3e6'), flat=True) for k in (-1, 1) for x0, x1, d0, d1, z0, z1 in ((.05, .6, 0, .25, .012 * k, .1 + .012 * k), (.6, 1.1, .25, .6, .1 + .012 * k, .012 * k))]
def tower0(s, w, l, F, y, b):
    """0.18km 기념탑(참고 자료 2026-10): 여덟모 두 단과 받침 위의 흰 돌탑. 길을 따라 보면 가운데가 넓고 둥근 구멍이 뚫렸고, 길에서 보면 곧은 판이다. 글자와 그림은 넣지 않는다. 높이는 어림이다"""
    O = lambda r: [(r * math.cos(math.tau * (j + .5) / 8), r * math.sin(math.tau * (j + .5) / 8)) for j in range(8)]; prism(s, O(w * .62), b, y + .28, '#b4b5b2', '#c2c3bf'); prism(s, O(w * .46), y + .28, y + .5, '#b4b5b2', '#c2c3bf')
    s.box((-1.3, y + .5, -1.5), (1.3, y + 1.15, 1.5), S, M('#c9c9c4'), step=3); W = M('#d2d2cd')
    [s.box((x - .28, y + .62, z - .02), (x + .28, y + 1.03, z + .02), S, M('#33363a'), flat=True) for z in (-1.5, 1.5) for x in (-.8, 0, .8)]; [s.box((x - .02, y + .62, z - .28), (x + .02, y + 1.03, z + .28), S, M('#33363a'), flat=True) for x in (-1.3, 1.3) for z in (-.95, 0, .95)]
    R = [(.95, 1.15), (.8, 1.7), (1.55, 2.55), (.92, 3.5), (.62, 4.5), (.45, 5.7), (.34, F)]; P = R + [(-x, h) for x, h in R[::-1]]; c = 2.75; T = .62; m = 40 if s.fine else 16; E = list(zip(P, P[1:] + P[:1]))
    def hit(t):
        u, v = math.cos(t), math.sin(t); best = 9
        for (x0, h0), (x1, h1) in E:
            dx, dy = x1 - x0, h1 - h0; q = u * dy - v * dx
            if abs(q) > 1e-9:
                r = (x0 * dy - (h0 - c) * dx) / q; k = (x0 * v - (h0 - c) * u) / q
                if r > .3 and -1e-6 <= k <= 1 + 1e-6: best = min(best, r)
        return best
    A = sorted({round(math.tau * j / m, 5) for j in range(m)} | {round(math.atan2(h - c, x) % math.tau, 5) for x, h in P}); A.append(A[0] + math.tau); r = .42
    for t0, t1 in zip(A, A[1:]):
        a, d = hit(t0), hit(t1); u0, v0, u1, v1 = math.cos(t0), math.sin(t0), math.cos(t1), math.sin(t1); I0, I1, X0, X1 = (r * u0, y + c + r * v0), (r * u1, y + c + r * v1), (a * u0, y + c + a * v0), (d * u1, y + c + d * v1)
        for k in (-T, T): s.quad([(*I0, k), (*I1, k), (*X1, k), (*X0, k)], (0, 0, k), S, W, flat=True)
        s.quad([(*I0, -T), (*I1, -T), (*I1, T), (*I0, T)], (-u0 - u1, -v0 - v1, 0), S, M('#aeaea9'), flat=True); s.quad([(*X0, -T), (*X1, -T), (*X1, T), (*X0, T)], (X1[1] - X0[1], X0[0] - X1[0], 0), S, W, flat=True)
def tablet0(s, w, l, F, y, b):
    """기념탑 뒤의 낮은 비: 흰 받침과 휜 날개, 가운데 검은 돌판"""
    W = M('#cfcfca'); s.box((-w / 2, b, -l / 2), (w / 2, y + .3, l / 2), S, W, step=3); s.box((-w * .3, y + .3, -.16), (w * .3, y + 1.2, .16), S, W, step=3); [s.box((-w * .24, y + .42, k - .015), (w * .24, y + 1.08, k + .015), S, M('#3a3d40'), flat=True) for k in (-.17, .17)]
    Q = [(-w * .5, .3), (-w * .3, .3), (-w * .3, 1.35), (-w * .36, F), (-w * .46, 1.1)]; [s.quad([(Q[0][0], y + .3, k), (Q[1][0], y + .3, k), (Q[2][0], y + Q[2][1], k), (Q[4][0], y + Q[4][1], k)], (0, 0, k), S, W, flat=True) for k in (-.2, .2)]; [s.quad([(p[0], y + p[1], -.2), (q[0], y + q[1], -.2), (q[0], y + q[1], .2), (p[0], y + p[1], .2)], (-1, .6, 0), S, W, flat=True) for p, q in ((Q[0], Q[4]), (Q[4], Q[2]))]
def cctv0(s, w, l, F, y, b):
    """4.24km 갈림길의 카메라 기둥(참고 자료 2026-10): 회색 기둥, 길 위로 뻗은 팔 두 줄, 카메라와 나팔. 판의 글자는 넣지 않는다. 치수는 어림이다"""
    G = M('#aab0b3'); W = M('#e4e6e4'); D = M('#2c3034'); n = 8 if s.fine else 5
    lathe0(s, [(.24, b), (.24, y + .06), (.1, y + .08), (.075, y + F), (0, y + F + .02)], n, G); s.box((-.2, y + 1.6, .08), (.2, y + 2.4, .32), S, M('#8d959b'), flat=True)
    s.bar((-1.3, y + F - .1, 0), (3.7, y + F + .15, 0), .07, .07, S, G); s.bar((-1.3, y + F - .1, 0), (-1.3, y + F - .4, 0), .05, .05, S, G)
    for x, r in ((-1.2, .1), (2.7, .12), (3.55, .13)): s.box((x - r, y + F - .42 + x * .05, -.26), (x + r, y + F - .2 + x * .05, .26), S, W, flat=True); s.box((x - r * .7, y + F - .4 + x * .05, -.28), (x + r * .7, y + F - .24 + x * .05, -.26), S, D, flat=True)
    for x in (-.8, 1.6): s.box((x - .5, y + F - .3 + x * .05, -.02), (x + .5, y + F - .08 + x * .05, .02), S, M('#d98a2c'), flat=True)
    for x, k in ((.45, 1), (.95, 1)): s.box((x - .2, y + F - 1.15, -.3), (x + .2, y + F - .8, .1), S, W, flat=True)
    s.bar((0, y + F - .95, 0), (1.1, y + F - .95, 0), .05, .05, S, G)
def slab81(s, w, l, F, y, b):
    """81.90km 길가의 납작한 콘크리트 시설(참고 자료 2024-09): 흰 콘크리트 상자와 윗면의 쇠 격자 둘. 높이는 참고 자료로 잰 어림이다"""
    s.box((-w / 2, b, -l / 2), (w / 2, y + F, l / 2), 'concrete', P_('#c9c7bf'), step=3)
    for z in (-l * .22, l * .22): s.box((-w * .22, y + F, z - .9), (w * .22, y + F + .03, z + .9), S, M('#5f676b'), flat=True)
def intake0(s, w, l, F, y, b):
    """12.02km 물가의 취수탑(참고 자료 2026-10): 네모 기둥에서 벌어진 받침, 넓은 판, 흰 기계실, 옥상의 파란 난간과 태양광 판. 폭은 참고 자료, 높이는 어림이다. 글자는 넣지 않는다"""
    C = P_('#a9a59b'); h = y + 3.3; s.box((-1.1, b, -1.1), (1.1, y + 1.2, 1.1), 'concrete', C, step=3); a = w / 2 - .5
    for x, z in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        t = lambda p, q: (x * p + z * q, x * q + z * p); q = [(*t(1.1, k), 0) for k in (-.3, .3)]
        for k in (-.3, .3): p0, p1, p2, p3 = t(1.05, k), t(1.05, k), t(a, k), t(a, k); s.quad([(p0[0], y - .6, p0[1]), (p2[0], h - .5, p2[1]), (p3[0], h, p3[1]), (p1[0], h, p1[1])], (z * k, 0, x * k), 'concrete', C, flat=True)
        p, q, u, v = t(1.05, -.3), t(1.05, .3), t(a, .3), t(a, -.3); s.quad([(p[0], y - .6, p[1]), (q[0], y - .6, q[1]), (u[0], h - .5, u[1]), (v[0], h - .5, v[1])], (x, -1, z), 'concrete', C, flat=True)
    s.box((-w / 2, h, -l / 2), (w / 2, h + .3, l / 2), 'concrete', C, step=3); m = 2.35; top = h + .3 + F
    s.box((-m, h + .3, -m), (m, top, m), S, M('#e3e4e0'), step=3); s.box((-m - .25, top, -m - .25), (m + .25, top + .22, m + .25), S, M('#cfd0cb'), step=3); s.box((-.5, h + .3, m), (.5, h + 2.4, m + .04), S, M('#8d9296'), flat=True); [s.box((x - .45, h + 1.5, -m - .03), (x + .45, h + 2.4, -m), S, M('#4a555c'), flat=True) for x in (-1.1, 1.1)]
    B = M('#3f78b5')
    for x0, z0, x1, z1 in ((-m, -m, m, -m), (m, -m, m, m), (m, m, -m, m), (-m, m, -m, -m)):
        [s.bar((x0, top + .22 + k, z0), (x1, top + .22 + k, z1), .05, .05, S, B) for k in (.6, 1.15)]; n = 5 if s.fine else 2; [s.bar((x0 + (x1 - x0) * i / n, top + .2, z0 + (z1 - z0) * i / n), (x0 + (x1 - x0) * i / n, top + 1.37, z0 + (z1 - z0) * i / n), .05, .05, S, B) for i in range(n)]
    s.bar((-w / 2 + .5, h + .3, 0), (-w / 2 + .5, h + 3., 0), .12, .12, S, M('#8d9296')); s.quad([(-w / 2 - .4, h + 2.8, -.9), (-w / 2 - .4, h + 2.8, .9), (-w / 2 + 1., h + 3.7, .9), (-w / 2 + 1., h + 3.7, -.9)], (-.6, 1, 0), S, M('#26303c'), flat=True); s.quad([(-w / 2 - .4, h + 2.76, -.9), (-w / 2 - .4, h + 2.76, .9), (-w / 2 + 1., h + 3.66, .9), (-w / 2 + 1., h + 3.66, -.9)], (.6, -1, 0), S, M('#9aa0a3'), flat=True)
ONLY = {'slab81': slab81, 'cctv0': cctv0, 'intake0': intake0, 'flame0': flame0, 'mast0': mast0, 'tower0': tower0, 'tablet0': tablet0, 'farm82': farm82, 'row82': row82, 'gym65': gym65, 'garage65': garage65, 'digest': digest, 'dome0': dome0, 'dome1': dome1, 'coil': coil, 'pool': pool, 'mall81': mall81, 'cafe81': cafe81, 'black81': black81, 'tan85': tan85, 'red85': red85, 'stack81': stack81}
