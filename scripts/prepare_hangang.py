#!/usr/bin/env python3
"""한강(서울) 구간을 조각으로 나눠 웹에서 읽는 파일로 가공한다. 출력 형식은 prepare_long.py 와 같고, 도시라서 다른 점만 여기에 있다.
  - 고도: Copernicus DEM GLO-30. 건물과 고가가 섞인 칸은 비우고 둘레 땅으로 메운다
  - 다리와 고가(b=1)는 roads 에 넣지 않고 높이까지 풀어 spans 로 따로 낸다(world/hangang.ts 가 그린다)
  - 먼 건물은 큰 것만 네모로 줄이고, 층수가 없으면 고도 자료의 지붕 높이로 어림한다
  - 조각 밖의 산과 도시는 far.bin(200m 칸) 하나로 모든 조각이 함께 쓴다

사용: python3 -I scripts/prepare_hangang.py <raw_dir> <out_dir> [land spans imagery cut canopy far city]
  raw_dir 는 scripts/fetch_hangang.py 가 채운다. 가운데 결과는 raw_dir/full 에 둔다."""
import glob, json, math, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
RAW, OUT = Path(sys.argv[1]), Path(sys.argv[2]); STEPS = sys.argv[3:] or ['land', 'spans', 'imagery', 'cut', 'canopy', 'far', 'city']
CFG = json.load(open(HERE / 'routes/hangang.json')); LINE = json.load(open(HERE / 'routes/hangang-line.json'))
# 설정의 거리는 받은 노선에서 잰 값이다. 옮긴 노선(reline.py)의 거리로 바꾸는 표 하나를 거친다
MOVED = np.array(json.loads(re.search(r'= (\[\[.*\]\]);', (HERE.parent / 'src/sections/hangang-rebase.ts').read_text(), re.S).group(1)), float); mv = lambda s: float(np.interp(s, MOVED[:, 0], MOVED[:, 1])); unmove = lambda s: np.interp(s, MOVED[:, 1], MOVED[:, 0])
CFG['fix'] = [[[mv(a), b] for a, b in g] for g in CFG['fix']]
for k in ('deck', 'hold'): CFG[k] = [[mv(q[0]), *q[1:]] for q in CFG.get(k, [])]
FULL = RAW / 'full'; FULL.mkdir(exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
O = CFG['origin']; KY = 110988.0; KX = 111320.0 * math.cos(math.radians(O[0])); CELL, SS, STEP = 15.0, 3, 4.0
xy = lambda la, lo: ((lo - O[1]) * KX, -(la - O[0]) * KY)
geo = lambda g: [xy(p['lat'], p['lon']) for p in g if p]
r1 = lambda pts: [round(v, 1) for p in pts for v in p]
dump = lambda v, p: json.dump(v, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
num = lambda v: float(v) if v and v.replace('.', '', 1).isdigit() else 0
s0, w0, n0, e0 = CFG['bbox']; X0, Z0 = xy(n0, w0); X1, Z1 = xy(s0, e0)
X0, Z0 = math.floor(X0 / CELL) * CELL, math.floor(Z0 / CELL) * CELL; W, H = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
PTS = [xy(*p) for p in LINE['p']]; P = np.array(PTS); SEG = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
S = np.arange(0, SEG[-1] + 1, 10.0); SX, SZ = np.interp(S, SEG, P[:, 0]), np.interp(S, SEG, P[:, 1]); TREE = cKDTree(np.c_[SX, SZ])
WIDTH = dict(trunk=9, trunk_link=6, primary=9, primary_link=6, secondary=8, secondary_link=6, tertiary=7, tertiary_link=5)
SAME = {'motorway': 'trunk', 'motorway_link': 'trunk_link'}


def load():
    B, stamp = {}, ''
    for f in sorted(glob.glob(str(RAW / 'o[0-9]*.json'))):
        d = json.load(open(f)); stamp = max(stamp, d['osm3s']['timestamp_osm_base'])
        for e in d['elements']:
            k = (e['type'], e['id']); old = B.get(k)
            if not old or len(json.dumps(e)) > len(json.dumps(old)): B[k] = e
    return B, stamp


def sampler():
    import rasterio
    T = []
    for e in (126, 127):
        with rasterio.open(RAW / f'dem/E{e}.tif') as q: T.append((q.transform, q.read(1)))
    def f(x, z):
        x, z = np.asarray(x, float), np.asarray(z, float); la, lo = O[0] - z / KY, O[1] + x / KX; out = np.zeros(la.shape)
        for (t, d), m in zip(T, (lo < 127, lo >= 127)): out = np.where(m, nd.map_coordinates(d, [(la - t.f) / t.e - .5, (lo - t.c) / t.a - .5], order=1, mode='nearest'), out)
        return out
    return f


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


def raster(polys, lines=()):
    """polys: [[(점들, 'outer'|'inner')]], lines: [(점들, 폭 m)] → 5m 칸 표"""
    acc = np.zeros((H * SS, W * SS), bool); q = CELL / SS
    for rs in polys:
        a = np.array([p for r, _ in rs for p in r]) if rs else np.zeros((0, 2))
        if not len(a): continue
        i0, j0 = max(0, int((a[:, 0].min() - X0) / q) - 1), max(0, int((a[:, 1].min() - Z0) / q) - 1); i1, j1 = min(W * SS, int((a[:, 0].max() - X0) / q) + 3), min(H * SS, int((a[:, 1].max() - Z0) / q) + 3)
        if i1 <= i0 or j1 <= j0: continue
        im = Image.new('1', (i1 - i0, j1 - j0)); d = ImageDraw.Draw(im)
        for r, role in rs:
            if len(r) > 2: d.polygon([((x - X0) / q + .5 - i0, (z - Z0) / q + .5 - j0) for x, z in r], fill=1 if role == 'outer' else 0)
        acc[j0:j1, i0:i1] |= np.asarray(im)
    if lines:
        im = Image.new('1', (W * SS, H * SS)); d = ImageDraw.Draw(im)
        for g, w in lines: d.line([((x - X0) / q, (z - Z0) / q) for x, z in g], fill=1, width=max(1, round(w / q)))
        acc |= np.asarray(im)
    return acc
down = lambda m: nd.uniform_filter(m.astype(np.float32), SS)[SS // 2::SS, SS // 2::SS][:H, :W]
def fill(v, ok):
    """ok 가 아닌 칸을 둘레 값으로 메운다. 가까운 값부터 쓰고 모자라면 넓게 본다"""
    out, left = np.where(ok, v, 0).astype(np.float32), ~ok
    for sg in (1.2, 2.5, 5, 10, 25):
        w = nd.gaussian_filter(ok.astype(np.float32), sg); a = nd.gaussian_filter(np.where(ok, v, 0).astype(np.float32), sg); hit = left & (w > .08); out[hit] = (a / np.maximum(w, 1e-6))[hit]; left &= ~hit
    if left.any(): j, i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); out[left] = v[j[left], i[left]]
    return out


def profile(dem):
    """길 높이: 길 둘레 고도를 넓게 고르고, 다리와 고가가 섞인 곳은 설정의 값으로 바꾼다"""
    tx, tz = np.gradient(SX), np.gradient(SZ); l = np.hypot(tx, tz); tx, tz = tx / l, tz / l
    y = np.median([dem(SX - tz * o, SZ + tx * o) for o in (-8, 0, 8)], axis=0) - .4
    y = nd.percentile_filter(y, 35, 21); y = nd.gaussian_filter1d(y, 9, mode='nearest')
    for f in CFG['fix']:
        a, b = f[0][0], f[-1][0]; m = (S >= a) & (S <= b); y[m] = np.interp(S[m], *zip(*f))
        for e, dy in ((a, np.interp(a, S, y) - y[max(0, int(a / 10) - 1)]), (b, 0)): pass
    # 바꾼 곳의 이음매를 넓게 고른다. 고개는 덜 고른다
    soft, tight = nd.gaussian_filter1d(y, 7, mode='nearest'), nd.gaussian_filter1d(y, 2.5, mode='nearest'); k = np.clip(np.minimum(S - mv(39100), mv(41000) - S) / 150, 0, 1); y = soft * (1 - k) + tight * k
    return y


def land():
    B, stamp = load(); dem = sampler(); gx, gz = X0 + np.arange(W) * CELL, Z0 + np.arange(H) * CELL; GX, GZ = np.meshgrid(gx, gz); D = dem(GX, GZ).astype(np.float32); print('격자', W, H, '노선', SEG[-1].round(1))
    tagged = lambda **kv: [rings(e) for e in B.values() if any(e.get('tags', {}).get(k) in v for k, v in kv.items()) and (e.get('geometry') and len(e['geometry']) > 3 or e.get('members'))]
    water = raster([rings(e) for e in B.values() if e.get('tags', {}).get('natural') == 'water' and (e.get('geometry') or e.get('members')) and e['tags'].get('water') not in ('wastewater', 'pool', 'basin', 'fountain', 'reflecting_pool') and e['tags'].get('intermittent') != 'yes'])
    sd = ((nd.distance_transform_edt(~water) - nd.distance_transform_edt(water)) * CELL / SS).astype(np.float32); sd = nd.gaussian_filter(sd, 1)[SS // 2::SS, SS // 2::SS][:H, :W]
    dr, ir = TREE.query(np.c_[GX.ravel(), GZ.ravel()], distance_upper_bound=4000); dr = dr.reshape(H, W); ns = S[np.minimum(ir, len(S) - 1)].reshape(H, W)
    # --- 건물·다리를 걷어 낸 땅 ---
    b = [rings(e) for e in B.values() if e.get('tags', {}).get('building', 'no') != 'no' and (e.get('geometry') or e.get('members'))]
    up = [(geo(e['geometry']), 34 if 'railway' in e['tags'] or e['tags']['highway'] in WIDTH or e['tags']['highway'] in SAME else 14) for e in B.values() if e['type'] == 'way' and e.get('geometry') and e.get('tags', {}).get('bridge', 'no') != 'no' and ('highway' in e['tags'] or 'railway' in e['tags'])]
    bm = nd.binary_dilation(raster(b), iterations=3)[SS // 2::SS, SS // 2::SS][:H, :W]; um = nd.binary_dilation(raster([], up), iterations=2)[SS // 2::SS, SS // 2::SS][:H, :W]
    urban = down(raster(tagged(landuse=['residential', 'commercial', 'industrial', 'construction', 'retail']))) > .5; far = urban & (dr > 650); low = nd.percentile_filter(D, 25, 9); src = np.where(far, nd.gaussian_filter(low, 1.5), D)
    ok = ~(bm | um) & (sd > 0); land = fill(src, ok); print('메운 땅', round(float((~ok & (sd > 0)).mean()), 3))
    ry = profile(dem); wl = lambda s: np.interp(unmove(s), [0, 16000, 17500, 20000, 21500, 33500, 34500, 38500, 39500, 45000, 45600], [2.5, 2.5, 3, 3, 3.5, 3.5, 4, 4, 4.5, 4.5, 5.5]); WL = wl(ns); WL[~np.isfinite(dr)] = 3
    hill = np.clip((nd.gaussian_filter(land, 3) - 24) / 14, 0, 1); land = nd.gaussian_filter(land, 1.3) * (1 - hill) + nd.gaussian_filter(land, .7) * hill
    yy = ry[np.minimum(ir, len(S) - 1)].reshape(H, W); kk = np.where(np.isfinite(dr), np.clip((34 - dr) / 24, 0, 1), 0); land = land * (1 - kk) + yy * kk
    land = np.maximum(land, WL + np.clip(sd * .14, .2, 1.4)); height = np.where(sd > 0, land, WL + np.maximum(sd * .22, -6))
    # --- 지표 분류 ---
    slope = np.hypot(*np.gradient(nd.gaussian_filter(land, 1.5), CELL)); cls = np.zeros((H, W), np.uint8); cls[(slope > .16) | (land > 70)] = 1
    AREA = [('wood', dict(natural=['wood'], landuse=['forest'])), ('farm', dict(landuse=['farmland', 'greenhouse_horticulture', 'orchard'])), ('urban', dict(landuse=['residential', 'commercial', 'industrial', 'construction', 'railway', 'retail'])),
            ('park', dict(landuse=['grass', 'recreation_ground', 'cemetery'], leisure=['park', 'garden', 'playground', 'golf_course'])), ('pitch', dict(leisure=['pitch', 'track'])), ('wet', dict(natural=['wetland']))]
    for i, v in ((3, 5), (0, 1), (2, 3), (1, 2), (5, 4)): cls[down(raster(tagged(**AREA[i][1]))) > .5] = v
    cls[sd < 0] = 6
    np.savez_compressed(FULL / 'land.npz', land=land, sd=sd, ry=ry, dsm=D, cls=cls, dr=np.minimum(dr, 4000).astype(np.float32), wl=WL.astype(np.float32))
    with open(FULL / 'terrain.bin', 'wb') as f: f.write(np.round(height * 10).astype('<i2').tobytes()); f.write(np.clip(np.round(sd) + 128, 0, 255).astype(np.uint8).tobytes()); f.write(cls.tobytes())
    # --- 벡터 ---
    inb = lambda g: any(X0 < x < X1 and Z0 < z < Z1 for x, z in g); rw = set(LINE['ref']); roads, rails, builds, areas = [], [], [], []
    at = lambda a, x, z: a[min(H - 1, max(0, round((z - Z0) / CELL))), min(W - 1, max(0, round((x - X0) / CELL)))]
    guess = 0
    for e in B.values():
        t = e.get('tags', {})
        if t.get('building', 'no') != 'no' and t.get('building:part') is None and (e.get('geometry') or e.get('members')):
            for r, role in rings(e):
                if role != 'outer' or len(r) < 4 or not inb(r): continue
                q = np.array(r[:-1]); c = q.mean(0); lv = num(t.get('building:levels')); ht = num(t.get('height'))
                if not lv and ht: lv = round(ht / 3)
                if not lv and t['building'] not in ('roof', 'greenhouse', 'house', 'shed'):
                    # 층수가 없으면 고도 자료의 지붕에서 땅을 뺀 높이로 어림한다
                    hh = max(at(D, *(c + (p - c) * .5)) for p in q[:: max(1, len(q) // 6)]) - at(land, *c); lv = round(max(0, hh) * 1.15 / 3); guess += 1
                builds.append({'l': int(lv), 'k': t['building'], 'n': '', 'p': r1(q), 'id': e['id']})
        if e['type'] != 'way' or not e.get('geometry'): continue
        g = geo(e['geometry'])
        if not inb(g): continue
        tun = t.get('tunnel') in ('yes', 'building_passage', 'culvert') or t.get('covered') == 'yes'; br = t.get('bridge', 'no') != 'no'
        if 'highway' in t and e['id'] not in rw and t.get('area') != 'yes' and not tun and not br and t['highway'] not in ('proposed', 'construction', 'corridor', 'platform', 'steps'): roads.append({'k': SAME.get(t['highway'], t['highway']), 'b': 0, 'n': t.get('name', ''), 'l': int(num(t.get('lanes'))), 'p': r1(g)})
        if t.get('railway') in ('rail', 'subway', 'light_rail') and not t.get('service') and not tun and not br and t['railway'] == 'rail': rails.append({'b': 0, 't': 0, 'p': r1(g)})
    for k, sel in AREA:
        for rs in tagged(**sel):
            q = [r1(r) for r, _ in rs if len(r) > 2 and inb(r)]
            if q: areas.append({'k': k, 'r': q})
    streams = [r1(geo(e['geometry'])) for e in B.values() if e.get('tags', {}).get('waterway') in ('stream', 'ditch', 'drain') and e['type'] == 'way' and e.get('geometry') and e['tags'].get('tunnel', 'no') == 'no']
    peaks = [{'n': e['tags']['name'], 'ele': num(e['tags'].get('ele')), 'p': [round(v, 1) for v in xy(e['lat'], e['lon'])]} for e in B.values() if e.get('tags', {}).get('natural') == 'peak' and e['tags'].get('name') and 'lat' in e]
    flags = [0] + [int(B.get(('way', r), {}).get('tags', {}).get('bridge', 'no') != 'no') for r in LINE['ref']]
    # 44번 자료: OSM 의 샛강 다리 앞부분(12707~12736m)은 산울타리와 땅이 이어진 둑이다
    flags = [0 if mv(12700) < SEG[k] < mv(12745) else f for k, f in enumerate(flags)]
    # 114번 자료: 성내천 다리는 그 자리에서 10m 앞에서 시작하고, 그 앞은 옹벽 밑의 땅이다
    flags = [0 if mv(33343) < SEG[k] < mv(33354) else f for k, f in enumerate(flags)]
    dump({'license': 'ODbL-1.0, (c) OpenStreetMap contributors', 'osmTimestamp': stamp, 'origin': O, 'grid': {'x0': X0, 'z0': Z0, 'cell': CELL, 'w': W, 'h': H}, 'waterLevel': 3,
          'route': {'p': [round(v, 2) for a, y in zip(PTS, np.interp(SEG, S, ry)) for v in (a[0], y, a[1])], 'bridge': flags}, 'roads': roads, 'rails': rails, 'buildings': builds, 'areas': areas, 'streams': streams, 'peaks': peaks}, FULL / 'vector.json')
    dump({'osm3s': {'timestamp_osm_base': stamp}, 'elements': [e for e in B.values() if any(k in e.get('tags', {}) for k in ('amenity', 'tourism', 'leisure', 'man_made', 'highway', 'barrier', 'information')) and (e['type'] == 'node' or e.get('tags', {}).get('amenity') or e.get('tags', {}).get('leisure') == 'picnic_table')]}, FULL / 'spots-src.json')
    subprocess.run([sys.executable, '-I', str(HERE / 'prepare_spots.py'), str(FULL / 'spots-src.json'), str(FULL / 'vector.json')], check=True)
    i = np.flatnonzero(np.diff(np.r_[0, flags, 0])); print('다리', [(round(SEG[a - 1]), round(SEG[b - 1])) for a, b in zip(i[::2], i[1::2])], '건물', len(builds), '높이를 고도로 어림', guess)
    g = np.gradient(ry, 10) * 100; print('경사 최대', g.max().round(1), g.min().round(1), '누적 상승', np.maximum(np.diff(ry), 0).sum().round(0), '고개', ry.max().round(1), S[ry.argmax()])
    v = nd.uniform_filter1d(g, 10); bad = np.flatnonzero((np.abs(v) > 2) & ((S < mv(39000)) | (S > mv(41000)))); print('100m 평균 경사 2% 넘는 곳(고개 밖)', sorted({int(S[k] // 100 * 100) for k in bad}))


def resamp(g, st):
    g = np.asarray(g); sg = np.r_[0, np.cumsum(np.hypot(*np.diff(g, axis=0).T))]; q = np.linspace(0, sg[-1], max(2, int(sg[-1] / st) + 1)); return list(zip(np.interp(q, sg, g[:, 0]), np.interp(q, sg, g[:, 1])))


def spans():
    """다리와 고가: 이어진 선을 그래프로 보고, 땅에 닿는 끝과 넘어가는 것의 높이에서 5% 이하 경사로 이어 상판 높이를 푼다"""
    B, _ = load(); q = np.load(FULL / 'land.npz'); land, sd, ry, dr, WL = (q[k] for k in ('land', 'sd', 'ry', 'dr', 'wl'))
    at = lambda a, x, z: float(nd.map_coordinates(a, [[(z - Z0) / CELL], [(x - X0) / CELL]], order=1, mode='nearest')[0])
    big = CFG.get('river', {}); ways = []
    for e in B.values():
        t = e.get('tags', {})
        if e['type'] != 'way' or not e.get('geometry') or t.get('bridge', 'no') == 'no' or e['id'] in set(LINE['ref']): continue
        rail = t.get('railway') in ('rail', 'subway', 'light_rail'); hw = SAME.get(t.get('highway'), t.get('highway'))
        if not rail and hw not in WIDTH and hw not in ('footway', 'cycleway', 'pedestrian', 'residential', 'service', 'unclassified'): continue
        g = geo(e['geometry']); d = min(TREE.query(np.array(g))[0])
        if d > (2600 if rail or hw in WIDTH and not hw.endswith('_link') else 900 if hw in WIDTH else 260): continue
        lanes = num(t.get('lanes')); w = 4.6 if rail else max(WIDTH.get(hw, 0) and WIDTH[hw] + 1, lanes * 3.3 + 1.6) if hw in WIDTH else 5 if hw in ('residential', 'service', 'unclassified') else 3.4
        ways.append({'id': e['id'], 'rail': rail, 'w': w, 'n': t.get('bridge:name') or t.get('name') or '', 'layer': int(num(t.get('layer')) or 1), 'g': g, 'link': str(t.get('highway')).endswith('_link'), 'nodes': e['nodes'], 'minor': not rail and hw not in WIDTH})
    # 큰 다리에 붙은 보도는 다리 폭에 넣은 것으로 본다
    body = cKDTree(np.array([p for w in ways if not w['minor'] for p in resamp(w['g'], 12)])); ways = [w for w in ways if not (w['minor'] and w['n'] not in ('선유교', '잠수교') and np.median(body.query(np.array(resamp(w['g'], 12)))[0]) < 17)]
    ground = set()
    for e in B.values():
        t = e.get('tags', {})
        if e['type'] == 'way' and t.get('bridge', 'no') == 'no' and ('highway' in t or 'railway' in t) and t.get('tunnel', 'no') == 'no': ground.update((n, 'railway' in t) for n in (e['nodes'][0], e['nodes'][-1]))
    # 12m 점으로 나눈 그래프
    N, idx, E, chains, low, rail_ = [], {}, [], [], [], []
    def node(p, key=None):
        if key is not None and key in idx: return idx[key]
        N.append(p); low.append(-1e9)
        if key is not None: idx[key] = len(N) - 1
        return len(N) - 1
    for w in ways:
        g = np.array(w['g']); sg = np.r_[0, np.cumsum(np.hypot(*np.diff(g, axis=0).T))]; L = sg[-1]
        if L < 1: continue
        cuts = sorted({0, L, *[sg[i] for i, n in enumerate(w['nodes']) if 0 < i < len(sg) - 1 and i < len(sg)]}); fine = [0.0]
        for a, b in zip(cuts, cuts[1:]):
            m = max(1, math.ceil((b - a) / 12)); fine += [a + (b - a) * (k + 1) / m for k in range(m)]
        ids = []
        for s in fine:
            j = int(np.argmin(np.abs(sg - s))); key = (w['nodes'][j], w['rail']) if abs(sg[j] - s) < .01 and len(w['nodes']) == len(sg) else None
            ids.append(node((float(np.interp(s, sg, g[:, 0])), float(np.interp(s, sg, g[:, 1]))), key))
        w['ids'] = ids; E += [(a, b, w['rail']) for a, b in zip(ids, ids[1:])]
    pts = np.array(N); y0 = np.array([at(land, *p) for p in N]); hit_d, hit_i = TREE.query(pts); shore = np.array([at(sd, *p) for p in N]); wl = np.array([at(WL, *p) for p in N])
    tan = np.zeros((len(N), 2))
    for a, b, _ in E:
        u = pts[b] - pts[a]; u = u / (np.hypot(*u) or 1)
        for i in (a, b): tan[i] += u if tan[i] @ u >= 0 else -u
    tan /= np.maximum(np.hypot(*tan.T), 1e-6)[:, None]; lay = np.zeros(len(N)); own = np.zeros(len(N), int) - 1; minor = np.zeros(len(N), bool)
    for k, w in enumerate(ways):
        for i in w.get('ids', []): lay[i] = max(lay[i], w['layer']); own[i] = k; minor[i] = w['minor']
    free = y0 + .3; anchored = np.zeros(len(N), bool)
    for (n, r), i in idx.items():
        if (n, r) in ground: anchored[i] = True
    lo = np.where(anchored, free, free + .5)
    river = (shore < -45); lo = np.where(river & minor, np.maximum(lo, wl + 4), lo)
    over = (hit_d < 7) & ~anchored; lo = np.where(over, np.maximum(lo, ry[np.minimum(hit_i, len(ry) - 1)] + 6.6), lo)
    # 이름으로 높이를 정한 다리(잠수교 등)
    for k, w in enumerate(ways):
        for nm, h in big.items():
            if nm in w['n'] and nm:
                for i in w['ids']:
                    if shore[i] < -5: lo[i] = wl[i] + h
    roadpts = [(geo(e['geometry'])) for e in B.values() if e['type'] == 'way' and e.get('geometry') and SAME.get(e.get('tags', {}).get('highway'), e.get('tags', {}).get('highway')) in WIDTH and e['tags'].get('bridge', 'no') == 'no' and e['tags'].get('tunnel', 'no') == 'no']
    from scipy.sparse import coo_matrix
    dense = np.array([p for g in roadpts for a, b in zip(g, g[1:]) for p in [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.arange(0, 1, 10 / max(10, math.dist(a, b)))]]); rd, _ = cKDTree(dense).query(pts); lo = np.where((rd < 7) & ~anchored & (shore > 0), np.maximum(lo, y0 + 5.6), lo)
    A = [[] for _ in N]
    for a, b, r in E: d = max(.5, math.dist(N[a], N[b])); A[a].append((b, d, r)); A[b].append((a, d, r))
    import heapq
    def cone(lo):
        y = lo.copy(); q = [(-v, i) for i, v in enumerate(y)]; heapq.heapify(q)
        while q:
            v, i = heapq.heappop(q); v = -v
            if v < y[i] - 1e-6: continue
            for j, d, r in A[i]:
                t = v - d * (.025 if r else .05)
                if t > y[j] + 1e-4: y[j] = t; heapq.heappush(q, (-t, j))
        return y
    # 강 위 상판: 물 위에서 이어진 덩어리마다 노선에 가장 가까운 자리의 거리로 CFG.deck 을 찾는다
    fix = np.zeros(len(N), bool); skip = [i for w in ways if w['link'] or w['minor'] or any(k in w['n'] for k in CFG['cap']) for i in w.get('ids', [])]; main = np.zeros(len(N), bool); main[[i for w in ways if not (w['link'] or w['minor'] or any(k in w['n'] for k in CFG['cap'])) for i in w.get('ids', [])]] = True
    wetn = main & (shore < -20); done = np.zeros(len(N), bool)
    for i0 in np.flatnonzero(wetn):
        if done[i0]: continue
        done[i0] = True; q, comp = [i0], [i0]
        while q:
            for j, _, _ in A[q.pop()]:
                if wetn[j] and not done[j]: done[j] = True; q.append(j); comp.append(j)
        c = np.array(comp); near_ = c[np.argmin(hit_d[c])]; s = S[hit_i[near_]]; rl = any(r for _, _, r in A[near_])
        row = min((r for r in CFG['deck'] if len(r) < 3 or bool(r[2]) == rl), key=lambda r: abs(r[0] - s))
        if abs(row[0] - s) < 260:
            fix[c] = True; v = row[1]
            if isinstance(v, list): e = hit_d[c]; e = np.minimum(e, e.max() - e); lo[c] = np.interp(e, *zip(*v))  # 강가에서 가운데로 갈수록 높아지는 다리: [[노선에서 잰 거리, 해발], ...]
            else: lo[c] = v
    # 땅에 닿는 끝과 강 위 상판 사이는 곧은 경사로 잇는다(고정한 점 사이의 조화함수)
    from scipy.sparse import lil_matrix
    from scipy.sparse.linalg import spsolve
    hold = fix | anchored | (np.array([len(a) for a in A]) < 2); Q = lil_matrix((len(N),) * 2); rhs = np.zeros(len(N)); base = np.where(fix, lo, np.where(anchored, free, free + 1))
    for i in range(len(N)):
        if hold[i] or not A[i]: Q[i, i] = 1; rhs[i] = base[i]; continue
        for j, d, _ in A[i]: Q[i, i] += 1 / d; Q[i, j] -= 1 / d
    for s, l, h in CFG.get('hold', []):  # 참고 자료에서 잰 진입로 높이
        k = min(int(s // 10), len(S) - 2); u = np.array([SX[k + 1] - SX[k], SZ[k + 1] - SZ[k]]); u /= np.hypot(*u); c = np.array([SX[k], SZ[k]]) + u * (s - S[k]) + np.array([-u[1], u[0]]) * l; d = np.where(main | minor, 1e9, np.hypot(*(pts - c).T)); i = int(np.argmin(d)); print('고정', s, l, h, f'{d[i]:.1f}m'); Q[i] = 0; Q[i, i] = 1; rhs[i] = h
    slope = spsolve(Q.tocsr(), rhs); lo = np.maximum(lo, np.where(minor, lo, slope))
    y = cone(lo)
    # 서로 겹쳐 지나는 다리: 위층을 아래층보다 6m 위로
    T = cKDTree(pts); near = T.query_ball_point(pts, 7.5)
    for _ in range(4):
        n = 0; new = lo.copy()
        for i, l in enumerate(near):
            for j in l:
                if own[i] != own[j] and lay[i] > lay[j] and not fix[i] and abs(tan[i, 0] * tan[j, 1] - tan[i, 1] * tan[j, 0]) > .35 and new[i] < y[j] + 6 and not anchored[i]:
                    if not any(j == k for k, _, _ in A[i]) and not set(ways[own[i]]['nodes']) & set(ways[own[j]]['nodes']): new[i] = y[j] + 6; n += 1
        lo = np.maximum(lo, new); y = cone(lo)
        if not n: break
    I = np.array([a for a, _, _ in E]); J = np.array([b for _, b, _ in E]); deg = np.bincount(np.r_[I, J], minlength=len(N)); M = coo_matrix((np.ones(2 * len(E)), (np.r_[I, J], np.r_[J, I])), shape=(len(N),) * 2).tocsr()
    for _ in range(60): z = (M @ y / np.maximum(deg, 1) + y) / 2; y = np.where(anchored & (y < free + .4), y, np.maximum(z, np.maximum(lo - .8, free - .2)))
    # 이름으로 정한 높이를 넘지 않게 누르고, 거기서 6% 로만 올라가게 한다
    cap = np.where(fix, lo, 1e9)
    for w in ways:
        h = next((h for nm, h in CFG['cap'].items() if nm in w['n']), None)
        for i in w.get('ids', []):
            if h and (shore[i] < -25 or '노량대교' in w['n']): cap[i] = wl[i] + h
    q_ = [(float(c), i) for i, c in enumerate(cap) if c < 1e8]; heapq.heapify(q_)
    while q_:
        v, i = heapq.heappop(q_)
        if v > cap[i] + 1e-6: continue
        for j, d, r in A[i]:
            t = max(v + d * (.03 if r else .06), y0[j] + .3)
            if t < cap[j] - 1e-4 and t < 60: cap[j] = t; heapq.heappush(q_, (t, j))
    y = np.maximum(np.minimum(y, cap), np.where(shore < -25, -1e9, free - .2))
    # --- 이어 붙여 낸다 ---
    segs = [dict(w, p=[(N[i][0], float(y[i]), N[i][1]) for i in w['ids']], a=w['ids'][0], b=w['ids'][-1]) for w in ways if w.get('ids')]
    ends = {}
    for k, s in enumerate(segs): ends.setdefault(s['a'], []).append(k); ends.setdefault(s['b'], []).append(k)
    used, out = set(), []
    def grow(k, i):
        """k 의 끝 i 에서 곧게 이어지는 다음 선"""
        def way(q): a, b = (q['p'][0], q['p'][min(3, len(q['p']) - 1)]) if q['a'] == i else (q['p'][-1], q['p'][max(0, len(q['p']) - 4)]); v = np.array([b[0] - a[0], b[2] - a[2]]); return v / (np.hypot(*v) or 1)
        if not segs[k]['link'] and not segs[k]['minor'] and len(ends[i]) > 2:  # 진입로가 붙는 자리: 곧게 이어지는 본선만 잇는다
            c = sorted((float(way(segs[k]) @ way(segs[j])), j) for j in ends[i] if j != k and j not in used and segs[j]['rail'] == segs[k]['rail'] and not segs[j]['link'] and not segs[j]['minor']); return c[0][1] if c and c[0][0] < -.94 else None
        c = [j for j in ends[i] if j != k and j not in used and segs[j]['rail'] == segs[k]['rail'] and abs(segs[j]['w'] - segs[k]['w']) < 4.5 and not segs[j]['minor'] ^ segs[k]['minor']]; return c[0] if len(ends[i]) == 2 and c else None
    for k, s in enumerate(segs):
        if k in used: continue
        used.add(k); p, w, names, head, tail = list(s['p']), s['w'], [s['n']], s['a'], s['b']; kk = k
        while (j := grow(kk, tail)) is not None: used.add(j); t = segs[j]; q = t['p'] if t['a'] == tail else t['p'][::-1]; tail = t['b'] if t['a'] == tail else t['a']; p += q[1:]; names.append(t['n']); w = max(w, t['w']); kk = j
        kk = k
        while (j := grow(kk, head)) is not None: used.add(j); t = segs[j]; q = t['p'] if t['b'] == head else t['p'][::-1]; head = t['a'] if t['b'] == head else t['b']; p = q[:-1] + p; names.append(t['n']); w = max(w, t['w']); kk = j
        L = sum(math.dist(a[::2], b[::2]) for a, b in zip(p, p[1:]))
        if L < 14: continue
        d, i = TREE.query(np.array([(a[0], a[2]) for a in p])); wet = sum(at(sd, a[0], a[2]) < -5 for a in p) / len(p)
        # 노선을 넘는 자리: 노선 양쪽에 모두 걸치면 그 노선 거리
        cross = None
        for (a, b), (ia, ib) in zip(zip(p, p[1:]), zip(i, i[1:])):
            for m in range(max(1, min(ia, ib) - 3), min(len(S) - 1, max(ia, ib) + 3)):
                p1, p2 = np.array([a[0], a[2]]), np.array([b[0], b[2]]); q1, q2 = np.array([SX[m], SZ[m]]), np.array([SX[m + 1], SZ[m + 1]]) if m + 1 < len(S) else np.array([SX[m], SZ[m]])
                c = lambda o, u, v: (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0])
                if c(p1, p2, q1) * c(p1, p2, q2) < 0 and c(q1, q2, p1) * c(q1, q2, p2) < 0: cross = float(S[m]); break
            if cross: break
        out.append({'n': max(set(names), key=names.count), 'w': round(w, 1), 'rail': int(s['rail']), 'x': cross and round(cross), 'L': round(L), 'wet': round(wet * L), 'd': round(float(d.min())), 'p': [round(v, 1) for a in p for v in a], 'm': int(s['minor'])})
    dump(out, FULL / 'spans.json'); print('다리', len(out), '노선을 넘는 것:')
    for q in sorted([q for q in out if q['x']], key=lambda q: q['x']): ys = q['p'][1::3]; print(f"  {q['x']} {q['n'] or '-'} 폭{q['w']} {'철도' if q['rail'] else ''} 길이{q['L']} 물위{q['wet']} 높이{min(ys)}~{max(ys)}")


def images():
    import prepare_imagery as im
    from rasterio.enums import Resampling
    s = CFG['sentinel']; im.BASE, im.AUTUMN, im.SUMMER, im.PINE = s['base'], s['autumn'], s['summer'], None; v, grid, origin = im.grid_of(FULL); tgt = im.target(grid, origin, 7.5)
    # 땅 그림은 여름 영상이다. 어두운 물과 밝은 지붕이 많아 땅만 보고 밝기를 맞춘다
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as x: rgb = np.stack(list(x.map(lambda b: im.warp(f"{s['base']}/{s['summer']}/{b}.tif", tgt)[0], ('B04', 'B03', 'B02'))))
    im.save(im.look(rgb), FULL / 'ground.webp', 90); im.classify(FULL, v, grid, origin)
    dump(dict(source='Copernicus Sentinel-2 L2A', scene=s['summer'].split('/')[-1], date=s['date'], resolution=10, credit='Contains modified Copernicus Sentinel data 2025'), FULL / 'ground.json')


def rect4(q):
    """윤곽을 둘러싼 가장 작은 네모"""
    q = np.asarray(q); best = None
    for a, b in zip(q, np.roll(q, -1, 0)):
        d = b - a; l = np.hypot(*d)
        if l < 1: continue
        u = d / l; n = np.array([-u[1], u[0]]); s, t = q @ u, q @ n; A = np.ptp(s) * np.ptp(t)
        if best is None or A < best[0]: best = (A, [u * i + n * j for i, j in ((s.min(), t.min()), (s.max(), t.min()), (s.max(), t.max()), (s.min(), t.max()))])
    return best[1] if best else q


def thin(p, tol):
    """더글러스-포이커로 점을 줄인다(닫힌 윤곽은 가장 먼 두 점으로 나눈다)"""
    def dp(a):
        if len(a) < 3: return a
        s, e = a[0], a[-1]; d = e - s; l = np.hypot(*d) or 1; h = np.abs((a[:, 0] - s[0]) * d[1] - (a[:, 1] - s[1]) * d[0]) / l if l > .1 else np.hypot(*(a - s).T); k = int(h.argmax()); return np.vstack([dp(a[:k + 1])[:-1], dp(a[k:])]) if h[k] > tol else np.array([s, e])
    return dp(np.asarray(p, float))


def cut():
    v = json.load(open(FULL / 'vector.json')); sp = json.load(open(FULL / 'spans.json')); n = W * H; raw = (FULL / 'terrain.bin').read_bytes(); q = np.load(FULL / 'land.npz')
    hh = np.frombuffer(raw, '<i2', n).reshape(H, W); sh = np.frombuffer(raw, np.uint8, n, n * 2).reshape(H, W); cv = np.frombuffer(raw, np.uint8, n, n * 3).reshape(H, W); img = Image.open(FULL / 'ground.webp').convert('RGB') if (FULL / 'ground.webp').exists() else None
    L = math.floor(SEG[-1] / STEP) * STEP; k = max(1, round(L / CFG['part'])); edges = [round(L * i / k / 40) * 40 for i in range(k)] + [L]; parts = []; M = CFG['margin']; ov = CFG['overlap']
    B = []; gone = [xy(*p) for p in CFG['replace']]
    for b in v['buildings']:
        a = np.array(b['p']).reshape(-1, 2)
        if any(math.dist(a.mean(0), p) < 45 for p in gone): continue
        d = float(TREE.query(a)[0].min()); area = abs(np.dot(a[:, 0], np.roll(a[:, 1], 1)) - np.dot(a[:, 1], np.roll(a[:, 0], 1))) / 2; lv = b['l'] or (12 if b['k'] == 'apartments' and area > 350 else 4 if b['k'] == 'apartments' else 2)
        if d < 260: pts = thin(np.vstack([a, a[:1]]), .5)[:-1]
        elif d < 700 and (lv >= 4 or area > 350): pts = rect4(a) if area > .72 * abs(np.ptp(a[:, 0]) * np.ptp(a[:, 1])) or len(a) < 7 else thin(np.vstack([a, a[:1]]), 3)[:-1]
        elif lv >= 14: pts = rect4(a) if lv < 35 else thin(np.vstack([a, a[:1]]), 2.5)[:-1]
        else: continue
        if len(pts) < 3 or area < 12: continue
        B.append(({'l': int(b['l']), 'k': b['k'], 'n': '', 'p': [round(float(c), 1) for p in pts for c in p]}, a.mean(0), d))
    keep = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'trunk_link', 'primary_link'}
    R = []
    for r in v['roads']:
        a = np.array(r['p']).reshape(-1, 2); d = float(TREE.query(a)[0].min())
        if d < (330 if r['k'] in keep else 170 if r['k'] in ('cycleway', 'service', 'residential', 'unclassified', 'secondary_link', 'tertiary_link') else 75) or (r['k'] in ('trunk', 'primary') and d < 1500): R.append({**r, 'n': '', 'p': r1(thin(a, .35 if d < 330 else 3))})
    A = [{'k': a['k'], 'r': [r1(thin(np.array(r).reshape(-1, 2), 2)) for r in a['r'] if len(r) > 5]} for a in v['areas'] if a['k'] in ('pitch', 'farm') and TREE.query(np.array(a['r'][0]).reshape(-1, 2))[0].min() < 800]
    for i in range(k):
        a, b = edges[i], edges[i + 1]; sa, sb = max(0, a - ov), min(L, b + ov); ss = np.arange(sa, sb + 1, 10); X, Zz = np.interp(ss, SEG, P[:, 0]), np.interp(ss, SEG, P[:, 1])
        i0, i1 = max(0, int((X.min() - M - X0) / CELL)), min(W - 1, int((X.max() + M - X0) / CELL)); j0, j1 = max(0, int((Zz.min() - M - Z0) / CELL)), min(H - 1, int((Zz.max() + M - Z0) / CELL))
        bx = (X0 + i0 * CELL, Z0 + j0 * CELL, X0 + i1 * CELL, Z0 + j1 * CELL); d = OUT / f'p{i + 1}'; d.mkdir(exist_ok=True); T = cKDTree(np.c_[X, Zz])
        hit = lambda p: max(p[0::2]) > bx[0] and min(p[0::2]) < bx[2] and max(p[1::2]) > bx[1] and min(p[1::2]) < bx[3]; near = lambda p: float(T.query(np.array(p).reshape(-1, 2))[0].min())
        # 물 높이는 조각마다 하나다. 고도 자료의 수면이 상류로 갈수록 0.5m 씩 높아지는 것을 따른다
        win = np.s_[j0:j1 + 1, i0:i1 + 1]; wet = (q['sd'][win] < 0) & (q['dr'][win] < 1500); wl = round(float(np.median(q['wl'][win][wet])), 1); hc = hh[win].copy(); fix = q['sd'][win] <= 0; hc[fix] = np.round((wl + np.maximum(q['sd'][win][fix] * .22, -6)) * 10); hc = np.where(fix, hc, np.maximum(hc, np.round((wl + np.clip(q['sd'][win] * .14, .2, 1.4)) * 10)))
        S3 = [{k2: c for k2, c in s.items() if k2 not in ('d', 'L')} for s in sp if hit([c for t in zip(s['p'][0::3], s['p'][2::3]) for c in t]) and near([c for t in zip(s['p'][0::3], s['p'][2::3]) for c in t]) < (2300 if s['wet'] > 200 else 1300 if not s['m'] and s['w'] > 9 else 600 if not s['m'] else 180)]
        # 본선과 나란히 붙은 짧은 찻길 다리(샛강 등)는 겹쳐 지나는 것이 아니므로 본선 높이에 맞춘다
        RP = np.array(v['route']['p']).reshape(-1, 3); RT3 = cKDTree(RP[:, [0, 2]])
        for s in S3:
            q3 = np.array(s['p']).reshape(-1, 3); dd, ii = RT3.query(q3[:, [0, 2]])
            if s['x'] is None and not s['m'] and not s['rail'] and dd.max() < 24 and q3[:, 1].min() > RP[ii, 1].max() + 3: q3[:, 1] = RP[ii, 1]; s['p'] = [round(float(c), 1) for c in q3.ravel()]
        # 46번 뒤 주차장은 sections/hangang.ts 에서 벽돌 바닥 한 장으로 따로 깐다: 겹치는 아스팔트 윤곽과 그 안의 통로를 뺀다
        lot = np.array([-9405.6, 1716.8, -9339.9, 1687.5, -9286.8, 1680.6, -9249.7, 1681.8, -9223.7, 1692.9, -9201.1, 1714.8, -9173.0, 1752.2, -9175.6, 1787.4, -9253.3, 1784.7, -9453.7, 1767.2, -9489.7, 1763.7])
        def inlot(p):
            q, z, c = np.array(p).reshape(-1, 2), lot.reshape(-1, 2), 0
            for a, b in zip(z, np.roll(z, -1, 0)): c = c + ((a[1] > q[:, 1]) != (b[1] > q[:, 1])) * (q[:, 0] < (b[0] - a[0]) * (q[:, 1] - a[1]) / (b[1] - a[1] or 1) + a[0])
            n = int((c % 2 == 1).sum()); return n > 0 and n >= len(q) - 1
        R = [r for r in R if not (r['k'] == 'service' and inlot(r['p']))]
        out = {**{c: v[c] for c in ('license', 'osmTimestamp', 'origin')}, 'waterLevel': wl, 'grid': {'x0': bx[0], 'z0': bx[1], 'cell': CELL, 'w': i1 - i0 + 1, 'h': j1 - j0 + 1}, 'roads': [r for r in R if hit(r['p'])], 'rails': [r for r in v['rails'] if hit(r['p']) and near(r['p']) < 700], 'buildings': [c for c, m, _ in B if hit(c['p'])],
               'areas': [c for c in A if hit(c['r'][0])], 'streams': [c for c in v['streams'] if hit(c) and near(c) < 700], 'peaks': v['peaks'], 'spots': [c for c in v.get('spots', []) if near(c[1:]) < 160 and c != ['toilet', -10897.5, 922.4]], 'parking': [c for c in v.get('parking', []) if near(c) < 200 and not np.array_equal(c, lot)], 'spans': S3}
        with open(d / 'terrain.bin', 'wb') as f:
            for arr in (hc.astype('<i2'), sh[win], cv[win]): f.write(np.ascontiguousarray(arr).tobytes())
        if img:
            c = img.width / ((W - 1) * CELL); img.crop((round(i0 * CELL * c), round(j0 * CELL * c), round(i1 * CELL * c), round(j1 * CELL * c))).save(d / 'ground.webp', quality=84, method=6); (d / 'ground.json').write_text((FULL / 'ground.json').read_text())
        # canopy 단계가 적어 둔 나무 높이 표의 자리는 표(canopy.png)가 남아 있는 한 지킨다
        if (d / 'vector.json').exists() and (d / 'canopy.png').exists() and (cp := json.load(open(d / 'vector.json')).get('canopy')): out['canopy'] = cp
        dump(out, d / 'vector.json'); parts.append({'dir': f'p{i + 1}', 'from': a, 'to': b, 'span': [sa, sb]}); print(d.name, a, b, '물', wl, '격자', out['grid']['w'], out['grid']['h'], '건물', len(out['buildings']), '도로', len(out['roads']), '다리', len(S3), {f.name: f.stat().st_size // 1024 for f in d.iterdir()})
    RT = v['route']; dump({'license': v['license'], 'osmTimestamp': v['osmTimestamp'], 'origin': O, 'length': L, 'p': RT['p'], 'bridge': RT['bridge'], 'parts': parts}, OUT / 'route.json')


def canopy():
    """prepare_long.py 의 canopy 와 같은 방법: 노선 둘레 420m 를 5m 칸으로 줄인다. 건물 위에 잘못 잡힌 나무는 뺀다"""
    import rasterio
    from rasterio.warp import transform
    from rasterio.windows import from_bounds
    rt = json.load(open(OUT / 'route.json')); Mg, C, N = 420, 5, 4
    for p in rt['parts']:
        d = OUT / p['dir']; ss = np.arange(p['span'][0], p['span'][1] + 1, 10); X, Zz = np.interp(ss, SEG, P[:, 0]), np.interp(ss, SEG, P[:, 1]); a, b, c, e = math.floor((X.min() - Mg) / C) * C, X.max() + Mg, math.floor((Zz.min() - Mg) / C) * C, Zz.max() + Mg; w, h = int((b - a) / C), int((e - c) / C)
        GX, GZ = np.meshgrid(a + (np.arange(w * N) + .5) * C / N, c + (np.arange(h * N) + .5) * C / N); A = np.zeros(GX.shape, np.float32)
        for f in sorted(glob.glob(str(RAW / 'chm/*.tif'))):
            with rasterio.open(f) as src:
                E_, S_ = transform('EPSG:4326', src.crs, (O[1] + GX[0] / KX).tolist() + [O[1]] * len(GZ), [O[0]] * len(GX[0]) + (O[0] - GZ[:, 0] / KY).tolist()); E_, S_ = np.array(E_[:GX.shape[1]]), np.array(S_[GX.shape[1]:]); bb = src.bounds
                if E_.max() < bb.left or E_.min() > bb.right: continue
                win = from_bounds(E_.min(), S_.min(), E_.max(), S_.max(), src.transform).round_offsets().round_lengths(); q = src.read(1, window=win, boundless=True, fill_value=0).astype(np.float32); T = src.window_transform(win)
                if src.nodata is not None: q[q == src.nodata] = 0
                ci, ri = ((E_ - T.c) / T.a).astype(int), ((S_ - T.f) / T.e).astype(int); ok = np.outer((ri >= 0) & (ri < q.shape[0]), (ci >= 0) & (ci < q.shape[1])); A = np.maximum(A, np.where(ok, q[np.clip(ri, 0, q.shape[0] - 1)][:, np.clip(ci, 0, q.shape[1] - 1)], 0))
        vec = json.load(open(d / 'vector.json')); im = Image.new('1', (w * N, h * N)); dd = ImageDraw.Draw(im); t = lambda p: [((x - a) / C * N, (z - c) / C * N) for x, z in zip(p[0::2], p[1::2])]
        for q in vec['buildings']: dd.polygon(t(q['p']), fill=1, outline=1)
        for q in vec['spans']: dd.line([((x - a) / C * N, (z - c) / C * N) for x, z in zip(q['p'][0::3], q['p'][2::3])], fill=1, width=round((q['w'] + 6) / C * N))
        A[np.asarray(im)] = 0; Bk = A.reshape(h, N, w, N).transpose(0, 2, 1, 3).reshape(h, w, N * N); Hh, F = np.percentile(Bk, 90, axis=2), (Bk >= 3).mean(axis=2)
        gx, gz = np.meshgrid(a + (np.arange(w) + .5) * C, c + (np.arange(h) + .5) * C); far = cKDTree(np.c_[X, Zz]).query(np.c_[gx.ravel(), gz.ravel()], distance_upper_bound=Mg + 10)[0].reshape(h, w) > Mg; Hh[far] = 0; F[far] = 0
        Image.fromarray(np.dstack([np.clip(np.round(Hh * 2) * 4, 0, 255), np.round(F * 16) * 15.9, np.zeros_like(Hh)]).astype(np.uint8)).save(d / 'canopy.png', optimize=True)
        vec['canopy'] = {'x0': a, 'z0': c, 'cell': C, 'w': w, 'h': h}; dump(vec, d / 'vector.json'); print(d.name, w, h, '나무 칸', (F > .3).mean().round(3), (d / 'canopy.png').stat().st_size // 1024, 'KB')


def far():
    """조각 밖의 산과 시가지. 200m 칸의 높이(0.5m 단위)와 초록 정도"""
    import prepare_imagery as im
    from rasterio.enums import Resampling
    dem = sampler(); C = 200.0; la0, lo0, la1, lo1 = 37.40, 126.62, 37.74, 127.42; ax, az = xy(la1, lo0); bx, bz = xy(la0, lo1); w, h = int((bx - ax) / C), int((bz - az) / C); D = np.zeros((h, w), np.float32)
    for i in range(4):
        for j in range(4): D += dem(*np.meshgrid(ax + (np.arange(w) + i / 4) * C, az + (np.arange(h) + j / 4) * C)).astype(np.float32) / 16
    s = CFG['sentinel']; tgt = im.target({'x0': ax, 'z0': az, 'cell': C, 'w': w + 1, 'h': h + 1}, O, C); r, n8 = (im.warp(f"{s['base']}/{s['summer']}/{b}.tif", tgt, 1, Resampling.average)[0] for b in ('B04', 'B08')); nv = np.where(n8 + r > 1, (n8 - r) / np.maximum(n8 + r, 1), .5)
    (OUT / 'far.bin').write_bytes(np.round(np.clip(D, 0, 1600) * 2).astype('<u2').tobytes() + np.clip(nv * 255, 0, 255).astype(np.uint8).tobytes()); dump({'x0': round(ax), 'z0': round(az), 'cell': C, 'w': w, 'h': h, 'credit': 'Copernicus DEM GLO-30, (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA'}, OUT / 'far.json'); print('far', w, h, D.max(), (OUT / 'far.bin').stat().st_size // 1024, 'KB')


def city():
    """먼 건물: OSM 건물 가운데 크거나 높은 것을 네모로 줄여 모든 조각이 함께 쓴다. int16 여섯 개: x z(0.8m), 폭 깊이(0.1m), 각도(0.001), 층수 + 조각이 직접 그리면 128"""
    v = json.load(open(FULL / 'vector.json')); out = []; gone = [xy(*p) for p in CFG['replace']]
    for b in v['buildings']:
        a = np.array(b['p']).reshape(-1, 2); q = np.array(rect4(a)); e, f = q[1] - q[0], q[3] - q[0]; w, d = np.hypot(*e), np.hypot(*f); lv = b['l'] or (12 if b['k'] == 'apartments' and w * d > 350 else 3); dist = float(TREE.query(a)[0].min()); c = q.mean(0)
        if (lv < 5 and w * d < 700) or min(w, d) < 6 or max(w, d) > 400 or dist > 6000 or any(math.dist(c, p) < 45 for p in gone): continue
        out.append([round(c[0] / .8), round(c[1] / .8), round(w * 10), round(d * 10), round(math.atan2(-e[1], e[0]) * 1000), min(lv, 127) + (128 if dist < 700 or lv >= 14 else 0)])
    np.array(out, '<i2').tofile(OUT / 'far-city.bin'); print('먼 건물', len(out), (OUT / 'far-city.bin').stat().st_size // 1024, 'KB')


for s in STEPS: {'land': land, 'spans': spans, 'imagery': images, 'cut': cut, 'canopy': canopy, 'far': far, 'city': city}[s]()
