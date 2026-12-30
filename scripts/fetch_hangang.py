#!/usr/bin/env python3
"""한강(서울) 구간의 원자료를 받아 둔다. 이미 받은 파일은 다시 받지 않는다.
사용: python3 -I scripts/fetch_hangang.py <raw_dir>
  raw_dir/line.json   노선 중심선(지점과 같은 OSM 선. scripts/routes/hangang-line.json 을 쓴다)
  raw_dir/o*.json     OpenStreetMap(Overpass)
  raw_dir/dem/*.tif   Copernicus DEM GLO-30
  raw_dir/chm/*.tif   Meta·WRI 나무 높이"""
import json, math, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
RAW = Path(sys.argv[1]); P = json.load(open(Path(__file__).parent / 'routes/hangang-line.json'))['p']
UA = {'User-Agent': 'terrain-prep/0.1'}


def get(url, out, data=None):
    out = RAW / out; out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists(): return out.name, 'cache'
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, UA), timeout=280) as r: b = r.read()
            if data and ('remark' in (d := json.loads(b)) or not d['elements']): raise RuntimeError(d.get('remark', '빈 응답'))
            tmp = out.with_suffix('.part'); tmp.write_bytes(b); tmp.rename(out); return out.name, len(b) // 1024, 'KB'
        except Exception as e: err = e; time.sleep(12 * (k + 1))
    return out.name, 'FAIL', repr(err)


# --- OSM: 노선을 여섯 토막으로 나눠 둘레만 받는다 ---
cum = [0]
for a, b in zip(P, P[1:]): cum.append(cum[-1] + math.hypot((b[0] - a[0]) * 111000, (b[1] - a[1]) * 88200))
def chunk(i, n=6):
    a, b = cum[-1] * i / n, cum[-1] * (i + 1) / n; pts, last = [], -1e9
    for c, p in zip(cum, P):
        if a - 200 <= c <= b + 200 and c - last > 220: pts.append(p); last = c
    line = ','.join(f'{x:.5f},{y:.5f}' for x, y in pts); la, lo = [p[0] for p in pts], [p[1] for p in pts]; m = .02
    box = f'{min(la) - m:.4f},{min(lo) - m * 1.25:.4f},{max(la) + m:.4f},{max(lo) + m * 1.25:.4f}'
    return f'''[out:json][timeout:240];(way[highway](around:420,{line});way[highway~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"]({box});way[highway][bridge](around:900,{line});
way[building](around:700,{line});relation[building](around:700,{line});way[building]["building:levels"~"^([1-9][0-9][0-9]?)$"](around:2000,{line});way[building][height](around:2000,{line});
nwr[natural~"^(water|wetland|wood|peak)$"]({box});nwr[landuse~"^(forest|farmland|greenhouse_horticulture|orchard|residential|commercial|industrial|construction|railway|retail|grass|recreation_ground|cemetery)$"]({box});
nwr[leisure~"^(park|garden|playground|golf_course|pitch|track|picnic_table)$"]({box});way[railway~"^(rail|subway|light_rail|platform)$"]({box});way[waterway~"^(stream|ditch|drain|weir|dam)$"]({box});way[man_made~"^(bridge|pier)$"]({box});
nwr[amenity~"^(toilets|bicycle_parking|shelter|bench|drinking_water|cafe|bicycle_repair_station|bicycle_rental|parking|ferry_terminal)$"](around:300,{line});nwr[tourism](around:300,{line});nwr[information](around:200,{line});node[highway~"^(crossing|street_lamp)$"](around:120,{line});way[barrier](around:60,{line});nwr[checkpoint](around:300,{line}););out body geom;'''
jobs = [('https://overpass-api.de/api/interpreter', f'o{i}.json', urllib.parse.urlencode({'data': chunk(i)}).encode()) for i in range(6)]
dem = [(f'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N37_00_E{e}_00_DEM/Copernicus_DSM_COG_10_N37_00_E{e}_00_DEM.tif', f'dem/E{e}.tif') for e in (126, 127)]
with ThreadPoolExecutor(2) as x, ThreadPoolExecutor(2) as y:
    for r in list(y.map(lambda j: get(*j), dem)) + list(x.map(lambda j: get(*j), jobs)): print(*r, flush=True)
