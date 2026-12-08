// input.js — keyboard controls; also accepts a virtual state for tests/AI
// SPDX-License-Identifier: MIT
export const KEYMAP = {
  move: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'],
  pass: ['KeyX'], shoot: ['KeyZ'], sprint: ['KeyC', 'ShiftLeft'],
  tackle: ['Space'], moves: { Digit1: 'fire', Digit2: 'panther', Digit3: 'hop', Digit4: 'taichi' },
  ult: ['KeyQ'], pause: ['KeyP', 'Escape'], confirm: ['Enter'],
};

export class Input {
  constructor(target = window) {
    this.keys = new Set();
    this.virtual = {};           // {dx,dy,pass,shoot,sprint,tackle,move,ult,confirm}
    this.shootHeldT = 0;
    this._downEvents = [];
    this._kd = (e) => {
      if (KEYMAP.move.includes(e.code) || e.code === 'Space') e.preventDefault?.();
      if (!this.keys.has(e.code)) this._downEvents.push(e.code);
      this.keys.add(e.code);
      this.resume?.();
    };
    this._ku = (e) => this.keys.delete(e.code);
    target.addEventListener?.('keydown', this._kd);
    target.addEventListener?.('keyup', this._ku);
  }
  setVirtual(v) { this.virtual = v || {}; }
  consumeDowns() { const d = this._downEvents; this._downEvents = []; return d; }

  axis() {
    let dx = this.virtual.dx || 0, dy = this.virtual.dy || 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;
    const m = Math.hypot(dx, dy);
    return m > 1 ? { dx: dx / m, dy: dy / m } : { dx, dy };
  }
  held(kind) {
    if (this.virtual[kind]) return true;
    const codes = { pass: KEYMAP.pass, shoot: KEYMAP.shoot, sprint: KEYMAP.sprint, tackle: KEYMAP.tackle, ult: KEYMAP.ult, pause: KEYMAP.pause, confirm: KEYMAP.confirm }[kind];
    return codes ? codes.some(c => this.keys.has(c)) : false;
  }
  update(dt) {
    if (this.held('shoot')) this.shootHeldT = Math.min(1, this.shootHeldT + dt / 0.9);
    else this.shootHeldT = 0;
  }
}
