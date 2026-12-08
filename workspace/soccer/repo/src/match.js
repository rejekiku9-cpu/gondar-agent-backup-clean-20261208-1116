// match.js — the orchestrator: state machine, clock, restarts, rules, possession
// SPDX-License-Identifier: MIT
import { PITCH, GOALS, inPenaltyBox, Particles, Shake, dist, angTo, clamp, rnd, rndi, pick } from './engine.js';
import { TEAMS, formationPositions } from './teams.js';
import { Ball } from './ball.js';
import { Referee } from './referee.js';
import { Linesmen, checkOffsideOnPass } from './linesman.js';
import { Qi, MOVES, tryMove, applyShotMods, updateCooldowns } from './specialMoves.js';
import { Crowd } from './crowd.js';
import * as stamina from './stamina.js';
import { aiInput } from './ai.js';

const MIN_PER_SEC = 90 / 240;   // 90 match-minutes over 4 real minutes
const BASE_SPEED = { GK: 150, DF: 166, MF: 172, FW: 180 };

export class Match {
  constructor(opts = {}) {
    this.opts = opts;
    this.sound = opts.sound || null;
    this.ui = opts.ui || null;
    this.autoPlay = !!opts.autoPlay;
    this.resetMatch();
  }

  resetMatch() {
    this.fx = new Particles();
    this.shake = new Shake();
    this.ref = new Referee();
    this.lines = new Linesmen();
    this.qi = new Qi();
    this.crowd = new Crowd();
    this.ball = new Ball();
    this.pendingShotMod = [{ fire: false, taichi: false }, { fire: false, taichi: false }];
    this.score = [0, 0];
    this.stats = { shots: [0, 0], cards: [0, 0], saves: [0, 0], specials: [0, 0] };
    this.clock = 0; this.half = 1; this.addedTime = rndi(1, 3);
    this.state = 'kickoff'; this.stateT = 0; this.paused = false;
    this.restartInfo = null;
    this.possT = [0, 0];
    this.scenarioEvents = [];
    this.teams = TEAMS.map((def, idx) => {
      const t = { idx, def, players: [] };
      formationPositions(idx).forEach((pos, i) => {
        const r = def.roster[i];
        t.players.push({
          team: t, idx: i, name: r.name, role: pos.role,
          x: pos.x, y: pos.y, vx: 0, vy: 0, dir: idx === 0 ? 0 : Math.PI,
          slideT: 0, slideCd: 0, slideDir: 0, slideSpeed: 0,
          stunned: 0, hop: 0, diveT: 0, chargeT: 0, charging: false,
          yellows: 0, sentOff: false, card: null, cd: {},
        });
        stamina.initStamina(t.players[i]);
      });
      return t;
    });
    this.setupKickoff(0);
    this.say('KICKOFF — SHAOLIN DERBY! May qi guide your feet.', '#ffe066');
  }

  allPlayers() { return [...this.teams[0].players, ...this.teams[1].players]; }

  setupKickoff(teamIdx) {
    for (const t of this.teams) {
      formationPositions(t.idx).forEach((pos, i) => {
        const p = t.players[i]; if (!p) return;
        p.x = pos.x; p.y = pos.y; p.vx = 0; p.vy = 0;
      });
      // kicking team's FW stands at the centre spot
      if (t.idx === teamIdx) {
        const fw = t.players.find(p => p.role === 'FW');
        if (fw) { fw.x = PITCH.CX - (t.idx === 0 ? 12 : -12); fw.y = PITCH.CY; }
      }
    }
    this.ball.reset(PITCH.CX, PITCH.CY);
    const taker = this.teams[teamIdx].players.find(p => p.role === 'FW');
    this.ball.owner = taker;
    this.state = 'kickoff'; this.stateT = 0;
  }

  say(text, col) { this.ui?.say(text, col); this.scenarioEvents.push({ t: this.clock, text }); }

