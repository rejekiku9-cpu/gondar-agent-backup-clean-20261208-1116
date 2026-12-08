// specialMoves.js — qi meter + the five Shaolin arts
// SPDX-License-Identifier: MIT
import { dist, angTo, rnd, PITCH, GOALS } from './engine.js';

export const MOVES = [
  { id: 'fire',    key: '1', name: 'FIRE SHOT',    cost: 40, cd: 9,  desc: 'Blazing shot, pierces any keeper' },
  { id: 'panther', key: '2', name: 'IRON PANTHER', cost: 30, cd: 11, desc: 'Steal aura, huge radius' },
  { id: 'hop',     key: '3', name: 'KUNG-FU HOP',  cost: 20, cd: 7,  desc: 'Leap over slide tackles' },
  { id: 'taichi',  key: '4', name: 'TAI-CHI CURVE',cost: 35, cd: 13, desc: 'Next shot bends like water' },
  { id: 'meteor',  key: 'Q', name: 'METEOR STRIKE',cost: 100, cd: 0, once: true, desc: 'Team ult — once per match' },
];

export class Qi {
  constructor() { this.meter = [0, 0]; this.meteorUsed = [false, false]; }
  add(team, amt) { this.meter[team] = Math.min(100, this.meter[team] + amt); }
  can(team, mv) {
    if (mv.once && this.meteorUsed[team]) return false;
    return this.meter[team] >= mv.cost;
  }
  spend(team, mv) {
    if (!this.can(team, mv)) return false;
    this.meter[team] -= mv.cost;
    if (mv.once) this.meteorUsed[team] = true;
    return true;
  }
}

// Attempt a special move for `player`. Returns true if it fired.
export function tryMove(match, player, id) {
  const mv = MOVES.find(m => m.id === id);
  if (!mv) return false;
  const t = player.team;
  if (id === 'meteor' && !(match.ball.owner && match.ball.owner.team === t)) return false;
  if (player.cd && player.cd[id] > 0) return false;
  if (!match.qi.spend(t.idx, mv)) return false;
  player.cd = player.cd || {};
  player.cd[id] = mv.cd;

  switch (id) {
    case 'fire': {
      match.pendingShotMod[player.team.idx].fire = true;
      match.say(`${player.name}: FIRE SHOT ready!`, '#ff8c42');
      match.fx.spawn(player.x, player.y, { n: 14, col: '#ff7b1c', spMax: 120 });
      break;
    }
    case 'panther': {
      // IRON PANTHER: steal from every opponent in a 90-unit aura
      let stolen = 0;
      for (const opp of match.teams[1 - t.idx].players) {
        if (opp.sentOff || opp.role === 'GK') continue;
        if (dist(opp.x, opp.y, player.x, player.y) < 90) {
          if (match.ball.owner === opp) { match.ball.owner = player; stolen += 2; }
          opp.stunned = Math.max(opp.stunned || 0, 0.9);
          match.fx.spawn(opp.x, opp.y, { n: 8, col: '#c9c9ff' });
          stolen++;
        }
      }
      if (stolen) match.qi.add(t.idx, 5 * stolen);
      match.shake.add(4);
      match.say(`${player.name} unleashes IRON PANTHER!`, '#9fb6ff');
      break;
    }
    case 'hop': {
      player.hop = 0.6;
      match.say(`${player.name} — KUNG-FU HOP!`, '#ffe066');
      match.fx.spawn(player.x, player.y, { n: 10, col: '#ffe066', vy: -60, grav: 120 });
      break;
    }
    case 'taichi': {
      match.pendingShotMod[player.team.idx].taichi = true;
      match.say(`${player.name}: TAI-CHI CURVE — water becomes a blade`, '#7fe3ff');
      break;
    }
    case 'meteor': {
      const b = match.ball;
      if (b.owner && b.owner.team === t) {
        const g = t.idx === 0 ? GOALS.right : GOALS.left;
        const a = angTo(b.x, b.y, g.x, (g.y1 + g.y2) / 2 + rnd(-30, 30));
        b.kick(Math.cos(a) * 900, Math.sin(a) * 900, {
          vz: 20, kicker: b.owner, meteor: true, fire: 2.5,
        });
        match.shake.add(10);
        match.sound?.boom();
        match.say(`METEOR STRIKE!!! ${b.owner.name} calls down the heavens!`, '#ff4444');
      } else {
        match.qi.add(t.idx, 100); // refund if no possession
        return false;
      }
      break;
    }
  }
  return true;
}

// Apply pending shot modifiers when a shot is released. Returns kick opts.
export function applyShotMods(match, player, opts) {
  const mod = match.pendingShotMod[player.team.idx];
  if (mod.fire) { opts.fire = 3; mod.fire = false; match.fx.spawn(player.x, player.y, { n: 20, col: '#ff7b1c', dir: opts.dir, spread: 0.5 }); }
  if (mod.taichi) { opts.curve = player.team.idx === 0 ? 2.6 : -2.6; mod.taichi = false; }
  return opts;
}

export function updateCooldowns(match, dt) {
  for (const t of match.teams) for (const p of t.players) {
    if (!p.cd) continue;
    for (const k in p.cd) if (p.cd[k] > 0) p.cd[k] = Math.max(0, p.cd[k] - dt);
  }
}
