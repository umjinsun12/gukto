"""남한강 안내 글(public/data/guide/namhangang.json)의 80.3km 뒤 거리를 게임 노선에서 다시 잰다: python3 scripts/routes/namhangang_guide.py  (numpy 가 필요하다)
좌표가 있는 곳은 그 좌표에서 가장 가까운 노선 위의 거리로, 구간의 처음과 끝이나 글 속의 거리는 이웃한 두 곳 사이를 비례로 나눠 옮긴다.
글이 이미 노선과 맞으면(끝 지점의 km 가 노선 길이와 같으면) 아무것도 바꾸지 않는다. 섬강교 고리(+392m, namhangang-seomgang.ts 의 onto)를 넣은 뒤 한 번 돌렸다"""
import json, os, re, sys
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); FILE = os.path.join(ROOT, 'public/data/guide/namhangang.json')
d = json.load(open(FILE)); P = np.array(json.load(open(os.path.join(ROOT, 'public/data/namhangang/route.json')))['p']).reshape(-1, 3)[:, [0, 2]]
L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; END = round(L[-1] / 1000, 1); FROM = 80.29; KEYS = {'km', '시작_km', '끝_km', '본선에서_갈라지는_km'}
if d['끝']['km'] == END: sys.exit('이미 노선과 같다')
onto = lambda km: km + .392 if km >= FROM else km
def along(lat, lon, near):
    q = np.array([(lon - 127.31) * 111320 * np.cos(np.radians(37.538)), (37.538 - lat) * 110988]); a, b = P[:-1], P[1:]; v = b - a
    t = np.clip(((q - a) * v).sum(1) / np.maximum((v * v).sum(1), 1e-9), 0, 1); r = np.hypot(*(a + v * t[:, None] - q).T); s = L[:-1] + t * (L[1:] - L[:-1]); r[abs(s - near) > 600] = 1e9; i = int(np.argmin(r)); return s[i] / 1000
pins = {FROM: FROM + .392}
def pin(o):
    if isinstance(o, dict):
        if isinstance(o.get('km'), (int, float)) and o['km'] > FROM and o.get('위도'): pins[o['km']] = along(o['위도'], o['경도'], onto(o['km']) * 1000)
        for v in o.values(): pin(v)
    elif isinstance(o, list):
        for v in o: pin(v)
pin(d); X = sorted(pins); Y = np.maximum.accumulate([pins[x] for x in X]); now = lambda km: km if km < FROM else float(np.interp(km, X, Y)); said = lambda t: t if float(t) < FROM else f'{now(float(t)):.{len(t.split(".")[1]) if "." in t else 0}f}'
words = lambda t: re.sub(r'(?<![\d.])(\d+(?:\.\d+)?)(~\d+(?:\.\d+)?)?(?= km)', lambda m: said(m[1]) + ('~' + said(m[2][1:]) if m[2] else ''), t)
def move(o):
    for k, v in (o.items() if isinstance(o, dict) else enumerate(o)):
        if k in ('거리', '거리_기준', '어긋난_자료', '출처'): continue
        if k in KEYS and isinstance(v, (int, float)): o[k] = round(now(v), 1)
        elif isinstance(v, str): o[k] = words(v)
        elif isinstance(v, (dict, list)): move(v)
move(d); d['거리']['지점자료_km'] = END; d['거리']['내용'] = f'공식 안내는 132 km, 여기서 달리는 길을 따라 잰 값은 {END} km입니다.'; d['어긋난_자료'][0]['내용'] = f'거리: 공식 132 km, 여기서 달리는 길 {END} km.'
m = round(END / d['예상시간']['가정_속도_kmh'] * 60); d['예상시간']['계산'] = f'약 {m // 60}시간 {m % 60}분'
d['거리_기준'] = d['거리_기준'].split(' 40.15 km 뒤는')[0] + ' 40.15 km 뒤는 게임 노선을 따라 다시 잰 값(새 다리, 강천보, 섬강교 고리를 돌아가는 만큼 0.8~1.5 km 늘어남)'
open(FILE, 'w').write(json.dumps(d, ensure_ascii=False, indent=1)); print('끝', END, 'km')
