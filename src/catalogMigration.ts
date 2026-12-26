import { Chess } from "chess.js";
import { groups } from "./lesson";
import type { Progress } from "./progress";
import { troubleKey } from "./review";

// Up to 0.14 the white repertoire had a second, shorter Czech Slav.
// Validate the old position keys before translating the swapped knight moves.
const old = "queen-slav",
  oldKey = old + "w";
const [czech] = groups.slav;
const quiet = groups.slav.find((l) => l.id === "slav-quiet")!;
function oldPosition(ply: number) {
  const board = new Chess();
  const moves = "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3".split(" ");
  for (const [i, san] of moves.entries()) {
    const m = board.move(san);
    if (i === ply)
      return m.before.split(" ").slice(0, 4).join(" ") + " " + m.from + m.to;
  }
}

// Input is a freshly decoded profile, never a live state object. The caller
// validates the canonical result as well (including merged integer bounds).
export function mergeSlav(p: Progress) {
  // Legacy profiles can share the same object for counts and legacy.
  for (const field of ["legacy", "counts", "study", "perfect"] as const) {
    const values = p[field];
    if (!Object.prototype.hasOwnProperty.call(values, oldKey)) continue;
    if (field === "counts" || field === "legacy") {
      p[field].slavw = (p[field].slavw ?? 0) + p[field][oldKey];
    } else {
      p[field].slavw = !!(p[field].slavw || p[field][oldKey]);
    }
    delete values[oldKey];
  }
  const prior = p.schedule[oldKey];
  if (prior && (!p.schedule.slavw || prior.due < p.schedule.slavw.due))
    p.schedule.slavw = prior;
  delete p.schedule[oldKey];
  for (const a of p.log) if (a.id === old) a.id = czech.id;
  if (p.favorites?.includes("line:" + old))
    p.favorites = [
      ...new Set(
        p.favorites.map((k) => (k === "line:" + old ? "line:slav" : k)),
      ),
    ];
  for (const [key, t] of Object.entries(p.difficult)) {
    if (t.id !== old) continue;
    if (t.side !== "w" || t.ply % 2 !== 0 || oldPosition(t.ply) !== key)
      throw Error("Некорректная позиция славянской защиты");
    // 3.Nf3 survives verbatim in the quiet line. 4.Nc3 is now 3.Nc3.
    const line = t.ply === 4 ? quiet : czech;
    const ply = t.ply === 6 ? 4 : t.ply;
    delete p.difficult[key];
    p.difficult[troubleKey(line, ply)] ??= { id: line.id, side: "w", ply };
  }
}
