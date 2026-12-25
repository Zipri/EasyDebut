import { lessons, Lesson, Side } from "./lesson";
type Move = Lesson["moves"][number];
const names: Record<string, [string, string]> = {
  K: ["Кр", "Король"],
  Q: ["Ф", "Ферзь"],
  B: ["С", "Слон"],
  N: ["К", "Конь"],
  R: ["Л", "Ладья"],
};
export function notation(m: Move) {
  const { san, from, to } = m;
  const castle = san.startsWith("O-O");
  const [symbol, name] = names[san[0]] ?? ["", "Пешка"];
  const ru = san.replace(/^[KQBNR]/, symbol);
  const action = san.includes("x") ? "берёт на" : "идёт на";
  const suffix = san.endsWith("#")
    ? " · мат"
    : san.endsWith("+")
      ? " · шах"
      : "";
  return {
    ru,
    description:
      (castle
        ? "Короткая рокировка. Перемести короля с " + from + " на " + to
        : name + " с " + from + " " + action + " " + to) + suffix,
  };
}
// Select one real position per concept. Only keep the requested half-move
// so the board can never play a reply in this exercise.
export function exercises(side: Side, random = Math.random) {
  const buckets = Array.from(
    { length: 5 },
    () => [] as { line: Lesson; step: Move }[],
  );
  const seen = new Set<string>();
  for (const line of lessons)
    for (const step of line.moves) {
      if (step.color !== side || seen.has(step.before + step.san)) continue;
      seen.add(step.before + step.san);
      const s = step.san;
      const i =
        /[+#]$/.test(s) || s.startsWith("O-O")
          ? 4
          : s.includes("x")
            ? 3
            : /^[BRQK]/.test(s)
              ? 2
              : s.startsWith("N")
                ? 1
                : 0;
      buckets[i].push({ line, step });
    }
  return buckets.map((pool) => {
    const { line, step } = pool[Math.floor(random() * pool.length)];
    return { ...line, moves: [step], final: step.after };
  });
}
