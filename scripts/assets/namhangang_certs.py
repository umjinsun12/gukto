"""남한강 인증센터 둘레(강천보 67.4km, 비내섬 97.3km, 충주탄금대 128.0km)의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 4 -P scripts/assets/namhangang_certs.py -- <public/models/namhangang-certs-buildings.glb> <OFL 고딕 글꼴.ttf>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
자리는 참고 자료(1px 12.5cm)에서 재고 높이와 색은 참고 자료(강천보 2015-08, 비내섬 2026-10, 탄금대 2015-09)에서 어림했다. 사진은 재는 데만 썼고 가게 이름과 상표는 넣지 않았다.
f- 는 바닥으로, 기준점(ORIGIN)에서 잰 게임 좌표이고 높이는 그 자리 땅에서 잰다. k- 는 물건 하나씩이며 +z 가 정면이다. 놓는 일은 src/world/namhangang-certs.ts 가 한다.
이름 끝의 0·1·2 는 가까운, 중간, 먼 모습."""
import bpy, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ipobo as I
from ipobo import G, V, UP, lin, mul, noise, sheet, write, args
WHITE, IVORY, RED, BLACK, STEEL, CON = lin('#e6e7e2'), lin('#ddd9cc'), lin('#b32a26'), lin('#25282a'), lin('#8d9396'), lin('#aeaba1')
X, Z = V((1, 0, 0)), V((0, 0, 1))
def floor(s, P, o, mat, hexa, y=.03, step=1.5, scale=1., var=.1):
    """게임 좌표 다각형 P 를 바닥으로. o 는 기준점"""
    c = mul(lin(hexa), .7 if mat != 'plaster' else .85); sheet(s, [((x - o[0]) / .99854, -(z - o[1]) / .99989) for x, z in P], mat, lambda e, n: mul(c, 1 + var * noise.noise(V((e * .35, n * .35, 2.)))), y, step, 0., scale)
def band(P, w0, w1):
    """줄 P 의 왼쪽 w0 에서 오른쪽 w1 까지(진행 방향 기준)의 띠"""
    L, R = [], []
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]); n = (-(b[1] - a[1]) / d, (b[0] - a[0]) / d)
        L.append((p[0] + n[0] * w0, p[1] + n[1] * w0)); R.append((p[0] + n[0] * w1, p[1] + n[1] * w1))
    return L + R[::-1]

# ---- 바닥 -------------------------------------------------------------------------------------------------------
GANG, BINAE, TAN = (32750.4, 28947.9), (44086., 47464.), (52376., 60894.)
def gang_floor(s):
    """자전거길과 둑길 사이의 넓은 아스팔트. 자전거길 쪽은 게임이 까는 포장 밑으로 조금 들어간다"""
    floor(s, [(32727, 28950.8), (32739, 28951), (32749.5, 28951.9), (32758.2, 28954.9), (32767.5, 28958.4), (32771, 28961.4), (32768, 28952), (32764.6, 28940.5), (32762.83, 28931.36), (32761.9, 28932.66), (32760.93, 28933.87), (32760.05, 28934.96), (32759.4, 28936.02), (32758.61, 28937.38), (32757.45, 28938.86), (32756.44, 28939.98), (32755.23, 28941.15), (32754.12, 28942.16), (32753.22, 28943.09), (32752.26, 28944.24), (32751.05, 28945.5), (32749.96, 28946.53), (32748.28, 28947.75), (32746.96, 28948.46), (32745.24, 28949.22), (32743.81, 28949.68), (32742.11, 28950.15), (32740.63, 28950.43), (32738.82, 28950.69), (32737.29, 28950.73), (32735.75, 28950.76), (32734.24, 28950.77), (32732.96, 28950.79), (32731.54, 28950.98), (32729.79, 28951.19), (32728.09, 28951.06)], GANG, 'concrete', '#86736f', .04, 1.5)
    # 둑길로 곧게 이어지는 자전거길의 흰 테두리와 가운뎃줄
    floor(s, [(32759.32, 28917.31), (32759.58, 28918.19), (32759.89, 28918.89), (32760.33, 28919.79), (32760.76, 28920.69), (32761.13, 28921.37), (32761.66, 28922.16), (32762.21, 28922.99), (32762.77, 28923.82), (32763.43, 28925.51), (32763.59, 28926.5), (32763.75, 28927.49), (32763.24, 28929.79), (32762.66, 28930.63)] + [(32762.3, 28936.5), (32763.4, 28940.5), (32767.4, 28951), (32770, 28959), (32773.9, 28969), (32778.4, 28969), (32774.8, 28957), (32771.7, 28945), (32768.8, 28936.3), (32764.9, 28926.5), (32763.3, 28921.5)], GANG, 'concrete', '#86736f', .16, 1.5)
    for P, h in (([(32763.1, 28936.8), (32764.1, 28939.6), (32769.3, 28955.8), (32774.2, 28968.8)], '#d9dad4'), ([(32764.1, 28931.2), (32766.1, 28937.5), (32769.9, 28948.6), (32773.4, 28959.4), (32777, 28968.8)], '#d9dad4'), ([(32764.3, 28936.6), (32765.6, 28940.6), (32771.8, 28959), (32775.6, 28968.8)], '#b9a57a')): floor(s, band(P, -.06, .06), GANG, 'plaster', h, .175, 1.5, 1., 0)
    # 둑길은 다리 밑을 지나 마을길까지 같은 포장이다
    mid = [(32771.4, 28957.5), (32775.3, 28968.5), (32779.4, 28983), (32783.2, 28996), (32791.7, 29013.6), (32803.1, 29028.5), (32816.2, 29041), (32826.1, 29053.4), (32832, 29066), (32835.6, 29075)]
    floor(s, band(mid, -3.1, 2.1), GANG, 'concrete', '#86736f', .16, 1.5)
    for w, h in ((-1.35, '#d9dad4'), (1.35, '#d9dad4'), (0, '#b9a57a')): floor(s, band(mid[1:], w - .06, w + .06), GANG, 'plaster', h, .175, 1.5, 1., 0)
LOT = (32630, 28931)
def lot_floor(s):
    """한강문화관 쪽에서 내려오는 찻길과 옆 주차장. 자전거길과 만나는 자리의 풀 틈을 메운다"""
    floor(s, [(32624.9, 28913.4), (32632.6, 28911.2), (32635.6, 28919.2), (32638.6, 28928.3), (32640.6, 28933.6), (32641.6, 28938), (32643, 28941.2), (32639.4, 28943.4), (32640.4, 28945.2), (32642.4, 28948.2), (32631, 28944.8), (32624.9, 28944.4), (32612.3, 28920.3), (32616.9, 28915.7), (32623.7, 28915.7)], LOT, 'concrete', '#616365', .17, 1.5)
    floor(s, [(32632.6, 28915.5), (32636, 28923.6), (32639, 28932), (32640.9, 28937.2), (32641.2, 28936), (32641.2, 28932), (32640.8, 28928), (32638.6, 28922), (32635.5, 28914)], LOT, 'concrete', '#86736f', .25, 1.5)
    line = lambda P, w=.06: floor(s, band(P, -w, w), LOT, 'plaster', '#d9dad4', .28, 1.5, 1., 0)
    line([(32627, 28920.3), (32630.6, 28928.3), (32634.8, 28935.6), (32637.9, 28941.6)])
    for k in range(8): t = k / 7; line([(32617.6 + 7.3 * t, 28924.6 + 19.6 * t), (32627.4 + 8.4 * t, 28920.6 + 18.6 * t)])
    a, b = [(32631.8, 28915.7), (32635, 28924), (32638, 28932.5), (32640.4, 28939.2)], [(32632.8, 28915.4), (32636, 28923.6), (32639, 28932), (32641.2, 28937.4)]; line(a); line(b)
    for k in range(1, 14): t = k / 14 * 3; j = min(2, int(t)); u = t - j; q = lambda L: (L[j][0] + (L[j + 1][0] - L[j][0]) * u, L[j][1] + (L[j + 1][1] - L[j][1]) * u); line([q(a), q(b)], .12)
