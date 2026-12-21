import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, transition, groups, lessons } from "../src/lesson";
import { chooseLine, studied, matchLine, hint } from "../src/practice";
import { pattern } from "../src/feedback";
import { defaults, readTheme } from "../src/theme";

test("Every trainable position has two Russian clues without notation", () => {
  const keys = new Set();
  for (const l of lessons)
    for (const m of l.moves)
      if (l.sides.includes(m.color)) {
        for (const n of [1, 2]) {
          const clue = hint(m, n);
          assert.ok(clue && clue.length >= 14, l.id + " " + m.from + m.to);
          assert.doesNotMatch(clue, /[a-h][1-8]/);
        }
        assert.notEqual(hint(m, 1), hint(m, 2));
        keys.add(m.before + " " + m.from + m.to);
      }
  assert.equal(keys.size, 221);
});
test("Mistakes give red, idea, detail, arrow; manual help never regresses", () => {
  let s = initial;
  for (const n of [0, 1, 2, 3, 3]) {
    s = transition(s, "miss");
    assert.equal(s.level, n);
  }
  assert.equal(s.hints, 0);
  s = transition(s, "correct");
  assert.equal(s.level, 0);
  for (const n of [1, 2, 3, 3]) {
    s = transition(s, "hint");
    assert.equal(s.level, n);
  }
  assert.equal(s.hints, 3);
  assert.equal(transition(s, "miss").level, 3);
  assert.equal(transition(s, "correct").clean, 0);
});
test("The random pool only contains completed lines for this color, including zero and one", () => {
  const group = groups.italian;
  assert.deepEqual(studied(group, {}, "b"), []);
  const single = studied(group, { italianw: 1, "italian-knightsb": 2 }, "w");
  assert.equal(chooseLine(single, () => 0.999).id, "italian");
  assert.equal(
    chooseLine(
      studied(
        group,
        { italianw: 1, "italian-evansw": 3, "italian-knightsb": 2 },
        "w",
      ),
      () => 0.51,
    ).id,
    "italian-evans",
  );
  const f = studied(groups.four, { fourw: 1, "four-glekb": 1 }, "w");
  assert.equal(matchLine(f, f[0], 6, "g2", "g3"), undefined);
});
test("Alternate continuations must respect the entire path, including the opponent", () => {
  const pool = groups.four;
  const l = pool[0];
  assert.equal(matchLine(pool, l, 6, "g2", "g3")?.id, "four-glek");
  assert.equal(matchLine(pool, l, 6, "a2", "a4"), undefined);
  assert.equal(matchLine(pool, l, 8, "c3", "d5")?.id, "four-belgrade");
  assert.equal(matchLine(pool, l, 8, "c3", "e4"), undefined);
  assert.equal(matchLine(pool, l, 11, "d7", "c6")?.id, "four-queen");
});
test("Every branch in the catalogue can be reached from any matching prefix", () => {
  for (const pool of Object.values(groups))
    for (const start of pool)
      for (const target of pool) {
        const first = target.moves.findIndex(
          (m, i) =>
            m.from !== start.moves[i]?.from || m.to !== start.moves[i]?.to,
        );
        if (first < 0) continue;
        const { from, to, before } = target.moves[first];
        const result = matchLine(pool, start, first, from, to);
        assert.equal(result?.moves[first].before, before);
        assert.equal(result?.moves[first].to, to);
      }
});
test("Each slider has an independent zero setting and preferences survive upgrades", () => {
  const theme = readTheme({
    strength: 0,
    vibration: false,
    board: 2,
    set: 9,
    cells: false,
  });
  assert.ok(theme.correct < defaults.correct);
  assert.equal(theme.board, 2);
  assert.equal(theme.vibration, false);
  for (const event of ["pick", "cell", "correct", "miss"] as const) {
    assert.equal(pattern({ ...defaults, [event]: 0 }, event), undefined);
    assert.equal(pattern({ ...defaults, [event]: 100 }, event)?.amplitude, 255);
  }
  const v = {
    ...defaults,
    volume: 0,
    correct: 1,
    miss: 99,
    cell: 50,
    remind: true,
    minute: 1439,
    speed: 175,
    coordinates: false,
    errorSound: false,
  };
  assert.deepEqual(readTheme(JSON.parse(JSON.stringify(v))), v);
  assert.deepEqual(
    readTheme({ speed: -1, minute: 1440, volume: 240 }),
    defaults,
  );
});
