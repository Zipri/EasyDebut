import expansion from "./library.json";
import { Chess, Square, Color } from "chess.js";
import variations from "./four.json";
import extra from "./extra.json";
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
// Reuse only the chess position. Each lesson keeps its own explanations.
const prefixCache = new Map<
  string,
  Pick<import("chess.js").Move, "from" | "to" | "before" | "after" | "color">
>();
export function compile(line: (typeof data)[number]) {
  let chess: Chess | undefined,
    fen: string | undefined,
    prefix = "";
  const moves = line.moves.map((item) => {
    const { san, why } = item;
    const clues = (item as { clues?: string[] }).clues;
    prefix += " " + san;
    let step = prefixCache.get(prefix);
    if (!step) {
      chess ??= new Chess(fen);
      const { from, to, before, after, color } = chess.move(san, {
        strict: true,
      });
      step = { from, to, before, after, color };
      prefixCache.set(prefix, step);
    } else chess = undefined;
    fen = step.after;
    return { ...step, san, why, clues };
  });
  return {
    ...line,
    moves,
    plan: line.plan as Partial<Record<Side, string>>,
    final: fen ?? new Chess().fen(),
  };
}
export const catalog = data.map(compile);
export type Lesson = (typeof catalog)[number];
const base = data.find((l) => l.id === "four")!;
export const four = [
  {
    ...catalog.find((l) => l.id === base.id)!,
    title: "Шотландский · рокировка",
    description: "Базовый размен и выход слона",
  },
  ...variations.map((v) =>
    compile({
      ...v,
      sides: "wb",
      moves: [...base.moves.slice(0, v.prefix), ...v.moves],
    }),
  ),
];
const names: Record<string, string> = {
  italian: "Тихая игра · с c3",
  scotch: "Защита слоном",
  london: "Классическая схема",
  spanish: "Закрытый вариант",
  queen: "Отказанный гамбит",
  caro: "Вариант продвижения",
  scandi: "Ферзь на фланге",
  declined: "Ортодоксальная защита",
  french: "Вариант продвижения",
};
export const groups: Record<string, Lesson[]> = { four };
for (const line of catalog) {
  if (line.id === "four") continue;
  const source = data.find((l) => l.id === line.id)!;
  groups[line.id] = [
    { ...line, title: names[line.id] },
    ...extra
      .filter((v) => v.base === line.id)
      .map((v) =>
        compile({
          ...v,
          sides: line.sides,
          moves: [...source.moves.slice(0, v.prefix), ...v.moves],
        }),
      ),
  ];
}
const bank: Record<string, typeof expansion.bank.e4> = expansion.bank;
function addGroup(group: (typeof expansion.library)[number]): Lesson {
  const entries = group.lines.map((l) =>
    compile({ ...l, moves: l.moves.map((k) => bank[k]) }),
  );
  groups[group.id] = entries;
  return {
    ...entries[0],
    id: group.id,
    title: group.title,
    description: group.description,
    sides: group.id === "traps" ? "wb" : entries[0].sides,
  };
}
for (const g of expansion.library)
  if (g.id !== "traps") catalog.push(addGroup(g));
export const traps = addGroup(expansion.library.find((g) => g.id === "traps")!);
export const collections = [...catalog, traps];
export const lessons = Object.values(groups).flat();
prefixCache.clear();
export function notes(mode: Mode, line: Lesson, ply: number, side: Side) {
  if (mode !== "study") return null;
  const step = line.moves[ply];
  if (step && step.color !== side) return null;
  const last = line.moves[ply - 1];
  return {
    own: step?.why,
    reply: last && last.color !== side ? last.why : undefined,
  };
}

export const initial = {
  ply: 0,
  errors: 0,
  streak: 0,
  hints: 0,
  level: 0,
  clean: 0,
};
export type Stats = typeof initial;
export function transition(
  state: Stats,
  action: "miss" | "hint" | "correct" | "reply",
): Stats {
  switch (action) {
    case "miss":
      return {
        ...state,
        streak: state.streak + 1,
        errors: state.errors + 1,
        level: Math.max(state.level, Math.min(3, state.streak)),
      };
    case "hint":
      return state.level >= 3
        ? state
        : { ...state, hints: state.hints + 1, level: state.level + 1 };
    default:
      return {
        ...state,
        ply: state.ply + 1,
        clean:
          state.clean +
          Number(action === "correct" && !state.streak && !state.level),
        streak: 0,
        level: 0,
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
