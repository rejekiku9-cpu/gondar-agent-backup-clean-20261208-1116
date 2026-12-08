// env/server.mjs: built by scripts/competitions/build-agent-bundle.ts from src/server/main.ts with esbuild 0.28.2. Do not edit: rebuild it.
import { createRequire as __agentBundleCreateRequire } from 'node:module';
const require = __agentBundleCreateRequire(import.meta.url);

// src/server/main.ts
import { randomBytes } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { performance } from "node:perf_hooks";

// ../../server/agent-env/listen.ts
var ENV_HOST_ENV = "MAKEFUN_ENV_HOST";
var ENV_PORT_ENV = "MAKEFUN_ENV_PORT";
var STATE_DIR_ENV = "MAKEFUN_STATE_DIR";
var DEFAULT_ENV_PORT = 8080;
var PROCESS_DRIVER_HOST = "127.0.0.1";
var CONTAINER_HOST = "0.0.0.0";
function listenTarget(env2 = process.env) {
  const stateDir2 = env2[STATE_DIR_ENV];
  const processDriver2 = stateDir2 !== void 0 && stateDir2 !== "";
  const host = env2[ENV_HOST_ENV] || (processDriver2 ? PROCESS_DRIVER_HOST : CONTAINER_HOST);
  const portText = env2[ENV_PORT_ENV] ?? String(DEFAULT_ENV_PORT);
  if (!/^\d{1,5}$/.test(portText) || Number(portText) > 65535) {
    throw new Error(`${ENV_PORT_ENV} ${JSON.stringify(portText)} is not a port`);
  }
  return { host, port: Number(portText) };
}
function envListen(server, env2 = process.env) {
  const target = listenTarget(env2);
  return new Promise((resolve, reject) => {
    const onError = (err) => reject(err);
    server.once("error", onError);
    server.listen({ port: target.port, host: target.host, reusePort: false }, () => {
      server.removeListener("error", onError);
      const bound = server.address();
      if (bound === null || typeof bound === "string") {
        reject(new Error(`the env's listener on ${target.host}:${target.port} has no TCP address`));
        return;
      }
      resolve({ host: target.host, port: bound.port });
    });
  });
}

// src/checkers/rules.ts
var BLACK = 0;
var WHITE = 1;
var MAN = 1;
var KING = 2;
var NO_CAPTURE_PLIES = 40;
var PLY_CAP = 400;
var START_POSITION = "bbbbbbbbbbbb........wwwwwwwwwwww b 0";
var WCDF_DEVIATIONS = Object.freeze([
  "A game is drawn automatically once 40 plies in a row (20 moves by each side) pass with no capture, whoever is to move and even if a capture is then available; under WCDF rule 1.32.2 a player claims a draw only after 40 moves by each side with no capture and no uncrowned man advanced, so here moving a man does not restart the count.",
  "There is no draw by repetition: WCDF rule 1.32.1 draws a game when a player would create the same position for the third time.",
  `A game still going after ${PLY_CAP} plies is drawn; the WCDF has no move limit.`,
  "There is no draw by agreement, no resignation and no clock: a game ends only by these rules.",
  "The rules start from the standard position with no balloted opening (the WCDF plays a ballot where one is used); any opening deck is the contest's, not these rules'.",
  "Squares are named by file and rank (a1 to h8, a1 a dark square at the near left of the side that moves first) rather than by the WCDF's numbers 1-32, and the side that moves first is called Black (the WCDF's Red).",
  "Each jumped piece leaves the board as it is jumped, where WCDF rule 1.19 removes them at the end of the move; with men and kings that move one square this allows and forbids the same moves, since a jump always lands two squares on and never on a square a jumped piece held."
]);
var FILES = "abcdefgh";
var PIECE_LETTERS = ".bB..wW";
var rankOf = (sq) => sq >> 2;
var fileOf = (sq) => (sq & 3) << 1 | sq >> 2 & 1;
var pieceType = (p) => p & 3;
var pieceColour = (p) => p >> 2;
var makePiece = (colour, type) => type | colour << 2;
function squareName(sq) {
  return FILES[fileOf(sq)] + String(rankOf(sq) + 1);
}
function squareOf(name) {
  if (!/^[a-h][1-8]$/.test(name)) return -1;
  const file = name.charCodeAt(0) - 97;
  const rank = name.charCodeAt(1) - 49;
  if ((file + rank & 1) !== 0) return -1;
  return rank * 4 + (file >> 1);
}
var DIR_RANK = [1, 1, -1, -1];
var DIR_FILE = [-1, 1, -1, 1];
var STEP = new Int8Array(128).fill(-1);
var JUMP = new Int8Array(128).fill(-1);
for (let sq = 0; sq < 32; sq += 1) {
  for (let d = 0; d < 4; d += 1) {
    const r1 = rankOf(sq) + DIR_RANK[d];
    const f1 = fileOf(sq) + DIR_FILE[d];
    if (r1 >= 0 && r1 < 8 && f1 >= 0 && f1 < 8) STEP[sq * 4 + d] = r1 * 4 + (f1 >> 1);
    const r2 = r1 + DIR_RANK[d];
    const f2 = f1 + DIR_FILE[d];
    if (r2 >= 0 && r2 < 8 && f2 >= 0 && f2 < 8) JUMP[sq * 4 + d] = r2 * 4 + (f2 >> 1);
  }
}
var DIR_FIRST = (piece) => pieceType(piece) === KING ? 0 : pieceColour(piece) === BLACK ? 0 : 2;
var DIR_LAST = (piece) => pieceType(piece) === KING ? 3 : pieceColour(piece) === BLACK ? 1 : 3;
var crownsOn = (colour, sq) => colour === BLACK ? sq >= 28 : sq < 4;
function moveText(m) {
  let s = "";
  for (const sq of m.path) s += squareName(sq);
  return s;
}
var ZOBRIST = (() => {
  let s = 625341585;
  const next = () => {
    s = s + 2654435769 | 0;
    let z = s;
    z = Math.imul(z ^ z >>> 16, 2246822507);
    z = Math.imul(z ^ z >>> 13, 3266489909);
    return (z ^ z >>> 16) >>> 0;
  };
  const table = (n) => {
    const t = new Uint32Array(n * 2);
    for (let i = 0; i < t.length; i += 1) t[i] = next();
    return t;
  };
  return { pieces: table(8 * 32), side: table(1) };
})();
var Position = class _Position {
  board = new Int8Array(32);
  side = BLACK;
  /** Plies in a row with no capture (OpenSpiel's moves_without_capture_): the game is drawn at NO_CAPTURE_PLIES. */
  quiet = 0;
  hashLo = 0;
  hashHi = 0;
  undos = [];
  /**
   * A position from its text: 32 square letters (. empty, b B a black man and king, w W a white man and king) in
   * square order, the side to move (b or w) and the plies since the last capture; throws on a malformed or
   * impossible one (a man standing on the rank where it would have been crowned).
   */
  static fromText(text2) {
    const parts = text2.trim().split(/\s+/);
    if (parts.length !== 3) throw new Error(`position ${JSON.stringify(text2)}: three fields`);
    const [squares, side, quiet] = parts;
    if (!/^[.bBwW]{32}$/.test(squares)) throw new Error(`position ${JSON.stringify(text2)}: 32 squares of . b B w W`);
    if (side !== "b" && side !== "w") throw new Error(`position ${JSON.stringify(text2)}: side is b or w`);
    if (!/^(0|[1-9]\d*)$/.test(quiet)) throw new Error(`position ${JSON.stringify(text2)}: the no-capture count`);
    const p = new _Position();
    for (let sq = 0; sq < 32; sq += 1) {
      const piece = PIECE_LETTERS.indexOf(squares[sq]);
      if (piece !== 0 && pieceType(piece) === MAN && crownsOn(pieceColour(piece), sq)) {
        throw new Error(`position ${JSON.stringify(text2)}: a man on ${squareName(sq)}, its crowning rank`);
      }
      p.board[sq] = piece;
    }
    p.side = side === "b" ? BLACK : WHITE;
    p.quiet = Number(quiet);
    p.rehash();
    return p;
  }
  /** The position's text, as fromText reads it. */
  text() {
    let s = "";
    for (let sq = 0; sq < 32; sq += 1) s += PIECE_LETTERS[this.board[sq]];
    return `${s} ${this.side === BLACK ? "b" : "w"} ${this.quiet}`;
  }
  clone() {
    const p = new _Position();
    p.board.set(this.board);
    p.side = this.side;
    p.quiet = this.quiet;
    p.hashLo = this.hashLo;
    p.hashHi = this.hashHi;
    return p;
  }
  rehash() {
    let lo = 0;
    let hi = 0;
    for (let sq = 0; sq < 32; sq += 1) {
      const pc = this.board[sq];
      if (pc !== 0) {
        lo ^= ZOBRIST.pieces[(pc * 32 + sq) * 2];
        hi ^= ZOBRIST.pieces[(pc * 32 + sq) * 2 + 1];
      }
    }
    if (this.side === WHITE) {
      lo ^= ZOBRIST.side[0];
      hi ^= ZOBRIST.side[1];
    }
    this.hashLo = lo >>> 0;
    this.hashHi = hi >>> 0;
  }
  toggle(pc, sq) {
    this.hashLo = (this.hashLo ^ ZOBRIST.pieces[(pc * 32 + sq) * 2]) >>> 0;
    this.hashHi = (this.hashHi ^ ZOBRIST.pieces[(pc * 32 + sq) * 2 + 1]) >>> 0;
  }
  /** The hash as 16 hex digits: the pieces and the side to move (not the no-capture count). */
  key() {
    return `${this.hashHi.toString(16).padStart(8, "0")}${this.hashLo.toString(16).padStart(8, "0")}`;
  }
  /** Whether the side to move has a capture (so every legal move is one). */
  hasCapture() {
    const b = this.board;
    const us = this.side;
    for (let sq = 0; sq < 32; sq += 1) {
      const pc = b[sq];
      if (pc === 0 || pieceColour(pc) !== us) continue;
      for (let d = DIR_FIRST(pc), last = DIR_LAST(pc); d <= last; d += 1) {
        const land = JUMP[sq * 4 + d];
        if (land < 0 || b[land] !== 0) continue;
        const mid = b[STEP[sq * 4 + d]];
        if (mid !== 0 && pieceColour(mid) !== us) return true;
      }
    }
    return false;
  }
  /**
   * Every legal move of the side to move, in generation order (squares ascending, directions 0-3, a jump's
   * continuations depth first): every capture sequence when any capture exists, else every step. This is move
   * generation alone; whether the game is already over (the no-capture count, the ply cap) is Game.end()'s.
   */
  legalMoves() {
    const out = [];
    const b = this.board;
    const us = this.side;
    if (this.hasCapture()) {
      const path = [];
      const captured = [];
      for (let sq = 0; sq < 32; sq += 1) {
        const pc = b[sq];
        if (pc === 0 || pieceColour(pc) !== us) continue;
        b[sq] = 0;
        path.push(sq);
        this.jumps(sq, pc, path, captured, out);
        path.pop();
        b[sq] = pc;
      }
      return out;
    }
    for (let sq = 0; sq < 32; sq += 1) {
      const pc = b[sq];
      if (pc === 0 || pieceColour(pc) !== us) continue;
      for (let d = DIR_FIRST(pc), last = DIR_LAST(pc); d <= last; d += 1) {
        const to = STEP[sq * 4 + d];
        if (to < 0 || b[to] !== 0) continue;
        out.push({ path: [sq, to], captured: [], crowns: pieceType(pc) === MAN && crownsOn(us, to) });
      }
    }
    return out;
  }
  /** Every way the jump sequence of `piece`, standing (lifted) on `sq` after `path`, can go on, into `out`. */
  jumps(sq, piece, path, captured, out) {
    const b = this.board;
    const us = pieceColour(piece);
    let any = false;
    for (let d = DIR_FIRST(piece), last = DIR_LAST(piece); d <= last; d += 1) {
      const land = JUMP[sq * 4 + d];
      if (land < 0 || b[land] !== 0) continue;
      const midSq = STEP[sq * 4 + d];
      const mid = b[midSq];
      if (mid === 0 || pieceColour(mid) === us) continue;
      any = true;
      b[midSq] = 0;
      path.push(land);
      captured.push(midSq);
      if (pieceType(piece) === MAN && crownsOn(us, land)) {
        out.push({ path: path.slice(), captured: captured.slice(), crowns: true });
      } else {
        this.jumps(land, piece, path, captured, out);
      }
      captured.pop();
      path.pop();
      b[midSq] = mid;
    }
    if (!any && captured.length > 0) out.push({ path: path.slice(), captured: captured.slice(), crowns: false });
  }
  /** Whether the side to move has a legal move. */
  hasLegalMove() {
    if (this.hasCapture()) return true;
    const b = this.board;
    for (let sq = 0; sq < 32; sq += 1) {
      const pc = b[sq];
      if (pc === 0 || pieceColour(pc) !== this.side) continue;
      for (let d = DIR_FIRST(pc), last = DIR_LAST(pc); d <= last; d += 1) {
        const to = STEP[sq * 4 + d];
        if (to >= 0 && b[to] === 0) return true;
      }
    }
    return false;
  }
  /** Play a legal move of the side to move (one legalMoves() gave for this position); unmake() takes it back. */
  make(m) {
    const b = this.board;
    const from = m.path[0];
    const to = m.path[m.path.length - 1];
    const pc = b[from];
    const taken = [];
    this.undos.push({ move: m, taken, quiet: this.quiet, hashLo: this.hashLo, hashHi: this.hashHi });
    for (const sq of m.captured) {
      const t = b[sq];
      taken.push(t);
      this.toggle(t, sq);
      b[sq] = 0;
    }
    this.toggle(pc, from);
    b[from] = 0;
    const placed = m.crowns ? makePiece(this.side, KING) : pc;
    b[to] = placed;
    this.toggle(placed, to);
    this.quiet = m.captured.length > 0 ? 0 : this.quiet + 1;
    this.side ^= 1;
    this.hashLo = (this.hashLo ^ ZOBRIST.side[0]) >>> 0;
    this.hashHi = (this.hashHi ^ ZOBRIST.side[1]) >>> 0;
  }
  /** Take back the last move make() made. */
  unmake() {
    const u = this.undos.pop();
    if (u === void 0) throw new Error("no move to take back");
    const b = this.board;
    const m = u.move;
    this.side ^= 1;
    const from = m.path[0];
    const to = m.path[m.path.length - 1];
    const placed = b[to];
    b[to] = 0;
    b[from] = m.crowns ? makePiece(this.side, MAN) : placed;
    for (let i = 0; i < m.captured.length; i += 1) b[m.captured[i]] = u.taken[i];
    this.quiet = u.quiet;
    this.hashLo = u.hashLo;
    this.hashHi = u.hashHi;
  }
  /** The legal move a move text names ("c3d4", "a3c5e7": lower case, the path's squares run together), or null. */
  parseMove(text2) {
    if (!/^([a-h][1-8]){2,}$/.test(text2)) return null;
    for (const m of this.legalMoves()) if (moveText(m) === text2) return m;
    return null;
  }
  /** The pieces of each side: [black men, black kings, white men, white kings]. */
  material() {
    const out = [0, 0, 0, 0];
    for (let sq = 0; sq < 32; sq += 1) {
      const pc = this.board[sq];
      if (pc !== 0) out[pieceColour(pc) * 2 + pieceType(pc) - 1] += 1;
    }
    return out;
  }
};
var Game = class {
  position;
  moves = [];
  plyCap;
  constructor(start2 = START_POSITION, plyCap = PLY_CAP) {
    if (!Number.isInteger(plyCap) || plyCap < 1) throw new Error(`ply cap ${plyCap}: a whole number of plies, at least 1`);
    this.position = Position.fromText(start2);
    this.plyCap = plyCap;
  }
  /** Play a move by its text if the game is not over and the move is legal; false (nothing played) if not. */
  play(text2) {
    if (this.end() !== null) return false;
    const m = this.position.parseMove(text2);
    if (m === null) return false;
    this.position.make(m);
    this.moves.push(text2);
    return true;
  }
  /**
   * Whether the game is over by the rules, and how, in OpenSpiel's order: NO_CAPTURE_PLIES plies in a row with no
   * capture is a draw (whoever is to move, whether or not they could move); then the side to move with no legal move
   * loses; then the ply cap is a draw (a side left with no move on the capping ply still loses). Null while it goes on.
   */
  end() {
    const p = this.position;
    if (p.quiet >= NO_CAPTURE_PLIES) return { winner: null, reason: "no_capture" };
    if (!p.hasLegalMove()) return { winner: p.side ^ 1, reason: "no_moves" };
    if (this.moves.length >= this.plyCap) return { winner: null, reason: "ply_cap" };
    return null;
  }
};

