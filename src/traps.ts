import { Chess } from "chess.js";
import { groups, Lesson, Side, Pos } from "./lesson";
import type { Progress } from "./progress";
import definitions from "./traps.json";

export const puzzles = definitions.map(({ attack, id, ...rest }) => {
  const pair = groups.traps.filter((l) => l.id.startsWith("trap-" + id + "-"));
  return {
    ...rest,
    id,
    attack: pair.find((l) => l.sides === attack)!,
    defense: pair.find((l) => l.sides !== attack)!,
  };
});
export type Trap = (typeof puzzles)[number];
export type Role = "attack" | "defense";
export const roleName = { attack: "Атака", defense: "Защита" };
export const roleSide = (line: Lesson) => line.sides as Side;
export const trapFor = (line: Lesson) =>
  puzzles.find((t) => t.attack.id === line.id || t.defense.id === line.id);
export const roleOf = (t: Trap, line: Lesson): Role =>
  t.attack.id === line.id ? "attack" : "defense";
export const known = (p: Progress, t: Trap) =>
  !!p.seenTraps?.includes(t.id) ||
  [t.attack, t.defense].some(
    (l) => !!p.counts[l.id + l.sides] || !!p.study[l.id + l.sides],
  );
export function drawTrap(previous?: Trap, random = Math.random) {
  const pool = puzzles.filter((t) => t !== previous);
  return pool[Math.floor(random() * pool.length)];
}

export function position(t: Trap, second = false) {
  const l = second ? t.defense : t.attack;
  const moves = l.moves.slice(second ? t.ply + 2 : t.ply);
  return { ...l, moves };
}
export type Outcome = "safe" | "caught" | "continue" | "unknown";
export type Decision = { outcome: Outcome; line: Lesson };
// Only evaluate the authored tactic. Other legal moves need not be mistakes.
export function decide(
  t: Trap,
  second: boolean,
  from: Pos,
  to: Pos,
): Decision | undefined {
  const line = position(t, second);
  const board = new Chess(line.moves[0].before);
  const m = board
    .moves({ square: from, verbose: true })
    .find((m) => m.to === to);
  if (!m) return;
  if (!second && line.moves[0].from === from && line.moves[0].to === to)
    return { outcome: "caught", line };
  if (!second && t.id === "school" && m.san === "g6") {
    const moves = t.defense.moves.slice(t.ply, t.ply + 2);
    return {
      outcome: "continue",
      line: { ...line, moves, final: moves[1].after },
    };
  }
  const step = { ...line.moves[0], san: m.san, from, to, after: m.after };
  const single = { ...line, moves: [step], final: m.after };
  // In a mate-in-one puzzle, also show the actual refutation of other blunders.
  if (second || line.moves.length === 2) {
    const b = new Chess(m.after);
    const mate = b.moves().find((s) => s.endsWith("#"));
    if (mate) {
      const { from, to, color, before, after } = b.move(mate);
      return {
        outcome: "caught",
        line: {
          ...line,
          moves: [step, { ...step, san: mate, from, to, color, before, after }],
          final: after,
        },
      };
    }
    if (t.id === "fool") return { outcome: "safe", line: single };
  }
  const safe = second ? ["Nf6", "Qe7", "Qf6"] : t.answers;
  return { outcome: safe.includes(m.san) ? "safe" : "unknown", line: single };
}
