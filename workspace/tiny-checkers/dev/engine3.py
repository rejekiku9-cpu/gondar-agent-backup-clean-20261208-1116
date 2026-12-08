import json,os,urllib.request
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
def cc(b,i,p,s,path,caps,out):
 t=abs(p);an=0
 for d in dirs(t,s):
  j=JP[i*4+d];m=ST[i*4+d]
  if j>=0 and b[j]==0 and b[m]*s<0:
   an=1;Q=b[m];b[m]=0;caps.append(m);path.append(j)
   if t==1 and(j>=28 if s>0 else j<4):out.append((tuple(path),1,tuple(caps)))
   else:cc(b,j,p,s,path,caps,out)
   caps.pop();path.pop();b[m]=Q
 if not an and caps:out.append((tuple(path),0,tuple(caps)))
def gen(b,s):
 out=[];path=[];caps=[]
 for i in range(32):
  p=b[i]
  if p*s<=0:continue
  b[i]=0;path.append(i);cc(b,i,p,s,path,caps,out);path.pop();b[i]=p
 if out:return out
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
 for i in range(32):
  p=b[i]
  if p*s>0:
   for d in dirs(abs(p),s):
    j=JP[i*4+d];m=ST[i*4+d]
    if j>=0 and b[j]==0 and b[m]*s<0:return 1
 return 0
A=(0,28,17,11,11,17,28,0)
PSM=tuple(A[r] for r in range(8)for _ in range(4))
def ev(b,s):
 sc=m=n=0
 for i in range(32):
  p=b[i]
  if not p:continue
  n+=1;c=1 if p>0 else -1
  if p*c==1:v=100+(PSM[i] if c>0 else PSM[31-i])
  else:
   v=150+2*(i>>2 if c>0 else 7-(i>>2))
   for j in ST[i*4:i*4+4]:
    if j>=0 and b[j]==0:m+=c
  sc+=c*v
 sc+=m
 if sc:x=(24-n)*(1+(24-n)//12);sc+=x if sc>0 else -x
 return s*sc
TT={};HIST={};NN=0;LIM=0;TOT=0
class Ov(Exception):pass
def ab(b,s,d,a,be,ply,q):
 global NN
 NN+=1
 if NN>LIM:raise Ov()
 if d<=0 and not anycap(b,s):return ev(b,s)
 k=(tuple(b),s,min(q,32))
 e=TT.get(k)
 if e and e[0]>=d:return e[1]
 mvs=gen(b,s)
 if not mvs:return -30000+ply
 if mvs[0][2]!=():dd=d
 else:
  dd=d-1
  if d<=0:return ev(b,s)
 sc=sorted(((-(len(mv[2])*500+(60 if mv[1] else 0)+HIST.get((mv[0][0],mv[0][-1]),0)),mv)for mv in mvs))
 best=-30000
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
     if not mv[2]:f=(mv[0][0],mv[0][-1]);HIST[f]=HIST.get(f,0)+dd*dd
     TT[k]=(d,best);return best
 TT[k]=(d,best)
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
 req=urllib.request.Request(E+path,data=json.dumps(body).encode(),headers={"content-type":"application/json"})
 with urllib.request.urlopen(req) as res:return json.load(res)
def choose(pos,legal):
 global TOT
 b,s,q=parse(pos);mvs=gen(b,s)
 strs={mstr(m):m for m in mvs}
 if len(TT)>300000:TT.clear()
 lim=24000 if TOT<3500000 else(10000 if TOT<5500000 else 3000)
 mv=search(b,s,[strs[x] for x in legal if x in strs],lim,q)
 TOT+=NN
 return mstr(mv)
def move(pos):
 global TOT
 b,s,q=parse(pos);mvs=gen(b,s)
 if len(mvs)==1:return mstr(mvs[0])
 lim=16000 if TOT<3500000 else(10000 if TOT<5500000 else 3000)
 mv=search(b,s,mvs,lim,q)
 TOT+=NN
 return mstr(mv)
