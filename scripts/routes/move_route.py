"""노선을 옮긴 뒤(reline.py) 이미 만들어 둔 구간 자료의 거리 값을 새 거리로 바꾼다. 지형, 건물, 다리 모양은 그대로 둔다.

쓰는 법: python3 -I scripts/routes/move_route.py <옛 자료 폴더> <옮긴 노선 json> <거리 표 ts> <쓸 자료 폴더>
  route.json 의 점·높이·다리 표시·조각 경계와 vector.json 의 spans[].x(노선 거리)만 바뀐다. 옛 자료 폴더는 옮기기 전 자료여야 한다(두 번 옮기지 않는다).
"""
import json, math, re, sys
from pathlib import Path
import numpy as np

SRC, LINE, TABLE, OUT = Path(sys.argv[1]), json.load(open(sys.argv[2])), open(sys.argv[3]).read(), Path(sys.argv[4]); STEP = 4.0
rows = np.array(json.loads(re.search(r'= (\[\[.*\]\]);', TABLE, re.S).group(1)), float); to_new = lambda s: float(np.interp(s, rows[:, 0], rows[:, 1])); grid = lambda s: round(to_new(s) / STEP) * STEP
rt = json.load(open(SRC / 'route.json')); O = rt['origin']; KY, KX = 110988.0, 111320.0 * math.cos(math.radians(O[0])); old = np.array(rt['p'], float).reshape(-1, 3)
P = np.array([((b - O[1]) * KX, -(a - O[0]) * KY) for a, b in LINE['p']]); C = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
if abs(rt['length'] - math.floor(C[-1] / STEP) * STEP) < 1: sys.exit('이미 옮긴 자료다')
so = np.r_[0, np.cumsum(np.hypot(*np.diff(old[:, [0, 2]], axis=0).T))]; back = np.interp(C, rows[:, 1], rows[:, 0]); p, flag, same = [], [], 0
for i, (x, z) in enumerate(P):  # 옮기지 않은 점은 옛 값을 그대로 쓴다. 옮긴 점의 높이와 다리 표시는 옛 거리에서 읽는다
    k = int(np.argmin(np.abs(so - back[i]))); keep = abs(so[k] - back[i]) < .5 and math.hypot(x - old[k, 0], z - old[k, 2]) < .02; same += keep
    p.append(old[k].tolist() if keep else [round(x, 2), round(float(np.interp(back[i], so, old[:, 1])), 2), round(z, 2)]); flag.append(rt['bridge'][k if keep else min(len(old) - 1, int(np.searchsorted(so, back[i] - .01)))])
rt['p'] = [v for q in p for v in q]; rt['bridge'] = flag; rt['length'] = math.floor(C[-1] / STEP) * STEP
for q in rt['parts']: q['from'], q['to'], q['span'] = grid(q['from']), grid(q['to']), [grid(v) for v in q['span']]
rt['parts'][-1]['to'] = rt['parts'][-1]['span'][1] = rt['length']
dump = lambda o, f: f.write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
moved = 0
for q in rt['parts']:
    v = json.load(open(SRC / q['dir'] / 'vector.json'))
    for w in v['spans']:
        if w.get('x') is not None: w['x'] = round(to_new(w['x'])); moved += 1
    dump(v, OUT / q['dir'] / 'vector.json')
dump(rt, OUT / 'route.json'); print('점', len(p), '그대로 둔 점', same, '길이', rt['length'], '다리 표시', sum(flag), '옮긴 다리', moved, [(q['dir'], q['from'], q['to']) for q in rt['parts'][:4]])
