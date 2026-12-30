"""출발 구간에서 쓰지 않는 모형을 ara-parts.glb 에서 떼어 far-parts.glb, big-parts.glb, river-parts.glb, row-parts.glb 로 옮긴다. 첫 화면에서 받는 양을 줄이려는 것이다.
블렌더 작업(scripts/assets/ara_parts.py)이 새 ara-parts.glb 를 내면 그 뒤에 한 번 돌리고, 나온 파일마다 pack_glb.mjs 로 눌러 담는다. 눌러 담긴 파일은 unpack_glb.mjs 로 먼저 푼다. 이미 나뉜 파일이면 그대로 둔다.
사용법: python3 scripts/assets/split_parts.py"""
import json, struct, sys
from pathlib import Path
EXTRA = {'far-parts.glb': ('cherry_', 'young_', 'privet_'), 'big-parts.glb': ('broad_', 'spread_', 'poplar_', 'weeping_'), 'river-parts.glb': ('river_', 'sapcherry_', 'birch_'), 'row-parts.glb': ('blossom_', 'plane_', 'osier_', 'tier_')}  # 고치면 src/world/models.ts 의 EXTRA 도 맞춘다
D = Path(__file__).resolve().parents[2] / 'public/models'

def read(p):
    b = p.read_bytes(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]

def write(p, j, body, names):
    """이름이 맞는 노드와 그 메시, 버퍼만 남긴 새 glb"""
    out, nodes, meshes, acc, views, blob = dict(j), [], [], [], [], bytearray()
    amap, vmap = {}, {}
    def accessor(i):
        if i in amap: return amap[i]
        a = dict(j['accessors'][i]); k = a['bufferView']
        if k not in vmap:
            v = dict(j['bufferViews'][k]); start = v.get('byteOffset', 0)
            while len(blob) % 4: blob.append(0)
            v['byteOffset'] = len(blob); v['buffer'] = 0; blob.extend(body[start:start + v['byteLength']]); vmap[k] = len(views); views.append(v)
        a['bufferView'] = vmap[k]; acc.append(a); amap[i] = len(acc) - 1; return amap[i]
    for n in j['nodes']:
        if 'mesh' not in n or n['name'] not in names: continue
        m = json.loads(json.dumps(j['meshes'][n['mesh']]))
        for q in m['primitives']:
            q['attributes'] = {k: accessor(v) for k, v in q['attributes'].items()}
            if 'indices' in q: q['indices'] = accessor(q['indices'])
        meshes.append(m); nodes.append({**n, 'mesh': len(meshes) - 1})
    while len(blob) % 4: blob.append(0)
    out.update(nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[{'byteLength': len(blob)}], scenes=[{'nodes': list(range(len(nodes)))}], scene=0)
    t = json.dumps(out, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    p.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
    print(p.name, len(nodes), '개', p.stat().st_size)

j, body = read(D / 'ara-parts.glb')
assert all('children' not in n for n in j['nodes']) and not j.get('images'), '모르는 짜임이라 나누지 않는다'
names = {n['name'] for n in j['nodes'] if 'mesh' in n}; rest = set(names)
for f, pre in EXTRA.items():
    part = {n for n in names if n.startswith(pre)}
    if not part: sys.exit('이미 나뉜 파일')
    write(D / f, j, body, part); rest -= part
write(D / 'ara-parts.glb', j, body, rest)
