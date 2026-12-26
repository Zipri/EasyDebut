import { test } from "node:test";
import assert from "node:assert/strict";
import { createStorage, Profile } from "../src/storage";
import { encodeBackup, decodeBackup } from "../src/backup";
import { migrate, complete, report, Attempt } from "../src/progress";
import { Chess } from "chess.js";
import { difficultTasks, remember } from "../src/review";
import { groups } from "../src/lesson";
import { defaults } from "../src/theme";

class Memory {
  rows = new Map<string, string>();
  writes: string[] = [];
  stop = false;
  readError = false;
  async getItem(k: string) {
    return this.rows.get(k) ?? null;
  }
  async removeItem(k: string) {
    this.rows.delete(k);
  }
  async multiSet(records: [string, string][]) {
    if (this.stop && records.some(([k]) => k.endsWith(".manifest")))
      throw Error("disk full");
    for (const [k, v] of records) {
      this.rows.set(k, v);
      this.writes.push(k);
    }
  }
  async multiGet(keys: string[]) {
    if (this.readError) throw Error("read error");
    return keys.map((k) => [k, this.rows.get(k) ?? null] as const);
  }
}
const a: Attempt = {
  id: "italian",
  side: "w",
  mode: "practice",
  day: "2026-12-22",
  moves: 6,
  errors: 0,
  seconds: 10,
  hints: 0,
  clean: 6,
};
function profile(): Profile {
  return { theme: defaults, side: "b", data: migrate() };
}
test("10,000 attempts migrate, round-trip, and settings never write session pages", async () => {
  const mem = new Memory();
  const log = Array.from({ length: 10000 }, (_, i): Attempt => ({
    ...a,
    day: i % 2 ? "2026-12-15" : a.day,
    side: i % 2 ? "w" : "b",
    errors: i % 2,
  }));
  const data = { ...migrate(), log };
  mem.rows.set(
    "easydebut.v1",
    JSON.stringify({ ...data, side: "b", theme: defaults }),
  );
  const db = createStorage(mem);
  const { profile: p } = await db.load();
  assert.equal(mem.rows.has("easydebut.v1"), false);
  assert.deepEqual(p.data, data);
  assert.deepEqual(decodeBackup(encodeBackup(p.data)), data);
  const stats = report(p.data, "all", a.day);
  assert.deepEqual(stats.weeks, [0, 0, 0, 0, 0, 0, 5000, 5000]);
  assert.deepEqual(stats.sides, [5000, 5000]);
  assert.equal(stats.trainingTime, 100000);
  assert.equal(stats.errors, 5000);
  assert.equal(report(data, "b", a.day).errors, 0);
  assert.equal(report(data, "w", a.day).hard[0].missed, 5000);
  mem.writes = [];
  await db.save({ ...p, theme: { ...defaults, volume: 23 } });
  assert.deepEqual(
    mem.writes.map((k) => k.split(".").pop()),
    ["settings", "manifest"],
  );
  const cold = createStorage(mem);
  const reloaded = (await cold.load()).profile;
  assert.equal(reloaded.theme.volume, 23);
  await cold.save({ ...reloaded, data: complete(reloaded.data, a) });
  assert.equal(mem.writes.filter((k) => k.includes(".log.")).length, 1);
  assert.equal(
    (await createStorage(mem).load()).profile.data.log.length,
    10001,
  );
});
test("migration keeps old data if publication fails", async () => {
  const mem = new Memory();
  const v1 = JSON.stringify({
    counts: { fourw: 5 },
    days: [a.day],
    theme: { strength: 2 },
  });
  mem.rows.set("easydebut.v1", v1);
  mem.stop = true;
  await assert.rejects(createStorage(mem).load());
  assert.equal(mem.rows.get("easydebut.v1"), v1);
  mem.stop = false;
  const p = (await createStorage(mem).load()).profile;
  assert.equal(p.data.study.fourw, true);
  assert.equal(p.data.legacy.fourw, 5);
  assert.equal(p.theme.pick, 60);
});
test("interrupted imports do not replace the active snapshot, and writes stay ordered", async () => {
  const mem = new Memory(),
    db = createStorage(mem),
    p = profile();
  await db.save(p);
  const updated = { ...p, data: complete(p.data, a) };
  mem.stop = true;
  await assert.rejects(db.save(updated, true));
  assert.deepEqual((await createStorage(mem).load()).profile, p);
  mem.stop = false;
  await Promise.all([db.save(updated), db.save({ ...updated, side: "w" })]);
  const next = (await createStorage(mem).load()).profile;
  assert.equal(next.side, "w");
  assert.deepEqual(next.data, updated.data);
});
test("valid JSON corruption rolls back once, both damaged copies stop automatic saving", async () => {
  const mem = new Memory(),
    db = createStorage(mem),
    p = profile();
  await db.save(p);
  await db.save({ ...p, data: complete(p.data, a) });
  mem.rows.set("easydebut.v2.1.log.0", JSON.stringify([{ ...a, errors: 17 }]));
  const fallback = await createStorage(mem).load();
  assert.equal(fallback.recovered, true);
  assert.deepEqual(fallback.profile, p);
  mem.rows.set("easydebut.v2.0.progress", "{}");
  const before = new Map(mem.rows);
  await assert.rejects(createStorage(mem).load());
  assert.deepEqual(mem.rows, before);
  const repair = createStorage(mem);
  await assert.rejects(repair.load());
  await repair.save(p, true);
  assert.deepEqual((await createStorage(mem).load()).profile, p);
});
test("transient read failure cannot roll back progress", async () => {
  const mem = new Memory(),
    db = createStorage(mem),
    p = profile();
  await db.save(p);
  await db.save({ ...p, data: complete(p.data, a) });
  mem.readError = true;
  await assert.rejects(createStorage(mem).load());
  mem.readError = false;
  assert.equal((await createStorage(mem).load()).profile.data.log.length, 1);
});
test("replacement with a shorter log removes stale pages and preserves drills", async () => {
  const mem = new Memory(),
    db = createStorage(mem),
    p = profile();
  const long = { ...p, data: { ...p.data, log: Array(700).fill(a) } };
  await db.save(long);
  await db.save({ ...long, data: complete(long.data, a) });
  const data = remember(complete(p.data, a), groups.italian[0], "w", 0);
  await db.save({ ...p, data: decodeBackup(encodeBackup(data)) }, true);
  assert.equal(mem.rows.has("easydebut.v2.0.log.1"), false);
  assert.deepEqual((await createStorage(mem).load()).profile.data, data);
});
test("reject malformed backups, unknown versions, dates, lines, sides and moves", () => {
  const data = complete(migrate(), a);
  const file = JSON.parse(encodeBackup(data));
  for (const raw of [
    "{",
    "{}",
    JSON.stringify({ ...file, version: 3 }),
    JSON.stringify({ ...file, format: "other" }),
  ])
    assert.throws(() => decodeBackup(raw));
  for (const patch of [
    { days: ["2026-02-31"] },
    { log: [{ ...a, id: "bad" }] },
    { log: [{ ...a, clean: 99 }] },
    { log: [{ ...a, side: "p" }] },
    { log: [{ ...a, errors: -1 }] },
    { study: { bad: true } },
    { schedule: { italianw: { day: a.day, due: a.day, stage: 50 } } },
    { difficult: { bad: { id: "italian", side: "w", ply: 500 } } },
  ]) {
    assert.throws(() =>
      decodeBackup(
        JSON.stringify({ ...file, progress: { ...data, ...patch } }),
      ),
    );
  }
});