def shore_floor(s):
    """강천보 다리 남서쪽: 흰 지붕 건물의 마당, 둑길 오른쪽의 좁은 흰 길, 돌 깔린 물길"""
    floor(s, [(32735, 29001), (32744, 29005), (32752, 29015), (32756, 29025), (32761, 29032.6), (32775.4, 29027.8), (32785.8, 29047.6), (32794, 29044), (32799, 29044), (32799, 29049), (32791, 29055.4), (32778, 29049), (32765, 29041.6), (32748, 29029), (32735, 29020)], QO, 'concrete', '#b5ad9c', .1, 2., 1., .14)
    floor(s, [(32797.7, 29059.7), (32804, 29052), (32811, 29050), (32819, 29053), (32825, 29059), (32827.5, 29069), (32819, 29075), (32808, 29067)], QO, 'concrete', '#c2b191', .1, 2., 1., .2)
    floor(s, band([(32807, 28983), (32811, 28999), (32818, 29017), (32823.4, 29028.5), (32833, 29039.6), (32843.7, 29050), (32855, 29059)], -.7, .7), QO, 'concrete', '#d2cfc3', .16, 1.5, 1., .06)
    floor(s, band(BROOK, -2.4, 2.4), QO, 'concrete', '#7d7a6c', .06, 1.5, 1., .3); floor(s, band(BROOK, -1.3, 1.3), QO, 'glass', '#3d4c4c', .14, 1.5, 1., .1)
def binae_floor(s):
    floor(s, [(44066.6, 47436.5), (44075, 47433.2), (44083, 47430), (44090, 47433.5), (44097.5, 47438.2), (44099, 47446), (44096.8, 47452.6), (44094.6, 47449.4), (44092.4, 47451), (44091.4, 47456.4), (44089.2, 47460.4), (44087.7, 47462.6), (44084.6, 47463.7), (44083.6, 47465.6), (44080.2, 47458.5), (44076, 47450.2), (44071.4, 47442.8)], BINAE, 'concrete', '#b9ab93', .02, 1.5, 1., .22)
    floor(s, [(44097.5, 47438.2), (44099.6, 47440.2), (44104.4, 47450.9), (44101.6, 47453.4), (44101.8, 47457.6), (44103.4, 47458.6), (44096, 47462.2), (44097.3, 47455.6), (44096.8, 47452.6), (44099, 47446)], BINAE, 'concrete', '#a9aba4', .02)
    floor(s, [(44085.4, 47468), (44088, 47467), (44092.4, 47464.8), (44096, 47462.2), (44103.4, 47458.4), (44112, 47451.6), (44120, 47445.6), (44128, 47440.4), (44135.2, 47436), (44138, 47443.6), (44130.5, 47449), (44121, 47455.5), (44108, 47463.4), (44092.6, 47472.4), (44088.6, 47475)], BINAE, 'concrete', '#c2beb1', .025, 1.8)
    floor(s, band([(44194.6, 47408.2), (44199.7, 47405.2), (44204, 47404.4), (44209, 47405), (44213.4, 47407.6), (44217.6, 47412), (44224, 47421.4), (44231, 47432), (44240, 47446)], -3.6, 3.6), BINAE, 'concrete', '#c2beb1', .025, 1.8)
    for P in ([(44101.7, 47459.4), (44104.5, 47464.4)], [(44104.5, 47464.4), (44092.9, 47471.4)], [(44087.2, 47474.6), (44089.8, 47473.2)]): floor(s, band(P, -.16, .16), BINAE, 'plaster', '#dcdcd6', .04, 1., 1., 0)
def smooth(P, k=8):
    """점들을 지나는 부드러운 줄(캣멀롬). 점 사이를 k 토막으로 나눈다"""
    Q = [tuple(2 * P[0][i] - P[1][i] for i in (0, 1)), *P, tuple(2 * P[-1][i] - P[-2][i] for i in (0, 1))]; out = []
    for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]):
        for j in range(k): t = j / k; out.append(tuple(.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3) for i in (0, 1)))
    return out + [P[-1]]
# 둑길에서 새재길로 돌아드는 붉은 길의 가(437번 왼쪽). 모퉁이는 반지름 약 3m 로 돈다
TURN = smooth([(52381.88, 60875.17), (52380.11, 60878.35), (52378.5, 60881.12), (52377.89, 60882.72), (52378.13, 60883.94), (52379.52, 60885.44), (52381.98, 60887.69), (52386.12, 60891.3), (52396.3, 60899.4), (52404.1, 60905.5)])
EDGE = [(52381.88, 60875.17), (52378.9, 60880.9), (52375.9, 60886.4), (52373.6, 60889.6), (52370.6, 60893.4), (52367.4, 60897.2), (52363.4, 60901.8)]                     # 자전거길 왼쪽 끝
def tan_floor(s):
    # 노선 끝(128,008m)의 둑길과 폭과 자리를 맞춘다: 왼끝 -1.45m, 붉은 길 1.42m, 청록 보행로 3.45m. 건널목 앞에서 붉은 길이 4m 남짓으로 넓어진다(437번)
    mid = [(52379.28, 60873.96), (52376.2, 60879.4), (52372.4, 60884.2), (52369.5, 60888.9), (52364.9, 60895), (52360.1, 60900)]; out = [(52377.44, 60873.10), (52374.2, 60878.6), (52370.7, 60883.4), (52367.8, 60888.1), (52363.5, 60893.9), (52359.1, 60899)]
    floor(s, EDGE + [(52361.8, 60903.4), (52359.6, 60901.2)] + mid[::-1], TAN, 'concrete', '#6b4e48', .024); floor(s, out + mid[::-1], TAN, 'concrete', '#427364', .024)
    for P, w, h in ((mid, .09, '#a58f79'), (out, .07, '#dfe0da'), (TURN, .045, '#cfd0ca')): floor(s, band(P, -w, w), TAN, 'plaster', h, .036, 1., 1., 0)
    floor(s, TURN[:49] + [(52378.2, 60889.2), (52375.2, 60887), (52375.4, 60884), (52380.6, 60875)], TAN, 'concrete', '#6b4e48', .023)   # 둑길에서 새재길로 돌아드는 모퉁이
    floor(s, [(52375, 60887), (52378, 60889.2), (52381, 60891.5), (52391, 60898.9), (52397, 60903.6), (52403, 60908), (52401.6, 60910.6), (52394.8, 60905.4), (52388.6, 60901), (52380.4, 60894.8), (52374.6, 60890.2), (52373.2, 60889)], TAN, 'concrete', '#1f6c5c', .026); floor(s, band([(52375.1, 60887.1), (52378, 60889.2), (52381, 60891.5), (52391, 60898.9), (52397, 60903.6), (52402.8, 60907.9)], -.16, .16), TAN, 'concrete', '#a3a39b', .032, 1., 1., .06); floor(s, [*TURN[40:], (52403, 60908), (52397, 60903.6), (52391, 60898.9), (52381, 60891.5), (52375, 60887)], TAN, 'concrete', '#6b4e48', .024)
    # 횡단보도: 청록 띠가 붉은 길을 건너는 자리. 길을 따라 선 흰 칸 넷이 두 줄(437번)
    a, b, c, d = (52375.3, 60886.9), (52374.1, 60889.3), (52372, 60885.3), (52370.8, 60887.7); at = lambda u, v: tuple((a[i] * (1 - u) + c[i] * u) * (1 - v) + (b[i] * (1 - u) + d[i] * u) * v for i in (0, 1))
    for v0, v1 in ((0, .47), (.53, 1)):
        for k in range(4): u = .06 + k * .25; floor(s, [at(u, v0), at(u + .13, v0), at(u + .13, v1), at(u, v1)], TAN, 'plaster', '#8d827d', .036, 1., 1., .35)
    curb = [(52373.6, 60889.5), (52380.4, 60894.9), (52388.6, 60901.1), (52394.8, 60905.5)]; PL = [(52373.4, 60889.8), (52380.4, 60895), (52388.6, 60901.2), (52390.6, 60903), (52387, 60905.6), (52381, 60907.4), (52376, 60906.4), (52370.6, 60905.6), (52365.6, 60903.6), (52363.6, 60901.8), (52367.4, 60897.3), (52370.7, 60893.4)]
    floor(s, PL, TAN, 'redbrick', '#d3a582', .028, 1.4, .9, .18)
    for P in (curb, EDGE[3:]): floor(s, band(P, -.12, .12), TAN, 'concrete', '#a9a9a2', .042, 1., 1., .05)
    for x, z in TREES[:5]:
        disc = lambda r: [(x + r * math.cos(k * math.tau / 18), z + r * math.sin(k * math.tau / 18)) for k in range(18)]; floor(s, disc(1.16), TAN, 'concrete', '#a5a49c', .036, 1., 1., .05); floor(s, disc(1.02), TAN, 'concrete', '#8f7650', .05, 1.)
    # 붉은 길 왼쪽의 흰 경계석
    for w0, w1, h, y in ((-.02, .24, '#a7a69e', .1),): floor(s, band(TURN, w0 - .25, w1 - .25), TAN, 'concrete', h, y, 1., 1., .05)
