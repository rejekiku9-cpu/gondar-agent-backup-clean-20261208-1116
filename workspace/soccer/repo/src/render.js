// render.js — canvas renderer: camera, entities (all drawn, no image files), effects
// SPDX-License-Identifier: MIT
import { PITCH, clamp, lerp } from './engine.js';
import { drawPitch, drawGoal } from './pitch.js';
import { GOALS } from './engine.js';

const VIEW_W = 960, VIEW_H = 600;
const SCALE = VIEW_W / 1150;   // shows a bit more than pitch height fully

export class Renderer {
  constructor(canvas, match) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.match = match;
    canvas.width = VIEW_W; canvas.height = VIEW_H;
    this.cam = { x: PITCH.CX, y: PITCH.CY };
  }

  frame() {
    const ctx = this.ctx, m = this.match;
    // camera follows ball, clamped to world
    const b = m.ball;
    const targetX = clamp(b.x, VIEW_W / SCALE / 2 - 45, PITCH.W - VIEW_W / SCALE / 2 + 45);
    const targetY = PITCH.CY;
    this.cam.x = lerp(this.cam.x, targetX, 0.08);
    this.cam.y = targetY;

    ctx.fillStyle = '#0b3d17';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    const sh = m.shake.offset();
    ctx.translate(VIEW_W / 2 + sh.x, VIEW_H / 2 + sh.y);
    ctx.scale(SCALE, SCALE);
    ctx.translate(-this.cam.x, -this.cam.y);

    drawPitch(ctx, this.cam);
    this.drawTrail(ctx, b);
    // entities sorted by y for pseudo-depth
    const ents = [
      ...m.allPlayers().map(p => ({ kind: 'player', p, y: p.y })),
      { kind: 'ref', p: m.ref, y: m.ref.y },
      ...m.lines.lm.map(l => ({ kind: 'lm', p: l, y: l.y })),
    ].sort((a, z) => a.y - z.y);
    for (const e of ents) {
      if (e.kind === 'player') this.drawPlayer(ctx, e.p);
      else if (e.kind === 'ref') this.drawReferee(ctx, e.p);
      else this.drawLinesman(ctx, e.p);
    }
    if (m.ball.frozen && m.state === 'restart') this.drawRestartMarker(ctx, m);
    this.drawBall(ctx, b);
    m.fx.draw(ctx);
    ctx.restore();

    // HUD & screens
    m.ui?.drawHUD(ctx, m, VIEW_W, VIEW_H);
    if (m.state === 'kickoff') this.howToPlay(ctx, m, VIEW_W, VIEW_H);
    if (m.state === 'halftime') m.ui?.halfTime(ctx, VIEW_W, VIEW_H, m);
    if (m.state === 'fulltime') m.ui?.fullTime(ctx, VIEW_W, VIEW_H, m);
    if (m.state === 'goal') {
      // celebration flash
      const a = Math.max(0, 1 - m.stateT / 0.55);
      ctx.save();
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
      this.goalBanner(ctx, m);
    }
  }

  drawTrail(ctx, b) {
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      ctx.globalAlpha = (i / b.trail.length) * 0.5;
      ctx.fillStyle = t.fire ? '#ff7b1c' : '#ffffff';
      const s = 3 + i * 0.35;
      ctx.fillRect(t.x - s / 2, t.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  drawBall(ctx, b) {
    const y = b.y - b.height * 0.5;
    if (b.fire > 0 || b.meteor) {
      ctx.fillStyle = 'rgba(255,120,20,0.5)';
      ctx.beginPath(); ctx.arc(b.x, y, 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x, y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(b.x + 1.5, y - 1.5, 2, 0, Math.PI * 2); ctx.fill();
  }

  drawPlayer(ctx, p) {
    const shirt = p.role === 'GK' ? p.team.def.gk : p.team.def.shirt;
    const trim = p.team.def.shirt2;
    ctx.save();
    ctx.translate(p.x, p.y);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 6, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    // hop lift
    if (p.hop > 0) ctx.translate(0, -6);
    if (p.stunned > 0) ctx.rotate(0.6);
    // legs (shorts colour)
    ctx.fillStyle = p.team.def.shorts;
    ctx.fillRect(-5, 2, 4, 6); ctx.fillRect(1, 2, 4, 6);
    // torso
    ctx.fillStyle = shirt;
    ctx.fillRect(-7, -8, 14, 11);
    ctx.fillStyle = trim; ctx.fillRect(-7, -8, 14, 2);
    // head
    ctx.fillStyle = '#f0c08c';
    ctx.beginPath(); ctx.arc(0, -12, 4.5, 0, Math.PI * 2); ctx.fill();
    // headband (team identity)
    ctx.fillStyle = trim; ctx.fillRect(-4.5, -14.5, 9, 2);
    // direction nub
    ctx.strokeStyle = trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(Math.cos(p.dir) * 9, Math.sin(p.dir) * 9 - 2); ctx.stroke();
    // slide dust
    if (p.slideT > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-Math.cos(p.slideDir) * 10 - 2, 4, 6, 2);
    }
    // card marker
    if (p.card === 'red') { ctx.fillStyle = '#e53935'; ctx.fillRect(6, -20, 6, 8); }
    else if (p.yellows > 0) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(6, -20, 6, 8); }
    ctx.restore();
  }

  drawReferee(ctx, r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 6, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';                      // all-black kit
    ctx.fillRect(-7, -8, 14, 11);                // torso
    ctx.fillRect(-5, 3, 4, 5); ctx.fillRect(1, 3, 4, 5);
    ctx.fillStyle = '#f0c08c';
    ctx.beginPath(); ctx.arc(0, -12, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(-4.5, -14.5, 9, 2);   // black cap
    ctx.fillStyle = '#ffd23f';                   // handcuffs on the belt
    ctx.fillRect(-3, 0, 2, 2); ctx.fillRect(1, 0, 2, 2);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(-1, 1, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  drawLinesman(ctx, lm) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.fillStyle = '#111'; ctx.fillRect(-6, -8, 12, 10);
    ctx.fillStyle = '#f0c08c';
    ctx.beginPath(); ctx.arc(0, -12, 4, 0, Math.PI * 2); ctx.fill();
    // flag
    const up = lm.flagUp > 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(12, up ? -16 : -2); ctx.stroke();
    ctx.fillStyle = up ? '#ff5252' : '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(12, up ? -16 : -2);
    ctx.lineTo(19, up ? -13 : 1); ctx.lineTo(12, up ? -9 : 4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawRestartMarker(ctx, m) {
    const r = m.restartInfo; if (!r) return;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(r.x, r.y, 16 + Math.sin(m.stateT * 6) * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace';
    const labels = { throwin: 'THROW-IN', goalkick: 'GOAL KICK', corner: 'CORNER', freekick: 'FREE KICK', penalty: 'PENALTY!' };
    ctx.fillText(labels[r.type] || '', r.x - 30, r.y - 26);
  }

  howToPlay(ctx, m, W, H) {
    const a = Math.max(0, 1 - m.stateT / 1.1);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * (1 - a);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(20, H - 30, W - 40, 22);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('HOW TO PLAY: Arrows/WASD move · X pass · Z shoot (hold) · C sprint · Space tackle · 1-4 arts · Q meteor · P pause', W / 2, H - 19);
    ctx.restore();
  }

  goalBanner(ctx, m) {
    const t = clamp(m.stateT / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, VIEW_H / 2 - 60, VIEW_W, 110);
    ctx.fillStyle = '#ffe066'; ctx.textAlign = 'center';
    ctx.font = 'bold 52px monospace';
    ctx.fillText('GOOOAL!', VIEW_W / 2, VIEW_H / 2);
    ctx.font = 'bold 18px monospace'; ctx.fillStyle = '#fff';
    ctx.fillText(`${m.teams[0].def.short} ${m.score[0]}  -  ${m.score[1]} ${m.teams[1].def.short}`, VIEW_W / 2, VIEW_H / 2 + 32);
    ctx.restore();
  }
}
