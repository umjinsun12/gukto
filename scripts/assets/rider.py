"""자전거 타는 사람 모형 만들기 (Blender):
blender -b --factory-startup -P scripts/assets/rider.py -- <Rocketbox 폴더> <public/models/rider.glb> <작업 폴더>
원본: Microsoft Rocketbox (MIT, (c) 2020 Microsoft). Sports_Male_01 의 몸에 Sports_Male_04 의 신발을 붙이고,
긴팔 저지와 긴 타이츠를 입힌다. 옷 그림은 rider_tex.py 가 만든다(여기서는 그릴 때 쓸 자리표만 뽑는다)."""
import bpy, bmesh, sys, os, numpy as np
from mathutils import Vector
src, out, work = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=f'{src}/Sports_Male_01/a.fbx')
body = next(o for o in bpy.data.objects if o.type == 'MESH'); arm = body.parent
bpy.ops.import_scene.fbx(filepath=f'{src}/Sports_Male_04/a.fbx')
shoe = next(o for o in bpy.data.objects if o.type == 'MESH' and o is not body); arm2 = shoe.parent
for o in (body, shoe):
    o.data.materials[0].name = 'body' if o is body else 'shoe'
CUT = .135
def trim(o, keep):
    M = o.matrix_world; bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(M @ f.calc_center_median(), f)], context='FACES')
    bm.to_mesh(o.data); bm.free()
trim(body, lambda c, f: c.z > CUT - .02 or abs(c.x) > .35)
trim(shoe, lambda c, f: c.z < CUT + .02 and abs(c.x) < .35)
# 옷 두께: 피부 모형을 법선 쪽으로 조금 부풀리고 몸통의 근육 자국을 눌러 편다
M = body.matrix_world; Mi = M.inverted(); me = body.data; N3 = M.to_3x3()
pos = [M @ v.co for v in me.vertices]; nrm = [(N3 @ v.normal).normalized() for v in me.vertices]
nb = [[] for _ in pos]
for e in me.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
# 같은 자리에 갈라진 꼭짓점을 함께 움직인다
key = {}; [key.setdefault((round(p.x, 4), round(p.y, 4), round(p.z, 4)), []).append(i) for i, p in enumerate(pos)]
groups = list(key.values()); gid = {i: k for k, g in enumerate(groups) for i in g}
G = [pos[g[0]].copy() for g in groups]; GN = [sum((nrm[i] for i in g), Vector()).normalized() for g in groups]; NB = [{gid[j] for i in g for j in nb[i]} - {k} for k, g in enumerate(groups)]
clothed = lambda p: (p.z < 1.475 and abs(p.x) < .57)
torso = lambda p: abs(p.x) < .2 and .86 < p.z < 1.47
for _ in range(7):
    H = [g.copy() for g in G]
    for k, g in enumerate(G):
        if torso(g) and NB[k]: H[k] = g.lerp(sum((G[j] for j in NB[k]), Vector()) / len(NB[k]), .5)
    G = H
for k, g in enumerate(G):
    if not clothed(g) or g.z < .15: continue
    t = .011 if torso(g) else .008 if g.z > 1.0 else .005
    G[k] = g + GN[k] * t
for k, g in enumerate(groups):
    for i in g: me.vertices[i].co = Mi @ G[k]
for o in (body, shoe):
    for p in o.data.polygons: p.use_smooth = True
# 신발을 같은 뼈대에 붙인다
bpy.ops.object.select_all(action='DESELECT'); shoe.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = body
for m in shoe.modifiers: m.object = arm
bpy.ops.object.join(); me = body.data
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
# 옷 그림을 그릴 때 쓸 자리표(펼친 좌표 → 몸 위치)
M = body.matrix_world; uv = me.uv_layers[0].data; tri = []; me.calc_loop_triangles()
for t in me.loop_triangles:
    if me.materials[t.material_index].name != 'body': continue
    tri.append([[*uv[l].uv, *(M @ me.vertices[me.loops[l].vertex_index].co)] for l in t.loops])
np.save(f'{work}/bodytri.npy', np.array(tri, np.float32))
for o in list(bpy.data.objects):
    if o not in (body, arm): bpy.data.objects.remove(o)
# 얼굴 뼈는 쓰지 않는다: 가중치를 머리로 모은다
face = [g for g in body.vertex_groups if g.name.startswith('Bip01 ') and any(b.name == g.name and any(p.name == 'Bip01 Head' for p in b.parent_recursive) for b in arm.data.bones)]
head = body.vertex_groups['Bip01 Head']; ids = {g.index for g in face}
for v in me.vertices:
    w = sum(g.weight for g in v.groups if g.group in ids)
    if w: head.add([v.index], w, 'ADD')
for g in face: body.vertex_groups.remove(g)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for b in list(arm.data.edit_bones):
    if any(p.name == 'Bip01 Head' for p in b.parent_recursive): arm.data.edit_bones.remove(b)
bpy.ops.object.mode_set(mode='OBJECT')
arm.animation_data_clear()
for m in me.materials: m.use_nodes = True; m.node_tree.nodes.clear()
print('MATS', [m.name for m in me.materials], len(me.vertices), len(me.polygons), [b.name for b in arm.data.bones if 'Finger' in b.name][:8])
os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_yup=True, export_materials='EXPORT', export_image_format='NONE', export_skins=True, export_all_influences=False)
print('SIZE', os.path.getsize(out))
