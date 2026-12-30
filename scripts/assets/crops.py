"""밭과 논의 작물 만들기 (Blender 5.3): 배추, 콩·고추, 푸른 벼, 익은 벼
blender -b --factory-startup -t 4 -P scripts/assets/crops.py -- <public/models/crops.glb> <작업 폴더>
순서: 이 파일 → python3 -I scripts/assets/crops_tex.py <작업 폴더> <public/tex> → node scripts/assets/pack_glb.mjs <public/models/crops.glb>

그림은 모두 여기서 그린 것이고 사진을 쓰지 않는다. 크기는 새재 참고 자료 70(배추), 219(콩), 77·202(익은 벼)를 보고 어림했다.
  배추: 포기 사이 0.4m, 줄 사이 0.6m, 높이 0.34m / 콩: 줄 사이 0.6m, 높이 0.55m / 벼: 높이 0.85m
이름은 <작물>_<변형>_<단계>. x 가 길에서 멀어지는 쪽, z 가 길 방향, y 가 위. 정점 색: R 그늘, G 색 차이, B 흔들림"""
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector as V
out, work = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(work, exist_ok=True); TAU = math.tau
COLS, ROWS = 4, 2; B = lambda p: (p[0], -p[2], p[1])


# ---------------------------------------------------------------- 잎 그림
def scene(name, w, h, size, at):
    S = bpy.data.scenes.new(name); cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = size; cam.location = at; cam.data.clip_end = 40; S.collection.objects.link(cam); S.camera = cam
    S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 24; S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100; S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; return S
