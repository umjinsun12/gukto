# 아라 자전거길의 가로등을 만든다. 치수는 참고 자료에서 쟀다(카메라 높이 1.85m, 초점거리 465px 기준).
#   blender -b --factory-startup -t 4 -P scripts/assets/ara_lamps.py -- public/models/ara-lamps.glb
# 블렌더 축은 z 가 위다. 내보내면 게임 축(y 위, x 오른쪽, z 뒤)이 되고 등은 모두 +x 를 본다.
import bpy, sys
from math import sin, cos, pi, radians, hypot
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


BROWN, SHELL, SEAM, PANEL, LED = '#613c20', '#b4b5b3', '#62625f', '#a6aa99', '#b0b3a3'
SCREW, DOME, TAG, INK, BAND = '#2e2e2e', '#30343d', '#eceeec', '#8f979c', '#8e8a84'


class Part:
    def __init__(self, name): self.name, self.v, self.f, self.c, self.s = name, [], [], [], []

    def quad(self, pts, col, smooth=False, face=None):
        # face 는 면이 볼 쪽. 도는 방향이 반대면 뒤집는다
        if face is not None:
            q = [Vector(p) for p in pts]
            if (q[1] - q[0]).cross(q[2] - q[0]).dot(Vector(face)) < 0: pts = list(pts)[::-1]
        k = len(self.v); self.v += [tuple(p) for p in pts]; self.f.append(tuple(range(k, k + len(pts)))); self.c.append(col); self.s.append(smooth)

    def loft(self, rings, col, caps=(False, False), smooth=True, close=True):
        """이웃한 단면을 잇는다. col 은 색이거나 (단면 번호, 변 번호) → 색"""
        k, n = len(self.v), len(rings[0])
        for r in rings: self.v += [tuple(p) for p in r]
        pick = col if callable(col) else lambda i, j: col
        # 면이 바깥을 보게: 어느 한 면이라도 가운데에서 멀어지는 쪽인지 본다
        R = [[Vector(p) for p in r] for r in rings]; mid = [sum(r, Vector()) / n for r in R]; out = 0
        for i in range(len(R) - 1):
            for j in range(n):
                a, b, c = R[i][j], R[i][(j + 1) % n], R[i + 1][j]; out += (b - a).cross(c - a).dot(a - mid[i])
        for i in range(len(rings) - 1):
            for j in range(n if close else n - 1):
                a, b = k + i * n + j, k + i * n + (j + 1) % n
                self.f.append((a, b, b + n, a + n) if out >= 0 else (a + n, b + n, b, a)); self.c.append(pick(i, j)); self.s.append(smooth)
        for on, i in zip(caps, (0, len(rings) - 1)):
            if on: self.quad(rings[i], pick(min(i, len(rings) - 2), 0), face=mid[i] - mid[1 if i == 0 else i - 1])

    def box(self, c, u, v, w, col):
        c, u, v, w = Vector(c), Vector(u) / 2, Vector(v) / 2, Vector(w) / 2
        for a, b, d in ((u, v, w), (v, w, u), (w, u, v)):
            for e in (1, -1):
                q = [c + d * e + a * x + b * y for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                self.quad(q, col, face=d * e)

    def rod(self, a, b, r0, r1, col, n=8, caps=True):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((0, 1, 0) if abs(d.y) < .9 else (1, 0, 0))).normalized(); w = d.cross(u)
        self.loft([[p + (u * cos(t) + w * sin(t)) * r for t in (2 * pi * k / n for k in range(n))] for p, r in ((a, r0), (b, r1))], col, (caps, caps))

    def lathe(self, prof, col, n=20, sq=0):
        """축을 도는 면. prof 는 (반지름, 높이)"""
        self.loft([[(r * cos(2 * pi * k / n), r * sin(2 * pi * k / n), z) for k in range(n)] for r, z in prof], col)

    def done(self):
        me = bpy.data.meshes.new(self.name); me.from_pydata(self.v, [], self.f)
        at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        for p, c, s in zip(me.polygons, self.c, self.s):
            p.use_smooth = s; q = lin(c)
            for l in p.loop_indices: at.data[l].color = q
        me.update(); o = bpy.data.objects.new(self.name, me); bpy.context.scene.collection.objects.link(o)
        me.validate(); me.calc_loop_triangles(); print('PART', self.name, len(me.loop_triangles))


