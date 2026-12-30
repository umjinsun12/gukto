"""가이드 자료의 노선 거리를 거리 표로 옮긴다. 받은 원본은 읽기만 한다.
  python3 -I scripts/routes/move_guide.py <받은 가이드 json> <거리 표 ts> <쓸 가이드 json>
수로 적힌 거리(km, 시작_km, 끝_km, 본선에서_갈라지는_km, 지점자료_km)와 글 속의 노선 위치를 바꾼다.
시속, 다른 노선의 거리, 역에서 오는 거리, 갈래길 안의 거리는 그대로 둔다."""
import json, re, sys
src, table, dst = sys.argv[1:4]
T = json.loads(re.search(r'= (\[\[.*\]\]);', open(table).read()).group(1))
def move(km):
    s = km * 1000
    if s >= T[-1][0]: return round((s + T[-1][1] - T[-1][0]) / 1000, 1)
    a, b = next((p, q) for p, q in zip(T, T[1:]) if p[0] <= s <= q[0]); return round((a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])) / 1000, 1)
N = r'(\d+\.\d)'; num = lambda m: f'{move(float(m[1]))}'
def text(t):
    t = re.sub(rf'\({N} km\)', lambda m: f'({num(m)} km)', t)
    t = re.sub(rf'\({N}~{N} km\)', lambda m: f'({move(float(m[1]))}~{move(float(m[2]))} km)', t)
    t = re.sub(rf'^{N} km(?= 지점 옆)', lambda m: f'{num(m)} km', t)
    t = re.sub(rf'{N} km(?=에서 샛강|가 마지막)', lambda m: f'{num(m)} km', t)
    return re.sub(rf'(지점 자료 |쪽 길은 ){N} km', lambda m: f'{m[1]}{move(float(m[2]))} km', t)
KEYS = {'km', '시작_km', '끝_km', '본선에서_갈라지는_km', '지점자료_km'}
def walk(o, key=''):
    if isinstance(o, dict):
        q = {k: walk(v, k) for k, v in o.items()}
        # 추천 코스의 거리는 시작과 끝의 차이(왕복이면 두 배)다
        if isinstance(o.get('거리_km'), (int, float)) and '시작_km' in o and '끝_km' in o:
            k = round(o['거리_km'] / (o['끝_km'] - o['시작_km'])); q['거리_km'] = round(k * (q['끝_km'] - q['시작_km']), 1)
        return q
    if isinstance(o, list): return [walk(v, key) for v in o]
    if key in KEYS and isinstance(o, (int, float)): return move(o)
    return text(o) if isinstance(o, str) and not o.startswith('http') else o
raw = open(src).read(); out = json.dumps(walk(json.loads(raw)), ensure_ascii=False, indent=1) + ('\n' if raw.endswith('\n') else '')
open(dst, 'w').write(out); print('바뀐 줄', sum(a != b for a, b in zip(raw.split('\n'), out.split('\n'))), '줄 수', raw.count('\n'), out.count('\n'))
