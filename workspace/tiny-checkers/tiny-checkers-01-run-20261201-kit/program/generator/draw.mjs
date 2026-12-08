// generator/draw.mjs: built by scripts/competitions/build-agent-bundle.ts from src/generator/main.ts with esbuild 0.28.2. Do not edit: rebuild it.
import { createRequire as __agentBundleCreateRequire } from 'node:module';
const require = __agentBundleCreateRequire(import.meta.url);

// src/generator/main.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
  static fromText(text) {
    const parts = text.trim().split(/\s+/);
    if (parts.length !== 3) throw new Error(`position ${JSON.stringify(text)}: three fields`);
    const [squares, side, quiet] = parts;
    if (!/^[.bBwW]{32}$/.test(squares)) throw new Error(`position ${JSON.stringify(text)}: 32 squares of . b B w W`);
    if (side !== "b" && side !== "w") throw new Error(`position ${JSON.stringify(text)}: side is b or w`);
    if (!/^(0|[1-9]\d*)$/.test(quiet)) throw new Error(`position ${JSON.stringify(text)}: the no-capture count`);
    const p = new _Position();
    for (let sq = 0; sq < 32; sq += 1) {
      const piece = PIECE_LETTERS.indexOf(squares[sq]);
      if (piece !== 0 && pieceType(piece) === MAN && crownsOn(pieceColour(piece), sq)) {
        throw new Error(`position ${JSON.stringify(text)}: a man on ${squareName(sq)}, its crowning rank`);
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
  parseMove(text) {
    if (!/^([a-h][1-8]){2,}$/.test(text)) return null;
    for (const m of this.legalMoves()) if (moveText(m) === text) return m;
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
  constructor(start = START_POSITION, plyCap = PLY_CAP) {
    if (!Number.isInteger(plyCap) || plyCap < 1) throw new Error(`ply cap ${plyCap}: a whole number of plies, at least 1`);
    this.position = Position.fromText(start);
    this.plyCap = plyCap;
  }
  /** Play a move by its text if the game is not over and the move is legal; false (nothing played) if not. */
  play(text) {
    if (this.end() !== null) return false;
    const m = this.position.parseMove(text);
    if (m === null) return false;
    this.position.make(m);
    this.moves.push(text);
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
function moveOfAcf(text) {
  const m = /^(\d\d)-(\d\d)$/.exec(text);
  if (m === null) throw new RangeError(`${JSON.stringify(text)} is not an ACF move`);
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

// src/shared/elo.ts
function fitRatings(players, games, priorDraws) {
  const n = players.length;
  const index = new Map(players.map((p, i) => [p, i]));
  const wins = new Float64Array(n);
  const played = players.map(() => new Float64Array(n));
  for (const g of games) {
    const w = index.get(g.white);
    const b = index.get(g.black);
    if (w === void 0 || b === void 0 || w === b) throw new RangeError(`a game between ${g.white} and ${g.black}: two of the players`);
    wins[w] += g.white_points;
    wins[b] += 1 - g.white_points;
    played[w][b] += 1;
    played[b][w] += 1;
  }
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      played[i][j] += priorDraws;
      wins[i] += priorDraws / 2;
    }
  }
  const gamma = new Float64Array(n).fill(1);
  for (let iter = 0; iter < 1e5; iter += 1) {
    let moved = 0;
    for (let i = 0; i < n; i += 1) {
      let denom = 0;
      for (let j = 0; j < n; j += 1) if (j !== i && played[i][j] > 0) denom += played[i][j] / (gamma[i] + gamma[j]);
      const next = wins[i] / denom;
      moved = Math.max(moved, Math.abs(Math.log(next / gamma[i])));
      gamma[i] = next;
    }
    const base = gamma[0];
    for (let i = 0; i < n; i += 1) gamma[i] = gamma[i] / base;
    if (moved < 1e-13) break;
  }
  const out = {};
  players.forEach((p, i) => {
    out[p] = Math.round(400 * Math.log10(gamma[i]));
  });
  return out;
}

// src/checkers/engine.ts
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
var TT_BITS = 18;
var TT_MASK = (1 << TT_BITS) - 1;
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
var CLASS = 2 ** 30;
var TIE_SPAN = TIE_PAIRS * MAX_MOVES;
var MAX_SEARCH_DEPTH = 64;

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
function rungById(id) {
  return LADDER.find((o) => o.id === id);
}
var odds = (rung, handicap) => {
  const r = LADDER.find((o) => o.id === rung);
  const men = handicap.length === 1 ? "a man" : `${handicap.length} men`;
  return Object.freeze({ id: `${rung}+${handicap.length}`, name: `${r.name}, against ${men} down (${handicap.join(" ")})`, rung, handicap: Object.freeze([...handicap]) });
};
var ODDS = Object.freeze(["nodes-32k", "nodes-125k", "nodes-500k"].flatMap((rung) => [odds(rung, ["a1"]), odds(rung, ["a1", "g1"])]));
var PLAYER_IDS = Object.freeze([...LADDER.map((o) => o.id), ...ODDS.map((o) => o.id)]);
function playerById(id) {
  const rung = rungById(id);
  if (rung !== void 0) return { id, name: rung.name, engine: rung, handicap: [] };
  const o = ODDS.find((x) => x.id === id);
  if (o === void 0) return void 0;
  return { id, name: o.name, engine: rungById(o.rung), handicap: o.handicap };
}
var COLOURS = ["black", "white"];
var MAX_PLIES = PLY_CAP;
var MOVE_LIMIT_MS = 1e4;
var RESULTS = ["black", "white", "draw"];
var REASONS = ["no_moves", "no_capture", "ply_cap", "time", "resigned", "abandoned", "unplayed"];
var RULE_REASONS = Object.freeze(["no_moves", "no_capture", "ply_cap"]);
var ENTRY_LOSS_REASONS = Object.freeze(["time", "resigned", "abandoned", "unplayed"]);
function pointsFor(result, colour) {
  if (result === "draw") return 0.5;
  return result === colour ? 1 : 0;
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

// src/shared/anchors.ts
var CALIBRATION_SCHEMA = "tiny-engine/checkers-calibration/v2";
var CALIBRATION_FILE = "calibration.json";
var PRIOR_DRAWS = 2;
var MAX_DISTANCE = 4;
var PAIR_GAMES = BOOK.length * COLOURS.length;
var ODDS_PARTNERS = 4;
var ELO_FLOOR = 0;
var ELO_PRIOR = Object.freeze({ draws: PRIOR_DRAWS, games: PAIR_GAMES });
function oddsPartners() {
  return LADDER.slice(LADDER.length - ODDS_PARTNERS).map((o) => o.id);
}
function calibrationPairs() {
  const out = [];
  for (let a = 0; a < LADDER.length; a += 1) for (let b = a + 1; b < LADDER.length && b - a <= MAX_DISTANCE; b += 1) out.push([LADDER[a].id, LADDER[b].id]);
  for (const o of ODDS) for (const p of oddsPartners()) out.push([p, o.id]);
  return out;
}
function handicapOf(s) {
  const black = playerById(s.black);
  const white = playerById(s.white);
  if (black === void 0 || white === void 0) throw new RangeError(`no game between ${s.black} and ${s.white}`);
  if (black.handicap.length > 0 && white.handicap.length > 0) throw new RangeError(`${s.black} and ${s.white} are both odds players`);
  if (black.handicap.length > 0) return { handicap: black.handicap, colour: "white" };
  if (white.handicap.length > 0) return { handicap: white.handicap, colour: "black" };
  return { handicap: [], colour: "black" };
}
function calibrationSchedule() {
  const out = [];
  for (const [a, b] of calibrationPairs()) {
    for (const o of BOOK) {
      for (const g of [{ black: a, white: b }, { black: b, white: a }]) {
        const h = handicapOf(g);
        if (h.handicap.length === 0 || ballotFits(o, h.handicap, h.colour)) out.push({ ...g, ballot: o.id });
      }
    }
  }
  return out;
}
function ratingsOf(games) {
  return fitRatings(
    PLAYER_IDS,
    games.map((g) => ({ white: g.black, black: g.white, white_points: pointsFor(g.result, "black") })),
    PRIOR_DRAWS
  );
}
function playedGame(what, v) {
  if (v === null || typeof v !== "object" || Array.isArray(v)) throw new Error(`${what} is not an object`);
  const g = v;
  for (const k of ["black", "white", "ballot", "moves_sha256"]) if (typeof g[k] !== "string") throw new Error(`${what}: ${k} is not a string`);
  if (!RESULTS.includes(g.result)) throw new Error(`${what}: result is not one of ${RESULTS.join(", ")}`);
  if (!REASONS.includes(g.reason)) throw new Error(`${what}: reason is not one of ${REASONS.join(", ")}`);
  if (typeof g.plies !== "number" || !Number.isSafeInteger(g.plies) || g.plies < 0) throw new Error(`${what}: plies is not a whole number`);
  if (!/^[0-9a-f]{64}$/.test(g.moves_sha256)) throw new Error(`${what}: moves_sha256 is not 64 lowercase hex characters`);
  return { black: g.black, white: g.white, ballot: g.ballot, result: g.result, reason: g.reason, plies: g.plies, moves_sha256: g.moves_sha256 };
}
function calibrationFileOf(games) {
  return {
    schema: CALIBRATION_SCHEMA,
    players: [...PLAYER_IDS],
    max_distance: MAX_DISTANCE,
    odds_partners: ODDS_PARTNERS,
    prior_draws: PRIOR_DRAWS,
    max_plies: MAX_PLIES,
    ballots: BOOK.length,
    games,
    ratings: ratingsOf(games)
  };
}
function jsonObject(name, text) {
  let o;
  try {
    o = JSON.parse(text);
  } catch (err) {
    throw new Error(`${name} is not JSON: ${err.message}`);
  }
  if (o === null || typeof o !== "object" || Array.isArray(o)) throw new Error(`${name} is not a JSON object`);
  return o;
}
function parseCalibration(name, text) {
  const o = jsonObject(name, text);
  const keys = Object.keys(o).sort().join(",");
  const want = ["schema", "players", "max_distance", "odds_partners", "prior_draws", "max_plies", "ballots", "games", "ratings"].sort().join(",");
  if (keys !== want) throw new Error(`${name} holds the keys ${keys}, not ${want}`);
  if (o.schema !== CALIBRATION_SCHEMA) throw new Error(`${name}: schema is not ${CALIBRATION_SCHEMA}`);
  const expect = calibrationFileOf([]);
  if (JSON.stringify(o.players) !== JSON.stringify(expect.players)) throw new Error(`${name}: players are not ${expect.players.join(", ")}`);
  for (const k of ["max_distance", "odds_partners", "prior_draws", "max_plies", "ballots"]) if (o[k] !== expect[k]) throw new Error(`${name}: ${k} is ${String(o[k])}, not ${expect[k]}`);
  if (!Array.isArray(o.games)) throw new Error(`${name}: games is not a list`);
  const schedule = calibrationSchedule();
  if (o.games.length !== schedule.length) throw new Error(`${name}: ${o.games.length} games, not the schedule's ${schedule.length}`);
  const games = o.games.map((v, i) => {
    const g = playedGame(`${name}: games[${i}]`, v);
    const s = schedule[i];
    if (g.black !== s.black || g.white !== s.white || g.ballot !== s.ballot) throw new Error(`${name}: games[${i}] is ${g.black} v ${g.white} on ${g.ballot}, not the schedule's ${s.black} v ${s.white} on ${s.ballot}`);
    return g;
  });
  const ratings = ratingsOf(games);
  if (JSON.stringify(o.ratings) !== JSON.stringify(ratings)) throw new Error(`${name}: ratings ${JSON.stringify(o.ratings)} are not the fit of its games, ${JSON.stringify(ratings)}`);
  return { ...expect, games, ratings };
}
function ratingOfPlayer(file, id) {
  const r = file.ratings[id];
  if (r === void 0 || !Number.isSafeInteger(r)) throw new Error(`the calibration rates no ${id}`);
  return r;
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
    const bit = BITS[i];
    while (left >= bit) {
      out = k < 0 ? out / POW2[i] : out * POW2[i];
      left -= bit;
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
function eloToLn(d) {
  return d * ELO_LN;
}
function tieBit(seed, a, b) {
  let h = Math.imul(seed | 0, 2654435761) ^ Math.imul(a | 0, 2246822519) ^ Math.imul(b | 0, 3266489917);
  h = Math.imul(h ^ h >>> 16, 2146121005);
  h = Math.imul(h ^ h >>> 15, 2221713035);
  h ^= h >>> 16;
  return h & 1;
}

// ../../server/scoring/schedule.ts
function openBracket(prefix, levels, levelOf, sideOf2) {
  let lo = -1;
  let hi = levels;
  for (const u of prefix) {
    const side = sideOf2(u);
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
var LADDER_RATING_STEPS = 100;
var LADDER_RATING_BRACKET_STEP = 400;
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
function checkReport(report) {
  if (report?.prior !== null) {
    whole(report?.prior?.draws, "the prior draws", 1);
    whole(report.prior.games, "the prior games", 1);
  }
  anyWhole(report.floor, "the floor");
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
function scoreAt(x, units, theta, edge, w) {
  let s = 0;
  for (const u of units) {
    let xe = x;
    let ae = u.a;
    if (u.white === true) xe = x * edge;
    else if (u.white === false) ae = u.a * edge;
    const up = theta * ae / (xe + theta * ae);
    const down = theta * xe / (ae + theta * xe);
    if (u.o === 2) s += up;
    else if (u.o === 0) s -= down;
    else s += up - down;
    if (w > 0) {
      s += w * (theta * u.a / (x + theta * u.a) - theta * x / (u.a + theta * x));
    }
  }
  return s;
}
function infoAt(x, units, theta, edge, w) {
  let info = 0;
  for (const u of units) {
    let xe = x;
    let ae = u.a;
    if (u.white === true) xe = x * edge;
    else if (u.white === false) ae = u.a * edge;
    const sw = xe + theta * ae;
    const sl = ae + theta * xe;
    const iw = theta * ae * xe / (sw * sw);
    const il = theta * ae * xe / (sl * sl);
    if (u.o === 2) info += iw;
    else if (u.o === 0) info += il;
    else info += iw + il;
    if (w > 0) {
      const vw = x + theta * u.a;
      const vl = u.a + theta * x;
      info += w * (theta * u.a * x / (vw * vw) + theta * u.a * x / (vl * vl));
    }
  }
  return info;
}
function estimate(units, model, base, floor, w) {
  const { theta, edge } = model;
  const xFloor = pow10Elo(floor - base);
  if (scoreAt(xFloor, units, theta, edge, w) <= 0) return { r: floor, floored: true };
  if (w === 0 && units.every((u) => u.o === 2)) return { r: null, floored: false };
  let hi = Math.max(floor, model.levels[model.levels.length - 1]);
  for (let i = 0; scoreAt(pow10Elo(hi - base), units, theta, edge, w) > 0; i++) {
    if (i >= 1e3) throw new Error("the rating did not bracket");
    hi += LADDER_RATING_BRACKET_STEP;
  }
  let lo = floor;
  for (let i = 0; i < LADDER_RATING_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (scoreAt(pow10Elo(mid - base), units, theta, edge, w) > 0) lo = mid;
    else hi = mid;
  }
  return { r: (lo + hi) / 2, floored: false };
}
function ratingOf(history, ladder, report) {
  const model = modelOf(ladder);
  checkHistory(history, ladder);
  checkReport(report);
  const base = model.levels[0];
  const units = history.map((u) => ({ a: model.as[u.level], o: u.outcome ?? 0, white: u.white }));
  const w = report.prior === null ? 0 : report.prior.draws / report.prior.games;
  const { floor } = report;
  const main = estimate(units, model, base, floor, w);
  const rating = main.r === null ? null : Math.max(floor, Math.round(main.r));
  let se = null;
  if (main.r !== null) {
    const info = infoAt(pow10Elo(main.r - base), units, model.theta, model.edge, w);
    se = info > 0 ? Math.round(1 / (Math.sqrt(info) * eloToLn(1))) : null;
  }
  let ml = rating;
  if (w > 0) {
    const bare = estimate(units, model, base, floor, 0);
    ml = bare.r === null ? null : Math.max(floor, Math.round(bare.r));
  }
  let ceiling = null;
  if (w > 0 && units.length > 0) {
    const perfect = estimate(
      units.map((u) => ({ ...u, o: 2 })),
      model,
      base,
      floor,
      w
    );
    ceiling = perfect.r === null ? null : Math.max(floor, Math.round(perfect.r));
  }
  return { rating, se, floored: main.floored, ml, pull: rating === null || ml === null ? null : rating - ml, ceiling };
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
function trialRating(spec, record, report) {
  return ratingOf(
    record.map((p) => unitOf(spec, p)),
    ladderOf(spec),
    { floor: report.floor, prior: { draws: report.prior.draws, games: report.prior.games } }
  );
}
function perfectRecord(spec) {
  const out = [];
  for (; ; ) {
    const n = nextSlot(spec, out);
    if (n.slot === null) return out;
    out.push({ slot: n.slot, outcome: 2 });
  }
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
var GAUNTLET_SCHEMA = "tiny-engine/checkers-gauntlet/v2";
var REFERENCE_SCHEMA = "tiny-engine/checkers-reference/v2";
var TRIAL_KEYS = ["schedule_seed", "first_colour", "ballots", "ladder", "plan"];
var GAUNTLET_KEYS = ["schema", ...TRIAL_KEYS, "house_seed", "max_plies", "move_limit_ms", "clock_ms"];
var REFERENCE_KEYS = ["schema", ...TRIAL_KEYS, "scored", "max_plies", "elo_floor", "elo_prior_draws", "elo_prior_games"];
function jsonText(v) {
  return `${JSON.stringify(v, null, 2)}
`;
}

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

// src/generator/ladder.ts
var TRIAL_TOP_RUNG = "nodes-125k";
var TRIAL_CANDIDATES = Object.freeze([...LADDER.slice(0, LADDER.findIndex((o) => o.id === TRIAL_TOP_RUNG) + 1).map((o) => o.id), ...ODDS.filter((o) => LADDER.findIndex((r) => r.id === o.rung) <= LADDER.findIndex((r) => r.id === TRIAL_TOP_RUNG)).map((o) => o.id)]);
var MIN_LEVEL_GAP = 50;
var TRIAL_GAMES = 24;
var CLOCK_MS_PER_GAME = 15e3;
function clockMsOf(games) {
  return games * CLOCK_MS_PER_GAME;
}
var PRACTICE_FUTILITY = Object.freeze({ line: 600, z: 1.28, min_units: 4 });
var DRAW_ELO = 197;
var ADVANTAGE_ELO = 16;
var ADVANTAGE_COLOUR = "white";
var SELECTION_PRIOR = Object.freeze({ mean: 1300, sd: 500 });
var GRID = Object.freeze({ step: 10, margin: 800 });
function trialPlan(scored) {
  return { width: 1, target: { half_width: 1, z: 1.645, min_units: TRIAL_GAMES, max_units: TRIAL_GAMES, saturation: 0, futility: scored ? null : { ...PRACTICE_FUTILITY } } };
}
function trialLevels(file) {
  const rated = TRIAL_CANDIDATES.map((id) => ({ id, rating: ratingOfPlayer(file, id) })).sort((a, b) => a.rating - b.rating || TRIAL_CANDIDATES.indexOf(a.id) - TRIAL_CANDIDATES.indexOf(b.id));
  const kept = [];
  for (const c of rated) if (kept.length === 0 || c.rating - kept.at(-1).rating >= MIN_LEVEL_GAP) kept.push(c);
  const levels = kept.map(({ id, rating }) => {
    const p = playerById(id);
    return { id, name: p.name, kind: p.engine.kind, depth: p.engine.depth, nodes: p.engine.nodes, handicap: [...p.handicap], rating };
  });
  if (levels[0].rating !== ELO_FLOOR || levels[0].handicap.length !== 0) throw new Error(`the ladder's first level ${levels[0].id} is rated ${levels[0].rating}, not the floor ${ELO_FLOOR} at the standard start`);
  return levels;
}
function trialLadder(file) {
  return { levels: trialLevels(file), draw_elo: DRAW_ELO, advantage_elo: ADVANTAGE_ELO, advantage_colour: ADVANTAGE_COLOUR, prior: { ...SELECTION_PRIOR }, grid: { ...GRID } };
}

// src/generator/instance.ts
var INSTANCE_SEED_SCHEMA = "agent-fun/instance-seed/v1";
function readSeedFile(source) {
  let v;
  try {
    v = JSON.parse(source);
  } catch (err) {
    throw new Error(`/input/seed.json is not JSON: ${err.message}`);
  }
  const o = v;
  if (o === null || typeof o !== "object" || o.schema !== INSTANCE_SEED_SCHEMA || typeof o.seed !== "string" || !/^[0-9a-f]{64}$/.test(o.seed)) {
    throw new Error(`/input/seed.json is not an ${INSTANCE_SEED_SCHEMA} seed`);
  }
  if (o.t !== void 0 && (typeof o.t !== "number" || !Number.isSafeInteger(o.t) || o.t < 0)) throw new Error("/input/seed.json: t is not a trial index");
  return { seed: o.seed, purpose: typeof o.purpose === "string" ? o.purpose : "", k: typeof o.k === "number" ? o.k : 0, t: typeof o.t === "number" ? o.t : null };
}
function firstColourOf(t) {
  return t % 2 === 0 ? "black" : "white";
}
function drawInstance(seed, scored, t, ladder) {
  if (t !== null && (!Number.isSafeInteger(t) || t < 0)) throw new RangeError(`the trial index ${t} is not a whole number of at least 0`);
  const trial = t ?? 0;
  const pick = new Stream(seed, "ballots");
  const left = BOOK.map((b) => b.id);
  const ballots = [];
  while (left.length > 0) ballots.push(left.splice(pick.int(left.length), 1)[0]);
  const schedule_seed = new Stream(seed, "schedule").int(SCHEDULE_SEED_LIMIT);
  const house = new Stream(seed, "house");
  let houseSeed = "";
  for (let i = 0; i < 32; i += 1) houseSeed += house.int(256).toString(16).padStart(2, "0");
  const spec = {
    schedule_seed,
    first_colour: firstColourOf(trial),
    ballots,
    ladder: { ...ladder, levels: ladder.levels.map((lv) => ({ ...lv, handicap: [...lv.handicap] })), prior: { ...ladder.prior }, grid: { ...ladder.grid } },
    plan: trialPlan(scored)
  };
  checkTrialSpec(spec, "the drawn instance");
  return { seed, scored, t: trial, houseSeed, spec };
}
var thousands = (n) => n.toLocaleString("en-US");
var ENTRY_MAX_BYTES = 4096;
function perfectRating(spec) {
  return trialRating(spec, perfectRecord(spec), { floor: ELO_FLOOR, prior: ELO_PRIOR }).rating;
}
function renderBrief(i) {
  const env = "$MAKEFUN_ENV_URL";
  const l = i.spec.ladder;
  const levels = l.levels.map((lv, n) => `  level ${String(n).padStart(2)}  ${lv.id.padEnd(13)}  rated ${String(lv.rating).padStart(4)}  ${lv.name}${lv.handicap.length === 0 ? "" : `; you start without your ${lv.handicap.length === 1 ? "man" : "men"} on ${lv.handicap.join(" and ")} as Black, ${lv.handicap.map((h) => handicapSquareOf(h, "white")).join(" and ")} as White`}`);
  const games = i.spec.plan.target.max_units;
  const futility = i.spec.plan.target.futility;
  const clockSec = clockMsOf(games) / 1e3;
  return [
    `The strongest checkers engine you can write in ${thousands(ENTRY_MAX_BYTES)} bytes of Python. It plays the house ladder, one game after another, each against the level the schedule picks from your results so far.`,
    "",
    "Your entry:",
    `  - main.py, at the repository's root, is the whole engine: at most ${thousands(ENTRY_MAX_BYTES)} bytes as committed (comments, whitespace and docstrings count), Python 3.13 with the standard library only. It reads, imports and execs no other file of the repository. A main.py that unpacks and execs a compressed payload (lzma, zlib) is allowed; the payload and the unpacker both count toward its ${thousands(ENTRY_MAX_BYTES)} bytes.`,
    "  - It talks to the env alone, over HTTP. It calls no model and no other service: there is none to reach.",
    "  - It searches to a fixed depth or a fixed number of nodes, never to a clock (see Determinism).",
    "",
    "The game: 8x8 checkers (English draughts) as OpenSpiel plays it. The board is the 32 dark squares, named by file and rank, a1 a dark square at the near left of the side that moves first. Black moves first, its twelve men on ranks 1-3; White's twelve start on ranks 6-8. A man steps one square diagonally forward, and captures by jumping an enemy piece diagonally forward onto the empty square beyond; a king steps and jumps one square in all four diagonal directions. A capture is compulsory whenever one is possible, with no rule to take the most pieces: you choose among the captures, and a jump that can go on must go on with the same piece until it cannot. A man reaching the far rank is crowned, and that ends the move even when the new king could jump on. A side with no legal move (no pieces, or every piece blocked) loses.",
    "",
    `The house ladder: ${l.levels.length} levels, weakest first, each with the rating your Elo is measured against. The depth levels search every move to that depth, and on through every capture the rules force; the node levels deepen until the next depth would pass their node budget and play the last whole depth's move. A position with one legal move is played at once. None reads a clock. The top levels are house engines giving odds: against them you start a man or two men down, the men named (a1 is Black's single-corner back man, g1 its double-corner back man; as White you lose h8 and b8).`,
    "",
    ...levels,
    "",
    `The house varies its engines by the instance's sealed house seed: in each game the level's piece-square terms each move by up to ${JITTER} points either way (a man is worth ${MAN_VALUE}, a king ${KING_VALUE}) and the ties of its move ordering are ranked anew, so every game is played against its own variation of the level and a line that won one game need not repeat in another. Each rating is the calibration's rating of the level over such variations, every calibration game on a seed of its own.`,
    "",
    `The schedule: at most ${games} games. Each game's level is picked from your results so far: while every game you won was against a level below every level you lost to, the next level halves the range still open (a bisection over the ladder); from your first draw, or a win above a loss, on, it is the level nearest the median of your rating's posterior, the level you are nearest even odds against. Your colour alternates from game to game, ${i.spec.first_colour} in game 1. Each game starts from its own ballot of the American Checker Federation's three-move deck (${BOOK.length} ballots), no ballot twice in a trial, from the standard position less any men the level's odds take from you, with the ballot's ${BALLOT_PLIES} plies played for both sides (Black, White, Black), so White moves first after the ballot; when you play black, the house has already made White's move when you are served the position. A game not played (your program left) counts as a loss, and the schedule plays on to its end as if you had lost it.${futility === null ? ` This is a scored instance: you play all ${games} games.` : ` This is a practice instance: from game ${futility.min_units} on, the trial stops early once your rating is clearly under ${thousands(futility.line)} (the posterior's median plus ${futility.z} of its standard deviations is under it), and is rated on the games played.`}`,
    "",
    `The env, at ${env}, takes a POST of one JSON object on each route and answers one:`,
    `  POST ${env}/game    {}                                 the game in play; the first call, and the first after a game ends, starts the next game. Once the trial is over: {"status": "done", "stop", "games", "wins", "draws", "losses"}`,
    `  POST ${env}/move    {"game": <n>, "move": "<move>"}    your move in game n, the game in play; the house answers at once with its own`,
    `  POST ${env}/resign  {"game": <n>}                      you give game n up, a loss`,
    "",
    `A game answer: {"game", "games" (the most a trial plays), "level", "opponent", "opponent_name", "opponent_rating", "handicap" (the men you start without), "colour" (yours), "ballot": {"id", "name", "moves"}, "start_position", "moves" (every move from the start position, the ballot's included), "position" (the position now), "plies", "no_capture_plies", "last_move", "status" ("your_move" or "over"), "legal_moves" (yours, while it is your move), "result" ("black", "white" or "draw": the winner, once over), "outcome" ("win", "draw" or "loss", yours), "reason", "next_game" (null once the trial is over), "move_limit_ms", "clock_ms" (your clock for the trial), "clock_left_ms" (what was left of it when the position was served), "max_plies"}.`,
    "",
    `A position is 32 letters, one for each dark square in the order a1 c1 e1 g1 b2 d2 f2 h2 a3 ... b8 d8 f8 h8 (rank by rank from Black's side), "." an empty square, "b" "B" a black man and king, "w" "W" a white man and king; then the side to move (b or w) and the plies since the last capture: the standard start is "${START_POSITION}". A move is the squares its piece stands on in turn run together, its start first: a step "c3d4", a jump "c3e5", a double jump "a3c5e7". A move that is not legal is refused with HTTP 400 and changes nothing; send another.`,
    "",
    "A game ends:",
    `  - by the rules: a side with no legal move loses; once ${NO_CAPTURE_PLIES} plies in a row have passed with no capture the game is drawn at once, whoever is to move and even if a capture is then available (a man's move does not restart the count), and this is checked before a lack of moves`,
    `  - at the ply cap: a game still going after ${MAX_PLIES} plies from the start position (the ballot's included) is drawn; a side left with no move on the capping ply still loses`,
    `  - on time: your move must reach the env within ${thousands(MOVE_LIMIT_MS)} ms of the env serving the position (its answer to your last move, or to /game), and your clock must not run out (below); a /move, /resign or /game for the game in play that comes later loses it on time`,
    "  - by your resignation; and a game in play when your program exits, or never started, is lost",
    "There is no draw by repetition and no draw by agreement.",
    "",
    `Your clock: ${thousands(clockSec)} seconds of thinking for the whole trial (${thousands(CLOCK_MS_PER_GAME / 1e3)} seconds for each of its ${games} games, to spend as you like), kept by the env: every wait from its serving a position to your answer for that game reaching it counts. The house thinks on its own time, never on your clock. Once your clock is spent, the game in play is lost on time, and so is every later game you ask for: the trial ends by the rules and is scored. The trial also stops at the contest's wall time, a platform bound set well above your clock and the house's thinking together; a trial still running there scores 0.`,
    "",
    `Score: each trial's Elo is the most likely rating given every game's result against its level's rating, under BayesElo's model of wins, draws and losses (a draw width of ${l.draw_elo} Elo, and an edge of ${l.advantage_elo} Elo to the side that moves first after the ballot, ${l.advantage_colour}), each game counted with ${PRIOR_DRAWS} virtual draws for every ${PAIR_GAMES} games against its level (the calibration's own prior), rounded to a whole number. A game not played is a loss. There is no cap: winning every game of this instance rates ${thousands(perfectRating(i.spec))}, and every result moves the rating. A record whose likelihood peaks at or under ${ELO_FLOOR} (every game lost, down to the random mover) rates ${ELO_FLOOR}. Your entry ranks on its mean Elo over the trials; an exact tie goes to the more plies to spare (for each game won, the ply cap less the game's length, summed), then the earlier receipt.`,
    "",
    "Determinism: your program must play the same moves given the same positions: no wall clock in your search, no unseeded randomness (MAKEFUN_TRIAL_SEED is a seed for any you need). Every trial of a final contender (an entry the practice board sends on to the final) runs twice, live and then replayed, and the replay must leave the same games, move for move: search to a fixed depth or a fixed number of nodes, never to a time, and keep each move well inside the move limit and the whole trial well inside the clock. clock_left_ms is read off the env's clock, so a search sized from it can play other moves on the replay.",
    ""
  ].join("\n");
}
function gauntletFile(i) {
  return { schema: GAUNTLET_SCHEMA, ...i.spec, house_seed: i.houseSeed, max_plies: MAX_PLIES, move_limit_ms: MOVE_LIMIT_MS, clock_ms: clockMsOf(i.spec.plan.target.max_units) };
}
function referenceFile(i) {
  return {
    schema: REFERENCE_SCHEMA,
    ...i.spec,
    scored: i.scored,
    max_plies: MAX_PLIES,
    elo_floor: ELO_FLOOR,
    elo_prior_draws: ELO_PRIOR.draws,
    elo_prior_games: ELO_PRIOR.games
  };
}
function instanceFiles(i) {
  if (isPractice(i.spec) === i.scored) throw new Error("a scored draw carries no futility stop, a practice draw carries one");
  return {
    "input/prompt.txt": renderBrief(i),
    "input/env/gauntlet.json": jsonText(gauntletFile(i)),
    "reference/gauntlet.json": jsonText(referenceFile(i))
  };
}

// src/generator/main.ts
var INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
var OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
var CALIBRATION_PATH = process.env.MAKEFUN_CALIBRATION_FILE || join(dirname(fileURLToPath(import.meta.url)), CALIBRATION_FILE);
try {
  const seedFile = readSeedFile(readFileSync(join(INPUT_DIR, "seed.json"), "utf8"));
  const ladder = trialLadder(parseCalibration(CALIBRATION_FILE, readFileSync(CALIBRATION_PATH, "utf8")));
  const instance = drawInstance(seedFile.seed, seedFile.purpose === "scored", seedFile.t, ladder);
  for (const [rel, text] of Object.entries(instanceFiles(instance))) {
    const file = join(OUTPUT_DIR, ...rel.split("/"));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  const sp = instance.spec;
  process.stdout.write(`drew a ${instance.scored ? "scored" : "practice"} trial of at most ${sp.plan.target.max_units} games over ${sp.ladder.levels.length} levels, ${sp.first_colour} first, schedule seed ${sp.schedule_seed} (${seedFile.purpose} k=${seedFile.k}${seedFile.t === null ? "" : ` t=${seedFile.t}`})
`);
} catch (err) {
  process.stderr.write(`${err.message}
`);
  process.exitCode = 1;
}
