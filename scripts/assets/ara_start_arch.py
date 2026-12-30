# 서해갑문 자전거길 어귀의 START/FINISH 아치를 만든다. 2026-08 참고 자료 세 자리를 맞춰 잰 치수다(어림 오차 5cm 안팎).
#   blender -b --factory-startup -t 4 -P scripts/assets/ara_start_arch.py -- public/models/ara-start-arch.glb
#   node scripts/assets/pack_glb.mjs public/models/ara-start-arch.glb
# 게임 축으로 적는다: x 는 출발하는 사람의 오른쪽(왼쪽이 찻길), y 위, z 는 출발하는 사람을 마주 보는 쪽. 다리의 상표 글자와 그림은 넣지 않는다.
# 꼭대기 표지의 글자는 src/world/start-arch.ts 가 그린다. 바퀴·표지 자리는 그 파일과 같아야 한다.
import bpy, sys
from math import sin, cos, pi, atan2, hypot, radians

OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
RO, HO, NO, RI, HI, NI, D = 3.3, 3.55, 2.3, 2.47, 3.05, 2.6, .42   # 바깥·안쪽 선의 반폭, 높이, 둥근 정도, 두께
BAND = .13                                                          # 꼭대기에 남은 얇은 틀의 두께
SKY, DEEP, DOT, HOLE, PALE, MID, ICE, WHITE, EDGE = '#93bfdf', '#4379ab', '#86aacd', '#3f638f', '#ccdeeb', '#7eabd0', '#b3d3e8', '#e3e9ec', '#dbe6ee'
STEEL, DARK, INK = '#e9eded', '#2b2f33', '#87939d'
V, F, C = [], [], []


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def face(pts, col, n):
    """n 쪽을 보는 면"""
    a, b, c = pts[0], pts[1], pts[2]; u = [b[i] - a[i] for i in range(3)]; v = [c[i] - a[i] for i in range(3)]
    k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]
    if k < 0: pts = pts[::-1]
    b = len(V); V.extend(pts); F.append(tuple(range(b, b + len(pts)))); C.append(col)


sg = lambda v: 1 if v >= 0 else -1
outer = lambda y, e: (e * RO * max(0, 1 - (y / HO) ** NO) ** (1 / NO), y)
inner = lambda y, e: (e * RI * max(0, 1 - (y / HI) ** NI) ** (1 / NI), y)
def slab(pts, z0, z1, col, back=None, side=None):
    """앞뒤로 두께가 있는 볼록한 판"""
    face([(x, y, z1) for x, y in pts], col, (0, 0, 1)); face([(x, y, z0) for x, y in pts], back or col, (0, 0, -1))
    mx, my = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    for i, a in enumerate(pts):
        b = pts[(i + 1) % len(pts)]; face([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], side or col, ((a[0] + b[0]) / 2 - mx, (a[1] + b[1]) / 2 - my, 0))


# --- 두 다리: 비스듬한 하늘색 층 [바깥 선 높이, 안쪽 선 높이, 그 아래 색] ---
Z = D / 2
def leg(e, layers):
    a = (0, 0)
    for yo, yi, col, edge, dots in layers:
        n = max(2, round((yo - a[0]) / .14)); at = lambda k: (outer(a[0] + (yo - a[0]) * k / n, e), inner(a[1] + (yi - a[1]) * k / n, e))
        for k in range(n):
            (p, q), (r, s) = at(k), at(k + 1)
            for z in (Z, -Z): face([(*p, z), (*q, z), (*s, z), (*r, z)], col, (0, 0, z))
            face([(*p, -Z), (*r, -Z), (*r, Z), (*p, Z)], edge, (e, .3, 0)); face([(*q, -Z), (*s, -Z), (*s, Z), (*q, Z)], edge, (-e, -.3, 0))
        if dots:   # 잔구멍 뚫린 판: 가장자리를 두르고 엇갈린 구멍 줄
            (p, q), (r, s) = at(0), at(n); L = lambda u, v: tuple((p[i] * (1 - u) + q[i] * u) * (1 - v) + (r[i] * (1 - u) + s[i] * u) * v for i in (0, 1))
            H = hypot(r[0] - p[0], r[1] - p[1]); W = hypot(q[0] - p[0], q[1] - p[1]); rows, cols = int(H / .075), int(W / .085)
            for i in range(1, rows):
                for j in range(1, cols):
                    x, y = L((j + (.5 if i % 2 else 0)) / cols, i / rows)
                    if (j + .5) / cols > .97: continue
                    for z in (1, -1): face([(x + .019 * cos(t * pi / 3), y + .019 * sin(t * pi / 3), z * (Z + .003)) for t in range(6)], HOLE, (0, 0, z))
        a = (yo, yi)
    yo, yi = a; p, q = outer(yo, e), inner(yi, e); face([(*p, -Z), (*q, -Z), (*q, Z), (*p, Z)], EDGE, (-e, .2, 0))   # 끊긴 끝면
    return p, q


