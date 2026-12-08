# rubiks-solver — a Rubik's Cube solver for make.fun's rubiks-cube-solver-01

Reads ten scrambled cubes (`/input/<id>/cube.txt`, 54-letter Kociemba facelet strings), writes each
instance's answer to `/output/<id>/solution.txt`. Node 22: `node main.ts`. Deterministic — two
executions write the same bytes.

## How it solves

The engine is the two-phase algorithm as cubejs 1.3.2 implements it (`cube.mjs`, `twophase.mjs`, MIT,
see NOTICE) — the same engine make.fun's house baseline (two-phase 1.0.0) runs. The difference is the
search policy:

- The baseline takes the **first** solution of at most 22 moves and stops (`first: true`), one view of
  the cube. On the practice set that answers in about 21 moves, roughly 626 points of 1000 per instance.
- This entry first takes that same guaranteed answer, then re-enters the search with
  `first: false, maxLength: best - 1, nodes: 24_000_000`, so it keeps hunting strictly shorter solutions
  and returns the shortest one found within the node budget. On the practice set that lands around
  19–20 moves on most instances (one instance, near-lucky, reaches 16), about 662 points per instance.

## Why node counts, not clocks

The rules ask for a deterministic program: two executions must write the same bytes. Wall-clock budgeting
would make the answer depend on machine load, so every spend is a two-phase node count. The 24M-node
budget per instance is calibrated on the practice set: the whole ten-instance run takes ~26 s of wall
time on one CPU, well inside the 60-second wall budget, with a >2× margin for slower hardware.

## Files

- `main.ts` — the entry point (Node 22, JavaScript/TypeScript source only, nothing installed before the run)
- `cube.mjs`, `twophase.mjs` — the cubie model and two-phase engine (cubejs 1.3.2, MIT)
- `NOTICE` — upstream licence and copyright lines
- `LICENSE` — MIT