def shoot(S, path): S.render.filepath = path; bpy.ops.render.render(write_still=True, scene=S.name)
def art():
    P, F, C, r, zc = [], [], [], random.Random(5), [0.]
    lin = lambda c, m=1: tuple(((max(0, min(255, v * m)) / 255) ** 2.2) for v in c)
    X = Y = 0
    def face(pts, col, z): b = len(P); P.extend((min(X + .99, max(X + .01, x)), min(Y + .99, max(Y + .004, y)), z) for x, y in pts); F.append(tuple(range(b, b + len(pts)))); C.append(col)
    def up(d=.0003): zc[0] += d; return zc[0]
    def ribbon(pts, w, col):
        """이은 띠. w(t) 는 반폭, col(t, 쪽) 은 색"""
        z = up(); n = len(pts) - 1; N = []
        for i in range(n + 1): (x0, y0), (x1, y1) = pts[max(0, i - 1)], pts[min(n, i + 1)]; L = math.hypot(x1 - x0, y1 - y0) or 1; N.append((-(y1 - y0) / L, (x1 - x0) / L))
        for i in range(n):
            for s in (-1, 1): a, b = w(i / n) * s, w((i + 1) / n) * s; p, q = pts[i], pts[i + 1]; face([p, (p[0] + N[i][0] * a, p[1] + N[i][1] * a), (q[0] + N[i + 1][0] * b, q[1] + N[i + 1][1] * b), q], col((i + .5) / n, s), z)
    def arc(x, y, a, l, bend, n=10):
        o = [(x, y)]
        for i in range(n): a += bend / n; x += math.cos(a) * l / n; y += math.sin(a) * l / n; o.append((x, y))
        return o
    def oval(x, y, a, l, w, col, m):
        ca, sa = math.cos(a), math.sin(a); R = lambda u, v: (x + ca * u - sa * v, y + sa * u + ca * v); z = up(); prof = [(0, 0), (.1, .26), (.26, .46), (.44, .5), (.64, .42), (.84, .2), (1, 0)]
        for s in (-1, 1):
            for (u0, v0), (u1, v1) in zip(prof, prof[1:]): face([R(u0 * l, 0), R(u0 * l, s * v0 * w * l), R(u1 * l, s * v1 * w * l), R(u1 * l, 0)], lin(col, m * (1.1 if s > 0 else .84)), z)
        face([R(0, -.012 * l), R(0, .012 * l), R(.92 * l, .002 * l), R(.92 * l, -.002 * l)], lin([v * 1.15 + 14 for v in col], m), up(.0001))
    def cabbage(k):
        """배춧잎 한 장. 밑동이 희고 굵은 잎맥에서 옆맥이 갈라지고, 가장자리가 주름져 물결친다"""
        r.seed(70 + k); cx, y0, H, W = X + .5, Y + .012, .965, .46 + .02 * k; ph = [r.uniform(0, 6) for _ in range(6)]
        half = lambda t: W * ((.20 + .80 * math.sin(math.pi / 2 * t / .60) ** 1.25) if t < .60 else math.sqrt(max(0, 1 - ((t - .60) / .40) ** 2.4)))
        edge = lambda t, s: half(t) * (1 + .055 * math.sin(t * 31 + ph[0] + s) + .035 * math.sin(t * 57 + ph[1] * s))
        n, m = 150, 40; tip = lambda u: 1
        def tone(t, u):
            a = abs(u); vein = 0
            for j in range(9):
                t0 = .10 + j * .092; d = abs(t - (t0 + a * (.20 - .010 * j))); vein = max(vein, max(0, 1 - d / (.011 * (1 - .6 * a))) * (1 - .55 * a))
            rib = max(0, 1 - a / max(.02, .16 * (1 - t) ** 1.2 + .012)); puck = math.sin(t * 46 + ph[2] + 5 * a + (u > 0) * 2) * math.sin(a * 24 + ph[3] + t * 9)
            l = 1 + .13 * puck + .07 * math.sin(t * 90 + a * 50) * a - .16 * max(0, .25 - t) + (.10 if u > 0 else -.05); g = np.array((74, 128, 34)) * l * (.90 + .22 * a); g = g + (np.array((150, 186, 92)) - g) * min(1, .62 * vein); return g + (np.array((214, 226, 178)) - g) * min(1, rib ** .7 * (.95 - .5 * t))
        z = up()
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            for j in range(-m, m):
                u0, u1 = j / m, (j + 1) / m; q = lambda t, u: (cx + u * edge(t, 1 if u > 0 else -1), y0 + t * H * tip(u)); face([q(t0, u0), q(t0, u1), q(t1, u1), q(t1, u0)], lin(tone((t0 + t1) / 2, (u0 + u1) / 2)), z)
    def soy(k):
        """콩잎 세 장씩 달린 가지 끝을 겹친 것. 안쪽은 어둡고 바깥쪽 잎은 볕을 받아 희끗하다"""
        r.seed(219 + k); Q = []
        for i in range(48): d = .40 * r.random() ** .55; b = r.uniform(0, TAU); Q.append((X + .5 + math.cos(b) * d, Y + .5 + math.sin(b) * d, b))
        for i, (x, y, b) in enumerate(Q):
            f = i / len(Q); a = b + r.uniform(-1.1, 1.1); v = r.random(); col = (58 + 34 * v, 92 + 34 * v, 40 + 22 * v); m = .50 + .60 * f
            if r.random() < .16: col, m = (118, 146, 96), m * 1.05
            ribbon(arc(x - math.cos(a) * .10, y - math.sin(a) * .10, a, .10, 0, 3), lambda t: .003, lambda t, s: lin((104, 128, 62), m))
            for e, l in ((-1.15, .85), (1.15, .85), (0, 1.0)): oval(x, y, a + e + r.uniform(-.2, .2), .125 * l * r.uniform(.9, 1.12), r.uniform(.60, .74), col, m * r.uniform(.88, 1.1))
    def rice(k, ripe):
        """벼 포기: 밑에서 모여 나와 위에서 휘는 좁은 잎. 익은 벼는 이삭이 고개를 숙인다"""
        r.seed(77 + k); leaf = ((132, 138, 24), (190, 176, 40)) if ripe else ((58, 98, 28), (104, 144, 44))
        def ear(p, a, side, m):
            s = arc(*p, a, r.uniform(.20, .30), side * r.uniform(1.5, 2.6), 11); ribbon(s, lambda t: .0022, lambda t, e: lin((170, 160, 52), m)); g = (206, 178, 52) if ripe else (150, 172, 70)
            for i in range(2, 12):
                (x0, y0), (x1, y1) = s[i - 1], s[i]; d = math.atan2(y1 - y0, x1 - x0)
                for e in (-1, 1, -1): v = r.uniform(.82, 1.16); oval(x1, y1, d + e * r.uniform(.15, .5), .026, .40, [c * v for c in g], m)
        for i in range(84):
            f = i / 84; x = X + .5 + r.gauss(0, .13); x = min(X + .82, max(X + .18, x)); a = math.pi / 2 - (x - X - .5) * 1.0 + r.gauss(0, .10); l = r.uniform(.60, .96); sd = 1 if (r.random() < .5 + (X + .5 - x) * -1.2) else -1; b = -sd * r.uniform(.10, .95); v = r.random(); m0 = .52 + .56 * f
            col = [p + (q - p) * v for p, q in zip(*leaf)]; s = arc(x, Y + .006, a, l, b, 12); wd = r.uniform(.0052, .0088)
            ribbon(s, lambda t: wd * min(1, 1.25 - t * .3) * (1 - max(0, t - .55) / .45 * .96), lambda t, e: lin(col, m0 * (.48 + .62 * min(1, t * 1.5)) * (1.08 if e > 0 else .90)))
            if i > 8 and i % (4 if ripe else 9) == 1: j = 7 + i % 3; ear(s[j], math.atan2(s[j][1] - s[j - 1][1], s[j][0] - s[j - 1][0]), -1 if b < 0 else 1, .74 + .36 * f)
    for i, f in enumerate([lambda: cabbage(0), lambda: cabbage(1), lambda: soy(0), lambda: soy(1), lambda: rice(0, False), lambda: rice(1, False), lambda: rice(2, True), lambda: rice(3, True)]): X, Y = i % COLS, ROWS - 1 - i // COLS; f()
    m = bpy.data.meshes.new('art'); m.from_pydata(P, [], F); a = m.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', [x for f, c in zip(m.polygons, C) for _ in f.loop_indices for x in (*c, 1)])
    S = scene('art', COLS * 512, ROWS * 512, COLS, (COLS / 2, ROWS / 2, zc[0] + 1)); o = bpy.data.objects.new('art', m); S.collection.objects.link(o); m.materials.append(glow('art')); shoot(S, f'{work}/crops.png')