  // ---------- helpers used by AI ----------
  nearestToBall(teamIdx, fieldOnly = false) {
    let best = null, bd = 1e9;
    for (const p of this.teams[teamIdx].players) {
      if (p.sentOff || (fieldOnly && p.role === 'GK')) continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  nearestOpp(p) {
    let best = null, bd = 1e9;
    for (const o of this.teams[1 - p.team.idx].players) {
      const d = dist(p.x, p.y, o.x, o.y);
      if (d < bd) { bd = d; best = o; }
    }
    return { p: best, d: bd };
  }
  formationTarget(p) {
    const base = formationPositions(p.team.idx)[p.idx];
    const shift = (this.ball.x - PITCH.CX) * 0.28;
    const shiftY = (this.ball.y - PITCH.CY) * 0.18;
    let x = base.x + (p.team.idx === 0 ? shift : -shift * 0);
    if (p.team.idx === 1) x = base.x + shift;
    return [clamp(x, 15, PITCH.W - 15), clamp(base.y + shiftY, 15, PITCH.H - 15)];
  }
  bestPassTarget(p, dirX = null, dirY = null) {
    let best = null, bs = -1e9;
    const forward = p.team.idx === 0 ? 1 : -1;
    for (const m of p.team.players) {
      if (m === p || m.sentOff) continue;
      const d = dist(p.x, p.y, m.x, m.y);
      if (d < 30 || d > 460) continue;
      const a = angTo(p.x, p.y, m.x, m.y);
      let s = forward * (m.x - p.x) * 0.5 - d * 0.1 - this.nearestOpp(m).d * 0.35;
      if (dirX !== null && (dirX || dirY)) {
        s += (Math.cos(a) * dirX + Math.sin(a) * dirY) * 200;
      }
      if (s > bs) { bs = s; best = m; }
    }
    return best;
  }
  get humanActive() {
    if (this.ball.owner && this.ball.owner.team === this.teams[0]) return this.ball.owner;
    return this.nearestToBall(0, true);
  }
  possessionPct() {
    const tot = this.possT[0] + this.possT[1] || 1;
    return Math.round(this.possT[0] / tot * 100);
  }

  // ---------- main update ----------
  update(dt) {
    const ui = this.ui;
    if (this.state === 'fulltime') {
      if (this.opts.input?.held('confirm')) this.resetMatch();
      return;
    }
    if (this.paused) {
      if (this.opts.input && this.opts.input.consumeDowns().some(c => c === 'KeyP' || c === 'Escape')) this.paused = false;
      return;
    }
      if (this.opts.input) {
      this._downs = this.opts.input.consumeDowns();
      if (this._downs.some(c => c === 'KeyP' || c === 'Escape')) { this.paused = true; return; }
    }

    this.stateT += dt;
    ui?.update(dt);
    this.fx.update(dt);
    this.shake.update(dt);
    this.crowd.update(dt, this);
    this.sound?.setCrowd(this.crowd.level);
    this.ref.update(dt, this);
    this.lines.update(dt, this);
    updateCooldowns(this, dt);

    if (this.state === 'kickoff') {
      this.updatePlayers(dt, true);
      if (this.stateT > 1.2) { this.state = 'play'; this.sound?.whistle(); }
    } else if (this.state === 'play') {
      this.doPlay(dt);
    } else if (this.state === 'restart') {
      this.updatePlayers(dt, true);
      this.clock = Math.min(this.clock + dt * MIN_PER_SEC, this._halfEnd());
      if (this.stateT > 1.0) this.executeRestart();
    } else if (this.state === 'goal') {
      if (this.stateT > 2.8) this.setupKickoff(this.concededBy);
    } else if (this.state === 'halftime') {
      if (this.stateT > 3) {
        this.half = 2; this.clock = 45; this.addedTime = rndi(1, 3);
        this.setupKickoff(1);
        this.say('Second half — the dragons wake!', '#ffe066');
      }
    }
  }

  _halfEnd() { return (this.half === 1 ? 45 : 90) + this.addedTime; }

  doPlay(dt) {
    // clock & added time
    this.clock += dt * MIN_PER_SEC;
    const end = this._halfEnd();
    if (this.clock >= end) {
      this.sound?.whistle(true);
      if (this.half === 1) { this.state = 'halftime'; this.stateT = 0; this.say('HALF TIME WHISTLE!', '#fff'); }
      else { this.state = 'fulltime'; this.stateT = 0; this.say('FULL TIME! The scroll closes.', '#ffe066'); this.sound?.whistle(true); }
      return;
    }
    this.updatePlayers(dt, false);
    this.handleShooting(dt);
    this.ball.update(dt, this);
    this.ball.tryPossession(this.allPlayers(), dt, this);
    this.trackPossession(dt);
    this.checkSpecialMoves();
    this.checkBounds();
    this.checkGoal();
  }

  trackPossession(dt) {
    if (this.ball.owner) this.possT[this.ball.owner.team.idx] += dt;
  }

  checkSpecialMoves() {
    const input = this.opts.input;
    if (!input || this.autoPlay) return;
    const p = this.humanActive;
    if (!p) return;
    for (const code of this._downs || []) {
      const mv = MOVES.find(m => m.key === code);
      if (mv && tryMove(this, p, mv.id)) this.stats.specials[p.team.idx]++;
      if (code === 'KeyQ' && tryMove(this, p, 'meteor')) this.stats.specials[0]++;
    }
  }

  // ---------- player motion ----------
  updatePlayers(dt, frozen) {
    for (const t of this.teams) {
      for (const p of t.players) {
        let v = { dx: 0, dy: 0 };
        if (!frozen) {
          if (this.autoPlay || t.idx === 1) v = aiInput(this, p, dt);
          else if (this.opts.input && p === this.humanActive) {
            const inp = this.opts.input;
            const ax = inp.axis();
            v = { dx: ax.dx, dy: ax.dy, sprint: inp.held('sprint') && stamina.canSprint(p) };
            if (inp.held('tackle')) v.tackle = true;
            if (inp.held('pass')) v.pass = true;
            // shooting handled in handleShooting (charge & release)
          } else v = aiInput(this, p, dt);   // inactive home players get AI support
        }
        if (v && (v.pass || v.shoot || v.move)) p._aiAct = v;
        this.movePlayer(p, v, dt, frozen);
      }
    }
    this.resolveSlides(dt);
  }

  movePlayer(p, v, dt, frozen) {
    if (p.sentOff) return;
    // slide in progress?
    if (p.slideT > 0) {
      p.slideT -= dt;
      p.x += Math.cos(p.slideDir) * p.slideSpeed * dt;
      p.y += Math.sin(p.slideDir) * p.slideSpeed * dt;
      p.slideSpeed *= (1 - 1.6 * dt);
      p.vx = Math.cos(p.slideDir) * p.slideSpeed; p.vy = Math.sin(p.slideDir) * p.slideSpeed;
    } else if (p.stunned > 0) {
      p.stunned -= dt;
      p.vx *= (1 - 5 * dt); p.vy *= (1 - 5 * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
    } else {
      const sprint = v.sprint && stamina.canSprint(p) && (v.dx || v.dy);
      stamina.updateStamina(p, dt, !!sprint);
      let sp = (BASE_SPEED[p.role] || 170) * stamina.staminaFactor(p);
      // CPU (away) team ramps up in the second half
      if (p.team.idx === 1 && this.half === 2) sp *= 1.12;
      if (sprint) sp *= 1.35;
      if (p.hop > 0) { sp *= 1.25; p.hop -= dt; }
      if (v.dive) { p.diveT = 0.5; sp *= 2.4; } else p.diveT = Math.max(0, p.diveT - dt);
      if (frozen) sp *= 0.4;
      const tx = (v.dx || 0) * sp, ty = (v.dy || 0) * sp;
      const acc = 8;
      p.vx += (tx - p.vx) * Math.min(1, acc * dt);
      p.vy += (ty - p.vy) * Math.min(1, acc * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.hypot(p.vx, p.vy) > 20) p.dir = Math.atan2(p.vy, p.vx);
      // start slide tackle
      if (v.tackle && p.slideT <= 0 && p.slideCd <= 0 && p.stunned <= 0 && p.hop <= 0) {
        p.slideT = 0.5; p.slideCd = 2.6;
        const a = (v.dx || v.dy) ? Math.atan2(v.dy, v.dx) : p.dir;
        p.slideDir = a; p.slideSpeed = 330;
      }
    }
    p.slideCd = Math.max(0, p.slideCd - dt);
    // pitch bounds for players (keeper may sit slightly inside goal mouth)
    const mx = p.role === 'GK' ? 30 : 8;
    p.x = clamp(p.x, -mx, PITCH.W + mx);
    p.y = clamp(p.y, -20, PITCH.H + 20);
  }

  resolveSlides(dt) {
    if (this.ball.owner) {
      const victim = this.ball.owner;
      for (const p of this.allPlayers()) {
        if (p.slideT <= 0.12 || p.team === victim.team || p.sentOff) continue;
        if (dist(p.x, p.y, victim.x, victim.y) < 17) this.resolveTackle(p, victim);
      }
    }
  }

  resolveTackle(tackler, victim) {
    tackler.slideT = Math.min(tackler.slideT, 0.1);
    if (victim.hop > 0) {
      // KUNG-FU HOP: victim leaps clean over the slide
      tackler.stunned = 1.0;
      this.fx.spawn(victim.x, victim.y, { n: 12, col: '#ffe066', vy: -80, grav: 150 });
      this.say(`${victim.name} hops over the lunge — pure Shaolin!`, '#ffe066');
      this.qi.add(victim.team.idx, 10);
      return;
    }
    // steal the ball
    this.ball.owner = tackler;
    this.ball.lastTouchTeam = tackler.team.idx;
    this.qi.add(tackler.team.idx, 15);
    victim.stunned = 0.5;
    this.fx.spawn(victim.x, victim.y, { n: 8, col: '#ffffff' });
    const verdict = this.ref.judge(this, tackler, victim);
    if (verdict.foul) {
      this.sound?.whistle();
      this.crowd.cheer(0.4);
      const vt = victim.team;
      if (verdict.card) {
        const kind = this.ref.book(this, tackler, 'yellow');
        this.onCard(tackler, kind, 'reckless challenge');
      } else {
        this.say(`Foul by ${tackler.name.split('"')[0]} — free kick ${vt.def.short}`, '#ffd23f');
      }
      if (tackler.sentOff) { this.ball.reset(victim.x, victim.y); }
      this.beginRestart(verdict.penalty ? 'penalty' : 'freekick', vt.idx, this.ball.x, this.ball.y);
    } else {
      this.say(`${tackler.name.split('"')[0]} wins it clean!`, '#9fb6ff');
    }
  }

  onCard(player, kind, why) {
    this.stats.cards[player.team.idx]++;
    this.sound?.card();
    this.shake.add(2);
    this.fx.spawn(player.x, player.y - 20, { n: 1, col: kind === 'red' ? '#e53935' : '#ffd23f', shape: 'card', life: 1.4, vx: 0, vy: -20 });
    this.say(kind === 'red'
      ? `RED CARD! ${player.name} is banished from the temple! (${why})`
      : `Yellow card for ${player.name} — ${why}`, kind === 'red' ? '#ff5252' : '#ffd23f');
    this.crowd.cheer(0.6);
  }

  _flagOffside(receiver) {
    this.sound?.whistle();
    this.lines.flag(receiver.y < PITCH.CY ? 'top' : 'bottom');
    this.say(`Offside! The linesman's flag rises against ${receiver.name.split('"')[0]}`, '#ff8c42');
    const defTeam = this.teams[1 - receiver.team.idx];
    this.beginRestart('freekick', defTeam.idx, receiver.x, receiver.y);
  }

  // ---------- shooting / passing ----------
  handleShooting(dt) {
    const input = this.opts.input;
    const p = this.autoPlay ? null : (this.opts.input ? this.humanActive : null);
    const b = this.ball;

    // human charge & release
    if (!this.autoPlay && p && input) {
      const holding = input.held('shoot');
      if (b.owner === p && holding) { p.charging = true; p.chargeT = Math.min(1, p.chargeT + dt / 0.9); }
      else if (p.charging && !holding) {
        if (b.owner === p) this.doShot(p, Math.max(0.35, p.chargeT));
        p.charging = false; p.chargeT = 0;
      }
      if (input.held('pass') && b.owner === p) {
        const ax = input.axis();
        this.doPass(p, ax.dx, ax.dy);
      }
    }

    // AI decisions arrive as virtual input flags set during aiInput — handled here
    for (const t of this.teams) {
      for (const q of t.players) {
        if (q._aiAct) {
          const a = q._aiAct; q._aiAct = null;
          if (a.shoot && b.owner === q) this.doShot(q, a.shootPower || 0.7);
          else if (a.pass && b.owner === q) this.doPass(q, a.dx, a.dy);
          else if (a.move && b.owner === q) tryMove(this, q, a.move);
        }
      }
    }
  }

  // AI virtual input carrying pass/shoot intents — bridge from ai.js
  _queueAI(p, act) { p._aiAct = act; }

  doPass(p, dirX = null, dirY = null) {
    const b = this.ball;
    if (b.owner !== p) return;
    b.x = p.x + Math.cos(p.dir) * 11; b.y = p.y + Math.sin(p.dir) * 11;
    let target = this.bestPassTarget(p, dirX, dirY) || this.bestPassTarget(p);
    if (!target) return;
    // lead the pass: aim where the receiver will be
    const lead = 0.45;
    const tx = target.x + target.vx * lead, ty = target.y + target.vy * lead;
    const a = angTo(p.x, p.y, tx, ty);
    const power = clamp(dist(p.x, p.y, tx, ty) * 1.6, 300, 560);
    b.kick(Math.cos(a) * power, Math.sin(a) * power, {
      kicker: p, isPass: true, passTarget: target, height: 0.1, vz: 10,
    });
    b.lastTouchTeam = p.team.idx;
    if (checkOffsideOnPass(this, p, target)) b.offsidePending = target;
    this.qi.add(p.team.idx, 6);
    this.sound?.kick(0.5);
  }

  doShot(p, power) {
    const b = this.ball;
    if (b.owner !== p) return;
    b.x = p.x + Math.cos(p.dir) * 11; b.y = p.y + Math.sin(p.dir) * 11;
    const goal = p.team.idx === 0 ? GOALS.right : GOALS.left;
    const input = this.opts.input;
    let aimY = (goal.y1 + goal.y2) / 2;
    if (input && !this.autoPlay && p === this.humanActive) {
      const ax = input.axis();
      aimY += ax.dy * 55;   // steer with up/down while shooting
    } else aimY += rnd(-45, 45);
    const a = angTo(p.x, p.y, goal.x + (p.team.idx === 0 ? 8 : -8), aimY);
    const speed = 430 + 330 * power;
    const opts = applyShotMods(this, p, {
      dir: a, kicker: p, vz: 45 + 120 * power, height: 0.2, spin: 0,
    });
    b.kick(Math.cos(a) * speed, Math.sin(a) * speed, opts);
    b.lastTouchTeam = p.team.idx;
    this.stats.shots[p.team.idx]++;
    this.qi.add(p.team.idx, 4);
    this.sound?.kick(1);
    this.shake.add(1 + power * 2);
    this.crowd.cheer(0.3);
    if (b.fire > 0) this.say(`${p.name} — FIRE SHOT! The ball blazes!`, '#ff7b1c');
  }

  // ---------- restarts ----------
  beginRestart(type, teamIdx, x, y) {
    this.state = 'restart'; this.stateT = 0;
    x = clamp(x, 2, PITCH.W - 2); y = clamp(y, 2, PITCH.H - 2);
    if (type === 'penalty') { x = teamIdx === 0 ? PITCH.PEN_X : PITCH.W - PITCH.PEN_X; y = PITCH.CY; }
    if (type === 'corner') { y = y < PITCH.CY ? 4 : PITCH.H - 4; x = x < PITCH.CX ? 4 : PITCH.W - 4; }
    if (type === 'throwin') y = y < PITCH.CY ? 2 : PITCH.H - 2;
    this.restartInfo = { type, teamIdx, x, y, done: false };
    const b = this.ball;
    b.reset(x, y); b.frozen = true; b.lastTouchTeam = teamIdx;
    // pick taker
    const t = this.teams[teamIdx];
    let taker;
    if (type === 'goalkick') taker = t.players.find(p => p.role === 'GK');
    else if (type === 'penalty') taker = this.nearestToBall(teamIdx, true);
    else taker = this.nearestToBall(teamIdx, true);
    if (taker) { taker.x = x + (type === 'throwin' ? 0 : (teamIdx === 0 ? -8 : 8)); taker.y = y + (type === 'throwin' ? (y < PITCH.CY ? 6 : -6) : 0); }
    this.restartInfo.taker = taker;
    b.owner = null;
    // push opponents away
    for (const o of this.teams[1 - teamIdx].players) {
      if (dist(o.x, o.y, x, y) < 95) {
        const a = angTo(x, y, o.x, o.y);
        o.x = clamp(x + Math.cos(a) * 100, 5, PITCH.W - 5);
        o.y = clamp(y + Math.sin(a) * 100, 5, PITCH.H - 5);
      }
    }
  }

  executeRestart() {
    const r = this.restartInfo; if (!r) { this.state = 'play'; return; }
    const taker = r.taker;
    this.ball.frozen = false;
    this.state = 'play';
    if (!taker || taker.sentOff) return;
    this.ball.owner = taker;
    const b = this.ball;
    const goal = r.teamIdx === 0 ? GOALS.right : GOALS.left;
    const dGoal = dist(r.x, r.y, goal.x, 340);
    if (r.type === 'penalty') {
      // place keeper on line, then fire
      const gk = this.teams[1 - r.teamIdx].players.find(p => p.role === 'GK');
      if (gk) { gk.x = goal.x + (r.teamIdx === 0 ? -6 : 6); gk.y = 340; }
      const a = angTo(b.x, b.y, goal.x, 340 + rnd(-45, 45));
      b.owner = null;
      b.kick(Math.cos(a) * 720, Math.sin(a) * 720, { kicker: taker, vz: 30, height: 0.2 });
      this.stats.shots[r.teamIdx]++;
      this.sound?.kick(1);
      this.say(`PENALTY! ${taker.name} steps up...`, '#ffd23f');
    } else if (r.type === 'corner') {
      b.owner = null;
      const a = angTo(b.x, b.y, goal.x + (r.teamIdx === 0 ? -90 : 90), 340 + rnd(-60, 60));
      b.kick(Math.cos(a) * 430, Math.sin(a) * 430, { kicker: taker, vz: 130, height: 0.2, curve: r.teamIdx === 0 ? 1.2 : -1.2 });
      this.sound?.kick(0.7);
    } else if (r.type === 'freekick' && dGoal < 300) {
      b.owner = null;
      const a = angTo(b.x, b.y, goal.x, 340 + rnd(-50, 50));
      b.kick(Math.cos(a) * 640, Math.sin(a) * 640, { kicker: taker, vz: 90, height: 0.2 });
      this.stats.shots[r.teamIdx]++;
      this.sound?.kick(1);
      this.say(`${taker.name} bends the free kick...`, '#ffd23f');
    } else {
      // throw-in / goal kick / safe free kick: pass to the best option
      const mate = this.bestPassTarget(taker) || this.teams[r.teamIdx].players[3];
      if (mate) {
        const a = angTo(b.x, b.y, mate.x, mate.y);
        b.owner = null;
        b.kick(Math.cos(a) * 380, Math.sin(a) * 380, { kicker: taker, isPass: true, passTarget: mate, vz: r.type === 'throwin' ? 60 : 30, height: 0.2 });
        b.lastTouchTeam = r.teamIdx;
        this.sound?.kick(0.5);
      }
    }
    this.restartInfo = null;
  }

  // ---------- boundaries & goals ----------
  checkBounds() {
    const b = this.ball;
    if (b.owner || b.frozen) return;
    const lastT = b.lastTouchTeam ?? 0;
    // touchlines -> throw-in
    if (b.y < 0 || b.y > PITCH.H) {
      this.beginRestart('throwin', 1 - lastT, b.x, b.y < 0 ? 0 : PITCH.H);
      return;
    }
    // goal lines
    if (b.x < 0 || b.x > PITCH.W) {
      const leftGoal = b.x < 0;
      const defTeam = leftGoal ? GOALS.left.teamDefends : GOALS.right.teamDefends;   // team defending that goal line
      const g = leftGoal ? GOALS.left : GOALS.right;
      if (b.y > g.y1 && b.y < g.y2 && b.height < 45) return; // goal — handled by checkGoal
      if (lastT === defTeam) this.beginRestart('corner', 1 - defTeam, b.x, b.y);
      else this.beginRestart('goalkick', defTeam, defTeam === 1 ? PITCH.GB_D : PITCH.W - PITCH.GB_D, 340 + rnd(-60, 60));
    }
  }

  checkGoal() {
    const g = this.ball.goalScored();
    if (!g) return;
    const scoring = GOALS[g].teamDefends === 1 ? 0 : 1;
    this.score[scoring]++;
    const scorer = this.ball.lastKicker;
    const name = scorer && scorer.team.idx === scoring ? scorer.name : (scorer ? `${scorer.name} (OWN GOAL!)` : 'The heavens');
    this.concededBy = 1 - scoring;
    this.state = 'goal'; this.stateT = 0;
    this.sound?.goal();
    this.shake.add(8);
    this.crowd.cheer(1.6);
    const goal = GOALS[g];
    this.fx.spawn(goal.x, (goal.y1 + goal.y2) / 2, { n: 60, col: pick(['#ffd23f', '#ff7b1c', '#fff', '#7fe3ff']), spMax: 320, lifeMax: 1.4, grav: 160 });
    this.say(`GOOOAL! ${name} — the crowd erupts! ${this.teams[0].def.short} ${this.score[0]}-${this.score[1]} ${this.teams[1].def.short}`, '#ffe066');
    if (this.ball.fire > 0 || this.ball.meteor) this.say('The keeper never saw it coming. Unstoppable.', '#ff7b1c');
    this.ball.reset(goal.x === 0 ? PITCH.CX - 8 : PITCH.CX + 8, PITCH.CY);
    this.ball.frozen = true;   // setupKickoff will place everything anew
  }

  // keeper save handling: called from tryPossession path via ball
  // (keeper ownership is normal possession; fire/meteor pierce automatically)
}


