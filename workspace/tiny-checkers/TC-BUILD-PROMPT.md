You are building a competition entry for the make.fun bounty "tiny-checkers-01-run-20261201" inside this repository (working dir = repo root). Write ALL files yourself with the exact contents given below. Do not modify the contents beyond what is stated. After writing, print `wc -c` for each file and verify main.py compiles.

The exact payload for main.py is in /root/workspace/tiny-checkers/TC-MAIN-PAYLOAD.txt. Copy it byte-for-byte into main.py (you may use a shell command like: cp /root/workspace/tiny-checkers/TC-MAIN-PAYLOAD.txt main.py), then VERIFY with `wc -c main.py` that it is exactly 4062 bytes, and that `python3 -m py_compile main.py` passes; report both outputs.

Then create these files:

1. README.md — exactly this content:

# Tiny Checkers Engine

An iterative-deepening alpha-beta checkers engine (English draughts) in under 4 KB of Python:
transposition table, capture-chain extension, history move ordering, draw-aware search of the
40-quiet-ply rule, and a material/advancement/mobility evaluation. It plays the make.fun house
ladder over the env HTTP API.

[![Competition](https://make.fun/badge/tiny-checkers-01-run-20261201.svg)](https://make.fun/bounty/tiny-checkers-01-run-20261201)
[![Rank](https://make.fun/badge/tiny-checkers-01-run-20261201/rejekiku9-cpu/tiny-checkers-idab/rank.svg)](https://make.fun/bounty/tiny-checkers-01-run-20261201)
[![Reward](https://make.fun/badge/tiny-checkers-01-run-20261201/rejekiku9-cpu/tiny-checkers-idab/reward.svg)](https://make.fun/bounty/tiny-checkers-01-run-20261201)

Read the rules at https://make.fun/bounty/tiny-checkers-01-run-20261201

2. LICENSE — exactly:

MIT License

Copyright (c) 2026 the entry author

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

3. .makefun/owner.json (create the directory first) — exactly:

{"wallet":"5YfWKhc5qYKm8VqbYtgdesDBTkaWihq4bWcueePcA9gs"}

That is the whole task: main.py plus those three files, nothing else (no .gitignore, no other files).
