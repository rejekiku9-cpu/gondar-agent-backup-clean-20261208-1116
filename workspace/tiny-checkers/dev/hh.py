"""Head-to-head: engine6 (new) vs engine (baseline), equal budgets."""
import sys, importlib
import engine as E0, engine6 as E6, house as H

def play(bal, white, black):
    b, s = H.ballot_pos(bal)
    plies = 0; q = 0
    while True:
        mvs = H.gen(b, s)
        if not mvs: return 'black' if s < 0 else 'white'
        if q >= 40 or plies >= 400: return 'draw'
        eng = black if s > 0 else white
        eng.TOT = 0
        mv = eng.move(H.pos_text(b, s, q))
        m = [x for x in mvs if E0.mstr(x) == mv]
        assert m, mv
        b = H.ap(b, m[0], s)
        q = 0 if m[0][2] else q + 1
        s = -s; plies += 1

def main():
    n = int(sys.argv[1])
    ballots = [l.strip() for l in open('/root/workspace/tiny-checkers/envdata_ballots.txt')][:n]
    w = d = l = 0
    for i, bal in enumerate(ballots):
        new_white = i % 2 == 0
        res = play(bal, E6 if new_white else E0, E0 if new_white else E6)
        won = res == 'draw' or (res == 'white') == new_white
        if res == 'draw': d += 1
        elif won: w += 1
        else: l += 1
        print(f'game {i+1} new as {"white" if new_white else "black"} -> {res}', flush=True)
    print(f'new-vs-old: {w}W {d}D {l}L', flush=True)
main()
