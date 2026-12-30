#!/usr/bin/env python3
"""한강 조각 자료의 찻길과 상판에 한 방향 표시(o)와 차로 수(l)를 적는다.
사용: python3 scripts/lanes_hangang.py <원자료 폴더> [-w]
  원자료 폴더/w*.json 이 없으면 OpenStreetMap(Overpass)에서 노선 480m 안의 큰길을 받는다. -w 를 붙여야 조각 파일을 고친다.
  차로 수가 지도에 없으면 옆 찻길과의 거리로 어림한다(진입로는 1). 480m 밖의 상판은 적지 않는다"""
import collections, json, math, sys, time, urllib.parse, urllib.request
from pathlib import Path
import numpy as np
HERE=Path(__file__).resolve().parent;DATA=HERE.parent/'public/data/hangang';RAW=Path(sys.argv[1])
class cKDTree:
    def __init__(s,p): s.p=np.asarray(p,float)
    def query(s,q):
        q=np.asarray(q,float);D=[];J=[]
        for i in range(0,len(q),64): d=((q[i:i+64,None]-s.p[None])**2).sum(2);j=d.argmin(1);J.append(j);D.append(np.sqrt(d[np.arange(len(j)),j]))
        return np.concatenate(D),np.concatenate(J)
P=json.load(open(HERE/'routes/hangang-line.json'))['p']
def go(i,n=4):
    c=[0]
    for a,b in zip(P,P[1:]): c.append(c[-1]+math.hypot((b[0]-a[0])*111000,(b[1]-a[1])*88200))
    a,b=c[-1]*i/n,c[-1]*(i+1)/n; q=[p for d,p in zip(c,P) if a-200<=d<=b+200]; last=None; pts=[]
    for p in q:
        if last is None or math.hypot((p[0]-last[0])*111000,(p[1]-last[1])*88200)>200: pts.append(p); last=p
    L=','.join(f'{x:.5f},{y:.5f}' for x,y in pts)
    d=f'[out:json][timeout:120];way[highway~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"](around:480,{L});out geom tags;'
    for k in range(4):
        try:
            r=urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter',urllib.parse.urlencode({'data':d}).encode(),{'User-Agent':'terrain-prep/0.1'}),timeout=150).read(); j=json.loads(r); assert j['elements']; (RAW/f'w{i}.json').write_bytes(r); print(i,len(j['elements'])); return
        except Exception as e: print(i,repr(e)); time.sleep(8*(k+1))
for i in range(4):
    if not (RAW/f'w{i}.json').exists(): go(i)
D={}
for i in range(4):
    for e in json.load(open(RAW/f'w{i}.json'))['elements']:D[e['id']]=e
C=json.load(open(HERE/'routes/hangang.json'))['origin'];KY=110988.;KX=111320*math.cos(math.radians(C[0]))
W={}
for e in D.values():
    p=tuple(round(v,1) for q in e['geometry'] for v in ((q['lon']-C[1])*KX,-(q['lat']-C[0])*KY));W[p]=e['tags']
idx=collections.defaultdict(list)
for p,t in W.items():idx[(round(p[0]),round(p[1]))].append((p,t))
RT=cKDTree(np.array(json.load(open(DATA/'route.json'))['p']).reshape(-1,3)[:,[0,2]])
TG=list(W.values());AP=[];AT=[]
for n,p in enumerate(W):
    g=np.array(p).reshape(-1,2);c=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];u=np.arange(0,c[-1],2);AP.append(np.c_[np.interp(u,c,g[:,0]),np.interp(u,c,g[:,1])]);AT+=[n]*len(u)
ALL=cKDTree(np.vstack(AP));dry='-w' not in sys.argv;tot=hit=0;miss=collections.Counter();big={}
for i in range(1,15):
    f=DATA/f'p{i}/vector.json';v=json.load(open(f))
    for r in v['roads']:
        if r['k'] not in('motorway','trunk','primary','secondary','tertiary') and not r['k'].endswith('_link'):continue
        tot+=1;p=tuple(r['p']);t=W.get(p)
        if t is None:
            for a in(-1,0,1):
                for b in(-1,0,1):
                    for q,u in idx.get((round(p[0])+a,round(p[1])+b),[]):
                        if len(q)==len(p) and max(abs(x-y) for x,y in zip(p,q))<.25:t=u
        if t is None:
            g=np.array(p).reshape(-1,2)
            if RT.query(g)[0].min()>310:continue
            c=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];u=np.linspace(0,c[-1],7)[1:-1];z=np.c_[np.interp(u,c,g[:,0]),np.interp(u,c,g[:,1])];d,j=ALL.query(z);ok=[AT[b] for a,b in zip(d,j) if a<1.5]
            if len(ok)<3:miss[(r['k'],r['l'])]+=1;continue
            w=collections.Counter(ok).most_common(1)[0][0];t=TG[w]
        hit+=1
        r.pop('o',None)
        if t.get('oneway') in('yes','1'):r['o']=1
    big[f]=v