yEndL = HO * (1 - (1.03 / RO) ** NO) ** (1 / NO), HI * (1 - (.82 / RI) ** NI) ** (1 / NI)
yEndR = HO * (1 - (2.17 / RO) ** NO) ** (1 / NO), HI * (1 - (1.8 / RI) ** NI) ** (1 / NI)
leg(-1, [(.38, .4, SKY, SKY, 0), (.95, .93, DEEP, DEEP, 0), (1.84, 1.3, DOT, ICE, 1), (yEndL[0], yEndL[1], PALE, EDGE, 0)])
leg(1, [(.42, .36, SKY, SKY, 0), (1.03, 1.0, DEEP, DEEP, 0), (1.56, 1.26, MID, MID, 0), (1.95, 1.5, ICE, ICE, 0), (2.26, 2.0, DOT, ICE, 1), (yEndR[0], yEndR[1], WHITE, EDGE, 0)])

# --- 꼭대기: 얇은 틀 하나와 그 위에 띄운 둥근 막대 둘 ---
def ring(t, off):
    """안쪽 선에서 off 만큼 바깥. t 는 가로 자리"""
    y = HI * (1 - (abs(t) / RI) ** NI) ** (1 / NI); d = 1e-3; g = (HI * (1 - (abs(t + d) / RI) ** NI) ** (1 / NI) - y) / d; k = hypot(1, g); return (t - g / k * off, y + off / k)
N = 26; ts = [-.82 + (1.8 + .82) * i / N for i in range(N + 1)]
for a, b in zip(ts, ts[1:]):
    p, q, r, s = ring(a, 0), ring(b, 0), ring(b, BAND), ring(a, BAND)
    for z in (Z, -Z): face([(*p, z), (*q, z), (*r, z), (*s, z)], WHITE, (0, 0, z))
    face([(*p, -Z), (*q, -Z), (*q, Z), (*p, Z)], '#cfd6da', (0, -1, 0)); face([(*s, -Z), (*r, -Z), (*r, Z), (*s, Z)], WHITE, (0, 1, 0))


def rod(a, b, r, col, n=6):
    """a 에서 b 로 가는 둥근 막대"""
    d = [b[i] - a[i] for i in range(3)]; L = hypot(*d); d = [x / L for x in d]; u = (-d[1], d[0], 0) if hypot(d[0], d[1]) > .01 else (1, 0, 0); k = hypot(*u); u = [x / k for x in u]
    v = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
    for i in range(n):
        A = [2 * pi * (i + j) / n for j in (0, 1)]; o = [[u[m] * cos(t) + v[m] * sin(t) for m in range(3)] for t in A]
        face([tuple(p[m] + q[m] * r for m in range(3)) for p, q in ((a, o[0]), (b, o[0]), (b, o[1]), (a, o[1]))], col, [o[0][m] + o[1][m] for m in range(3)])


for off in (.27, .44):
    for a, b in zip(ts, ts[1:]):
        for z in (.06, -.06): rod((*ring(a, off), z), (*ring(b, off), z), .016, STEEL, 5)