// src/shared/book.ts
var BALLOT_PLIES = 3;
function squareOfAcf(n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 32) throw new RangeError(`ACF square ${n} is not 1 to 32`);
  const rank = n - 1 >> 2;
  return rank * 4 + (3 - (n - 1 & 3));
}
function moveOfAcf(text2) {
  const m = /^(\d\d)-(\d\d)$/.exec(text2);
  if (m === null) throw new RangeError(`${JSON.stringify(text2)} is not an ACF move`);
  return squareName(squareOfAcf(Number(m[1]))) + squareName(squareOfAcf(Number(m[2])));
}
var ballot = (name) => ({ id: name.replace(/ /g, "-"), name, moves: Object.freeze(name.split(" ").map(moveOfAcf)) });
var ACF_DECK = [
  "09-13 21-17 05-09",
  "09-13 21-17 06-09",
  "09-13 22-17 13-22",
  "09-13 22-18 06-09",
  "09-13 22-18 10-14",
  "09-13 22-18 10-15",
  "09-13 22-18 11-15",
  "09-13 22-18 11-16",
  "09-13 22-18 12-16",
  "09-13 23-18 05-09",
  "09-13 23-18 06-09",
  "09-13 23-18 10-15",
  "09-13 23-18 11-15",
  "09-13 23-18 11-16",
  "09-13 23-18 12-16",
  "09-13 23-19 05-09",
  "09-13 23-19 06-09",
  "09-13 23-19 10-14",
  "09-13 23-19 10-15",
  "09-13 23-19 11-16",
  "09-13 24-19 05-09",
  "09-13 24-19 06-09",
  "09-13 24-19 10-14",
  "09-13 24-19 11-15",
  "09-13 24-19 11-16",
  "09-13 24-20 05-09",
  "09-13 24-20 06-09",
  "09-13 24-20 10-14",
  "09-13 24-20 10-15",
  "09-13 24-20 11-15",
  "09-13 24-20 11-16",
  "09-14 22-17 05-09",
  "09-14 22-17 06-09",
  "09-14 22-17 11-15",
  "09-14 22-17 11-16",
  "09-14 22-18 05-09",
  "09-14 22-18 10-15",
  "09-14 22-18 11-15",
  "09-14 22-18 11-16",
  "09-14 23-18 14-23",
  "09-14 23-19 05-09",
  "09-14 23-19 11-16",
  "09-14 23-19 14-18",
  "09-14 24-19 05-09",
  "09-14 24-19 11-15",
  "09-14 24-19 11-16",
  "09-14 24-20 05-09",
  "09-14 24-20 10-15",
  "09-14 24-20 11-15",
  "09-14 24-20 11-16",
  "10-14 22-17 07-10",
  "10-14 22-17 09-13",
  "10-14 22-17 11-15",
  "10-14 22-17 11-16",
  "10-14 22-17 14-18",
  "10-14 22-18 06-10",
  "10-14 22-18 07-10",
  "10-14 22-18 11-15",
  "10-14 22-18 11-16",
  "10-14 22-18 12-16",
  "10-14 23-18 14-23",
  "10-14 23-19 06-10",
  "10-14 23-19 07-10",
  "10-14 23-19 11-15",
  "10-14 23-19 11-16",
  "10-14 23-19 14-18",
  "10-14 24-19 06-10",
  "10-14 24-19 07-10",
  "10-14 24-19 11-16",
  "10-14 24-19 14-18",
  "10-14 24-20 06-10",
  "10-14 24-20 07-10",
  "10-14 24-20 11-15",
  "10-14 24-20 11-16",
  "10-14 24-20 14-18",
  "10-15 21-17 06-10",
  "10-15 21-17 07-10",
  "10-15 21-17 09-13",
  "10-15 21-17 11-16",
  "10-15 21-17 15-18",
  "10-15 22-17 06-10",
  "10-15 22-17 07-10",
  "10-15 22-17 09-13",
  "10-15 22-17 11-16",
  "10-15 22-17 15-19",
  "10-15 22-18 15-22",
  "10-15 23-18 06-10",
  "10-15 23-18 07-10",
  "10-15 23-18 09-14",
  "10-15 23-18 11-16",
  "10-15 23-18 12-16",
  "10-15 23-19 06-10",
  "10-15 23-19 07-10",
  "10-15 23-19 11-16",
  "10-15 24-19 15-24",
  "10-15 24-20 06-10",
  "10-15 24-20 07-10",
  "10-15 24-20 15-19",
  "11-15 21-17 08-11",
  "11-15 21-17 09-13",
  "11-15 21-17 09-14",
  "11-15 21-17 15-19",
  "11-15 22-17 08-11",
  "11-15 22-17 09-13",
  "11-15 22-17 15-18",
  "11-15 22-17 15-19",
  "11-15 22-18 15-22",
  "11-15 23-18 08-11",
  "11-15 23-18 09-14",
  "11-15 23-18 10-14",
  "11-15 23-18 12-16",
  "11-15 23-18 15-19",
  "11-15 23-19 08-11",
  "11-15 23-19 09-13",
  "11-15 23-19 09-14",
  "11-15 24-19 15-24",
  "11-15 24-20 08-11",
  "11-15 24-20 12-16",
  "11-15 24-20 15-18",
  "11-16 21-17 07-11",
  "11-16 21-17 08-11",
  "11-16 21-17 09-13",
  "11-16 21-17 09-14",
  "11-16 21-17 16-20",
  "11-16 22-17 07-11",
  "11-16 22-17 08-11",
  "11-16 22-17 09-13",
  "11-16 22-17 16-20",
  "11-16 22-18 07-11",
  "11-16 22-18 08-11",
  "11-16 22-18 16-19",
  "11-16 22-18 16-20",
  "11-16 23-18 07-11",
  "11-16 23-18 08-11",
  "11-16 23-18 09-14",
  "11-16 23-18 10-14",
  "11-16 23-18 16-20",
  "11-16 23-19 16-23",
  "11-16 24-19 07-11",
  "11-16 24-19 08-11",
  "11-16 24-19 16-20",
  "11-16 24-20 07-11",
  "11-16 24-20 16-19",
  "12-16 21-17 09-13",
  "12-16 21-17 09-14",
  "12-16 21-17 16-19",
  "12-16 21-17 16-20",
  "12-16 22-17 16-19",
  "12-16 22-17 16-20",
  "12-16 22-18 16-19",
  "12-16 22-18 16-20",
  "12-16 23-18 16-19",
  "12-16 23-18 16-20",
  "12-16 24-19 16-20",
  "12-16 24-20 08-12",
  "12-16 24-20 10-15"
];
var BOOK = Object.freeze(ACF_DECK.map(ballot));

