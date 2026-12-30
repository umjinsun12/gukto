#!/usr/bin/env python3
"""구간 원자료(OSM + 고도 타일)를 웹에서 읽는 파일로 가공한다.

사용: python3 -I scripts/prepare_data.py <raw_dir> <out_dir>
  raw_dir/a.json   scripts/overpass-route.txt 질의 결과
  raw_dir/b.json   scripts/overpass-context.txt 질의 결과
  raw_dir/tiles/13_X_Y.png  AWS Terrain Tiles (terrarium)
출력
  vector.json  지역 좌표(m)로 바꾼 노선, 도로, 건물, 수면 등 (ODbL 파생 자료)
  terrain.bin  고도 int16(0.1m) + 물가 거리 uint8(1m, 128=물가) + 지표 분류 uint8
좌표계: 원점 ORIGIN, x=동쪽, z=남쪽, y=해발고도(m)
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

RAW, OUT = sys.argv[1], sys.argv[2]
LAT0, LAT1, LON0, LON1 = 37.500, 37.590, 127.250, 127.370
ORIGIN = (37.538, 127.310)
KY = 110988.0
KX = 111320.0 * math.cos(math.radians(ORIGIN[0]))
CELL, SS, WATER, Z = 15.0, 3, 25.0, 13

# 상행(동쪽) 진행 순서대로 이은 OSM way
ROUTE = [585902416, 445239154, 586150335, 586150336, 865021145, 865021146, 585902420,
         1413543026, 1413543025, 585902422, 272808908, 272808903, 521891568, 272810683,
         272810686, 586049409, 586049411, 975388992, 975388993, 272810685, 272810687,
         750520352, 940721104, 584508172, 584508171, 572486007]

xy = lambda la, lo: ((lo - ORIGIN[1]) * KX, -(la - ORIGIN[0]) * KY)
geo = lambda g: [xy(p['lat'], p['lon']) for p in g if p]
r1 = lambda pts: [round(v, 1) for p in pts for v in p]
A = {(e['type'], e['id']): e for e in json.load(open(f'{RAW}/a.json'))['elements']}
B = {(e['type'], e['id']): e for e in json.load(open(f'{RAW}/b.json'))['elements']}
ALL = {**A, **B}

# --- 노선 ---
pts, flags = [], []
for wid in ROUTE:
    e = ALL[('way', wid)]
    g = geo(e['geometry'])
    if not pts:
        nxt = geo(ALL[('way', ROUTE[1])]['geometry'])
        if min(math.dist(g[0], q) for q in nxt) < min(math.dist(g[-1], q) for q in nxt): g.reverse()
    elif math.dist(pts[-1], g[-1]) < math.dist(pts[-1], g[0]): g.reverse()
    if pts:
        gap = math.dist(pts[-1], g[0])
        if gap > 2: print('gap', wid, round(gap, 1))
        g = g[1:]
    b = 1 if e['tags'].get('bridge') == 'yes' else 0
    for p in g: pts.append(p); flags.append(b)
seg = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(pts, pts[1:])])]
print('route length', round(seg[-1]))

# --- 고도 격자 ---
x0, z0 = xy(LAT1, LON0); x1, z1 = xy(LAT0, LON1)
W, H = int((x1 - x0) / CELL) + 1, int((z1 - z0) / CELL) + 1
n = 2 ** Z
tx = lambda lo: (lo + 180) / 360 * n
ty = lambda la: (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n
names = [f[:-4].split('_') for f in os.listdir(f'{RAW}/tiles')]
X0, Y0 = min(int(t[1]) for t in names), min(int(t[2]) for t in names)
X1, Y1 = max(int(t[1]) for t in names), max(int(t[2]) for t in names)
mos = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256))
for _, X, Y in names:
    a = np.asarray(Image.open(f'{RAW}/tiles/{Z}_{X}_{Y}.png').convert('RGB')).astype(float)
    mos[(int(Y) - Y0) * 256:(int(Y) - Y0 + 1) * 256, (int(X) - X0) * 256:(int(X) - X0 + 1) * 256] = \
        a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
gx, gz = x0 + np.arange(W) * CELL, z0 + np.arange(H) * CELL
px = np.array([(tx(ORIGIN[1] + x / KX) - X0) * 256 - .5 for x in gx])
py = np.array([(ty(ORIGIN[0] - z / KY) - Y0) * 256 - .5 for z in gz])
PY, PX = np.meshgrid(py, px, indexing='ij')
dem = nd.gaussian_filter(nd.map_coordinates(mos, [PY, PX], order=1, mode='nearest'), .8)

# --- 다각형 래스터 ---
def rings(e):
    if e['type'] == 'way': return [(geo(e['geometry']), 'outer')]
    out = []
    for role in ('outer', 'inner'):
        segs = [geo(m['geometry']) for m in e['members'] if m['type'] == 'way' and m['role'] == role and m.get('geometry')]
        while segs:
            r = segs.pop(0)
            while math.dist(r[0], r[-1]) > .5:
                for i, s in enumerate(segs):
                    if math.dist(r[-1], s[0]) < .5: r += segs.pop(i)[1:]; break
                    if math.dist(r[-1], s[-1]) < .5: r += segs.pop(i)[::-1][1:]; break
                else: break
            out.append((r, role))
    return out

def raster(sel):
    acc = np.zeros((H * SS, W * SS), bool)
    for e in sel:
        im = Image.new('1', (W * SS, H * SS)); d = ImageDraw.Draw(im)
        for r, role in rings(e):
            if len(r) > 2:
                d.polygon([((x - x0) / CELL * SS + SS / 2, (z - z0) / CELL * SS + SS / 2) for x, z in r], fill=1 if role == 'outer' else 0)
        acc |= np.asarray(im)
    return acc

def tagged(**kv):
    return [e for e in B.values() if any(e.get('tags', {}).get(k) in v for k, v in kv.items())
            and (e.get('geometry') and len(e['geometry']) > 3 or e.get('members'))]

down = lambda m: nd.uniform_filter(m.astype(float), SS)[SS // 2::SS, SS // 2::SS][:H, :W]
water = raster(tagged(natural=['water']))
sd = (nd.distance_transform_edt(~water) - nd.distance_transform_edt(water)) * CELL / SS
sd = nd.gaussian_filter(sd, 1)[SS // 2::SS, SS // 2::SS][:H, :W]
print('DEM on water: median', np.median(dem[sd < -60]), 'p5/p95', np.percentile(dem[sd < -60], [5, 95]))
land = np.maximum(dem, WATER + np.clip(sd * .12, .0, 1.8))
bed = WATER + np.maximum(sd * .22, -8)
height = np.where(sd > 0, land, bed)

slope = np.hypot(*np.gradient(nd.gaussian_filter(dem, 1.5), CELL))
wood = down(raster(tagged(natural=['wood'], landuse=['forest']))) > .5
farm = down(raster(tagged(landuse=['farmland']))) > .5
urban = down(raster(tagged(landuse=['residential', 'commercial', 'industrial', 'construction', 'railway']))) > .5
wet = down(raster(tagged(natural=['wetland']))) > .5
park = down(raster(tagged(landuse=['grass', 'recreation_ground', 'village_green', 'cemetery'], leisure=['park', 'garden', 'pitch', 'playground']))) > .5
cls = np.zeros((H, W), np.uint8)
guess = (slope > .16) | (dem > 75)      # OSM에 숲 표시가 없는 산비탈은 숲으로 추정
cls[guess] = 1
for m, v in ((wood, 1), (urban, 3), (farm, 2), (park, 5), (wet, 4), (sd < 0, 6)): cls[m] = v
print('forest: osm', round(wood.mean(), 3), 'guessed', round((guess & ~wood & (cls == 1)).mean(), 3))
with open(f'{OUT}/terrain.bin', 'wb') as f:
    f.write(np.round(height * 10).astype('<i2').tobytes())
    f.write(np.clip(np.round(sd) + 128, 0, 255).astype(np.uint8).tobytes())
    f.write(cls.tobytes())

# --- 노선 높이: 폐철로라 완만하다. DEM을 강하게 평활하고 교량은 양 끝을 잇는다 ---
S = np.arange(0, seg[-1], 10.)
P = np.array(pts)
sx, sz = np.interp(S, seg, P[:, 0]), np.interp(S, seg, P[:, 1])
br = np.array([flags[min(np.searchsorted(seg, s, 'left'), len(flags) - 1)] for s in S], bool)
hy = nd.map_coordinates(dem, [(sz - z0) / CELL, (sx - x0) / CELL], order=1)
over = nd.map_coordinates(sd, [(sz - z0) / CELL, (sx - x0) / CELL], order=1) < 3
ok = ~nd.binary_dilation(br, iterations=2) & ~over
hy = np.interp(S, S[ok], np.maximum(hy[ok], WATER + 5))
hy = nd.gaussian_filter1d(nd.median_filter(hy, 31), 18, mode='nearest')
print('route height', hy.min().round(1), hy.max().round(1), 'max grade %', (np.abs(np.diff(hy)).max() * 10).round(2))
routeY = np.interp(seg, S, hy)

# --- 벡터 ---
inb = lambda g, m=0: any(x0 + m < x < x1 - m and z0 + m < z < z1 - m for x, z in g)
roads, rails, builds, areas = [], [], [], []
rw = set(ROUTE)
for e in ALL.values():
    t = e.get('tags', {})
    if e['type'] != 'way' or not e.get('geometry'): continue
    g = geo(e['geometry'])
    if not inb(g): continue
    tun = t.get('tunnel') in ('yes', 'building_passage')
    if 'highway' in t and e['id'] not in rw and t.get('area') != 'yes' and not tun:
        roads.append({'k': t['highway'], 'b': int(t.get('bridge') == 'yes'), 'n': t.get('name', ''), 'l': int(t['lanes']) if t.get('lanes', '').isdigit() else 0, 'p': r1(g)})
    if t.get('railway') == 'rail': rails.append({'b': int(t.get('bridge') == 'yes'), 't': int(tun), 'p': r1(g)})
    if t.get('railway') == 'platform': rails.append({'platform': 1, 'p': r1(g)})
    if 'building' in t:
        lv = t.get('building:levels', '')
        builds.append({'l': int(lv) if lv.isdigit() else 0, 'k': t['building'], 'n': t.get('name', ''), 'p': r1(g[:-1])})
kinds = [('wood', dict(natural=['wood'], landuse=['forest'])), ('farm', dict(landuse=['farmland'])),
         ('urban', dict(landuse=['residential', 'commercial', 'industrial', 'construction', 'railway'])),
         ('park', dict(landuse=['grass', 'recreation_ground', 'village_green', 'cemetery'], leisure=['park', 'garden', 'playground'])),
         ('pitch', dict(leisure=['pitch', 'track'])), ('wet', dict(natural=['wetland']))]
for k, sel in kinds:
    for e in tagged(**sel):
        rs = [r1(r) for r, _ in rings(e) if len(r) > 2 and inb(r)]
        if rs: areas.append({'k': k, 'r': rs})
streams = [r1(geo(e['geometry'])) for e in B.values() if e.get('tags', {}).get('waterway') == 'stream']
peaks = [{'n': e['tags']['name'], 'ele': float(e['tags'].get('ele', 0)), 'p': [round(v, 1) for v in xy(e['lat'], e['lon'])]}
         for e in B.values() if e.get('tags', {}).get('natural') == 'peak' and e['tags'].get('name')]
json.dump({'license': 'ODbL-1.0, (c) OpenStreetMap contributors', 'osmTimestamp': json.load(open(f'{RAW}/a.json'))['osm3s']['timestamp_osm_base'],
           'origin': ORIGIN, 'grid': {'x0': round(x0, 3), 'z0': round(z0, 3), 'cell': CELL, 'w': W, 'h': H}, 'waterLevel': WATER,
           'route': {'p': [round(v, 2) for a, y in zip(pts, routeY) for v in (a[0], y, a[1])], 'bridge': flags},
           'roads': roads, 'rails': rails, 'buildings': builds, 'areas': areas, 'streams': streams, 'peaks': peaks},
          open(f'{OUT}/vector.json', 'w'), ensure_ascii=False, separators=(',', ':'))
near = lambda la, lo: (lambda q: (round(float(np.interp(0, [0], [S[np.argmin(np.hypot(sx - q[0], sz - q[1]))]]))), round(float(np.hypot(sx - q[0], sz - q[1]).min()))))(xy(la, lo))
for nm, la, lo in [('능내역 인증센터', 37.5224492, 127.2951219), ('밝은광장 인증센터', 37.5533189, 127.312547), ('운길산역', 37.5547878, 127.3098747),
                   ('양수역', 37.5460245, 127.329015), ('야생화광장', 37.5489368, 127.3195608), ('고랭이', 37.53691, 127.30363), ('신양수대교', 37.5326, 127.302), ('다산삼거리', 37.5267814, 127.2994074)]:
    print(nm, 's,d =', near(la, lo))
i = np.flatnonzero(np.diff(np.r_[0, br, 0])); print('bridges', [(int(a) * 10, int(b) * 10) for a, b in zip(i[::2], i[1::2])])
