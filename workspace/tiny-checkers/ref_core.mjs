var BLACK = 0;
var WHITE = 1;
var MAN = 1;
var KING = 2;
var NO_CAPTURE_PLIES = 40;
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
const pos = Position.fromText(process.argv[2]);
const lm = pos.legalMoves().map(m => m.path.map(squareName).join(''));
console.log(JSON.stringify({side: pos.side === BLACK ? 'b' : 'w', legal: lm}));
