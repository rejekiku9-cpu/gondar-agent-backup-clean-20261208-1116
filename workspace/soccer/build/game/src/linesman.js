// linesman.js — two flag-men patrolling the touchlines + simple offside
// SPDX-License-Identifier: MIT
import { PITCH, clamp } from './engine.js';

export class Linesmen {
  constructor() {
    this.top = { x: PITCH.CX, y: -18, flagUp: 0 };
    this.bottom = { x: PITCH.CX, y: PITCH.H + 18, flagUp: 0 };
    this.lm = [this.top, this.bottom];
  }
  update(dt, match) {
    const bx = clamp(match.ball.x, 0, PITCH.W);
    for (const lm of this.lm) {
      lm.x += (bx - lm.x) * Math.min(1, 4 * dt);
      if (lm.flagUp > 0) lm.flagUp -= dt;
    }
  }
  flag(which) {
    const lm = which === 'top' ? this.top : this.bottom;
    lm.flagUp = 2.2;
    return lm;
  }
}

// Simple offside: at the moment of a pass, if the intended receiver is beyond
// the second-last defender AND beyond the ball, mark it. Flag raised when the
// receiver touches the ball (see Ball.tryPossession -> match._flagOffside).
export function checkOffsideOnPass(match, kicker, receiver) {
  if (!receiver || receiver.team !== kicker.team || receiver.role === 'GK') return false;
  const att = kicker.team.idx;          // 0 attacks +x (right), 1 attacks -x (left)
  const defTeam = match.teams[1 - att];
  const xs = defTeam.players.filter(p => !p.sentOff).map(p => p.x);
  xs.sort((a, b) => (att === 0 ? b - a : a - b));   // deepest defenders first
  const offsideLine = xs[1] ?? xs[0] ?? 0;          // second-last defender (GK is deepest)
  const beyond = att === 0 ? receiver.x > offsideLine : receiver.x < offsideLine;
  const beyondBall = att === 0 ? receiver.x > match.ball.x : receiver.x < match.ball.x;
  const ownHalfOk = att === 0 ? receiver.x < PITCH.CX : receiver.x > PITCH.CX;
  if (ownHalfOk) return false;
  return beyond && beyondBall;
}
