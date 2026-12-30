"""한강 14.5~38km 길에서 스카이라인에 보이는 아파트와 업무 건물의 바닥꼴을 public/models/hangang-blocks.json 으로 줄여 적는다.

  python3 -I scripts/assets/blocks_hangang.py <OSM json 폴더> <노선 route.json> public/models/hangang-blocks.json src/core/hangang-blocks-at.ts

OSM json 은 Overpass 로 받은(영역은 NOTICE.md) building, building:part 자료(out body geom)다. 바닥꼴, 층수, 높이는 지도 값이고 벽의 생김새(LOOK)는 참고 자료에서 읽었다.
좌표는 지도 원점(37.55, 127.02)에서 동쪽, 남쪽 m. 항목: i OSM 번호, p 바닥 [x, z, ...], h 땅에서 옥상까지, n 층수, t 생김새, c [벽, 덧색], e 변마다 0 막힌 끝벽 1 길 쪽 2 뒤쪽, m 덧댄 상자 [바닥, 아래, 위, 색], y 꼭짓점마다 다른 꼭대기 높이, d 땅을 낮출 m"""
import glob, json, math, sys
from collections import defaultdict
src, route, out, at = sys.argv[1:5]; O = (37.55, 127.02); LM = 110988; LN = 111320 * math.cos(math.radians(O[0]))
r = json.load(open(route))['p']; P = [(r[i], r[i + 1], r[i + 2]) for i in range(0, len(r), 3)]; S = [0.]
for a, b in zip(P, P[1:]): S.append(S[-1] + math.hypot(b[0] - a[0], b[2] - a[2]))
B = {}
for f in sorted(glob.glob(src + '/*.json')):
    for e in json.load(open(f))['elements']:
        for k, g in enumerate([e['geometry']] if 'geometry' in e else [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and 'geometry' in m]):
            p = [((q['lon'] - O[1]) * LN, -(q['lat'] - O[0]) * LM) for q in g]; p = p[:-1] if p[0] == p[-1] else p
            if len(p) > 2: B[e['id'], k] = (e.get('tags', {}), p)
def num(v):
    try: return float(str(v).split()[0].replace('m', ''))
    except (ValueError, IndexError): return 0.