// src/checkers/engine.ts
var MATE = 1e5;
var MAN_VALUE = 100;
var KING_VALUE = 130;
var JITTER = 4;
var TIE_PAIRS = 32 * 32;
var rankOf2 = (sq) => sq >> 2;
var fileOf2 = (sq) => (sq & 3) << 1 | sq >> 2 & 1;
var DIR_RANK2 = [1, 1, -1, -1];
var DIR_FILE2 = [-1, 1, -1, 1];
var STEP2 = new Int8Array(128).fill(-1);
var JUMP2 = new Int8Array(128).fill(-1);
for (let sq = 0; sq < 32; sq += 1) {
  for (let d = 0; d < 4; d += 1) {
    const r1 = rankOf2(sq) + DIR_RANK2[d];
    const f1 = fileOf2(sq) + DIR_FILE2[d];
    if (r1 >= 0 && r1 < 8 && f1 >= 0 && f1 < 8) STEP2[sq * 4 + d] = r1 * 4 + (f1 >> 1);
    const r2 = r1 + DIR_RANK2[d];
    const f2 = f1 + DIR_FILE2[d];
    if (r2 >= 0 && r2 < 8 && f2 >= 0 && f2 < 8) JUMP2[sq * 4 + d] = r2 * 4 + (f2 >> 1);
  }
}
var CROWN_RANK = [4026531840 | 0, 15];
var bit = (sq) => 1 << sq;
var lowSq = (m) => 31 - Math.clz32(m & -m);
function popcount(m) {
  m -= m >>> 1 & 1431655765;
  m = (m & 858993459) + (m >>> 2 & 858993459);
  return Math.imul(m + (m >>> 4) & 252645135, 16843009) >>> 24 & 255;
}
var BASE_PST = (() => {
  const man = new Int16Array(32);
  const king = new Int16Array(32);
  const advance = [0, 0, 2, 4, 7, 11, 16, 0];
  for (let sq = 0; sq < 32; sq += 1) {
    const r = rankOf2(sq);
    const f = fileOf2(sq);
    let m = advance[r];
    if (r >= 2 && r <= 5 && f >= 2 && f <= 5) m += 3;
    if (f === 0 || f === 7) m -= 1;
    if (r === 0) m += f === 2 || f === 6 ? 8 : f === 4 ? 4 : 0;
    man[sq] = m;
    const c = Math.min(f, 7 - f) + Math.min(r, 7 - r);
    king[sq] = 3 * c - 6;
  }
  return [man, king];
})();
var UNPERTURBED = Object.freeze({ pst: BASE_PST, ties: null });
function perturbationOf(rng, jitter = JITTER) {
  if (!Number.isSafeInteger(jitter) || jitter < 0 || jitter > 50) throw new RangeError(`a jitter of ${jitter} is not a whole number of points from 0 to 50`);
  if (jitter === 0) return UNPERTURBED;
  const pst = BASE_PST.map((base) => {
    const t = Int16Array.from(base);
    for (let i = 0; i < 32; i += 1) t[i] = base[i] + rng(2 * jitter + 1) - jitter;
    return t;
  });
  const ties = new Uint16Array(TIE_PAIRS);
  for (let i = 0; i < TIE_PAIRS; i += 1) ties[i] = i;
  for (let i = TIE_PAIRS - 1; i > 0; i -= 1) {
    const j = rng(i + 1);
    const x = ties[i];
    ties[i] = ties[j];
    ties[j] = x;
  }
  return Object.freeze({ pst, ties });
}
var MAX_PLY = 128;
var MAX_MOVES = 256;
var KEYS = (() => {
  let s = 1821285621;
  const next = () => {
    s = s + 2654435769 | 0;
    let z = s;
    z = Math.imul(z ^ z >>> 16, 2246822507);
    z = Math.imul(z ^ z >>> 13, 3266489909);
    return z ^ z >>> 16 | 0;
  };
  const table = (n) => {
    const t = new Int32Array(n);
    for (let i = 0; i < n; i += 1) t[i] = next();
    return t;
  };
  return { lo: table(4 * 32), hi: table(4 * 32), sideLo: next(), sideHi: next(), quietLo: table(NO_CAPTURE_PLIES + 1), quietHi: table(NO_CAPTURE_PLIES + 1), capLo: table(MAX_PLY + 1), capHi: table(MAX_PLY + 1) };
})();
var packMove = (from, to, crowns) => from | to << 5 | (crowns ? 1 << 10 : 0);
var mFrom = (m) => m & 31;
var mTo = (m) => m >> 5 & 31;
var mCrowns = (m) => (m & 1 << 10) !== 0;
function masksOf(p) {
  let black = 0;
  let white = 0;
  let kings = 0;
  for (let sq = 0; sq < 32; sq += 1) {
    const pc = p.board[sq];
    if (pc === 0) continue;
    if (pieceColour(pc) === BLACK) black |= bit(sq);
    else white |= bit(sq);
    if (pieceType(pc) === KING) kings |= bit(sq);
  }
  return { black, white, kings };
}
function generate(us, them, kings, side, moves, caps) {
  const occ = us | them;
  const crown = CROWN_RANK[side];
  const manFirst = side === BLACK ? 0 : 2;
  let n = 0;
  for (let pcs = us; pcs !== 0; pcs &= pcs - 1) {
    const sq = lowSq(pcs);
    const king = (kings & bit(sq)) !== 0;
    n = jumps(sq, sq, king, king ? 0 : manFirst, king ? 3 : manFirst + 1, occ & ~bit(sq), them, 0, crown, moves, caps, n);
  }
  if (n > 0) return n;
  for (let pcs = us; pcs !== 0; pcs &= pcs - 1) {
    const sq = lowSq(pcs);
    const king = (kings & bit(sq)) !== 0;
    const first = king ? 0 : manFirst;
    const last = king ? 3 : manFirst + 1;
    for (let d = first; d <= last; d += 1) {
      const to = STEP2[sq * 4 + d];
      if (to < 0 || (occ & bit(to)) !== 0) continue;
      moves[n] = packMove(sq, to, !king && (crown & bit(to)) !== 0);
      caps[n] = 0;
      n += 1;
    }
  }
  return n;
}
function jumps(start2, sq, king, first, last, occ, them, taken, crown, moves, caps, n) {
  let any = false;
  for (let d = first; d <= last; d += 1) {
    const land = JUMP2[sq * 4 + d];
    if (land < 0 || (occ & bit(land)) !== 0) continue;
    const mid = STEP2[sq * 4 + d];
    if ((them & bit(mid)) === 0) continue;
    any = true;
    const t = taken | bit(mid);
    if (!king && (crown & bit(land)) !== 0) n = addJump(packMove(start2, land, true), t, moves, caps, n);
    else n = jumps(start2, land, king, first, last, occ & ~bit(mid), them & ~bit(mid), t, crown, moves, caps, n);
  }
  if (!any && taken !== 0) n = addJump(packMove(start2, sq, false), taken, moves, caps, n);
  return n;
}
function addJump(m, taken, moves, caps, n) {
  for (let i = n - 1; i >= 0; i -= 1) {
    if (mFrom(moves[i]) !== mFrom(m)) break;
    if (moves[i] === m && caps[i] === taken) return n;
  }
  if (n >= MAX_MOVES) throw new Error("more moves than a list holds");
  moves[n] = m;
  caps[n] = taken;
  return n + 1;
}
function capturedMask(m) {
  let c = 0;
  for (const sq of m.captured) c |= bit(sq);
  return c >>> 0;
}
function legalOf(p, from, to, captured) {
  for (const m of p.legalMoves()) {
    if (m.path[0] === from && m.path[m.path.length - 1] === to && capturedMask(m) === captured >>> 0) return m;
  }
  throw new Error(`the search's move from ${from} to ${to} is no legal move`);
}
function evaluateMasks(black, white, kings, side, style) {
  const man = style.pst[0];
  const king = style.pst[1];
  let mat = 0;
  let pos = 0;
  for (let m = black; m !== 0; m &= m - 1) {
    const sq = lowSq(m);
    if ((kings & bit(sq)) !== 0) {
      mat += KING_VALUE;
      pos += king[sq];
    } else {
      mat += MAN_VALUE;
      pos += man[sq];
    }
  }
  for (let m = white; m !== 0; m &= m - 1) {
    const sq = lowSq(m);
    if ((kings & bit(sq)) !== 0) {
      mat -= KING_VALUE;
      pos -= king[31 - sq];
    } else {
      mat -= MAN_VALUE;
      pos -= man[31 - sq];
    }
  }
  const pieces = popcount(black) + popcount(white);
  const trade = Math.trunc(mat * (24 - pieces) / 96);
  const score = mat + pos + trade;
  return side === BLACK ? score : 0 - score;
}
function randomMove(p, rng) {
  const moves = p.legalMoves();
  if (moves.length === 0) throw new Error("no legal move");
  return moves[rng(moves.length)];
}
function greedyMove(p, rng) {
  const moves = p.legalMoves();
  if (moves.length === 0) throw new Error("no legal move");
  let best = -1;
  let tied = [];
  for (const m of moves) {
    let score = m.crowns ? KING_VALUE - MAN_VALUE : 0;
    for (const sq of m.captured) score += pieceType(p.board[sq]) === KING ? KING_VALUE : MAN_VALUE;
    p.make(m);
    if (!p.hasLegalMove()) score = MATE;
    p.unmake();
    if (score > best) {
      best = score;
      tied = [m];
    } else if (score === best) tied.push(m);
  }
  return tied[rng(tied.length)];
}
var TT_BITS = 18;
var TT_MASK = (1 << TT_BITS) - 1;
var EXACT = 1;
var LOWER = 2;
var UPPER = 3;
var TT = {
  lo: new Int32Array(1 << TT_BITS),
  hi: new Int32Array(1 << TT_BITS),
  move: new Int32Array(1 << TT_BITS),
  caps: new Int32Array(1 << TT_BITS),
  score: new Int32Array(1 << TT_BITS),
  depth: new Int8Array(1 << TT_BITS),
  flag: new Uint8Array(1 << TT_BITS),
  stamp: new Uint32Array(1 << TT_BITS)
};
var searchNumber = 0;
var CLASS = 2 ** 30;
var TIE_SPAN = TIE_PAIRS * MAX_MOVES;
var toTable = (score, ply) => score > MATE - MAX_PLY ? score + ply : score < -MATE + MAX_PLY ? score - ply : score;
var fromTable = (score, ply) => score > MATE - MAX_PLY ? score - ply : score < -MATE + MAX_PLY ? score + ply : score;
var Search = class {
  nodes = 0;
  /** The node budget of the iteration under way (0: none), and whether it ran out, which voids that iteration. */
  limit = 0;
  aborted = false;
  black;
  white;
  kings;
  side;
  quiet;
  /** Plies played in the game, and the cap at which it is drawn. */
  gamePly;
  plyCap;
  hashLo = 0;
  hashHi = 0;
  style;
  moves = [];
  caps = [];
  keys = [];
  killers = new Int32Array(MAX_PLY * 2);
  killerCaps = new Int32Array(MAX_PLY * 2);
  /** The history table by side, from-square and to-square: the depth squared of every quiet cut-off. */
  history = new Float64Array(2 * 32 * 32);
  /** The undo stack: the masks, side, quiet and hash before each move on the path. */
  undo = new Int32Array(MAX_PLY * 7);
  stamp;
  constructor(p, gamePly, plyCap, style) {
    const m = masksOf(p);
    this.black = m.black;
    this.white = m.white;
    this.kings = m.kings;
    this.side = p.side;
    this.quiet = p.quiet;
    this.gamePly = gamePly;
    this.plyCap = plyCap;
    this.style = style;
    for (let i = 0; i <= MAX_PLY; i += 1) {
      this.moves.push(new Int32Array(MAX_MOVES));
      this.caps.push(new Int32Array(MAX_MOVES));
      this.keys.push(new Float64Array(MAX_MOVES));
    }
    this.rehash();
    searchNumber = searchNumber + 1 >>> 0;
    if (searchNumber === 0) {
      TT.stamp.fill(0);
      searchNumber = 1;
    }
    this.stamp = searchNumber;
  }
  rehash() {
    let lo = 0;
    let hi = 0;
    for (let m = this.black; m !== 0; m &= m - 1) {
      const sq = lowSq(m);
      const k = ((this.kings & bit(sq)) !== 0 ? 1 : 0) * 32 + sq;
      lo ^= KEYS.lo[k];
      hi ^= KEYS.hi[k];
    }
    for (let m = this.white; m !== 0; m &= m - 1) {
      const sq = lowSq(m);
      const k = (2 + ((this.kings & bit(sq)) !== 0 ? 1 : 0)) * 32 + sq;
      lo ^= KEYS.lo[k];
      hi ^= KEYS.hi[k];
    }
    if (this.side === WHITE) {
      lo ^= KEYS.sideLo;
      hi ^= KEYS.sideHi;
    }
    this.hashLo = lo;
    this.hashHi = hi;
  }
  toggle(colour, king, sq) {
    const k = (colour * 2 + (king ? 1 : 0)) * 32 + sq;
    this.hashLo ^= KEYS.lo[k];
    this.hashHi ^= KEYS.hi[k];
  }
  make(m, taken, ply) {
    const u = ply * 7;
    const undo = this.undo;
    undo[u] = this.black;
    undo[u + 1] = this.white;
    undo[u + 2] = this.kings;
    undo[u + 3] = this.side;
    undo[u + 4] = this.quiet;
    undo[u + 5] = this.hashLo;
    undo[u + 6] = this.hashHi;
    const from = mFrom(m);
    const to = mTo(m);
    const us = this.side;
    const them = us ^ 1;
    const wasKing = (this.kings & bit(from)) !== 0;
    for (let t = taken; t !== 0; t &= t - 1) {
      const sq = lowSq(t);
      this.toggle(them, (this.kings & bit(sq)) !== 0, sq);
    }
    this.toggle(us, wasKing, from);
    const nowKing = wasKing || mCrowns(m);
    this.toggle(us, nowKing, to);
    const move = bit(from) | bit(to);
    if (us === BLACK) {
      this.black = this.black ^ bit(from) | bit(to);
      this.white &= ~taken;
    } else {
      this.white = this.white ^ bit(from) | bit(to);
      this.black &= ~taken;
    }
    let kings = this.kings & ~taken;
    if (wasKing) kings ^= move;
    else if (nowKing) kings |= bit(to);
    this.kings = kings;
    this.quiet = taken !== 0 ? 0 : this.quiet + 1;
    this.side = them;
    this.hashLo ^= KEYS.sideLo;
    this.hashHi ^= KEYS.sideHi;
    this.gamePly += 1;
  }
  unmake(ply) {
    const u = ply * 7;
    const undo = this.undo;
    this.black = undo[u];
    this.white = undo[u + 1];
    this.kings = undo[u + 2];
    this.side = undo[u + 3];
    this.quiet = undo[u + 4];
    this.hashLo = undo[u + 5];
    this.hashHi = undo[u + 6];
    this.gamePly -= 1;
  }
  /** The moves of the side to move into the ply's lists; their count. */
  gen(ply) {
    const us = this.side === BLACK ? this.black : this.white;
    const them = this.side === BLACK ? this.white : this.black;
    return generate(us, them, this.kings, this.side, this.moves[ply], this.caps[ply]);
  }
  /**
   * Order the ply's `n` moves, best first: the table's move, then captures by the pieces taken (a king counting more),
   * crowning, the ply's two killers, the history table; equal keys in generation order, or by the Style's tie rank.
   * Each key is a whole number times TIE_PAIRS less the tie's index, a strict total order, so the sort is deterministic.
   */
  order(ply, n, ttMove, ttCaps) {
    const moves = this.moves[ply];
    const caps = this.caps[ply];
    const keys = this.keys[ply];
    const ties = this.style.ties;
    const k0 = this.killers[ply * 2];
    const k1 = this.killers[ply * 2 + 1];
    const c0 = this.killerCaps[ply * 2];
    const c1 = this.killerCaps[ply * 2 + 1];
    const hist = this.side * 1024;
    for (let i = 0; i < n; i += 1) {
      const m = moves[i];
      const c = caps[i];
      let s;
      if (m === ttMove && c === ttCaps) s = 6 * CLASS;
      else if (c !== 0) s = 5 * CLASS + (popcount(c) * 4 + popcount(c & this.kings)) * 2 + (mCrowns(m) ? 1 : 0);
      else if (mCrowns(m)) s = 4 * CLASS;
      else if (m === k0 && c === c0) s = 3 * CLASS + 1;
      else if (m === k1 && c === c1) s = 3 * CLASS;
      else s = Math.min(this.history[hist + (m & 1023)], CLASS - 1);
      const tie = ties === null ? i : ties[m & 1023] * MAX_MOVES + i;
      keys[i] = s * TIE_SPAN - tie;
    }
    for (let i = 1; i < n; i += 1) {
      const m = moves[i];
      const c = caps[i];
      const k = keys[i];
      let j = i - 1;
      while (j >= 0 && keys[j] < k) {
        moves[j + 1] = moves[j];
        caps[j + 1] = caps[j];
        keys[j + 1] = keys[j];
        j -= 1;
      }
      moves[j + 1] = m;
      caps[j + 1] = c;
      keys[j + 1] = k;
    }
  }
  spent() {
    if (this.limit > 0 && this.nodes >= this.limit) this.aborted = true;
    return this.aborted;
  }
  /** The table key's halves: the position's hash, the no-capture count and, within MAX_PLY of the cap, the plies left. */
  keyLo() {
    const left = this.plyCap - this.gamePly;
    return this.hashLo ^ KEYS.quietLo[this.quiet] ^ (left <= MAX_PLY ? KEYS.capLo[left] : 0);
  }
  keyHi() {
    const left = this.plyCap - this.gamePly;
    return this.hashHi ^ KEYS.quietHi[this.quiet] ^ (left <= MAX_PLY ? KEYS.capHi[left] : 0);
  }
  negamax(depth, alpha, beta, ply) {
    this.nodes += 1;
    if (this.spent()) return 0;
    if (this.quiet >= NO_CAPTURE_PLIES) return 0;
    const n = this.gen(ply);
    if (n === 0) return -MATE + ply;
    if (this.gamePly >= this.plyCap) return 0;
    const capture = this.caps[ply][0] !== 0;
    if (ply >= MAX_PLY || depth <= 0 && !capture) return evaluateMasks(this.black, this.white, this.kings, this.side, this.style);
    if (depth < 0) depth = 0;
    const lo = this.keyLo();
    const hi = this.keyHi();
    const slot = lo & TT_MASK;
    let ttMove = -1;
    let ttCaps = 0;
    if (TT.stamp[slot] === this.stamp && TT.lo[slot] === lo && TT.hi[slot] === hi) {
      ttMove = TT.move[slot];
      ttCaps = TT.caps[slot];
      if (TT.depth[slot] >= depth) {
        const s = fromTable(TT.score[slot], ply);
        const flag = TT.flag[slot];
        if (flag === EXACT || flag === LOWER && s >= beta || flag === UPPER && s <= alpha) return s;
      }
    }
    this.order(ply, n, ttMove, ttCaps);
    const moves = this.moves[ply];
    const caps = this.caps[ply];
    const alpha0 = alpha;
    let best = -MATE - 1;
    let bestMove = moves[0];
    let bestCaps = caps[0];
    for (let i = 0; i < n; i += 1) {
      const m = moves[i];
      const c = caps[i];
      this.make(m, c, ply);
      const score = 0 - this.negamax(depth - 1, -beta, -alpha, ply + 1);
      this.unmake(ply);
      if (this.aborted) return 0;
      if (score > best) {
        best = score;
        bestMove = m;
        bestCaps = c;
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (c === 0 && !mCrowns(m)) {
          if (!(this.killers[ply * 2] === m && this.killerCaps[ply * 2] === 0)) {
            this.killers[ply * 2 + 1] = this.killers[ply * 2];
            this.killerCaps[ply * 2 + 1] = this.killerCaps[ply * 2];
            this.killers[ply * 2] = m;
            this.killerCaps[ply * 2] = 0;
          }
          this.history[this.side * 1024 + (m & 1023)] += depth * depth + 1;
        }
        break;
      }
    }
    TT.lo[slot] = lo;
    TT.hi[slot] = hi;
    TT.depth[slot] = depth;
    TT.score[slot] = toTable(best, ply);
    TT.move[slot] = bestMove;
    TT.caps[slot] = bestCaps;
    TT.flag[slot] = best <= alpha0 ? UPPER : best >= beta ? LOWER : EXACT;
    TT.stamp[slot] = this.stamp;
    return best;
  }
  /**
   * Iterative deepening to `depth`: each iteration searches the root's moves best-first by the last one's scores, the
   * first in the root order (generation order, or by tie rank under a perturbed Style, a stable sort). With a node
   * budget (`nodes` > 0) an iteration after the first that runs past it is dropped whole, and the last whole one's move
   * stands: the nodes, not a clock, decide where it stops. A won line found ends the deepening.
   */
  root(depth, nodes) {
    const n = this.gen(0);
    if (n === 0) throw new Error("no legal move");
    const ties = this.style.ties;
    let order = [];
    for (let i = 0; i < n; i += 1) order.push({ m: this.moves[0][i], c: this.caps[0][i], i, score: 0 });
    if (ties !== null) order.sort((a, b) => ties[a.m & 1023] - ties[b.m & 1023] || a.i - b.i);
    let best = { move: order[0].m, caps: order[0].c, score: 0, depth: 0 };
    if (n === 1) return best;
    for (let d = 1; d <= depth; d += 1) {
      this.limit = d === 1 ? 0 : nodes;
      let alpha = -MATE - 1;
      for (const r of order) {
        this.make(r.m, r.c, 0);
        r.score = 0 - this.negamax(d - 1, -MATE - 1, -alpha, 1);
        this.unmake(0);
        if (this.aborted) break;
        if (r.score > alpha) alpha = r.score;
      }
      if (this.aborted) break;
      order = [...order].sort((a, b) => b.score - a.score);
      best = { move: order[0].m, caps: order[0].c, score: order[0].score, depth: d };
      if (best.score >= MATE - MAX_PLY) break;
    }
    return best;
  }
};
var MAX_SEARCH_DEPTH = 64;
function checkLimits(limits) {
  const { depth, nodes } = limits;
  if (!Number.isSafeInteger(depth) || depth < 1 || depth > MAX_SEARCH_DEPTH) throw new RangeError(`depth ${depth} is not a whole number from 1 to ${MAX_SEARCH_DEPTH}`);
  if (!Number.isSafeInteger(nodes) || nodes < 0) throw new RangeError(`nodes ${nodes} is not a whole number of at least 0`);
}
function alphabetaMove(g, limits, style = UNPERTURBED, stats) {
  checkLimits(limits);
  const p = g.position;
  const s = new Search(p, g.moves.length, g.plyCap, style);
  const r = s.root(limits.depth, limits.nodes);
  if (stats !== void 0) {
    stats.nodes = s.nodes;
    stats.score = r.score;
    stats.depth = r.depth;
  }
  return legalOf(p, mFrom(r.move), mTo(r.move), r.caps);
}

