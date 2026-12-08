// ai.js — team AI: chase/press/support/keeper dive; drives the active player when autoPlay
// SPDX-License-Identifier: MIT
import { PITCH, GOALS, dist, angTo, clamp, rnd } from './engine.js';
import { checkOffsideOnPass } from './linesman.js';

// Returns a virtual input object for a player (used by autoPlay and CPU team).
export function aiInput(match, p, dt) {
  const v = { dx: 0, dy: 0 };
  const b = match.ball;
  const t = p.team, oppGoal = t.idx === 0 ? GOALS.right : GOALS.left;

  if (p.role === 'GK') return gkAI(match, p);

  // owner behaviour
  if (b.owner === p) return ownerAI(match, p);
  if (b.owner && b.owner.team === t) return supportAI(match, p);
  if (b.owner && b.owner.team !== t) return defendAI(match, p);

  // loose ball: nearest player chases, others drift to formation
  const chaser = match.nearestToBall(t.idx, true);
  if (p === chaser) {
    const a = angTo(p.x, p.y, b.x + b.vx * 0.15, b.y + b.vy * 0.15);
    v.dx = Math.cos(a); v.dy = Math.sin(a); v.sprint = dist(p.x, p.y, b.x, b.y) > 120;
  } else return formationAI(match, p);
  return v;
}

function formationAI(match, p) {
  const [fx, fy] = match.formationTarget(p);
  const d = dist(p.x, p.y, fx, fy);
  if (d < 18) return { dx: 0, dy: 0 };
  const a = angTo(p.x, p.y, fx, fy);
  return { dx: Math.cos(a), dy: Math.sin(a) };
}

function supportAI(match, p) {
  // find open space ahead of the ball, stay onside
  const b = match.ball, t = p.team;
  const [fx, fy] = match.formationTarget(p);
  const pushX = t.idx === 0 ? 90 : -90;
  let tx = clamp(fx + pushX, 20, PITCH.W - 20);
  // stay onside: behind second-last defender
  const def = match.teams[1 - t.idx].players.map(q => q.x).sort((a, z) => (t.idx === 0 ? z - a : a - z));
  const line = def[1] ?? def[0] ?? PITCH.W;
  if (t.idx === 0) tx = Math.min(tx, line - 8, b.x + 200);
  else tx = Math.max(tx, line + 8, b.x - 200);
  const ty = fy * 0.55 + b.y * 0.45 + (p.idx % 2 ? 70 : -70);
  const d = dist(p.x, p.y, tx, ty);
  if (d < 25) return { dx: 0, dy: 0 };
  const a = angTo(p.x, p.y, tx, ty);
  return { dx: Math.cos(a), dy: Math.sin(a) };
}

function defendAI(match, p) {
  const b = match.ball, owner = b.owner;
  const chaser = match.nearestToBall(p.team.idx, true);
  const goal = p.team.idx === 0 ? GOALS.left : GOALS.right;

  if (p === chaser && owner && owner.role !== 'GK') {
    const a = angTo(p.x, p.y, owner.x, owner.y);
    const d = dist(p.x, p.y, owner.x, owner.y);
    const v = { dx: Math.cos(a), dy: Math.sin(a), sprint: d > 60 };
    // slide tackle when close (with cooldown) — feeds referee/foul logic
    const slideP = (p.team.idx === 1 && match.half === 2) ? 0.12 : (p.team.idx === 1 ? 0.08 : 0.06);
    if (d < 34 && p.slideT <= 0 && p.slideCd <= 0 && Math.random() < slideP) {
      v.tackle = true; v.dx = Math.cos(a); v.dy = Math.sin(a);
    }
    return v;
  }
  // goal-side positioning between ball and own goal
  const [fx, fy] = match.formationTarget(p);
  const tx = (fx + goal.x) / 2 + (b.x - fx) * 0.3;
  const ty = fy * 0.5 + b.y * 0.5;
  const d = dist(p.x, p.y, tx, ty);
  if (d < 20) return { dx: 0, dy: 0 };
  const a = angTo(p.x, p.y, tx, ty);
  return { dx: Math.cos(a), dy: Math.sin(a) };
}