area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
mid = lambda p: (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
def inside(x, z, p):
    v = False
    for (a, b), (c, d) in zip(p, p[1:] + p[:1]):
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: v = not v
    return v
def near(x, z): return min(range(len(P)), key=lambda i: (P[i][0] - x) ** 2 + (P[i][2] - z) ** 2)

# 보이는 곳에 넣을 길의 구간(m)과, 앞 동에 가려도 넣는 동(잠실 리센츠와 엘스, 잠실주공5, 풍납동. 2015년 참고 자료와 견준 목록)
SPAN = ((14200, 29900), (30500, 33200), (35000, 38000))
LIST = {*range(394541406, 394541423), *range(394541462, 394541479), *range(472445662, 472445680), 472445630, 472445631, 472445636, 472445637, 472445638, *range(664696234, 664696241), 804766380, 129600576, 129600577, 129600581, 468748457, 19539828, 1425825238}
# 길 40m 마다 둘러보아 둑(4.5도) 위 스카이라인에 보이는 건물을 센다
C = []
for q, (t, p) in B.items():
    n = num(t.get('building:levels')); h = num(t.get('height')) or n * 2.85
    if 'building' in t and n >= 5 and h >= 13: C.append((q, p, h, n, *mid(p)))
seen = defaultdict(int); last = -1
for s, (x, _, z) in zip(S, P):
    if not any(a <= s <= b for a, b in SPAN) or int(s / 40) == last: continue
    last = int(s / 40); sky = [(math.tan(math.radians(4.5)), None)] * 720
    for q, p, h, n, cx, cz in C:
        if math.hypot(cx - x, cz - z) > 650: continue
        m = math.atan2(cx - x, z - cz); R = [(math.atan2(X - x, z - Z) - m + math.pi) % math.tau - math.pi for X, Z in p]
        if max(R) - min(R) > 3: continue
        e = (h + 1) / max(20, min(math.hypot(X - x, Z - z) for X, Z in p))
        for k in range(math.floor((m + min(R)) * 360 / math.pi), math.ceil((m + max(R)) * 360 / math.pi)):
            if e > sky[k % 720][0]: sky[k % 720] = (e, q)
    c = defaultdict(int)
    for _, q in sky: c[q] += 1
    for q, k in c.items():
        if q and k >= 3: seen[q] += k

# 이미 멀리서도 보이는 건물(hangang-bridges.ts 의 SKYLINE)로 그리는 파크원과 IFC 3
SKIP = {874639189, 874639190, 621752528}
PARTS = {6033900: ('lg', '#a9b6bf', '#77858f'), 64989671: ('gold', '#c9b18f', '#8d7a63'), 621752526: ('glass', '#7f9bb2', '#5f7486')}
# 생김새: gls 흰 벽과 유리 줄, slot 세로 홈이 진 탑, cor 복도식, sta 계단식, tow 새 고층, res 유리가 많은 고층, glass 유리벽, dark 짙은 유리, ofc 창 띠
LOOK = {}
def look(t, c, d, *ids):
    for i in ids: LOOK[i] = (t, c, d)
look('dark', '#3e5d74', '#33424f', 682324745); look('dark', '#36536a', '#2f3d49', 682324747, 682324748)               # 50 오른쪽 끝까지 이어지는 푸른 유리
look('dark', '#3b5b78', '#2f4152', 682325399)                                                                         # 49 짙은 푸른 유리에 가로줄
look('ofc', '#c3c8cc', '#a6abae', 681811695)                                                                          # 52 긴 흰 띠
look('sta', '#c2c0ba', '#aeaba4', 681811706, 681811699, 681811710, 681811702, 681811719, 681811692)                   # 52 왼쪽 흰 계단탑 줄
look('cor', '#c0bdb5', '#978c80', 681810117, 681810121)                                                               # 53 회색 복도와 갈색 계단탑
look('sta', '#cbc8c1', '#b9b5ac', 681798608, 681798607)                                                               # 54 흰 14층
look('ofc', '#a8a693', '#7f8a72', 681798348, 681810129, 681798345, 681798347)                                         # 54 학교
look('cor', '#cbc9c3', '#b5b2a9', *(i for i in range(681797964, 681797989)), 1099922720, 1099922721)                  # 56
look('glass', '#9aa5ad', '#828d95', 681796987)                                                                        # 56 회청색 고층
look('res', '#a9b0ba', '#6e7888', 681796864, 681796856)                                                               # 57
look('cor', '#d6d5cf', '#c9cbbf', 469650416, 469650417, 469650418, 469650419, 469650420, 431800076, 431800077)        # 81, 82 흰 복도식
look('res', '#b3b1aa', '#6f9fb8', 436407217, 436407219, 436407221, 436407213)                                         # 83 푸른 유리 고층
look('sta', '#9c9285', '#8f8577', *(i for i in range(436407130, 436407205)), 432034149, 432034150, 432034151, 804171134)  # 85~87 갈색 계단식
look('sta', '#b5a78f', '#a8977d', *(i for i in range(193180200, 193180240)))
look('cor', '#c9c3b0', '#bfb8a4', 192743508, 192743514, 192743528)                                                    # 91 크림색 복도식
look('sta', '#d9d8da', '#cfced1', 513582413, 513582410, 513582412, 513582409, 513582415, 513582416)                   # 94 흰 계단식
look('res', '#cfd2d4', '#aebfcb', 633166602, 991708309, 991708310, 356476364)                                         # 95
look('tow', '#d2c9b7', '#b9b09f', 884138623, 884138619, 884138622, 884138621, 884138620)                              # 99 베이지 고층
JAMSIL = {*range(394541406, 394541479), *range(472445630, 472445680), *range(664696234, 664696241), 804766380}
look('slot', '#a2a4a7', '#43454a', *(i for i in JAMSIL if i in LIST))                                                  # 107~109 밝은 회색 끝벽, 짙은 옥상 모자
look('cor', '#b7b0a6', '#a0988d', 129600576, 129600577, 129600581, *range(468748457, 468748467))                      # 110 복도식 15층
look('gls', '#e3e4e2', '#dcdcd8', 19539828, 990211061, 19539827, 503505200, 503505202)                                # 122 흰 벽에 넓은 유리 줄, 살구색은 몇 층씩 조각으로
look('res', '#bfc2ba', '#b07f6c', 1425825238, *range(1301456856, 1301456870))                                          # 127 회색 벽에 푸른 창, 붉은 벽돌색 옥상
# 고도 자료가 지붕까지 재어 아파트 단지의 땅이 부푼 곳: 낮출 m. 압구정은 바로 앞 찻길이 자전거길보다 7~9m 높은데 단지 땅은 13~16m 로 나온다(어림. 89번 자료에서는 둑에 가려 보이지 않는다)
SINK = {i: 8 for i in range(193180200, 193180240)}
def default(t, h, n):
    y = int(num(t.get('start_date', '')[:4])); k = t.get('building')
    if k in ('office', 'commercial', 'hotel'): return ('glass', '#a7adb0', '#8b9195') if h > 55 else ('ofc', '#b9b7b0', '#9f9d97')
    if k in ('church', 'hospital', 'school', 'public', 'yes', 'part'): return ('ofc', '#bdb8ae', '#a49f95')
    if y >= 2012: return ('res', '#b3c0ca', '#7f94a4')
    if y >= 1995 or n > 17: return ('tow', '#cfcabf', '#b8b2a6')
    return ('sta', '#cbc6bb', '#bab4a7')

A = []; AT = []
def put(i, p, h, n, t, c, d, tops=None):
    if area(p) < 0: p = p[::-1]; tops = tops and tops[::-1]
    E = [(a, b, math.dist(a, b)) for a, b in zip(p, p[1:] + p[:1])]; cx, cz = mid(p); k = near(cx, cz); g = (P[k][0] - cx, P[k][2] - cz); long = max(e[2] for e in E); e = ''
    for a, b, l in E:
        nx, nz = (b[1] - a[1]), -(b[0] - a[0])                      # 바깥쪽
        ax = max(E, key=lambda e: e[2]); al = abs((b[0] - a[0]) * (ax[1][0] - ax[0][0]) + (b[1] - a[1]) * (ax[1][1] - ax[0][1])) / max(.01, l * ax[2])
        if i in JAMSIL: e += '0' if 9 < l < 16.5 and al < .7 else '2'; continue   # ㄱ, Y 꼴의 탑: 짧은 끝벽만 막힌 벽
        e += '0' if t in ('cor', 'sta', 'gls') and (al < .7 or l < 3.) else '1' if nx * g[0] + nz * g[1] > 0 else '2'
    # 긴 판상형: 길 쪽 벽에 붙은 계단탑과 옥상 탑
    m = []
    if i in JAMSIL:                                                 # 승강기탑과 그 위의 넓은 짙은 모자
        a, b, l = max(E, key=lambda q: q[2]); ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        spots = [((a[0] + b[0]) / 2 * .55 + cx * .45, (a[1] + b[1]) / 2 * .55 + cz * .45)] if l < 34 else [(a[0] + ux * l * k + (cx - a[0] - ux * l / 2) * .5, a[1] + uz * l * k + (cz - a[1] - uz * l / 2) * .5) for k in (.25, .75)]
        for x, z in spots:
            for w, v, y0, y1 in ((3.8, 3., h - 1, h + 6.), (5.6, 4.8, h + 6., h + 7.2)): m.append([[round(q, 1) for a_, b_ in ((-w, -v), (w, -v), (w, v), (-w, v)) for q in (x + ux * a_ - uz * b_, z + uz * a_ + ux * b_)], round(y0, 1), round(y1, 1), 1])
    elif t in ('cor', 'sta', 'gls') and long > 24:
        a, b, l = max((q for q, c_ in zip(E, e) if c_ == '1'), key=lambda q: q[2], default=E[0]); ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l; nx, nz = uz, -ux
        full = [((q[0] - a[0]) * ux + (q[1] - a[1]) * uz) for q in p]; f0, f1 = min(full), max(full); L = f1 - f0; c_n = max(1, round(L / 36)); dp = max((q[0] - a[0]) * nx + (q[1] - a[1]) * nz for q in p)
        simple = len(p) <= 9
        # 지도 바닥꼴에 튀어나온 계단탑이 있으면 그 자리에, 없으면 36m 마다 세운다
        off = lambda q: (q[0] - a[0]) * nx + (q[1] - a[1]) * nz; al_ = lambda q: (q[0] - a[0]) * ux + (q[1] - a[1]) * uz
        bump = [(al_(u), al_(v)) for u, v, w in E if w < 14 and w > 2.5 and off(u) > dp - .9 and off(v) > dp - .9 and dp > 1.2]
        spots = [((u + v) / 2, abs(v - u) / 2) for u, v in bump] if bump and not simple else [(f0 + L * (j + .5) / c_n, 2.9) for j in range(c_n)]; hit = bool(bump) and not simple
        for s, w in spots:
            d0, d1 = (dp + .3, dp - 6.) if hit else (dp + (1.9 if t == 'cor' else .5), dp - 5.) if simple else (dp - .6, dp - 6.); q = [(a[0] + ux * u + nx * v, a[1] + uz * u + nz * v) for u, v in ((s - w, d0), (s + w, d0), (s + w, d1), (s - w, d1))]
            m.append([[round(v, 1) for k_ in q for v in k_], 0 if simple or hit else round(h - 1, 1), round(h + 4.6, 1), 1])
    elif t in ('tow', 'res'):
        q = [(cx + (x - cx) * .52, cz + (z - cz) * .52) for x, z in p]; m.append([[round(v, 1) for k_ in q for v in k_], round(h - 1, 1), round(h + 5.5, 1), 1])
    A.append(dict(i=i, p=[round(v, 1) for q in p for v in q], h=round(h, 1), n=int(n), t=t, c=[c, d], e=e, s=round(S[k]), **({'d': SINK[i]} if i in SINK else {}), **({'m': m} if m else {}), **({'y': tops} if tops else {})))
for i in LIST: seen[i, 0] += 40 if (i, 0) in B else 0
for (i, k), v in sorted(seen.items()):
    if v < 40 and i not in PARTS or i in SKIP: continue
    t, p = B[i, k]; AT.append('%.1f, %.1f' % mid(p)); n = num(t.get('building:levels')); h = num(t.get('height')) or n * 2.75 + 1.5
    if i in PARTS:
        w, c, d = PARTS[i]
        for (j, _), (u, q) in B.items():
            if 'building:part' in u and 'building' not in u and num(u.get('min_height')) < 10 and inside(*mid(q), p):
                H = num(u.get('height')); tops = None
                if u.get('roof:shape') == 'skillion':          # 다른 채와 맞닿은 꼭짓점이 높고 바깥쪽이 낮다
                    O_ = [w_ for (_, _), (u_, w_) in B.items() if 'building:part' in u_ and u_.get('roof:shape') != 'skillion' and num(u_.get('height')) > H - 1 and w_ is not q]
                    tops = [round(H if any(math.dist(v, w_) < 1.2 for o in O_ for w_ in o) else H - num(u.get('roof:height')), 1) for v in q]
                    if len(set(tops)) < 2:                     # 맞닿은 꼭짓점이 없으면 가까운 두 점을 높게 본다
                        o = min(O_, key=lambda o: math.dist(mid(o), mid(q))); k_ = sorted(range(len(q)), key=lambda v: min(math.dist(q[v], w_) for w_ in o))[:2]; tops = [round(H if v in k_ else H - num(u.get('roof:height')), 1) for v in range(len(q))]
                put(j, q, H, max(1, round(H / 4.)), w, *(('#66717a', d) if i == 64989671 and len(q) < 8 and H > 200 else (c, d)), tops=tops)
        continue
    w, c, d = LOOK.get(i) or default(t, h, n); put(i, p, h, n, w, c, d)
# 지도 자동 상자를 뺄 자리. 꼭짓점 평균으로 견준다
open(at, 'w').write('/** 따로 그리는 한강 건물(models/hangang-blocks.json)의 바닥 꼭짓점 평균 [동, 남, ...]. 같은 자리의 지도 자동 상자를 뺀다. scripts/assets/blocks_hangang.py 가 적는다 */\nexport const BLOCKS_AT = [' + ', '.join(AT) + '];\n')
A.sort(key=lambda q: q['s']); json.dump(A, open(out, 'w'), separators=(',', ':')); print(len(A), len(json.dumps(A)), {t: sum(q['t'] == t for q in A) for t in set(q['t'] for q in A)})
