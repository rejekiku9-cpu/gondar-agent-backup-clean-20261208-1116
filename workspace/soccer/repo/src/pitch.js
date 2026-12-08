// pitch.js — canvas-drawn pitch: grass stripes, all markings, goals with nets
// SPDX-License-Identifier: MIT
import { PITCH, GOALS } from './engine.js';

export { PITCH, GOALS };

const WORLD = { x0: -90, y0: -70, x1: PITCH.W + 90, y1: PITCH.H + 70 };

export function drawPitch(ctx) {
  // surrounding apron
  ctx.fillStyle = '#124a1e';
  ctx.fillRect(WORLD.x0, WORLD.y0, WORLD.x1 - WORLD.x0, WORLD.y1 - WORLD.y0);

  // mowing stripes (procedural)
  const stripe = PITCH.W / 14;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#1e7a32' : '#23903c';
    ctx.fillRect(i * stripe, 0, stripe, PITCH.H);
  }

  // markings
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, PITCH.W, PITCH.H);

  // halfway line + center circle + spot
  ctx.beginPath(); ctx.moveTo(PITCH.CX, 0); ctx.lineTo(PITCH.CX, PITCH.H); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.CX, PITCH.CY, 91.5, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.CX, PITCH.CY, 3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();

  for (const side of [0, 1]) {
    const sgn = side === 0 ? 1 : -1;             // 1 = extends right from x=0
    const gl = side === 0 ? 0 : PITCH.W;
    // penalty box
    ctx.strokeRect(side === 0 ? 0 : PITCH.W - PITCH.BOX_D, 340 - PITCH.BOX_W / 2, PITCH.BOX_D, PITCH.BOX_W);
    // goal box
    ctx.strokeRect(side === 0 ? 0 : PITCH.W - PITCH.GB_D, 340 - PITCH.GB_W / 2, PITCH.GB_D, PITCH.GB_W);
    // penalty spot
    const px = gl + sgn * PITCH.PEN_X;
    ctx.beginPath(); ctx.arc(px, 340, 3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    // penalty arc (D) — the part outside the box
    const a = Math.acos((PITCH.BOX_D - PITCH.PEN_X) / PITCH.ARC_R);
    ctx.beginPath();
    if (side === 0) ctx.arc(px, 340, PITCH.ARC_R, Math.PI - a, Math.PI + a);
    else ctx.arc(px, 340, PITCH.ARC_R, -a, a);
    ctx.stroke();
    // corner arcs
    for (const cy of [0, PITCH.H]) {
      ctx.beginPath();
      const sx = side === 0 ? 0 : PITCH.W;
      ctx.arc(sx, cy, PITCH.CORNER_R, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawGoal(ctx, GOALS[side === 0 ? 'left' : 'right']);
  }
}

export function drawGoal(ctx, g) {
  const dir = g.x === 0 ? -1 : 1; // net extends off-pitch
  // frame
  ctx.save();
  ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 4;
  ctx.strokeRect(g.x, g.y1, dir * PITCH.GOAL_D, g.y2 - g.y1);
  // net grid
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  const x0 = Math.min(g.x, g.x + dir * PITCH.GOAL_D);
  for (let x = x0; x <= x0 + PITCH.GOAL_D; x += 7) {
    ctx.beginPath(); ctx.moveTo(x, g.y1); ctx.lineTo(x, g.y2); ctx.stroke();
  }
  for (let y = g.y1; y <= g.y2; y += 7) {
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + PITCH.GOAL_D, y); ctx.stroke();
  }
  // posts (thicker white)
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(g.x, g.y1); ctx.lineTo(g.x + dir * PITCH.GOAL_D, g.y1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(g.x, g.y2); ctx.lineTo(g.x + dir * PITCH.GOAL_D, g.y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(g.x + dir * PITCH.GOAL_D, g.y1); ctx.lineTo(g.x + dir * PITCH.GOAL_D, g.y2); ctx.stroke();
  ctx.restore();
}
