import json, os, sys, urllib.request, time

E = os.environ.get("MAKEFUN_ENV_URL") or sys.exit("no env")

F = "abcdefgh"
S = []
for q in range(32):
    r = q >> 2; f = (q & 3) * 2 + (r & 1)
    S.append(F[f] + str(r + 1))
SX = {s: i for i, s in enumerate(S)}
ST = [-1] * 128; JP = [-1] * 128
DR = (1, 1, -1, -1); DF = (-1, 1, -1, 1)
for q in range(32):
    r = q >> 2; f = (q & 3) * 2 + (r & 1)
    for d in range(4):
        r1 = r + DR[d]; f1 = f + DF[d]
        if 0 <= r1 < 8 and 0 <= f1 < 8:
            ST[q * 4 + d] = r1 * 4 + (f1 >> 1)
            r2 = r1 + DR[d]; f2 = f1 + DF[d]
            if 0 <= r2 < 8 and 0 <= f2 < 8:
                JP[q * 4 + d] = r2 * 4 + (f2 >> 1)

def parse(pos):
    fl = pos.split()[0]
    M = {'.': 0, 'b': 1, 'B': 2, 'w': -1, 'W': -2}
    return [M[c] for c in fl], 1 if pos.split()[1] == 'b' else -1, int(pos.split()[2])

def _c(b, i, p, s, path, caps, out):
    t = -p if p < 0 else p
    ds = range(4) if t == 2 else (range(2) if s > 0 else range(2, 4))
    any = False
    for d in ds:
        j = JP[i * 4 + d]; m = ST[i * 4 + d]
        if j >= 0 and b[j] == 0 and b[m] * s < 0:
            any = True
            q = b[m]; b[m] = 0; caps.append(m); path.append(j)
            if t == 1 and (j >= 28 if s > 0 else j < 4):
                out.append((tuple(path), True, tuple(caps)))
            else:
                _c(b, j, p, s, path, caps, out)
            caps.pop(); path.pop(); b[m] = q
    if not any and caps:
        out.append((tuple(path), False, tuple(caps)))

def gen(b, s):
    out = []; path = []; caps = []
    for i in range(32):
        p = b[i]
        if p * s <= 0: continue
        b[i] = 0; path.append(i)
        _c(b, i, p, s, path, caps, out)
        path.pop(); b[i] = p
    if out: return out
    steps = []
    for i in range(32):
        p = b[i]
        if p * s <= 0: continue
        t = -p if p < 0 else p
        for d in (range(4) if t == 2 else (range(2) if s > 0 else range(2, 4))):
            j = ST[i * 4 + d]
            if j >= 0 and b[j] == 0:
                cr = t == 1 and (j >= 28 if s > 0 else j < 4)
                steps.append(((i, j), cr, ()))
    return steps

def ap(b, mv, s):
    nb = b[:]; path = mv[0]
    p = nb[path[0]]; nb[path[0]] = 0
    for m in mv[2]: nb[m] = 0
    nb[path[-1]] = 2 * s if mv[1] else p
    return nb

HIST = {}

def ev(b, s):
    sc = 0; n = 0
    for i in range(32):
        p = b[i]
        if not p: continue
        n += 1
        c = 1 if p > 0 else -1
        t = p * c
        r = i >> 2
        if t == 1:
            v = 100 + (6 * r if c > 0 else 6 * (7 - r))
            if (c > 0) == (r == 0): v += 8
        else:
            mo = 0
            for d in range(4):
                j = ST[i * 4 + d]
                if j >= 0 and b[j] == 0: mo += 1
            v = 150 + 3 * mo + 4 * (r if c > 0 else 7 - r) - 8
        sc += c * v
    if sc > 0: sc += 24 - n
    elif sc < 0: sc -= 24 - n
    return s * sc

LIM = 0
NN = 0
TT = {}

