// engine.js — math helpers, particles, screen shake, fixed-step loop
// SPDX-License-Identifier: MIT
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const rndi = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const angTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

// World pitch dimensions (10 units = 1 meter, pitch 105x68 m)
export const PITCH = {
  W: 1050, H: 680, CX: 525, CY: 340,
  GOAL_W: 140, GOAL_D: 42,           // goal mouth 270..410
  BOX_D: 165, BOX_W: 402,            // penalty box
  GB_D: 55, GB_W: 186,               // goal (six-yard) box
  PEN_X: 110, ARC_R: 91.5, CORNER_R: 10,
};

export const GOALS = {
  left:  { x: 0,    y1: 340 - PITCH.GOAL_W / 2, y2: 340 + PITCH.GOAL_W / 2, teamDefends: 0 },
  right: { x: 1050, y1: 340 - PITCH.GOAL_W / 2, y2: 340 + PITCH.GOAL_W / 2, teamDefends: 1 },
};

export function inPenaltyBox(x, y, side) {
  // side: 0 = left box (defended by team 1), 1 = right box (defended by team 0)
  if (side === 0) return x < PITCH.BOX_D && y > 340 - PITCH.BOX_W / 2 && y < 340 + PITCH.BOX_W / 2;
  return x > PITCH.W - PITCH.BOX_D && y > 340 - PITCH.BOX_W / 2 && y < 340 + PITCH.BOX_W / 2;
}

export class Particles {
  constructor() { this.list = []; }
  spawn(x, y, o = {}) {
    const n = o.n || 10;
    for (let i = 0; i < n; i++) {
      const a = o.dir !== undefined ? o.dir + rnd(-(o.spread ?? 1), o.spread ?? 1) : rnd(0, TAU);
      const s = rnd(o.spMin ?? 40, o.spMax ?? 170);
      this.list.push({
        x, y, vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s + (o.vy || 0),
        life: rnd(o.lifeMin ?? 0.3, o.lifeMax ?? 0.8), t: 0,
        size: rnd(o.szMin ?? 2, o.szMax ?? 5), col: o.col || '#fff', grav: o.grav ?? 0,
        shape: o.shape || 'rect',
      });
    }
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.t += dt;
      if (p.t >= p.life) { this.list.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      p.vx *= (1 - 1.5 * dt); p.vy *= (1 - 1.5 * dt);
    }
  }
  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.col;
      if (p.shape === 'card') { ctx.fillRect(p.x - 6, p.y - 8, 12, 16); }
      else ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

export class Shake {
  constructor() { this.t = 0; this.power = 0; }
  add(p) { this.power = Math.max(this.power, p * 1.6); this.t = 0.5; }
  update(dt) { if (this.t > 0) { this.t -= dt; if (this.t <= 0) { this.t = 0; this.power = 0; } } }
  offset() {
    const decay = this.t > 0 ? Math.sqrt(this.t / 0.5) : 0;
    const p = this.power * decay;
    return { x: rnd(-p, p), y: rnd(-p, p) };
  }
}

export class Loop {
  constructor(update, render, step = 1 / 60) {
    this.updateFn = update; this.renderFn = render; this.step = step;
    this.acc = 0; this.last = 0; this.running = false;
    this._frame = this._frame.bind(this);
  }
  start() { this.running = true; this.last = performance.now(); requestAnimationFrame(this._frame); }
  stop() { this.running = false; }
  _frame(now) {
    if (!this.running) return;
    this.acc += Math.min(0.25, (now - this.last) / 1000); this.last = now;
    while (this.acc >= this.step) { this.updateFn(this.step); this.acc -= this.step; }
    this.renderFn();
    requestAnimationFrame(this._frame);
  }
}
