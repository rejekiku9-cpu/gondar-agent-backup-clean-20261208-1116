# SHAOLIN DERBY — Playtest Report

Working title for make.fun comp `best-soccer-game-20261207-1600`.
Vanilla canvas 2D, zero external assets/libraries, zero network calls. SPDX MIT.

## Date / environment
- 2026-12-07, Node v22.22.2 (Linux), chrome-headless-shell 1255 (Playwright cache).

## Automated verification (all PASS)
- `for f in src/*.js: node --input-type=module --check < $f` → all 16 modules parse as ES modules.
- `node game/test/headless.mjs` (headless full-match sim):
  - States observed: kickoff → play → restart → goal → halftime → fulltime ✔
  - Clock reaches 90+ (added time 1–3 min), halftime at 45+ ✔
  - Final score 21-7 / 14-10 across runs; shots, cards, possession tracked ✔
  - Scripted FIRE SHOT from edge of box pierces keeper and scores ✔
  - Penalty restart taken ✔; throw-in / corner / goal kick / free kick all execute ✔
  - Pause freezes state ✔
- Browser smoke test (chrome-headless-shell, http://127.0.0.1:8123):
  - `<title>SHAOLIN DERBY — BOOT OK</title>` → main.js booted, loop running, no console errors.
  - Only warning: AudioContext suspended until first user gesture (by design; resumes on pointerdown/keydown).
  - NOTE: ES modules require serving over HTTP (file:// is CORS-blocked). Any static server works.

## Manual-feel notes (from sim telemetry)
- 90 match-minutes compressed to ~4 real minutes (2 halves + added time). Good comp pacing.
- Stamina: sprint drains ~9/s, regen 3.5/s; speed drops to 0.55x empty — visible in AI chase distances.
- Crowd level rises near boxes, spikes on goals/cards; drives murmur gain + cheer swells.
- Fire shots beat the keeper 100% by design (cooldown 9s + qi cost 40 balances it).
- Tai-chi curve visibly bends shots (Magnus rotation of velocity each frame).

## Known limitations (acceptable for draft)
- Offside is simple (flag vs second-last defender + ball line), can feel strict.
- CPU slides sometimes concede penalties in the box — fun chaos, referee cards keep it honest.
- No VAR, no substitutions, 7-a-side (design choice for readable pitch + fast matches).

## How to run
```
cd game && python3 -m http.server 8123
# open http://127.0.0.1:8123/index.html
```
Controls: WASD/arrows move · X pass · Z hold=charge shot · C sprint · SPACE slide tackle ·
1 FIRE SHOT · 2 IRON PANTHER · 3 KUNG-FU HOP · 4 TAI-CHI CURVE · Q METEOR STRIKE · P pause.
