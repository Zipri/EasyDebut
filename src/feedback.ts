import type { Theme } from "./theme";

export type Signal = "pick" | "cell" | "correct" | "miss";
export function pattern(theme: Theme, event: Signal, steps = 1) {
  if (!theme.vibration || (event === "cell" && !theme.cells)) return;
  const level = theme[event];
  if (level === 0) return;
  const ms = Math.round(
    4 + level * (event === "cell" ? 0.2 : event === "pick" ? 0.32 : 0.5),
  );
  const amplitude = Math.round(35 + 2.2 * level);
  return {
    ms,
    amplitude,
    count: event === "miss" ? 2 : event === "cell" ? Math.min(7, steps) : 1,
    gap: event === "cell" ? 18 : 58,
  };
}

// Coordinates are measured in squares from the top left, for either orientation.
// A small dead band prevents ticks from jitter on a shared edge.
export type Cell = { col: number; row: number };
export function cross(previous: Cell, x: number, y: number) {
  if (x < 0 || y < 0 || x >= 8 || y >= 8) return { cell: previous, steps: 0 };
  // Delay committing an axis at a corner. Slightly off-centre diagonal
  // swipes otherwise register as two rapid horizontal/vertical steps.
  const atCorner = (v: number) => Math.abs(v - Math.round(v)) < 0.17;
  if (atCorner(x) && atCorner(y)) return { cell: previous, steps: 0 };
  const axis = (v: number, last: number) =>
    v >= last - 0.07 && v < last + 1.07 ? last : Math.floor(v);
  const col = axis(x, previous.col),
    row = axis(y, previous.row);
  // One diagonal step crosses two axes. A coalesced touch may span several squares.
  const steps = Math.max(
    Math.abs(col - previous.col),
    Math.abs(row - previous.row),
  );
  return { cell: { col, row }, steps };
}
