import { validFavorites } from "./collection";
import definitions from "./traps.json";
import { lessons } from "./lesson";
import { Progress } from "./progress";
import { intervals, troubleKey } from "./review";
import { readDays } from "./days";

const lines = new Map(lessons.map((l) => [l.id, l]));
const keys = new Set(
  lessons.flatMap((l) => Array.from(l.sides, (s) => l.id + s)),
);
function check(condition: unknown): asserts condition {
  if (!condition)
    throw new Error("Некорректная или несовместимая копия EasyDebut");
}
function object(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
const count = (n: unknown) =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const date = (d: unknown) => readDays([d]).length === 1;
function calendar(a: string[]) {
  check(
    Array.isArray(a) &&
      readDays(a).length === a.length &&
      a.every((d, i) => !i || d > a[i - 1]),
  );
}
export function validate(data: unknown): asserts data is Progress {
  check(object(data));
  const p = data as Progress;
  if (p.favorites !== undefined) check(validFavorites(p.favorites));
  if (p.seenTraps !== undefined)
    check(
      Array.isArray(p.seenTraps) &&
        p.seenTraps.length <= definitions.length &&
        p.seenTraps.every((id) => definitions.some((t) => t.id === id)),
    );
  calendar(p.days);
  calendar(p.history);
  for (const field of ["legacy", "counts", "study", "perfect"] as const) {
    check(object(p[field]));
    for (const [k, v] of Object.entries(p[field])) {
      check(
        keys.has(k) &&
          (field === "legacy" || field === "counts"
            ? count(v)
            : typeof v === "boolean"),
      );
    }
  }
  check(object(p.schedule) && object(p.difficult));
  for (const [k, r] of Object.entries(p.schedule)) {
    check(
      keys.has(k) &&
        r &&
        date(r.day) &&
        date(r.due) &&
        count(r.stage) &&
        r.stage < intervals.length,
    );
  }
  for (const [k, t] of Object.entries(p.difficult)) {
    const l = lines.get(t?.id);
    check(
      l &&
        count(t.ply) &&
        l.moves[t.ply]?.color === t.side &&
        keys.has(t.id + t.side) &&
        troubleKey(l, t.ply) === k,
    );
  }
  check(Array.isArray(p.log));
  const seen = new Set<string>();
  for (const a of p.log) {
    check(
      a &&
        typeof a.day === "string" &&
        typeof a.id === "string" &&
        (a.side === "w" || a.side === "b") &&
        keys.has(a.id + a.side) &&
        (a.mode === "study" || a.mode === "practice"),
    );
    if (!seen.has(a.day)) {
      check(date(a.day));
      seen.add(a.day);
    }
    check(
      count(a.seconds) &&
        count(a.moves) &&
        count(a.errors) &&
        count(a.hints) &&
        count(a.clean) &&
        a.clean <= a.moves,
    );
  }
}
export function encodeBackup(progress: Progress) {
  return JSON.stringify({ format: "EasyDebut", version: 1, progress });
}
export function decodeBackup(raw: string): Progress {
  const file = JSON.parse(raw.replace(/^\uFEFF/, ""));
  check(file?.format === "EasyDebut" && file.version === 1);
  const p: unknown = file.progress;
  validate(p);
  const {
    counts,
    study,
    perfect,
    days,
    history,
    legacy,
    difficult,
    schedule,
    log,
  } = p;
  return {
    ...(p.favorites ? { favorites: p.favorites } : {}),
    ...(p.seenTraps ? { seenTraps: p.seenTraps } : {}),
    counts,
    study,
    perfect,
    days,
    history,
    legacy,
    difficult,
    schedule,
    log,
  };
}
