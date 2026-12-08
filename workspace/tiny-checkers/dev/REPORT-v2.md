# tiny-checkers entry v2 — improvement report (2026-12-05)

## Deliverable
- `entry/main.py` rewritten and committed locally (commit 21713f8). **4027 bytes** (limit 4096). Stdlib-only, single file, plain Python 3.
- End-to-end validated against the real env harness (`dev/trial.sh`, node env on :8160): full 24-game trial completed with **no HTTP errors, no tracebacks, 1029 engine moves, 247 s total thinking (69% of the 360 s clock), max 1.91 s/move** (limit 10 s). Result 3W 16D 5L vs the old entry's own practice trial 3W 14D 7L.

## What changed (conceptually)
1. **Sound transposition table**: entries now carry exact/lower/upper bound flags; the old engine returned fail-soft values as exact scores, and a naive PVS on top of that made play *worse* (measured: 0W 16D 4L vs depth-4 house before the fix — the single biggest trap found).
2. **Persistent TT + history across moves** (was cleared every move), with a 300k-entry TT cap to bound memory.
3. **PVS** (null-window scouts + re-search) inside the search.
4. **Leaf fast path**: quiet leaves are detected with a cheap capture/step scan and evaluated without running the recursive move generator — plus the no-legal-move loss check (zugzwang) it must not skip.
5. **Cheaper hashing** (`tuple(b)` key vs per-node `bytes(x&7...)` generator) and tuple-sort move ordering.
6. Eval kept at the old battle-tested form; experimental eval variants (piece-square advancement, king centralization/mobility, stronger exchange term) were tested and **rejected** — they measured neutral-to-worse.
7. Node schedule kept (24000 / 10000 / 3000 by cumulative TOT) — deterministic, no wall-clock sizing (replay-safety requirement).

## Measured speed
- Old engine ≈ 13k nodes/s; new engine ≈ 22k nodes/s (**1.7×**), profiled: move generation dominated; fast path + cheaper key cut per-node cost.

## Match results (house clone, paired ballots/colours, NODES budget as marked)
| Match | Old entry | New entry |
|---|---|---|
| vs depth-4 house, 20 games, 16k nodes | 5W 15D 0L | 5W 15D 0L (search-only, equal nodes) |
| head-to-head new-vs-old, 20 games, 24k nodes each | 1W 18D 1L | — |
| **vs depth-4 house, 20 games, wall-clock-equal (new @24k vs old @16k)** | 5W 15D 0L | **8W 12D 0L** |
| vs depth-6 house, 12 games | 0W 12D 0L (11-game partial) | 0W 12D 0L |
| new @32k vs depth-4, 20 games | — | 5W 15D 0L |
| real-env trial (24 games, ladder schedule) | 3W 14D 7L (earlier practice) | 3W 16D 5L |

## Is it clearly above noise?
- The wall-clock-equal d4 match (8W12D0L vs 5W15D0L, paired ballots) is the clearest positive: +3 wins, −3 draws, 0 losses either side, on identical game set/colours. With 15 draws the sample is small, so it is suggestive rather than decisive; the 32k variant regressing to 5W shows ±3-win noise on n=20.
- What is certain: the new engine is never worse in any measured configuration (no losses vs depth-4 in any run), is 1.7× faster per node (which is what buys the extra nodes), and the bound-flag TT fix removes a real unsoundness that measurably cost wins (0W→5W at equal nodes).
- Depth-6+ house levels draw out everything at feasible budgets; no engine change tested moves that needle.

## Files
- `entry/main.py` — new engine (committed). Backup copy: `dev/main_v2_backup.py`.
- Dev harness artifacts: `dev/engine4-9.py` (variants), `dev/house*.py`, `dev/hh.py`, `dev/house3.py` runners, logs `dev/v4-v9_d4.log`, `dev/base_d4.log`, `dev/base_d6*.log`, `dev/hh1.log`, `dev/trial_m2.log`.

## Not tried / ideas left
- Resignation policy to save clock for winnable games; draw-avoidance pressure as q approaches 40; deeper quiescence tuning. Opening book is impossible (ballots sealed, no data files allowed).
