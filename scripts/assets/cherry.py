"""벚나무 가로수 만들기 (Blender 5.3):
blender -b --factory-startup -t 4 -P scripts/assets/cherry.py -- <public/models/cherry.glb> <작업 폴더>
다음에 node scripts/assets/pack_glb.mjs <public/models/cherry.glb>

모양은 새재 191, 216, 219, 220, 278, 331번 자료에서 눈으로 쟀다. 줄기는 거의 검고 거칠며, 키의 2할 안팎(1.2~1.8m)에서 굵은 가지 네댓 개로 갈라져
구불거리며 넓게 벌어진다. 여름 잎은 바깥을 채워 안쪽 가지를 많이 가리고, 하늘은 가장자리에서만 조금 비친다. 줄기 굵기(키 8m 에 지름 0.5m 쯤)는 어림이다.
잎과 껍질 그림은 ara_leaves.webp 를 함께 쓴다(ara_parts.py 의 27번 칸과 껍질 띠). 높이 1"""
import os, sys
# 뼈대와 잎 카드, 내보내기는 ara_parts.py 의 것을 그대로 쓴다. 그 파일은 읽히면서 모형을 만들기 때문에 정의만 골라 읽는다
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ara_parts.py')).read()
exec(SRC[:SRC.index('# ---------------------------------------------------------------- 난간')])
def cut(a, b): i = SRC.index(a); return SRC[i:SRC.index(b, i + 1)]
exec(cut('ROWS = 9', '\ndef ginkgo') + cut('def cards(', '\ndef wood(') + '\n' + cut('def export(', '\n# 난간은 따로') + '\n' + cut('def one(', '\ndef sprig('))
from mathutils import noise

LOW = .315  # 줄기에서 벗어난 가지와 잎은 이보다 낮게 두지 않는다(키 8m 에 2.5m: 길 위로 지나갈 높이)
def high(p):
    if math.hypot(p.x, p.z) > .13: p.y = max(p.y, LOW + .012)
    return p
def crook(T, p, az, el, ln, up, n, r0, r1, bend):
    """꺾이며 뻗는 가지. 마디마다 방향이 조금씩 틀어지고 끝으로 갈수록 up 만큼 들린다"""
    r = T.r; P = [V(p)]; a, e = az, el; s = r.choice((-1, 1))
    for i in range(n): a += s * bend * r.uniform(.5, 1.3); e += up / n + r.uniform(-.5, .5) * bend; s = -s if r.random() < .75 else s; P.append(high(P[-1] + V((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))) * ln / n))
    return T.limb(P, r0, r1), a, e
def cherry(seed, forks, lean, fork, full):
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); la = r.uniform(0, TAU); T.bough = []; T.twig = []
    trunk = T.limb([V((math.cos(la) * lean * (i / 11) ** 1.5 + math.sin(i * .9 + a0) * .005, fork * i / 11, math.sin(la) * lean * (i / 11) ** 1.5 + math.cos(i * .8 + a0) * .005)) for i in range(12)], .0250, .0215)
    shade = lambda p: .30 + .52 * min(1, V((p.x, 0, p.z)).length / .5) + .55 * max(-.25, p.y - .55)
    ends = []
    for i in range(forks):
        a = a0 + i * TAU / forks + r.uniform(-.28, .28); e = (.80, 1.18, .94, 1.32, .76)[i % 5] + r.uniform(-.08, .08); th = r.uniform(.0112, .0146)
        P, a1, e1 = crook(T, trunk[-1] - UP * r.uniform(.005, .035) - V((math.cos(a), 0, math.sin(a))) * .004, a, e, .30 * r.uniform(.88, 1.12), .06, 5, th, th * .56, .20); T.bough.append(len(T.limbs) - 1); ends.append((P[-1], a1, e1, th * .56))
        # 갈래 밑동의 짧은 곁가지
        if i % 2 == 0: Q, a2, e2 = crook(T, at(P, r.uniform(.45, .7)), a + r.choice((-1, 1)) * r.uniform(.6, .9), e - .12, .24, .1, 4, th * .36, .0016, .22); T.twig.append((Q, a2))
    for p, a, e, th in ends:
        for s in (-1, 1):
            b = a + s * r.uniform(.30, .55); P, a1, e1 = crook(T, p, b, max(.32, min(1.25, e + s * r.uniform(-.3, .3))), .37 * r.uniform(.85, 1.12), -.14, 6, th * r.uniform(.60, .74), .0013, .19); T.bough.append(len(T.limbs) - 1); T.twig.append((P, a1))
    for P, a in T.twig[:]:
        for k in range(6):
            t = .18 + .80 * (k + r.uniform(.2, .8)) / 6; b = a + (1 if k % 2 else -1) * r.uniform(.5, 1.15); ln = (.27 - .09 * t) * r.uniform(.7, 1.3); o = at(P, t)
            Q, *_ = crook(T, o, b, r.uniform(.05, 1.0), ln, -.55, 3, .0024 - .0008 * t, .0006, .16)
            for h in range(2): c = b + (1 if h else -1) * r.uniform(.5, 1.1); R, *_ = crook(T, at(Q, r.uniform(.3, .75)), c, r.uniform(-.3, .7), ln * r.uniform(.4, .6), -.5, 2, .0011, .0005, .2); sprigs(T, R, full, shade)
            sprigs(T, Q, full * 2, shade)
        sprigs(T, P[-3:], 6, shade); sprigs(T, P, 7, shade)
    return one(T, .17)