def rrect(hx, hy, r, n=3):
    """모서리가 둥근 네모. (가로, 세로) 를 반시계로"""
    r = min(r, hx - 1e-4, hy - 1e-4); p = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for k in range(n + 1):
            t = (q + k / n) * pi / 2; p.append((sx * (hx - r) + r * cos(t), sy * (hy - r) + r * sin(t)))
    return p


# --- 갈색 기둥에 회색 관이 굽어 나와 납작한 등이 되는 가로등(지점 40, 45, 46, 56, 63, 64) ---
def brown():
    m = Part('brown'); X, Y, CUT = .0625, .105, 4.57
    m.loft([[(x, y, z) for x, y in rrect(X, Y, .05, 4)] for z in (.12, CUT)], BROWN)
    # 굽은 관: 바깥 반지름 .20, 안쪽 .165. 기둥과 같은 폭으로 나와 끝으로 갈수록 두께 5cm 로 납작해진다
    tilt, REACH, SEAMX = radians(8), 1.07 - X, .48 - X
    end = pi / 2 - tilt
    # 바깥선(등 쪽)과 안쪽선(배 쪽)을 따로 그려 잇는다
    o, i = [(-X, CUT), (-X, CUT + .012)], [(X, CUT), (X, CUT - .0)]
    oc, ic = (-X + .2, CUT + .012), (X + .165, CUT)
    N = 7
    for k in range(1, N + 1):
        t = end * k / N
        o.append((oc[0] - .2 * cos(t), oc[1] + .2 * sin(t))); i.append((ic[0] - .165 * cos(t), ic[1] + .165 * sin(t)))
    u, w = Vector((cos(tilt), sin(tilt))), Vector((-sin(tilt), cos(tilt)))
    top0, tip = Vector(o[-1]), None

    def slab(x):
        """등 쪽 선 위 x 자리의 두 점. 두께는 이음 띠 앞까지 줄어든다"""
        p = top0 + u * ((x - top0.x) / u.x); th = .054
        return p, p - w * th
    start = Vector(i[-1])
    secs = list(zip(o, i))
    for x in (SEAMX - .012,):
        a, b = slab(x); secs.append((tuple(a), tuple(b)))
    body = secs

    def ring(a, b, half, r):
        a, b = Vector(a), Vector(b); c, d = (a + b) / 2, (a - b); h = d.length / 2; d.normalize()
        return [((c + d * y).x, x, (c + d * y).y) for x, y in rrect(half, h, min(r, h * .8), 3)]
    rings = [ring(a, b, Y, .05 - .024 * min(1, k / (len(body) - 1))) for k, (a, b) in enumerate(body)]
    n = len(rings[0])
    m.loft(rings, SHELL)
    # 검은 이음 띠는 살짝 들어가 있다
    a, b = slab(SEAMX - .012); a2, b2 = slab(SEAMX + .01)
    inset = lambda a, b: (a - w * .004, b + w * .004)
    m.loft([ring(*inset(a, b), Y - .004, .022), ring(*inset(a2, b2), Y - .004, .022)], SEAM)
    a3, b3 = slab(REACH - .012); a4, b4 = slab(REACH)
    m.loft([ring(a2, b2, Y, .024), ring(a3, b3, Y, .024), ring(a4 - w * .008, b4 + w * .008, Y - .01, .02)], SHELL, (True, True))
    # 아랫면의 발광부: 테두리 안쪽 어두운 유리와 등 알갱이 두 줄
    def under(x, y, lift=.0): p = slab(x)[1] - w * lift; return (p.x, y, p.y)
    x0, x1, hy = SEAMX + .03, REACH - .03, Y - .02
    m.quad([under(x0, hy, .002), under(x1, hy, .002), under(x1, -hy, .002), under(x0, -hy, .002)], PANEL, face=(0, 0, -1))
    for y in (-.045, 0, .045):
        for k in range(6):
            c = x0 + (x1 - x0) * (k + .5) / 6; m.quad([under(c - .02, y + .011, .0035), under(c + .02, y + .011, .0035), under(c + .02, y - .011, .0035), under(c - .02, y - .011, .0035)], LED, face=(0, 0, -1))
    # 양옆 나사 둘
    for x, z in ((-X + .155, 4.712), (-X + .07, 4.622)):
        for e in (1, -1):
            m.quad([(x + .014 * cos(t) * -e, e * (Y + .002), z + .014 * sin(t)) for t in (2 * pi * k / 8 for k in range(8))], SCREW, face=(0, e, 0))
    # 길 쪽 면의 관리표와 묶은 띠, 아래 작은 이름표
    m.box((X + .004, 0, 1.99), (.006, 0, 0), (0, .11, 0), (0, 0, .15), TAG)
    for z, l in ((2.035, .07), (2.0, .08), (1.965, .08), (1.94, .05)): m.quad([(X + .008, -l / 2, z - .004), (X + .008, l / 2, z - .004), (X + .008, l / 2, z + .004), (X + .008, -l / 2, z + .004)], INK, face=(1, 0, 0))
    m.loft([[(x, y, z) for x, y in rrect(X + .002, Y + .002, .05, 4)] for z in (1.981, 1.995)], BAND)
    m.box((X + .002, 0, .63), (.005, 0, 0), (0, .09, 0), (0, 0, .03), TAG)
    # 낮고 둥근 검은 돔. 땅이 조금 낮아도 뜨지 않게 아래로 더 내린다
    m.lathe([(.19, -.25), (.19, .0), (.187, .045), (.177, .09), (.16, .135), (.138, .172), (.131, .182), (.128, .2), (.118, .204), (.08, .2)], DOME, 24)
    m.done()


