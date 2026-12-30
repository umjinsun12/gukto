#!/usr/bin/env python3
"""구간 지면에 입힐 영상과 지표 분류를 만든다.

  prepare_imagery.py sentinel  public/data/neungnae-yangsu   # 키 없이 받는 Sentinel-2 (기본)
  prepare_imagery.py geotiff   public/data/neungnae-yangsu 정사영상.tif   # 직접 내려받은 정사영상(국토지리정보원 등)

필요: numpy, pillow, rasterio, scipy. 전체 타일을 저장하지 않고 구간 창(약 11km)만 읽는다.

Sentinel-2: Contains modified Copernicus Sentinel data 2025.
"""
import json, math, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageDraw
from rasterio.enums import Resampling
from rasterio.warp import reproject
from rasterio.transform import Affine
from scipy import ndimage as ndi

BASE = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG'
AUTUMN = '2025/11/S2B_52SCG_20251112_0_L2A'   # 구름 0.06%, 단풍철. 지면 그림과 침엽수 구분에 쓴다
SUMMER = '2025/7/S2C_52SCG_20250710_0_L2A'     # 구름 0.10%, 숲과 논밭 구분에 함께 쓴다
PINE, PINE_NDVI = None, 0.58                    # 늦가을 영상이 아닐 때는 겨울 영상을 따로 주어 침엽수를 가린다
COVER = dict(open=0, forest=1, farm=2, urban=3, wetland=4, park=5, water=6, pine=7)


def grid_of(out: Path):
    v = json.loads((out / 'vector.json').read_text())
    return v, v['grid'], v['origin']


def local_crs(origin):
    """앱의 지역 좌표(동 +x, 북 +y, 미터)와 같은 척도의 투영"""
    lat, lon = origin
    # 앱은 위도 1도=110988m, 경도 1도=111320*cos(위도)m 인 등장방형을 쓴다 → 경위도 격자로 그대로 옮긴다
    return 'EPSG:4326', 1 / (111320 * math.cos(math.radians(lat))), 1 / 110988, lon, lat


def target(grid, origin, cell):
    crs, dx, dy, lon, lat = local_crs(origin)
    w = round((grid['w'] - 1) * grid['cell'] / cell); h = round((grid['h'] - 1) * grid['cell'] / cell)
    t = Affine(cell * dx, 0, lon + grid['x0'] * dx, 0, -cell * dy, lat - grid['z0'] * dy)
    return crs, t, w, h


def warp(path, tgt, bands=1, method=Resampling.cubic):
    crs, t, w, h = tgt
    out = np.zeros((bands, h, w), np.float32)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_USERAGENT='terrain-prep/0.1'):
        with rasterio.open(path) as src:
            for b in range(bands):
                reproject(rasterio.band(src, b + 1), out[b], dst_transform=t, dst_crs=crs, resampling=method)
    return out


def look(rgb, lo=None, hi=None):
    """안개와 낮은 가을 햇빛을 걷어 내고 게임 조명 아래에서 자연스러운 밝기로 맞춘다. 색조는 바꾸지 않는다."""
    lo = np.percentile(rgb, 0.5, axis=(1, 2), keepdims=True) if lo is None else lo
    hi = np.percentile(rgb, 99.3) if hi is None else hi
    x = np.clip((rgb - lo) / (hi - lo.mean()), 0, 1) ** 0.62
    g = x.mean(0, keepdims=True)
    return np.clip(g + (x - g) * 1.12, 0, 1)


