// ui.js — HUD: scoreboard, clock, stamina, qi meter, move icons, commentary,
//          pause menu, halftime & fulltime screens
// SPDX-License-Identifier: MIT
import { clamp } from './engine.js';
import { MOVES } from './specialMoves.js';

export class UI {
  constructor() {
    this.comments = [];          // {text, col, t}
    this.pauseOpen = false;
    this.selected = 0;
  }
  say(text, col = '#fff') {
    this.comments.unshift({ text, col, t: 3.4 });
    if (this.comments.length > 3) this.comments.pop();
  }
  update(dt) {
    for (const c of this.comments) c.t -= dt;
    while (this.comments.length && this.comments[this.comments.length - 1].t <= 0) this.comments.pop();
  }
  drawCommentary(ctx, W, H) {
    ctx.save();
    ctx.textAlign = 'center'; ctx.font = 'bold 14px monospace';
    this.comments.forEach((c, i) => {
      ctx.globalAlpha = clamp(c.t / 0.6, 0, 1) * (1 - i * 0.28);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(W / 2 - 320, H - 96 + i * 20, 640, 18);
      ctx.fillStyle = c.col;
      ctx.fillText(c.text, W / 2, H - 83 + i * 20);
    });
    ctx.restore();
  }

  drawHUD(ctx, m, W, H) {
    ctx.save();
    // scoreboard
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(10, 10, 240, 34);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(10, 10, 240, 34);
    ctx.font = 'bold 16px monospace'; ctx.textBaseline = 'middle';
    ctx.fillStyle = m.teams[0].def.shirt; ctx.fillText(m.teams[0].def.short, 18, 28);
    ctx.fillStyle = '#fff'; ctx.fillText(`${m.score[0]} - ${m.score[1]}`, 100, 28);
    ctx.fillStyle = m.teams[1].def.shirt; ctx.fillText(m.teams[1].def.short, 160, 28);
    // clock (90 min compressed into ~4 real minutes per full match)
    const shown = this.clockText(m);
    ctx.fillStyle = '#ffe066'; ctx.fillText(shown, 205, 28);
    if (m.addedTime > 0 && m.state !== 'fulltime') {
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#ff8c42';
      ctx.fillText(`+${Math.ceil(m.addedTime)}'`, 205, 44);
    }
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#aaa';
    ctx.fillText(m.half === 1 ? '1ST HALF' : '2ND HALF', 100, 44);

    // active player stamina bar
    const ap = m.humanActive;
    if (ap) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(10, H - 64, 170, 14);
      ctx.fillStyle = ap.stamina > 40 ? '#4be04b' : ap.stamina > 20 ? '#ffd23f' : '#ff5252';
      ctx.fillRect(12, H - 62, 166 * clamp(ap.stamina / 100, 0, 1), 10);
      ctx.fillStyle = '#fff'; ctx.font = '10px monospace';
      ctx.fillText(ap.name.split('"')[0].trim() + '  STA', 14, H - 53);
    }

    // qi / jurus meter + move icons
    const qi = m.qi.meter[0];
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(10, H - 42, 220, 14);
    const grad = ctx.createLinearGradient(10, 0, 230, 0);
    grad.addColorStop(0, '#7b2ff7'); grad.addColorStop(1, '#f107a3');
    ctx.fillStyle = grad; ctx.fillRect(12, H - 40, 216 * clamp(qi / 100, 0, 1), 10);
    ctx.fillStyle = '#fff'; ctx.font = '10px monospace';
    ctx.fillText(`QI ${Math.floor(qi)}`, 14, H - 31);

    MOVES.forEach((mv, i) => {
      const x = 240 + i * 86, y = H - 42;
      const ready = m.qi.can(0, mv) && !(m.pendingShotMod[0].fire && mv.id === 'fire');
      const active = (mv.id === 'fire' && m.pendingShotMod[0].fire) || (mv.id === 'taichi' && m.pendingShotMod[0].taichi);
      ctx.fillStyle = active ? '#ff7b1c' : ready ? 'rgba(30,30,60,0.8)' : 'rgba(10,10,20,0.6)';
      ctx.fillRect(x, y, 80, 26);
      ctx.strokeStyle = ready || active ? '#ffe066' : '#555'; ctx.strokeRect(x, y, 80, 26);
      ctx.fillStyle = ready || active ? '#fff' : '#888'; ctx.font = 'bold 9px monospace';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`${mv.key} ${mv.name}`, x + 5, y + 16);
    });

    this.drawCommentary(ctx, W, H);
    if (m.paused) this.pauseMenu(ctx, W, H);
    ctx.restore();
  }

  clockText(m) {
    const total = m.clock; // minutes, fractional
    const mm = Math.floor(total), ss = Math.floor((total - mm) * 60);
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  pauseMenu(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2 - 40);
    ctx.font = '14px monospace';
    ctx.fillText('P / ESC resume  ·  X pass  Z shoot(hold)  C sprint  SPACE tackle', W / 2, H / 2);
    ctx.fillText('1 FIRE SHOT · 2 IRON PANTHER · 3 KUNG-FU HOP · 4 TAI-CHI CURVE · Q METEOR', W / 2, H / 2 + 24);
  }

  halfTime(ctx, W, H, m) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 34px monospace';
    ctx.fillText('HALF TIME', W / 2, H / 2 - 30);
    ctx.font = 'bold 24px monospace'; ctx.fillStyle = '#ffe066';
    ctx.fillText(`${m.teams[0].def.short} ${m.score[0]} - ${m.score[1]} ${m.teams[1].def.short}`, W / 2, H / 2 + 10);
  }

  fullTime(ctx, W, H, m) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = 'bold 40px monospace';
    ctx.fillText('FULL TIME', W / 2, H / 2 - 90);
    const res = m.score[0] === m.score[1] ? 'A DRAW — HONOUR IS EVEN' :
      (m.score[0] > m.score[1] ? m.teams[0].def.name + ' WIN!' : m.teams[1].def.name + ' WIN!');
    ctx.font = 'bold 30px monospace'; ctx.fillStyle = '#ffe066';
    ctx.fillText(`${m.teams[0].def.short} ${m.score[0]} - ${m.score[1]} ${m.teams[1].def.short}`, W / 2, H / 2 - 40);
    ctx.fillText(res, W / 2, H / 2);
    ctx.font = '13px monospace'; ctx.fillStyle = '#ccc';
    ctx.fillText(`Shots: ${m.stats.shots[0]} - ${m.stats.shots[1]}   Cards: ${m.stats.cards[0]} - ${m.stats.cards[1]}   Possession: ${m.possessionPct()}%`, W / 2, H / 2 + 44);
    ctx.fillText('MAY YOUR QI FLOW UNTIL NEXT DERBY', W / 2, H / 2 + 74);
    ctx.fillStyle = '#fff';
    ctx.fillText('PRESS ENTER FOR REMATCH', W / 2, H / 2 + 110);
  }
}
