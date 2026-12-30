#!/usr/bin/env python3
"""남한강 자전거길을 조각으로 나눠 웹에서 읽는 파일로 가공한다. 이미 만들어 둔 능내역~양수역 구간은 고치지 않고 그대로 끼운다.

사용: python3 -I scripts/prepare_namhangang.py scripts/routes/namhangang.json <raw_dir> public/data/namhangang [단계 …]
  raw_dir/line.json  노선 중심선 {q:[[위도,경도]…], d:[누적 m…], ref:[그 점에서 시작하는 선분의 OSM way id…]} (0 이하는 지도에 없는 이음새)
  raw_dir/a*.json    scripts/overpass-long.txt 응답
  raw_dir/tiles/     AWS Terrain Tiles (terrarium) 13_X_Y.png
  raw_dir/chm/*.tif  Meta·WRI 나무 높이 타일
  raw_dir/cop/*.tif  코페르니쿠스 GLO-30 (설정에 clean 이 있을 때)
단계: base imagery cut canopy (적지 않으면 모두). season 은 imagery 가운데 여름 땅 그림만 다시 만든다
출력: route.json(전 구간 중심선·다리·터널과 조각 목록), pN/{vector.json,terrain.bin,ground.webp,ground.json,canopy.png}

67.7km 뒤(충주까지)는 scripts/routes/namhangang-chungju.json 으로 따로 만든다: 설정의 extend 가 있으면 이미 있는 route.json 끝에 이어 붙이고 앞 조각은 건드리지 않는다. 앞쪽을 다시 만들면 강천보(gangcheon_turn.py)와 이 단계를 차례로 다시 돌린다. swap 은 일방통행을 거슬러 가던 줄을 바른 줄로 바꾸는 목록이고, detour 는 받은 노선이 길이 아닌 데를 질러가는 자리를 지도의 길로 바꾸는 목록이다. straight 는 지도의 선이 참고 자료와 달리 구불거려 곧게 펴는 자리다. rail, pins, bridge_gaps, to 는 바꾸기 전 거리로 적는다.
기존 구간과 겹치는 땅은 기존 자료의 높이로 이어 붙이고, 지면 영상의 색도 기존 영상에 맞춘다."""
import glob, json, math, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import diags
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import prepare_imagery as imagery

