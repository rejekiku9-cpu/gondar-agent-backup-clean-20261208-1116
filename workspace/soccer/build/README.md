# SHAOLIN DERBY (working title)

Original arcade football with shaolin flavour. Vanilla canvas 2D — no libraries,
no image/audio assets, no network requests. SPDX-License-Identifier: MIT.

## Copying into the comp repo
Copy `game/index.html` + `game/src/*.js` (16 modules) + `game/test/headless.mjs`.
`main.ts` from the starter kit stays untouched; this game only needs the canvas
element `#game` and a module script that calls `startGame('game')` (see `src/main.js`).

## Module map (one file, one job)
| file | job |
|---|---|
| engine.js | math, particles, screen shake, fixed-step loop, pitch/goal constants |
| pitch.js | grass stripes + every marking + goals with nets (canvas-drawn) |
| teams.js | Crimson Cranes (red/white) vs Azure Tigers (blue/black), rosters, 7-a-side formation |
| ball.js | ball physics: friction, Magnus curve, height/bounce, trail, possession |
| referee.js | referee follows play, foul/penalty/card judgement |
| linesman.js | 2 flag-men + simple offside |
| stamina.js | sprint drain / regen / speed factor |
| specialMoves.js | qi meter + FIRE SHOT, IRON PANTHER, KUNG-FU HOP, TAI-CHI CURVE, METEOR STRIKE |
| crowd.js | crowd excitement model (drives audio + feel) |
| sound.js | 100% procedural WebAudio (kick, whistle, cheer, murmur, card, boom) |
| ui.js | scoreboard, clock, stamina bar, qi meter, move icons, commentary, pause/result screens |
| input.js | keyboard map + virtual input for tests |
| ai.js | team AI incl. goalkeeper dives |
| match.js | state machine: kickoff/play/restarts/goal/halftime/fulltime, rules, clock |
| render.js | camera, all entity sprites (drawn), effects, banners |
| main.js | bootstrap |

## Tests
```
node game/test/headless.mjs        # full auto match + scripted scenarios
```
Serve `game/` over HTTP to play (modules are CORS-blocked on file://).