def sprigs(T, Q, m, shade):
    r = T.r
    for k in range(m):
        t = min(1, .22 + .78 * (k + r.uniform(.1, .9)) / m); d = (at(Q, min(1, t + .15)) - at(Q, max(0, t - .15))).normalized(); s = 1 if k % 2 else -1; w = V((-d.z, 0, d.x))
        if at(Q, t).y < LOW + .02 and math.hypot(at(Q, t).x, at(Q, t).z) > .1: continue
        T.leaf(at(Q, t), d * .7 + w * s * r.uniform(.2, 1.1) + V((r.gauss(0, .3), r.uniform(-1.0, .15), r.gauss(0, .3))), .078 * r.uniform(.7, 1.25), 27, max(.2, min(1, shade(at(Q, t)) + r.uniform(-.1, .1))))
def bark(g, T, lod, unit=.16):
    """거친 껍질: 굵은 곳은 둘레를 울퉁불퉁하게 하고 골을 어둡게 한다"""
    boughs = set(T.bough)
    for q, (P, r0, r1) in enumerate(T.limbs):
        main, big = q == 0, q in boughs
        if (lod == 2 and not (main or big and r0 > .012)) or (lod == 1 and r0 < .0024) or r0 < .0012: continue  # 가장 가는 잔가지는 잎 그림에 함께 그려져 있다
        sides = ((11, 6, 4) if main else (7, 4, 3) if big and r0 > .009 else (5, 3, 3) if big else (3, 3, 3))[lod]; Q = P if lod == 0 or main and lod == 1 else P[::2] + ([P[-1]] if len(P) % 2 == 0 else []); x = V((1, 0, 0)); ring = []; u = 0
        if lod == 2: Q = [P[0], P[len(P) // 2], P[-1]] if big or main else Q
        for i, p in enumerate(Q):
            t = (Q[min(i + 1, len(Q) - 1)] - Q[max(0, i - 1)]).normalized(); x = (x - t * x.dot(t)).normalized(); y = t.cross(x); k = i / (len(Q) - 1); rad = r0 + (r1 - r0) * k
            if main: rad *= 1 + .42 * (1 - k) ** 6 + .05 * k ** 4      # 밑동은 뿌리로 벌어진다
            if i: u = 0 if i % 2 == 0 else min(.98, (p - Q[i - 1]).length / unit)
            row = []
            for j in range(sides + 1):
                a = (j % sides) / sides * TAU; o = x * math.cos(a) + y * math.sin(a); b = noise.noise((p + o * rad) * 46 + V((T.r0, 0, 0))) if r0 > .009 and lod < 2 else 0
                row.append(g.v(p + o * rad * (1 + (.30 if main else .32) * b) - (UP * .03 if main and i == 0 else V()), o + t * b * .5, BARK(u, j / sides), ((.42 + .38 * min(1, p.y * 7) if main else .72) * (1 + .75 * min(0, b * 1.6)) if r0 > .009 else .7, .5 * T.dk * (1 + .5 * b), .15 * p.y if main or big else .1 + .6 * k)))
            ring.append(row)
        for a, b in zip(ring, ring[1:]): g.f += [(a[j], a[j + 1], b[j + 1], b[j]) for j in range(len(a) - 1)]
for v, S in enumerate(((2101, 5, .012, .195, 5), (2111, 4, .035, .175, 7), (2127, 5, .022, .22, 5))):
    T = cherry(*S); T.r0 = v * 9.7; T.big, T.fine = False, True; tw = T.tw
    g = Geo(); bark(g, T, 0); tw = sorted(tw, key=lambda q: q[5]); tw = tw[:(9780 - 2 * len(g.f)) // 4]  # 예전 나무(9,814개)를 넘지 않게 잎 수를 맞춘다
    tw = [(*q[:5], i / len(tw), *q[6:]) for i, q in enumerate(tw)]
    for lod in range(3):
        T.tw = [(p, d, z * 1.1, *q, k, a, b) for p, d, z, *q, k, a, b in tw if k < .135] if lod == 2 else tw
        g = Geo(); bark(g, T, lod); cards(g, T, lod, .3, V((0, .5, 0)), .6, .85); g.save(f'oldcherry_{v}_{lod}')
export(out); pack(out)