# --- 찻길 회색 외팔 가로등(지점 4~9, 14, 15, 48~54, 65~69) ---
# 아래 5분의 1은 굵고 위로 가늘어지는 둥근 기둥, 곧게 조금 들린 두 줄 팔, 그 끝에 이어지는 납작하고 갸름한 등
def road():
    m = Part('road'); G, D, H, HEAD = '#a3a9ab', '#878d8f', 8.6, '#8e9597'
    m.lathe([(.112, -.25), (.106, 1.78), (.103, 1.84), (.092, 1.9), (.056, H), (.05, H + .05), (.02, H + .075), (.004, H + .08)], G, 14)
    m.lathe([(.19, -.25), (.19, .02), (.185, .035), (.118, .04)], D, 14)
    m.box((.112, 0, .8), (.014, 0, 0), (0, .11, 0), (0, 0, .36), D)
    for z in (3.35, 4.1): m.lathe([(.08, z), (.091, z + .004), (.091, z + .046), (.08, z + .05)], D, 14)
    t = radians(8); u, w = Vector((cos(t), 0, sin(t))), Vector((-sin(t), 0, cos(t))); a, L = Vector((0, 0, H - .1)), 2.02
    for e in (-1, 1): m.rod(a + w * .034 * e, a + u * L + w * .03 * e, .036, .032, G, 8)
    m.box(a + u * L / 2, u * L, (0, .05, 0), w * .045, G)
    prof = ((0, .05, .05), (.05, .095, .068), (.2, .14, .075), (.45, .15, .068), (.66, .13, .054), (.78, .085, .034), (.81, .035, .014))
    m.loft([[a + u * (L - .04 + x) + Vector((0, 1, 0)) * p + w * q for p, q in rrect(hy, h, h * .85, 3)] for x, hy, h in prof], HEAD, (True, True))
    m.quad([a + u * (L - .04 + x) - w * d + Vector((0, y, 0)) for x, y, d in ((.2, .075, .079), (.32, .115, .076), (.5, .115, .069), (.63, .07, .061), (.63, -.07, .061), (.5, -.115, .069), (.32, -.115, .076), (.2, -.075, .079))], '#c3c6b8', face=-w)
    m.done()


