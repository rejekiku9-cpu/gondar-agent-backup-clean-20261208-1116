// referee.js — the man in black: follows play, judges fouls, books offenders
// SPDX-License-Identifier: MIT
import { PITCH, GOALS, inPenaltyBox, dist, rnd } from './engine.js';

export class Referee {
  constructor() {
    this.x = PITCH.CX - 40; this.y = PITCH.CY + 30;
    this.dir = 0;
  }
  // trails the ball at a lazy offset, never intercepts it
  update(dt, match) {
    const b = match.ball;
    const tx = b.x - 28, ty = b.y + 26;
    const d = dist(this.x, this.y, tx, ty);
    const sp = Math.min(150, d * 3);
    if (d > 4) {
      this.x += (tx - this.x) / d * sp * dt;
      this.y += (ty - this.y) / d * sp * dt;
      this.dir = Math.atan2(ty - this.y, tx - this.x);
    }
  }

  // Called by match when a slide tackle connects with an opponent.
  // victimSide: which goal the victim's team defends (for penalty check).
  judge(match, tackler, victim) {
    const b = match.ball;
    const victimDefendsLeft = victim.team.idx === 0;   // team 0 defends the left goal
    const inBox = inPenaltyBox(victim.x, victim.y, victimDefendsLeft ? 0 : 1);
    const fromBehind = Math.abs(tackler.dir - victim.dir) < 0.9;
    const harsh = tackler.slideSpeed > 330 || fromBehind;
    const foul = Math.random() < 0.55 || harsh;
    const card = (harsh && fromBehind && Math.random() < 0.55) || (tackler.slideSpeed > 330 && Math.random() < 0.5)
      ? 'yellow' : null;
    return { foul, penalty: inBox, card };
  }

  // Book a player. Two yellows = red = sent off.
  book(match, player, kind) {
    if (kind === 'yellow') {
      player.yellows = (player.yellows || 0) + 1;
      if (player.yellows >= 2) { this.sendOff(match, player, 'Second yellow'); return 'red'; }
      return 'yellow';
    }
    this.sendOff(match, player, kind === 'red2' ? 'Second yellow' : 'Violent conduct');
    return 'red';
  }
  sendOff(match, player, why) {
    player.sentOff = true;
    player.card = 'red';
    match.onCard(player, 'red', why);
    player.team.players.splice(player.team.players.indexOf(player), 1);
  }
}
