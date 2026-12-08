Now a second task in the same repository, and this one is the real authorship task: you must WRITE THE ENGINE CODE YOURSELF, with your own write and edit tool calls.

HARD RULES:
- Do NOT run `cp`, shell redirection, `tee`, `cat >`, or read /root/workspace/tiny-checkers/TC-MAIN-PAYLOAD.txt. Every byte of main.py must come out of your own write/edit tool calls. (The check tool traces authorship; a copied file fails the entry.)
- Do NOT read dev/engine.py or any file outside this directory that contains the solution.

TASK: rewrite main.py from scratch as a strong English-draughts (checkers) engine, one file, at most 4000 bytes. Use your write tool for a first version, then use your edit tool at least once to improve it (tune evaluation constants or search parameters), so the file is built over several of your messages. Then verify: `wc -c main.py` shows <= 4000, and `python3 -m py_compile main.py` passes.

DESIGN SPEC to implement (this is the required architecture, translate it to code yourself):

1. Interface: read MAKEFUN_ENV_URL from the environment. POST {game}/game with {} to get state; while status=="your_move", POST {game}/move with {"game": g["game"], "move": <move string>}. JSON bodies, content-type application/json. State has fields game, status, position, legal_moves; after the last game status becomes "done".
2. Position text: "<32 chars> <b|w> <quiet_plies>". Board chars: '.' empty, 'b' black man, 'B' black king, 'w' white man, 'W' white king. Index 0 is a1; row r=q>>2, col f=(q&3)*2+(r&1); square name = "abcdefgh"[f] + str(r+1).
3. Rules: black moves up (increasing index rows) and moves first. Men of the side to move move diagonally forward one step to an empty square; kings all 4 diagonal directions. Jumps over an adjacent enemy piece to the empty square beyond are MANDATORY, and multi-jumps must be completed (a man that reaches the last row mid-jump is crowned and the move ends there). A move string is the concatenated square names of the path, e.g. "c3d5" or "c3e5g7".
4. Search: iterative-deepening alpha-beta. Generate moves; if any capture exists only captures are legal. Extend depth by 1 on capture moves (do not count them against depth). Draw handling: if quiet plies reach 40 (a "q" counter incremented on non-capture moves, reset on captures), score 0. Node cap with an exception to stop deepening when out of budget. Transposition table keyed by board bytes + side + quiet count, storing (depth, score). Move ordering: captures first (longer capture chains first, crowning captures first), then history-heuristic scores (increment by depth*depth on cutoff).
5. Evaluation (from side-to-move perspective, score = s * material_sum where s is +1 black / -1 white): man = 100 + 6*advancement (advancement = row for black, 7-row for white) + small bonus for back-row men (guarding crowning); king = 150 + 3*king-mobility (count empty diagonal neighbors) - 8; small tempo term (24 - piece count) added to the leading side. Aspiration: stop deepening when best score > 25000 (decisive).
6. Adaptive node budget per move keyed on cumulative nodes used so far (TOT): 24000 nodes while TOT < 3500000, then 10000 while TOT < 5500000, then 3000. The match has 24 games and a 360000 ms total clock, so spend fast early, conserve late.
7. Keep stderr prints minimal (a line per finished game is fine).

Write it in <= 4000 bytes: short names, minimal whitespace, no docstrings. The engine must be correct above all: the move generator must match the rules in point 3 exactly, including mandatory multi-jumps and crowning semantics.

After main.py passes py_compile and the byte check, do a second pass with your edit tool changing at least one line (evaluation or ordering constants) as an improvement, re-verify py_compile + byte count, and report both numbers plus a one-line summary of the edits.
