"""House-engine clone for head-to-head testing + match runner.
Usage: python3 house.py <depth> <ngames> [engine_budget]
Plays the engine (engine.choose, NODES=budget) against the house clone
at <depth>, alternating colours over deck ballots."""
import random, sys
import engine3 as E

gen = E.gen
ap = E.ap
S = E.S

PS = [0, 4, 4, 4, 4, 4, 4, 0,
      4, 4, 4, 4, 4, 4, 4, 4,
      4, 4, 4, 6, 6, 4, 4, 4,
      4, 4, 6, 8, 8, 6, 4, 4]
KPS = [0, 0, 0, 0, 0, 0, 0, 0,
       0, 6, 6, 6, 6, 6, 6, 0,
       0, 6, 8, 10, 10, 8, 6, 0,
       0, 6, 8, 10, 10, 8, 6, 0]


def ev(b, s, jit):
    sc = 0
    n = 0
    for i in range(32):
        p = b[i]
        if not p: continue
        n += 1
        c = 1 if p > 0 else -1
        t = p * c
        r = i >> 2
        if t == 1:
            v = 100 + jit[i] + 4 * (r if c > 0 else 7 - r)
        else:
            v = 130 + jit[32 + i]
        sc += c * v
    if sc > 0: sc += 24 - n
    elif sc < 0: sc -= 24 - n
    return s * sc


class House:
    def __init__(self, depth, rng):
        self.depth = depth
        self.jit = [rng.randint(-4, 4) for _ in range(64)]
        self.hist = {}

    def search(self, b, s, d, a, be, ply):
        mvs = gen(b, s)
        if not mvs: return -30000 + ply
        capd = mvs[0][2] != ()
        if d <= 0 and not capd: return ev(b, s, self.jit)
        dd = d if capd else d - 1
        def key(mv):
            h = self.hist.get((mv[0][0], mv[0][-1]), 0)
            return -(len(mv[2]) * 50 + (30 if mv[1] else 0) + h)
        best = -30000
        for mv in sorted(mvs, key=key):
            q2 = 0 if mv[2] else 39  # house clone: ignore quiet clock
            v = -self.search(ap(b, mv, s), -s, dd, -be, -a, ply + 1)
            if v > best:
                best = v
                if v > a:
                    a = v
                    if a >= be:
                        k2 = (mv[0][0], mv[0][-1])
                        self.hist[k2] = self.hist.get(k2, 0) + dd * dd
                        return best
        return best

    def move(self, pos):
        b, s, q = E.parse(pos)
        mvs = gen(b, s)
        if len(mvs) == 1: return E.mstr(mvs[0])
        best = None; bs = -99999
        for mv in mvs:
            v = -self.search(ap(b, mv, s), -s, self.depth - 1, -99999, -bs, 1)
            if v > bs:
                bs = v; best = mv
        return E.mstr(best)


def pos_text(b, s, q):
    m = {0: '.', 1: 'b', 2: 'B', -1: 'w', -2: 'W'}
    return ''.join(m[p] for p in b) + (' b ' if s > 0 else ' w ') + str(q)


def start_pos():
    b = [0] * 32
    for i in range(12): b[i] = 1
    for i in range(20, 32): b[i] = -1
    return b


def ballot_pos(ballot):
    toks = ballot.replace('-', ' ').split()
    sqs = []
    for t in toks:
        n = int(t)
        sq = (n - 1 >> 2) * 4 + (3 - ((n - 1) & 3))
        sqs.append(sq)
    b = start_pos()
    s = 1
    i = 0
    while i + 1 < len(sqs):
        frm, to = sqs[i], sqs[i + 1]
        cands = [m for m in gen(b, s) if m[0][0] == frm and m[0][-1] == to]
        assert len(cands) == 1, (ballot, i, frm, to)
        b = ap(b, cands[0], s)
        s = -s
        i += 2
    return b, s


def play_game(ballot, white_engine, black_engine):
    """Returns 'white' | 'black' | 'draw'."""
    b, s = ballot_pos(ballot)
    q = 0
    plies = 0
    while True:
        mvs = gen(b, s)
        if not mvs:
            return 'black' if s < 0 else 'white'
        if q >= 40 or plies >= 400:
            return 'draw'
        eng = black_engine if s > 0 else white_engine
        mv = eng.move(pos_text(b, s, q))
        m = [x for x in mvs if E.mstr(x) == mv]
        assert m, (mv, pos_text(b, s, q))
        b = ap(b, m[0], s)
        q = 0 if m[0][2] else q + 1
        s = -s
        plies += 1


def main():
    import os
    depth = int(sys.argv[1])
    ngames = int(sys.argv[2])
    os.environ.setdefault("MAKEFUN_ENV_URL", "http://x")
    os.environ.setdefault("NODES", "16000")
    ballots = [l.strip() for l in open('/root/workspace/tiny-checkers/envdata_ballots.txt')][:ngames]
    wins = draws = losses = 0
    for n, bal in enumerate(ballots):
        rng = random.Random((n * 7919 + depth * 104729) & 0xffff)
        house = House(depth, rng)
        E.TOT = 0
        engine_black = n % 2 == 0
        if engine_black:
            res = play_game(bal, house, E)
        else:
            res = play_game(bal, E, house)
        won = res == 'draw' or (res == 'black') == engine_black and res != 'draw'
        if res == 'draw': draws += 1
        elif (res == 'black') == engine_black: wins += 1
        else: losses += 1
        print(f"game {n+1} as {'black' if engine_black else 'white'} -> {res}", flush=True)
    print(f"vs depth-{depth}: {wins}W {draws}D {losses}L", flush=True)


if __name__ == '__main__':
    main()
