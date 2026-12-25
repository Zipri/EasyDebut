import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { catalog, groups, lessons } from "../src/lesson";
import { migrate, complete, checks, clearProgress } from "../src/progress";
import { encodeBackup, decodeBackup } from "../src/backup";
import {
  remember,
  difficultTasks,
  dueTasks,
  reviewBatch,
  modeFor,
} from "../src/review";
import {
  favoriteKey,
  favoritesOf,
  toggleFavorite,
  resetItem,
  Item,
} from "../src/collection";
import { exercises, notation } from "../src/notationTasks";
const group = catalog.find((g) => g.id === "italian")!;
const opening: Item = { kind: "Дебют", group };
const variant: Item = { kind: "Вариант", group, line: groups.italian[0] };
const restore = (p: ReturnType<typeof migrate>) =>
  decodeBackup(encodeBackup(p));
test("Opening and first variation are independent favorites, backed up in order", () => {
  const old = migrate();
  assert.deepEqual(favoritesOf(restore(old)), []);
  const p = toggleFavorite(toggleFavorite(old, opening), variant);
  assert.deepEqual(favoritesOf(restore(p)), [variant, opening]);
  assert.deepEqual(favoritesOf(toggleFavorite(p, variant)), [opening]);
  assert.deepEqual(favoritesOf(clearProgress(p, "learning")), [
    variant,
    opening,
  ]);
  assert.throws(() => restore({ ...old, favorites: ["group:missing"] }));
  assert.throws(() =>
    restore({
      ...old,
      favorites: [favoriteKey(opening), favoriteKey(opening)],
    }),
  );
});
test("Selective reset preserves lifetime stats, favorites, other lines and the opposite color", () => {
  let p = toggleFavorite(migrate(), variant);
  for (const line of [...groups.italian, groups.four[0]]) {
    for (const side of ["w", "b"] as const)
      for (const mode of ["study", "practice"] as const)
        p = complete(p, {
          side,
          mode,
          id: line.id,
          day: "2026-12-25",
          moves: 4,
          clean: 4,
          hints: 0,
          errors: 0,
          seconds: 10,
        });
  }
  p = remember(remember(p, variant.line, "w", 0), variant.line, "b", 1);
  const q = restore(resetItem(p, variant, "w"));
  assert.equal(checks(p, "italianw"), 2);
  assert.equal(checks(q, "italianw"), 0);
  assert.equal(checks(q, "italianb"), 2);
  assert.equal(modeFor(q, variant.line, "w"), "study");
  assert.equal(checks(q, groups.italian[1].id + "w"), 2);
  assert.deepEqual(
    difficultTasks(q).map((t) => t.side),
    ["b"],
  );
  assert.equal(q.schedule.italianw, undefined);
  const r = restore(resetItem(q, opening, "w"));
  for (const l of groups.italian) {
    assert.equal(r.schedule[l.id + "w"], undefined);
    assert.equal(checks(r, l.id + "b"), 2);
    assert.equal(checks(r, l.id + "w"), 0);
  }
  assert.equal(checks(r, "fourw"), 2);
  for (const k of ["days", "history", "legacy", "log", "favorites"] as const)
    assert.deepEqual(r[k], p[k]);
});
test("17 scheduled tasks make short batches and only finished tasks leave the queue", () => {
  const keys = lessons
    .filter((l) => l.sides.includes("w"))
    .slice(0, 17)
    .map((l) => l.id + "w");
  const p = migrate({ counts: Object.fromEntries(keys.map((k) => [k, 1])) });
  const due = dueTasks(p, "2099-01-01");
  assert.equal(due.length, 17);
  assert.deepEqual(reviewBatch(due), due.slice(0, 3));
  assert.equal(reviewBatch(due, 1).length, 1);
  assert.equal(reviewBatch(due, 5).length, 5);
  assert.equal(reviewBatch(due.slice(-2)).length, 2);
  const next = complete(p, {
    id: due[0].line.id,
    day: "2099-01-01",
    side: "w",
    mode: "practice",
    errors: 0,
    hints: 0,
    seconds: 10,
    moves: 5,
    clean: 5,
  });
  assert.deepEqual(dueTasks(next, "2099-01-01"), due.slice(1));
});
test("Notation gives five independent playable moves for either side, with Russian and English symbols", () => {
  for (const side of ["w", "b"] as const)
    for (const n of [0, 0.2, 0.5, 0.99999]) {
      const tasks = exercises(side, () => n);
      assert.equal(tasks.length, 5);
      for (const t of tasks) {
        assert.equal(t.moves.length, 1);
        const m = t.moves[0];
        assert.equal(m.color, side);
        assert.equal(
          new Chess(m.before).move(m.san, { strict: true }).after,
          t.final,
        );
        assert.ok(
          notation(m).description.includes(m.from) &&
            notation(m).description.includes(m.to),
        );
      }
    }
  const m = groups.italian[0].moves[2];
  assert.equal(notation(m).ru, "Кf3");
  assert.equal(notation({ ...m, san: "Bxe5+" }).ru, "Сxe5+");
  assert.equal(notation({ ...m, san: "Kf8" }).ru, "Крf8");
});