# --- 자전거 두 대: 앞바퀴 자리는 둥근 표지가 가린다. 앞은 흰 판, 뒤는 검은 판 ---
def bike(cx, cy, tilt):
    co, si = cos(tilt), sin(tilt); P = lambda x, y: (cx + x * co - y * si, cy + x * si + y * co)
    for z, col, rim in ((.09, STEEL, STEEL), (-.09, DARK, '#8b9296')):
        t = .012; n = 28
        for i in range(n):   # 바퀴 테
            a, b = 2 * pi * i / n, 2 * pi * (i + 1) / n; slab([P(cos(q) * r, sin(q) * r) for q, r in ((a, .25), (b, .25), (b, .285), (a, .285))], z - t, z + t, rim)
        for i in range(16): a = 2 * pi * i / 16; c, s = cos(a), sin(a); slab([P(c * .03 - s * .004, s * .03 + c * .004), P(c * .03 + s * .004, s * .03 - c * .004), P(c * .252 + s * .004, s * .252 - c * .004), P(c * .252 - s * .004, s * .252 + c * .004)], z - .004, z + .004, rim)
        slab([P(.04 * cos(k * pi / 5), .04 * sin(k * pi / 5)) for k in range(10)], z - t * 1.5, z + t * 1.5, col)
        def limb(a, b, wa, wb):
            d = atan2(b[1] - a[1], b[0] - a[0]); q = [(a[0] + cos(d + pi / 2 + k * pi / 6) * wa, a[1] + sin(d + pi / 2 + k * pi / 6) * wa) for k in range(7)] + [(b[0] + cos(d - pi / 2 + k * pi / 6) * wb, b[1] + sin(d - pi / 2 + k * pi / 6) * wb) for k in range(7)]
            slab([P(*p) for p in q], z - t, z + t, col)
        limb((.15, .29), (.24, .4), .06, .07); limb((.24, .4), (.43, .47), .07, .055)            # 엉덩이, 굽은 등
        limb((.16, .28), (.34, .22), .055, .042); limb((.34, .22), (.03, .02), .035, .02)        # 허벅지, 종아리에서 바퀴축까지
        limb((.44, .46), (.58, .25), .026, .016); limb((.38, .45), (.5, .25), .022, .016)        # 두 팔
        limb((.45, .5), (.5, .51), .062, .055)                                                  # 머리


bike(-.3, 3.5, 0); bike(.96, 3.38, radians(-27))
for x, y in ((.21, 3.52), (1.47, 3.14)):   # 표지 자리: 흰 테를 두른 둥근 판
    slab([(x + .285 * cos(k * pi / 16), y + .285 * sin(k * pi / 16)) for k in range(32)], -.115, .115, STEEL)

# --- 글자: 앞은 START, 뒤는 FINISH. 찻길 쪽 어깨를 따라 돈다 ---
def word(txt, xs, back):
    for ch, x in zip(txt, xs):
        yo = HO * (1 - (abs(x) / RO) ** NO) ** (1 / NO); a = ring(x, 0) if abs(x) < 2.3 else inner(yo * .6, -1)
        # 띠 가운데 점과 그 자리의 기울기
        d = .02; m = lambda t: ((ring(t, 0)[0] + ring(t, .56)[0]) / 2, (ring(t, 0)[1] + ring(t, .56)[1]) / 2); p, q = m(x), m(x + d); th = atan2(q[1] - p[1], q[0] - p[0])
        cu = bpy.data.curves.new(ch, 'FONT'); cu.body = ch; cu.size = .56; cu.offset = .004; cu.resolution_u = 3; o = bpy.data.objects.new(ch, cu); me = o.to_mesh(); vs = [v.co.copy() for v in me.vertices]
        ax, bx = min(v.x for v in vs), max(v.x for v in vs); ay, by = min(v.y for v in vs), max(v.y for v in vs); cx, cy = (ax + bx) / 2, (ay + by) / 2; e = -1 if back else 1; k = .4 / (by - ay)
        for f in me.polygons:
            pts = []
            for i in f.vertices: u, w = (vs[i].x - cx) * e * k, (vs[i].y - cy) * k; pts.append((p[0] + u * cos(th) - w * sin(th), p[1] + u * sin(th) + w * cos(th), e * (Z + .006)))
            face(pts, INK, (0, 0, e))


word('START', (-2.07, -1.85, -1.58, -1.27, -.95), False)
word('FINISH', (-.93, -1.12, -1.36, -1.6, -1.8, -1.98), True)

m = bpy.data.meshes.new('start_arch'); m.from_pydata([(x, -z, y) for x, y, z in V], [], F); m.update()
a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); cols = [c for f, c in zip(F, C) for _ in f]; a.data.foreach_set('color', [x for c in cols for x in lin(c)]); m.color_attributes.active_color = a
o = bpy.data.objects.new('start_arch', m); bpy.context.scene.collection.objects.link(o)
print('TRIS', sum(len(f) - 2 for f in F))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_normals=True, export_texcoords=False, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
