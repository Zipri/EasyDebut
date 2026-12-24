import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import {
  puzzles,
  decide,
  known,
  drawTrap,
  position,
  roleOf,
  trapFor,
} from "../src/traps";
import { clearProgress, migrate, checks } from "../src/progress";
import { encodeBackup, decodeBackup } from "../src/backup";
import { groups } from "../src/lesson";

test("Each trap has two unique lessons and a different random successor", () => {
  assert.equal(puzzles.length, 12);
  assert.equal(
    new Set(puzzles.flatMap((t) => [t.attack, t.defense])).size,
    groups.traps.length,
  );
  for (const t of puzzles) {
    assert.notEqual(
      drawTrap(t, () => 0),
      t,
    );
    assert.notEqual(
      drawTrap(t, () => 0.9999),
      t,
    );
    assert.equal(trapFor(t.defense), t);
    assert.equal(roleOf(t, t.attack), "attack");
    assert.equal(roleOf(t, t.defense), "defense");
  }
});
for (const t of puzzles)
  test(t.attack.title + " · decision, accepted defenses and replay", () => {
    const l = position(t),
      first = l.moves[0];
    assert.equal(first.color, t.defense.sides);
    assert.notEqual(t.attack.sides, t.defense.sides);
    const lost = decide(t, false, first.from, first.to)!;
    assert.equal(lost.outcome, "caught");
    const replay = new Chess(first.before);
    for (const m of lost.line.moves)
      assert.equal(replay.move(m).after, m.after);
    assert.equal(replay.fen(), t.attack.final);
    assert.equal(
      replay.isCheckmate(),
      !["elephant", "queenpawn", "petrov"].includes(t.id),
    );
    assert.equal(decide(t, false, first.to, first.to), undefined);
    for (const san of t.answers) {
      const m = new Chess(first.before).move(san, { strict: true });
      const result = decide(t, false, m.from, m.to)!;
      assert.equal(
        result.outcome,
        san === "g6" && t.id === "school" ? "continue" : "safe",
        san,
      );
      assert.equal(result.line.moves[0].after, m.after);
      assert.ok(!new Chess(m.after).moves().some((s) => s.endsWith("#")));
    }
    assert.ok(!new Chess(t.defense.final).isGameOver());
  });
test("Second threat in Scholar's mate and neutral unlisted moves", () => {
  const t = puzzles[0];
  assert.equal(
    decide(t, false, "g7", "g6")!.line.final,
    position(t, true).moves[0].before,
  );
  for (const [a, b] of [
    ["g8", "f6"],
    ["d8", "e7"],
    ["d8", "f6"],
  ] as const)
    assert.equal(decide(t, true, a, b)?.outcome, "safe");
  const lost = decide(t, true, "a7", "a6")!;
  assert.equal(lost.outcome, "caught");
  assert.ok(new Chess(lost.line.final).isCheckmate());
  assert.equal(decide(puzzles[2], false, "a2", "a3")?.outcome, "unknown");
});
test("Old marks and skipped puzzles survive backups without counting attempts", () => {
  const t = puzzles[0],
    k = t.attack.id + t.attack.sides;
  const old = decodeBackup(
    encodeBackup(migrate({ counts: { [k]: 2 }, perfect: { [k]: true } })),
  );
  assert.ok(known(old, t));
  assert.equal(checks(old, k), 2);
  assert.equal(checks(old, t.defense.id + t.defense.sides), 0);
  const p = decodeBackup(encodeBackup({ ...migrate(), seenTraps: [t.id] }));
  assert.ok(known(p, t));
  assert.equal(p.log.length, 0);
  assert.equal(checks(p, k), 0);
  assert.ok(!known(clearProgress(p, "learning"), t));
  assert.ok(known(clearProgress(p, "series"), t));
});
