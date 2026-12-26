import { catalog, groups, Lesson, Side } from "./lesson";
import { puzzles, Trap } from "./traps";

export type Hit =
  | { kind: "Дебют"; group: Lesson }
  | { kind: "Вариант"; group: Lesson; line: Lesson }
  | { kind: "Ловушка"; trap: Trap };

const aliases: Record<string, string> = {
  "anti-london": "лондон защита против лондона анти лондон anti london",
  london: "лондон london",
  slav: "славянка славянская защита slav",
  indian: "индийская защита indian",
  "indian-nimzo": "нимцо индийская nimzo",
  "indian-queen": "ферзево индийская",
  four: "4 коня четыре коня четыре коней four knights",
  queen: "ферзевый гамбит queens gambit",
  caro: "кароканн caro kann",
  kid: "староиндийка",
  italian: "италия italian тихая игра с c3 c54",
  "italian-four-knights":
    "тишайшая игра 4 коня четырёх коней италия итальянка giuoco pianissimo italian four knights c50",
  "scotch-schmidt": "вариант Шмидта Мизеса mieses schmidt",
  spanish: "испанка испания",
  sicilian: "сицилианка",
  "trap-school-w": "детский мат школьный",
  "trap-fool-b": "дурацкий мат мат дурака",
};
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\b\d+\.+/g, " ")
    .replace(/[^a-zа-я0-9]+/g, " ")
    .trim();
export function sideFor(l: Lesson, current: Side): Side {
  return l.sides.includes(current) ? current : (l.sides as Side);
}
const entries: {
  hit: Hit;
  title: string;
  tokens: string[];
  moves: string[];
}[] = [];
function add(hit: Hit, lesson: Lesson, parent = "", lines = [lesson]) {
  const title = normalize(lesson.title);
  const tokens = normalize(
    [
      title,
      parent,
      hit.kind,
      aliases[lesson.id] ?? "",
      lesson.description,
    ].join(" "),
  ).split(" ");
  entries.push({
    hit,
    title,
    tokens,
    moves: lines.flatMap((l) => [
      normalize(l.moves.map((m) => m.san).join(" ")),
      l.moves.map((m) => m.from + m.to).join(" "),
    ]),
  });
}
for (const group of catalog) {
  add({ kind: "Дебют", group }, group, "", groups[group.id]);
  for (const line of groups[group.id])
    add({ kind: "Вариант", group, line }, line, group.title);
}
for (const trap of puzzles)
  add({ kind: "Ловушка", trap }, trap.attack, "", [trap.attack, trap.defense]);
export function findLessons(raw: string) {
  const query = normalize(
    raw
      .replace(/Кр(?=[a-h]\d)/gi, "K")
      .replace(/К(?=[a-h]\d)/gi, "N")
      .replace(/С(?=[a-h]\d)/gi, "B")
      .replace(/Ф(?=[a-h]\d)/gi, "Q")
      .replace(/Л(?=[a-h]\d)/gi, "R"),
  );
  if (!query) return [];
  const words = query.split(" ");
  return entries
    .flatMap(({ hit, title, tokens, moves }) => {
      const match = words.every((word) =>
        tokens.some((token) => token.startsWith(word)),
      );
      const sequence = moves.some((m) =>
        (" " + m + " ").includes(" " + query + " "),
      );
      if (!match && !sequence) return [];
      return [
        {
          hit,
          rank:
            title === query
              ? 0
              : title.startsWith(query)
                ? 1
                : title.includes(query)
                  ? 2
                  : hit.kind === "Дебют"
                    ? 3
                    : 4,
        },
      ];
    })
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.hit);
}
