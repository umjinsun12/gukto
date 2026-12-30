#!/usr/bin/env python3
"""국토종주(아라서해갑문 → 낙동강 하굿둑) 노선·고도·인증센터·시설 자료를 만든다.

  python -I scripts/prepare_route.py fetch <raw_dir>
  python -I scripts/prepare_route.py build <raw_dir> public/data/gukto/route.json

필요한 것: numpy, scipy, pillow. 원본은 저장소에 넣지 않는다.

규칙
- 선은 OSM 자전거길 관계를 인증센터 순서대로 이은 최단 경로다.
- OSM 선이 행정안전부 노선좌표(공식)와 크게 다르면 공식 선을 따른다.
- 서울은 공식 안내의 두 갈래(뚝섬/광나루) 가운데 광나루(남쪽)를 따른다.
"""
import csv, glob, io, json, math, os, sys, time, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree

UA = {'User-Agent': 'terrain-prep/0.1'}
OVERPASS = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
RELATIONS = '4145848,8280682,8280693,8281515,8283141,8371341'
STEP = 25.0          # 고도 표본 간격(m)
OUT_STEP = 100.0     # 화면·계산용 간격(m)
MEDIAN_M, SIGMA_M = 300, 100   # 고도 잡음 거르기
CLIMB_H = 10.0       # 누적 상승을 셀 때 무시하는 잔물결 크기(m)

# (행안부 이름, 화면 이름, 구간)  이름 끝 * 는 경유점
SECTIONS = ['아라자전거길', '한강(서울)', '남한강자전거길', '새재자전거길', '낙동강자전거길']
OFFICIAL_KM = [21, 56, 132, 100, None]
STOPS = [
    ('아라서해갑문', '아라서해갑문', 0), ('아라한강갑문', '아라한강갑문', 0), ('여의도서울마리나', '여의도', 1),
    ('광나루자전거공원', '광나루 자전거공원', 1), ('팔당대교*', '', 1), ('능내역', '능내역', 2),
    ('양평군립미술관', '양평(군립미술관)', 2), ('이포보', '이포보', 2), ('여주보', '여주보', 2), ('강천보', '강천보', 2),
    ('비내섬', '비내섬', 2), ('목행교*', '', 2), ('충주탄금대', '충주탄금대', 2), ('수안보온천', '수안보온천', 3),
    ('이화령휴게소', '이화령휴게소', 3), ('문경불정역', '문경불정역', 3), ('상주상풍교', '상주상풍교', 3),
    ('상주보', '상주보', 4), ('낙단보', '낙단보', 4), ('구미보', '구미보', 4), ('칠곡보', '칠곡보', 4),
    ('강정고령보', '강정고령보', 4), ('달성보', '달성보', 4), ('합천창녕보', '합천창녕보', 4),
    ('창녕함안보', '창녕함안보', 4), ('양산물문화관', '양산물문화관', 4), ('낙동강하구둑', '낙동강하굿둑', 4),
]
VIA = {'목행교*': (37.0195, 127.9033)}
# 두 출처가 갈라지는 곳: 공식 노선좌표에서 잘라 쓰는 부분 (노선 번호, 시작, 끝)
OFFICIAL_CUTS = [
    ('4', (36.6448, 128.1489), (36.6182, 128.2056), '문경 불정역 남쪽'),
    ('5', (35.73642, 128.41989), (35.7086, 128.43639), '달성보 바로 남쪽'),
    ('5', (35.6071, 128.3819), (35.5907, 128.3613), '합천창녕보 바로 앞'),
]
VIEW_3D = [(37.521993, 127.290767), (37.544489, 127.331986)]  # 3D로 만든 구간의 양 끝
# 정상 이름: OSM 고개 이름이 노선 300m 안에 있을 때만 쓴다. 표고 출처를 함께 적는다.


def hav(a, b):
    a, b = np.radians(a), np.radians(b)
    d = b - a
    h = np.sin(d[..., 0] / 2) ** 2 + np.cos(a[..., 0]) * np.cos(b[..., 0]) * np.sin(d[..., 1] / 2) ** 2
    return 2 * 6371008.8 * np.arcsin(np.sqrt(h))


def xy(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 1] * 111195 * math.cos(math.radians(36.5)), p[..., 0] * 111195], -1)