// src/shared/gauntlet.ts
var depthRung = (depth) => ({ id: `depth-${depth}`, name: `Alpha-beta, depth ${depth}`, kind: "alphabeta", depth, nodes: 0 });
var nodesRung = (id, nodes) => ({ id, name: `Alpha-beta, ${nodes.toLocaleString("en-US")} nodes`, kind: "alphabeta", depth: MAX_SEARCH_DEPTH, nodes });
var LADDER = Object.freeze([
  { id: "random", name: "Random mover", kind: "random", depth: 0, nodes: 0 },
  { id: "greedy", name: "Greedy capturer", kind: "greedy", depth: 0, nodes: 0 },
  depthRung(1),
  depthRung(2),
  depthRung(4),
  depthRung(6),
  depthRung(8),
  nodesRung("nodes-32k", 32e3),
  nodesRung("nodes-125k", 125e3),
  nodesRung("nodes-500k", 5e5),
  nodesRung("nodes-2M", 2e6),
  nodesRung("nodes-8M", 8e6)
]);
var odds = (rung, handicap) => {
  const r = LADDER.find((o) => o.id === rung);
  const men = handicap.length === 1 ? "a man" : `${handicap.length} men`;
  return Object.freeze({ id: `${rung}+${handicap.length}`, name: `${r.name}, against ${men} down (${handicap.join(" ")})`, rung, handicap: Object.freeze([...handicap]) });
};
var ODDS = Object.freeze(["nodes-32k", "nodes-125k", "nodes-500k"].flatMap((rung) => [odds(rung, ["a1"]), odds(rung, ["a1", "g1"])]));
var PLAYER_IDS = Object.freeze([...LADDER.map((o) => o.id), ...ODDS.map((o) => o.id)]);
var COLOURS = ["black", "white"];
var MAX_PLIES = PLY_CAP;
var MOVE_LIMIT_MS = 1e4;
var RULE_REASONS = Object.freeze(["no_moves", "no_capture", "ply_cap"]);
var ENTRY_LOSS_REASONS = Object.freeze(["time", "resigned", "abandoned", "unplayed"]);
function gameEnding(g) {
  const end = g.end();
  if (end === null) return null;
  return { result: end.winner === null ? "draw" : COLOURS[end.winner], reason: end.reason };
}
function lossFor(colour) {
  return colour === "black" ? "white" : "black";
}
function pointsFor(result, colour) {
  if (result === "draw") return 0.5;
  return result === colour ? 1 : 0;
}
function houseOf(opponent, rng, jitter) {
  return { opponent, rng, style: opponent.kind === "alphabeta" ? perturbationOf(rng, jitter) : UNPERTURBED };
}
function limitsOf(o) {
  return { depth: o.depth, nodes: o.nodes };
}
function houseMove(h, g) {
  const o = h.opponent;
  if (o.kind === "random") return moveText(randomMove(g.position, h.rng));
  if (o.kind === "greedy") return moveText(greedyMove(g.position, h.rng));
  return moveText(alphabetaMove(g, limitsOf(o), h.style));
}

