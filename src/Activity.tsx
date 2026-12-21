import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  AppState,
  View,
  Text,
  StyleSheet,
  Platform,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { Icon } from "./Art";
import { activity, localDate, duration, milestones } from "./days";

function Flame({ lit = true }: { lit?: boolean }) {
  return (
    <Svg width={29} height={35} viewBox="0 0 32 40">
      <Path
        d="M12 1C14 9 2 14 2 25A14 14 0 0 0 30 25Q30 18 24 11Q24 17 21 18Q24 7 12 1Z"
        fill={lit ? "#ff9249" : "#68716f"}
      />
      <Path
        d="M16 19C16 24 9 25 9 31A7 7 0 0 0 23 31Q23 26 16 19Z"
        fill={lit ? "#ffda78" : "#a8b4ae"}
      />
    </Svg>
  );
}
export function useToday() {
  const [day, setDay] = useState(() => localDate());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setDay(localDate(now));
      const next = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      timer = setTimeout(refresh, next.getTime() - now.getTime() + 100);
    }
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return day;
}
export function Week({ days }: { days: string[] }) {
  const today = useToday();
  const { done, current, record, week } = activity(days, today);
  return (
    <View style={s.card}>
      <View style={s.row}>
        <Flame lit={current > 0} />
        <View style={{ flex: 1 }}>
          <Text style={s.title}>
            {current === 1
              ? "Первый день серии"
              : current
                ? duration(current) + " подряд"
                : "Начни серию"}
          </Text>
          <Text
            style={{
              color: done ? "#bcf184" : "#b9c3be",
              fontSize: 13,
              marginTop: 2,
            }}
          >
            {done ? "Сегодня уже занимался" : "Заверши один вариант сегодня"}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={s.muted}>Рекорд</Text>
          <Text style={{ color: "#f5f7ef", fontWeight: "600", fontSize: 14 }}>
            {duration(record)}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {week.map((d) => (
          <View
            key={d.date}
            accessible
            accessibilityLabel={
              d.label +
              (d.today ? ", сегодня" : "") +
              (d.done ? ", пройдено" : ", нет занятия")
            }
            style={{ alignItems: "center", gap: 5, flex: 1 }}
          >
            <Text
              style={[
                s.muted,
                d.today && { color: "#bcf184", fontWeight: "700" },
              ]}
            >
              {d.label}
            </Text>
            <View
              style={[
                s.dot,
                d.today && { borderColor: "#bcf184" },
                d.done && { backgroundColor: "#bcf184" },
              ]}
            >
              {d.done ? (
                <Icon name="check" size={17} color="#101413" />
              ) : d.today ? (
                <View
                  style={{
                    backgroundColor: "#bcf184",
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                  }}
                />
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
export function Celebration({ days }: { days: number }) {
  const scale = useRef(new Animated.Value(0.65)).current;
  useEffect(() => {
    const anim = Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: Platform.OS !== "web",
    });
    anim.start();
    return () => anim.stop();
  }, [scale]);
  return (
    <View
      style={[
        s.row,
        { padding: 13, backgroundColor: "#343027", borderRadius: 15 },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Flame />
      </Animated.View>
      <View style={{ flex: 1 }}>
        <Text style={[s.title, { color: "#ffca80" }]}>
          {days === 1 ? "Серия началась!" : duration(days) + " подряд"}
        </Text>
        <Text style={{ color: "#eee3d2", fontSize: 14 }}>
          {milestones[days] ?? "Сегодняшнее занятие засчитано!"}
        </Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: "#1c2221",
    borderRadius: 18,
    padding: 15,
    gap: 12,
    marginBottom: 15,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  title: { fontSize: 18, fontWeight: "700", color: "#f5f7ef" },
  muted: { fontSize: 12, color: "#a3afaa" },
  dot: {
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 15,
    width: 27,
    height: 27,
    backgroundColor: "#303936",
    alignItems: "center",
    justifyContent: "center",
  },
});
