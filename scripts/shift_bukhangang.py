#!/usr/bin/env python3
"""북한강 85·86번(강변로): 노선을 찻길 가운데에서 오른쪽 분리 자전거길 위로 옮긴다.
사용: python3 -I scripts/shift_bukhangang.py <prepare_long.py 가 만든 route.json> <쓸 route.json> [-10 -14 0]
근거: OSM 길 273293340·696363305 에 그쪽으로 난 양방향 분리 자전거길로 적혀 있고, 참고 자료의 붉은 보도가 같은 자리다.
모퉁이를 안쪽으로 돌아 노선이 꼭 10m 짧아지게 끝점을 맞춘다. scripts/routes/bukhangang.json 의 거리는 옮기기 전 값이고,
src 의 자료는 24.96km 뒤로 10m 씩 당긴 값이다.

141번(가평2교 데크 앞): python3 -I scripts/shift_bukhangang.py deck <위에서 만든 route.json> <쓸 route.json>
노선이 데크 끝에서 꺾여 141번에서 데크가 옆으로 휘어 보였다. 꺾이는 점을 데크 줄을 뒤로 늘인 자리로 옮기고,
늘어난 만큼 앞 건널목의 모서리를 비스듬히 잘라 전체 길이와 뒤 거리를 그대로 둔다. 다리 표시도 데크 끝부터로 고친다.
그다음 같은 꼴로 ramp 를 한 번 더 돌려 경강교 동쪽 끝의 다리 표시를 고친다."""
import json,math,sys
if sys.argv[1]=='ramp': # 경강교 동쪽 끝: 땅이 길 높이에 닿는 41636m 에서 다리 표시를 끝낸다. 같은 직선 위에 점 하나를 더할 뿐이라 거리는 그대로다
  j=json.load(open(sys.argv[2]));r=j['p'];P=[r[i:i+3] for i in range(0,len(r),3)];k=min(range(len(P)),key=lambda i:math.hypot(P[i][0]-19162,P[i][2]+32262.4));a,b=P[k-1],P[k]
  assert len(j['bridge'])==len(P) and j['bridge'][k]==1,'이미 고친 노선';u=1-12/math.hypot(b[0]-a[0],b[2]-a[2]);P.insert(k,[round(a[n]+(b[n]-a[n])*u,2) for n in range(3)]);j['bridge'].insert(k,1);j['bridge'][k+1]=0
  j['p']=[v for q in P for v in q];json.dump(j,open(sys.argv[3],'w'),ensure_ascii=False,separators=(',',':'));sys.exit()
if sys.argv[1]=='deck':
  j=json.load(open(sys.argv[2]));r=j['p'];P=[tuple(r[i:i+3]) for i in range(0,len(r),3)];d2=lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])
  L=lambda Q:sum(map(d2,Q,Q[1:]));k=min(range(len(P)),key=lambda i:math.hypot(P[i][0]-18438.4,P[i][2]+31600.8));mix=lambda a,b,t:tuple(a[n]+(b[n]-a[n])*t for n in range(3))
  assert d2(P[k+15],(18417.5,0,-31660.8))<.5,'이미 옮긴 노선'
  def build(t): # k 건널목 모서리, k+13 꺾이기 앞, k+14 가운데, k+15 데크 끝
    Q=P[:];Q[k]=mix(P[k],P[k-1],t);Q[k+1]=mix(Q[k],P[k+2],.5);v=(18410.1,P[k+15][1],-31657.6);Q[k+15]=v;Q[k+14]=mix(P[k+13],v,.5);return Q
  lo,hi=0,.9
  for _ in range(60):
    m=(lo+hi)/2
    if L(build(m))>L(P): lo=m
    else: hi=m
  Q=[tuple(round(v,2) for v in q) for q in build(lo)];print('t',lo,'길이 차',L(Q)-L(P));j['p']=[v for q in Q for v in q]
  for i in (k+13,k+14,k+15): j['bridge'][i]=0 # 교차로는 땅 위, 다리는 데크 끝부터
  json.dump(j,open(sys.argv[3],'w'),ensure_ascii=False,separators=(',',':'));sys.exit()
F=sys.argv.pop(2);j=json.load(open(sys.argv.pop(1)));r=j['p'];B=j['bridge']
P=[(r[i],r[i+1],r[i+2]) for i in range(0,len(r),3)];c=[0]
for a,b in zip(P,P[1:]): c.append(c[-1]+math.hypot(a[0]-b[0],a[2]-b[2]))
idx=lambda s:min(range(len(c)),key=lambda i:abs(c[i]-s))
k=idx(24479.6);e=idx(24934.5);n=idx(24970.9);W=7.15
def sd(i): a,b=P[i],P[i+1];d=math.hypot(b[0]-a[0],b[2]-a[2]);return (b[0]-a[0])/d,(b[2]-a[2])/d
def off(i):
  (ax,az),(bx,bz)=sd(i-1),sd(i);tx,tz=ax+bx,az+bz;q=math.hypot(tx,tz);tx/=q;tz/=q;m=W/(tx*bx+tz*bz);return (P[i][0]-tz*m,P[i][1],P[i][2]+tx*m)
# 모퉁이: 다리 가운데 줄과 보도 줄이 만나는 곳
ux,uz=sd(k-1);vx,vz=sd(k);ox,oz=P[k][0]-vz*W,P[k][2]+vx*W;det=ux*-vz+uz*vx;t=((ox-P[k-1][0])*-vz+(oz-P[k-1][2])*vx)/det
corner=(P[k-1][0]+ux*t,P[k-1][1]+(P[k][1]-P[k-1][1])*t/(c[k]-c[k-1]),P[k-1][2]+uz*t)
mid=[off(i) for i in range(k+1,e+1)]
def build(x):
  # 24970.9 부터 x m 뒤 자리에서 찻길로 돌아온다
  i=e+1;s=c[n]+x
  while c[i+1]<=s: i+=1
  f=(s-c[i])/(c[i+1]-c[i]);q=tuple(P[i][d]+(P[i+1][d]-P[i][d])*f for d in range(3))
  return P[:k]+[corner]+mid+[q]+P[i+1:],i+1
L=lambda Q:sum(math.hypot(a[0]-b[0],a[2]-b[2]) for a,b in zip(Q,Q[1:]))
for x in range(0,80,8): print(x,round(L(build(x)[0])-c[-1],3),end='; ')
if len(sys.argv)>1:
  T=float(sys.argv[1]);lo,hi=map(float,sys.argv[2:4]);f=lambda x:L(build(x)[0])-c[-1]-T
  for _ in range(60):
    m=(lo+hi)/2
    if (f(m)>0)==(f(lo)>0): lo=m
    else: hi=m
  Q,i1=build(lo);print('\nx',lo,f(lo),i1-n)
  R=B[:k]+[0]*(1+len(mid)+1)+B[i1:];assert len(R)==len(Q)
  Q=[(round(a,2),round(b,2),round(d,2)) for a,b,d in Q];j['p']=[v for q in Q for v in q];j['bridge']=R;print('len',L(Q),L(Q)-c[-1]);D=round(T)
  j['length']=float(math.floor(L(Q)/4)*4);j['tunnels']=[[a+D,b+D,m] for a,b,m in j['tunnels']]
  j['parts'][-1]['to']=j['length']
  if j['parts'][-1]['span'][1]>70000: j['parts'][-1]['span'][1]=j['length']
  print(j['length'],j['tunnels'],j['parts'][-1]);json.dump(j,open(F,'w'),ensure_ascii=False,separators=(',',':'))