// ../../server/scoring/numeric.ts
var LN2 = 0.6931471805599453;
var LN2_HI = 0.6931471803691238;
var LN2_LO = 19082149292705877e-26;
var SQRT2 = Math.sqrt(2);
var ELO_LN = 2.302585092994046 / 400;
var TWO_OVER_SQRT_PI = 2 / Math.sqrt(Math.PI);
var HALF_PI = Math.PI / 2;
var POW2 = (() => {
  const out = [2];
  for (let i = 1; i < 10; i++) out.push(out[i - 1] * out[i - 1]);
  return out;
})();
var BITS = (() => {
  const out = [1];
  for (let i = 1; i < 10; i++) out.push(out[i - 1] + out[i - 1]);
  return out;
})();
function ldexp(y, k) {
  let out = y;
  let left = k < 0 ? -k : k;
  for (let i = 9; i >= 0; i--) {
    const bit2 = BITS[i];
    while (left >= bit2) {
      out = k < 0 ? out / POW2[i] : out * POW2[i];
      left -= bit2;
    }
  }
  return out;
}
var EXP_TERMS = 24;
function dexp(x) {
  if (Number.isNaN(x)) return NaN;
  if (x > 709.782712893384) return Infinity;
  if (x < -745.1332191019411) return 0;
  const k = Math.round(x / LN2);
  const r = x - k * LN2_HI - k * LN2_LO;
  let s = 1;
  for (let i = EXP_TERMS; i >= 1; i--) s = 1 + r * s / i;
  return ldexp(s, k);
}
function pow10Elo(d) {
  return dexp(d * ELO_LN);
}
function tieBit(seed, a, b) {
  let h = Math.imul(seed | 0, 2654435761) ^ Math.imul(a | 0, 2246822519) ^ Math.imul(b | 0, 3266489917);
  h = Math.imul(h ^ h >>> 16, 2146121005);
  h = Math.imul(h ^ h >>> 15, 2221713035);
  h ^= h >>> 16;
  return h & 1;
}

// ../../server/scoring/schedule.ts
function openBracket(prefix, levels, levelOf, sideOf3) {
  let lo = -1;
  let hi = levels;
  for (const u of prefix) {
    const side = sideOf3(u);
    if (side === 0) return null;
    const k = levelOf(u);
    if (side > 0) lo = Math.max(lo, k);
    else hi = Math.min(hi, k);
  }
  if (lo >= hi || hi - lo < 2) return null;
  return { lo, hi };
}
function bracketPicks(bracket, width, tie) {
  const { lo, hi } = bracket;
  const span = hi - lo;
  const den = width + 1;
  const out = [];
  for (let j = 1; j <= width; j++) {
    const num = j * span;
    let q = Math.floor(num / den);
    const r = num - q * den;
    if (2 * r > den || 2 * r === den && tie(j) === 1) q += 1;
    out.push(Math.max(lo + 1, Math.min(hi - 1, lo + q)));
  }
  return out;
}
var SCHEDULE_WALK_MAX_UNITS = 1e5;
function checkWidth(width) {
  if (!Number.isSafeInteger(width) || width < 1) throw new RangeError(`a batch width of ${String(width)} is not a whole number at least 1`);
}
function foldAll(history, rule) {
  let state = rule.start();
  for (const u of history) state = rule.fold(state, u);
  return state;
}
function walkSchedule(history, width, rule, fill, first = width) {
  checkWidth(width);
  checkWidth(first);
  const units = [];
  const levels = [];
  let state = rule.start();
  for (; ; ) {
    const at = units.length;
    if (at >= rule.cap || rule.stop(state, units)) {
      const issue = at < history.length ? { unit: at, why: `the record holds ${history.length} units, but the stop fires after ${at}` } : null;
      return { levels, stopAt: at, issue, units, pending: [] };
    }
    if (at >= SCHEDULE_WALK_MAX_UNITS) throw new RangeError(`the rule's stop did not fire within ${SCHEDULE_WALK_MAX_UNITS} units`);
    const size = Math.min(at === 0 ? first : width, rule.cap - at);
    const picks = rule.pick(state, units, size);
    for (let j = 0; j < size; j++) {
      const i = units.length;
      const level = picks[j];
      let unit;
      if (i < history.length) {
        unit = history[i];
        const played = rule.levelOf(unit);
        if (played !== level) {
          levels.push(level);
          return { levels, stopAt: null, issue: { unit: i, why: `unit ${i} is at level ${played}, where the rule names level ${level}` }, units, pending: [] };
        }
      } else if (fill) {
        unit = rule.unplayed(level);
      } else {
        return { levels, stopAt: null, issue: null, units, pending: picks.slice(j) };
      }
      levels.push(level);
      units.push(unit);
      state = rule.fold(state, unit);
    }
  }
}

// ../../server/scoring/ladder.ts
var LADDER_GRID_MAX_POINTS = 20001;
function whole(x, what, min) {
  if (typeof x !== "number" || !Number.isSafeInteger(x) || x < min) throw new RangeError(`${what} ${String(x)} is not a whole number at least ${min}`);
  return x;
}
function anyWhole(x, what) {
  if (typeof x !== "number" || !Number.isSafeInteger(x)) throw new RangeError(`${what} ${String(x)} is not a whole number`);
  return x;
}
function checkLadder(ladder) {
  const { levels } = ladder;
  if (!Array.isArray(levels) || levels.length === 0) throw new RangeError("a ladder has at least one level");
  levels.forEach((r, k) => {
    anyWhole(r, `level ${k}'s rating`);
    if (k > 0 && !(r > levels[k - 1])) throw new RangeError(`level ${k}'s rating ${r} is not above level ${k - 1}'s ${levels[k - 1]}`);
  });
  whole(ladder.drawElo, "the draw width", 1);
  whole(ladder.advantageElo, "the first-mover edge", 0);
  anyWhole(ladder.prior?.mean, "the prior mean");
  whole(ladder.prior?.sd, "the prior sd", 0);
  whole(ladder.grid?.step, "the grid step", 1);
  whole(ladder.grid?.margin, "the grid margin", 0);
  const points = Math.floor((levels[levels.length - 1] - levels[0] + 2 * ladder.grid.margin) / ladder.grid.step) + 1;
  if (points > LADDER_GRID_MAX_POINTS) throw new RangeError(`the grid has ${points} points, more than ${LADDER_GRID_MAX_POINTS}`);
}
function checkUnit(u, i, levels) {
  if (u === null || typeof u !== "object") throw new TypeError(`unit ${i} is not an object`);
  whole(u.level, `unit ${i}'s level`, 0);
  if (u.level >= levels) throw new RangeError(`unit ${i}'s level ${u.level} is not one of the ladder's ${levels}`);
  if (!(u.outcome === 0 || u.outcome === 1 || u.outcome === 2 || u.outcome === null)) throw new RangeError(`unit ${i}'s outcome ${String(u.outcome)} is not 0, 1, 2 or null`);
  if (u.white !== void 0 && typeof u.white !== "boolean") throw new TypeError(`unit ${i}'s white ${String(u.white)} is not a boolean`);
}
function checkHistory(history, ladder) {
  if (!Array.isArray(history)) throw new TypeError("a record is an array of units");
  history.forEach((u, i) => checkUnit(u, i, ladder.levels.length));
}
function checkTarget(t) {
  whole(t?.halfWidth, "the half-width", 1);
  if (typeof t.z !== "number" || !Number.isFinite(t.z) || !(t.z > 0)) throw new RangeError(`z ${String(t.z)} is not a finite number above 0`);
  whole(t.minUnits, "the fewest units", 0);
  whole(t.maxUnits, "the unit cap", 1);
  whole(t.saturation, "the saturation run", 0);
  const f = t.futility;
  if (f !== void 0 && f !== null) {
    if (typeof f !== "object") throw new TypeError(`the futility stop ${String(f)} is not an object`);
    anyWhole(f.line, "the futility line");
    if (typeof f.z !== "number" || !Number.isFinite(f.z) || !(f.z > 0)) throw new RangeError(`the futility z ${String(f.z)} is not a finite number above 0`);
    whole(f.minUnits, "the futility stop's fewest units", 1);
  }
}
function checkPlan(plan) {
  checkWidth(plan?.width);
  checkTarget(plan.target);
}
var MODELS = /* @__PURE__ */ new Map();
var MODELS_MAX = 64;
function modelOf(ladder) {
  checkLadder(ladder);
  const key = JSON.stringify([ladder.levels, ladder.drawElo, ladder.advantageElo, ladder.prior.mean, ladder.prior.sd, ladder.grid.step, ladder.grid.margin]);
  const hit = MODELS.get(key);
  if (hit !== void 0) return hit;
  const levels = Object.freeze([...ladder.levels]);
  const base = levels[0];
  const { step, margin } = ladder.grid;
  const lo = base - margin;
  const points = Math.floor((levels[levels.length - 1] - base + 2 * margin) / step) + 1;
  const xs = new Float64Array(points);
  const prior = new Float64Array(points);
  const { mean, sd } = ladder.prior;
  for (let g = 0; g < points; g++) {
    const r = lo + g * step;
    xs[g] = pow10Elo(r - base);
    if (sd === 0) prior[g] = 1;
    else {
      const d = (r - mean) / sd;
      prior[g] = dexp(-(d * d) / 2);
    }
  }
  if (!prior.some((w) => w > 0)) throw new RangeError(`the prior N(${mean}, ${sd}) puts no weight on the grid`);
  const as = new Float64Array(levels.map((r) => pow10Elo(r - base)));
  const model = { levels, lo, step, xs, as, theta: pow10Elo(ladder.drawElo), edge: pow10Elo(ladder.advantageElo), prior };
  if (MODELS.size >= MODELS_MAX) MODELS.clear();
  MODELS.set(key, model);
  return model;
}
function probability(x, a, theta, edge, unit) {
  let xe = x;
  let ae = a;
  if (unit.white === true) xe = x * edge;
  else if (unit.white === false) ae = a * edge;
  const o = unit.outcome;
  if (o === 2) return xe / (xe + theta * ae);
  if (o === 1) return (theta * theta - 1) * xe * ae / ((xe + theta * ae) * (ae + theta * xe));
  return ae / (ae + theta * xe);
}
function foldUnit(model, w, unit) {
  const a = model.as[unit.level];
  let top = 0;
  for (let g = 0; g < w.length; g++) {
    const v = w[g] * probability(model.xs[g], a, model.theta, model.edge, unit);
    w[g] = v;
    if (v > top) top = v;
  }
  if (!(top > 0) || !Number.isFinite(top)) throw new RangeError("the posterior lost all its weight");
  for (let g = 0; g < w.length; g++) w[g] = w[g] / top;
  return w;
}
function quantileOf(model, w, total, q) {
  const target = q * total;
  let cum = 0;
  for (let g = 0; g < w.length; g++) {
    const wg = w[g];
    const next = cum + wg;
    if (wg > 0 && next >= target) return model.lo + g * model.step - model.step / 2 + model.step * (target - cum) / wg;
    cum = next;
  }
  return model.lo + (w.length - 1) * model.step + model.step / 2;
}
function totalOf(w) {
  let total = 0;
  for (let g = 0; g < w.length; g++) total += w[g];
  return total;
}
function sdOf(model, w) {
  const total = totalOf(w);
  let m = 0;
  for (let g = 0; g < w.length; g++) m += w[g] * (model.lo + g * model.step);
  m = m / total;
  let v = 0;
  for (let g = 0; g < w.length; g++) {
    const d = model.lo + g * model.step - m;
    v += w[g] * d * d;
  }
  return Math.sqrt(v / total);
}
function nearestLevel(levels, target, seed, at, j) {
  let best = 0;
  let bestGap = Math.abs(levels[0] - target);
  for (let k = 1; k < levels.length; k++) {
    const gap = Math.abs(levels[k] - target);
    if (gap < bestGap) {
      best = k;
      bestGap = gap;
    } else if (gap === bestGap) {
      if (tieBit(seed, at, j) === 1) best = k;
    }
  }
  return best;
}
function sideOf(u) {
  return u.outcome === 2 ? 1 : u.outcome === 1 ? 0 : -1;
}
function picksOf(model, w, prefix, width, seed) {
  const at = prefix.length;
  const bracket = openBracket(prefix, model.levels.length, (u) => u.level, sideOf);
  if (bracket !== null) return bracketPicks(bracket, width, (j) => tieBit(seed, at, j));
  const total = totalOf(w);
  const out = [];
  for (let j = 1; j <= width; j++) out.push(nearestLevel(model.levels, quantileOf(model, w, total, j / (width + 1)), seed, at, j));
  return out;
}
function stopOf(model, w, prefix, target) {
  const units = prefix.length;
  const sd = sdOf(model, w);
  const result = (reason) => ({ stop: reason !== null, reason, units, sd });
  if (units >= target.maxUnits) return result("cap");
  const run = target.saturation;
  if (run > 0 && units >= run) {
    const top = model.levels.length - 1;
    const tail = prefix.slice(units - run);
    if (tail.every((u) => u.level === top && u.outcome === 2)) return result("ceiling");
    if (tail.every((u) => u.level === 0 && (u.outcome === 0 || u.outcome === null))) return result("floor");
  }
  const f = target.futility;
  if (f !== void 0 && f !== null && units >= f.minUnits && quantileOf(model, w, totalOf(w), 0.5) + f.z * sd < f.line) return result("futility");
  if (units >= target.minUnits && target.z * sd <= target.halfWidth) return result("precision");
  return result(null);
}
function ruleOf(model, seed, target) {
  return {
    start: () => Float64Array.from(model.prior),
    fold: (w, u) => foldUnit(model, w, u),
    pick: (w, prefix, width) => picksOf(model, w, prefix, width, seed),
    stop: (w, prefix) => target === null ? false : stopOf(model, w, prefix, target).stop,
    levelOf: (u) => u.level,
    unplayed: (level) => ({ level, outcome: null }),
    cap: target === null ? Infinity : target.maxUnits
  };
}
function checkSeed(seed) {
  if (!Number.isSafeInteger(seed)) throw new RangeError(`the seed ${String(seed)} is not a whole number`);
}
function posteriorOf(history, ladder) {
  const model = modelOf(ladder);
  checkHistory(history, ladder);
  return { model, w: foldAll(history, ruleOf(model, 0, null)) };
}
function stopNow(history, ladder, target) {
  checkTarget(target);
  const { model, w } = posteriorOf(history, ladder);
  return stopOf(model, w, history, target);
}
function ladderSchedule(history, ladder, seed, plan) {
  checkSeed(seed);
  checkPlan(plan);
  const model = modelOf(ladder);
  checkHistory(history, ladder);
  return walkSchedule(history, plan.width, ruleOf(model, seed, plan.target), false);
}
function ladderNextBatch(history, ladder, seed, plan) {
  const walk = ladderSchedule(history, ladder, seed, plan);
  if (walk.issue !== null) throw new RangeError(walk.issue.why);
  const stop = stopNow(history, ladder, plan.target);
  if (walk.stopAt !== null) return { stop, levels: [] };
  return { stop: { ...stop, stop: false, reason: null }, levels: walk.pending };
}
function ladderSettle(history, ladder, seed, plan) {
  checkSeed(seed);
  checkPlan(plan);
  const model = modelOf(ladder);
  checkHistory(history, ladder);
  const walk = walkSchedule(history, plan.width, ruleOf(model, seed, plan.target), true);
  if (walk.issue !== null) throw new RangeError(walk.issue.why);
  return walk.units;
}

