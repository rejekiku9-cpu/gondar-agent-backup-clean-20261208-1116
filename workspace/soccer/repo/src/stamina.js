// stamina.js — per-player stamina: drain on sprint, regen, speed factor
// SPDX-License-Identifier: MIT

export function initStamina(p) {
  p.stamina = 100;
  p.sprinting = false;
}

// call each update: sprinting drains fast, walking/jogging slowly regens
export function updateStamina(p, dt, sprinting) {
  p.sprinting = sprinting;
  if (sprinting) p.stamina = Math.max(0, p.stamina - 9 * dt);
  else p.stamina = Math.min(100, p.stamina + (p.role === 'GK' ? 6 : 3.5) * dt);
}

export function staminaFactor(p) {
  // 0.55x at empty tank, 1x fresh; sharp drop under 20
  const s = p.stamina;
  if (s > 40) return 1;
  if (s > 20) return 0.8 + 0.2 * (s - 20) / 20;
  return 0.55 + 0.25 * s / 20;
}

export function canSprint(p) { return p.stamina > 5; }
