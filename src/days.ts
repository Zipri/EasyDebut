// Local calendar dates, stored as ISO dates without a time or offset.
export function localDate(at = new Date()) {
  const part = (n: number) => String(n).padStart(2, "0");
  return [at.getFullYear(), part(at.getMonth() + 1), part(at.getDate())].join(
    "-",
  );
}
const dayMs = 86400000;
function shifted(day: string, by: number) {
  return new Date(Date.parse(day) + by * dayMs).toISOString().slice(0, 10);
}
export function readDays(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [
    ...new Set(
      raw.filter(
        (v): v is string =>
          typeof v === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(v) &&
          Number.isFinite(Date.parse(v)) &&
          shifted(v, 0) === v,
      ),
    ),
  ].sort();
}
export function activity(days: string[], today: string) {
  const history = new Set(days);
  let current = 0,
    record = 0,
    run = 0;
  const yesterday = shifted(today, -1);
  for (const day of days) {
    if (day > today) break;
    run = history.has(shifted(day, -1)) ? run + 1 : 1;
    record = Math.max(record, run);
    if (day === today || day === yesterday) current = run;
  }
  const monday = (new Date(today).getUTCDay() + 6) % 7;
  const week = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((label, i) => {
    const date = shifted(today, i - monday);
    return { label, date, done: history.has(date), today: i === monday };
  });
  return { current, record, week, done: history.has(today) };
}
export function duration(days: number) {
  const ones = days % 10;
  const word =
    days % 100 >= 11 && days % 100 <= 14
      ? "дней"
      : ones === 1
        ? "день"
        : ones >= 2 && ones <= 4
          ? "дня"
          : "дней";
  return days + " " + word;
}
export const milestones: Record<number, string> = {
  1: "Первый день серии. Увидимся завтра!",
  3: "Три дня подряд. Хорошее начало!",
  7: "Целая неделя за доской!",
  14: "Две недели без пропусков!",
  30: "Целый месяц занятий!",
  100: "Сотня дней. Впечатляет!",
  365: "Целый год за шахматной доской!",
};
