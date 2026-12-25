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
  favorites?: string[];
  seenTraps?: string[];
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
    ...(Array.isArray(saved.favorites) ? { favorites: saved.favorites } : {}),
    ...(Array.isArray(saved.seenTraps) ? { seenTraps: saved.seenTraps } : {}),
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
    : {
        ...p,
        seenTraps: [],
        counts: {},
        study: {},
        perfect: {},
        schedule: {},
        difficult: {},
      };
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
  const buckets = collections
    .filter((l) => side === "all" || l.sides.includes(side))
    .map((l) => ({ id: l.id, title: l.title, missed: 0, total: 0 }));
  const opening = new Map(
    buckets.flatMap((b) => groups[b.id].map((l) => [l.id, b] as const)),
  );
  const weeks = Array<number>(8).fill(0),
    days = new Set<string>(),
    sides = [0, 0];
  const bucketsByDay = new Map<string, number>(),
    now = Date.parse(today);
  let old = 0,
    sessions = 0,
    training = 0,
    seconds = 0,
    trainingTime = 0,
    moves = 0,
    errors = 0,
    hints = 0,
    clean = 0;
  for (const [k, n] of Object.entries(p.legacy)) {
    const c = k.slice(-1);
    sides[c === "w" ? 0 : 1] += n;
    if (fits(c)) old += n;
  }
  for (const a of p.log) {
    if (!fits(a.side)) continue;
    sessions++;
    seconds += a.seconds;
    sides[a.side === "w" ? 0 : 1]++;
    days.add(a.day);
    let week = bucketsByDay.get(a.day);
    if (week === undefined) {
      week = 7 - Math.floor((now - Date.parse(a.day)) / 604800000);
      bucketsByDay.set(a.day, week);
    }
    if (week >= 0 && week < 8) weeks[week]++;
    if (a.mode !== "practice") continue;
    training++;
    trainingTime += a.seconds;
    moves += a.moves;
    errors += a.errors;
    hints += a.hints;
    clean += a.clean;
    const b = opening.get(a.id);
    if (b) {
      b.missed += a.errors;
      b.total += a.moves + a.errors;
    }
  }
  const hard = buckets
    .filter((b) => b.missed)
    .map(({ title, missed, total }) => ({
      title,
      missed,
      total,
      rate: missed / total,
    }))
    .sort((a, b) => b.rate - a.rate || b.missed - a.missed);
  return {
    old,
    sessions: sessions + old,
    seconds,
    trainingTime,
    moves,
    errors,
    accuracy: moves ? Math.round((moves * 100) / (moves + errors)) : null,
    training,
    study: sessions - training,
    hints,
    clean,
    hard,
    weeks,
    days: side === "all" ? p.history : [...days],
    sides,
    studied: Object.keys(p.study).filter((k) => fits(k.slice(-1)) && p.study[k])
      .length,
    perfect: Object.keys(p.study).filter(
      (k) => fits(k.slice(-1)) && checks(p, k) === 2,
    ).length,
  };
}
