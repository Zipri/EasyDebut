import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { Progress, report } from "./progress";
import { useToday } from "./Activity";
import { Side, catalog, groups } from "./lesson";
import { Icon } from "./Art";
import { duration } from "./days";

const green = "#bcf184",
  white = "#f5f7ef",
  muted = "#a3afaa";
const months = [
  "Янв",
  "Фев",
  "Мар",
  "Апр",
  "Май",
  "Июн",
  "Июл",
  "Авг",
  "Сен",
  "Окт",
  "Ноя",
  "Дек",
];
function Year({ days, today }: { days: string[]; today: string }) {
  const now = Number(today.slice(0, 4)),
    [year, setYear] = useState(now);
  const active = new Set(days.filter((d) => d.startsWith(String(year))));
  const start = Math.min(now, ...days.map((d) => Number(d.slice(0, 4))));
  return (
    <View style={s.card}>
      <View style={s.row}>
        <Pressable
          hitSlop={9}
          accessibilityLabel="Предыдущий год"
          disabled={year <= start}
          onPress={() => setYear(year - 1)}
        >
          <Icon name="back" color={year <= start ? "#50605b" : green} />
        </Pressable>
        <Text style={s.title}>
          {year} · {duration(active.size)}
        </Text>
        <Pressable
          hitSlop={9}
          accessibilityLabel="Следующий год"
          disabled={year >= now}
          onPress={() => setYear(year + 1)}
        >
          <Icon name="next" color={year >= now ? "#50605b" : green} />
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          rowGap: 10,
          justifyContent: "space-between",
        }}
      >
        {months.map((name, i) => {
          const start = (new Date(Date.UTC(year, i, 1)).getUTCDay() + 6) % 7;
          const end = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
          const prefix = year + "-" + String(i + 1).padStart(2, "0") + "-";
          return (
            <View
              key={name}
              style={{ width: "30%", gap: 4 }}
              accessible
              accessibilityLabel={
                name +
                " · " +
                duration([...active].filter((d) => d.startsWith(prefix)).length)
              }
            >
              <Text style={s.sub}>{name}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {Array.from({ length: 42 }, (_, j) => {
                  const n = j - start + 1,
                    d = prefix + String(n).padStart(2, "0");
                  return (
                    <View
                      key={j}
                      style={{ width: "14.28%", aspectRatio: 1, padding: 1 }}
                    >
                      {n > 0 && n <= end && (
                        <View
                          style={{
                            flex: 1,
                            borderRadius: 2,
                            backgroundColor: active.has(d)
                              ? green
                              : d > today
                                ? "#27302d"
                                : "#43504c",
                            borderColor: "#ffca80",
                            borderWidth: d === today ? 1 : 0,
                          }}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      <Text style={s.sub}>
        Зелёный — день занятий. Сегодняшний день выделен рамкой. Неделя
        начинается с понедельника.
      </Text>
    </View>
  );
}
function time(n: number) {
  if (n < 60) return n + " сек";
  if (n < 3600) return Math.floor(n / 60) + " мин " + (n % 60) + " сек";
  return Math.floor(n / 3600) + " ч " + (Math.floor(n / 60) % 60) + " мин";
}
export function Statistics({
  data,
  exit,
}: {
  data: Progress;
  exit: () => void;
}) {
  const [side, set] = useState<Side | "all">("all");
  const today = useToday(),
    r = report(data, side, today);
  const total = catalog.reduce(
    (n, l) =>
      n +
      groups[l.id].length *
        (side === "all" ? l.sides.length : Number(l.sides.includes(side))),
    0,
  );
  const max = Math.max(1, ...r.weeks);
  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        maxWidth: 550,
        alignSelf: "center",
        paddingHorizontal: 16,
      }}
    >
      <View
        style={[s.row, { justifyContent: "flex-start", paddingVertical: 12 }]}
      >
        <Pressable
          onPress={exit}
          accessibilityLabel="Назад"
          style={{ padding: 9, backgroundColor: "#1c2221", borderRadius: 13 }}
        >
          <Icon name="back" />
        </Pressable>
        <Text style={[s.title, { fontSize: 22 }]}>Статистика</Text>
      </View>
      <View
        style={{
          backgroundColor: "#1c2221",
          borderRadius: 14,
          flexDirection: "row",
          padding: 4,
        }}
      >
        {(["all", "w", "b"] as const).map((id, i) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: id === side }}
            onPress={() => set(id)}
            key={id}
            style={{
              flex: 1,
              alignItems: "center",
              backgroundColor: side === id ? "#384435" : "transparent",
              borderRadius: 11,
              paddingVertical: 11,
            }}
          >
            <Text
              style={[
                s.sub,
                { fontWeight: "700", color: side === id ? green : muted },
              ]}
            >
              {["Все", "Белые", "Чёрные"][i]}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        contentContainerStyle={{ gap: 13, paddingTop: 14, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.card}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 17 }}>
            {[
              [r.sessions, "Всего занятий"],
              [time(r.seconds), "Время занятий"],
              [r.training, "Тренировки"],
              [r.study, "Изучение"],
              [r.accuracy === null ? "—" : r.accuracy + "%", "Верные ходы"],
              [r.hints, "Подсказки"],
            ].map(([value, label]) => (
              <View key={label} style={{ width: "50%" }}>
                <Text style={s.value}>{value}</Text>
                <Text style={s.sub}>{label}</Text>
              </View>
            ))}
          </View>
          {side === "all" && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  borderRadius: 5,
                  overflow: "hidden",
                  height: 6,
                  backgroundColor: "#35413d",
                }}
              >
                <View
                  style={{ flex: r.sides[0], backgroundColor: "#f6f7ee" }}
                />
                <View
                  style={{ flex: r.sides[1], backgroundColor: "#859892" }}
                />
              </View>
              <View style={s.row}>
                <Text style={s.sub}>Белыми · {r.sides[0]}</Text>
                <Text style={s.sub}>Чёрными · {r.sides[1]}</Text>
              </View>
            </>
          )}
          <Text style={s.sub}>
            {r.moves
              ? "В тренировках без помощи сыграно " +
                r.clean +
                " из " +
                r.moves +
                " ходов. Ошибок — " +
                r.errors +
                "."
              : "Заверши тренировку, чтобы увидеть точность ходов."}
          </Text>
          {r.training > 0 && (
            <Text style={s.sub}>
              На тренировки ушло {time(r.trainingTime)}, в среднем{" "}
              {time(Math.round(r.trainingTime / r.training))} за попытку.
            </Text>
          )}
          {!!r.old && (
            <Text style={s.sub}>
              Из прошлых версий учтено занятий — {r.old}. Подробные показатели и
              разбивка календаря по цветам доступны с 0.6.0.
            </Text>
          )}
        </View>
        <View style={s.card}>
          <Text style={s.title}>Освоение вариантов</Text>
          {[
            [r.studied, "Изучено"],
            [r.perfect, "Изучено и без ошибок"],
          ].map(([n, label]) => (
            <View key={label} style={{ gap: 6 }}>
              <View style={s.row}>
                <Text style={s.label}>{label}</Text>
                <Text style={s.sub}>
                  {n} из {total}
                </Text>
              </View>
              <View style={s.rail}>
                <View
                  style={{
                    width: `${(Number(n) * 100) / total}%`,
                    height: 7,
                    backgroundColor: green,
                  }}
                />
              </View>
            </View>
          ))}
          {side === "all" && (
            <Text style={s.sub}>
              Один вариант за два цвета считается дважды.
            </Text>
          )}
        </View>
        <View style={s.card}>
          <Text style={s.title}>Занятия за 8 недель</Text>
          <View
            style={{ flexDirection: "row", gap: 7, alignItems: "flex-end" }}
          >
            {r.weeks.map((n, i) => (
              <View key={i} style={{ flex: 1, gap: 5, alignItems: "center" }}>
                <Text style={s.sub}>{n}</Text>
                <View
                  style={{
                    width: "100%",
                    height: 4 + (68 * n) / max,
                    borderRadius: 5,
                    backgroundColor: n
                      ? i === 7
                        ? green
                        : "#789e70"
                      : "#394642",
                  }}
                />
              </View>
            ))}
          </View>
          <View style={s.row}>
            <Text style={s.sub}>8 недель назад</Text>
            <Text style={s.sub}>Последние 7 дней</Text>
          </View>
        </View>
        <View style={s.card}>
          <Text style={s.title}>Где чаще ошибаешься</Text>
          {r.hard.length ? (
            r.hard.map((a) => (
              <View key={a.title} style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{a.title}</Text>
                  <Text style={s.sub}>
                    Ошибок · {a.missed} из {a.total} попыток
                  </Text>
                </View>
                <Text style={[s.title, { color: "#ffca80" }]}>
                  {Math.round(a.rate * 100)}%
                </Text>
              </View>
            ))
          ) : (
            <Text style={s.sub}>
              Пока нет ошибок в завершённых тренировках.
            </Text>
          )}
        </View>
        <Text style={s.title}>Календарь занятий</Text>
        <Year key={side} days={r.days} today={today} />
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({
  title: { color: white, fontWeight: "700", fontSize: 17 },
  value: { fontSize: 21, fontWeight: "700", color: green },
  sub: { color: muted, fontSize: 13, lineHeight: 19 },
  label: { color: white, fontSize: 14 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 9,
  },
  card: { backgroundColor: "#1c2221", padding: 16, borderRadius: 18, gap: 14 },
  rail: {
    height: 7,
    backgroundColor: "#35413d",
    borderRadius: 6,
    overflow: "hidden",
  },
});
