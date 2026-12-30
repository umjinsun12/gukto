"""북한강 48~70.8km 에서 한 곳에만 쓰는 모형. 표(bukhangang-y48.txt 따위)의 X 줄 벽 칸이 함수 이름이다."""
import math
from buildings_namhangang_yangpyeong import S, M, P_
def honor(s, w, l, h, y, base):
    """70.36km 왼쪽 마당의 흰 기념탑: 한 밑동에서 세 갈래로 솟아 바깥으로 휘는 팔. 자리와 갈래 방향은 참고 자료, 꼴은 2022년 11월 참고 자료, 높이 16m 는 어림. 글자는 없다"""
    W, D = M('#d3d4d0'), M('#b4b5b0'); s.box((-11, base, -3.2), (11, y + .5, 3.6), 'concrete', P_('#c4c1b6'), step=3); s.box((-7.5, y + .5, -2.), (7.5, y + 1.1, 2.6), 'concrete', P_('#d0cdc3'), step=3); n = 14 if s.fine else 7
    for dx, dz, R, H in ((-.98, .2, 11.5, h), (.98, .2, 11.5, h), (0., 1., 13., h * .9)):
        nx, nz = -dz, dx; Q = []
        for j in range(n + 1):
            t = j / n; a = t * math.radians(104); r = .9 + R * (1 - math.cos(a)) / (1 - math.cos(math.radians(104))); q = y + .9 + H * math.sin(min(a, 1.62)) - (max(0, a - 1.62) * 2.5); k = 1.25 - .6 * t; o = 1.05 - .5 * t
            tr, tq = math.sin(a), math.cos(a); Q.append([(dx * (r + c * o * tq) + nx * e * k, q - c * o * tr, dz * (r + c * o * tq) + nz * e * k) for c, e in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
        for j in range(n):
            a_, b_ = Q[j], Q[j + 1]; m = [sum(p[i] for p in a_ + b_) / 8 for i in range(3)]
            for i in range(4):
                p, q_, u, v = a_[i], a_[(i + 1) % 4], b_[(i + 1) % 4], b_[i]; f = [(p[g] + q_[g] + u[g] + v[g]) / 4 - m[g] for g in range(3)]; s.quad([p, q_, u, v], f, S, W if i % 2 == 0 else D, step=3)
        e = Q[-1]; s.quad(e, (dx, 0, dz), S, W, step=3)
ONLY = {'honor': honor}