def ab(b, s, d, a, be, ply, q):
    global NN
    NN += 1
    if NN > LIM: raise Over()
    k = (hash(bytes(x & 7 for x in b) if s > 0 else bytes(x & 7 for x in b) + b"\x08"), q)
    e = TT.get(k)
    if e is not None and e[0] >= d: return e[1]
    mvs = gen(b, s)
    if not mvs: return -30000 + ply
    capd = mvs[0][2] != ()
    if d <= 0 and not capd: return ev(b, s)
    if capd: dd = d
    else:
        dd = d - 1
        if d <= 0: return ev(b, s)
    def key(mv):
        h = HIST.get((mv[0][0], mv[0][-1]), 0)
        return -(len(mv[2]) * 40 + (20 if mv[1] else 0) + h)
    best = -30000
    for mv in sorted(mvs, key=key):
        q2 = 0 if mv[2] else q + 1
        v = 0 if q2 >= 40 else -ab(ap(b, mv, s), -s, dd, -be, -a, ply + 1, q2)
        if v > best:
            best = v
            if v > a:
                a = v
                if a >= be:
                    k2 = (mv[0][0], mv[0][-1])
                    HIST[k2] = HIST.get(k2, 0) + dd * dd
                    return best
    TT[k] = (d, best)
    return best

class Over(Exception): pass

def search(b, s, mvs, lim, q):
    global NN, HIST, LIM, TT
    NN = 0; HIST = {}; TT = {}; LIM = lim
    order = list(mvs); best = order[0]
    scores = None
    for d in range(1, 30):
        sc = {}; a = -40000; cur = None
        try:
            for mv in order:
                q2 = 0 if mv[2] else q + 1
                v = 0 if q2 >= 40 else -ab(ap(b, mv, s), -s, d - 1, -40000, -a, 1, q2)
                if NN > lim: raise Over()
                sc[mv] = v
                if v > a: a = v; cur = mv
        except Over:
            break
        best = cur; order = sorted(order, key=lambda m: -sc[m])
        if a > 25000: break
    sys.stderr.write("D%d nodes=%d\n" % (d - 1, NN))
    return best

def mstr(mv):
    return ''.join(S[i] for i in mv[0])

def post(path, body):
    req = urllib.request.Request(E + path, data=json.dumps(body).encode(),
                                 headers={"content-type": "application/json"})
    try:
        with urllib.request.urlopen(req) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        sys.stderr.write("HTTP %s %s body=%s\n" % (e.code, path, e.read().decode(errors="replace")))
        raise

TOT = 0

def choose(pos, legal):
    b, s, q = parse(pos)
    mvs = gen(b, s)
    strs = {mstr(m): m for m in mvs}
    if set(strs) != set(legal):
        sys.stderr.write(f"gen mismatch: ours={sorted(set(strs)-set(legal))} theirs={sorted(set(legal)-set(strs))}\n")
    if len(legal) == 1: return legal[0]
    global TOT
    lim = 24000 if TOT < 3500000 else (10000 if TOT < 5500000 else 3000)
    t0 = time.time()
    mv = search(b, s, [strs[x] for x in legal if x in strs], lim, q)
    TOT += NN
    sys.stderr.write(f"mv {mstr(mv)} nodes={NN} {time.time()-t0:.2f}s\n")
    return mstr(mv)

def move(pos):
    global TOT
    b, s, q = parse(pos)
    mvs = gen(b, s)
    strs = {mstr(m): m for m in mvs}
    if len(strs) == 1: return next(iter(strs))
    mv = search(b, s, list(strs.values()), 16000 if TOT < 3500000 else (10000 if TOT < 5500000 else 3000), q)
    TOT += NN
    return mstr(mv)

if __name__ == '__main__':
    LIM = int(os.environ.get("NODES", "2000"))
    g = post("/game", {})
    while g["status"] != "done":
        while g["status"] == "your_move":
            mv = choose(g["position"], g["legal_moves"])
            sys.stderr.write("POS %s MV %s\n" % (g["position"], mv))
            g = post("/move", {"game": g["game"], "move": mv})
        print(f"game {g.get('game')}: {g.get('outcome')} vs {g.get('opponent_name')} by {g.get('reason')}", file=sys.stderr)
        g = post("/game", {})
    print(f"done: {g['wins']}W {g['draws']}D {g['losses']}L", file=sys.stderr)
