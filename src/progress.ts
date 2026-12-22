import { Schedule, Difficult, restoreSchedule, scheduleNext } from "./review";
import { collections, groups, Lesson, Mode, Side } from "./lesson";
import { localDate, readDays } from "./days";

export type Attempt = {
  day: string;
  id: string;
  side: Side;
  mode: Mode;
  seconds: number;
  moves: number;
  errors: number;
  hints: number;
  clean: number;
};
type Flags = Record<string, boolean>;
type Counts = Record<string, number>;
export type Progress = {
  schedule: Schedule;
  difficult: Difficult;
  counts: Counts;
  study: Flags;
  perfect: Flags;
  days: string[];
  history: string[];
  log: Attempt[];
  legacy: Counts;
};
export function migrate(saved: any = {}): Progress {
  const days = readDays(saved.days),
    counts: Counts = saved.counts ?? {};
  const old = Object.fromEntries(
    Object.keys(counts)
      .filter((k) => counts[k] > 0)
      .map((k) => [k, true]),
  );
  return {
    days,
    schedule:
      saved.schedule ??
      restoreSchedule(
        counts,
        Array.isArray(saved.log) ? saved.log : [],
        localDate(),
      ),
    difficult: saved.difficult ?? {},
    counts,
    study: saved.study ?? old,
    perfect: saved.perfect ?? {},
    history: readDays(saved.history ?? days),
    legacy: saved.legacy ?? counts,
    log: Array.isArray(saved.log) ? saved.log : [],
  };
}
export function checks(p: Progress, key: string) {
  return !p.study[key] ? 0 : p.perfect[key] ? 2 : 1;
}
export function complete(p: Progress, a: Attempt): Progress {
  const k = a.id + a.side;
  const add = (arr: string[]) =>
    arr.includes(a.day) ? arr : [...arr, a.day].sort();
  return {
    ...p,
    schedule: scheduleNext(p.schedule, a),
    counts: { ...p.counts, [k]: (p.counts[k] || 0) + 1 },
    study: a.mode === "study" ? { ...p.study, [k]: true } : p.study,
    perfect:
      a.mode === "practice" && !a.errors
        ? { ...p.perfect, [k]: true }
        : p.perfect,
    days: add(p.days),
    history: add(p.history),
    log: [...p.log, a],
  };
}
export function clearProgress(
  p: Progress,
  kind: "learning" | "series",
): Progress {
  return kind === "series"
    ? { ...p, days: [] }
    : { ...p, counts: {}, study: {}, perfect: {}, schedule: {}, difficult: {} };
}
export const sorts = ["Рекомендуемый порядок", "По алфавиту", "По сложности"];
const alphabet = " абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
function byTitle(a: Lesson, b: Lesson) {
  const x = a.title.toLowerCase(),
    y = b.title.toLowerCase();
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    return (
      alphabet.indexOf(x[i]) - alphabet.indexOf(y[i]) ||
      x.charCodeAt(i) - y.charCodeAt(i)
    );
  }
  return x.length - y.length;
}
export function ordered(list: Lesson[], order: number) {
  return order === 1
    ? [...list].sort(byTitle)
    : order === 2
      ? [...list].sort((a, b) => a.level - b.level || byTitle(a, b))
      : list;
}
export function nextLine(list: Lesson[], l: Lesson) {
  return list[(list.findIndex((x) => x.id === l.id) + 1) % list.length];
}
export function report(p: Progress, side: Side | "all", today: string) {
  const fits = (s: string) => side === "all" || s === side;
  const log = p.log.filter((a) => fits(a.side));
  const old = Object.entries(p.legacy)
    .filter(([k]) => fits(k.slice(-1)))
    .reduce((n, [, v]) => n + v, 0);
  const training = log.filter((a) => a.mode === "practice");
  const sum = (
    arr: Attempt[],
    field: "moves" | "errors" | "seconds" | "hints" | "clean",
  ) => arr.reduce((v, a) => v + a[field], 0);
  const moves = sum(training, "moves"),
    errors = sum(training, "errors");
  const hard = collections
    .filter((l) => side === "all" || l.sides.includes(side))
    .map((l) => {
      const ids = new Set(groups[l.id].map((x) => x.id)),
        runs = training.filter((a) => ids.has(a.id));
      const missed = sum(runs, "errors"),
        total = missed + sum(runs, "moves");
      return {
        title: l.title,
        missed,
        total,
        rate: total ? missed / total : 0,
      };
    })
    .filter((l) => l.missed)
    .sort((a, b) => b.rate - a.rate || b.missed - a.missed);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const offset = (7 - i) * 7;
    return log.filter((a) => {
      const n = (Date.parse(today) - Date.parse(a.day)) / 86400000;
      return n >= offset && n < offset + 7;
    }).length;
  });
  return {
    old,
    sessions: log.length + old,
    seconds: sum(log, "seconds"),
    trainingTime: sum(training, "seconds"),
    moves,
    errors,
    accuracy: moves ? Math.round((moves * 100) / (moves + errors)) : null,
    training: training.length,
    study: log.length - training.length,
    hints: sum(training, "hints"),
    clean: sum(training, "clean"),
    hard,
    weeks,
    days: side === "all" ? p.history : [...new Set(log.map((a) => a.day))],
    studied: Object.keys(p.study).filter((k) => fits(k.slice(-1)) && p.study[k])
      .length,
    perfect: Object.keys(p.study).filter(
      (k) => fits(k.slice(-1)) && checks(p, k) === 2,
    ).length,
    sides: ["w", "b"].map(
      (s) =>
        log.filter((a) => a.side === s).length +
        Object.entries(p.legacy)
          .filter(([k]) => k.endsWith(s))
          .reduce((n, [, v]) => n + v, 0),
    ),
  };
}
