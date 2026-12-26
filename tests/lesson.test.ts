import { classics } from "../src/classics";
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
  assert.equal(lines.length, side==='w'?74:78);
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
  assert.equal(s.hints, 2);
  s = transition(s, "miss");
  assert.equal(s.ply, 0);
  assert.equal(s.streak, 2);
  s = transition(s, "correct");
  assert.equal(s.streak, 0);
  assert.equal(s.errors, 2);
  assert.equal(s.clean, 0);
  assert.equal(s.level, 0);
});
import { catalog, four, notes } from "../src/lesson";
import { boards, pieces, readTheme, defaults } from "../src/theme";

test("The original Four Knights key remains playable, with thirteen distinct lines", () => {
  assert.equal(four.length, 13);
  assert.equal(four[0].id, "four");
  assert.equal(four[0].final, catalog.find((l) => l.id === "four")!.final);
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length);
  assert.equal(new Set(four.map((l) => l.final)).size, four.length);
  for (const l of four) {
    assert.equal(l.sides, "wb");
    assert.equal(l.moves[5].after, four[0].moves[5].after);
  }
});
test("Practice stays silent; every study move has a readable explanation", () => {
  for (const l of lessons)
    for (const side of ["b", "w"] as const) {
      if (!l.sides.includes(side)) continue;
      for (let ply = 0; ply <= l.moves.length; ply++) {
        assert.equal(notes("practice", l, ply, side), null);
        const n = notes("study", l, ply, side);
        if (l.moves[ply]?.color === side)
          assert.equal(n?.own, l.moves[ply].why);
        if (ply > 0 && l.moves[ply - 1].color !== side)
          assert.equal(n?.reply, l.moves[ply - 1].why);
      }
    }
});
test("All themes round-trip and missing or stale preferences fall back to classic", () => {
  assert.deepEqual(readTheme(), defaults);
  assert.deepEqual(readTheme({ board: -1, set: pieces.length }), defaults);
  boards.forEach((_, board) =>
    pieces.forEach((_, set) =>
      assert.deepEqual(readTheme({ board, set }), { ...defaults, board, set }),
    ),
  );
});

import { groups } from "../src/lesson";
import art from "../src/sets.json";

test("All original lessons keep their progress key and gain distinct variations", () => {
  for (const original of catalog) {
    const group = groups[original.id];
    assert.equal(group[0].id, original.id);
    assert.deepEqual(group[0].moves, original.moves);
    assert.ok(group.length >= (original.id === "queen" ? 2 : 3));
    assert.ok(group.every((l) => l.sides === original.sides));
    assert.equal(
      new Set(group.map((l) => l.final.split(" ").slice(0, 4).join(" "))).size,
      group.length,
    );
  }
});
test("Migrating older themes enables medium feedback and preserves styling", () => {
  assert.deepEqual(readTheme({ board: 3, set: 2 }), {
    ...defaults,
    board: 3,
    set: 2,
    w: 0,
    b: 0,
    vibration: true,
    cells: true,
  });
  assert.deepEqual(readTheme({ w: 9, b: -1, strength: 3 }), defaults);
  for (const strength of [0, 1, 2])
    for (const vibration of [true, false]) {
      const prefs = { ...readTheme({ strength }), vibration, w: 7, b: 4 };
      assert.deepEqual(readTheme(JSON.parse(JSON.stringify(prefs))), prefs);
    }
});
test("Imported pieces all have six complete, recolorable shapes", () => {
  assert.equal(Object.keys(art).length, pieces.length - 3 - classics.length);
  for (const set of Object.values(art)) {
    assert.equal(Object.keys(set).sort().join(""), "bknpqr");
    for (const layers of Object.values(set)) {
      assert.ok(layers.some((layer) => layer.fill === "color"));
      assert.ok(layers.every((layer) => layer.d.length > 0 && layer.w >= 0));
    }
  }
});
test("Eight original sets have complete, distinct profiles and details", () => {
  assert.equal(classics.length, 8);
  for (const set of classics) {
    assert.equal(Object.keys(set).sort().join(""), "bknpqr");
    for (const [body, detail] of Object.values(set)) {
      assert.match(body, /^M.+Z$/);
      assert.match(detail, /^M/);
    }
  }
  assert.equal(
    new Set(classics.flatMap((set) => Object.values(set).map(([body]) => body)))
      .size,
    48,
  );
});
