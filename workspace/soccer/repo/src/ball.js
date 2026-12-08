// ball.js — ball physics: friction, Magnus curve/spin, height, trail, possession
// SPDX-License-Identifier: MIT
import { PITCH, GOALS, dist } from './engine.js';

const CONTROL_R = 13;      // radius to take possession
const FRICTION = 0.9;      // rolling friction per second (exp decay factor)

export class Ball {
  constructor() {
    this.trail = [];
    this.reset(PITCH.CX, PITCH.CY);
  }
  reset(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.height = 0; this.vz = 0;
    this.spin = 0; this.curve = 0;   // sideways Magnus accel
    this.fire = 0;                   // FIRE SHOT timer
    this.meteor = false;
    this.owner = null;
    this.lastKicker = null;
    this.passTarget = null;
    this.offsidePending = null;      // receiver flagged for offside
    this.trail.length = 0;
    this.frozen = false;             // held for restarts
  }
  get speed() { return Math.hypot(this.vx, this.vy); }

  kick(vx, vy, o = {}) {
    this.owner = null;
    this.vx = vx; this.vy = vy;
    this.vz = o.vz || 0; this.height = o.height || 0.1;
    this.spin = o.spin || 0; this.curve = o.curve || 0;
    this.fire = o.fire || 0;
    this.meteor = !!o.meteor;
    this.lastKicker = o.kicker || null;
    this.passTarget = o.passTarget || null;
    this.isPass = !!o.isPass;
    this.kickPower = Math.hypot(vx, vy);
  }

  update(dt, match) {
    if (this.frozen) return;
    // owned ball rides at the owner's feet
    if (this.owner) {
      const o = this.owner;
      this.x = o.x + Math.cos(o.dir) * 11;
      this.y = o.y + Math.sin(o.dir) * 11;
      this.vx = o.vx; this.vy = o.vy;
      this.height = 0; this.vz = 0; this.spin = 0; this.curve = 0;
      if (this.fire > 0) this.fire -= dt;
      return;
    }

    // free ball physics
    if (this.fire > 0) this.fire -= dt;
    if (this.curve !== 0) {
      const a = Math.atan2(this.vy, this.vx) + this.curve * dt;
      const s = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(a) * s; this.vy = Math.sin(a) * s;
      this.curve *= (1 - 0.8 * dt);
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // vertical (lofted shots)
    if (this.height > 0 || this.vz > 0) {
      this.height += this.vz * dt;
      this.vz -= 320 * dt;
      if (this.height <= 0) { this.height = 0; this.vz = this.vz < -60 ? -this.vz * 0.45 : 0; }
    }
    // friction
    const f = this.fire > 0 ? 0.985 : (this.height > 1 ? 0.995 : 1 - FRICTION * dt);
    this.vx *= f; this.vy *= f;
    if (this.speed < 6 && this.height <= 0) { this.vx = 0; this.vy = 0; }

    // trail when fast
    if (this.speed > 220 || this.fire > 0) {
      this.trail.push({ x: this.x, y: this.y, fire: this.fire > 0 });
      if (this.trail.length > 14) this.trail.shift();
    } else if (this.trail.length) this.trail.shift();
  }

  // Which goal (if any) has the ball fully crossed
  goalScored() {
    for (const key of ['left', 'right']) {
      const g = GOALS[key];
      if (this.height < 45 &&
          ((key === 'left' && this.x < -2) || (key === 'right' && this.x > PITCH.W + 2)) &&
          this.y > g.y1 && this.y < g.y2) return key;
    }
    return null;
  }

  // Nearest eligible taker gains possession
  tryPossession(players, dt, match = null) {
    if (this.fire > 0 || this.height > 25 || this.frozen) return;
    let best = null, bd = CONTROL_R;
    for (const p of players) {
      if (p.sentOff || p.stunned > 0) continue;
      const d = dist(p.x, p.y, this.x, this.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) {
      this.owner = best;
      best.hasBallT = 0;
      if (this.offsidePending && this.offsidePending === best && match) {
        match._flagOffside(best);
      }
      this.offsidePending = null;
      this.passTarget = null;
    }
  }
}
