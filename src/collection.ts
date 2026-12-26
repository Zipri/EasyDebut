import { catalog, groups, Lesson, Side } from "./lesson";
import type { Progress } from "./progress";
import type { Hit } from "./catalogSearch";

export type Item = Exclude<Hit, { kind: "Ловушка" }>;
export const entry = (h: Item) => (h.kind === "Дебют" ? h.group : h.line);
// A group and its first variation often have the same lesson id.
export const favoriteKey = (h: Item) =>
  (h.kind === "Дебют" ? "group:" : "line:") + entry(h).id;
const items = new Map<string, Item>();
for (const group of catalog) {
  const opening: Item = { kind: "Дебют", group };
  items.set(favoriteKey(opening), opening);
  for (const line of groups[group.id]) {
    const item: Item = { kind: "Вариант", group, line };
    items.set(favoriteKey(item), item);
  }
}
export function validFavorites(keys: unknown, legacy = false) {
  return (
    Array.isArray(keys) &&
    keys.length <= items.size + Number(legacy) &&
    new Set(keys).size === keys.length &&
    keys.every((k) => items.has(k) || (legacy && k === "line:queen-slav"))
  );
}
export function favoritesOf(p: Progress) {
  return (p.favorites ?? []).flatMap((k) => items.get(k) ?? []);
}
export function toggleFavorite(p: Progress, h: Item): Progress {
  const k = favoriteKey(h),
    old = p.favorites ?? [];
  return {
    ...p,
    favorites: old.includes(k) ? old.filter((x) => x !== k) : [k, ...old],
  };
}
export function resetItem(p: Progress, h: Item, side: Side): Progress {
  if (!entry(h).sides.includes(side)) return p;
  const lines: Lesson[] = h.kind === "Дебют" ? groups[h.group.id] : [h.line];
  const keys = new Set(lines.map((l) => l.id + side));
  function omit<T>(source: Record<string, T>) {
    const copy = { ...source };
    for (const k of keys) delete copy[k];
    return copy;
  }
  return {
    ...p,
    counts: omit(p.counts),
    study: omit(p.study),
    perfect: omit(p.perfect),
    schedule: omit(p.schedule),
    difficult: Object.fromEntries(
      Object.entries(p.difficult).filter(([, t]) => !keys.has(t.id + t.side)),
    ),
  };
}
