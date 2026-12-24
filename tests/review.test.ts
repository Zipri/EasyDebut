import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { catalog, groups, lessons } from "../src/lesson";
import {
  Attempt,
  clearProgress,
  complete,
  migrate,
  nextLine,
} from "../src/progress";
import { defaults, readTheme } from "../src/theme";
import {
  draw,
  eligible,
  modeFor,
  dueTasks,
  remember,
  difficultTasks,
  queueRoute,
  restoreSchedule,
} from "../src/review";
import { matchLine } from "../src/practice";

const attempt: Attempt = {
  id: "italian",
  side: "b",
  mode: "practice",
  day: "2026-12-22",
  errors: 0,
  clean: 5,
  hints: 0,
  moves: 5,
  seconds: 20,
};
test("Italy: a new black variation goes to study even after white mastered the entire opening", () => {
  const [first, second] = groups.italian;
  const p = migrate({
    counts: {
      italianw: 3,
      "italian-knightsw": 3,
      "italian-evansw": 2,
      italianb: 2,
    },
  });
  assert.equal(modeFor(p, nextLine(groups.italian, first), "b"), "study");
  assert.equal(modeFor(p, second, "w"), "practice");
  assert.equal(
    modeFor(complete(p, { ...attempt, id: second.id }), second, "b"),
    "practice",
  );
});
test("Both random buttons require both marks for the exact side unless explicitly changed", () => {
  const p = migrate({
    counts: { fourw: 1, italianw: 2, "four-glekw": 2 },
    study: { fourw: true, italianw: true, "four-glekw": true },
    perfect: { italianw: true, "four-glekw": true, fourb: true },
  });
  const options = eligible(p, defaults, "w");
  assert.equal(options.length, 2);
  assert.equal(eligible(p, defaults, "b").length, 0);
  const f = catalog.find((g) => g.id === "four")!;
  const selected = draw(eligible(p, defaults, "w", f), false)!;
  assert.equal(selected.task.line.id, "four-glek");
  assert.equal(
    matchLine(selected.pool, selected.task.line, 6, "d2", "d4"),
    undefined,
  );
  assert.equal(draw(options, true, selected.task)!.task.line.id, "italian");
  assert.equal(
    draw([selected.task], false, selected.task)?.task,
    selected.task,
  );
  assert.equal(draw([], true), undefined);
});
test("Filters persist and never admit an incompatible side, difficulty or trap", () => {
  for (const randomSide of [0, 1, 2, 3])
    for (const randomLevel of [0, 1, 2, 3]) {
      const t = readTheme({
        ...defaults,
        randomAll: true,
        randomLevel,
        randomSide,
      });
      const tasks = eligible(migrate(), t, "b");
      assert.ok(tasks.length > 0);
      for (const q of tasks) {
        assert.notEqual(q.opening.id, "traps");
        assert.ok(q.line.sides.includes(q.side));
        if (randomSide !== 1)
          assert.equal(q.side, randomSide === 2 ? "w" : "b");
        if (randomLevel) assert.equal(q.line.level, randomLevel);
      }
    }
});
test("Review intervals advance only on due days, hints and mistakes shorten them", () => {
  let p = complete(migrate(), { ...attempt, mode: "study" });
  for (const [day, due] of [
    ["2026-12-23", "2026-12-26"],
    ["2026-12-26", "2027-01-02"],
    ["2027-01-02", "2027-01-16"],
    ["2027-01-16", "2027-02-15"],
    ["2027-02-15", "2027-03-17"],
  ]) {
    assert.equal(dueTasks(p, day)[0].side, "b");
    p = complete(p, { ...attempt, day });
    assert.equal(p.schedule.italianb.due, due);
    assert.equal(dueTasks(p, day).length, 0);
    assert.equal(complete(p, { ...attempt, day }).schedule.italianb.due, due);
  }
  p = complete(p, { ...attempt, day: "2027-02-16", hints: 1, clean: 4 });
  assert.equal(p.schedule.italianb.stage, 3);
  p = complete(p, { ...attempt, day: "2027-02-17", errors: 1 });
  assert.equal(p.schedule.italianb.due, "2027-02-18");
  assert.equal(dueTasks(clearProgress(p, "learning"), "2030-01-01").length, 0);
});
test("Legacy schedule reconstruction skips reset attempts and accepts undated lessons", () => {
  const schedule = restoreSchedule(
    { italianb: 1, fourw: 1 },
    [attempt, { ...attempt, day: "2027-01-01" }],
    "2027-01-01",
  );
  assert.equal(schedule.italianb.stage, 0);
  assert.equal(schedule.fourw.due, "2027-01-01");
  assert.deepEqual(restoreSchedule({}, [attempt], attempt.day), {});
});
test("Trouble cards preserve exact position across reload, deduplicate and clear independently", () => {
  const l = groups.four[0];
  let p = remember(migrate(), l, "b", 3);
  p = remember(p, groups.four[1], "b", 3);
  p = migrate(JSON.parse(JSON.stringify(p)));
  const q = difficultTasks(p);
  assert.equal(q.length, 1);
  const card = queueRoute(q, "trouble").task;
  assert.equal(card.line.moves[card.ply!].before, l.moves[3].before);
  assert.deepEqual(p.counts, {});
  assert.equal(difficultTasks(clearProgress(p, "learning")).length, 0);
  assert.equal(difficultTasks(remember(p, l, "b", 3, true)).length, 0);
});
test("New openings and traps are playable on each side, defensive lines avoid the trap", () => {
  assert.equal(catalog.length, 22);
  assert.equal(groups.traps.length, 24);
  for (const id of ["school", "legal", "elephant"]) {
    const pair = lessons.filter((l) => l.id.startsWith("trap-" + id + "-"));
    assert.equal(pair.length, 2);
    assert.notEqual(pair[0].sides, pair[1].sides);
    assert.equal(new Chess(pair[0].final).isCheckmate(), id !== "elephant");
    assert.ok(!new Chess(pair[1].final).isGameOver());
    assert.notEqual(pair[0].final, pair[1].final);
  }
});
