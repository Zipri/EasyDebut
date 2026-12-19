import { Chess, Square, Color } from "chess.js";
import data from "./openings.json";
export type Side = Color;
export type Pos = Square;
export type Mode = "study" | "practice";
export const at = (index: number, side: Side): Pos => {
  const i = side === "w" ? index : 63 - index;
  return ("abcdefgh"[i % 8] + (8 - Math.floor(i / 8))) as Pos;
};
export function indexOf(s: Pos, side: Side) {
  const i = s.charCodeAt(0) - 97 + 8 * (8 - Number(s[1]));
  return side === "w" ? i : 63 - i;
}
export function compile(line: (typeof data)[number]) {
  const chess = new Chess();
  const moves = line.moves.map(({ san, why }) => {
    const { from, to, before, after, color } = chess.move(san, {
      strict: true,
    });
    return { from, to, before, after, color, why };
  });
  return {
    ...line,
    moves,
    plan: line.plan as Partial<Record<Side, string>>,
    final: chess.fen(),
  };
}
export const lessons = data.map(compile);
export type Lesson = (typeof lessons)[number];
export const initial = {
  ply: 0,
  errors: 0,
  streak: 0,
  hints: 0,
  reveal: false,
  clean: 0,
};
export type Stats = typeof initial;
export function transition(
  state: Stats,
  action: "miss" | "hint" | "correct" | "reply",
): Stats {
  switch (action) {
    case "miss":
      return { ...state, streak: state.streak + 1, errors: state.errors + 1 };
    case "hint":
      return state.reveal || state.streak >= 3
        ? state
        : { ...state, hints: state.hints + 1, reveal: true };
    default:
      return {
        ...state,
        ply: state.ply + 1,
        clean:
          state.clean +
          Number(action === "correct" && !state.streak && !state.reveal),
        streak: 0,
        reveal: false,
      };
  }
}
export function classify(
  chess: Chess,
  expected: Lesson["moves"][number],
  from: Pos,
  to: Pos,
) {
  if (!chess.moves({ square: from, verbose: true }).some((m) => m.to === to))
    return "illegal";
  return expected.from === from && expected.to === to ? "correct" : "miss";
}
