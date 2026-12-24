import { test } from "node:test";
import assert from "node:assert/strict";
import { findLessons, sideFor } from "../src/catalogSearch";
import { catalog, groups, lessons } from "../src/lesson";
import { material } from "../src/material";
import { readTheme } from "../src/theme";

test("search covers every catalog item and keeps trap pairs together", () => {
  assert.deepEqual(
    new Set(findLessons("гамбит").map((h) => h.kind)),
    new Set(["Вариант", "Дебют", "Ловушка"]),
  );
  for (const group of catalog) {
    assert.ok(
      findLessons(group.title).some(
        (h) => h.kind === "Дебют" && h.group === group,
      ),
      group.title,
    );
    for (const line of groups[group.id])
      assert.ok(
        findLessons(line.title).some(
          (h) => h.kind === "Вариант" && h.line === line,
        ),
        line.title,
      );
  }
  assert.equal(
    findLessons("   ДЕТСКИЙ   мат ").filter((h) => h.kind === "Ловушка").length,
    1,
  );
  assert.deepEqual(findLessons("четырёх"), findLessons("четырех"));
  assert.equal(findLessons("  ").length, 0);
});
test("find by moves, opening and part of the variation name", () => {
  for (const query of ["1.d4 Кf6", "d4 Nf6", "d2d4 g8f6"])
    assert.ok(
      findLessons(query).some(
        (h) => h.kind === "Дебют" && h.group.id === "indian",
      ),
    );
  for (const query of ["разменный славян", "1.d4 d5 2.c4 c6 3.cxd5"])
    assert.ok(
      findLessons(query).some(
        (h) => h.kind === "Вариант" && h.line.id === "slav-exchange",
      ),
    );
  const london = findLessons("Лондон");
  assert.ok(
    london.some(
      (h) =>
        h.kind === "Дебют" &&
        h.group.id === "anti-london" &&
        sideFor(h.group, "w") === "b",
    ),
  );
  assert.ok(
    london.some(
      (h) =>
        h.kind === "Дебют" &&
        h.group.id === "london" &&
        sideFor(h.group, "b") === "w",
    ),
  );
  for (const l of lessons)
    for (const side of ["w", "b"] as const)
      assert.ok(l.sides.includes(sideFor(l, side)));
});
test("captures reflect the position on either side of an exchange", () => {
  const move = groups.slav[1].moves[4];
  assert.deepEqual(material(move.before).w, { pieces: [], lead: 0 });
  assert.deepEqual(material(move.after).w, { pieces: ["p"], lead: 1 });
  assert.deepEqual(material(groups.slav[1].moves[5].after), {
    w: { pieces: ["p"], lead: 0 },
    b: { pieces: ["p"], lead: 0 },
  });
  const fen = "rnbqkb1r/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w - - 0 1";
  assert.deepEqual(material(fen), {
    w: { pieces: ["n"], lead: 0 },
    b: { pieces: ["q"], lead: 6 },
  });
  assert.equal(readTheme().captures, 2);
  assert.equal(readTheme({ captures: 3 }).captures, 2);
  for (const captures of [0, 1, 2])
    assert.equal(readTheme({ captures }).captures, captures);
});
