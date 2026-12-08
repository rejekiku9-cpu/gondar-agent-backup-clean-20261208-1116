"""Improved engine v2: persistent TT + history, TT-move ordering,
PVS, capture-quiescence, richer eval. Harness-compatible with house.py
(imports as `engine2`; run via eng2 runner)."""
import os, sys

F = "abcdefgh"
S = []
for q in range(32):
    r = q >> 2; f = (q & 3) * 2 + (r & 1)
    S.append(F[f] + str(r + 1))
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

ADV = (0, 2, 4, 7, 11, 17, 28, 0)
PSM = tuple(ADV[7 - r] if r < 4 else ADV[r] for r in range(8) for c in range(4))
KC = (0, 1, 2, 1, 1, 2, 1, 0, 1, 2, 3, 2, 2, 3, 4, 3,
      1, 2, 3, 2, 2, 3, 2, 1, 0, 1, 2, 1, 1, 2, 1, 0)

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

def anycap(b, s):
    for i in range(32):
        p = b[i]
        if p * s <= 0: continue
        t = -p if p < 0 else p
        for d in (range(4) if t == 2 else (range(2) if s > 0 else range(2, 4))):
            j = JP[i * 4 + d]; m = ST[i * 4 + d]
            if j >= 0 and b[j] == 0 and b[m] * s < 0: return True
    return False

def ev(b, s):
    sc = 0; n = 0; mobs = 0; moq = 0
    for i in range(32):
        p = b[i]
        if not p: continue
        n += 1
        c = 1 if p > 0 else -1
        t = p * c; r = i >> 2
        if t == 1:
            v = 100 + (PSM[i] if c > 0 else PSM[31 - i])
        else:
            v = 150 + 3 * KC[i] + 2 * (r if c > 0 else 7 - r)
            for d in range(4):
                j = ST[i * 4 + d]
                if j >= 0 and b[j] == 0:
                    if c > 0: mobs += 1
                    else: moq += 1
        sc += c * v
    m = moq - mobs
    sc += m if sc > 0 else -m
    if sc > 0: sc += (24 - n) * (1 + (24 - n) // 12)
    elif sc < 0: sc -= (24 - n) * (1 + (24 - n) // 12)
    return s * sc

TT = {}
HIST = {}
NN = 0
LIM = 0

class Over(Exception): pass

def ab(b, s, d, a, be, ply, q):
    global NN
    NN += 1
    if NN > LIM: raise Over
    if d <= 0 and not anycap(b, s):
        return ev(b, s)
    k = (tuple(b), s, q if q < 32 else 32)
    e = TT.get(k)
    if e is not None and e[0] >= d: return e[1]
    mvs = gen(b, s)
    if not mvs: return -30000 + ply
    capd = mvs[0][2] != ()
    if capd: dd = d
    else:
        dd = d - 1
        if d <= 0: return ev(b, s)
    scs = []
    for mv in mvs:
        f, t = mv[0][0], mv[0][-1]
        scs.append((-(len(mv[2]) * 500 + (60 if mv[1] else 0) + HIST.get((f, t), 0)), mv))
    scs.sort()
    mvs = [m for _, m in scs]
    best = -30000
    for i, mv in enumerate(mvs):
        q2 = 0 if mv[2] else q + 1
        nb = ap(b, mv, s)
        if q2 >= 40: v = 0
        elif i == 0:
            v = -ab(nb, -s, dd, -be, -a, ply + 1, q2)
        else:
            v = -ab(nb, -s, dd, -a - 1, -a, ply + 1, q2)
            if a < v < be:
                v = -ab(nb, -s, dd, -be, -v, ply + 1, q2)
        if v > best:
            best = v
            if v > a:
                a = v
                if a >= be:
                    if not mv[2]:
                        k2 = (mv[0][0], mv[0][-1])
                        HIST[k2] = HIST.get(k2, 0) + dd * dd
                    TT[k] = (d, best)
                    return best
    TT[k] = (d, best)
    return best

def search(b, s, mvs, lim, q):
    global NN, LIM
    NN = 0; LIM = lim
    order = list(mvs); best = order[0]
    for d in range(1, 40):
        sc = {}; a = -40000; cur = None
        try:
            for i, mv in enumerate(order):
                q2 = 0 if mv[2] else q + 1
                nb = ap(b, mv, s)
                if q2 >= 40: v = 0
                elif i == 0:
                    v = -ab(nb, -s, d - 1, -40000, -a, 1, q2)
                else:
                    v = -ab(nb, -s, d - 1, -a - 1, -a, 1, q2)
                    if a < v < 40000:
                        v = -ab(nb, -s, d - 1, -40000, -v, 1, q2)
                sc[mv] = v
                if v > a: a = v; cur = mv
        except Over:
            break
        best = cur
        order = sorted(order, key=lambda m: -sc[m])
        if a > 25000: break
    return best

def mstr(mv):
    return ''.join(S[i] for i in mv[0])

TOT = 0

def move(pos):
    global TOT
    b, s, q = parse(pos)
    mvs = gen(b, s)
    if len(mvs) == 1:
        return mstr(mvs[0])
    lim = 16000 if TOT < 3500000 else (10000 if TOT < 5500000 else 3000)
    mv = search(b, s, mvs, lim, q)
    TOT += NN
    return mstr(mv)
