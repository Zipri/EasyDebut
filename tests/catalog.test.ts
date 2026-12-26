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

test("C50 reproduces the position after Bg5, including the side to move", () => {
  const line = groups.italian.find((l) => l.id === "italian-four-knights")!;
  assert.equal(line.sides, "wb");
  assert.equal(line.moves[12].san, "Bg5");
  assert.equal(
    line.moves[12].after,
    "r1bq1rk1/ppp2ppp/2np1n2/2b1p1B1/2B1P3/2NP1N2/PPP2PPP/R2Q1RK1 b - - 3 7",
  );
  assert.equal(line.moves[13].san, "h6");
  for (const query of [
    "тихая игра четыре коня",
    "итальянская 4 коня",
    "Giuoco Pianissimo",
    "1.e4 e5 2.Кf3 Кc6 3.Сc4 Сc5 4.d3 Кf6 5.Кc3",
    "C50",
  ])
    assert.ok(
      findLessons(query).some((h) => h.kind === "Вариант" && h.line === line),
      query,
    );
});

test("Every line belongs to its opening by move order, with no silent duplicate endpoints", () => {
  const roots: Record<string, string> = {
    four: "e4 e5 Nf3 Nc6 Nc3 Nf6",
    italian: "e4 e5 Nf3 Nc6 Bc4",
    scotch: "e4 e5 Nf3 Nc6 d4",
    spanish: "e4 e5 Nf3 Nc6 Bb5",
    london: "d4 d5",
    queen: "d4 d5 c4",
    declined: "d4 d5 c4 e6",
    slav: "d4 d5 c4 c6",
    caro: "e4 c6",
    scandi: "e4 d5",
    french: "e4 e6",
    vienna: "e4 e5 Nc3",
    bishop: "e4 e5 Bc4",
    petrov: "e4 e5 Nf3 Nf6",
    philidor: "e4 e5 Nf3 d6",
    kings: "e4 e5 f4",
    sicilian: "e4 c5",
    english: "c4",
    kid: "d4 Nf6 c4 g6",
    pirc: "e4 d6 d4 Nf6 Nc3 g6",
    "anti-london": "d4",
    indian: "d4 Nf6 c4 e6",
  };
  const lines = catalog.flatMap((g) => groups[g.id]);
  assert.equal(lines.length, 77);
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length);
  const position = (fen: string) => fen.split(" ").slice(0, 4).join(" ");
  const overlaps: string[] = [];
  for (const group of catalog)
    for (const line of groups[group.id]) {
      const san = line.moves.map((m) => m.san);
      assert.ok(
        (san.join(" ") + " ").startsWith(roots[group.id] + " "),
        line.id,
      );
      if (["london", "anti-london"].includes(group.id))
        assert.ok(san.slice(0, 5).includes("Bf4"));
      if (san.slice(0, 4).join(" ") === roots.slav)
        assert.equal(group.id, "slav");
      if (group.id === "queen") assert.ok(["dxc4", "e6"].includes(san[3]));
      for (const other of lines) {
        if (
          line === other ||
          ![...line.sides].some((s) => other.sides.includes(s))
        )
          continue;
        if (other.moves.some((m) => position(m.after) === position(line.final)))
          overlaps.push(line.id + " → " + other.id);
      }
    }
  // Different starting moves are intentional here. Review any new overlap.
  assert.deepEqual(
    overlaps.sort(),
    [
      "vienna → bishop",
      "bishop → vienna",
      "bishop-berlin → italian-four-knights",
      "petrov-knights → four-spanish",
      "philidor-h → philidor-n",
    ].sort(),
  );
});