# --- 태양광 판을 인 갈색 기둥(지점 29). 판은 오른쪽(남쪽)으로 기울어 내려온다 ---
def solar():
    m = Part('solar'); P, F, H = '#48372f', '#4d4e54', 4.3
    m.loft([[(x, y, z) for x, y in rrect(.08, .08, .03, 3)] for z in (-.25, H)], P, (False, True))
    m.lathe([(.13, -.25), (.13, .015), (.08, .02)], F, 14)
    m.lathe([(.035, H), (.035, H + .1), (.05, H + .1), (.05, H + .16), (.036, H + .17), (.036, H + .24), (.05, H + .25), (.05, H + .3), (.03, H + .32), (.03, H + .47), (.075, H + .48), (.075, H + .52), (.01, H + .54)], '#a9acae', 12)
    t = radians(46); u, w = Vector((cos(t), 0, -sin(t))), Vector((sin(t), 0, cos(t))); top = Vector((-.42, 0, H + 1.5)); mid = top + u * .75
    m.box(mid, u * 1.5, (0, .72, 0), w * .012, '#eef0f4'); m.box(mid + w * .012, u * 1.44, (0, .66, 0), w * .016, '#26324a')
    for e in (1, -1): m.box(mid + Vector((0, .35 * e, 0)), u * 1.52, (0, .03, 0), w * .05, F)
    for k in (-.75, .75): m.box(mid + u * k, u * .03, (0, .72, 0), w * .05, F)
    for k in (.25, .62): m.box(mid + u * k - w * .035, u * .05, (0, .66, 0), w * .05, F)
    a, b = Vector((.05, 0, H - .16)), mid + u * .56 - w * .05; d = b - a
    m.box((a + b) / 2, d, (0, .08, 0), d.cross(Vector((0, 1, 0))).normalized() * .1, F); m.done()


# --- 어린 나무 받침대. 줄기에 바짝 묶은 통나무 막대들 ---
def stakes():
    dark, pale, cord = '#5f5344', '#93897a', '#4a3f34'

    def tier(m, h, foot, r, turn, tones, n=4):
        for k in range(n):
            t = turn + 2 * pi * k / n; q = Vector((cos(t), sin(t), 0))
            # 묶은 자리 위로 조금 더 나가고, 비탈에서도 뜨지 않게 땅 아래로 더 내린다
            a = q * .058 + Vector((0, 0, h)); d = (q * foot - a); m.rod(a - d * .035, a + d * 1.14, r * .92, r, tones[k % len(tones)], 7)
        m.lathe([(.06, h - .07), (.092, h - .05), (.092, h + .02), (.06, h + .035)], cord, 9)
    m = Part('stakes_wide'); tier(m, 1.87, 2.0, .043, .55, (dark, pale)); tier(m, 1.24, 1.5, .032, .95, (dark, pale, dark)); m.done()   # 지점 48~51: 두 층
    m = Part('stakes_mid'); tier(m, 1.9, 1.6, .042, .5, (dark, pale)); m.done()   # 지점 57~64: 한 층, 조금 넓게
    m = Part('stakes_tall'); tier(m, 2.0, 1.25, .04, .5, (dark, pale, dark, dark)); m.done()   # 지점 15: 한 층


brown(); road(); solar(); stakes()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_normals=True, export_texcoords=False, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
