import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { activity, localDate, readDays, duration } from "../src/days";
import { cross, pattern } from "../src/feedback";
import { defaults, readTheme } from "../src/theme";
import { catalog, lessons } from "../src/lesson";
import history from "../src/history.json";

test("No dates in a legacy install, only one entry per local day", () => {
  assert.equal(localDate(new Date(2026, 0, 1, 0, 1)), "2026-01-01");
  assert.deepEqual(readDays(undefined), []);
  assert.deepEqual(
    readDays([
      "2026-12-20",
      "2026-12-20",
      "2026-02-30",
      null,
      3,
      "",
      "2026-12-19",
    ]),
    ["2026-12-19", "2026-12-20"],
  );
  assert.equal(activity([], "2026-01-01").current, 0);
});
test("A streak lasts until the end of the next day, a missed day preserves the record", () => {
  const days = ["2025-12-30", "2025-12-31", "2026-01-01"];
  const same = activity(days, "2026-01-01");
  assert.equal(same.current, 3);
  assert.ok(same.done);
  assert.equal(same.week[0].date, "2025-12-29");
  assert.deepEqual(
    same.week.map((d) => d.done),
    [false, true, true, true, false, false, false],
  );
  const tomorrow = activity(days, "2026-01-02");
  assert.equal(tomorrow.current, 3);
  assert.ok(!tomorrow.done);
  assert.equal(activity(days, "2026-01-03").current, 0);
  const later = activity([...days, "2026-01-04"], "2026-01-04");
  assert.equal(later.current, 1);
  assert.equal(later.record, 3);
  assert.equal(later.week[6].today, true);
});
test("Leap days and daylight saving changes count as calendar days", () => {
  for (const days of [
    ["2024-02-28", "2024-02-29", "2024-03-01"],
    ["2026-03-28", "2026-03-29", "2026-03-30"],
    ["2026-10-24", "2026-10-25", "2026-10-26"],
  ])
    assert.equal(activity(days, days[2]).current, 3);
  assert.deepEqual([1, 2, 7, 11, 14, 21, 32, 111].map(duration), [
    "1 день",
    "2 дня",
    "7 дней",
    "11 дней",
    "14 дней",
    "21 день",
    "32 дня",
    "111 дней",
  ]);
});
test("Cells use light ticks, including skipped cells and exact diagonals", () => {
  const start = { col: 1, row: 6 };
  assert.equal(cross(start, 1.3, 6.1).steps, 0);
  assert.equal(cross(start, 1.5, 4.4).steps, 2);
  assert.equal(cross(start, 4.5, 3.5).steps, 3);
  assert.equal(cross(start, 0.5, 7.5).steps, 1);
  assert.equal(cross(start, -0.1, 7.5).steps, 0);
  assert.equal(cross(start, 8, 7.5).steps, 0);
  assert.equal(pattern(defaults, "cell", 3)?.count, 3);
});
test("Jitter near an edge stays silent, reversing direction is counted", () => {
  let cell = { col: 1, row: 2 };
  const ticks = [1.95, 2.01, 2.12, 2.01, 1.99, 2.02, 1.8].map((x) => {
    const next = cross(cell, x, 2.4);
    cell = next.cell;
    return next.steps;
  });
  assert.deepEqual(ticks, [0, 0, 1, 0, 0, 0, 1]);
});
test("Levels change amplitude AND duration on all gestures. Muting ticks preserves moves", () => {
  for (const event of ["pick", "correct", "miss", "cell"] as const) {
    const levels = [0, 1, 2].map((strength) =>
      pattern(readTheme({ strength }), event)!,
    );
    for (let i = 1; i < 3; i++) {
      assert.ok(levels[i].ms > levels[i - 1].ms);
      assert.ok(levels[i].amplitude > levels[i - 1].amplitude);
    }
    assert.equal(pattern({ ...defaults, vibration: false }, event), undefined);
  }
  const noCells = readTheme({ cells: false });
  assert.ok(defaults.cells);
  assert.equal(pattern(noCells, "cell"), undefined);
  assert.ok(pattern(noCells, "pick")!.ms < pattern(noCells, "correct")!.ms);
  assert.equal(pattern(noCells, "miss")!.count, 2);
});
test("Every opening has an offline illustration, all histories refer to playable lines", () => {
  for (const item of catalog) assert.ok(item.id in history);
  for (const [id, story] of Object.entries(history)) {
    assert.ok(lessons.some((l) => l.id === id));
    if (story.pic === "board") {
      assert.ok(story.source.startsWith("https://"));
      continue;
    }
    assert.ok(existsSync("src/history/" + story.pic + ".webp"));
    assert.ok(
      story.source.startsWith("https://") &&
        story.image.startsWith("https://commons.wikimedia.org/"),
    );
  }
});
test("Off-centre diagonal touches skip transient corner contact", () => {
  const start = { col: 3, row: 4 };
  const pending = cross(start, 4.1, 4.03);
  assert.equal(pending.steps, 0);
  assert.equal(cross(pending.cell, 4.23, 3.83).steps, 1);
});