TREES = [(52375.2, 60892.2), (52382.4, 60897.8), (52386.4, 60900.8), (52380.6, 60903.4), (52384.6, 60904.4)]

# ---- 탄금대 -----------------------------------------------------------------------------------------------------
def shelter(s):
    """흰 휜 지붕 쉼터: 구멍 뚫린 초승달 기둥 셋이 지붕을 뚫고 올라가 끝에서 버팀대로 지붕을 잡는다. 기준점 (52373, 60898), 방위는 게임 그대로"""
    A, B, C = (1.6, -4.6), (-2.2, -.4), (-3.8, 4.8); ax, az, bx, bz, cx, cz = *A, *B, *C
    d = 2 * (ax * (bz - cz) + bx * (cz - az) + cx * (az - bz)); u = ((ax * ax + az * az) * (bz - cz) + (bx * bx + bz * bz) * (cz - az) + (cx * cx + cz * cz) * (az - bz)) / d; w = ((ax * ax + az * az) * (cx - bx) + (bx * bx + bz * bz) * (ax - cx) + (cx * cx + cz * cz) * (bx - ax)) / d
    R = math.hypot(ax - u, az - w); a0, a1 = math.atan2(az - w, ax - u), math.atan2(cz - w, cx - u); a0, a1 = a0 % math.tau, a1 % math.tau
    P = lambda t, r, y: V((u + (R + r) * math.cos(a0 + (a1 - a0) * t), y, w + (R + r) * math.sin(a0 + (a1 - a0) * t))); n = (24, 12, 6)[s.q]; roof = lambda r: 2.62 + .34 * math.sin(min(1, -r / 3.9) * math.pi * .62)      # r 은 바깥(길 쪽) 끝에서 안쪽으로
    rs = [-.0, -.7, -1.5, -2.3, -3.1, -3.9][::(1, 1, 5)[s.q]]
    for lift_, fl in ((.05, False), (0, True)):
        for g in range(3):
            t0, t1 = g / 3 + .012, (g + 1) / 3 - .012; m = max(1, n // 3); s.grid([[P(t0 + (t1 - t0) * i / m, r, roof(r) + lift_) for r in rs] for i in range(m + 1)], 'plaster', WHITE if not fl else mul(WHITE, .8), lambda i, j: (i * .4, j * .4), flip=not fl)
            if s.q < 2: s.grid([[P(t0 + (t1 - t0) * (q + .5 * f), r, roof(r) + .058) for r in rs[1:]] for q in (.12, .2) for f in (0,)], 'plaster', lin('#2f7f72'), lambda i, j: (i, j), flip=True)
    for r in (0, -3.9): s.pipe([P(k / n, r, roof(r) + .02) for k in range(n + 1)], .05, 'steel', WHITE, sides=(7, 4, 3)[s.q])
    for t in (.17, .5, .83):
        # 초승달 기둥: 바닥(길 쪽)에서 밖으로 부풀었다가 지붕 위 안쪽으로 넘어간다
        def crown(k): q = k / 14; ang = math.radians(-24 + 118 * q); return -3.35 + 3.05 * math.cos(ang), 1.32 + 2.6 * math.sin(ang), .52 * (1 - .72 * max(0, q - .35) / .65)
        F = [crown(k) for k in range(0, 15, (1, 2, 7)[s.q])]; side = (P(t + .001, 0, 0) - P(t - .001, 0, 0)).normalized()
        for sg in (1, -1):
            rows = [[P(t, r - (wd / 2) * e, max(0, y - (0 if e < 0 else .1) * e)) + side * .09 * sg for e in (-1, 1)] for r, y, wd in F]; s.grid(rows, 'plaster', IVORY, lambda i, j: (i * .3, j * .4), flip=sg < 0)
        for e in (-1, 1): s.grid([[P(t, r - (wd / 2) * e, max(0, y)) + side * .09 * q for q in (-1, 1)] for r, y, wd in F], 'plaster', mul(IVORY, .9), lambda i, j: (i * .3, j * .2), flip=e > 0)
        if s.q < 2:
            for k in range(1, 7): r, y, wd = crown(k); [s.poly([P(t, r - .02 + .085 * math.cos(q * math.tau / 10), y + .05 + .085 * math.sin(q * math.tau / 10)) + side * .096 * sg for q in range(10)], side * sg, 'steel', BLACK) for sg in (1, -1)]
        r, y, _ = crown(14); s.beam(P(t, r, y), P(t, -3.75, roof(-3.75)), .06, .06, 'steel', WHITE)
    for t0, t1 in ((.2, .47), (.53, .8)):                                                                          # 긴 나무 의자
        a, b = P(t0, -2.1, .42), P(t1, -2.1, .42); s.beam(a, b, .42, .07, 'wood', lin('#4a4038')); [s.beam(a.lerp(b, q) - UP * .42, a.lerp(b, q), .3, .07, 'steel', BLACK) for q in (.1, .9)]
def face(s, c, w, y0, y1, mat, tint, z=.0): s.poly([c + X * (-w / 2) + UP * y0 + Z * z, c + X * (w / 2) + UP * y0 + Z * z, c + X * (w / 2) + UP * y1 + Z * z, c + X * (-w / 2) + UP * y1 + Z * z], Z, mat, tint)
def lines(s, x0, x1, ys, z, hexa, h=.045):
    if s.q == 0: [face(s, V((((x0 + x1) / 2), 0, 0)), x1 - x0, y, y + h, 'plaster', lin(hexa), z) for y in ys]
def say(s, w, font, h, x, y, z, hexa, gap=.95): s.text(w, font, h, lambda a, b: V((x + a, y + b, z)), lin(hexa), 'plaster', gap=h * gap)
def guide(s, font):
    """종합안내판: 물결 모양으로 깎은 통나무 기둥 둘 사이의 흰 판"""
    for q in (-1, 1):
        N = (9, 5, 2)[s.q]; pts = [V((q * (1.03 + .035 * math.sin(k * 1.9 + q)), 2.2 * k / (N - 1), 0)) for k in range(N)]; [s.beam(a, b, .27 + .04 * math.sin(k * 2.3), .2, 'wood', lin('#4f3a2f'), up=Z) for k, (a, b) in enumerate(zip(pts, pts[1:]))]
    s.beam(V((-.9, 1.38, 0)), V((.9, 1.38, 0)), .08, 1.42, 'steel', STEEL); face(s, V(), 1.78, .7, 2.06, 'plaster', lin('#e3e6e4'), .045); face(s, V(), 1.78, 1.86, 2.06, 'plaster', lin('#2f8ec4'), .05)
    say(s, '국토종주 자전거길 종합안내', font, .1, -.28, 1.96, .055, '#f2f4f2')
    if s.q < 2:   # 강을 따라가는 길 그림 셋과 그 옆의 작은 칸들
        for j, (y, h) in enumerate(((1.58, '#4f94c8'), (1.22, '#5aa0b8'), (.88, '#6a9fcf'))):
            Q = [(-.38 + 1.18 * k / 12, y + .055 * math.sin(k * 1.05 + j * 1.7)) for k in range(13)]
            for (a, b), (c, d) in zip(Q, Q[1:]): s.poly([V((a, b - .022, .05)), V((c, d - .022, .05)), V((c, d + .022, .05)), V((a, b + .022, .05))], Z, 'plaster', lin(h)); s.poly([V((a, b - .05, .051)), V((c, d - .05, .051)), V((c, d - .034, .051)), V((a, b - .034, .051))], Z, 'plaster', lin('#c98a4a'))
            for k in (1, 4, 7, 10, 12): a, b = Q[k]; s.poly([V((a + .026 * math.cos(q * math.tau / 8), b + .026 * math.sin(q * math.tau / 8), .056)) for q in range(8)], Z, 'plaster', lin('#c0473c')); face(s, V((a, 0, 0)), .1, b + .06, b + .085, 'plaster', lin('#4c565c'), .055)
    for y in (.8, .98, 1.16, 1.34, 1.52, 1.7): face(s, V((-.64, 0, 0)), .32, y - .06, y + .07, 'plaster', lin('#c4d6de'), .05); lines(s, -.77, -.52, [y - .03, y + .02], .055, '#5d6a72', .016)
def screen(s, font):
    """하늘빛 머리의 검은 안내판: 강과 길 그림"""
    [s.beam(V((q * .84, 0, 0)), V((q * .84, 1.72, 0)), .17, .16, 'steel', BLACK) for q in (-1, 1)]; s.beam(V((-.8, 1.1, 0)), V((.8, 1.1, 0)), .1, 1.1, 'steel', BLACK); s.beam(V((-.92, 1.76, 0)), V((.92, 1.76, 0)), .17, .2, 'plaster', lin('#35b4c2')); face(s, V(), 1.5, .86, 1.64, 'plaster', lin('#cfd6e4'), .056)
    if s.q < 2: s.poly([V((x, y, .06)) for x, y in ((-.75, 1.45), (-.2, 1.2), (.3, 1.15), (.75, 1.0), (.75, 1.3), (.2, 1.42), (-.3, 1.5), (-.75, 1.62))], Z, 'plaster', lin('#5f9fd8'))
    if s.q < 2:   # 강 곁의 길과 지금 자리
        Q = [(-.75, 1.36), (-.45, 1.22), (-.1, 1.1), (.3, 1.06), (.75, .93)]; [s.poly([V((a, b - .014, .063)), V((c, d - .014, .063)), V((c, d + .014, .063)), V((a, b + .014, .063))], Z, 'plaster', lin('#d8784a')) for (a, b), (c, d) in zip(Q, Q[1:])]
        s.poly([V((-.1 + .04 * math.cos(q * math.tau / 10), 1.1 + .04 * math.sin(q * math.tau / 10), .066)) for q in range(10)], Z, 'plaster', lin('#c0342c')); [face(s, V((x, 0, 0)), w, y, y + .03, 'plaster', lin('#6d7884'), .063) for x, y, w in ((-.45, .98, .22), (.42, 1.5, .26), (.1, .92, .16), (-.5, 1.55, .2))]
        for x in (-.5, -.2, .1, .4): face(s, V((x, 0, 0)), .16, .6, .68, 'plaster', lin('#7d8487'), .056)
    say(s, '자전거길 안내', font, .08, -.5, 1.76, .102, '#eef6f6'); lines(s, -.65, .3, [.74], .056, '#8e9597', .025)
def promise(s, font):
    """파란 약속 표지판. 글은 줄로만 나타낸다"""
    s.pipe([V((0, 0, -.05)), V((0, 2.5, -.05))], .045, 'steel', STEEL, sides=(8, 5, 3)[s.q]); s.beam(V((0, .95, 0)), V((0, 2.62, 0)), 1.36, .04, 'steel', lin('#3d86c6'), up=Z); say(s, '안전한 자전거타기', font, .125, -.1, 2.44, .025, '#e6d54c'); say(s, '5가지 약속', font, .125, .22, 2.25, .025, '#e6d54c')
    if s.q == 0: [say(s, wd, font, .062, .06, y + .02, .025, '#eef3f6', .9) for y, wd in ((2.02, '안전모를 반드시 착용합니다'), (1.8, '보행자를 위해 천천히 달립니다'), (1.58, '휴대전화를 사용하지 않습니다'), (1.36, '밤에는 등을 반드시 켭니다'), (1.14, '음주 운전을 하지 않습니다'))]
    else: lines(s, -.42, .55, [2.02, 1.8, 1.58, 1.36, 1.14], .024, '#e8eef2', .05)
    if s.q == 0: [s.poly([V((-.54 + .055 * math.cos(k * math.tau / 10), y + .02 + .055 * math.sin(k * math.tau / 10), .024)) for k in range(10)], Z, 'plaster', lin('#c94a42')) for y in (2.02, 1.8, 1.58, 1.36, 1.14)]
def arrow(s, c, x, z, w, h, tint, edge):
    f = lambda o, k: [c + x * a + UP * b + z * o for a, b in ((0, -h / 2 * k), (w * .86, -h / 2 * k), (w, 0), (w * .86, h / 2 * k), (0, h / 2 * k))]
    for o, n in ((.03, z), (-.03, -z)): s.poly(f(o, 1), n, 'steel', edge); s.poly([c + x * a + UP * b + z * (o * 1.1) for a, b in ((.03, -h / 2 + .04), (w * .84, -h / 2 + .04), (w * .96, 0), (w * .84, h / 2 - .04), (.03, h / 2 - .04))], n, 'steel', tint)
def way(s, font):
    """갈래 표지: 화살 모양 파란 판 넷과 그 아래 거리 표지"""
    s.pipe([V(), V((0, 3.72, 0))], .06, 'steel', STEEL, sides=(9, 5, 3)[s.q]); BL, W = lin('#2468b8'), lin('#e8ebea'); p = V((-.72, 0, -.7)).normalized(); n = V((p.z, 0, -p.x)) * -1
    for y, c1, c2, wd in ((3.5, W, '#24569c', '한강 자전거길'), (3.02, BL, '#eef1f2', '목행 2km')):
        arrow(s, V((.05, y, .07)), X, Z, 1.85, .44, c1, W if c1 is BL else BL); say(s, wd, font, .2, .85, y, .115, c2); arrow(s, V((-.02, y, .05)), p, n, 1.7, .44, BL, W)
    s.beam(V((0, 1.12, .06)), V((0, 2.72, .06)), 1.2, .04, 'steel', W, up=Z); s.beam(V((0, 1.15, .065)), V((0, 2.69, .065)), 1.13, .045, 'steel', lin('#1f74c8'), up=Z); say(s, '종주 자전거길', font, .15, .1, 2.42, .092, '#f0f3f4'); face(s, V(), 1.1, 2.24, 2.27, 'plaster', W, .092)
    say(s, '충주댐', font, .2, .12, 2.05, .092, '#f0f3f4'); say(s, '12.6km', font, .17, .16, 1.77, .092, '#f0f3f4', .72); say(s, '팔당대교', font, .16, .12, 1.45, .092, '#ecc23e'); say(s, '131.6km', font, .14, .16, 1.26, .092, '#ecc23e', .72)
    for y, h in ((2.05, '#f0f3f4'), (1.45, '#ecc23e')):
        if s.q < 2: [s.poly([V((-.5 + a, y + b, .092)) for a, b in Q], Z, 'plaster', lin(h)) for Q in (((0, -.03), (.13, -.03), (.13, .03), (0, .03)), ((.12, -.09), (.24, 0), (.12, .09)))]
def chock(s):   # 안내판 앞의 노랑·검정 고임돌
    for k in range(5): s.beam(V((-.3 + .12 * k, .13, 0)), V((-.18 + .12 * k, .13, 0)), .24, .26, 'concrete', lin('#d8b12a' if k % 2 == 0 else '#2b2c2c'))
def cabinet(s): s.beam(V((0, .05, 0)), V((0, 1.0, 0)), .5, .4, 'steel', lin('#9b9c98'), up=Z); s.beam(V((0, 1.0, .02)), V((0, 1.75, .02)), .46, .12, 'steel', BLACK, up=Z); lines(s, -.16, .16, [1.1, 1.2, 1.3, 1.4, 1.5, 1.6], .085, '#a9aeb0', .03); face(s, V(), .3, .55, .8, 'plaster', WHITE, .205)
def lograil(s):
    """붉은 갈색 통나무 난간 한 칸(2.4m): 겹기둥에 가로대 둘. 길이 방향이 x"""
    W = lin('#93492f'); [s.beam(V((-1.2, 0, q)), V((-1.2, 1.18 if q > 0 else 1.12, q)), .13, .13, 'wood', W, round_=.02) for q in (-.1, .1)]; [s.pipe([V((-1.3, y, 0)), V((1.3, y, 0))], .055, 'wood', mul(W, 1.06), sides=(8, 5, 3)[s.q]) for y in (.45, .92)]
def cctv(s): M = lin('#b9bfc1'); s.pipe([V(), V((0, 7.2, 0))], .12, 'steel', M, sides=(9, 5, 3)[s.q], r1=.08); s.pipe([V((0, 6.3, 0)), V((-2.8, 6.35, 0))], .045, 'steel', M, sides=(6, 4, 3)[s.q]); [s.beam(V((x, 6.4, 0)), V((x, 6.75, .1)), .2, .2, 'steel', WHITE) for x in (-2.7, -2.2)]; s.beam(V((0, 1.7, .16)), V((0, 2.35, .16)), .5, .22, 'steel', lin('#c9ceca'), up=Z); face(s, V(), .62, .95, 1.4, 'plaster', lin('#4f7fae'), .14)
def pole(s): s.pipe([V((0, -.3, 0)), V((0, 8.6, 0))], .17, 'concrete', lin('#96918a'), sides=(9, 5, 3)[s.q], r1=.11); s.beam(V((-.8, 8.1, 0)), V((.8, 8.1, 0)), .09, .09, 'steel', STEEL); s.q < 2 and [s.pipe([V((x, 8.14, 0)), V((x, 8.36, 0))], .05, 'plaster', WHITE, sides=6) for x in (-.7, 0, .7)]
def kiosk(s):   # 잔디밭의 낮고 넓적한 긴 의자: 왼쪽은 콘크리트 덩어리, 오른쪽은 쇠 기둥 하나, 윗면은 얇은 쇠판
    s.beam(V((-1.0, -.1, 0)), V((-1.0, .47, 0)), .9, .24, 'concrete', lin('#a4a7a6'), up=X); s.beam(V((-1.12, .495, 0)), V((1.08, .495, 0)), .92, .05, 'steel', lin('#a9afb0')); s.beam(V((1.06, .4, 0)), V((1.06, .47, 0)), .92, .04, 'steel', lin('#6a6563'), up=X); s.beam(V((.42, -.1, 0)), V((.42, .47, 0)), .12, .12, 'steel', lin('#6a6563'), up=X)
    if s.q < 2: s.poly([V((-.78, .524, .36)), V((.5, .524, .36)), V((.5, .524, -.36)), V((-.78, .524, -.36))], UP, 'steel', lin('#767c7d'))
def seat(s): s.beam(V((-.75, .42, 0)), V((.75, .42, 0)), .42, .07, 'wood', lin('#5a4a3d')); [s.beam(V((q * .55, 0, 0)), V((q * .55, .4, 0)), .1, .36, 'concrete', lin('#4b4d4d'), up=Z) for q in (-1, 1)]
def backseat(s): seat(s); [s.beam(V((-.75, y, -.24)), V((.75, y, -.24)), .04, .11, 'wood', lin('#5a4a3d')) for y in (.66, .84)]; [s.beam(V((q * .55, .4, -.22)), V((q * .55, .9, -.26)), .05, .05, 'steel', BLACK) for q in (-1, 1)]
def gym(s):
    """운동 기구: 회색 기둥과 고리"""
    M = lin('#8a9195'); [s.pipe([V((x, 0, 0)), V((x, 2.1, 0))], .05, 'steel', M, sides=(7, 4, 3)[s.q]) for x in (-.7, .7)]; s.pipe([V((-.7, 2.05, 0)), V((.7, 2.05, 0))], .035, 'steel', M, sides=(6, 4, 3)[s.q]); s.pipe([V((0, 1.2 + .42 * math.sin(k * math.tau / 14), .12)) + X * .42 * math.cos(k * math.tau / 14) for k in range(15)], .025, 'steel', lin('#c2602f'), sides=(5, 3, 3)[s.q]); s.beam(V((-.7, 1.2, 0)), V((.7, 1.2, 0)), .06, .06, 'steel', M)
def stairs(s):
    """숲으로 오르는 돌계단. +z 가 올라오는 쪽(아래), 뒤로 오른다"""
    n = (26, 13, 5)[s.q]
    for k in range(n): h = 7.0 / n; d = 12.5 / n; s.beam(V((-1.15, (k + .5) * h - .3, -(k + .5) * d)), V((1.15, (k + .5) * h - .3, -(k + .5) * d)), d * 1.06, h + .6, 'concrete', mul(lin('#837b6e'), s.r.uniform(.85, 1.12)), up=UP)
    for q in (-1, 1): s.beam(V((q * 1.3, .0, 0)), V((q * 1.3, 6.9, -12.5)), .26, .5, 'concrete', lin('#7b766c'))
def lamp(s): s.pipe([V(), V((0, 5.2, 0))], .07, 'steel', lin('#c4c8c8'), sides=(8, 5, 3)[s.q], r1=.045); s.pipe([V((0, 5.1, 0)), V((.3, 5.25, 0)), V((1.1, 5.28, 0))], .035, 'steel', lin('#c4c8c8'), sides=(5, 4, 3)[s.q]); s.beam(V((.9, 5.25, 0)), V((1.5, 5.27, 0)), .22, .09, 'steel', lin('#d8dad8'))
def limit(s, font):
    """둥근 표지 둘과 파란 판(자전거와 보행자, 30)"""
    s.pipe([V(), V((0, 2.95, 0))], .045, 'steel', STEEL, sides=(8, 5, 3)[s.q]); O = lambda y, r, z, h: s.poly([V((r * math.cos(k * math.tau / 20), y + r * math.sin(k * math.tau / 20), z)) for k in range(20)], Z, 'plaster', lin(h))
    O(2.72, .3, .05, '#2a62ae'); O(2.12, .3, .05, '#c23a34'); O(2.12, .22, .055, '#eceeec'); say(s, '30', font, .24, 0, 2.12, .06, '#22262a', .66); face(s, V(), .56, 1.35, 1.76, 'plaster', lin('#2a62ae'), .05); lines(s, -.2, .2, [1.44, 1.54, 1.64], .055, '#e6ebee', .035); s.beam(V((0, 1.33, .03)), V((0, 1.78, .03)), .58, .03, 'steel', STEEL, up=Z)
    if s.q == 0: [s.pipe([V((x + .085 * math.cos(k * math.tau / 10), 2.66 + .085 * math.sin(k * math.tau / 10), .056)) for k in range(11)], .009, 'plaster', WHITE, sides=3) for x in (-.11, .11)]; s.pipe([V((-.11, 2.66, .056)), V((-.03, 2.78, .056)), V((.08, 2.78, .056)), V((.11, 2.66, .056))], .009, 'plaster', WHITE, sides=3)

# ---- 비내섬 -----------------------------------------------------------------------------------------------------
def totem(s):
    """높은 세로 간판. 가게 이름은 적지 않는다: 흰 테두리에 파란 판, 아래는 흰 띠"""
    s.beam(V((0, 0, 0)), V((0, 1.5, 0)), .5, .3, 'steel', lin('#b8bcbc'), up=Z); s.beam(V((0, 1.35, 0)), V((0, 5.5, 0)), .82, .34, 'steel', WHITE, up=Z); [s.beam(V((0, 1.45, .172 * q)), V((0, 5.4, .172 * q)), .62, .012, 'plaster', lin('#2f6fa6'), up=Z) for q in (-1, 1)]; [face(s, V(), .5, y, y + .08, 'plaster', lin('#dfe6ea'), .182) for y in ((1.75, 1.95, 2.15) if s.q == 0 else ())]
def cafe(s):
    """흰 단층 쉼터 건물 9.6 x 23m: 지붕 가운데는 태양 전지판, 양 끝은 초록 바닥. +z 가 마당 쪽(남서), 긴 쪽이 x"""
    W, D, H = 23., 9.6, 3.7; P = [(-W / 2, D / 2), (W / 2, D / 2), (W / 2, -D / 2), (-W / 2, -D / 2)]; WL = lin('#d9dad5'); s.slab(P, -.6, H, 'plaster', WL, top=lin('#3f8f68')); T = .24
    for a, b in zip(P, P[1:] + P[:1]): s.beam(V((a[0], H + .2, -a[1])), V((b[0], H + .2, -b[1])), T, .5, 'plaster', mul(WL, .95))
    n = 11 if s.q == 0 else 1
    for i in range(n):
        for j in range(4 if s.q == 0 else 1):
            w, d = 16.4 / n, 8.6 / (4 if s.q == 0 else 1); x, z = -7.6 + w * (i + .5), -4.3 + d * (j + .5); y = H + .75 - .08 * z; s.beam(V((x - w / 2 + .03, y, z)), V((x + w / 2 - .03, y, z)), d - .06, .05, 'steel', lin('#2b3648'), up=V((0, 1, .08)))
    if s.q == 0: [s.beam(V((x, H, z)), V((x, H + .75 - .08 * z, z)), .08, .08, 'steel', STEEL) for x in (-7.4, -3.5, .5, 4.6, 8.6) for z in (-3.8, 0, 3.8)]
    for i in range(7):                                                                                              # 앞면: 검은 틀 유리문과 세워 둔 검은 안내판
        x = -9.4 + i * 3.1; face(s, V((x, 0, 0)), 2.2, .15, 2.6, 'glass', lin('#4a5a5c'), D / 2 + .02); [s.beam(V((x + q * 1.1, .1, D / 2 + .03)), V((x + q * 1.1, 2.65, D / 2 + .03)), .08, .08, 'steel', BLACK) for q in ((-1, 0, 1) if s.q < 2 else ())]; s.q < 2 and [s.beam(V((x - 1.1, y, D / 2 + .03)), V((x + 1.1, y, D / 2 + .03)), .08, .08, 'steel', BLACK) for y in (.15, 2.05, 2.62)]
    s.beam(V((-W / 2, 2.95, D / 2 + .7)), V((W / 2, 2.95, D / 2 + .7)), 1.5, .1, 'steel', lin('#4a4d4e'), up=UP)
    [s.beam(V((x, 0, D / 2 + 1.35)), V((x, 2.95, D / 2 + 1.35)), .09, .09, 'steel', BLACK) for x in (-11.2, -5.6, 0, 5.6, 11.2)]
    if s.q < 2: [s.beam(V((x, .1, D / 2 + 1.5)), V((x, 1.55, D / 2 + 1.42)), .72, .05, 'steel', BLACK, up=Z) for x in (-8.2, -6.9, -2.6, 2.9, 4.1, 7.4)]
def annex(s): P = [(-5.6, 2.4), (5.6, 2.4), (5.6, -2.4), (-5.6, -2.4)]; s.slab(P, -.6, 3.05, 'panel', lin('#8d9190')); s.slab([(x * 1.04, z * 1.1) for x, z in P], 3.05, 3.25, 'rib', lin('#5d6468')); [face(s, V((x, 0, 0)), 1.1, .9, 2.0, 'glass', lin('#59696b'), 2.42) for x in (-3.6, -1, 2.4)]
def yieldsign(s): s.pipe([V(), V((0, 2.5, 0))], .035, 'steel', lin('#b9bdbd'), sides=(7, 4, 3)[s.q]); [s.poly([V((a * k, 2.3 + b * k, z)) for a, b in ((-.42, .24), (0, -.48), (.42, .24))], Z, 'plaster', lin(h)) for k, z, h in ((1, .04, '#b83230'), (.68, .045, '#e6e2da'))]; s.poly([V((a, 2.3 + b, .03)) for a, b in ((-.42, .24), (0, -.48), (.42, .24))], -Z, 'steel', STEEL)
def notice(s): s.pipe([V((0, 0, -.03)), V((0, 1.7, -.03))], .04, 'steel', STEEL, sides=(6, 4, 3)[s.q]); s.beam(V((0, .75, 0)), V((0, 1.95, 0)), .95, .04, 'plaster', lin('#e2e0da'), up=Z); lines(s, -.38, .38, [1.62, 1.72], .024, '#b8433c', .06); lines(s, -.36, .36, [1.3, 1.42], .024, '#59626a', .04); lines(s, -.3, .3, [.92, 1.04, 1.16], .024, '#a4544c', .04)
def islemap(s): [s.beam(V((q * .5, 0, 0)), V((q * .5, 1.1, 0)), .08, .08, 'steel', BLACK) for q in (-1, 1)]; [s.poly([V((.72 * math.copysign(abs(math.cos(k * math.tau / 20)) ** .6, math.cos(k * math.tau / 20)) * f, 1.1 + .4 * math.copysign(abs(math.sin(k * math.tau / 20)) ** .6, math.sin(k * math.tau / 20)) * f, .03 + (1 - f) * .06)) for k in range(20)], Z, 'plaster', lin(h)) for f, h in ((1, '#3f4e44'), (.88, '#d8dcd2'))]; lines(s, -.4, .4, [.95, 1.07, 1.19], .045, '#7a8f86', .05); s.beam(V((-.6, 1.1, 0)), V((.6, 1.1, 0)), .05, .6, 'steel', BLACK)
def house(s):
    """332번 앞 왼쪽의 집 20 x 14m: 어두운 갈색 지붕의 맞배가 두 겹이고, 길 쪽(+z)으로 작은 박공이 튀어나온다. 흰 벽과 흰 처마, 2층 흰 난간. x 는 남동쪽"""
    W, RF, DK = lin('#cbc8bf'), lin('#5d463e'), lin('#3f4749'); U = lambda u: u - 9.1; VV = lambda v: v - 7.7
    def gable(u0, u1, v0, v1, base, eave, ridge, o=.55, along=True, cap=True):
        """맞배지붕 덩이. along 이면 용마루가 v(길 쪽)로 간다"""
        s.slab([(U(u0), VV(v0)), (U(u1), VV(v0)), (U(u1), VV(v1)), (U(u0), VV(v1))], base, eave, 'plaster', W)
        a0, a1, b0, b1 = (u0, u1, v0, v1) if along else (v0, v1, u0, u1); pt = lambda a, b, y: V((U(a), y, VV(b))) if along else V((U(b), y, VV(a))); m = (a0 + a1) / 2; k = (ridge - eave) / ((a1 - a0) / 2); drop = k * o
        for x, sg in ((a0 - o, -1), (a1 + o, 1)):
            q = [pt(x, b0 - o, eave - drop), pt(x, b1 + o, eave - drop), pt(m, b1 + o, ridge), pt(m, b0 - o, ridge)]; n = (q[1] - q[0]).cross(q[2] - q[0]); s.poly(q, n if n.y > 0 else -n, 'giwa', RF); lo = [p - UP * .16 for p in q]; s.poly(lo, -(n if n.y > 0 else -n), 'plaster', mul(W, .7)); s.beam(q[0], q[1], .08, .26, 'plaster', WHITE); [s.beam(p, r, .1, .22, 'plaster', WHITE) for p, r in ((q[1], q[2]), (q[0], q[3]))]
        for b, sg in ((b0, -1), (b1, 1)): q = [pt(a0, b, eave), pt(a1, b, eave), pt(m, b, ridge - .12)]; n = (q[1] - q[0]).cross(q[2] - q[0]); d = pt(m, b + sg, 0) - pt(m, b, 0); s.poly(q, n if n.dot(d) > 0 else -n, 'plaster', W)
    gable(0, 7.6, 0, 13.7, -.8, 5.7, 7.5); gable(7.6, 20, .4, 13.7, -.8, 5.7, 8.3)
    gable(11.2, 14.6, 10.5, 17.4, -.8, 5.2, 6.7, .4); gable(15.6, 19.6, 10.5, 16.2, -.8, 5.2, 6.9, .4)
    s.beam(V((U(15.2), 6.6, VV(5))), V((U(15.2), 9.3, VV(5))), 1.1, 1.1, 'plaster', lin('#d5d3cc'))
    # 창: 북서쪽 긴 벽(길에서 보이는 벽)과 길 쪽 벽
    X = V((1, 0, 0))
    def pane(c, n, w, y0, y1): t = UP.cross(n); s.poly([c + n * .03 + t * a + UP * b for a, b in ((-w / 2, y0), (w / 2, y0), (w / 2, y1), (-w / 2, y1))], n, 'glass', DK); s.q < 2 and [s.beam(c + n * .05 + t * a + UP * y0, c + n * .05 + t * a + UP * y1, .07, .05, 'plaster', WHITE, up=n) for a in (-w / 2, 0, w / 2)]
    for v, w in ((2.2, 2.4), (5.6, 2.2), (9.2, 2.8), (12.2, 1.6)): pane(V((U(0), 0, VV(v))), -X, w, 3.7, 5.2); pane(V((U(0), 0, VV(v))), -X, w * .8, .9, 2.2)
    for u, v, w in ((2.2, 13.7, 2.4), (5.6, 13.7, 2.2), (9.4, 13.7, 2.), (12.9, 17.4, 1.9), (17.6, 16.2, 2.2)): pane(V((U(u), 0, VV(v))), Z, w, 3.6, 5.); pane(V((U(u), 0, VV(v))), Z, w, .5, 2.3)
    # 2층 마루와 흰 난간
    s.slab([(U(-1.3), VV(4)), (U(0), VV(4)), (U(0), VV(13.7)), (U(9.6), VV(13.7)), (U(9.6), VV(15)), (U(-1.3), VV(15))], 2.7, 2.9, 'plaster', W)
    if s.q < 2:
        L = [(U(-1.25), VV(4)), (U(-1.25), VV(14.95)), (U(9.6), VV(14.95))]
        for (a, b), (c, d) in zip(L, L[1:]):
            [s.beam(V((a, y, b)), V((c, y, d)), .05, .06, 'steel', WHITE) for y in (3.2, 3.9)]; m = max(1, int(math.hypot(c - a, d - b) / (.35 if s.q == 0 else 1.)))
            for k in range(m + 1): t = k / m; s.beam(V((a + (c - a) * t, 2.9, b + (d - b) * t)), V((a + (c - a) * t, 3.9, b + (d - b) * t)), .04, .04, 'steel', WHITE, caps=False)
    [s.beam(V((U(-1.15), -.8, VV(v))), V((U(-1.15), 2.7, VV(v))), .16, .16, 'plaster', W) for v in (4.3, 9.4, 14.7)]
    # 북서쪽 1층의 파란 차양
    s.beam(V((U(-1.9), 2.5, VV(-.2))), V((U(-1.9), 2.5, VV(12.8))), 3., .07, 'rib', lin('#3f8fc0'), up=V((-.14, 1, 0))); [s.beam(V((U(-3.2), -.6, VV(v))), V((U(-3.2), 2.3, VV(v))), .09, .09, 'steel', STEEL) for v in (0, 4.2, 8.4, 12.6)]
def hall(L, B, H):
    """강천보 다리 남서쪽의 흰 지붕 긴 건물. 크기는 참고 자료, 벽 높이와 창은 어림. x 가 긴 쪽"""
    def f(s):
        W, RF = lin('#c9cac6'), lin('#e4e6e6'); s.slab([(-L / 2, -B / 2), (L / 2, -B / 2), (L / 2, B / 2), (-L / 2, B / 2)], -1.2, H, 'panel', W); r = H + B * .11; o = .35
        for sg in (-1, 1):
            q = [V((-L / 2 - o, H - .04, sg * (B / 2 + o))), V((L / 2 + o, H - .04, sg * (B / 2 + o))), V((L / 2 + o, r, 0)), V((-L / 2 - o, r, 0))]; n = (q[1] - q[0]).cross(q[2] - q[0]); s.poly(q, n if n.y > 0 else -n, 'rib', RF); s.beam(q[0], q[1], .1, .22, 'steel', mul(RF, .8))
            q = [V((sg * L / 2, H, -B / 2)), V((sg * L / 2, H, B / 2)), V((sg * L / 2, r, 0))]; n = (q[1] - q[0]).cross(q[2] - q[0]); s.poly(q, n if n.x * sg > 0 else -n, 'panel', W)
        k = int(L / 4)
        for i in range(k):
            x = (i + .5) / k * L - L / 2
            for sg in (-1, 1):
                n = V((0, 0, sg)); t = UP.cross(n); w, y0, y1 = (2.6, 0, 2.9) if sg > 0 and i % 3 == 1 else (1.6, 1.2, 2.2); c = V((x, 0, sg * (B / 2 + .03))); s.poly([c + t * a + UP * b for a, b in ((-w / 2, y0), (w / 2, y0), (w / 2, y1), (-w / 2, y1))], n, 'glass' if y0 else 'rib', lin('#4e5a5e') if y0 else lin('#8d9698'))
    return f
at = lambda e, n, y: V((e * .99854, y, -n * .99989))
QUAY = [(32826, 28968), (32829.7, 28977), (32838, 28998.6), (32846.4, 29020.4), (32854.6, 29036.7), (32862.7, 29053), (32864.6, 29057)]; QO = (32842., 29012.); BROOK = [(32816.7, 28980), (32823.4, 28998.7), (32830.4, 29013.6), (32833.6, 29028.5), (32843.7, 29042), (32852.6, 29052.3)]
def quay(s):
    """강가의 곧은 콘크리트 호안. 높이는 해발 그대로이고 관리 수위 38m 위 1.3m 는 어림"""
    st = (2., 5., 12.)[s.q]; P = [((x - QO[0]) / .99854, -(z - QO[1]) / .99989) for x, z in QUAY]; P = [(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m) for a, b in zip(P, P[1:]) for m in [max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / st))] for k in range(m)] + P[-1:]; C = lin('#c4c0b2'); n = len(P); T = []
    for i in range(n): a, b = P[max(0, i - 1)], P[min(n - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]); T.append((-(b[1] - a[1]) / d, (b[0] - a[0]) / d))
    Q = lambda i, u, y: at(P[i][0] + T[i][0] * u, P[i][1] + T[i][1] * u, y)      # u + 는 강 쪽(북동)
    for (u0, y0), (u1, y1) in (((.3, 31.), (0, 39.3)), ((0, 39.3), (-.5, 39.3)), ((-.5, 39.3), (-.5, 39.05)), ((-.5, 39.05), (-3.2, 39.05)), ((-3.2, 39.05), (-3.4, 37.5))): s.grid([[Q(i, u0, y0), Q(i, u1, y1)] for i in range(n)], 'concrete', C if u0 != -.5 or y0 != 39.05 else lin('#a8a593'), lambda i, j: (i * st / 3, j), flip=False)
