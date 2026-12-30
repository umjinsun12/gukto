"""낙동강하굿둑 모형을 한 파일로 굽는다. 묶음 넷(0~3)을 나란히 굽고 마지막에 합친다.
for i in 0 1 2 3; do blender -b --factory-startup -t 2 -P scripts/assets/hagudduk.py -- <작업 폴더> $i & done; wait
blender -b --factory-startup -P scripts/assets/hagudduk.py -- <작업 폴더> public/models/hagudduk.glb
그다음 node scripts/assets/pack_glb.mjs public/models/hagudduk.glb
수문탑 1~10번은 모양이 같아 한 벌만 굽고 번호판만 열 장 굽는다. 이름 끝의 _0, _1, _2 는 가까운, 중간, 먼 모습이다. 모두 둑의 축 좌표(u, y, w)로 저장한다."""
import sys, os, pickle
WORK, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; sys.argv = ['x', '--', '/dev/null']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hagudduk_dam as D, hagudduk_site as S
from hagudduk_kit import B, Kit
WET = -10.
def lit(s, lo=.42):
    """유리와 글자는 그늘에 묻히지 않게 하고, 길바닥의 줄은 난간 그늘을 그대로 받는다"""
    g, f = B.LAYERS.index('glass'), B.LAYERS.index('leaf')
    for l in s.l: l[1] = max(l[1], .8 if l[0] == g else .72 if l[0] == f else lo)
    return s
JOB, P = [], {}
def job(name, make, dist, rays, floor, lo=.42): JOB.append((name, lambda: lit(make().shade(dist, rays, floor=floor), lo)))
for l in (0, 1, 2):
    R = (26, 18, 14)[l]
    for n, m, f in (('tower', D.tower, WET), ('hall', D.hall, WET), ('bay', D.bay, WET), ('lamp', D.lamp, None)): job(f'{n}_{l}', lambda m=m, l=l: m(l), 8. if n != 'lamp' else 3., R, f)
    for k in range(3): job(f'westroad{"abc"[k]}_{l}', lambda k=k, l=l: S.westroad(l, k), 6., R, -.2, .5)
    for n, f in (('terrace', -2.6), ('lock', -8.), ('underpass', S.RY), ('lane', S.RY), ('slope_', None), ('plaza', S.PY), ('monument', S.PY), ('center', -.2), ('giwa', S.PY), ('kwater', S.PY), ('beacon', S.PY), ('eastroad', None), ('lion', -.1), ('park', -1.)): job(f'{n.strip("_")}_{l}', lambda n=n, l=l: getattr(S, n)(l), 6., R, f, .5 if n != 'underpass' else .3)
for l in (0, 1): job(f'grit_{l}', lambda l=l: D.grit(l), 3., 16, 0.)
for n, m in (('way', D.way), ('westway', S.westway), ('eastway', S.eastway), ('spur', S.spur)): job(f'{n}_0', lambda m=m: m(0), 3., 8, None, 1.)
for k in range(1, 11): job(f'num{k}_0', lambda k=k: D.number(k), 2., 8, None, .9)
HEAVY = ['westroadb_0', 'eastroad_0', 'slope_0', 'bay_0']          # 묶음마다 무거운 것 하나씩
if OUT.isdigit():
    q = int(OUT); mine = [j for i, j in enumerate(JOB) if (HEAVY.index(j[0]) if j[0] in HEAVY else i % 4) == q]
    for n, f in mine: s = f(); P[n] = ([tuple(p) for p in s.p], [tuple(p) for p in s.n], s.t, s.c, s.l, s.f)
    pickle.dump(P, open(f'{WORK}/{q}.pickle', 'wb'))
else:
    for q in range(4):
        for n, v in pickle.load(open(f'{WORK}/{q}.pickle', 'rb')).items(): s = Kit(); s.p, s.n, s.t, s.c, s.l, s.f = v; P[n] = s
    B.write({n: P[n] for n, _ in JOB}, OUT)