def glow(name, img=None):
    """빛을 받지 않고 색만 내는 재질. img 를 주면 그림에 정점 그늘을 곱하고 빈 곳을 비운다"""
    t = bpy.data.materials.new(name); t.use_nodes = True; n = t.node_tree.nodes; k = t.node_tree.links; n.clear(); e, q, c = n.new('ShaderNodeEmission'), n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeVertexColor'); c.layer_name = 'c'
    if not img: k.new(c.outputs[0], e.inputs[0]); k.new(e.outputs[0], q.inputs[0]); return t
    i, s, x, h, mx, g = n.new('ShaderNodeTexImage'), n.new('ShaderNodeSeparateColor'), n.new('ShaderNodeVectorMath'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeMath'); i.image = img; x.operation = 'SCALE'; g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .45
    k.new(c.outputs[0], s.inputs[0]); k.new(i.outputs[0], x.inputs[0]); k.new(s.outputs[0], x.inputs['Scale']); k.new(x.outputs[0], e.inputs[0]); k.new(i.outputs[1], g.inputs[0]); k.new(g.outputs[0], mx.inputs[0]); k.new(h.outputs[0], mx.inputs[1]); k.new(e.outputs[0], mx.inputs[2]); k.new(mx.outputs[0], q.inputs[0]); return t


# ---------------------------------------------------------------- 모형
class Geo:
    def __init__(s): s.p, s.n, s.t, s.c, s.f = [], [], [], [], []
    def v(s, p, n, uv, c): s.p.append(V(p)); s.n.append(V(n).normalized()); s.t.append(uv); s.c.append(c); return len(s.p) - 1
    def mesh(s, name, at=(0, 0)):
        m = bpy.data.meshes.new(name); m.from_pydata([B(p + V((at[0], 0, at[1]))) for p in s.p], [], s.f); m.update(); u = m.uv_layers.new(name='uv')
        for l in m.loops: u.data[l.index].uv = s.t[l.vertex_index]
        a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [x for c in s.c for x in (*c, 1)]); m.color_attributes.active_color = a
        for q in m.polygons: q.use_smooth = True
        m.normals_split_custom_set_from_vertices([B(n) for n in s.n]); return m
