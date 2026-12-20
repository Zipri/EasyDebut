import { lessons, Lesson, Pos, Side } from "./lesson";
import prompts from "./hints.json";
type Move = Lesson["moves"][number];
const id = (m: Move) => m.before + " " + m.from + m.to;
// The same position and solution can occur in many lines. Author the clue once.
const hints = new Map<string, string[]>();
for (const [name, entries] of Object.entries(prompts)) {
  const line = lessons.find((l) => l.id === name)!;
  for (const [index, [uci, ...pair]] of Object.entries(entries)) {
    const move = line.moves[Number(index)];
    if (move.from + move.to !== uci)
      throw Error("Stale hint " + name + " " + index);
    hints.set(id(move), pair);
  }
}
export function hint(move: Move, level: number) {
  return hints.get(id(move))?.[level - 1];
}

export function chooseLine(
  pool: Lesson[],
  preferred: Set<string>,
  random = Math.random,
) {
  const studied = pool.filter((l) => preferred.has(l.id));
  const choices = studied.length >= 2 ? studied : pool;
  return choices[Math.floor(random() * choices.length)];
}
export function matchLine(
  pool: Lesson[],
  line: Lesson,
  ply: number,
  from: Pos,
  to: Pos,
  preferred: Set<string>,
) {
  const matches = (l: Lesson) =>
    l.moves[ply]?.from === from && l.moves[ply]?.to === to;
  if (matches(line)) return line;
  // Only switch branches if the whole played prefix, including replies, matches.
  const options = pool.filter(
    (l) =>
      matches(l) &&
      line.moves
        .slice(0, ply)
        .every((m, i) => l.moves[i].from === m.from && l.moves[i].to === m.to),
  );
  return options.length ? chooseLine(options, preferred) : undefined;
}
export function studied(
  pool: Lesson[],
  counts: Record<string, number>,
  side: Side,
) {
  return new Set(pool.filter((l) => counts[l.id + side] > 0).map((l) => l.id));
}
