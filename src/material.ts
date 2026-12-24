import type { Side } from "./lesson";
const values = { p: 1, n: 3, b: 3, r: 5, q: 9 };
type Token = keyof typeof values;
const order: Token[] = ["p", "n", "b", "r", "q"];
const full = { p: 8, n: 2, b: 2, r: 2, q: 1 };

// The current opening library has no promotions. Derive losses from FEN so
// a drill starting partway through a line also includes the earlier captures.
export function material(fen: string) {
  const missing = { w: { ...full }, b: { ...full } };
  for (const p of fen.split(" ")[0]) {
    const kind = p.toLowerCase() as Token;
    if (Object.prototype.hasOwnProperty.call(values, kind))
      missing[p === kind ? "b" : "w"][kind]--;
  }
  function lost(color: Side) {
    let score = 0;
    const pieces: Token[] = [];
    for (const kind of order)
      for (let i = 0; i < missing[color][kind]; i++) {
        score += values[kind];
        pieces.push(kind);
      }
    return { pieces, score };
  }
  const white = lost("w"),
    black = lost("b");
  return {
    w: { pieces: black.pieces, lead: Math.max(0, black.score - white.score) },
    b: { pieces: white.pieces, lead: Math.max(0, white.score - black.score) },
  };
}
