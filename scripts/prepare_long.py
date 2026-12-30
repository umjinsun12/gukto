#!/usr/bin/env python3
"""긴 노선을 조각으로 나눠 웹에서 읽는 파일로 가공한다. 노선마다 scripts/routes/<노선>.json 의 값을 쓴다.

사용: python3 -I scripts/prepare_long.py <routes/ara.json> <raw_dir> <out_dir> [단계 …]
  raw_dir/r.json     노선 관계(OSM relation) 응답. out geom
  raw_dir/a*.json    scripts/overpass-long.txt 응답(여러 개로 나눠 받아도 된다)
  raw_dir/tiles/     AWS Terrain Tiles (terrarium) 13_X_Y.png
  raw_dir/chm/*.tif  Meta·WRI 나무 높이 타일(없으면 건너뛴다)
단계: base imagery cut canopy (적지 않으면 모두)
출력: route.json(전 구간 중심선과 조각 목록), pN/{vector.json,terrain.bin,ground.webp,ground.json,canopy.png}
raw_dir/full 에 전 구간을 한 번에 만든 뒤 15m 격자에 맞춰 자르므로 조각끼리 색과 높이가 이어진다."""
import glob, heapq, json, math, os, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import prepare_imagery as imagery

CFG = json.load(open(sys.argv[1])); RAW, OUT = Path(sys.argv[2]), Path(sys.argv[3]); STEPS = sys.argv[4:] or ['base', 'imagery', 'cut', 'canopy']
FULL = RAW / 'full'; FULL.mkdir(exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
O = CFG['origin']; KY = 110988.0; KX = 111320.0 * math.cos(math.radians(O[0])); CELL, SS, Z, STEP = 15.0, 3, 13, 4.0
WATER = CFG['water']
xy = lambda la, lo: ((lo - O[1]) * KX, -(la - O[0]) * KY)
geo = lambda g: [xy(p['lat'], p['lon']) for p in g if p]
r1 = lambda pts: [round(v, 1) for p in pts for v in p]
dump = lambda v, p: json.dump(v, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))


def chain(rel):
    """노선 관계의 선을 그래프로 잇고 출발에서 도착까지 가장 짧은 길을 고른다. 갈래와 되돌아오는 길은 자연히 빠진다."""
    G, tags = {}, {}
    node = lambda p: (round(p['lat'], 7), round(p['lon'], 7))
    for m in rel['members']:
        if m['type'] != 'way' or m['role'] in ('forward', 'backward') or not m.get('geometry'): continue
        g = [node(p) for p in m['geometry'] if p]
        for a, b in zip(g, g[1:]):
            d = math.dist(xy(*a), xy(*b)); G.setdefault(a, []).append((b, d, m['ref'])); G.setdefault(b, []).append((a, d, m['ref']))
    pick = lambda ll: min(G, key=lambda n: math.dist(xy(*n), xy(*ll)))
    a, b = pick(CFG['start']), pick(CFG['end']); D, P, q = {a: 0}, {}, [(0, a)]
    while q:
        d, u = heapq.heappop(q)
        if d > D[u]: continue
        for v, l, w in G[u]:
            if d + l < D.get(v, 1e18): D[v] = d + l; P[v] = (u, w); heapq.heappush(q, (d + l, v))
    n, pts, ways = b, [b], []
    while n != a: n, w = P[n]; pts.append(n); ways.append(w)
    return [xy(*p) for p in pts[::-1]], [0] + ways[::-1]