def brook(s):
    """호안 뒤의 돌 깔린 물길. 땅에 맞춰 깐 바닥 위에 놓는 큰 돌"""
    for i in range((70, 36, 14)[s.q]): r = s.r; t = r.random() * (len(BROOK) - 1.01); k = int(t); u = t - k; (x0, z0), (x1, z1) = BROOK[k], BROOK[k + 1]; d = math.hypot(x1 - x0, z1 - z0); o = r.choice((-1, 1)) * r.uniform(1.2, 2.5); x, z = x0 + (x1 - x0) * u - (z1 - z0) / d * o, z0 + (z1 - z0) * u + (x1 - x0) / d * o; h = r.uniform(.35, .7); c = at((x - QO[0]) / .99854, -(z - QO[1]) / .99989, 38.45); a = r.random() * 3; w = V((math.cos(a), 0, math.sin(a))); s.beam(c - w * h, c + w * h, h * 1.5, h, 'concrete', mul(lin('#8d8a80'), r.uniform(.75, 1.15)))
def mast(s): s.pipe([V((0, -.3, 0)), V((0, 9.4, 0))], .13, 'steel', lin('#6d7270'), sides=(9, 5, 3)[s.q], r1=.075); s.pipe([V((0, 9.2, 0)), V((.5, 9.7, 0)), V((1.7, 9.85, 0))], .045, 'steel', lin('#6d7270'), sides=(6, 4, 3)[s.q]); s.beam(V((1.6, 9.84, 0)), V((2.4, 9.88, 0)), .26, .1, 'steel', lin('#4b4f4f')); s.q == 0 and s.beam(V((0, 1.6, .13)), V((0, 2.3, .13)), .26, .16, 'steel', lin('#8a8f8d'), up=Z)
def bridge(s):
    """비내섬으로 건너는 콘크리트 다리 한 칸(10m)의 흰 난간과 몸체. 길이 방향이 x, 위가 0"""
    s.beam(V((-5, -.42, 0)), V((5, -.42, 0)), 7.8, .8, 'concrete', CON, up=UP, caps=False); s.beam(V((-5, .06, 0)), V((5, .06, 0)), 6.9, .1, 'concrete', lin('#bdb9ac'), up=UP, caps=False)
    for q in (-1, 1): s.beam(V((-5, .16, 3.65 * q)), V((5, .16, 3.65 * q)), .4, .36, 'concrete', lin('#c9c7bd'), caps=False); [s.beam(V((-5, y, 3.65 * q)), V((5, y, 3.65 * q)), .06, .07, 'steel', WHITE, caps=False) for y in (.62, .86, 1.1)]; [s.beam(V((-5 + 2.5 * i, .3, 3.65 * q)), V((-5 + 2.5 * i, 1.12, 3.65 * q)), .1, .1, 'steel', WHITE) for i in range(4)]
    s.beam(V((0, -4.5, 0)), V((0, -.8, 0)), 1., 6.4, 'concrete', mul(CON, .9), up=Z)