print(tot,hit,miss.most_common(12))
# 차로 수가 없는 한 방향 찻길: 나란한 찻길과의 거리
seg=[(r,v) for v in big.values() for r in v['roads'] if r.get('o')];un={tuple(r['p']):r for r,_ in seg}
def dens(p):
    g=np.array(p).reshape(-1,2);c=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];u=np.arange(0,c[-1]+1e-6,8);return np.c_[np.interp(u,c,g[:,0]),np.interp(u,c,g[:,1])]
L=[(p,r,dens(p)) for p,r in un.items()];P=np.vstack([q for *_,q in L]);I=np.repeat(range(len(L)),[len(q) for *_,q in L]);DR=np.vstack([np.gradient(q,axis=0) if len(q)>1 else q*0+1 for *_,q in L]);DR/=np.hypot(*DR.T)[:,None]+1e-9
est={};cnt=collections.Counter()
for k,(p,r,q) in enumerate(L):
    if r['l']:continue
    if r['k'].endswith('_link'):est[p]=1;continue
    g=[]
    for x,d in zip(q,DR[I==k]):
        w=P-x;m=(np.abs(w[:,0])<30)&(np.abs(w[:,1])<30)&(I!=k);w=w[m];la=np.abs(w@np.array([-d[1],d[0]]));al=np.abs(w@d);z=la[(al<6)&(la>4)&(np.abs(DR[m]@d)>.9)];g.append(z.min() if len(z) else 99)
    s=float(np.median(g));est[p]=max(2,min(3,int((s-1.4)//3.1)));cnt[(r['k'],round(s),est[p])]+=1
print(cnt.most_common(40))
TR=[]  # 다리 꼬리표
for e in D.values():
    if e['tags'].get('bridge','no')=='no':continue
    g=np.array([((q['lon']-C[1])*KX,-(q['lat']-C[0])*KY) for q in e['geometry']]);c=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];u=np.arange(0,c[-1],3);TR.append((e['tags'],np.c_[np.interp(u,c,g[:,0]),np.interp(u,c,g[:,1])]))
BT=cKDTree(np.vstack([q for _,q in TR]));BI=np.repeat(range(len(TR)),[len(q) for _,q in TR]);memo={};sc=collections.Counter()
for v in big.values():
    for q in v['spans']:
        q.pop('o',None);q.pop('l',None)
        if q['rail'] or q['m']:continue
        k=tuple(q['p'])
        if k not in memo:
            g=np.array(k).reshape(-1,3)[:,[0,2]];c=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];u=np.linspace(0,c[-1],22)[1:-1];z=np.c_[np.interp(u,c,g[:,0]),np.interp(u,c,g[:,1])];d,j=BT.query(z);t=[TR[BI[b]][0] for a,b in zip(d,j) if a<2]
            if len(t)<8:memo[k]=None;sc['없음']+=1
            else:
                o=sum(x.get('oneway') in('yes','1') for x in t)>len(t)/2;L=[int(x['lanes']) for x in t if x.get('lanes','').isdigit()]
                memo[k]=(int(o),int(np.median(L)) if L else 1 if q['w']<8 else max(2,round((q['w']-1.6)/3.3)));sc[memo[k]+(q['w'],)]+=1
        if memo[k]:
            q['l']=memo[k][1]
            if memo[k][0]:q['o']=1
print('다리',sc.most_common(40))
n=0
for f,v in big.items():
    for r in v['roads']:
        if r.get('o') and not r['l']:r['l']=est[tuple(r['p'])];n+=1
    if not dry:json.dump(v,open(f,'w'),ensure_ascii=False,separators=(',',':'))
print('어림',n,'한 방향',sum(1 for v in big.values() for r in v['roads'] if r.get('o')))