CFG = json.load(open(sys.argv[1])); RAW, OUT = Path(sys.argv[2]), Path(sys.argv[3]); STEPS = sys.argv[4:] or ['base', 'imagery', 'cut', 'canopy']
FULL = RAW / 'full'; FULL.mkdir(exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
KEEP = HERE.parent / 'public/data' / CFG['keep']['section']; OLD = json.load(open(KEEP / 'vector.json'))
O = CFG['origin']; assert O == OLD['origin']; KY = 110988.0; KX = 111320.0 * math.cos(math.radians(O[0])); CELL, SS, Z, STEP, DS = 15.0, 3, 13, 4.0, 10.0
UP, DOWN = CFG['water']['up'], CFG['water']['down']
xy = lambda la, lo: ((lo - O[1]) * KX, -(la - O[0]) * KY)
geo = lambda g: [xy(p['lat'], p['lon']) for p in g if p]
r1 = lambda pts: [round(v, 1) for p in pts for v in p]
dump = lambda v, p: json.dump(v, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
cum = lambda P: np.r_[0, np.cumsum(np.hypot(*np.diff(np.asarray(P)[:, :2], axis=0).T))]


def dem_sampler():
    """고도 타일을 이어 붙여 임의 자리의 높이를 읽는다"""
    names = [Path(f).stem.split('_') for f in glob.glob(str(RAW / 'tiles/*.png'))]; X0, Y0 = min(int(t[1]) for t in names), min(int(t[2]) for t in names); X1, Y1 = max(int(t[1]) for t in names), max(int(t[2]) for t in names)
    mos = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256), np.float32); n = 2 ** Z
    for _, X, Y in names:
        a = np.asarray(Image.open(RAW / f'tiles/{Z}_{X}_{Y}.png').convert('RGB')).astype(np.float32); i, j = int(X) - X0, int(Y) - Y0; mos[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    def at(x, z):
        la = np.radians(O[0] - np.asarray(z) / KY); return nd.map_coordinates(mos, [((1 - np.arcsinh(np.tan(la)) / math.pi) / 2 * n - Y0) * 256 - .5, ((O[1] + np.asarray(x) / KX + 180) / 360 * n - X0) * 256 - .5], order=1, mode='nearest')
    return at


def clean_sampler():
    """코페르니쿠스 GLO-30(raw_dir/cop/*.tif)에서 나무 키(chm, 30m 창 평균)의 0.65 배를 뺀 땅 높이. 강천보 위 물이 37.5~38.0m 로 관리 수위 38m 와 맞는다"""
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.warp import transform, transform_bounds
    from rasterio.windows import from_bounds
    s0, w0, n0, e0 = CFG['bbox']; x0, z0 = xy(n0, w0); x1, z1 = xy(s0, e0); M, C = 300, 10.; x0 -= M; z0 -= M; w, h = int((x1 + M - x0) / C), int((z1 + M - z0) / C)
    X, Zz = np.meshgrid(x0 + np.arange(w) * C, z0 + np.arange(h) * C); lo, la = O[1] + X.ravel() / KX, O[0] - Zz.ravel() / KY; hgt, tree = np.zeros(lo.size, np.float32), np.zeros(lo.size, np.float32)
    for f in sorted(glob.glob(str(RAW / 'cop/*.tif'))):
        with rasterio.open(f) as d:
            b = d.bounds; ok = (la <= b.top) & (la > b.bottom) & (lo >= b.left) & (lo < b.right); hgt[ok] = nd.map_coordinates(d.read(1), [(b.top - la[ok]) / d.res[1] - .5, (lo[ok] - b.left) / d.res[0] - .5], order=1, mode='nearest')
    for f in sorted(glob.glob(str(RAW / 'chm/*.tif'))):
        with rasterio.open(f) as d:
            b = d.bounds; q = transform_bounds('EPSG:4326', d.crs, lo.min(), la.min(), lo.max(), la.max()); q = [max(q[0], b.left), max(q[1], b.bottom), min(q[2], b.right), min(q[3], b.top)]
            if q[0] >= q[2] or q[1] >= q[3]: continue
            u, v = int((q[2] - q[0]) / 6), int((q[3] - q[1]) / 6); a = d.read(1, window=from_bounds(*q, d.transform), out_shape=(v, u), resampling=Resampling.average, masked=True).filled(0).astype(np.float32); a[a > 60] = 0; a = nd.uniform_filter(a, 6)
            E, N = (np.array(k) for k in transform('EPSG:4326', d.crs, lo.tolist(), la.tolist())); ok = (E > q[0]) & (E < q[2]) & (N > q[1]) & (N < q[3]); tree[ok] = nd.map_coordinates(a, [(q[3] - N[ok]) / (q[3] - q[1]) * v - .5, (E[ok] - q[0]) / (q[2] - q[0]) * u - .5], order=1, mode='nearest')
    G = (hgt - CFG['clean']['tree'] * tree).reshape(h, w)
    return lambda x, z: nd.map_coordinates(G, [(np.asarray(z) - z0) / C, (np.asarray(x) - x0) / C], order=1, mode='nearest')


def road_height(at, x, z, nx, nz, S, free):
    """길 둘레 다섯 자리의 가운데값. 산비탈을 깎아 낸 길은 비탈 위쪽이 30m 칸에 섞여 길이 높게 읽히므로, 옆으로 기운 만큼 낮추고 무게를 줄인다. level 은 근거를 따로 확인한 자리의 높이다"""
    g = np.array([at(x + nx * o, z + nz * o) for o in (-12, -6, 0, 6, 12)]); tilt = np.abs(g[4] - g[0]); h = np.median(g, axis=0) - np.where(tilt > 6, .35 * tilt, 0); w = free / (1 + (tilt / 8) ** 2); fix = np.zeros(len(S), bool)
    for e in CFG['clean']['level']: a, b = np.array(e['pts'], float).T; k = (S >= a[0]) & (S <= a[-1]); h[k] = np.interp(S[k], a, b); w[k] = 4; fix |= k
    return h, w, fix


def profile(S, dem, w, rail, pin, off=0, fix=None):
    """고도 자료(±5m 쯤 흔들린다)에서 길의 높이를 고른다. 다리와 터널은 무게 0 이라 양 끝을 매끈하게 잇는다. 옛 철길은 더 뻣뻣하게"""
    n = len(S); lam = np.where(rail, (320 / DS) ** 4, (75 / DS) ** 4); st = CFG['grade'].get('steep'); up = (S + off > st['from']) & (S + off < st['to']) if st else np.zeros(n, bool); lam = np.where(up, lam / 6, lam); w = w.astype(float).copy(); y0 = dem.copy()
    for s, y in pin: k = np.abs(S - s).argmin(); w[k] = 1e5; y0[k] = y
    D = diags([np.ones(n - 2), -2 * np.ones(n - 2), np.ones(n - 2)], [0, 1, 2], shape=(n - 2, n)); L = D.T @ diags(lam[1:-1]) @ D
    if fix is not None: lam = np.where(fix, (28 / DS) ** 4, np.where(rail, lam, (CFG['clean']['stiff'] / DS) ** 4)); L = D.T @ diags(lam[1:-1]) @ D
    ww = w.copy(); tol = 5 if fix is None else 3
    for _ in range(12):   # 튀는 값의 무게를 줄여 가며 되풀이한다
        y = spsolve((diags(ww + 1e-9) + L).tocsc(), ww * y0); ww = np.where((w > 1e3) | (False if fix is None else fix), w, w / (1 + ((y - y0) / tol) ** 2))
    g = np.where(rail, CFG['grade']['rail'], CFG['grade']['road']); g = np.where(up, st['road'], g) if st else g; G = np.r_[0, np.cumsum((g[1:] + g[:-1]) / 2 * DS)]
    lo = np.minimum(np.minimum.accumulate(y - G) + G, np.minimum.accumulate((y + G)[::-1])[::-1] - G); hi = np.maximum(np.maximum.accumulate(y + G) - G, np.maximum.accumulate((y - G)[::-1])[::-1] + G)
    if fix is not None: return nd.gaussian_filter1d(y, 1, mode='nearest')   # 깨끗한 자료는 물매를 깎지 않는다
    lift = np.interp(S, [S[0], *[p[0] for p in pin], S[-1]], [0] * (len(pin) + 2))
    return nd.gaussian_filter1d((lo + hi) / 2 + lift, 2, mode='nearest')


def right_lane(X, ref, B):
    """두 줄로 나뉜 자전거길에서 거꾸로 타던 줄(back)을 바른 줄(way)로 바꾼다. 두 줄은 양 끝점이 같다. 돌려주는 joints 는 갈리고 만나는 점의 [옛 번호, 새 번호]"""
    joints, o = [], 0
    for back, way in ((e['back'], e['way']) for e in CFG['swap']):
        at = [i for i, r in enumerate(ref) if r == back]; a, b = at[0] - 1, at[-1]; assert at == list(range(a + 1, b + 1)), back
        g = np.array(geo(B[('way', way)]['geometry'])); assert math.dist(g[0], X[a]) < .1 and math.dist(g[-1], X[b]) < .1, (back, way)
        X = np.r_[X[:a], g, X[b + 1:]]; ref = ref[:a + 1] + [way] * (len(g) - 1) + ref[b + 1:]; joints.append(((a - o, a), (b - o, a + len(g) - 1))); o += len(g) - 1 - (b - a)
    return X, ref, joints


def reroute(X, ref, B, joints):
    """받은 노선이 길이 아닌 데를 질러가는 자리(detour)를 지도의 길로 바꾼다. from, to 는 받은 노선의 점, way 는 두 점을 잇는 길이다. 줄 바꾸기(swap)보다 뒤에 있어야 한다"""
    out, o = [], joints[-1][1][1] - joints[-1][1][0]
    for e in CFG.get('detour', []):
        a, b = (int(np.hypot(*(X - xy(*e[k])).T).argmin()) for k in ('from', 'to')); g = np.array(geo(B[('way', e['way'])]['geometry'])); i, j = (int(np.hypot(*(g - X[k]).T).argmin()) for k in (a, b)); assert joints[-1][1][1] < a < b and max(math.dist(g[i], X[a]), math.dist(g[j], X[b])) < .1, e
        g = g[i:j + 1] if i < j else g[j:i + 1][::-1]
        if e.get('side'):   # 지도의 선이 길 가운데에서 벗어난 만큼 옆으로 민다: [갈라진 데서 잰 거리, 옆(오른쪽이 +)]
            c = cum(g); u = np.linspace(0, c[-1], round(c[-1] / 6) + 1); q = np.c_[np.interp(u, c, g[:, 0]), np.interp(u, c, g[:, 1])]; t = nd.gaussian_filter1d(np.gradient(q, axis=0), 1.5, axis=0, mode='nearest'); t /= np.hypot(*t.T)[:, None]
            m = nd.gaussian_filter1d(np.interp(u, *np.array(e['side'], float).T), 1.2, mode='nearest'); m[[0, -1]] = 0; g = q + np.c_[-t[:, 1], t[:, 0]] * m[:, None]
        X = np.r_[X[:a], g, X[b + 1:]]; ref = ref[:a + 1] + [e['way']] * (len(g) - 1) + ref[b + 1:]; out.append(((a - o, a), (b - o, a + len(g) - 1))); o += len(g) - 1 - (b - a)
    return X, ref, out


def straighten(X0, X):
    """지도의 선이 구불거리지만 참고 자료에서는 곧은 자리(straight: 양 끝의 [위도, 경도])를 곧게 편다. 점의 개수는 그대로 둔다. 돌려주는 값은 right_lane 의 joints 와 같은 꼴"""
    out = []
    for a, b in CFG.get('straight', []):
        i, j = (int(np.hypot(*(X0 - xy(*p)).T).argmin()) for p in (a, b)); assert max(math.dist(X0[i], xy(*a)), math.dist(X0[j], xy(*b))) < .5; assert np.allclose(X0[:j + 1], X[:j + 1]), '줄을 바꾼 자리보다 앞이어야 한다'
        t = cum(X0[i:j + 1]); X[i:j + 1] = X0[i] + np.outer(t / t[-1], X0[j] - X0[i]); out.append(((i, i), (j, j)))
    return out


def extend(at, B):
    """이미 만들어 둔 route.json 의 점은 그대로 두고 그 끝에 새 선(RAW/line.json 의 g [[x, z]…], d [게임 거리…])을 잇는다. 높이만 새로 고른다. 거리는 모두 지금 게임 거리다"""
    e = CFG['extend']; old = json.load(open(OUT / 'route.json')); K = np.array(old['p']).reshape(-1, 3); ck = cum(K[:, [0, 2]]); n = int(np.searchsorted(ck, e['at'] - .5)) + 1; K, KB = K[:n], old['bridge'][:n]; l = json.load(open(RAW / 'line.json')); G, d = np.array(l['g']), np.array(l['d']); base_ = cum(K[:, [0, 2]])[-1]
    hold = {int(np.abs(d - v).argmin()) for r in e['bridges'] for v in r[:2]}; keep = [0]   # 매끈한 선을 0.12m 안에서 성기게 줄인다. 다리 양 끝의 점은 남긴다
    while keep[-1] < len(G) - 1:
        a = keep[-1]; b = a + 1
        for c in range(a + 2, min(len(G), a + 21)):
            if c - 1 in hold: break
            v = G[c] - G[a]; w = G[a:c + 1] - G[a]
            if np.abs(w[:, 0] * v[1] - w[:, 1] * v[0]).max() / np.hypot(*v) > .12: break
            b = c
        keep.append(b)
    q = G[keep]; s = cum(q); seg_ = d[keep]; br = [0] + [int(any(a <= (u + v) / 2 <= b for a, b, *_ in e['bridges'])) for u, v in zip(seg_, seg_[1:])]
    S = np.arange(0, s[-1] + DS, DS); x, z = np.interp(S, s, q[:, 0]), np.interp(S, s, q[:, 1]); nx, nz = -np.gradient(z), np.gradient(x); m = np.hypot(nx, nz) + 1e-9
    h = np.median([at(x + nx / m * o, z + nz / m * o) for o in (-12, -6, 0, 6, 12)], axis=0) - e.get('bias', 0); free = np.ones(len(S)); fix = None
    for i in range(1, len(q)):
        if br[i]: free[(S > s[i - 1] - 12) & (S < s[i] + 12)] = 0
    if 'clean' in CFG: h, free, fix = road_height(at, x, z, nx / m, nz / m, S + base_, free); fix = np.r_[np.zeros(8, bool), fix]
    own = next(q for q in old['parts'] if q.get('own')); ks = cum(K[:, [0, 2]]); pin = [(p - base_, y) for p, y in CFG['pins']] + [(-DS * i, float(np.interp(ks[-1] - DS * i, ks, K[:, 1]))) for i in range(8)]; S2 = np.r_[S[0] + DS * np.arange(-8, 0), S]
    y = np.interp(s, S2, profile(S2, np.r_[np.full(8, h[0]), h], np.r_[np.zeros(8), free], np.array([any(p <= v + base_ <= q for p, q in CFG['rail']) for v in S2]), sorted(pin), base_, fix)); y[0] = K[-1, 1]
    g = np.diff(np.interp(np.arange(0, s[-1], 20), s, y)) / 20; print('이은 구간', round(base_), '~', round(base_ + s[-1]), '점', len(q), '최고 경사 %', (g * 100).max().round(1), (g * 100).min().round(1)); print('높이', [(round((base_ + v) / 1000, 1), round(float(np.interp(v, s, y)), 1)) for v in np.arange(0, s[-1], 500)])
    return np.r_[K, np.c_[q[1:, 0], y[1:], q[1:, 1]]], KB + br[1:], old['tunnels'], own['from'], own['to'] - own['from'], set(e['ways'])


def line(at, B):
    """노선 [x, y, z], 선분마다의 다리 표시, 터널 범위. 기존 구간의 점은 그대로 두고 앞뒤를 잇는다"""
    l = json.load(open(RAW / 'line.json')); q, ref = np.array(l['q']), [0] + l['ref'][:-1]; X0 = np.array([xy(*p) for p in q]); d0 = cum(X0); X, ref, joints = right_lane(X0, ref, B); X, ref, turns = reroute(X, ref, B, joints); bends = straighten(X0, X); last = (turns or joints)[-1][1]; d = cum(X); K = np.array(OLD['route']['p']).reshape(-1, 3); KB = OLD['route']['bridge']
    ia, ib = (int(np.hypot(X[:, 0] - k[0], X[:, 1] - k[2]).argmin()) for k in (K[0], K[-1])); assert ref[ia + 1] == CFG['keep']['from_way'] and ref[ib] == CFG['keep']['to_way'], (ref[ia + 1], ref[ib])
    # 기존 구간이 4m 점의 배수에서 시작하도록 맨 앞을 4m 안쪽으로 줄인다
    cut0 = d[ia] % STEP; a = [np.interp(cut0, d, X[:, 0]), np.interp(cut0, d, X[:, 1])]; j = int(np.searchsorted(d, cut0, 'right')); A = np.r_[[a], X[j:ia + 1]]; ra = [ref[j]] + ref[j:ia + 1]; off = d[ia] - cut0
    ib0 = next(i for i in range(len(X0)) if math.dist(X0[i], X[ib]) < .01 and abs(d0[i] - d[ib]) < 50)
    e = int(np.searchsorted(d0, CFG['to'] + d0[int(np.hypot(X0[:, 0] - K[0][0], X0[:, 1] - K[0][2]).argmin())] % STEP)) + last[1] - last[0]; C = X[ib:e + 1].copy(); rc = ref[ib:e + 1]; over = d0[e - last[1] + last[0]] - CFG['to']
    if 30 < over < math.dist(C[-1], C[-2]): C[-1] += (C[-2] - C[-1]) * over / math.dist(C[-1], C[-2])   # 끝 선분이 길면 to 에서 자른다
    Lk = cum(K[:, [0, 2]])[-1]
    # 옛 거리(줄을 옮기기 전)와 새 거리의 짝. 손으로 적은 거리는 모두 옛 거리이고 이 표로만 바꾼다(src/sections/namhangang-distance.ts 도 같은 표를 읽는다)
    ia0 = int(np.hypot(X0[:, 0] - K[0][0], X0[:, 1] - K[0][2]).argmin()); off0 = d0[ia0] - d0[ia0] % STEP; app = lambda D, i, a_, b_, o_: float(D[i] - D[a_] + o_ if i <= a_ else D[i] - D[b_] + o_ + Lk)
    moved = [[round(app(d0, i, ia0, ib0, off0), 2), round(app(d, j, ia, ib, off), 2)] for pair in bends + joints + turns for i, j in pair]; now = lambda v: v + np.interp(v, [m[0] for m in moved], [m[1] - m[0] for m in moved]); print('옮긴 거리', moved)
    def beside(o, n):
        """거꾸로 타던 줄을 새 노선 기준의 [거리, 옆(오른쪽이 +)] 점들로 적는다"""
        (i0, i1), (j0, j1) = o, n; G = X0[i0:i1 + 1]; c = cum(G); N = X[j0:j1 + 1]; t0 = app(d, j0, ia, ib, off); cn = cum(N); out = []
        for u in np.linspace(0, c[-1], max(4, round(c[-1] / 7))):
            p_ = np.array([np.interp(u, c, G[:, 0]), np.interp(u, c, G[:, 1])]); best = (1e9,)
            for a_, b_, c_ in zip(N, N[1:], cn):
                v = b_ - a_; L_ = np.hypot(*v); t = np.clip((p_ - a_) @ v / L_ ** 2, 0, 1); r_ = p_ - a_ - v * t; best = min(best, (float(np.hypot(*r_)), float(c_ + t * L_), float((v[0] * r_[1] - v[1] * r_[0]) / L_)))
            out.append([round(t0 + best[1], 1), round(best[2], 2)])
        return out
    dump({'moved': moved, 'lanes': [{'from': round(app(d, b_, ia, ib, off), 2), 'to': round(app(d, d_, ia, ib, off), 2), 'back': beside((a_, c_), (b_, d_))} for (a_, b_), (c_, d_) in joints]}, HERE.parent / 'src/sections/namhangang-moved.json')
    CFG.update(rail=[[now(a_), now(b_)] for a_, b_ in CFG['rail']], pins=[[now(a_), y_] for a_, y_ in CFG['pins']], bridge_gaps=[[now(a_), now(b_)] for a_, b_ in CFG['bridge_gaps']])
    tag = lambda w, k: B.get(('way', w), {}).get('tags', {}).get(k)
    out, bridge, spans = [], [], []
    for part, refs, s0 in ((A, ra, 0.), (C, rc, off + Lk)):
        s = cum(part); gap = lambda i: any(a - 1 <= d0 <= b + 1 for a, b in CFG['bridge_gaps'] for d0 in [s0 + (s[i] + s[i - 1]) / 2]); br = [0] + [int(tag(refs[i], 'bridge') == 'yes' or (refs[i] <= 0 and gap(i))) for i in range(1, len(part))]; un = [0] + [int(refs[i] in CFG.get('underpass', [])) for i in range(1, len(part))]; tn = [0] + [int(tag(refs[i], 'tunnel') == 'yes' and not un[i]) for i in range(1, len(part))]
        for i in range(1, len(part)):
            if tn[i]:
                if spans and abs(spans[-1][1] - s0 - s[i - 1]) < 1: spans[-1][1] = s0 + s[i]
                else: spans.append([s0 + s[i - 1], s0 + s[i], (tag(refs[i], 'name') or '').split(' ')[0]])
        # 높이: 10m 마다
        S = np.arange(0, s[-1] + DS, DS); x, z = np.interp(S, s, part[:, 0]), np.interp(S, s, part[:, 1]); nx, nz = -np.gradient(z), np.gradient(x); m = np.hypot(nx, nz) + 1e-9
        h = np.median([at(x + nx / m * o, z + nz / m * o) for o in (-12, -6, 0, 6, 12)], axis=0); free = np.ones(len(S))
        for i in range(1, len(part)):
            if br[i] or tn[i] or un[i]: free[(S > s[i - 1] - (45 if tn[i] else 12)) & (S < s[i] + (45 if tn[i] else 12))] = 0
        rail = np.array([any(p <= v + s0 <= q for p, q in CFG['rail']) for v in S]); pin = [(p - s0, y) for p, y in CFG['pins'] if 0 <= p - s0 <= s[-1]]
        ks = cum(K[:, [0, 2]]); slope = lambda u: float(np.interp(u, ks, K[:, 1]))
        if part is A: S2 = np.r_[S, S[-1] + DS * np.arange(1, 9)]; pin += [(s[-1] + DS * i, slope(DS * i)) for i in range(0, 8)]
        else: S2 = np.r_[S[0] + DS * np.arange(-8, 0), S]; pin += [(-DS * i, slope(ks[-1] - DS * i)) for i in range(0, 8)]
        ext = lambda v, f: np.r_[v, np.full(8, f)] if part is A else np.r_[np.full(8, f), v]
        y = np.interp(s, S2, profile(S2, ext(h, h[-1 if part is A else 0]), ext(free, 0), ext(rail, True).astype(bool), pin, s0))
        if part is A: y[-1] = K[0, 1]
        else: y[0] = K[-1, 1]
        P = np.c_[part[:, 0], y, part[:, 1]]
        g = np.diff(np.interp(np.arange(0, s[-1], 20), s, y)) / 20; print('새 구간', round(s0), '~', round(s0 + s[-1]), '최고 경사 %', (g * 100).max().round(1), (g * 100).min().round(1), '높이', [int(v) for v in np.interp(np.arange(0, s[-1], 500), s, y)])
        out.append((P, br, refs))
    (PA, ba, ra), (PC, bc, rc) = out
    P = np.r_[PA, K[1:], PC[1:]]; bridge = ba + KB[1:] + bc[1:]
    return P, bridge, [[round(a, 1), round(b, 1), n] for a, b, n in spans], off, math.floor(Lk / STEP) * STEP, {r for r in ref if r > 0} | {e['back'] for e in CFG['swap']}


def higher_reaches(WL, GX, GZ, P, seg):
    """강을 거슬러 오르며 높아지는 물. reaches 는 [노선 거리부터, 물 높이]이고 가장 가까운 노선 자리로 가른다. weirs 는 보의 줄(위도·경도 두 점, 줄의 남쪽이 보 위)과 그 위의 물 높이"""
    w = CFG['water']; S = np.arange(0, seg[-1], 25.); s = S[cKDTree(np.c_[np.interp(S, seg, P[:, 0]), np.interp(S, seg, P[:, 2])]).query(np.c_[GX.ravel(), GZ.ravel()])[1]].reshape(GX.shape)
    for a, lv in w.get('reaches', []): WL = np.where(s > a, lv, WL)
    for q in w.get('weirs', []): (ax, az), (bx, bz) = (xy(*p) for p in q['line']); WL = np.where(((GX - ax) * (bz - az) - (GZ - az) * (bx - ax) < 0) & (s > q['from']), q['level'], WL)
    return WL


def old_ground(og, x0, z0, W, H, S, off, lk, sx, sz, GX, GZ, low, height, sd, cls):
    # 기존 구간의 땅으로 이어 붙인다: 이음새 바깥 300m 에 걸쳐 새 자료로 옮겨 간다
    raw = (KEEP / 'terrain.bin').read_bytes(); n = og['w'] * og['h']; oh = np.frombuffer(raw, '<i2', n).reshape(og['h'], og['w']) / 10; osd = np.frombuffer(raw, np.uint8, n, n * 2).reshape(og['h'], og['w']) - 128.; ocl = np.frombuffer(raw, np.uint8, n, n * 3).reshape(og['h'], og['w'])
    ink = (S >= off) & (S <= off + lk); dk = cKDTree(np.c_[sx, sz][ink]).query(np.c_[GX.ravel(), GZ.ravel()])[0].reshape(H, W); dn = cKDTree(np.c_[sx, sz][~ink]).query(np.c_[GX.ravel(), GZ.ravel()])[0].reshape(H, W)
    i0, j0 = round((og['x0'] - x0) / CELL), round((og['z0'] - z0) / CELL); a0, b0, a1, b1 = max(0, i0), max(0, j0), min(W, i0 + og['w']), min(H, j0 + og['h']); wt = np.clip((dn - dk) / 300 + 1, 0, 1)
    edge = np.ones(oh.shape); edge[[0, -1]] = 0; edge[:, [0, -1]] = 0; edge = np.clip(nd.distance_transform_edt(edge) / 20, 0, 1)
    src = (slice(b0 - j0, b1 - j0), slice(a0 - i0, a1 - i0)); dst = (slice(b0, b1), slice(a0, a1)); w = wt[dst] * edge[src] * ~low[dst]
    height[dst] = height[dst] * (1 - w) + oh[src] * w; sd[dst] = np.where(w > .5, osd[src], np.clip(sd[dst], -128, 127)); cls[dst] = np.where(w > .5, ocl[src], cls[dst])
    return height, sd, cls, np.pad(w > .5, ((b0, H - b1), (a0, W - a1)))


def base():
    B, stamp = {}, ''
    for f in sorted(glob.glob(str(RAW / 'a[0-9]*.json'))):
        d = json.load(open(f)); stamp = max(stamp, d['osm3s']['timestamp_osm_base'])
        for e in d['elements']:
            k = (e['type'], e['id']); old = B.get(k)
            if not old or len(json.dumps(e)) > len(json.dumps(old)): B[k] = e
    at0 = dem_sampler(); at = clean_sampler() if 'clean' in CFG else at0; P, flags, tunnels, off, lk, rw = (extend if 'extend' in CFG else line)(at, B); seg = cum(P[:, [0, 2]]); print('노선 길이', seg[-1].round(1), '점', len(P), '기존 구간', off, off + lk); print('터널', tunnels)
    i = np.flatnonzero(np.diff(np.r_[0, flags, 0])); print('다리', [(round(seg[a - 1]), round(seg[b - 1])) for a, b in zip(i[::2], i[1::2])])
    s0, w0, n0, e0 = CFG['bbox']; og = OLD['grid']; x0, z0 = xy(n0, w0); x1, z1 = xy(s0, e0)
    # 기존 격자와 칸을 맞춘다
    x0, z0 = og['x0'] + math.floor((x0 - og['x0']) / CELL) * CELL, og['z0'] + math.floor((z0 - og['z0']) / CELL) * CELL; W, H = int((x1 - x0) / CELL) + 1, int((z1 - z0) / CELL) + 1; print('격자', W, H)
    gx, gz = x0 + np.arange(W) * CELL, z0 + np.arange(H) * CELL; GX, GZ = np.meshgrid(gx, gz); dem = at(GX.ravel(), GZ.ravel()).reshape(H, W)
    if 'clean' in CFG:   # 앞 구간 끝의 땅은 그대로 두고 그 뒤 700m 에 걸쳐 새 자료로 옮겨 간다
        q = np.arange(0, seg[-1], 25.); q = q[cKDTree(np.c_[np.interp(q, seg, P[:, 0]), np.interp(q, seg, P[:, 2])]).query(np.c_[GX.ravel(), GZ.ravel()])[1]].reshape(H, W); q = np.clip((q - CFG['extend']['at']) / 700, 0, 1); a = nd.gaussian_filter(at0(GX.ravel(), GZ.ravel()).reshape(H, W), 2.2); dem = a * (1 - q) + dem * q
    fine, wide = nd.gaussian_filter(dem, .8), nd.gaussian_filter(dem, 2.2); k = np.clip((nd.gaussian_filter(dem, 3) - CFG['smooth_below']) / 20, 0, 1); dem = wide * (1 - k) + fine * k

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
            # 도형을 덮는 네모만큼만 그려 합친다
            px = [((x - x0) / CELL * SS + SS / 2, (z - z0) / CELL * SS + SS / 2) for x, z in q]; u0, v0 = max(0, math.floor(min(p[0] for p in px)) - 2), max(0, math.floor(min(p[1] for p in px)) - 2); u1, v1 = min(W * SS, math.ceil(max(p[0] for p in px)) + 3), min(H * SS, math.ceil(max(p[1] for p in px)) + 3)
            if u1 <= u0 or v1 <= v0: continue
            im = Image.new('1', (u1 - u0, v1 - v0)); d = ImageDraw.Draw(im)
            for r, role in rs:
                if len(r) > 2: d.polygon([((x - x0) / CELL * SS + SS / 2 - u0, (z - z0) / CELL * SS + SS / 2 - v0) for x, z in r], fill=1 if role == 'outer' else 0)
            acc[v0:v1, u0:u1] |= np.asarray(im)
        return acc
    down = lambda m: nd.uniform_filter(m.astype(np.float32), SS)[SS // 2::SS, SS // 2::SS][:H, :W]
    water = raster([e for e in tagged(natural=['water']) if e['tags'].get('water') not in ('wastewater', 'pool', 'basin', 'fountain', 'pond') and e['tags'].get('intermittent') != 'yes'])
    # 산골 못처럼 강보다 훨씬 높은 물은 한 장의 수면으로 그릴 수 없어 땅으로 둔다
    lab, n = nd.label(water); mid = nd.median(np.repeat(np.repeat(dem, SS, 0), SS, 1), lab, range(1, n + 1)); water &= np.isin(lab, [i + 1 for i, v in enumerate(mid) if v < CFG['water'].get('top', UP) + 11])
    sd = ((nd.distance_transform_edt(~water) - nd.distance_transform_edt(water)) * CELL / SS).astype(np.float32); sd = nd.gaussian_filter(sd, 1)[SS // 2::SS, SS // 2::SS][:H, :W]
    # 팔당댐 아래와 위의 물 높이가 다르다
    (ax, az), (bx, bz) = (xy(*p) for p in CFG['water']['dam']); low = (GX - ax) * (bz - az) - (GZ - az) * (bx - ax) > 0; low &= GX < max(ax, bx) + 200; WL = np.where(low, DOWN, UP)
    weir = CFG['water'].get('weir'); pool = np.zeros((H, W), bool)
    if weir: (ax, az), (bx, bz) = (xy(*p) for p in weir['line']); pool = (GX - ax) * (bz - az) - (GZ - az) * (bx - ax) < 0; WL = np.where(pool, weir['level'], WL)
    WL = higher_reaches(WL.astype(float), GX, GZ, P, seg)
    print('물 위 고도 자료 가운데값: 댐 아래', np.median(dem[low & (sd < -20)]).round(1), '위', np.median(dem[~low & (sd < -20)]).round(1))
    land = np.maximum(dem, WL + np.clip(sd * .14, .2, 1.9))
    S = np.arange(0, seg[-1] + 1, 10.); sx, sz, sy = (np.interp(S, seg, P[:, i]) for i in (0, 2, 1)); dr, ir = cKDTree(np.c_[sx, sz]).query(np.c_[GX.ravel(), GZ.ravel()]); dr, ir = dr.reshape(H, W), ir.reshape(H, W); near_s, yy = S[ir], sy[ir]
    # 길과 같은 높이의 띠: 조금 들쭉날쭉한 자료가 길을 묻거나 띄우지 않게 한다. 터널 위의 산은 그대로 둔다
    tun = np.zeros((H, W), bool)
    for a, b, _ in tunnels: tun |= (near_s > a - 5) & (near_s < b + 5)
    reach, soft = CFG.get('clean', {}).get('band', [42, 28]); kk = np.clip((reach - dr) / soft, 0, 1); kk[tun] = 0; far = np.clip((np.abs(land - yy) - 6) / 7, 0, 1); land = land * (1 - kk * (1 - far)) + yy * kk * (1 - far); land = np.maximum(land, WL + np.clip(sd * .14, .2, 1.9))
    height = np.where(sd > 0, land, WL + np.maximum(sd * .22, -6))
    slope = np.hypot(*np.gradient(nd.gaussian_filter(dem, 1.5), CELL)); cls = np.zeros((H, W), np.uint8); cls[(slope > .16) | (dem > 90)] = 1
    AREA = [('wood', dict(natural=['wood'], landuse=['forest'])), ('farm', dict(landuse=['farmland', 'greenhouse_horticulture', 'orchard', 'plant_nursery'])), ('urban', dict(landuse=['residential', 'commercial', 'industrial', 'construction', 'railway', 'retail'])),
            ('park', dict(landuse=['grass', 'recreation_ground', 'village_green', 'cemetery'], leisure=['park', 'garden', 'playground', 'golf_course'])), ('pitch', dict(leisure=['pitch', 'track'])), ('wet', dict(natural=['wetland']))]
    for (kind, sel), v in zip([AREA[0], AREA[2], AREA[1], AREA[3], AREA[5]], (1, 3, 2, 5, 4)): cls[down(raster(tagged(**sel))) > .5] = v
    cls[sd < 0] = 6
    if 'extend' not in CFG: height, sd, cls, was = old_ground(og, x0, z0, W, H, S, off, lk, sx, sz, GX, GZ, low, height, sd, cls)
    else: was = np.zeros((H, W), bool)
    with open(FULL / 'terrain.bin', 'wb') as f: f.write(np.round(height * 10).astype('<i2').tobytes()); f.write(np.clip(np.round(sd) + 128, 0, 255).astype(np.uint8).tobytes()); f.write(cls.tobytes())
    np.savez_compressed(FULL / 'low.npz', low=low, pool=pool, lev=WL, old=was)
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
        tn = t.get('tunnel') in ('yes', 'building_passage', 'culvert')
        if 'highway' in t and e['id'] not in rw and t.get('area') != 'yes' and not tn and t['highway'] not in ('proposed', 'construction', 'corridor', 'platform'):
            roads.append({'k': t['highway'].replace('motorway', CFG.get('motorway', 'motorway')), 'b': int(t.get('bridge', 'no') != 'no'), 'n': t.get('bridge:name') or t.get('name', ''), 'l': int(num(t.get('lanes'))), 'p': r1(g)})
        if t.get('railway') in ('rail', 'subway', 'light_rail') and not t.get('service'): rails.append({'b': int(t.get('bridge') == 'yes'), 't': int(tn), 'p': r1(g)})
        if t.get('railway') == 'platform': rails.append({'platform': 1, 'p': r1(g)})
    for k, sel in AREA:
        for e in tagged(**sel):
            rs = [r1(r) for r, _ in rings(e) if len(r) > 2 and inb(r)]
            if rs: areas.append({'k': k, 'r': rs})
    streams = [r1(geo(e['geometry'])) for e in B.values() if e.get('tags', {}).get('waterway') in ('stream', 'ditch', 'drain') and e['type'] == 'way' and e['tags'].get('tunnel', 'no') == 'no']
    peaks = [{'n': e['tags']['name'], 'ele': num(e['tags'].get('ele')), 'p': [round(v, 1) for v in xy(e['lat'], e['lon'])]} for e in B.values() if e.get('tags', {}).get('natural') == 'peak' and e['tags'].get('name') and 'lat' in e]
    dump({'license': 'ODbL-1.0, (c) OpenStreetMap contributors', 'osmTimestamp': stamp, 'origin': O, 'grid': {'x0': x0, 'z0': z0, 'cell': CELL, 'w': W, 'h': H}, 'waterLevel': UP,
          'route': {'p': [round(float(v), 2) for p in P for v in p], 'bridge': flags}, 'tunnels': tunnels, 'keep': [off, off + lk], 'roads': roads, 'rails': rails, 'buildings': builds, 'areas': areas, 'streams': streams, 'peaks': peaks}, FULL / 'vector.json')
    dump({'osm3s': {'timestamp_osm_base': stamp}, 'elements': [e for e in B.values() if any(k in e.get('tags', {}) for k in ('amenity', 'tourism', 'leisure', 'man_made', 'highway', 'barrier', 'information')) and (e['type'] == 'node' or e.get('tags', {}).get('amenity') or e.get('tags', {}).get('tourism') or e.get('tags', {}).get('leisure') == 'picnic_table')]}, FULL / 'spots-src.json')
    subprocess.run([sys.executable, '-I', str(HERE / 'prepare_spots.py'), str(FULL / 'spots-src.json'), str(FULL / 'vector.json')], check=True)


def images():
    s = CFG['sentinel']; imagery.BASE, imagery.AUTUMN, imagery.SUMMER, imagery.PINE, imagery.PINE_NDVI = s['base'], s['autumn'], s['summer'], s.get('winter'), s['pine']; imagery.sentinel(FULL)
    if 'extend' in CFG: Image.open(FULL / 'ground.webp').convert('RGB').save(FULL / 'autumn.webp', quality=90, method=6); season(); return
    v = json.load(open(FULL / 'vector.json')); g, og = v['grid'], OLD['grid']; new = np.asarray(Image.open(FULL / 'ground.webp').convert('RGB')).astype(np.float32); old = np.asarray(Image.open(KEEP / 'ground.webp').convert('RGB')).astype(np.float32); q = CELL / 5
    # 겹치는 땅에서 분위수를 맞춰 기존 영상과 색을 잇는다
    i0, j0 = round((og['x0'] - g['x0']) * q / CELL), round((og['z0'] - g['z0']) * q / CELL); a0, b0, a1, b1 = max(0, i0), max(0, j0), min(new.shape[1], i0 + old.shape[1]), min(new.shape[0], j0 + old.shape[0]); a, b = new[b0:b1, a0:a1], old[b0 - j0:b1 - j0, a0 - i0:a1 - i0]; qs = np.linspace(1, 99, 25)
    for c in range(3): new[..., c] = np.interp(new[..., c], np.percentile(a[..., c], qs), np.percentile(b[..., c], qs))
    print('기존 영상과의 차이(겹친 곳 평균)', np.abs(new[b0:b1, a0:a1] - b).mean().round(2)); [Image.fromarray(new.round().clip(0, 255).astype(np.uint8)).save(FULL / f, quality=90, method=6) for f in ('ground.webp', 'autumn.webp')]
    season()
    # 분류도 기존 구간과 이어지는 곳은 기존 값으로
    n = g['w'] * g['h']; raw = bytearray((FULL / 'terrain.bin').read_bytes()); cls = np.frombuffer(bytes(raw), np.uint8, n, n * 3).reshape(g['h'], g['w']).copy(); keep = np.load(FULL / 'low.npz')['old']; ocl = np.frombuffer((KEEP / 'terrain.bin').read_bytes(), np.uint8, og['w'] * og['h'], og['w'] * og['h'] * 3).reshape(og['h'], og['w'])
    jj, ii = np.nonzero(keep); cls[jj, ii] = ocl[jj - round((og['z0'] - g['z0']) / CELL), ii - round((og['x0'] - g['x0']) / CELL)]; raw[n * 3:] = cls.tobytes(); (FULL / 'terrain.bin').write_bytes(raw)


def season():
    """땅 그림을 여름 영상으로 바꾼다. 기존 구간의 노선에서 near m 까지는 기존 영상에 맞춘 색을 두고 far m 까지 서서히 넘긴다(이음새에서 색이 튀지 않게)"""
    s = CFG['sentinel'].get('ground')
    if not s: return
    v = json.load(open(FULL / 'vector.json')); g = v['grid']; base = np.asarray(Image.open(FULL / 'autumn.webp').convert('RGB')).astype(np.float32); f = FULL / 'summer.npy'
    if not f.exists():
        tgt = imagery.target(g, v['origin'], 5); np.save(f, np.stack([imagery.warp(f"{CFG['sentinel']['base']}/{s['scene']}/{b}.tif", tgt)[0] for b in ('B04', 'B03', 'B02')]))
    q = s.get('range'); raw = np.load(f)
    new = np.moveaxis(imagery.look(raw, np.array(q['lo'])[:, None, None], q['hi']) if q else imagery.look(raw), 0, 2) * 255
    # 넓게 하얀 곳은 구름이다. 그 둘레까지 기존 영상으로 메운다
    haze = nd.gaussian_filter(nd.binary_opening(np.load(f).min(0) > s['cloud'], iterations=12).astype(np.float32), 30); cloud = (haze * 6).clip(0, 1)[..., None]; print('구름으로 메운 넓이 %', round(float((cloud > .5).mean() * 100), 2)); new = new * (1 - cloud) + base * cloud
    # 10m 칸에 마을 지붕과 비닐집이 섞여 들판이 하얗게 뜬다. 밝은 곳을 눌러 풀빛을 섞는다(건물과 길은 따로 그린다)
    lum = new @ np.array([.3, .6, .1], np.float32); low_ = np.where(lum < 62, lum, 62 + (lum - 62) * .3); k = ((lum - 55) / 45).clip(0, 1)[..., None] * .72
    new = new * (low_ / np.maximum(lum, 1))[..., None] * (1 - k) + low_[..., None] * np.array([.88, 1.14, .52], np.float32) * k
    P = np.array(v['route']['p']).reshape(-1, 3); seg = cum(P[:, [0, 2]]); ka, kb = v['keep']; ss = np.arange(ka, kb, 20); T = cKDTree(np.c_[np.interp(ss, seg, P[:, 0]), np.interp(ss, seg, P[:, 2])]); near, far = s['blend']
    X, Zz = np.meshgrid(g['x0'] + (np.arange(0, new.shape[1], 8) + 4) * 5, g['z0'] + (np.arange(0, new.shape[0], 8) + 4) * 5); w = ((T.query(np.c_[X.ravel(), Zz.ravel()])[0].reshape(X.shape) - near) / (far - near)).clip(0, 1); w = w * w * (3 - 2 * w)
    w = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).resize((new.shape[1], new.shape[0]), Image.BILINEAR)).astype(np.float32)[..., None] / 255
    Image.fromarray((base * (1 - w) + new * w).round().clip(0, 255).astype(np.uint8)).save(FULL / 'ground.webp', quality=90, method=6)
    (FULL / 'ground.json').write_text(json.dumps(dict(source='Copernicus Sentinel-2 L2A', scene=s['scene'].split('/')[-1], date=s['date'], blend=f"기존 능내역~양수역 노선에서 {near}~{far}m 사이는 {CFG['sentinel']['date']} 영상과 섞음", resolution=10, credit='Contains modified Copernicus Sentinel data 2025'), ensure_ascii=False, indent=1))


def cut():
    v = json.load(open(FULL / 'vector.json')); g = v['grid']; W, H, x0, z0 = g['w'], g['h'], g['x0'], g['z0']; n = W * H; raw = (FULL / 'terrain.bin').read_bytes(); zone = np.load(FULL / 'low.npz'); weir = CFG['water'].get('weir'); lev = np.where(zone['low'], DOWN, UP).astype(float)
    if weir: lev[zone['pool']] = weir['level']
    if 'lev' in zone: lev = zone['lev'].astype(float)
    hh = np.frombuffer(raw, '<i2', n).reshape(H, W); sh = np.frombuffer(raw, np.uint8, n, n * 2).reshape(H, W); cv = np.frombuffer(raw, np.uint8, n, n * 3).reshape(H, W)
    img = Image.open(FULL / 'ground.webp').convert('RGB') if (FULL / 'ground.webp').exists() else None
    P = np.array(v['route']['p']).reshape(-1, 3); seg = cum(P[:, [0, 2]]); L = math.floor(seg[-1] / STEP) * STEP; ka, kb = v['keep']; ka, kb = round(ka), round(kb); parts = []; no = 0; M, V = CFG['margin'], CFG['overlap']
    done = json.load(open(OUT / 'route.json'))['parts'] if 'extend' in CFG else []; after = CFG['extend']['after'] if done else 0
    edges = sorted([0, *[e for e in CFG['edges'] if e < L - 1000], ka, kb, L])
    for a, b in zip(edges, edges[1:]):
        sa, sb = max(0, a - V), min(L, b + V)
        if a == ka: parts.append({'dir': '', 'own': CFG['keep']['section'], 'from': a, 'to': b, 'span': [sa, sb]}); continue
        no += 1
        if b <= after:   # 앞에서 만든 조각은 그대로 둔다. 이음새가 바뀐 마지막 조각은 끝만 고친다
            q = next(q for q in done if q['from'] == a); parts.append({**q, 'to': b, 'span': [q['span'][0], min(q['span'][1], sb)]}); continue
        ss = np.arange(sa, sb + 1, 10); X, Zz = np.interp(ss, seg, P[:, 0]), np.interp(ss, seg, P[:, 2]); water = DOWN if b <= CFG['edges'][0] else weir['level'] if weir and a >= weir['both'][1] else UP; both = bool(weir) and b > weir['both'][0] - 4300 and a < weir['both'][1]; own = next((q for q in CFG['water'].get('parts', []) if q['from'] == a), None); water = own['level'] if own else water
        i0, i1 = max(0, int((X.min() - M - x0) / CELL)), min(W - 1, int((X.max() + M - x0) / CELL)); j0, j1 = max(0, int((Zz.min() - M - z0) / CELL)), min(H - 1, int((Zz.max() + M - z0) / CELL))
        bx = (x0 + i0 * CELL, z0 + j0 * CELL, x0 + i1 * CELL, z0 + j1 * CELL); d = OUT / f'p{no}'; d.mkdir(exist_ok=True); box = lambda p: (min(p[0::2]), min(p[1::2]), max(p[0::2]), max(p[1::2])); T = cKDTree(np.c_[X, Zz])
        hit = lambda q: (lambda c: c[2] > bx[0] and c[0] < bx[2] and c[3] > bx[1] and c[1] < bx[3])(box(q)); dist = lambda q: T.query(np.array(q).reshape(-1, 2)[:: max(1, len(q) // 16)])[0].min()
        big = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link')
        out = {**{q: v[q] for q in ('license', 'osmTimestamp', 'origin')}, 'waterLevel': water, **({'pool': own['pool']} if own and 'pool' in own else {'pool': weir['level']} if both and not own else {}), 'grid': {'x0': bx[0], 'z0': bx[1], 'cell': CELL, 'w': i1 - i0 + 1, 'h': j1 - j0 + 1},
               'roads': [r for r in v['roads'] if hit(r['p']) and (dist(r['p']) < 420 or r['k'] in big or r['b'])], 'rails': [r for r in v['rails'] if hit(r['p'])], 'buildings': [q for q in v['buildings'] if hit(q['p'])],
               'areas': [q for q in v['areas'] if hit(q['r'][0])], 'streams': [q for q in v['streams'] if hit(q)], 'peaks': v['peaks'], 'spots': [q for q in v.get('spots', []) if dist(q[1:]) < 200], 'parking': [q for q in v.get('parking', []) if dist(q) < 250]}
        sub = (slice(j0, j1 + 1), slice(i0, i1 + 1)); h, s_ = hh[sub].copy(), sh[sub].copy()
        # 수면은 조각마다 한 장이다. 댐 너머의 다른 물은 물빛 땅으로 둔다
        L_ = lev[sub]; other = L_ != water; wet = other & (L_ > water) & (s_ < 128); h[wet] = np.round(L_[wet] * 10); under = other & (L_ < water); h[under] = np.maximum(h[under], round((water + .4) * 10))
        s_[other] = np.maximum(s_[other], 150)
        with open(d / 'terrain.bin', 'wb') as f:
            for arr in (h, s_, cv[sub]): f.write(np.ascontiguousarray(arr).tobytes())
        if img:
            q = img.width / ((W - 1) * CELL); img.crop((round(i0 * CELL * q), round(j0 * CELL * q), round(i1 * CELL * q), round(j1 * CELL * q))).save(d / 'ground.webp', quality=86, method=6); (d / 'ground.json').write_text((FULL / 'ground.json').read_text())
        dump(out, d / 'vector.json'); parts.append({'dir': d.name, 'from': a, 'to': b, 'span': [sa, sb]}); print(d.name, a, b, '물', water, '격자', out['grid']['w'], out['grid']['h'], '건물', len(out['buildings']), '도로', len(out['roads']), {f.name: f.stat().st_size // 1024 for f in d.iterdir()})
    # 참고 자료에서 다리가 아닌 자리(bridge_not, 새 거리)는 다리 표시를 지운다
    far = cum(np.array(v['route']['p']).reshape(-1, 3)[:, [0, 2]]); v['route']['bridge'] = [0 if any(a <= d <= b for a, b in CFG.get('bridge_not', {'ranges': []})['ranges']) else f for f, d in zip(v['route']['bridge'], far)]
    dump({'license': v['license'], 'osmTimestamp': v['osmTimestamp'], 'origin': O, 'length': L, 'p': v['route']['p'], 'bridge': v['route']['bridge'], 'tunnels': v['tunnels'], 'parts': parts}, OUT / 'route.json')


def canopy():
    """조각마다 노선 둘레만 읽어 5m 칸으로 줄인다(prepare_canopy.py 와 같은 방법)"""
    import rasterio
    from rasterio.warp import transform
    from rasterio.windows import from_bounds
    rt = json.load(open(OUT / 'route.json')); P = np.array(rt['p']).reshape(-1, 3); seg = cum(P[:, [0, 2]]); M, C, N = 520, 5, 4
    for p in rt['parts']:
        if p.get('own') or ('extend' in CFG and p['to'] <= CFG['extend']['after']): continue
        d = OUT / p['dir']; ss = np.arange(p['span'][0], p['span'][1] + 1, 10); X, Zz = np.interp(ss, seg, P[:, 0]), np.interp(ss, seg, P[:, 2])
        a, b, c, e = math.floor((X.min() - M) / C) * C, X.max() + M, math.floor((Zz.min() - M) / C) * C, Zz.max() + M; w, h = int((b - a) / C), int((e - c) / C)
        GX, GZ = np.meshgrid(a + (np.arange(w * N) + .5) * C / N, c + (np.arange(h * N) + .5) * C / N); A = np.zeros(GX.shape, np.float32)
        for f in sorted(glob.glob(str(RAW / 'chm/*.tif'))):
            with rasterio.open(f) as src:
                E, S = (np.array(q) for q in transform('EPSG:4326', src.crs, (O[1] + GX.ravel() / KX).tolist(), (O[0] - GZ.ravel() / KY).tolist())); bd = src.bounds
                if E.max() < bd.left or E.min() > bd.right or S.max() < bd.bottom or S.min() > bd.top: continue
                win = from_bounds(max(E.min(), bd.left), max(S.min(), bd.bottom), min(E.max(), bd.right), min(S.max(), bd.top), src.transform).round_offsets().round_lengths(); q = src.read(1, window=win).astype(np.float32); T = src.window_transform(win)
                if src.nodata is not None: q[q == src.nodata] = 0
                ci = ((E - T.c) / T.a).astype(int); ri = ((S - T.f) / T.e).astype(int); ok = (ci >= 0) & (ri >= 0) & (ci < q.shape[1]) & (ri < q.shape[0]); v = np.zeros(len(E), np.float32); v[ok] = q[ri[ok], ci[ok]]; A = np.maximum(A, v.reshape(A.shape))
        R = A.reshape(h, N, w, N).transpose(0, 2, 1, 3).reshape(h, w, N * N); Hh, F = np.percentile(R, 90, axis=2), (R >= 3).mean(axis=2)
        Image.fromarray(np.dstack([np.clip(Hh * 8, 0, 255), F * 255, np.zeros_like(Hh)]).astype(np.uint8)).save(d / 'canopy.png', optimize=True)
        vec = json.load(open(d / 'vector.json')); vec['canopy'] = {'x0': a, 'z0': c, 'cell': C, 'w': w, 'h': h}; dump(vec, d / 'vector.json'); print(d.name, w, h, '나무 칸', (F > .3).mean().round(3), '최고', Hh.max(), (d / 'canopy.png').stat().st_size // 1024, 'KB')


for s in STEPS: {'base': base, 'imagery': images, 'season': season, 'cut': cut, 'canopy': canopy}[s]()
