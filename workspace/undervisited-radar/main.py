#!/usr/bin/env python3
"""Rank the next Roblox breakouts from a single snapshot."""
import json
import math
import os

# Calibration (fitted on the 12 public practice weeks).
CAP = 0.10
AMP = 3.0
A_LEVEL = 0.45
B_R7 = -0.10
C_SLOPE = 0.70
D_SPIKE = 0.50
FAV_W = 1.0
EMPTY_DRIFT = 0.915
EMPTY_CLIMBERS = 10
CLIMB_NORMAL = 27
A_PROB = 0.44
B_PROB = 19.80
DISC = [1.0 / math.log2(i + 2) for i in range(10)]
IDEAL = [sum(DISC[:min(n, 10)]) for n in range(31)]


def _median(vals):
    if not vals:
        return 0.0
    s = sorted(vals)
    m = len(s)
    if m % 2:
        return s[m // 2]
    return 0.5 * (s[m // 2 - 1] + s[m // 2])


def theil_sen(ys):
    n = len(ys)
    if n < 2:
        return 0.0
    slopes = [(ys[j] - ys[i]) / (j - i) for i in range(n) for j in range(i + 1, n)]
    slopes.sort()
    m = len(slopes)
    if m % 2:
        return slopes[m // 2]
    return 0.5 * (slopes[m // 2 - 1] + slopes[m // 2])


def game_features(g):
    d = g["daily_visits"]
    visits = g["visits"]
    positives = [t for t in d if t > 0]
    if len(positives) >= 3:
        ys = [math.log(t) for t in positives]
        n = len(ys)
        slope = theil_sen(ys)
        intercept = _median([ys[i] - slope * i for i in range(n)])
        resid = [ys[i] - (intercept + slope * i) for i in range(n)]
        level = math.exp(intercept + slope * (n - 1))
        maxres = max(resid)
    else:
        slope = 0.04 if g["days_since_release"] <= 3 else 0.0
        level = float(max(1, d[-1]))
        maxres = 0.0
    fav = g["favorites"]
    return {
        "id": g["id"],
        "v": visits,
        "age": g["days_since_release"],
        "favr": (fav / visits) if visits > 0 else 0.0,
        "ses": g["avg_session_min"],
        "r7": sum(d[-7:]),
        "logv": math.log1p(visits),
        "slope": slope,
        "level": level,
        "maxres": maxres,
    }


def week_drift(games):
    ratios = []
    for x in games:
        d = x["daily_visits"]
        if len(d) < 14:
            continue
        early = sum(d[:7])
        late = sum(d[-7:])
        if early >= 50:
            ratios.append(late / early)
    return _median(ratios) if ratios else 1.0


def count_climbers(stats):
    return sum(1 for g in stats if g["slope"] >= 0.06 and g["maxres"] <= 0.45
               and 200 <= g["r7"] <= 9000)


def project(g, drift):
    s = max(-0.03, min(CAP, g["slope"])) * (1.0 + AMP * (drift - 1.0))
    if abs(s) < 1e-9:
        geo = 30.0
    else:
        geo = (math.exp(s * 30.0) - 1.0) / (math.exp(s) - 1.0)
    return g["v"] + g["level"] * geo


def game_score(g, drift):
    fin = project(g, drift)
    s = max(-0.03, min(CAP, g["slope"])) * (1.0 + AMP * (drift - 1.0))
    return (
        math.log(max(1.0, fin))
        + A_LEVEL * g["logv"]
        + B_R7 * math.log1p(g["r7"])
        + C_SLOPE * s * 10.0
        + FAV_W * g["favr"] * 10.0
        - D_SPIKE * max(0.0, g["maxres"] - 0.2)
    )


def poisson_pmf(m, lam):
    if lam <= 0:
        return 1.0 if m == 0 else 0.0
    # factorial capped to avoid huge; m small
    f = 1.0
    for i in range(2, m + 1):
        f *= i
    return math.exp(-lam) * lam ** m / f


def bar_utility(ps, lam):
    step = IDEAL[10] / 90.0
    bins = 90
    best_n, best_val = 1, -1.0
    for n in range(1, min(10, len(ps)) + 1):
        gains = [0.0] * (bins + 1)
        gains[0] = 1.0
        for j in range(n):
            p = ps[j]
            w = DISC[j]
            nxt = [0.0] * (bins + 1)
            for k, gv in enumerate(gains):
                if gv == 0.0:
                    continue
                nxt[k] += gv * (1.0 - p)
                k2 = min(bins, int((k * step + w) / step))
                nxt[k2] += gv * p
            gains = nxt
        util = 0.0
        for m in range(0, 31):
            pm = poisson_pmf(m, lam)
            if pm < 1e-9:
                continue
            ideal = IDEAL[max(n, m)]
            for bar in (0.2, 0.4, 0.6):
                k0 = min(bins, int(math.ceil((bar * ideal) / step)))
                util += pm * sum(gains[k0:])
        if util > best_val + 1e-12:
            best_val, best_n = util, n
    return best_n


def solve_one(data):
    games = data.get("games") or []
    drift = week_drift(games)
    stats = [game_features(x) for x in games if x["visits"] < 25000]
    climber_n = count_climbers(stats)
    if drift < EMPTY_DRIFT or (drift < 0.95 and climber_n < EMPTY_CLIMBERS):
        return []
    if not stats:
        return []
    if drift >= 1.15:
        lam = 13.0
    elif climber_n >= CLIMB_NORMAL:
        lam = 6.0
    else:
        lam = 3.0
    scored_pairs = [(game_score(g, drift), g) for g in stats]
    scored_pairs.sort(key=lambda t: (-t[0], t[1]["id"]))
    scored = [g for _, g in scored_pairs]
    ps = [1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, A_PROB * (s - B_PROB))))) for s, _ in scored_pairs]
    ps = [min(0.98, p) for p in ps]
    n = bar_utility(ps, lam)
    return [g["id"] for g in scored[:n]]


def looks_like_snapshot(path):
    try:
        with open(path, encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, ValueError):
        return None
    if isinstance(data, dict) and isinstance(data.get("games"), list) and "snapshot_date" in data:
        return data
    return None


def _list_in(directory):
    out = []
    try:
        for name in os.listdir(directory):
            if name.endswith(".in"):
                out.append(os.path.join(directory, name))
    except OSError:
        pass
    return sorted(out)


def snapshot_paths():
    found = []
    seen = set()

    def consider(p):
        ap = os.path.abspath(p)
        if ap in seen:
            return
        seen.add(ap)
        data = looks_like_snapshot(ap)
        if data is not None:
            found.append((ap, data))

    # /input
    for p in _list_in("/input"):
        consider(p)
    try:
        for name in sorted(os.listdir("/input")):
            sub = os.path.join("/input", name)
            if os.path.isdir(sub):
                for p in _list_in(sub):
                    consider(p)
    except OSError:
        pass
    if not found:
        # fallback: current dir and one level
        for p in _list_in("."):
            consider(p)
        try:
            for name in sorted(os.listdir(".")):
                sub = os.path.join(".", name)
                if os.path.isdir(sub):
                    for p in _list_in(sub):
                        consider(p)
        except OSError:
            pass
    return found


def write_answer(in_path, ranked):
    base = os.path.basename(in_path)
    if base.endswith(".in"):
        base = base[:-3]
    payload = json.dumps({"ranked": ranked}, separators=(",", ":"))
    in_dir = os.path.dirname(os.path.abspath(in_path))
    if in_dir == "/input" and os.path.isdir("/output"):
        targets = ["/output"]
    else:
        targets = [in_dir]
    for d in targets:
        try:
            os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, base + ".out"), "w", encoding="utf-8") as fh:
                fh.write(payload + "\n")
        except OSError:
            pass


def main():
    for path, data in snapshot_paths():
        try:
            ranked = solve_one(data)
        except Exception:
            ranked = []
        write_answer(path, ranked)


if __name__ == "__main__":
    main()