# ---- 강천보 -----------------------------------------------------------------------------------------------------
def pump(s):
    """공기주입기와 나무 디딤판"""
    [s.beam(V((-.75, .13, -.55 + i * .22)), V((.75, .13, -.55 + i * .22)), .2, .05, 'wood', mul(lin('#7a6656'), s.r.uniform(.88, 1.1))) for i in range(6)]; s.beam(V((-.7, .05, 0)), V((.7, .05, 0)), 1.2, .1, 'wood', lin('#4f4238')); s.beam(V((-.25, .16, -.35)), V((-.25, .62, -.45)), .42, .3, 'steel', lin('#6f7478'), up=Z); s.pipe([V((-.05, .3, -.4)), V((.25, .95, -.35)), V((.3, .5, -.2)), V((.1, .2, -.2))], .018, 'steel', BLACK, sides=4)
def roundsign(s): s.pipe([V(), V((0, 1.25, 0))], .055, 'wood', lin('#5a4a40'), sides=(8, 5, 3)[s.q]); [s.poly([V((.42 * f * math.cos(k * math.tau / 22), 1.55 + .42 * f * math.sin(k * math.tau / 22), z)) for k in range(22)], Z if z > 0 else -Z, 'plaster', lin(h)) for f, z, h in ((1, .02, '#1d3f78'), (.86, .026, '#e4e8ea'), (.8, .032, '#2b5b9c'), (1, -.02, '#5a4a40'))]; face(s, V(), .62, 1.45, 1.6, 'plaster', lin('#eceff0'), .04)

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); font = bpy.data.fonts.load(args[1]); parts = {}
    P = {'k-shelter': shelter, 'k-guide': lambda g: guide(g, font), 'k-screen': lambda g: screen(g, font), 'k-promise': lambda g: promise(g, font), 'k-way': lambda g: way(g, font), 'k-cabinet': cabinet, 'k-chock': chock, 'k-kiosk': kiosk, 'k-lograil': lograil, 'k-cctv': cctv, 'k-pole': pole, 'k-seat': seat, 'k-backseat': backseat, 'k-gym': gym, 'k-stairs': stairs, 'k-lamp': lamp, 'k-limit': lambda g: limit(g, font),
         'k-totem': totem, 'k-cafe': cafe, 'k-annex': annex, 'k-yield': yieldsign, 'k-notice': notice, 'k-islemap': islemap, 'k-house': house, 'k-bridge': bridge, 'k-pump': pump, 'k-roundsign': roundsign, 'k-hallA': hall(23.8, 7.9, 4.2), 'k-hallB': hall(20.6, 6.8, 4.), 'k-quay': quay, 'k-brook': brook, 'k-mast': mast}
    for name, fn in P.items():
        for q in (0, 1, 2): g = G(q); fn(g); parts[f'{name}_{q}'] = g.done(1.5, low=.5)
    for name, fn in (('f-gang', gang_floor), ('f-lot', lot_floor), ('f-shore', shore_floor), ('f-binae', binae_floor), ('f-tan', tan_floor)): g = G(0); fn(g); parts[name + '_0'] = g.done(1., low=.9)
    write(parts, args[0])
