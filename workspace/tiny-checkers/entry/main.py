"""transposition table with bound flags; PVS research"""
import json,os
from urllib.request import Request,urlopen
E=os.environ["MAKEFUN_ENV_URL"]
S=["abcdefgh"[(q&3)*2+(q>>2&1)]+str((q>>2)+1)for q in range(32)]
ST=[-1]*128;JP=[-1]*128
DD=((1,1),(1,-1),(-1,1),(-1,-1))
for q in range(32):
 r=q>>2;f=(q&3)*2+(r&1)
 for d,(dr,df) in enumerate(DD):
  r1=r+dr;f1=f+df
  if 0<=r1<8 and 0<=f1<8:
   ST[q*4+d]=r1*4+(f1>>1)
   r2=r1+dr;f2=f1+df
   if 0<=r2<8 and 0<=f2<8:JP[q*4+d]=r2*4+(f2>>1)
def parse(p):
 a=p.split();M={'.':0,'b':1,'B':2,'w':-1,'W':-2}
 return [M[c] for c in a[0]],1 if a[1]=='b' else -1,int(a[2])
def dirs(t,s):return range(4) if t==2 else(0,1) if s>0 else(2,3)
def cc(b,i,p,s,P,C,O):
 t=abs(p);an=0
 for d in dirs(t,s):
  j=JP[i*4+d];m=ST[i*4+d]
  if j>=0 and b[j]==0 and b[m]*s<0:
   an=1;Q=b[m];b[m]=0;C.append(m);P.append(j)
   if t==1 and(j>=28 if s>0 else j<4):O.append((tuple(P),1,tuple(C)))
   else:cc(b,j,p,s,P,C,O)
   C.pop();P.pop();b[m]=Q
 if not an and C:O.append((tuple(P),0,tuple(C)))
def gen(b,s):
 O=[];P=[];C=[]
 for i in range(32):
  p=b[i]
  if p*s<=0:continue
  b[i]=0;P.append(i);cc(b,i,p,s,P,C,O);P.pop();b[i]=p
 if O:return O
 st=[]
 for i in range(32):
  p=b[i]
  if p*s<=0:continue
  for d in dirs(abs(p),s):
   j=ST[i*4+d]
   if j>=0 and b[j]==0:st.append(((i,j),abs(p)==1 and(j>=28 if s>0 else j<4),()))
 return st
def ap(b,mv,s):
 nb=b[:];pa=mv[0];p=nb[pa[0]];nb[pa[0]]=0
 for m in mv[2]:nb[m]=0
 nb[pa[-1]]=2*s if mv[1] else p
 return nb
def anycap(b,s):
 st=0
 for i in range(32):
  p=b[i]
  if p*s>0:
   for d in dirs(abs(p),s):
    j=JP[i*4+d];m=ST[i*4+d]
    if j>=0 and b[j]==0:
     if b[m]*s<0:return 1
     st=1
 return st
#mat/adv/mob
def ev(b,s):
 sc=0;n=0
 for i in range(32):
  p=b[i]
  if not p:continue
  n+=1;c=1 if p>0 else -1
  if p*c==1:v=100+6*(i>>2 if c>0 else 7-(i>>2))
  else:
   v=150
   for j in ST[i*4:i*4+4]:
    if j>=0 and b[j]==0:v+=3
  sc+=c*v
 if sc>0:sc+=24-n
 elif sc<0:sc-=24-n
 return s*sc
TT={};HIST={};NN=0;LIM=0;TOT=0
class Ov(Exception):pass
def ab(b,s,d,a,be,ply,q):
 global NN
 NN+=1
 if NN>LIM:raise Ov()
 if d<=0:
  c=anycap(b,s)
  if c!=1:return ev(b,s) if c else -30000+ply
 k=(tuple(b),s,min(q,32))
 e=TT.get(k)
 if e and e[0]>=d:
  f=e[2]
  if f==0 or(f==1 and e[1]>=be)or(f==2 and e[1]<=a):return e[1]
 mvs=gen(b,s)
 if not mvs:return -30000+ply
 if mvs[0][2]!=():dd=d
 else:
  dd=d-1
  if d<=0:return ev(b,s)
 sc=sorted(((-(len(mv[2])*500+(60 if mv[1] else 0)+HIST.get((mv[0][0],mv[0][-1]),0)),mv)for mv in mvs))
 a0=a;best=-30000
 for i,(o,mv) in enumerate(sc):
  q2=0 if mv[2] else q+1;nb=ap(b,mv,s)
  if q2>=40:v=0
  elif i==0:v=-ab(nb,-s,dd,-be,-a,ply+1,q2)
  else:
   v=-ab(nb,-s,dd,-a-1,-a,ply+1,q2)
   if a<v<be:v=-ab(nb,-s,dd,-be,-v,ply+1,q2)
  if v>best:
   best=v
   if v>a:
    a=v
    if a>=be:
     f=(mv[0][0],mv[0][-1]);HIST[f]=HIST.get(f,0)+dd*dd
     TT[k]=(d,best,1);return best
 TT[k]=(d,best,0 if a0<best<be else(1 if best>=be else 2))
 return best
def search(b,s,mvs,lim,q):
 global NN,LIM
 NN=0;LIM=lim;order=list(mvs);best=order[0]
 for d in range(1,40):
  g={};a=-40000;cur=None
  try:
   for mv in order:
    q2=0 if mv[2] else q+1;nb=ap(b,mv,s)
    v=0 if q2>=40 else -ab(nb,-s,d-1,-40000,-a,1,q2)
    g[mv]=v
    if v>a:a=v;cur=mv
  except Ov:break
  if cur:best=cur
  order=sorted(order,key=lambda m:-g[m])
  if a>25000:break
 return best
def mstr(mv):return ''.join(S[i] for i in mv[0])
def post(path,body):
 req=Request(E+path,data=json.dumps(body).encode(),headers={"content-type":"application/json"})
 with urlopen(req) as res:return json.load(res)
def choose(pos,legal):
 global TOT
 b,s,q=parse(pos);mvs=gen(b,s)
 strs={mstr(m):m for m in mvs}
 if len(TT)>300000:TT.clear()
 lim=24000 if TOT<3500000 else(10000 if TOT<5500000 else 3000)
 mv=search(b,s,[strs[x] for x in legal if x in strs],lim,q)
 TOT+=NN
 return mstr(mv)
g=post("/game",{})
while g["status"]!="done":
 while g["status"]=="your_move":
  g=post("/move",{"game":g["game"],"move":choose(g["position"],g["legal_moves"])})
 print(g.get("outcome"))
 g=post("/game",{})
print(g["wins"],g["draws"],g["losses"])