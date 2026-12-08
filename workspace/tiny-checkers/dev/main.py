import json,os,sys,urllib.request,urllib.error
E=os.environ["MAKEFUN_ENV_URL"]
F="abcdefgh"
S=[]
for q in range(32):
 r=q>>2;f=(q&3)*2+(r&1);S.append(F[f]+str(r+1))
ST=[-1]*128;JP=[-1]*128
for q in range(32):
 r=q>>2;f=(q&3)*2+(r&1)
 for d in range(4):
  r1=r+(1,1,-1,-1)[d];f1=f+(-1,1,-1,1)[d]
  if 0<=r1<8 and 0<=f1<8:
   ST[q*4+d]=r1*4+(f1>>1)
   r2=r1+(1,1,-1,-1)[d];f2=f1+(-1,1,-1,1)[d]
   if 0<=r2<8 and 0<=f2<8:JP[q*4+d]=r2*4+(f2>>1)
def parse(p):
 a=p.split()
 M={'.':0,'b':1,'B':2,'w':-1,'W':-2}
 return [M[c] for c in a[0]],(1 if a[1]=='b' else -1),int(a[2])
def cc(b,i,p,s,path,caps,out):
 t=abs(p)
 ds=range(4) if t==2 else(range(2) if s>0 else range(2,4))
 any=False
 for d in ds:
  j=JP[i*4+d];m=ST[i*4+d]
  if j>=0 and b[j]==0 and b[m]*s<0:
   any=True;Q=b[m];b[m]=0;caps.append(m);path.append(j)
   if t==1 and((j>=28)if s>0 else(j<4)):out.append((tuple(path),1,tuple(caps)))
   else:cc(b,j,p,s,path,caps,out)
   caps.pop();path.pop();b[m]=Q
 if not any and caps:out.append((tuple(path),0,tuple(caps)))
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
  t=abs(p)
  for d in(range(4) if t==2 else(range(2) if s>0 else range(2,4))):
   j=ST[i*4+d]
   if j>=0 and b[j]==0:st.append(((i,j),1 if t==1 and((j>=28)if s>0 else(j<4)) else 0,()))
 return st
def ap(b,mv,s):
 nb=b[:];pa=mv[0]
 p=nb[pa[0]];nb[pa[0]]=0
 for m in mv[2]:nb[m]=0
 nb[pa[-1]]=2*s if mv[1] else p
 return nb
TOT=0;TT={};HIST={};NN=0;LIM=0
def ev(b,s):
 sc=0;n=0
 for i in range(32):
  p=b[i]
  if not p:continue
  n+=1;c=1 if p>0 else -1;t=p*c;r=i>>2
  if t==1:
   v=100+(6*r if c>0 else 6*(7-r))
   if(c>0)==(r==0):v+=8
  else:
   mo=0
   for d in range(4):
    j=ST[i*4+d]
    if j>=0 and b[j]==0:mo+=1
   v=150+3*mo+4*(r if c>0 else 7-r)-8
  sc+=c*v
 if sc>0:sc+=24-n
 elif sc<0:sc-=24-n
 return s*sc
class Over(Exception):pass
def ab(b,s,d,a,be,ply,q):
 global NN
 NN+=1
 if NN>LIM:raise Over()
 k=(hash(bytes(x&7 for x in b)+(b"\1" if s<0 else b"")),q)
 e=TT.get(k)
 if e is not None and e[0]>=d:return e[1]
 mvs=gen(b,s)
 if not mvs:return -30000+ply
 if mvs[0][2]!=():dd=d
 else:
  dd=d-1
  if d<=0:return ev(b,s)
 def key(mv):
  return -(len(mv[2])*40+(20 if mv[1] else 0)+HIST.get((mv[0][0],mv[0][-1]),0))
 best=-30000
 for mv in sorted(mvs,key=key):
  q2=0 if mv[2] else q+1
  v=0 if q2>=40 else -ab(ap(b,mv,s),-s,dd,-be,-a,ply+1,q2)
  if v>best:
   best=v
   if v>a:
    a=v
    if a>=be:
     k2=(mv[0][0],mv[0][-1]);HIST[k2]=HIST.get(k2,0)+dd*dd;return best
 TT[k]=(d,best)
 return best
def search(b,s,mvs,lim,q):
 global NN,HIST,TT,LIM
 NN=0;HIST={};TT={};LIM=lim
 order=list(mvs);best=order[0]
 for d in range(1,30):
  sc={};a=-40000;cur=None
  try:
   for mv in order:
    q2=0 if mv[2] else q+1
    v=0 if q2>=40 else -ab(ap(b,mv,s),-s,d-1,-40000,-a,1,q2)
    sc[mv]=v
    if v>a:a=v;cur=mv
  except Over:break
  if cur is not None:best=cur
  order=sorted(order,key=lambda m:-sc[m])
  if a>25000:break
 return best
def mstr(mv):return ''.join(S[i] for i in mv[0])
def post(path,body):
 req=urllib.request.Request(E+path,data=json.dumps(body).encode(),headers={"content-type":"application/json"})
 try:
  with urllib.request.urlopen(req) as res:return json.load(res)
 except urllib.error.HTTPError as e:
  print(path,e.read().decode(errors='replace'),file=sys.stderr);raise
def choose(pos,legal):
 global TOT
 b,s,q=parse(pos)
 mvs=gen(b,s)
 strs={mstr(m):m for m in mvs}
 if len(legal)==1:return legal[0]
 lim=24000 if TOT<3500000 else(10000 if TOT<5500000 else 3000)
 mv=search(b,s,[strs[x] for x in legal if x in strs],lim,q)
 TOT+=NN
 return mstr(mv)
g=post("/game",{})
while g["status"]!="done":
 while g["status"]=="your_move":
  g=post("/move",{"game":g["game"],"move":choose(g["position"],g["legal_moves"])})
 print(f"game {g.get('game')}: {g.get('outcome')}",file=sys.stderr)
 g=post("/game",{})
print(f"done: {g['wins']}W {g['draws']}D {g['losses']}L",file=sys.stderr)