def overpass(query, path):
    if os.path.exists(path):
        return
    for _ in range(3):
        try:
            req = urllib.request.Request(OVERPASS, urllib.parse.urlencode({'data': query}).encode(), UA)
            body = urllib.request.urlopen(req, timeout=110).read()
            json.loads(body)
            open(path, 'wb').write(body)
            return
        except Exception as e:  # noqa: BLE001 - 다시 시도한 뒤 알린다
            err = e
            time.sleep(3)
    raise RuntimeError(f'{path}: {err}')


def elements(path):
    return json.load(open(path, encoding='utf-8'))['elements']


def official(raw):
    """data.go.kr 3038533 (행정안전부_자전거길 DB) — 이용허락범위 제한 없음."""
    z = zipfile.ZipFile(f'{raw}/mois.zip')
    tables = []
    for n in z.namelist()[:2]:
        b = z.read(n)
        try:
            t = b.decode('utf-8-sig')
        except UnicodeDecodeError:
            t = b.decode('cp949')
        tables.append(list(csv.reader(io.StringIO(t)))[1:])
    routes = {}
    for r in tables[0]:
        try:
            routes.setdefault(r[1], []).append((float(r[2]), float(r[3])))
        except ValueError:
            continue  # 원본에 깨진 줄이 2개 있다(동해안 노선)
    pois = [(r[0], r[1], float(r[3]), float(r[2])) for r in tables[1]]
    return {k: np.array(v) for k, v in routes.items()}, pois


# ---------------------------------------------------------------- 노선

def build_line(raw):
    routes, pois = official(raw)
    cert = {n.replace('인증센터', ''): (la, lo) for k, n, la, lo in pois if k == '인증센터'}
    cert['팔당대교*'] = cert.pop('팔당대교')
    index, pts, edges = {}, [], {}

    def node(la, lo):
        k = (round(la, 7), round(lo, 7))
        if k not in index:
            index[k] = len(pts)
            pts.append(k)
        return index[k]

    def add(ids, cost, ref):
        for a, b in zip(ids, ids[1:]):
            k = (min(a, b), max(a, b))
            if a != b and k not in edges:
                edges[k] = (cost, ref)

    for e in elements(f'{raw}/relations.json'):
        if str(e['id']) not in RELATIONS.split(','):
            continue
        for m in e['members']:
            if m['type'] == 'way' and 'geometry' in m:
                add([node(g['lat'], g['lon']) for g in m['geometry'] if g], 1.0, m['ref'])
    main = np.array(sorted({i for k in edges for i in k}))
    tree = cKDTree(xy(np.array(pts)[main]))
    near = lambda c: int(main[tree.query(xy(c))[1]])
    force = []
    for r, a, b, _ in OFFICIAL_CUTS:
        p = routes[r]
        t = cKDTree(xy(p))
        i, j = int(t.query(xy(a))[1]), int(t.query(xy(b))[1])
        cut = p[i:j + 1] if i < j else p[j:i + 1][::-1]
        ids = [near(cut[0])] + [node(*c) for c in cut] + [near(cut[-1])]
        force.append((ids[0], ids[-1]))
        add(ids, 0.05, -1)
    for e in elements(f'{raw}/gaps.json'):
        if e['tags'].get('bicycle') != 'no' and e['tags'].get('footway') != 'sidewalk':
            add([node(g['lat'], g['lon']) for g in e['geometry'] if g], 5.0, 0)
    P = np.array(pts)
    ab = np.array(list(edges))
    length = hav(P[ab[:, 0]], P[ab[:, 1]])
    cost = np.array([v[0] for v in edges.values()]) * length + 0.001
    n = len(P)
    _, lab = connected_components(coo_matrix((cost, (ab[:, 0], ab[:, 1])), shape=(n, n)), directed=False)
    jumps = [(int(main[a]), int(main[b])) for a, b in tree.query_pairs(130) if lab[main[a]] != lab[main[b]]]
    if jumps:
        j = np.array(jumps)
        cost = np.r_[cost, hav(P[j[:, 0]], P[j[:, 1]]) * 8 + 20]
        ab = np.vstack([ab, j])
    G = coo_matrix((cost, (ab[:, 0], ab[:, 1])), shape=(n, n)).tocsr()
    G = G.maximum(G.T)
    stops = [near(VIA.get(k) or cert[k]) for k, _, _ in STOPS]
    path, at = [stops[0]], [0]
    for a, b in zip(stops, stops[1:]):
        _, prev = dijkstra(G, indices=a, return_predecessors=True)
        leg = [b]
        while leg[-1] != a:
            if prev[leg[-1]] < 0:
                raise RuntimeError('노선이 끊겼다')
            leg.append(int(prev[leg[-1]]))
        path += leg[::-1][1:]
        at.append(len(path) - 1)
    q = P[path]
    refs = [edges.get((min(a, b), max(a, b)), (0, 0))[1] for a, b in zip(path, path[1:])]
    return q, refs, at, cert, routes, pois