function ownerAI(match, p) {
  const b = match.ball, t = p.team;
  const oppGoal = t.idx === 0 ? GOALS.right : GOALS.left;
  const gx = oppGoal.x, gy = 340;
  const dGoal = dist(p.x, p.y, gx, gy);
  const a = angTo(p.x, p.y, gx, gy);
  const pressured = match.nearestOpp(p).d < 45;
  const isCPU = t.idx === 1;
  const halfBoost = isCPU && match.half === 2;

  // shoot when close
  if (dGoal < (isCPU ? 280 : 250) && Math.random() < (halfBoost ? 0.09 : (isCPU ? 0.065 : 0.05))) {
    return { shoot: true, shootPower: rnd(0.6, 0.95), dx: Math.cos(a), dy: Math.sin(a) };
  }
  // special: fire shot near box sometimes
  if (dGoal < 300 && match.qi.can(t.idx, { cost: 40 }) && Math.random() < (halfBoost ? 0.014 : (isCPU ? 0.01 : 0.008))) {
    return { move: 'fire', dx: Math.cos(a), dy: Math.sin(a) };
  }
  // pass under pressure or opportunistic through-ball
  if (pressured || Math.random() < (isCPU ? 0.015 : 0.01)) {
    const mate = match.bestPassTarget(p);
    if (mate) {
      const pa = angTo(p.x, p.y, mate.x, mate.y);
      return { pass: true, dx: Math.cos(pa), dy: Math.sin(pa) };
    }
  }
  // dribble toward goal, veering around nearest opponent
  const opp = match.nearestOpp(p);
  let da = a;
  if (opp.p && opp.d < 60) da += (p.y > opp.p.y ? 0.7 : -0.7);
  return { dx: Math.cos(da), dy: Math.sin(da), sprint: dGoal > 350 && p.stamina > 30 };
}

function gkAI(match, gk) {
  const b = match.ball;
  const goal = gk.team.idx === 0 ? GOALS.left : GOALS.right;
  const sgn = goal.x === 0 ? 1 : -1;
  // holding the ball: release it upfield immediately
  if (b.owner === gk) {
    const mate = match.bestPassTarget(gk) || gk.team.players[4];
    const a = mate ? angTo(gk.x, gk.y, mate.x, mate.y) : (sgn > 0 ? 0 : Math.PI);
    return { pass: true, dx: Math.cos(a), dy: Math.sin(a) };
  }
  const lineX = goal.x + sgn * 14;
  // dive/intercept shots coming toward the goal (fire/meteor pierce: ball.fire handles it)
  const incoming = !b.owner && b.speed > 260 &&
    (sgn === 1 ? b.vx > 80 : b.vx < -80) &&
    Math.abs(b.x - goal.x) < 420 && b.y > goal.y1 - 60 && b.y < goal.y2 + 60;
  if (incoming && gk.diveT <= 0 && Math.random() < 0.4) gk.diveT = 0.5;
  if (gk.diveT > 0) {
    // lunge toward predicted intercept
    const ty = clamp(b.y, goal.y1, goal.y2);
    const a = angTo(gk.x, gk.y, lineX, ty);
    return { dx: Math.cos(a) * 2.2, dy: Math.sin(a) * 2.2, dive: true };
  }
  // track ball y, stay near line; rush loose balls in the six-yard box
  const ty = clamp(b.y, goal.y1 + 10, goal.y2 - 10);
  let tx = lineX;
  if (!b.owner && Math.abs(b.x - goal.x) < 90 && b.speed < 200) tx = b.x;
  const d = dist(gk.x, gk.y, tx, ty);
  if (d < 4) return { dx: 0, dy: 0 };
  const a = angTo(gk.x, gk.y, tx, ty);
  return { dx: Math.cos(a), dy: Math.sin(a) };
}
