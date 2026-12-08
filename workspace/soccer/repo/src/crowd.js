// crowd.js — crowd excitement model: louder near goal, spikes on big events
// SPDX-License-Identifier: MIT
import { PITCH, GOALS, dist, clamp } from './engine.js';

export class Crowd {
  constructor() { this.level = 0.3; this.decay = 0; }
  update(dt, match) {
    const b = match.ball;
    // base murmur rises as play nears either goal
    const dLeft = dist(b.x, b.y, 0, 340);
    const dRight = dist(b.x, b.y, PITCH.W, 340);
    const near = clamp(1 - Math.min(dLeft, dRight) / 500, 0, 1);
    let target = 0.3 + near * 0.45 + this.decay;
    if (b.fire > 0 || b.meteor) target += 0.2;
    this.level += (clamp(target, 0, 1.4) - this.level) * Math.min(1, 2.5 * dt);
    this.decay = Math.max(0, this.decay - 0.25 * dt);
  }
  cheer(big = 1) { this.decay = Math.min(1.5, this.decay + big); }
}