// src/shared/start.ts
var HANDICAP_SQUARES = Object.freeze(["a1", "c1", "e1", "g1"]);
function checkHandicap(handicap) {
  if (!Array.isArray(handicap)) throw new TypeError("a handicap is a list of squares");
  let last = -1;
  for (const s of handicap) {
    const at = HANDICAP_SQUARES.indexOf(s);
    if (at < 0) throw new RangeError(`a handicap names ${String(s)}, not one of Black's back-rank squares ${HANDICAP_SQUARES.join(" ")}`);
    if (at <= last) throw new RangeError(`a handicap names its squares once each, in the order ${HANDICAP_SQUARES.join(" ")}`);
    last = at;
  }
}
function handicapSquareOf(name, colour) {
  const sq = squareOf(name);
  if (sq < 0) throw new RangeError(`${name} is not a dark square`);
  return colour === "black" ? name : squareName(31 - sq);
}
function startPositionOf(handicap, colour) {
  checkHandicap(handicap);
  if (handicap.length === 0) return START_POSITION;
  const squares = START_POSITION.split(" ")[0].split("");
  for (const name of handicap) squares[squareOf(handicapSquareOf(name, colour))] = ".";
  return `${squares.join("")}${START_POSITION.slice(32)}`;
}
function ballotFits(ballot2, handicap, colour) {
  const g = new Game(startPositionOf(handicap, colour), PLY_CAP);
  for (const m of ballot2.moves) if (!g.play(m)) return false;
  return true;
}

// src/shared/trial.ts
var STOP_REASONS = Object.freeze(["cap", "ceiling", "floor", "futility", "precision"]);
var SCHEDULE_SEED_LIMIT = 2 ** 32;
var LEVEL_ID = /^[a-z0-9][a-z0-9+-]*$/i;
var KINDS = Object.freeze(["random", "greedy", "alphabeta"]);
function ladderOf(spec) {
  const l = spec.ladder;
  return { levels: l.levels.map((v) => v.rating), drawElo: l.draw_elo, advantageElo: l.advantage_elo, prior: { mean: l.prior.mean, sd: l.prior.sd }, grid: { step: l.grid.step, margin: l.grid.margin } };
}
function planOf(spec) {
  const t = spec.plan.target;
  const f = t.futility;
  return { width: spec.plan.width, target: { halfWidth: t.half_width, z: t.z, minUnits: t.min_units, maxUnits: t.max_units, saturation: t.saturation, futility: f === null ? null : { line: f.line, z: f.z, minUnits: f.min_units } } };
}
function isPractice(spec) {
  return spec.plan.target.futility !== null;
}
function maxGamesOf(spec) {
  return spec.plan.target.max_units;
}
function colourOfGame(spec, game) {
  const first = COLOURS.indexOf(spec.first_colour);
  return COLOURS[(first + game - 1) % COLOURS.length];
}
function unitOf(spec, p) {
  if (p.outcome === null) return { level: p.slot.level, outcome: null };
  return { level: p.slot.level, outcome: p.outcome, white: p.slot.colour === spec.ladder.advantage_colour };
}
function slotOf(spec, game, level, earlier) {
  const lv = spec.ladder.levels[level];
  if (lv === void 0) throw new RangeError(`level ${level} is not one of the ladder's ${spec.ladder.levels.length}`);
  const colour = colourOfGame(spec, game);
  const taken = new Set(earlier.map((s) => s.ballot.id));
  for (const id of spec.ballots) {
    if (taken.has(id)) continue;
    const b = BOOK.find((x) => x.id === id);
    if (ballotFits(b, lv.handicap, colour)) return { game, level, colour, ballot: b, start_position: startPositionOf(lv.handicap, colour) };
  }
  throw new RangeError(`game ${game}: no ballot of the instance is left for ${lv.id} with ${colour}`);
}
function nextSlot(spec, played) {
  const next = ladderNextBatch(
    played.map((p) => unitOf(spec, p)),
    ladderOf(spec),
    spec.schedule_seed,
    planOf(spec)
  );
  if (next.stop.stop) return { stop: next.stop, slot: null };
  const level = next.levels[0];
  if (level === void 0) throw new Error("the schedule named no next level");
  return {
    stop: next.stop,
    slot: slotOf(
      spec,
      played.length + 1,
      level,
      played.map((p) => p.slot)
    )
  };
}
function settleSlots(spec, played) {
  const units = ladderSettle(
    played.map((p) => unitOf(spec, p)),
    ladderOf(spec),
    spec.schedule_seed,
    planOf(spec)
  );
  const slots = [...played.map((p) => p.slot)];
  const out = [...played];
  for (let i = played.length; i < units.length; i += 1) {
    const s = slotOf(spec, i + 1, units[i].level, slots);
    slots.push(s);
    out.push({ slot: s, outcome: null });
  }
  return out;
}
function trialStop(spec, record) {
  const s = stopNow(
    record.map((p) => unitOf(spec, p)),
    ladderOf(spec),
    planOf(spec).target
  );
  if (s.reason === null) throw new RangeError(`the stop has not fired after ${record.length} games`);
  return s.reason;
}
function checkTrialSpec(spec, what) {
  if (!Number.isSafeInteger(spec.schedule_seed) || spec.schedule_seed < 0 || spec.schedule_seed >= SCHEDULE_SEED_LIMIT) throw new RangeError(`${what}: schedule_seed is not a whole number from 0 to 2^32 - 1`);
  if (!COLOURS.includes(spec.first_colour)) throw new RangeError(`${what}: first_colour is not black or white`);
  const ids = BOOK.map((b) => b.id);
  if (!Array.isArray(spec.ballots) || spec.ballots.length !== ids.length || [...spec.ballots].sort().join(",") !== [...ids].sort().join(",")) throw new RangeError(`${what}: ballots are not the deck's ${ids.length} ballots, each once`);
  const levels = spec.ladder.levels;
  if (!Array.isArray(levels) || levels.length === 0) throw new RangeError(`${what}: the ladder has no level`);
  if (!COLOURS.includes(spec.ladder.advantage_colour)) throw new RangeError(`${what}: advantage_colour is not black or white`);
  const seen = /* @__PURE__ */ new Set();
  levels.forEach((lv, k) => {
    const at = `${what}: level ${k}`;
    if (typeof lv.id !== "string" || !LEVEL_ID.test(lv.id) || seen.has(lv.id)) throw new RangeError(`${at}: id ${String(lv.id)} is not a fresh level id`);
    seen.add(lv.id);
    if (typeof lv.name !== "string" || lv.name.length === 0) throw new RangeError(`${at}: no name`);
    if (!KINDS.includes(lv.kind)) throw new RangeError(`${at}: kind ${String(lv.kind)}`);
    if (!Number.isSafeInteger(lv.depth) || lv.depth < 0 || !Number.isSafeInteger(lv.nodes) || lv.nodes < 0) throw new RangeError(`${at}: depth ${String(lv.depth)} and nodes ${String(lv.nodes)} are not whole numbers`);
    if (lv.kind === "alphabeta" !== lv.depth > 0) throw new RangeError(`${at}: an alphabeta level searches to a depth above 0, and no other kind searches`);
    checkHandicap(lv.handicap);
    if (!Number.isSafeInteger(lv.rating)) throw new RangeError(`${at}: rating ${String(lv.rating)} is not a whole number`);
    if (k > 0 && !(lv.rating > levels[k - 1].rating)) throw new RangeError(`${at}: rating ${lv.rating} is not above level ${k - 1}'s ${levels[k - 1].rating}`);
  });
  const ladder = ladderOf(spec);
  const plan = planOf(spec);
  ladderNextBatch([], ladder, spec.schedule_seed, plan);
  const games = plan.target.maxUnits;
  for (const lv of levels) {
    for (const c of COLOURS) {
      const fit = BOOK.filter((o) => ballotFits(o, lv.handicap, c)).length;
      if (fit < games) throw new RangeError(`${what}: ${lv.id} with ${c} fits ${fit} ballots, fewer than the ${games} games of a trial`);
    }
  }
}