# ---------------------------------------------------------------- 고도

class Dem:
    def __init__(self, raw):
        self.dir, self.cache = f'{raw}/z12', {}

    def value(self, x, y):
        t = (x // 256, y // 256)
        if t not in self.cache:
            a = np.asarray(Image.open(f'{self.dir}/{t[0]}_{t[1]}.png').convert('RGB')).astype(float)
            self.cache[t] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        return self.cache[t][y % 256, x % 256]

    def at(self, la, lo):
        n = 4096 * 256
        x = (lo + 180) / 360 * n - .5
        y = (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n - .5
        i, j = math.floor(x), math.floor(y)
        f, g = x - i, y - j
        v = self.value
        return (v(i, j) * (1 - f) + v(i + 1, j) * f) * (1 - g) + (v(i, j + 1) * (1 - f) + v(i + 1, j + 1) * f) * g


def smooth(z):
    return gaussian_filter1d(median_filter(z, int(MEDIAN_M / STEP) | 1), SIGMA_M / STEP)


def climbs(z, h):
    """h보다 작은 오르내림은 잡음으로 보고, (바닥, 꼭대기) 번호 쌍을 돌려준다."""
    out, lo, hi, up = [], 0, 0, False
    for i, v in enumerate(z):
        if up:
            if v > z[hi]:
                hi = i
            elif z[hi] - v >= h:
                out.append((lo, hi))
                up, lo = False, i
        else:
            if v < z[lo]:
                lo = i
            elif v - z[lo] >= h:
                up, hi = True, i
    if up:
        out.append((lo, hi))
    return out


def gain(z, h):
    return float(sum(z[b] - z[a] for a, b in climbs(z, h)))


# ---------------------------------------------------------------- 만들기

def build(raw, out):
    q, refs, at, cert, routes, pois = build_line(raw)
    d = np.r_[0, np.cumsum(hav(q[:-1], q[1:]))]
    total = float(d[-1])
    tags = {e['id']: e['tags'] for e in elements(f'{raw}/waytags.json')}
    s = np.arange(0, total, STEP)
    la, lo = np.interp(s, d, q[:, 0]), np.interp(s, d, q[:, 1])
    dem = Dem(raw)
    raw_z = np.array([dem.at(a, b) for a, b in zip(la, lo)])
    seg = np.clip(np.searchsorted(d, s, side='right') - 1, 0, len(refs) - 1)
    deck = np.array([bool({'bridge', 'tunnel'} & tags.get(refs[i], {}).keys()) for i in seg])
    fixed = raw_z.copy()
    fixed[deck] = np.interp(s[deck], s[~deck], raw_z[~deck])  # 다리·터널은 양 끝을 잇는다
    z = smooth(fixed)

    # 공식 선과의 거리: 점 간격이 1.3km를 넘는 연결은 순서가 끊긴 것으로 본다
    ref = []
    for k in '12345':
        p = routes[k]
        for a, b in zip(p[:-1], p[1:]):
            L = float(hav(a, b))
            if L < 1300:
                m = max(1, int(L // 20))
                ref += [a + (b - a) * t / m for t in range(m)]
    off = cKDTree(xy(np.array(ref))).query(xy(np.stack([la, lo], -1)))[0]
    apart, i = [], 0
    while i < len(s):
        if off[i] > 80:
            j = i
            while j + 1 < len(s) and off[j + 1] > 80:
                j += 1
            if s[j] - s[i] > 300:
                apart.append([round(s[i]), round(s[j]), round(float(off[i:j + 1].max()))])
            i = j
        i += 1

    centers = []
    marks = [float(d[k]) for k in at]
    line_tree = cKDTree(xy(np.stack([la, lo], -1)))
    kwater = {}
    for r in csv.reader(io.StringIO(open(f'{raw}/kwater.csv', 'rb').read().decode('cp949'))):
        kwater[r[2].replace(' ', '').replace('하굿둑', '하구둑')] = r
    for (key, name, sec), m in zip(STOPS, marks):
        if key.endswith('*'):
            continue
        k = {'여의도서울마리나': '여의도', '양평군립미술관': '양평자전거쉼터'}.get(key, key)
        w = kwater[k]
        c = cert[key]
        centers.append(dict(name=name, s=round(m), lat=round(c[0], 5), lon=round(c[1], 5), section=sec,
                            off=round(float(hav(np.array(c), np.array([np.interp(m, d, q[:, 0]), np.interp(m, d, q[:, 1])])))),
                            staffed=w[6].strip() == '유인', hours=w[5].strip(), address=w[3].strip()))
    c = next(x for x in centers if x['name'].startswith('양평'))
    c['note'] = '2024년 좌표는 군립미술관, 현재 공식 목록은 양평자전거쉼터(남한강자전거길 2899)다. 옮긴 위치는 확인하지 못했다.'

    # 오르막: 40m 이상 오르는 곳. 작은 내리막(12m 미만)은 이어 본다
    passes = [e for f in sorted(glob.glob(f'{raw}/place*.json')) for e in elements(f)
              if 'place' not in e['tags'] and e['tags'].get('name')]
    def find_hills(z, pos, la, lo):
        hills = []
        for a, b in climbs(z, 12):
            if z[b] - z[a] < 40:
                continue
            # 완만한 앞부분을 잘라 실제 오르막 시작을 찾는다: 평균 경사가 가장 뚜렷한 시작점
            cand = range(a, max(a + 1, b - int(300 / STEP)))
            a = max(cand, key=lambda i: (z[b] - z[i]) ** 1.5 / max(1, (b - i) * STEP) ** .5)
            if z[b] - z[a] < 40:
                continue
            near = [(float(hav(np.array([e['lat'], e['lon']]), np.array([la[b], lo[b]]))), e) for e in passes]
            near = sorted((x for x in near if x[0] < 350), key=lambda x: x[0])
            w = int(200 / STEP)
            steep = max((z[i + w] - z[i]) / 200 for i in range(a, max(a + 1, b - w)))
            hills.append(dict(name=near[0][1]['tags']['name'] if near else '', from_=round(pos[a]), to=round(pos[b]),
                              gain=round(float(z[b] - z[a])), top=round(float(z[b])), steep=round(float(steep) * 100, 1),
                              osmEle=near[0][1]['tags'].get('ele') if near else None))
        for h in hills:
            h['from'] = h.pop('from_')
        return hills

    hills = find_hills(z, s, la, lo)
    hills_back = find_hills(z[::-1], s[::-1], la[::-1], lo[::-1])

    places, names = [], set()
    for f in sorted(glob.glob(f'{raw}/place*.json')):
        for e in elements(f):
            t = e['tags']
            if t.get('place') in ('city', 'town', 'village', 'suburb') and t.get('name'):
                dist, i = line_tree.query(xy((e['lat'], e['lon'])))
                if e['id'] not in names and dist < 3500:
                    names.add(e['id'])
                    places.append([t['name'], round(float(s[i])), round(float(dist)), t['place']])
    places.sort(key=lambda x: x[1])

    g = np.arange(0, total + OUT_STEP, OUT_STEP)
    ele = np.interp(g, s, z)
    ls = np.arange(0, total + 250, 250).clip(max=total)
    sec_at = [0.0]
    for i in range(1, len(STOPS)):
        if i + 1 == len(STOPS) or STOPS[i + 1][2] != STOPS[i][2]:
            sec_at.append(marks[i])
    sections = [dict(name=SECTIONS[i], from_=round(sec_at[i]), to=round(sec_at[i + 1]), officialKm=OFFICIAL_KM[i],
                     gain=round(gain(z[int(sec_at[i] / STEP):int(sec_at[i + 1] / STEP)], CLIMB_H))) for i in range(5)]
    for x in sections:
        x['from'] = x.pop('from_')
    view = [round(float(s[line_tree.query(xy(c))[1]])) for c in VIEW_3D]
    doc = dict(
        view3d=view,
        total=round(total), step=OUT_STEP, ele=[round(float(v), 1) for v in ele],
        line=dict(step=250, lat=[round(float(v), 5) for v in np.interp(ls, d, q[:, 0])],
                  lon=[round(float(v), 5) for v in np.interp(ls, d, q[:, 1])]),
        sections=sections, centers=centers, climbs=hills, climbsBack=hills_back, places=places,
        check=dict(rawGain=round(float(np.maximum(np.diff(raw_z), 0).sum())), smoothGain=round(gain(z, 5)),
                   gain=round(gain(z, CLIMB_H)), within80m=round(float((off <= 80).mean()), 4), apart=apart,
                   officialCuts=[c[3] for c in OFFICIAL_CUTS]),
        dates=dict(mois='2024-02-29', kwater='2026-09-14', osm='2026-12-25', bikego='2026-12-25'))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(doc, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('총', round(total / 1000, 1), 'km', doc['check'])
    for x in sections:
        print(x['name'], round((x['to'] - x['from']) / 1000, 1), '공식', x['officialKm'], '상승', x['gain'])
    for h in hills:
        print(h)
    print({k: sum(a[0] == i for a in amen) for i, k in enumerate(kinds)}, len(places))
    return q


def fetch(raw):
    os.makedirs(f'{raw}/z12', exist_ok=True)
    for pk, detail, name in (('3038533', 'uddi:e8d38e9d-924b-41da-a1b8-d33cfbe951ab', 'mois.zip'),
                             ('15006196', 'uddi:988e4ebf-6970-4a9b-a60e-8165eb74520a', 'kwater.csv')):
        if not os.path.exists(f'{raw}/{name}'):
            u = ('https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?recommendDataYn=Y&publicDataPk='
                 f'{pk}&publicDataDetailPk={detail}&fileDetailSn=1')
            info = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
            fid = info['atchFileId'] if 'atchFileId' in info else info['dataSetFileDetailInfo']['atchFileId']
            u = f'https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId={fid}&fileDetailSn=1&insertDataPrcus=N'
            open(f'{raw}/{name}', 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read())
    overpass(f'[out:json][timeout:100];rel(id:{RELATIONS});out geom;', f'{raw}/relations.json')
    overpass(f'[out:json][timeout:80];rel(id:{RELATIONS});way(r);out tags;', f'{raw}/waytags.json')
    h = 'way[highway~"^(cycleway|path|footway|pedestrian|residential|unclassified|tertiary|secondary|service|living_street|track)$"]'
    boxes = ['37.225,127.675,37.285,127.735', '35.375,128.605,35.392,128.625', '36.98,127.88,36.995,127.91', '37.51,127.40,37.52,127.415']
    overpass('[out:json][timeout:80];(' + ''.join(f'{h}({b});' for b in boxes) + ');out geom;', f'{raw}/gaps.json')
    q = build_line(raw)[0]
    d = np.r_[0, np.cumsum(hav(q[:-1], q[1:]))]

    def line(a, b, step):
        return ','.join(f'{np.interp(v, d, q[:, 0]):.5f},{np.interp(v, d, q[:, 1]):.5f}' for v in np.arange(a, min(b, d[-1]) + 1, step))
    jobs = []
    for c in range(int(d[-1] // 30000) + 1):
        p = line(c * 30000, (c + 1) * 30000, 400)
    for c in range(4):
        p = line(c * 155000, (c + 1) * 155000, 2000)
        jobs.append((f'[out:json][timeout:45];(node[place~"^(city|town|village|suburb)$"](around:3500,{p});'
                     f'node[mountain_pass=yes](around:1500,{p});node[natural=saddle](around:1500,{p}););out;', f'{raw}/place{c}.json'))
    tiles = set()
    for la, lo in q[::2]:
        for a in (-.004, .004):
            for b in (-.005, .005):
                tiles.add((int((lo + b + 180) / 360 * 4096),
                           int((1 - math.asinh(math.tan(math.radians(la + a))) / math.pi) / 2 * 4096)))

    def tile(t):
        f = f'{raw}/z12/{t[0]}_{t[1]}.png'
        if not os.path.exists(f):
            u = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{t[0]}/{t[1]}.png'
            open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read())
    with ThreadPoolExecutor(3) as a, ThreadPoolExecutor(8) as b:
        x = a.map(lambda j: overpass(*j), jobs)
        list(b.map(tile, tiles))
        list(x)


if __name__ == '__main__':
    if sys.argv[1] == 'fetch':
        fetch(sys.argv[2])
    else:
        build(sys.argv[2], sys.argv[3])
