import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clearProgress,
  checks,
  complete,
  report,
  migrate,
  ordered,
  nextLine,
  Attempt,
} from "../src/progress";
import { catalog, groups } from "../src/lesson";
const a: Attempt = {
  id: "four",
  day: "2026-12-21",
  mode: "study",
  side: "w",
  seconds: 22,
  moves: 8,
  errors: 0,
  clean: 8,
  hints: 0,
};
test("old counts become one mark and never inflate detailed metrics", () => {
  const data = migrate({ counts: { fourw: 10, fourb: 1 }, days: [a.day] });
  assert.equal(checks(data, "fourw"), 1);
  assert.equal(report(data, "all", a.day).sessions, 11);
  assert.equal(report(data, "b", a.day).accuracy, null);
  assert.deepEqual(report(data, "all", a.day).days, [a.day]);
});
test("both requirements for mastery are independent and durable", () => {
  const study = complete(migrate(), a),
    trained = complete(study, { ...a, mode: "practice", errors: 2 });
  assert.equal(checks(trained, "fourw"), 1);
  const perfect = complete(trained, {
    ...a,
    mode: "practice",
    hints: 1,
    clean: 7,
  });
  assert.equal(
    checks(complete(perfect, { ...a, mode: "practice", errors: 1 }), "fourw"),
    2,
  );
  const training = complete(migrate(), { ...a, mode: "practice" });
  assert.equal(checks(training, "fourw"), 0);
  assert.equal(checks(complete(training, a), "fourw"), 2);
  assert.equal(checks(perfect, "fourb"), 0);
});
test("resets are independent and preserve statistics across reloads", () => {
  const p = complete(migrate(), a);
  const first = migrate(
    JSON.parse(JSON.stringify(clearProgress(p, "learning"))),
  );
  assert.equal(checks(first, "fourw"), 0);
  assert.deepEqual(first.counts, {});
  assert.deepEqual(first.days, [a.day]);
  const second = clearProgress(p, "series");
  assert.deepEqual(second.days, []);
  assert.equal(checks(second, "fourw"), 1);
  for (const value of [first, second]) {
    assert.equal(report(value, "all", a.day).sessions, 1);
    assert.deepEqual(report(value, "all", a.day).days, [a.day]);
  }
});
test("reports separate study, colors, weeks and denominators", () => {
  const p = complete(
    complete(complete(migrate(), a), { ...a, mode: "practice", errors: 2 }),
    { ...a, side: "b", day: "2026-12-14" },
  );
  const r = report(p, "all", a.day);
  assert.equal(r.accuracy, 80);
  assert.equal(r.seconds, 66);
  assert.equal(r.training, 1);
  assert.equal(r.hard[0].rate, 0.2);
  assert.deepEqual(r.weeks, [0, 0, 0, 0, 0, 0, 1, 2]);
  assert.deepEqual(r.sides, [2, 1]);
  assert.equal(report(p, "b", a.day).sessions, 1);
  assert.equal(report(p, "b", a.day).errors, 0);
});
test("both catalogues sort without mutating recommended order; next wraps", () => {
  for (const list of [catalog, ...Object.values(groups)]) {
    const copy = [...list];
    const az = ordered(list, 1),
      diff = ordered(list, 2);
    assert.ok(
      az.every(
        (l, i) => !i || az[i - 1].title.localeCompare(l.title, "ru") <= 0,
      ),
    );
    assert.ok(diff.every((l, i) => !i || diff[i - 1].level <= l.level));
    assert.deepEqual(ordered(list, 0), copy);
    assert.equal(nextLine(az, az[az.length - 1]), az[0]);
  }
});