// src/shared/files.ts
var GAUNTLET_FILE = "gauntlet.json";
var STATE_FILE = "state.json";
var TRANSCRIPT_FILE = "transcript.ndjson";
var GAUNTLET_SCHEMA = "tiny-engine/checkers-gauntlet/v2";
var STATE_SCHEMA = "tiny-engine/checkers-state/v2";
var HOUSE_TRIAL_SEED_BYTES = 32;
function jsonObject(name, text2) {
  let v;
  try {
    v = JSON.parse(text2);
  } catch (err) {
    throw new Error(`${name} is not JSON: ${err.message}`);
  }
  if (!isObject(v)) throw new Error(`${name} is not a JSON object`);
  return v;
}
function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function exactKeys(name, o, keys) {
  const got = Object.keys(o).sort();
  const want = [...keys].sort();
  if (got.join(",") !== want.join(",")) throw new Error(`${name} holds the keys ${got.join(", ")}, not ${want.join(", ")}`);
}
function count(name, o, key, min = 0) {
  const v = o[key];
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min) throw new Error(`${name}: ${key} is not an integer of at least ${min}`);
  return v;
}
function integer(name, o, key) {
  const v = o[key];
  if (typeof v !== "number" || !Number.isSafeInteger(v)) throw new Error(`${name}: ${key} is not an integer`);
  return v;
}
function finiteNumber(name, o, key) {
  const v = o[key];
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${name}: ${key} is not a number`);
  return v;
}
function oneOf(name, o, key, values) {
  const v = o[key];
  if (!values.includes(v)) throw new Error(`${name}: ${key} is not one of ${values.join(", ")}`);
  return v;
}
function text(name, o, key) {
  const v = o[key];
  if (typeof v !== "string") throw new Error(`${name}: ${key} is not a string`);
  return v;
}
function object(name, o, key, keys) {
  const v = o[key];
  if (!isObject(v)) throw new Error(`${name}: ${key} is not an object`);
  exactKeys(`${name}.${key}`, v, keys);
  return v;
}
var SEED_HEX = /^[0-9a-f]{64}$/;
var KINDS2 = ["random", "greedy", "alphabeta"];
var LEVEL_KEYS = ["id", "name", "kind", "depth", "nodes", "handicap", "rating"];
function levelSpec(name, v) {
  if (!isObject(v)) throw new Error(`${name} is not an object`);
  exactKeys(name, v, LEVEL_KEYS);
  const h = v.handicap;
  if (!Array.isArray(h) || !h.every((s) => typeof s === "string")) throw new Error(`${name}: handicap is not a list of squares`);
  return { id: text(name, v, "id"), name: text(name, v, "name"), kind: oneOf(name, v, "kind", KINDS2), depth: count(name, v, "depth"), nodes: count(name, v, "nodes"), handicap: [...h], rating: integer(name, v, "rating") };
}
var TRIAL_KEYS = ["schedule_seed", "first_colour", "ballots", "ladder", "plan"];
function trialSpec(name, o) {
  const l = object(name, o, "ladder", ["levels", "draw_elo", "advantage_elo", "advantage_colour", "prior", "grid"]);
  const ln = `${name}.ladder`;
  if (!Array.isArray(l.levels)) throw new Error(`${ln}: levels is not a list`);
  const prior = object(ln, l, "prior", ["mean", "sd"]);
  const grid = object(ln, l, "grid", ["step", "margin"]);
  const ladder = {
    levels: l.levels.map((v, i) => levelSpec(`${ln}.levels[${i}]`, v)),
    draw_elo: count(ln, l, "draw_elo", 1),
    advantage_elo: count(ln, l, "advantage_elo"),
    advantage_colour: oneOf(ln, l, "advantage_colour", COLOURS),
    prior: { mean: integer(`${ln}.prior`, prior, "mean"), sd: count(`${ln}.prior`, prior, "sd") },
    grid: { step: count(`${ln}.grid`, grid, "step", 1), margin: count(`${ln}.grid`, grid, "margin") }
  };
  const p = object(name, o, "plan", ["width", "target"]);
  const pn = `${name}.plan`;
  const t = object(pn, p, "target", ["half_width", "z", "min_units", "max_units", "saturation", "futility"]);
  const tn = `${pn}.target`;
  let futility = null;
  if (t.futility !== null) {
    const fv = object(tn, t, "futility", ["line", "z", "min_units"]);
    const fn = `${tn}.futility`;
    futility = { line: integer(fn, fv, "line"), z: finiteNumber(fn, fv, "z"), min_units: count(fn, fv, "min_units", 1) };
  }
  const plan = {
    width: count(pn, p, "width", 1),
    target: { half_width: count(tn, t, "half_width", 1), z: finiteNumber(tn, t, "z"), min_units: count(tn, t, "min_units"), max_units: count(tn, t, "max_units", 1), saturation: count(tn, t, "saturation"), futility }
  };
  const ballots = o.ballots;
  if (!Array.isArray(ballots) || !ballots.every((x) => typeof x === "string")) throw new Error(`${name}: ballots is not a list of ids`);
  const spec = { schedule_seed: count(name, o, "schedule_seed"), first_colour: oneOf(name, o, "first_colour", COLOURS), ballots: [...ballots], ladder, plan };
  checkTrialSpec(spec, name);
  return spec;
}
var GAUNTLET_KEYS = ["schema", ...TRIAL_KEYS, "house_seed", "max_plies", "move_limit_ms", "clock_ms"];
function parseGauntletFile(source) {
  const name = GAUNTLET_FILE;
  const o = jsonObject(name, source);
  exactKeys(name, o, GAUNTLET_KEYS);
  if (o.schema !== GAUNTLET_SCHEMA) throw new Error(`${name}: schema is not ${GAUNTLET_SCHEMA}`);
  if (typeof o.house_seed !== "string" || !SEED_HEX.test(o.house_seed)) throw new Error(`${name}: house_seed is not 64 lowercase hex characters`);
  return {
    schema: GAUNTLET_SCHEMA,
    ...trialSpec(name, o),
    house_seed: o.house_seed,
    max_plies: count(name, o, "max_plies", BALLOT_PLIES + 1),
    move_limit_ms: count(name, o, "move_limit_ms", 1),
    clock_ms: count(name, o, "clock_ms", 1)
  };
}
var REFERENCE_KEYS = ["schema", ...TRIAL_KEYS, "scored", "max_plies", "elo_floor", "elo_prior_draws", "elo_prior_games"];
function jsonText(v) {
  return `${JSON.stringify(v, null, 2)}
`;
}

// src/server/match.ts
import { createHash } from "node:crypto";

// src/shared/stream.ts
import { createHmac } from "node:crypto";
var Stream = class {
  key;
  label;
  block = 0;
  buf = Buffer.alloc(0);
  pos = 0;
  constructor(seedHex, label) {
    if (!/^[0-9a-f]{64}$/.test(seedHex)) throw new RangeError("a stream is seeded by 64 lowercase hex characters");
    this.key = Buffer.from(seedHex, "hex");
    this.label = label;
  }
  byte() {
    if (this.pos === this.buf.length) {
      this.buf = createHmac("sha256", this.key).update(`${this.label}/${this.block}`).digest();
      this.block += 1;
      this.pos = 0;
    }
    const b = this.buf[this.pos];
    this.pos += 1;
    return b;
  }
  /** A uniform integer in [0, n), 1 <= n <= 2^32, by rejection over 32-bit words. */
  int(n) {
    if (!Number.isSafeInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError(`int(n) takes n from 1 to 2^32, got ${n}`);
    const limit = Math.floor(2 ** 32 / n) * n;
    for (; ; ) {
      const w = (this.byte() << 24 >>> 0) + (this.byte() << 16) + (this.byte() << 8) + this.byte();
      if (w < limit) return w % n;
    }
  }
  pick(items) {
    if (items.length === 0) throw new RangeError("pick from an empty list");
    return items[this.int(items.length)];
  }
};

// src/server/match.ts
var HOUSE_TRIAL_LABEL = "tiny-engine/house-trial-seed/v1";
function houseKeyOf(houseSeed, houseTrialSeed) {
  const hex = /^[0-9a-f]{64}$/;
  if (!hex.test(houseSeed)) throw new RangeError("the house seed is not 64 lowercase hex characters");
  if (houseTrialSeed === null) return houseSeed;
  if (!hex.test(houseTrialSeed)) throw new RangeError(`a house seed of the trial is ${HOUSE_TRIAL_SEED_BYTES} bytes as 64 lowercase hex characters`);
  return createHash("sha256").update(HOUSE_TRIAL_LABEL, "ascii").update(Buffer.of(0)).update(Buffer.from(houseSeed, "hex")).update(Buffer.from(houseTrialSeed, "hex")).digest("hex");
}
function refuse(status, error, message) {
  return { status, body: { error, message } };
}
var outcomeOf = (ending, colour) => {
  const points = pointsFor(ending.result, colour);
  return points === 1 ? "win" : points === 0 ? "loss" : "draw";
};
var slotOutcomeOf = (ending, slot) => {
  const points = pointsFor(ending.result, slot.colour);
  return points === 1 ? 2 : points === 0 ? 0 : 1;
};
var sideOf2 = (colour) => colour === "black" ? BLACK : WHITE;
var Gauntlet = class {
  file;
  clock;
  /** Every game started, in order; the last is the game in play unless it is over. */
  games = [];
  /** True once the schedule's stop has fired: every game is over and none follows. */
  finished = false;
  events = [];
  /** The entry's thinking so far, every wait it answered, in milliseconds. */
  used = 0;
  /** The entry's think time behind the last /move, /resign or /game for the game in play (the call log's), or null. */
  lastThinkMs = null;
  /** The house seed of the trial: a practice trial's (the export's `house_trial_seed`), null on a scored instance. */
  houseTrialSeed;
  /** Every house game's key (houseKeyOf). */
  houseKey;
  /**
   * `houseTrialSeed`: on a practice instance the house seed of the trial, which it must be given (src/server/main.ts
   * draws it from the OS's randomness as it starts); on a scored instance null, which it must be.
   */
  constructor(file, clock, houseTrialSeed = null) {
    if (file.max_plies !== MAX_PLIES) throw new Error(`the gauntlet's ply cap ${file.max_plies} is not this env's ${MAX_PLIES}`);
    if (isPractice(file) && houseTrialSeed === null) throw new Error("a practice instance's house plays from the house seed of the trial, and none was given");
    if (!isPractice(file) && houseTrialSeed !== null) throw new Error("a scored instance's house plays from its sealed house seed alone, and a house seed of the trial was given");
    this.file = file;
    this.clock = clock;
    this.houseTrialSeed = houseTrialSeed;
    this.houseKey = houseKeyOf(file.house_seed, houseTrialSeed);
    nextSlot(file, []);
  }
  /** What is left of the entry's clock, in milliseconds, as of the last wait it answered. */
  clockLeftMs() {
    return Math.max(0, this.file.clock_ms - this.used);
  }
  refused(path, a) {
    this.events.push({ kind: "refused", path, status: a.status, error: String(a.body.error) });
    return a;
  }
  /** The finished games, as the schedule reads them. */
  playedSlots() {
    return this.games.filter((pl) => pl.ending !== null).map((pl) => ({ slot: pl.slot, outcome: slotOutcomeOf(pl.ending, pl.slot) }));
  }
  /** The game in play, or null when there is none (before the first game, between games, after the last). */
  inPlayGame() {
    const pl = this.games.at(-1);
    return pl !== void 0 && pl.ending === null ? pl : null;
  }
  /** The house's move in the game in play, then whether that ended it. */
  houseReply(pl) {
    const g = pl.game;
    const m = houseMove(pl.house, g);
    if (!g.play(m)) throw new Error(`game ${pl.slot.game}: the house played ${m}, not a legal move`);
    pl.ending = gameEnding(g);
    return m;
  }
  finish(pl, ending) {
    pl.ending = ending;
    this.events.push({ kind: "end", game: pl.slot.game, result: ending.result, outcome: outcomeOf(ending, pl.slot.colour), reason: ending.reason, plies: pl.game.moves.length });
    pl.last = nextSlot(this.file, this.playedSlots()).slot === null;
  }
  /** The next game the schedule names, started; or null once its stop has fired. */
  startNext() {
    const { slot } = nextSlot(this.file, this.playedSlots());
    if (slot === null) {
      this.finished = true;
      return null;
    }
    const lv = this.file.ladder.levels[slot.level];
    const stream = new Stream(this.houseKey, `game/${slot.game}`);
    const house = houseOf({ id: lv.id, name: lv.name, kind: lv.kind, depth: lv.depth, nodes: lv.nodes }, (n) => stream.int(n));
    const g = new Game(slot.start_position, this.file.max_plies);
    const pl = { slot, house, game: g, ending: null, last: null, servedAt: 0 };
    this.games.push(pl);
    for (const m of slot.ballot.moves) if (!g.play(m)) throw new Error(`game ${slot.game}: the ballot's ${m} is not legal`);
    let reply = null;
    pl.ending = gameEnding(g);
    if (pl.ending === null && g.position.side !== sideOf2(slot.colour)) reply = this.houseReply(pl);
    this.events.push({ kind: "start", game: slot.game, level: slot.level, opponent: lv.id, colour: slot.colour, ballot: slot.ballot.id, start_position: slot.start_position, house_move: reply });
    if (pl.ending !== null) this.finish(pl, pl.ending);
    else if (this.clockLeftMs() <= 0) this.finish(pl, { result: lossFor(slot.colour), reason: "time" });
    pl.servedAt = this.clock();
    return pl;
  }
  /**
   * The entry's wait on the game in play, up to now: whether it ran past the move limit or what is left of the clock,
   * in which case the game is lost on time. With `answered` (a legal /move, a /resign) the wait is added to the clock,
   * as it is when it loses the game; a /game asking after the game in play, or an illegal move, only looks.
   */
  overTime(pl, answered) {
    const think = this.clock() - pl.servedAt;
    this.lastThinkMs = Math.round(think);
    const late = think > this.file.move_limit_ms || think > this.clockLeftMs();
    if (late || answered) this.used += think;
    if (!late) return false;
    this.finish(pl, { result: lossFor(pl.slot.colour), reason: "time" });
    return true;
  }
  /** The answer about a game: where it stands, and how it ended once over (generator/instance.ts renderBrief's fields). */
  view(pl) {
    const g = pl.game;
    const e = pl.ending;
    const lv = this.file.ladder.levels[pl.slot.level];
    return {
      status: 200,
      body: {
        game: pl.slot.game,
        games: maxGamesOf(this.file),
        level: pl.slot.level,
        opponent: lv.id,
        opponent_name: lv.name,
        opponent_rating: lv.rating,
        handicap: [...lv.handicap],
        colour: pl.slot.colour,
        ballot: { id: pl.slot.ballot.id, name: pl.slot.ballot.name, moves: [...pl.slot.ballot.moves] },
        start_position: pl.slot.start_position,
        moves: [...g.moves],
        position: g.position.text(),
        plies: g.moves.length,
        no_capture_plies: g.position.quiet,
        last_move: g.moves.at(-1) ?? null,
        status: e === null ? "your_move" : "over",
        legal_moves: e === null ? g.position.legalMoves().map(moveText) : [],
        result: e?.result ?? null,
        outcome: e === null ? null : outcomeOf(e, pl.slot.colour),
        reason: e?.reason ?? null,
        next_game: e === null || pl.last === true ? null : pl.slot.game + 1,
        move_limit_ms: this.file.move_limit_ms,
        clock_ms: this.file.clock_ms,
        clock_left_ms: Math.floor(this.clockLeftMs()),
        max_plies: this.file.max_plies
      }
    };
  }
  done() {
    const { stop, games: records } = this.state();
    return {
      status: 200,
      body: {
        status: "done",
        stop,
        games: records.length,
        wins: records.filter((r) => r.outcome === "win").length,
        draws: records.filter((r) => r.outcome === "draw").length,
        losses: records.filter((r) => r.outcome === "loss").length
      }
    };
  }
  body(o) {
    return o !== null && typeof o === "object" && !Array.isArray(o) ? o : null;
  }
  /** The game in play's checks a /move and a /resign share; the game, or why the request is refused. */
  inPlay(path, b) {
    if (this.finished || this.games.at(-1)?.last === true) return this.refused(path, refuse(409, "done", "every game is over"));
    const pl = this.inPlayGame();
    if (pl === null) return this.refused(path, refuse(409, "not_started", `game ${this.games.length + 1} has not started: POST /game first`));
    if (b.game !== pl.slot.game) return this.refused(path, refuse(409, "wrong_game", `the game in play is game ${pl.slot.game}`));
    return pl;
  }
  game(input) {
    if (this.body(input) === null) return this.refused("/game", refuse(400, "bad_request", "the body is {}"));
    if (this.finished) return this.done();
    this.lastThinkMs = null;
    const pl = this.inPlayGame();
    if (pl !== null) {
      this.overTime(pl, false);
      return this.view(pl);
    }
    const next = this.startNext();
    if (next === null) return this.done();
    return this.view(next);
  }
  move(input) {
    const b = this.body(input);
    if (b === null || !Number.isSafeInteger(b.game) || typeof b.move !== "string") return this.refused("/move", refuse(400, "bad_request", 'the body is {"game": <n>, "move": "<move>"}'));
    const pl = this.inPlay("/move", b);
    if (!("slot" in pl)) return pl;
    const g = pl.game;
    const move = b.move;
    if (g.position.parseMove(move) === null) {
      if (this.overTime(pl, false)) return this.view(pl);
      return this.refused("/move", refuse(400, "illegal_move", `${JSON.stringify(move.slice(0, 24))} is not a legal move in game ${pl.slot.game}: send one of legal_moves, the squares its piece stands on in turn run together (c3d4, a3c5e7)`));
    }
    if (this.overTime(pl, true)) return this.view(pl);
    if (!g.play(move)) throw new Error(`game ${pl.slot.game}: ${move} was legal, then not`);
    const ply = g.moves.length;
    let house = null;
    pl.ending = gameEnding(g);
    if (pl.ending === null) house = this.houseReply(pl);
    this.events.push({ kind: "move", game: pl.slot.game, ply, move, house_move: house });
    if (pl.ending !== null) this.finish(pl, pl.ending);
    else pl.servedAt = this.clock();
    return this.view(pl);
  }
  resign(input) {
    const b = this.body(input);
    if (b === null || !Number.isSafeInteger(b.game)) return this.refused("/resign", refuse(400, "bad_request", 'the body is {"game": <n>}'));
    const pl = this.inPlay("/resign", b);
    if (!("slot" in pl)) return pl;
    if (!this.overTime(pl, true)) this.finish(pl, { result: lossFor(pl.slot.colour), reason: "resigned" });
    return this.view(pl);
  }
  /**
   * export/state.json (StateFile): the house seed of the trial (null on a scored instance), every game started, a game
   * still in play abandoned (a loss), then the games the schedule still names, never started (shared/trial.ts
   * settleSlots), unplayed: the whole trial to its stop at any moment, with the stop's reason on that completed record
   * (trialStop).
   */
  state() {
    const started = this.games.map((pl) => ({ slot: pl.slot, outcome: pl.ending === null ? 0 : slotOutcomeOf(pl.ending, pl.slot) }));
    const all = settleSlots(this.file, started);
    const games = all.map((p, i) => {
      const s = p.slot;
      const lv = this.file.ladder.levels[s.level];
      const base = { game: s.game, level: s.level, opponent: lv.id, colour: s.colour, ballot: s.ballot.id, start_position: s.start_position };
      const pl = this.games[i];
      if (pl === void 0) return { ...base, moves: [], result: lossFor(s.colour), outcome: "loss", reason: "unplayed" };
      const moves = [...pl.game.moves];
      if (pl.ending === null) return { ...base, moves, result: lossFor(s.colour), outcome: "loss", reason: "abandoned" };
      return { ...base, moves, result: pl.ending.result, outcome: outcomeOf(pl.ending, s.colour), reason: pl.ending.reason };
    });
    return { schema: STATE_SCHEMA, house_trial_seed: this.houseTrialSeed, stop: trialStop(this.file, all), games };
  }
  /** export/transcript.ndjson: one JSON line per answered start, move and end and per refusal, in order. */
  transcriptText() {
    return this.events.map((e) => `${JSON.stringify(e)}
`).join("");
  }
};

