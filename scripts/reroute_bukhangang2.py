#!/usr/bin/env python3
"""북한강 노선의 여섯 자리를 실제 길대로 고친다(2026-12). 자리는 참고 자료 화소와 참고 자료를 찍은 자리에서 읽었다(1m 안의 어림, 높이는 어림).
사용: python3 -I scripts/reroute_bukhangang2.py <지금 route.json> <쓸 route.json> <쓸 옮김표.json>
      그 뒤에 node scripts/shift_bukhangang.mjs <옮김표.json> 을 한 번만 돌려 src 와 시험의 거리를 옮긴다.
1) 철길 다리 밑 둥근 광장: 화분 오른쪽으로 돈다. 짧아진 만큼 노선 앞을 늘여 0.1km 뒤의 거리는 그대로 둔다
2) 구운교 끝: 북동쪽으로 내려갔다가 되돌아오는 경사로   3) 32.05km: 찻길 다리가 아니라 좁은 보행 다리
4) 달전교 앞: 다리 끝의 건널목   5) 자라섬 원형 교차로: 동쪽 건널목
6) 가평2교 앞: 옆길 보도로 서쪽 원형 교차로까지 가서 경사로로 되올라온다
T 는 달릴 길의 가운데(옆으로 옮긴 뒤)다. 노선 자료는 불러올 때 모서리가 둥글어지므로, 남는 차이는 옮김값(nudge)으로 맞춘다.
늘고 준 길이는 4의 배수로 맞춰서 그 뒤의 4m 점이 고치기 전과 같은 자리에 온다"""
import json,math,re,sys,os
j=json.load(open(sys.argv[1]));r=j['p'];P=[r[i:i+3] for i in range(0,len(r),3)];B=j['bridge']
NF=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/sections/bukhangang.nudge.ts')
N=[[float(a),float(b)] for a,b in re.findall(r'\[(\d+), (-?[\d.]+)\]',open(NF).read())]
H=math.hypot;d2=lambda a,b:H(a[0]-b[0],a[-1]-b[-1])
def cum(Q):
    c=[0]
    for a,b in zip(Q,Q[1:]): c.append(c[-1]+d2(a,b))
    return c
def interp(s,S,V):
    if s<=S[0]: return V[0]
    lo,hi=0,len(S)-1
    if s>=S[hi]: return V[hi]
    while hi-lo>1:
        m=(lo+hi)//2
        if S[m]<=s: lo=m
        else: hi=m
    return V[lo]+(V[hi]-V[lo])*(s-S[lo])/((S[hi]-S[lo]) or 1)