test("Old Czech Slav merges once across v1, v2 and backups, even if both lessons were saved", async () => {
  const old = "queen-slav";
  const p = migrate({
    counts: { "queen-slavw": 2, slavw: 3, slavb: 1 },
    perfect: { "queen-slavw": true },
    log: [
      { ...a, id: old },
      { ...a, id: "slav" },
    ],
    favorites: ["line:queen-slav", "line:slav", "group:slav", "group:queen"],
    schedule: {
      "queen-slavw": { day: a.day, due: "2026-12-23", stage: 0 },
      slavw: { day: a.day, due: "2026-12-25", stage: 1 },
    },
  });
  const board = new Chess();
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3".split(" ").forEach((san, ply) => {
    const m = board.move(san);
    if (m.color === "w")
      p.difficult[
        m.before.split(" ").slice(0, 4).join(" ") + " " + m.from + m.to
      ] = { id: old, side: "w", ply };
  });
  const q = decodeBackup(encodeBackup(p));
  assert.deepEqual(q.counts, { slavw: 5, slavb: 1 });
  assert.deepEqual(q.legacy, q.counts);
  assert.equal(q.study.slavw, true);
  assert.equal(q.perfect.slavw, true);
  assert.deepEqual(q.favorites, ["line:slav", "group:slav", "group:queen"]);
  assert.deepEqual(
    q.log.map((x) => x.id),
    ["slav", "slav"],
  );
  assert.deepEqual(q.schedule, { slavw: p.schedule["queen-slavw"] });
  assert.equal(difficultTasks(q).length, 6);
  assert.deepEqual(decodeBackup(encodeBackup(q)), q);
  for (const format of [1, 2]) {
    const mem = new Memory();
    if (format === 1) mem.rows.set("easydebut.v1", JSON.stringify(p));
    else await createStorage(mem).save({ ...profile(), data: p });
    const db = createStorage(mem);
    const loaded = (await db.load()).profile;
    assert.deepEqual(loaded.data, q);
    await db.save({ ...loaded, data: { ...loaded.data } });
    assert.deepEqual((await createStorage(mem).load()).profile.data, q);
  }
  assert.throws(() =>
    decodeBackup(
      encodeBackup({
        ...p,
        difficult: { bad: { id: old, side: "w", ply: 4 } },
      }),
    ),
  );
  assert.throws(() =>
    decodeBackup(encodeBackup({ ...p, counts: { "queen-slavb": 2 } })),
  );
});
