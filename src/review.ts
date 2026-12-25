import { collections, catalog, groups, Lesson, Side, Mode } from "./lesson";
import type { Progress, Attempt } from "./progress";
import type { Theme } from "./theme";

export const intervals = [1, 3, 7, 14, 30];
export type Schedule = Record<
  string,
  { day: string; due: string; stage: number }
>;
export type Trouble = { id: string; side: Side; ply: number };
export type Difficult = Record<string, Trouble>;
export type Task = { line: Lesson; side: Side; opening: Lesson; ply?: number };
export type Route = {
  kind: "opening" | "variant" | "review" | "trouble";
  task: Task;
  pool: Lesson[];
  index: number;
  queue: Task[];
};
const pairs = collections.flatMap((opening) =>
  groups[opening.id].flatMap((line) =>
    (["w", "b"] as const)
      .filter((side) => line.sides.includes(side))
      .map((side) => ({ line, opening, side })),
  ),
);
const byKey = new Map(pairs.map((t) => [t.line.id + t.side, t]));
export function modeFor(p: Progress, line: Lesson, side: Side): Mode {
  return p.counts[line.id + side] ? "practice" : "study";
}
export function scheduleNext(schedule: Schedule, a: Attempt) {
  const key = a.id + a.side,
    old = schedule[key];
  let stage = old?.stage ?? 0;
  if (a.errors) stage = 0;
  else if (a.hints || a.mode === "study") stage = Math.max(0, stage - 1);
  else if (old && a.day >= old.due)
    stage = Math.min(intervals.length - 1, stage + 1);
  const due = new Date(Date.parse(a.day) + intervals[stage] * 86400000)
    .toISOString()
    .slice(0, 10);
  // Repeating early should not postpone a scheduled review.
  if (old && a.day < old.due && due >= old.due)
    return { ...schedule, [key]: { ...old, stage, day: a.day } };
  return { ...schedule, [key]: { day: a.day, due, stage } };
}
export function restoreSchedule(
  counts: Progress["counts"],
  log: Attempt[],
  today: string,
) {
  let schedule: Schedule = {};
  const remaining = { ...counts };
  // The log survives a reset, but counts describe only post-reset attempts.
  const current: Attempt[] = [];
  for (let i = log.length - 1; i >= 0; i--) {
    const a = log[i],
      key = a.id + a.side;
    if (!remaining[key]) continue;
    remaining[key]--;
    current.push(a);
  }
  for (const a of current.reverse()) schedule = scheduleNext(schedule, a);
  for (const key in counts)
    if (counts[key] && !schedule[key])
      schedule[key] = { day: today, due: today, stage: 0 };
  return schedule;
}
export function dueTasks(p: Progress, today: string): Task[] {
  return Object.entries(p.schedule)
    .filter(([k, v]) => v.due <= today && p.counts[k] && byKey.has(k))
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([key]) => byKey.get(key)!);
}
export function troubleKey(line: Lesson, ply: number) {
  const m = line.moves[ply];
  return m.before.split(" ").slice(0, 4).join(" ") + " " + m.from + m.to;
}
export function difficultTasks(p: Progress): Task[] {
  return Object.entries(p.difficult).flatMap(([key, { id, side, ply }]) => {
    const task = byKey.get(id + side);
    return task &&
      task.line.moves[ply]?.color === side &&
      troubleKey(task.line, ply) === key
      ? [{ ...task, ply }]
      : [];
  });
}
export function remember(
  p: Progress,
  line: Lesson,
  side: Side,
  ply: number,
  solved = false,
): Progress {
  const k = troubleKey(line, ply);
  if (solved ? !p.difficult[k] : !!p.difficult[k]) return p;
  const copy = { ...p.difficult };
  if (solved) delete copy[k];
  else copy[k] = { id: line.id, side, ply };
  return { ...p, difficult: copy };
}
export const levels = ["Любая", "Лёгкая", "Средняя", "Повышенная"];
export const colors = ["Как в списке", "Случайная", "Белые", "Чёрные"];
export function eligible(
  p: Progress,
  t: Theme,
  current: Side,
  opening?: Lesson,
): Task[] {
  const side = [current, "any", "w", "b"][t.randomSide];
  return pairs.filter(
    (q) =>
      (opening ? q.opening.id === opening.id : catalog.includes(q.opening)) &&
      (side === "any" || side === q.side) &&
      (!t.randomLevel || t.randomLevel === q.line.level) &&
      (t.randomAll ||
        (p.study[q.line.id + q.side] && p.perfect[q.line.id + q.side])),
  );
}
export function draw(
  options: Task[],
  global: boolean,
  previous?: Task,
  random = Math.random,
): Route | undefined {
  if (!options.length) return;
  const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)];
  const another =
    global && options.some((t) => t.opening.id !== previous?.opening.id);
  const candidates = options.filter((t) =>
    another
      ? t.opening.id !== previous?.opening.id
      : t.line.id !== previous?.line.id || t.side !== previous.side,
  );
  const choices = candidates.length ? candidates : options;
  const side = pick([...new Set(choices.map((t) => t.side))]);
  const sameSide = choices.filter((t) => t.side === side);
  const opening = pick([...new Set(sameSide.map((t) => t.opening))]);
  const pool = sameSide.filter((t) => t.opening === opening);
  return {
    task: pick(pool),
    kind: global ? "opening" : "variant",
    pool: pool.map((t) => t.line),
    index: 0,
    queue: [],
  };
}
export function queueRoute(
  queue: Task[],
  kind: "review" | "trouble",
  index = 0,
): Route {
  const task = queue[index];
  return { task, kind, queue, index, pool: [task.line] };
}

// Slicing never mutates the schedule. Unfinished lines stay due.
export function reviewBatch(tasks: Task[], limit = 3) {
  return tasks.slice(0, limit);
}