def round4(Q):
    """core/route.ts 와 같이 4m 점으로 다시 나누고 여섯 번 고른다"""
    S=cum(Q);n=int(S[-1]//4)+1;X=[interp(i*4,S,[q[0] for q in Q]) for i in range(n)];Z=[interp(i*4,S,[q[-1] for q in Q]) for i in range(n)]
    for _ in range(6): X,Z=([A[0]]+[(a+2*b+c)/4 for a,b,c in zip(A,A[1:],A[2:])]+[A[-1]] for A in (X,Z))
    return X,Z
def shift(N,s):
    if s<=N[0][0] or s>=N[-1][0]: return 0
    for (a,u),(b,v) in zip(N,N[1:]):
        if a<=s<=b: t=(s-a)/(b-a);return u+(v-u)*t*t*(3-2*t)
def final(X,Z,N):
    F=[(X[0],Z[0])]
    for i in range(1,len(X)-1): tx,tz=X[i+1]-X[i-1],Z[i+1]-Z[i-1];l=H(tx,tz);v=shift(N,i*4);F.append((X[i]-tz/l*v,Z[i]+tx/l*v))
    return F+[(X[-1],Z[-1])]
S0=cum(P);assert abs(S0[-1]-70769)<6,'이미 고친 노선'
F0=final(*round4(P),N)
def curve(Q,k=3):
    """모서리를 둥글린다(양 끝은 그대로)"""
    for _ in range(k): Q=[Q[0]]+[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for a,b in zip(Q,Q[1:]) for t in (.25,.75)]+[Q[-1]]
    return Q
def even(Q,g=4):
    S=cum(Q);n=max(2,round(S[-1]/g));return [(interp(S[-1]*i/n,S,[q[0] for q in Q]),interp(S[-1]*i/n,S,[q[1] for q in Q])) for i in range(n+1)]
u=(.8886,.4587) # 출발점에서 노선 반대쪽(동남쪽)
SITES=[ # (옛 거리 a, b, 가운데 점들, [(점 x, z, 높이)], 다리 상판의 [첫 점, 끝 점])
 (0,104,[(250.05,-1695.06),(235.9,-1702.5),(221.8,-1710.2),(214.2,-1716.6),(209.6,-1721.4),(207.4,-1726),(206.9,-1731),(206.4,-1736),(205.6,-1742)],[(209.6,-1721.4,31.4),(206.9,-1731,31.5),(205.6,-1742,31.75)],None),
 (16256,16308,[(5795.3,-15440.2),(5800.6,-15445),(5812.6,-15455.6),(5825.5,-15467.6),(5838,-15479.4),(5850,-15489.6),(5862.5,-15500),(5875,-15510.4),(5890,-15522.4),(5901.6,-15531.8),(5911,-15540.6),(5918.6,-15545),(5924.4,-15540.6),(5921.8,-15533.6),(5910,-15524.4),(5897.7,-15511.6),(5886.4,-15501),(5875.2,-15490),(5863.9,-15479.4),(5852.3,-15469),(5843.4,-15459.6),(5838.6,-15451.6),(5838.4,-15444.2)],[(5795.3,-15440.2,36.6),(5825.5,-15467.6,36.5),(5862.5,-15500,35.8),(5918.6,-15545,34.4),(5886.4,-15501,33.4),(5843.4,-15459.6,32.1)],((5795,-15440),(5825.5,-15467.6))),
 (31960,32160,[(13298.4,-26107.4),(13320.4,-26122.4),(13334,-26132.6),(13344.6,-26141),(13352.4,-26146),(13353.4,-26151),(13352.2,-26156),(13343.8,-26183.5),(13342.6,-26190.6),(13351.4,-26195.4),(13359.8,-26200),(13368.7,-26205.2)],[(13351,-26150,84.9),(13342.4,-26187,85.7)],((13353.4,-26151),(13342.9,-26187))),
 (38996,39132,[(17411.4,-30814),(17426,-30827.6),(17439.6,-30838.2),(17448.6,-30844.8),(17451.4,-30851.6),(17453.6,-30860),(17461.5,-30862.4),(17471,-30864.2),(17481,-30866),(17490,-30868.4),(17502,-30872.4)],[],None),
 (40340,40408,[(18478.3,-31348.6),(18481.4,-31355),(18487.4,-31364),(18493.4,-31369.6),(18496.4,-31374),(18495.4,-31380),(18493.4,-31385.4),(18487,-31386.4),(18480,-31388.4),(18474.6,-31391.6),(18472,-31397.4)],[],None),
 (40600,40708,[(18437.6,-31601.8),(18431.6,-31609.4),(18426.8,-31614.8),(18420.6,-31621),(18413,-31626),(18406,-31629),(18401.6,-31632.6),(18398.6,-31636.6),(18394,-31636.2),(18375,-31628.8),(18355,-31620.4),(18335,-31611.6),(18313,-31601.8),(18297,-31594.9),(18275,-31586.8),(18262,-31580.4),(18250,-31574.8),(18242,-31571.6),(18235.6,-31571.8),(18234.6,-31576.4),(18240,-31579.4),(18247,-31582.6),(18255,-31586.6),(18265,-31591),(18285,-31600.4),(18297,-31606.6),(18315,-31616.2),(18330,-31623),(18345,-31629.6),(18360,-31636.5),(18380,-31645.4),(18400,-31654.8),(18416,-31661.6)],[(18420.6,-31621,54.85),(18398.6,-31636.6,55.1),(18297,-31594.9,55),(18235.6,-31571.8,55),(18247,-31582.6,55.3),(18380,-31645.4,60.3),(18416,-31661.6,60.4)],((18417,-31662),(18440,-31671))),
]
# 고친 자리 밖의 높이: 구운교 상판과 그 뒤 강가 길, 가평2교 상판
for i,s in enumerate(S0):
    if 16197<=s<16256: P[i][1]=round(P[i][1]+(36.6-P[i][1])*min(1,(s-16197)/40),2)
    if 16304<=s<16430: P[i][1]=round(interp(s,[16308,16430],[31.8,30.85]),2)
    if 40708<=s<41032: P[i][1]=round(interp(s,[40708,41032],[60.4,59.98]),2)
R=[];F=[];M=[];TT=[];off=0;prev=0.
at=lambda s:[interp(s,S0,[q[k] for q in P]) for k in range(3)]
W=[]
def add(Q,f):
    for q,b in zip(Q,f): R.append(q);F.append(b)
for a,b,Q,ys,br in SITES:
    ia,ib=a//4,b//4;head=(not a);end=F0[ib]
    base=[F0[ia]]+Q+[end] if a else Q+[end]
    T=even(curve(base));old=b-a
    if head: # 앞을 늘인다
        LT=cum(T)[-1];ext=old-LT;T=even([(T[0][0]+u[0]*ext,T[0][1]+u[1]*ext)]+T)
    # 지그재그로 길이를 4의 배수에 맞춘다(고르고 나면 사라진다)
    pa,pb=at(a),at(b)
    def make(z,T=T):
        G=[T[0] if head else (pa[0],pa[2])]
        for i in range(1,len(T)-1): dx,dz=T[i+1][0]-T[i-1][0],T[i+1][1]-T[i-1][1];l=H(dx,dz);k=z*(-1)**i;G.append((T[i][0]-dz/l*k,T[i][1]+dx/l*k))
        return G+[(pb[0],pb[2])]
    L0=cum(make(0))[-1];want=old+4*math.ceil((L0-old)/4-1e-6);lo,hi=0,4
    for _ in range(60):
        m=(lo+hi)/2
        if cum(make(m))[-1]<want: lo=m
        else: hi=m
    G=make(hi);assert abs(cum(G)[-1]-want)<.01
    ST=cum(T);near=lambda x,z:min(range(len(T)),key=lambda i:H(T[i][0]-x,T[i][1]-z))
    # 되돌아오는 자리에서 헷갈리지 않게 높이 점은 적은 차례대로 찾는다
    knots=[(0,pa[1])];i0=0
    for x,z,y in ys:
        c=[i for i in range(i0,len(T))];i=min(c,key=lambda i:H(T[i][0]-x,T[i][1]-z)+(i-i0)*.001);knots.append((ST[i],y));i0=i
    knots.append((ST[-1],pb[1]));knots=[k for i,k in enumerate(knots) if not i or k[0]>knots[i-1][0]]
    y=[interp(s,[k[0] for k in knots],[k[1] for k in knots]) for s in ST]
    fl=[0]*len(G)
    if br:
        i1,i2=(near(*br[0]),near(*br[1]))
        if br[1]==(18440,-31671): i2=len(G)-1
        for i in range(i1,i2+1): fl[i]=1
    # 앞의 그대로인 토막
    keep=[(q,f) for q,f,s in zip(P,B,S0) if prev<s<a]
    add([q for q,_ in keep],[f for _,f in keep]);add([[g[0],yy,g[1]] for g,yy in zip(G,y)],fl)
    M.append([a,b,a+off,a+off+want]);TT.append(T);off+=want-old;prev=b
keep=[(q,f) for q,f,s in zip(P,B,S0) if s>prev];add([q for q,_ in keep],[f for _,f in keep])
# 고친 자리 안에서 옛 거리가 어디로 가는지 참고 자료의 다리 끝과 건널목에서 맞춘 점
KEYS={16256:[[16278,16298],[16307,16560]],31960:[[32036,32290],[32078,32297],[32124,32334]],40600:[[40607,40848],[40676,41280],[40690,41288]]}
S1=cum(R);X,Z=round4(R)
def mv(s):
    o=0
    for a,b,c,d in M:
        if s<=a: return s+o
        if s<b: return c+(s-a)*(d-c)/(b-a)
        o=d-b
    return s+o
# 옮김값: 고친 자리 둘레는 4m 마다 T 와 만나는 옆 거리로 새로 잰다
MAN=[(8205,8285,[[8210,-.3],[8220,.2],[8230,0],[8240,-1.4],[8250,-2.8],[8262,-4.4]])] # 8.21~8.27km: 붉은 길 가운데로
N1=[n for n in N if not any(a-40<=n[0]<=b+40 for a,b,_,_ in M[1:]) and n[0]>140 and not any(a<n[0]<b for a,b,_ in MAN)]+[q for _,_,l in MAN for q in l]
out=[[round(mv(s)),v] for s,v in N1]
worst=0
for k,((a,b,c,d),T) in enumerate(zip(M,TT)):
    pre=[F0[i] for i in range(max(0,a//4-14),a//4)];post=[F0[i] for i in range(b//4+1,b//4+15)];C=pre+T+post;lo=max(0,c//4-10);hi=d//4+10
    if not k: hi=35
    SC=cum(C);g0=SC[len(pre)]-(c-lo*4)
    for i in range(lo,hi+1):
        if i==0: out.append([0,0]);continue
        tx,tz=X[i+1]-X[i-1],Z[i+1]-Z[i-1];l=H(tx,tz);nx,nz=-tz/l,tx/l;best=None
        want=g0+(i-lo)*4*((SC[len(pre)+len(T)-1]-SC[len(pre)])/(d-c) if True else 1)
        for q in range(len(C)-1):
            p,e=C[q],C[q+1];ex,ez=e[0]-p[0],e[1]-p[1];det=nx*ez-nz*ex
            if abs(det)<1e-9: continue
            wx,wz=p[0]-X[i],p[1]-Z[i];v=(wx*ez-wz*ex)/det;t=(wx*nz-wz*nx)/det
            if -.02<=t<=1.02 and abs(SC[q]-want)<30 and (best is None or abs(v)<abs(best)): best=v
        if best is None or abs(best)>14: print('못 맞춤',k+1,i*4,best);best=0
        out.append([i*4,round(best,1)]);worst=max(worst,abs(best))
out.sort();U=[]
for q in out:
    if U and q[0]<=U[-1][0]: continue
    U.append(q)
j['p']=[round(v,2) for q in R for v in q];j['bridge']=F;j['length']=float(math.floor(S1[-1]/4)*4)
r4=lambda v:round(v/4)*4
for q in j['parts']: q['from'],q['to']=r4(mv(q['from'])),r4(mv(q['to']));q['span']=[r4(mv(q['span'][0])),r4(mv(q['span'][1]))]
j['parts'][-1]['to']=j['parts'][-1]['span'][1]=j['length'];j['parts'][0]['from']=0
for t in j['tunnels']: t[0],t[1]=round(mv(t[0]),1),round(mv(t[1]),1)
json.dump(j,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
json.dump({'sites':M,'keys':KEYS,'nudge':U},open(sys.argv[3],'w'))
print('길이',round(S0[-1],2),'→',round(S1[-1],2),j['length'],'가장 큰 옮김값',round(worst,1))
for m in M: print(m,'늘어난 길이',m[3]-m[2]-(m[1]-m[0]))