def base():
    rel = [e for e in json.load(open(RAW / 'r.json'))['elements'] if e['type'] == 'relation'][0]
    B, stamp = {}, ''
    for f in sorted(glob.glob(str(RAW / 'a[0-9]*.json'))):
        d = json.load(open(f)); stamp = max(stamp, d['osm3s']['timestamp_osm_base'])
        for e in d['elements']:
            k = (e['type'], e['id']); old = B.get(k)
            if not old or len(json.dumps(e)) > len(json.dumps(old)): B[k] = e
    pts, ways = chain(rel); rw = set(ways)
    flags = [1 if w and B.get(('way', w), {}).get('tags', {}).get('bridge') == 'yes' else 0 for w in ways]
    P = np.array(pts); seg = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; print('노선 길이', round(seg[-1], 1), '점', len(P))
    s0, w0, n0, e0 = CFG['bbox']; x0, z0 = xy(n0, w0); x1, z1 = xy(s0, e0)
    x0, z0 = math.floor(x0 / CELL) * CELL, math.floor(z0 / CELL) * CELL; W, H = int((x1 - x0) / CELL) + 1, int((z1 - z0) / CELL) + 1; print('격자', W, H)
    # --- 고도 ---
    n = 2 ** Z; names = [f[:-4].split('_') for f in os.listdir(RAW / 'tiles') if f.endswith('.png')]
    X0, Y0 = min(int(t[1]) for t in names), min(int(t[2]) for t in names); X1, Y1 = max(int(t[1]) for t in names), max(int(t[2]) for t in names)
    mos = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256), np.float32)
    for _, X, Y in names:
        a = np.asarray(Image.open(RAW / f'tiles/{Z}_{X}_{Y}.png').convert('RGB')).astype(np.float32); i, j = int(X) - X0, int(Y) - Y0
        mos[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    gx, gz = x0 + np.arange(W) * CELL, z0 + np.arange(H) * CELL
    px = ((O[1] + gx / KX + 180) / 360 * n - X0) * 256 - .5; la = np.radians(O[0] - gz / KY); py = ((1 - np.arcsinh(np.tan(la)) / math.pi) / 2 * n - Y0) * 256 - .5
    dem = nd.map_coordinates(mos, np.meshgrid(py, px, indexing='ij'), order=1, mode='nearest')
    # 고도 자료는 평지에서 ±5m 쯤 흔들린다. 낮고 평평한 땅은 넓게 고르고, 산은 조금만 고른다
    fine, wide = nd.gaussian_filter(dem, .8), nd.gaussian_filter(dem, 6); k = np.clip((nd.gaussian_filter(dem, 3) - CFG['smooth_below']) / 10, 0, 1); dem = wide * (1 - k) + fine * k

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
    tagged = lambda **kv: [e for e in B.values() if any(e.get('tags', {}).get(k) in v for k, v in kv.items()) and (e.get('geometry') and len(e['geometry']) > 3 or e.get('members'))]
    def raster(sel):
        acc = np.zeros((H * SS, W * SS), bool)
        for e in sel:
            rs = rings(e); q = [p for r, _ in rs for p in r]
            if not q or max(p[0] for p in q) < x0 or min(p[0] for p in q) > x1 or max(p[1] for p in q) < z0 or min(p[1] for p in q) > z1: continue
            im = Image.new('1', (W * SS, H * SS)); d = ImageDraw.Draw(im)
            for r, role in rs:
                if len(r) > 2: d.polygon([((x - x0) / CELL * SS + SS / 2, (z - z0) / CELL * SS + SS / 2) for x, z in r], fill=1 if role == 'outer' else 0)
            acc |= np.asarray(im)
        return acc
    down = lambda m: nd.uniform_filter(m.astype(np.float32), SS)[SS // 2::SS, SS // 2::SS][:H, :W]
    water = raster([e for e in tagged(natural=['water']) if e['tags'].get('water') not in ('wastewater', 'pool', 'basin', 'fountain') and e['tags'].get('intermittent') != 'yes'])
    # 바다: 해안선(진행 방향 왼쪽이 땅)으로 나뉜 물 쪽을 채운다
    coast = [geo(e['geometry']) for e in B.values() if e.get('tags', {}).get('natural') == 'coastline' and e['type'] == 'way']
    if coast:
        im = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(im)
        for c in coast: d.line([((x - x0) / CELL * SS, (z - z0) / CELL * SS) for x, z in c], fill=255, width=2)
        lab, _ = nd.label(np.asarray(im) == 0); votes = {}
        for c in coast:
            for a, b in zip(c, c[1:]):
                l = math.dist(a, b)
                if l < 1: continue
                mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; nx, nz = -(b[1] - a[1]) / l, (b[0] - a[0]) / l   # 오른쪽 = 물
                for sg in (1, -1):
                    i, j = int((mx + nx * 14 * sg - x0) / CELL * SS), int((mz + nz * 14 * sg - z0) / CELL * SS)
                    if 0 <= i < W * SS and 0 <= j < H * SS and lab[j, i]: votes[lab[j, i]] = votes.get(lab[j, i], 0) + sg * l
        sea = np.isin(lab, [k for k, v in votes.items() if v > 0]); water |= nd.binary_closing(sea, iterations=2); print('바다 비율', sea.mean().round(3))
    sd = ((nd.distance_transform_edt(~water) - nd.distance_transform_edt(water)) * CELL / SS).astype(np.float32)
    sd = nd.gaussian_filter(sd, 1)[SS // 2::SS, SS // 2::SS][:H, :W]
    print('물 위 고도 자료: 가운데값', np.median(dem[sd < -20]).round(1))
    # --- 물길 옆 깎은 땅: 고도 자료는 물길을 파기 전 것이라 물가에 평평한 길 자리를 두고 그 바깥에서 비탈을 올린다 ---
    hs, hy = zip(*CFG['heights']); S = np.arange(0, seg[-1] + 1, 10.); sx, sz = np.interp(S, seg, P[:, 0]), np.interp(S, seg, P[:, 1])
    ry = nd.gaussian_filter1d(np.interp(S, hs, hy), 5, mode='nearest')
    # 물가를 길 쪽으로 당긴다: 왼쪽 물가까지의 거리 [노선 거리, m]. 난간 바로 너머가 물인데 OSM 물 윤곽이 멀리 있는 곳에만 쓴다
    for q in CFG.get('quay', []):
        from scipy.spatial import cKDTree as KD
        tx, tz = np.gradient(sx), np.gradient(sz); n_ = np.hypot(tx, tz) + 1e-9; X_, Z_ = np.meshgrid(gx, gz); dd, ii = KD(np.c_[sx, sz]).query(np.c_[X_.ravel(), Z_.ravel()], distance_upper_bound=75); ii = np.minimum(ii, len(S) - 1)
        lat = ((X_.ravel() - sx[ii]) * -tz[ii] + (Z_.ravel() - sz[ii]) * tx[ii]) / n_[ii]; Q = np.interp(S[ii], *zip(*q)); ok = np.isfinite(dd) & (lat < 4) & (S[ii] >= q[0][0]) & (S[ii] <= q[-1][0])
        sd = np.where(ok.reshape(H, W), np.minimum(sd, (lat + Q).reshape(H, W)), sd)
    c = CFG['carve']; land = np.maximum(dem, WATER + np.clip(sd * .14, .2, 1.9))
    from scipy.spatial import cKDTree
    T = cKDTree(np.c_[sx, sz]); GX, GZ = np.meshgrid(gx, gz); dr, ir = T.query(np.c_[GX.ravel(), GZ.ravel()], distance_upper_bound=700); dr = dr.reshape(H, W); near_s = S[np.minimum(ir, len(S) - 1)].reshape(H, W)
    inside = (dr < 700) & (near_s > c['from']) & (near_s < c['to']); cap = WATER + c['shelf'] + np.maximum(0, sd - c['flat']) * c['grade']; land = np.where(inside, np.minimum(land, np.maximum(cap, WATER + 1.2)), land)
    # 길과 같은 높이의 띠: 조금 들쭉날쭉한 자료가 길을 묻거나 띄우지 않게 한다
    yy = ry[np.minimum(ir, len(S) - 1)].reshape(H, W); kk = np.clip((60 - dr) / 45, 0, 1); kk[~np.isfinite(dr)] = 0
    low = np.clip((land - yy - 6) / 6, 0, 1); land = land * (1 - kk * (1 - low)) + yy * kk * (1 - low); land = np.maximum(land, WATER + np.clip(sd * .14, .2, 1.9))
    height = np.where(sd > 0, land, WATER + np.maximum(sd * .22, -6))
    # --- 지표 분류 ---
    slope = np.hypot(*np.gradient(nd.gaussian_filter(dem, 1.5), CELL)); cls = np.zeros((H, W), np.uint8); cls[(slope > .16) | (dem > 60)] = 1
    AREA = [('wood', dict(natural=['wood'], landuse=['forest'])), ('farm', dict(landuse=['farmland', 'greenhouse_horticulture', 'orchard'])), ('urban', dict(landuse=['residential', 'commercial', 'industrial', 'construction', 'railway', 'retail', 'port'])),
            ('park', dict(landuse=['grass', 'recreation_ground', 'village_green', 'cemetery'], leisure=['park', 'garden', 'playground', 'golf_course'])), ('pitch', dict(leisure=['pitch', 'track'])), ('wet', dict(natural=['wetland']))]
    for (kind, sel), v in zip([AREA[0], AREA[2], AREA[1], AREA[3], AREA[5]], (1, 3, 2, 5, 4)): cls[down(raster(tagged(**sel))) > .5] = v
    cls[sd < 0] = 6
    # 갯벌: 설정에 적힌 다각형 안의 바다를 물 바로 위 높이로 올리고 갯골을 판다(모양은 위성사진을 보고 어림). 지표는 물로 두어 풀과 나무가 나지 않게 한다
    for q in CFG.get('mud', []):
        im = Image.new('1', (W, H)); ImageDraw.Draw(im).polygon([((x - x0) / CELL, (z - z0) / CELL) for x, z in q['p']], fill=1); inn = nd.gaussian_filter((np.asarray(im) & (sd < 6)).astype(np.float32), 1.2); rr = np.random.default_rng(3)
        n1, n2 = (nd.zoom(rr.random((H // k + 3, W // k + 3)), k, order=3)[:H, :W] for k in (14, 5)); gully = np.abs(n1 + .3 * n2 - .65); mud = WATER + q['h'] + .3 * (n2 - .5) - 1.6 * np.clip(1 - gully / .035, 0, 1)
        on = inn > .5; height = np.where(on, np.maximum(height * (sd > 0), mud), height); sd = np.where(on & (sd < 6), np.where(height > WATER, np.maximum(sd, 9), -4), sd)
    with open(FULL / 'terrain.bin', 'wb') as f: f.write(np.round(height * 10).astype('<i2').tobytes()); f.write(np.clip(np.round(sd) + 128, 0, 255).astype(np.uint8).tobytes()); f.write(cls.tobytes())
    # --- 벡터 ---
    inb = lambda g: any(x0 < x < x1 and z0 < z < z1 for x, z in g)
    roads, rails, builds, areas = [], [], [], []
    num = lambda v: float(v) if v and v.replace('.', '', 1).isdigit() else 0
    for e in B.values():
        t = e.get('tags', {})
        if 'building' in t and t['building'] != 'no':
            for r, role in (rings(e) if e['type'] == 'relation' and e.get('members') else [(geo(e['geometry']), 'outer')] if e.get('geometry') and e['type'] == 'way' else []):
                if role == 'outer' and len(r) > 3 and inb(r): builds.append({'l': int(num(t.get('building:levels'))), 'k': t['building'], 'n': '', 'p': r1(r[:-1]), **({'h': num(t['height'])} if num(t.get('height')) else {})})
        if e['type'] != 'way' or not e.get('geometry'): continue
        g = geo(e['geometry'])
        if not inb(g): continue
        tun = t.get('tunnel') in ('yes', 'building_passage', 'culvert')
        if 'highway' in t and e['id'] not in rw and t.get('area') != 'yes' and not tun and t['highway'] not in ('proposed', 'construction', 'corridor', 'platform'):
            roads.append({'k': t['highway'], 'b': int(t.get('bridge', 'no') != 'no'), 'n': t.get('bridge:name') or t.get('name', ''), 'l': int(num(t.get('lanes'))), 'p': r1(g)})
        if t.get('railway') in ('rail', 'subway', 'light_rail') and not t.get('service'): rails.append({'b': int(t.get('bridge') == 'yes'), 't': int(tun or t.get('tunnel') == 'yes'), 'p': r1(g)})
        if t.get('railway') == 'platform': rails.append({'platform': 1, 'p': r1(g)})
    for k, sel in AREA:
        for e in tagged(**sel):
            rs = [r1(r) for r, _ in rings(e) if len(r) > 2 and inb(r)]
            if rs: areas.append({'k': k, 'r': rs})
    streams = [r1(geo(e['geometry'])) for e in B.values() if e.get('tags', {}).get('waterway') in ('stream', 'ditch', 'drain') and e['type'] == 'way' and e['tags'].get('tunnel', 'no') == 'no']
    peaks = [{'n': e['tags']['name'], 'ele': num(e['tags'].get('ele')), 'p': [round(v, 1) for v in xy(e['lat'], e['lon'])]} for e in B.values() if e.get('tags', {}).get('natural') == 'peak' and e['tags'].get('name') and 'lat' in e]
    dump({'license': 'ODbL-1.0, (c) OpenStreetMap contributors', 'osmTimestamp': stamp, 'origin': O, 'grid': {'x0': x0, 'z0': z0, 'cell': CELL, 'w': W, 'h': H}, 'waterLevel': WATER,
          'route': {'p': [round(v, 2) for a, y in zip(pts, np.interp(seg, S, ry)) for v in (a[0], y, a[1])], 'bridge': flags}, 'roads': roads, 'rails': rails, 'buildings': builds, 'areas': areas, 'streams': streams, 'peaks': peaks}, FULL / 'vector.json')
    dump({'osm3s': {'timestamp_osm_base': stamp}, 'elements': [e for e in B.values() if any(k in e.get('tags', {}) for k in ('amenity', 'tourism', 'leisure', 'man_made', 'highway', 'barrier', 'information')) and (e['type'] == 'node' or e.get('tags', {}).get('amenity') or e.get('tags', {}).get('tourism') or e.get('tags', {}).get('leisure') == 'picnic_table')]}, FULL / 'spots-src.json')
    subprocess.run([sys.executable, '-I', str(HERE / 'prepare_spots.py'), str(FULL / 'spots-src.json'), str(FULL / 'vector.json')], check=True)
    i = np.flatnonzero(np.diff(np.r_[0, flags, 0])); print('다리', [(round(seg[a - 1]), round(seg[b - 1])) for a, b in zip(i[::2], i[1::2])])


def images():
    s = CFG['sentinel']; imagery.BASE, imagery.AUTUMN, imagery.SUMMER = s['base'], s['autumn'], s['summer']; imagery.PINE, imagery.PINE_NDVI = s.get('winter'), s.get('pine', .42); imagery.sentinel(FULL)
    m = json.load(open(FULL / 'ground.json')); m['date'] = s['date']; json.dump(m, open(FULL / 'ground.json', 'w'), ensure_ascii=False, indent=1)


def cut():
    v = json.load(open(FULL / 'vector.json')); g = v['grid']; W, H, x0, z0 = g['w'], g['h'], g['x0'], g['z0']; n = W * H; raw = (FULL / 'terrain.bin').read_bytes()
    hh = np.frombuffer(raw, '<i2', n).reshape(H, W); sh = np.frombuffer(raw, np.uint8, n, n * 2).reshape(H, W); cv = np.frombuffer(raw, np.uint8, n, n * 3).reshape(H, W)
    img = Image.open(FULL / 'ground.webp').convert('RGB') if (FULL / 'ground.webp').exists() else None
    R = v['route']; P = np.array(R['p']).reshape(-1, 3); seg = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 2])))]; L = math.floor(seg[-1] / STEP) * STEP
    k = max(1, round(L / CFG['part'])); edges = [round(L * i / k / 40) * 40 for i in range(k)] + [L]; parts = []
    box = lambda p: (min(p[0::2]), min(p[1::2]), max(p[0::2]), max(p[1::2]))
    for i in range(k):
        a, b = edges[i], edges[i + 1]; sa, sb = max(0, a - CFG['overlap']), min(L, b + CFG['overlap']); ss = np.arange(sa, sb + 1, 10); X, Zz = np.interp(ss, seg, P[:, 0]), np.interp(ss, seg, P[:, 2]); M = CFG['margin']
        i0, i1 = max(0, int((X.min() - M - x0) / CELL)), min(W - 1, int((X.max() + M - x0) / CELL)); j0, j1 = max(0, int((Zz.min() - M - z0) / CELL)), min(H - 1, int((Zz.max() + M - z0) / CELL))
        bx = (x0 + i0 * CELL, z0 + j0 * CELL, x0 + i1 * CELL, z0 + j1 * CELL); d = OUT / f'p{i + 1}'; d.mkdir(exist_ok=True)
        hit = lambda q, m=0: (lambda c: c[2] > bx[0] - m and c[0] < bx[2] + m and c[3] > bx[1] - m and c[1] < bx[3] + m)(box(q))
        tree = np.c_[X, Zz]
        def dist(q): c = np.array(q).reshape(-1, 2); return min(np.hypot(tree[:, 0] - x, tree[:, 1] - z).min() for x, z in c[:: max(1, len(c) // 8)])
        out = {**{q: v[q] for q in ('license', 'osmTimestamp', 'origin', 'waterLevel')}, 'grid': {'x0': bx[0], 'z0': bx[1], 'cell': CELL, 'w': i1 - i0 + 1, 'h': j1 - j0 + 1},
               'roads': [r for r in v['roads'] if hit(r['p']) and (dist(r['p']) < 420 or r['k'] in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link') or r['b'])], 'rails': [r for r in v['rails'] if hit(r['p'])],
               'buildings': [q for q in v['buildings'] if hit(q['p'])], 'areas': [q for q in v['areas'] if hit(q['r'][0])], 'streams': [q for q in v['streams'] if hit(q)], 'peaks': v['peaks'],
               'spots': [q for q in v.get('spots', []) if dist(q[1:]) < 200], 'parking': [q for q in v.get('parking', []) if dist(q) < 250]}
        with open(d / 'terrain.bin', 'wb') as f:
            for arr in (hh, sh, cv): f.write(np.ascontiguousarray(arr[j0:j1 + 1, i0:i1 + 1]).tobytes())
        if img:
            q = img.width / ((W - 1) * CELL); img.crop((round(i0 * CELL * q), round(j0 * CELL * q), round(i1 * CELL * q), round(j1 * CELL * q))).save(d / 'ground.webp', quality=86, method=6); (d / 'ground.json').write_text((FULL / 'ground.json').read_text())
        # canopy 단계가 적어 둔 나무 높이 표의 자리는 표(canopy.png)가 남아 있는 한 지킨다
        if (d / 'vector.json').exists() and (d / 'canopy.png').exists() and (cp := json.load(open(d / 'vector.json')).get('canopy')): out['canopy'] = cp
        dump(out, d / 'vector.json'); parts.append({'dir': f'p{i + 1}', 'from': a, 'to': b, 'span': [sa, sb]})
        print(d.name, a, b, '격자', out['grid']['w'], out['grid']['h'], '건물', len(out['buildings']), '도로', len(out['roads']), {f.name: f.stat().st_size // 1024 for f in d.iterdir()})
    dump({'license': v['license'], 'osmTimestamp': v['osmTimestamp'], 'origin': O, 'length': L, 'p': R['p'], 'bridge': R['bridge'], 'parts': parts}, OUT / 'route.json')


def canopy():
    """조각마다 노선 둘레만 읽어 5m 칸으로 줄인다(prepare_canopy.py 와 같은 방법. 타일이 여럿이면 겹쳐 읽는다)"""
    import rasterio
    from rasterio.merge import merge  # noqa: F401
    from rasterio.warp import transform
    from rasterio.windows import from_bounds
    tifs = sorted(glob.glob(str(RAW / 'chm/*.tif')))
    if not tifs: print('나무 높이 타일 없음'); return
    rt = json.load(open(OUT / 'route.json')); P = np.array(rt['p']).reshape(-1, 3); seg = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 2])))]; M, C, N = 520, 5, 4
    for p in rt['parts']:
        d = OUT / p['dir']; ss = np.arange(p['span'][0], p['span'][1] + 1, 10); X, Zz = np.interp(ss, seg, P[:, 0]), np.interp(ss, seg, P[:, 2])
        a, b, c, e = math.floor((X.min() - M) / C) * C, X.max() + M, math.floor((Zz.min() - M) / C) * C, Zz.max() + M; w, h = int((b - a) / C), int((e - c) / C)
        GX, GZ = np.meshgrid(a + (np.arange(w * N) + .5) * C / N, c + (np.arange(h * N) + .5) * C / N); A = np.zeros(GX.shape, np.float32)
        for f in tifs:
            with rasterio.open(f) as src:
                E, S = transform('EPSG:4326', src.crs, (O[1] + GX.ravel() / KX).tolist(), (O[0] - GZ.ravel() / KY).tolist()); E, S = np.array(E), np.array(S); win = from_bounds(E.min(), S.min(), E.max(), S.max(), src.transform).round_offsets().round_lengths()
                q = src.read(1, window=win, boundless=True, fill_value=0).astype(np.float32); T = src.window_transform(win)
                if src.nodata is not None: q[q == src.nodata] = 0
                ci = ((E - T.c) / T.a).astype(int); ri = ((S - T.f) / T.e).astype(int); ok = (ci >= 0) & (ri >= 0) & (ci < q.shape[1]) & (ri < q.shape[0]); v = np.zeros(len(E), np.float32); v[ok] = q[ri[ok], ci[ok]]; A = np.maximum(A, v.reshape(A.shape))
        B = A.reshape(h, N, w, N).transpose(0, 2, 1, 3).reshape(h, w, N * N); Hh, F = np.percentile(B, 90, axis=2), (B >= 3).mean(axis=2)
        Image.fromarray(np.dstack([np.clip(Hh * 8, 0, 255), F * 255, np.zeros_like(Hh)]).astype(np.uint8)).save(d / 'canopy.png', optimize=True)
        vec = json.load(open(d / 'vector.json')); vec['canopy'] = {'x0': a, 'z0': c, 'cell': C, 'w': w, 'h': h}; dump(vec, d / 'vector.json'); print(d.name, w, h, '나무 칸', (F > .3).mean().round(3), '최고', Hh.max(), (d / 'canopy.png').stat().st_size // 1024, 'KB')


for s in STEPS: {'base': base, 'imagery': images, 'cut': cut, 'canopy': canopy}[s]()
