// headless.mjs — headless smoke test: full auto-played match + scripted scenario
// Run: node game/test/headless.mjs
// SPDX-License-Identifier: MIT
import { Match } from '../src/match.js';
import { MOVES, tryMove } from '../src/specialMoves.js';
import assert from 'node:assert';

const DT = 1 / 60;
const states = new Set();
const restartTypes = new Set();
let goals = 0, cards = 0, fouls = 0;

function run(m, seconds, maxSteps = seconds * 60) {
  for (let i = 0; i < maxSteps; i++) {
    m.update(DT);
    states.add(m.state);
    if (m.restartInfo) restartTypes.add(m.restartInfo.type);
    if (m.state === 'fulltime') return false; // match over
  }
  return true; // still running
}

// ---------- 1. Full auto-played match ----------
let m = new Match({ autoPlay: true });
let running = true;
let guard = 0;
while (running && guard++ < 20) running = run(m, 30);
assert.strictEqual(m.state, 'fulltime', `match should reach fulltime, state=${m.state} clock=${m.clock.toFixed(1)}`);
assert.ok(m.clock >= 90, `clock should reach 90+, got ${m.clock.toFixed(1)}`);
assert.ok(states.has('kickoff') && states.has('play'), 'kickoff->play observed');
console.log('STATES SEEN:', [...states].join(', '));
console.log('RESTART TYPES:', [...restartTypes].join(', ') || '(none)');
console.log('FINAL SCORE:', m.score.join('-'), '| shots:', m.stats.shots.join('/'),
  '| cards:', m.stats.cards.join('/'), '| possession:', m.possessionPct() + '%');
console.log('EVENTS (last 10):');
for (const e of m.scenarioEvents.slice(-10)) console.log(`  [${e.t.toFixed(0)}'] ${e.text}`);

// ---------- 2. Scripted goal (deterministic-ish) ----------
m = new Match({ autoPlay: true });
// give home FW the ball in front of goal, fire shot via qi
const fw = m.teams[0].players.find(p => p.role === 'FW');
fw.x = 880; fw.y = 340; fw.dir = 0;
m.ball.owner = fw;
m.qi.meter[0] = 100;
const ok = tryMove(m, fw, 'fire');
assert.ok(ok, 'fire shot should arm');
m.pendingShotMod[0].fire = true;
m.doShot(fw, 1.0);
assert.ok(m.ball.fire > 0, 'ball should be on fire');
assert.strictEqual(m.ball.owner, null, 'ball released');
let scored = false;
for (let i = 0; i < 600 && !scored; i++) {
  m.update(DT);
  if (m.score[0] > 0) scored = true;
}
assert.ok(scored, 'fire shot should score (pierce keeper)');
console.log('SCRIPTED FIRE-SHOT GOAL: OK, score =', m.score.join('-'));

// ---------- 3. Restart mechanics exist ----------
m = new Match({ autoPlay: true });
m.beginRestart('penalty', 0, 800, 340);
assert.strictEqual(m.state, 'restart');
for (let i = 0; i < 120; i++) m.update(DT);
assert.ok(m.stats.shots[0] >= 1 || m.state !== 'restart', 'penalty was taken');
console.log('PENALTY RESTART: OK');

// ---------- 4. Throw-in / corner / goal-kick restarts all execute ----------
m = new Match({ autoPlay: true });
for (const type of ['throwin', 'corner', 'goalkick', 'freekick']) {
  m.beginRestart(type, 0, 500, type === 'throwin' ? 2 : 300);
  assert.strictEqual(m.state, 'restart');
  for (let i = 0; i < 120; i++) m.update(DT);
  assert.notStrictEqual(m.state, 'restart', `${type} executed`);
}
console.log('THROW-IN / CORNER / GOAL KICK / FREE KICK: OK');

// ---------- 5. Match can be paused / rematch ----------
m = new Match({ autoPlay: false, input: { held: () => false, consumeDowns: () => [], axis: () => ({ dx: 0, dy: 0 }) } });
m.update(DT);
m.paused = true;
m.update(DT);
assert.strictEqual(m.state, 'kickoff', 'paused match stays put');
console.log('PAUSE: OK');
console.log('\nALL HEADLESS TESTS PASSED ✅');