CELL = lambda c, u, v: ((c % COLS + .006 + .988 * u) / COLS, (ROWS - 1 - c // COLS + .006 + .988 * v) / ROWS)
def leafy(g, r, x, z, az, el, bend, l, w, cell, dark, seg, wide):
    """밑동에서 휘어 나온 잎 한 장. seg 는 길이 칸, wide 는 폭 칸"""
    hue = r.random(); d, side = V((math.cos(az), 0, math.sin(az))), V((-math.sin(az), 0, math.cos(az))); p = V((x, .02, z)) + d * .02; b = len(g.p); tw = r.uniform(-.25, .25)
    for i in range(seg + 1):
        t = i / seg; e = el - bend * t; a = d * math.cos(e) + V((0, 1, 0)) * math.sin(e); n = V((0, 1, 0)) * math.cos(e) - d * math.sin(e)
        for j in range(wide + 1):
            u = j / wide * 2 - 1; q = p + side * (u * w * .5) + n * (abs(u) * w * .16 + u * tw * w * t * .5) + (n * (.022 * math.sin(j * 2.3 + i * 2.9 + hue * 9)) if seg > 2 else V()); y = q.y / .34
            g.v(q, (V((0, 1, 0)) * .9 + n * .7 - side * u * .35), CELL(cell, j / wide, t), (dark + (1 - dark) * min(1, max(0, y)) ** .8, hue, .3 * t))
        p = p + a * (l / seg)
    for i in range(seg):
        for j in range(wide): a = b + i * (wide + 1) + j; g.f += [(a, a + 1, a + wide + 2, a + wide + 1)]
def cabbage(seed, lod):
    g, r = Geo(), random.Random(seed)
    for k in range(6):
        z = (k - 2.5) * .4 + r.uniform(-.035, .035); x = r.uniform(-.03, .03); m = r.uniform(.88, 1.12); a0 = r.uniform(0, TAU)
        for ring, n, l, w, el, bend, dk in (((0, 6, .275, .215, .80, .75, .10), (1, 4, .265, .19, 1.15, .75, .38), (2, 2, .20, .15, 1.40, .6, .70)) if lod == 0 else ((0, 4, .285, .25, .78, .7, .12), (1, 2, .28, .24, 1.15, .8, .50)) if lod == 1 else ((0, 2, .31, .33, .68, .5, .42),)):
            for i in range(n): leafy(g, r, x, z, a0 + ring * .7 + i * TAU / n + r.uniform(-.25, .25), el + r.uniform(-.12, .12), bend, l * m * r.uniform(.9, 1.1), w * m, r.randrange(2), dk, (4, 2, 1)[lod], (2, 2, 1)[lod])
    return g
def card(g, c, u, v, w, h, n, cell, ao, hue, sway):
    b = len(g.p)
    for s, t in ((-.5, 0), (.5, 0), (.5, 1), (-.5, 1)): p = V(c) + u * (s * w) + v * (t * h); g.v(p, n(p), CELL(cell, s + .5, t), (ao(p.y), hue, sway * t))
    g.f.append((b, b + 1, b + 2, b + 3))
def soy(seed, lod):
    g, r = Geo(), random.Random(seed); N, size = ((170, .27), (62, .40), (19, .68))[lod]
    for i in range(N):
        row = (-.3, .3)[i % 2]; z = ((i * .618034) % 1 - .5) * 2.4; q = math.pi * r.uniform(.02, .98); H = .60 + .07 * math.sin(z * 5.2 + row * 9 + seed) + r.uniform(-.04, .05); s = size * r.uniform(.85, 1.15); dx, y = math.cos(q) * .33, max(.05, (H - s * .22) * math.sin(q) ** .7); o = V((dx * 1.3 + r.gauss(0, .30), .25 + y, r.gauss(0, .42))).normalized(); t = V((r.gauss(0, 1), r.gauss(0, .4), r.gauss(0, 1))); u = o.cross(t).normalized(); v = u.cross(o).normalized()
        card(g, V((row + dx, y, z)) - v * (s / 2), u, v, s, s, lambda p, o=o, row=row, z=z: V((p.x - row, .30 + p.y * .8, (p.z - z) * 1.2)) + o * .3, 2 + r.randrange(2), lambda y: .30 + .70 * min(1, max(0, y) / .56) ** 1.4, r.random(), .15)
    return g
def rice(seed, lod, ripe, flat=False):
    """flat 은 위에서 본 그림을 찍을 때만 쓰는, 옆으로 눕힌 빽빽한 벼"""
    g, r = Geo(), random.Random(seed); N, w, h = (420, .40, .60) if flat else ((92, .40, .84), (38, .62, .86), (13, 1.05, .86))[lod]
    for i in range(N):
        x, z = ((i * .7548777) % 1 - .5) * 1.2, ((i * .5698403) % 1 - .5) * 2.4; a = r.uniform(0, math.pi); u = V((math.cos(a), 0, math.sin(a))); lean = V((r.gauss(0, .13), 1, r.gauss(0, .13))).normalized(); f = r.uniform(.90, 1.08)
        if r.random() < .5: u = -u
        if flat:
            v = V((-u.z, 0, u.x)); card(g, V((x, .3 + r.uniform(0, .3), z)) - v * .3, u, (v + V((0, .5, 0))).normalized(), w, h, lambda p: V((0, 1, 0)), (6 if ripe else 4) + r.randrange(2), lambda y: .45 + .6 * min(1, max(0, y - .3) / .5), r.random(), 0); continue
        card(g, V((x, -.02, z)), u, lean, w * r.uniform(.9, 1.1), h * f, lambda p: V((r.gauss(0, .22), 1, r.gauss(0, .22))), (6 if ripe else 4) + r.randrange(2), lambda y: .14 + .86 * min(1, max(0, y) / .80) ** 2.3, r.random(), 1.)
    return g
KIND = {'cabbage': (cabbage, .6), 'soy': (soy, 1.2), 'rice': (lambda s, l: rice(s, l, False), 1.2), 'ripe': (lambda s, l: rice(s, l, True), 1.2)}

art(); img = bpy.data.images.load(f'{work}/crops.png'); lit = glow('lit', img); parts = []
for name, (make, pitch) in KIND.items():
    V3 = [[make(seed * 31 + 7, lod) for lod in range(3)] for seed in range(3)]; parts += [(f'{name}_{v}_{l}', V3[v][l]) for v in range(3) for l in range(3)]
    for q in (f'{name}_{v}_{l}: {sum(len(f) - 2 for f in V3[v][l].f)}' for v in (0,) for l in range(3)): print('PART', q)
    # 위에서 본 그림: 멀리 있는 밭의 바닥. 2.4m 네모로 이어 붙는다
    S = scene('top_' + name, 512, 512, 2.4, (0, 0, 5)); n = round(2.4 / pitch)
    for i in range(-1, n + 1):
        for k in (-1, 0, 1): o = bpy.data.objects.new('t', (rice(99 + (i % n), 0, name == 'ripe', True) if 'ri' in name else V3[(i % n) % 3][0]).mesh('t', (((i + .5) * pitch - 1.2), k * 2.4))); o.data.materials.append(lit); S.collection.objects.link(o)
    shoot(S, f'{work}/top_{name}.png')
for S in list(bpy.data.scenes):
    if S.name.startswith(('art', 'top_')): bpy.data.scenes.remove(S)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for name, g in parts: bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, g.mesh(name)))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_skins=False, export_morph=False); print('SIZE', os.path.getsize(out))