// src/server/main.ts
var READY_SCHEMA = "tiny-engine/ready/v1";
var GAME_PATH = "/game";
var MOVE_PATH = "/move";
var RESIGN_PATH = "/resign";
var MAX_BODY_BYTES = 65536;
var KEEP_ALIVE_MS = 6 * MOVE_LIMIT_MS;
var HEADERS_TIMEOUT_MS = KEEP_ALIVE_MS + 5e3;
var env = process.env;
var processDriver = env.MAKEFUN_STATE_DIR !== void 0 && env.MAKEFUN_STATE_DIR !== "";
var dataDir = env.MAKEFUN_ENV_DATA_DIR || "/env-data";
var stateDir = processDriver ? env.MAKEFUN_STATE_DIR : "/state";
function writeAtomic(file, text2) {
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, text2);
  renameSync(tmp, file);
}
function pathOf(target) {
  try {
    return new URL(target, "http://env").pathname;
  } catch {
    return null;
  }
}
function send(res, a) {
  const body = `${JSON.stringify(a.body)}
`;
  res.writeHead(a.status, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  res.end(body);
}
async function start() {
  const file = parseGauntletFile(readFileSync(join(dataDir, GAUNTLET_FILE), "utf8"));
  const houseTrialSeed = isPractice(file) ? "1111111111111111111111111111111111111111111111111111111111111111" : null;
  const gauntlet = new Gauntlet(file, () => performance.now(), houseTrialSeed);
  mkdirSync(stateDir, { recursive: true });
  const callLog = join(stateDir, "calls.ndjson");
  writeFileSync(callLog, "");
  let seq = 0;
  let queue = Promise.resolve();
  const route = (method, path, raw) => {
    const handler = path === GAME_PATH ? gauntlet.game : path === MOVE_PATH ? gauntlet.move : path === RESIGN_PATH ? gauntlet.resign : null;
    if (handler === null) return { status: 404, body: { error: "not_found", message: `no route ${path}: POST ${GAME_PATH}, ${MOVE_PATH} or ${RESIGN_PATH}` } };
    if (method !== "POST") return { status: 405, body: { error: "method_not_allowed", message: `${path} takes POST` } };
    if (raw === null) return { status: 413, body: { error: "too_large", message: `a request body holds at most ${MAX_BODY_BYTES} bytes` } };
    let input;
    try {
      input = JSON.parse(raw.toString("utf8"));
    } catch {
      return { status: 400, body: { error: "bad_json", message: "the body is not JSON" } };
    }
    return handler.call(gauntlet, input);
  };
  const server = createServer((req, res) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size <= MAX_BODY_BYTES) chunks.push(c);
    });
    req.on("end", () => {
      const method = req.method ?? "GET";
      const target = req.url ?? "/";
      const path = pathOf(target);
      const raw = size > MAX_BODY_BYTES ? null : Buffer.concat(chunks);
      queue = queue.then(() => {
        const t0 = performance.now();
        gauntlet.lastThinkMs = null;
        let a;
        try {
          a = path === null ? { status: 400, body: { error: "bad_request", message: `the request target is no URL path: POST ${GAME_PATH}, ${MOVE_PATH} or ${RESIGN_PATH}` } } : route(method, path, raw);
        } catch (err) {
          a = { status: 500, body: { error: "internal", message: err.message } };
        }
        seq += 1;
        appendFileSync(callLog, `${JSON.stringify({ seq, method, path: path ?? target, status: a.status, ms: Math.round(performance.now() - t0), think_ms: gauntlet.lastThinkMs })}
`);
        send(res, a);
      });
    });
  });
  process.on("SIGTERM", () => {
    const exportDir = join(stateDir, "export");
    mkdirSync(exportDir, { recursive: true });
    writeAtomic(join(exportDir, TRANSCRIPT_FILE), gauntlet.transcriptText());
    writeAtomic(join(exportDir, STATE_FILE), jsonText(gauntlet.state()));
    server.close();
    process.exit(0);
  });
  server.keepAliveTimeout = KEEP_ALIVE_MS;
  server.headersTimeout = HEADERS_TIMEOUT_MS;
  const { host, port } = await envListen(server, env);
  writeAtomic(join(stateDir, "ready"), `${JSON.stringify({ schema: READY_SCHEMA, host, port })}
`);
  process.stdout.write(`env: at most ${file.plan.target.max_units} games over ${file.ladder.levels.length} levels, a clock of ${file.clock_ms} ms, on ${host}:${port}
`);
}
start().catch((err) => {
  process.stderr.write(`${err.message}
`);
  process.exit(1);
});
export {
  GAME_PATH,
  HEADERS_TIMEOUT_MS,
  KEEP_ALIVE_MS,
  MOVE_PATH,
  READY_SCHEMA,
  RESIGN_PATH
};