def save(img, path, q=88):
    Image.fromarray((np.moveaxis(img, 0, 2) * 255).round().astype(np.uint8)).save(path, quality=q, method=6)
    print(path, path.stat().st_size // 1024, 'KB')


def sentinel(out: Path):
    v, grid, origin = grid_of(out)
    tgt = target(grid, origin, 5)
    url = lambda b: f'{BASE}/{AUTUMN}/{b}.tif'
    with ThreadPoolExecutor(5) as ex:
        jobs = {b: ex.submit(warp, url(b), tgt) for b in ('B02', 'B03', 'B04', 'B08')}
        jobs['SCL'] = ex.submit(warp, url('SCL'), tgt, 1, Resampling.nearest)
        r = {k: j.result()[0] for k, j in jobs.items()}
    rgb = look(np.stack([r['B04'], r['B03'], r['B02']]))
    save(rgb, out / 'ground.webp')
    classify(out, v, grid, origin)
    meta = dict(source='Copernicus Sentinel-2 L2A', scene=AUTUMN.split('/')[-1], date='2025-11-12', resolution=10,
                credit='Contains modified Copernicus Sentinel data 2025')
    (out / 'ground.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1))


def polygons(v, grid, kinds, inset=0):
    """OSM 구역을 고도 격자(15m)에 찍는다"""
    im = Image.new('1', (grid['w'], grid['h'])); d = ImageDraw.Draw(im)
    for a in v['areas']:
        if a['k'] not in kinds: continue
        for i, r in enumerate(a['r']):
            pts = [((r[k] - grid['x0']) / grid['cell'], (r[k + 1] - grid['z0']) / grid['cell']) for k in range(0, len(r), 2)]
            if len(pts) > 2: d.polygon(pts, fill=1 if i == 0 else 0)
    m = np.asarray(im).copy()
    return ndi.binary_erosion(m, iterations=inset) if inset else m


def classify(out, v, grid, origin):
    """두 계절 영상으로 숲/비숲, 침엽수를 가려 terrain.bin의 지표 분류를 바꾼다.
    OSM 숲·논밭·주거지 안쪽 화소로 학습하고, 떼어 둔 구역에서 맞는 비율을 잰다."""
    crs, t, w, h = target(grid, origin, grid['cell'])
    tgt = (crs, t * Affine.translation(-.5, -.5), grid['w'], grid['h'])
    keys = [(s, b) for s in (AUTUMN, SUMMER) for b in ('B02', 'B03', 'B04', 'B08')]
    with ThreadPoolExecutor(4) as ex:
        X = list(ex.map(lambda k: warp(f'{BASE}/{k[0]}/{k[1]}.tif', tgt, 1, Resampling.average)[0], keys))
    X = [np.maximum(x, 1) for x in X]
    ndvi = lambda i: (X[i + 3] - X[i + 2]) / (X[i + 3] + X[i + 2])
    f = [np.log(x) for x in X] + [ndvi(0), ndvi(4)]
    f = np.stack([(x - x.mean()) / x.std() for x in f], -1)
    F = np.concatenate([np.ones(f.shape[:2] + (1,)), f, f ** 2], -1)
    n = grid['w'] * grid['h']
    raw = bytearray((out / 'terrain.bin').read_bytes())
    old = np.frombuffer(bytes(raw), np.uint8, n, n * 3).reshape(grid['h'], grid['w'])
    water = old == COVER['water']
    yes = polygons(v, grid, {'wood'}, 2) & ~water
    no = polygons(v, grid, {'farm', 'urban', 'pitch'}, 1) & ~yes & ~water
    jj, ii = np.indices(yes.shape); block = (jj // 12 * 7 + ii // 12 * 3) % 5     # 180m 구역 단위로 다섯 묶음
    def fit(sel):
        A, y = F[sel], yes[sel].astype(float); wt = np.where(y > 0, .5 / max(1, y.sum()), .5 / max(1, (1 - y).sum())); c = np.zeros(F.shape[-1])
        for _ in range(25):
            p = 1 / (1 + np.exp(-np.clip(A @ c, -30, 30))); g = A.T @ (wt * (y - p)) - 1e-6 * c
            c += np.linalg.solve((A * (wt * p * (1 - p) + 1e-9)[:, None]).T @ A + 1e-6 * np.eye(len(c)), g)
        return c
    prob = lambda c: 1 / (1 + np.exp(-np.clip(F @ c, -30, 30)))
    held = np.zeros(yes.shape)
    for k in range(5): held[block == k] = prob(fit((yes | no) & (block != k)))[block == k]
    print('교차 확인: 숲을 숲으로', (held[yes] > .5).mean().round(3), f'({yes.sum()}화소)', '비숲을 비숲으로', (held[no] <= .5).mean().round(3), f'({no.sum()}화소)')
    p = prob(fit(yes | no))
    forest = ndi.median_filter((p > .5).astype(np.uint8), 3).astype(bool)
    keep = polygons(v, grid, {'farm', 'urban', 'park', 'wet', 'pitch'})
    new = np.where(np.isin(old, [0, 1, 7]), 0, old)
    new[forest & ~water & ~keep] = COVER['forest']
    new[polygons(v, grid, {'wood'}) & (p > .25) & ~water & ~keep] = COVER['forest']
    evergreen = ndvi(0)
    if PINE:
        r, n8 = (np.maximum(warp(f'{BASE}/{PINE}/{b}.tif', tgt, 1, Resampling.average)[0], 1) for b in ('B04', 'B08')); evergreen = (n8 - r) / (n8 + r)
    pine = ndi.gaussian_filter(evergreen, .6) > PINE_NDVI
    new[(new == 1) & pine] = COVER['pine']
    was = np.isin(old, [1, 7]); now = np.isin(new, [1, 7])
    print('숲 비율', was.mean().round(3), '→', now.mean().round(3), '바뀐 땅', (was != now)[~water].mean().round(3), '침엽수', (new == 7)[now].mean().round(3))
    print('늦가을 NDVI(숲) 분위', np.percentile(evergreen[now], [10, 30, 50, 70, 90]).round(2))
    raw[n * 3:] = new.astype(np.uint8).tobytes(); (out / 'terrain.bin').write_bytes(raw)


def geotiff(out: Path, tif: str, credit: str):
    v, grid, origin = grid_of(out)
    tgt = target(grid, origin, 1.5)
    rgb = warp(tif, tgt, 3) / 255
    save(np.clip(rgb, 0, 1), out / 'ground.webp', 82)
    (out / 'ground.json').write_text(json.dumps(dict(source=Path(tif).name, resolution=1.5, credit=credit), ensure_ascii=False, indent=1))


if __name__ == '__main__':
    mode, out = sys.argv[1], Path(sys.argv[2])
    if mode == 'sentinel': sentinel(out)
    else: geotiff(out, sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else '출처를 적어 주세요')
