import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import {
  lessons,
  at,
  indexOf,
  classify,
  transition,
  initial,
} from "../src/lesson";
for (const side of ["w", "b"] as const) {
  test("Board orientation " + side, () => {
    assert.equal(at(0, side), side === "w" ? "a8" : "h1");
    for (let i = 0; i < 64; i++) assert.equal(indexOf(at(i, side), side), i);
  });
  const lines = lessons.filter((l) => l.sides.includes(side));
  assert.equal(lines.length, 6);
  for (const l of lines)
    test(l.title + " " + side, () => {
      const c = new Chess();
      let s = initial;
      assert.ok(l.plan[side]);
      for (const move of l.moves) {
        assert.equal(move.before, c.fen());
        assert.equal(move.color, c.turn());
        assert.ok(move.why);
        assert.equal(classify(c, move, move.from, move.to), "correct");
        s = transition(s, move.color === side ? "correct" : "reply");
        c.move({ from: move.from, to: move.to });
        assert.equal(c.fen(), move.after);
      }
      assert.equal(c.fen(), l.final);
      assert.equal(s.clean, l.moves.filter((m) => m.color === side).length);
      assert.equal(s.ply, l.moves.length);
    });
}
test("Off-line moves and blocked moves", () => {
  const c = new Chess(),
    m = lessons[0].moves[0];
  assert.equal(classify(c, m, "b1", "b3"), "illegal");
  assert.equal(classify(c, m, "d2", "d4"), "miss");
  assert.equal(c.fen(), m.before);
});
test("Hints and errors reset only after success", () => {
  let s = transition(initial, "miss");
  s = transition(transition(s, "hint"), "hint");
  assert.equal(s.hints, 1);
  s = transition(s, "miss");
  assert.equal(s.ply, 0);
  assert.equal(s.streak, 2);
  s = transition(s, "correct");
  assert.equal(s.streak, 0);
  assert.equal(s.errors, 2);
  assert.equal(s.clean, 0);
  assert.equal(s.reveal, false);
});
