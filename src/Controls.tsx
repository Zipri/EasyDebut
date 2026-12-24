import React, { useState, useRef } from "react";
import {
  Pressable,
  Text,
  View,
  Switch,
  StyleSheet,
  Linking,
  Platform,
} from "react-native";
import { Label, lime, s as ui } from "./ui";
import { Theme } from "./theme";
import { clock, pickTime, sound, permission } from "./services";
import { pulse } from "./tactile";
import { Cue } from "./services";

const green = "#bcf184",
  muted = "#b3bfba";
export function Toggle({
  title,
  on,
  toggle,
}: {
  title: string;
  on: boolean;
  toggle: (v: boolean) => void;
}) {
  return (
    <View style={s.row}>
      <Text style={[s.title, { flex: 1 }]}>{title}</Text>
      <Switch
        accessibilityLabel={title}
        value={on}
        trackColor={{ true: "#55704b", false: "#35413e" }}
        thumbColor={on ? green : muted}
        onValueChange={toggle}
      />
    </View>
  );
}
function Slider({
  title,
  value,
  min = 0,
  max = 100,
  commit,
}: {
  title: string;
  value: number;
  min?: number;
  max?: number;
  commit: (v: number) => void;
}) {
  const [draft, setDraft] = useState<number>();
  const width = useRef(0);
  const current = draft ?? value;
  const ratio = (current - min) / (max - min);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const at = (x: number) =>
    clamp(
      Math.round(
        min + ((x - 10) / Math.max(1, width.current - 20)) * (max - min),
      ),
    );
  return (
    <View>
      <View style={s.row}>
        <Text style={s.label}>{title}</Text>
        <Text style={s.value}>{current}%</Text>
      </View>
      <View
        style={[
          s.track,
          Platform.OS === "web" ? ({ touchAction: "none" } as any) : null,
        ]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={title}
        accessibilityValue={{ min, max, now: current, text: current + "%" }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          commit(
            clamp(value + (e.nativeEvent.actionName === "increment" ? 5 : -5)),
          )
        }
        onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => setDraft(at(e.nativeEvent.locationX))}
        onResponderMove={(e) => setDraft(at(e.nativeEvent.locationX))}
        onResponderTerminate={() => setDraft(undefined)}
        onResponderRelease={(e) => {
          commit(at(e.nativeEvent.locationX));
          setDraft(undefined);
        }}
      >
        <View pointerEvents="none" style={s.rail}>
          <View style={[s.fill, { width: `${ratio * 100}%` }]} />
          <View style={[s.thumb, { left: `${ratio * 100}%` }]} />
        </View>
      </View>
    </View>
  );
}
type Props = { theme: Theme; change: (v: Theme) => void };
export function BoardOptions({ theme, change }: Props) {
  return (
    <View style={s.card}>
      <Toggle
        title="Координаты доски"
        on={theme.coordinates}
        toggle={(coordinates) => change({ ...theme, coordinates })}
      />
      <Label bold>Взятые фигуры</Label>
      {["Скрыть", "Только фигуры", "Фигуры и перевес"].map((name, i) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityState={{ checked: theme.captures === i }}
          onPress={() => change({ ...theme, captures: i })}
          style={[ui.row, { minHeight: 36 }]}
        >
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              borderWidth: 2,
              borderColor: theme.captures === i ? lime : muted,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {theme.captures === i && (
              <View
                style={{
                  backgroundColor: lime,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                }}
              />
            )}
          </View>
          <Label>{name}</Label>
        </Pressable>
      ))}
      {!!theme.captures && (
        <Text style={s.help}>
          Твои взятия — под доской, взятия соперника — над ней.
          {theme.captures === 2
            ? " Плюс показывает перевес по материалу. Пешка — 1, конь и слон — по 3, ладья — 5, ферзь — 9."
            : ""}
        </Text>
      )}
      <Slider
        title="Скорость анимации"
        min={50}
        max={200}
        value={theme.speed}
        commit={(speed) => change({ ...theme, speed })}
      />
      <Text style={s.help}>100% — обычная скорость. Правее — быстрее.</Text>
    </View>
  );
}
const signals = [
  ["pick", "Выбор фигуры"],
  ["cell", "Переход между клетками"],
  ["correct", "Постановка фигуры"],
  ["miss", "Ошибка"],
] as const;
export function ResponseOptions({
  theme,
  change,
  audio,
}: Props & { audio: boolean }) {
  return audio ? (
    <View style={s.card}>
      <Toggle
        title="Звуки"
        on={theme.sound}
        toggle={(soundOn) => {
          const next = { ...theme, sound: soundOn };
          change(next);
          sound(next, "place");
        }}
      />
      {theme.sound && (
        <>
          <Slider
            title="Громкость"
            value={theme.volume}
            commit={(volume) => {
              const next = { ...theme, volume };
              change(next);
              sound(next, "place");
            }}
          />
          <Toggle
            title="Звук ошибки"
            on={theme.errorSound}
            toggle={(errorSound) => change({ ...theme, errorSound })}
          />
          <Text style={s.help}>Прослушать</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {(["place", "take", "castle", "miss", "finish"] as Cue[]).map(
              (cue, i) =>
                cue === "miss" && !theme.errorSound ? null : (
                  <Pressable
                    key={cue}
                    accessibilityRole="button"
                    onPress={() => sound(theme, cue)}
                    style={s.chip}
                  >
                    <Text style={s.action}>
                      {["Ход", "Взятие", "Рокировка", "Ошибка", "Финиш"][i]}
                    </Text>
                  </Pressable>
                ),
            )}
          </View>
        </>
      )}
    </View>
  ) : (
    <View style={s.card}>
      <Toggle
        title="Виброотклик"
        on={theme.vibration}
        toggle={(vibration) => {
          const next = { ...theme, vibration };
          change(next);
          pulse(next);
        }}
      />
      {theme.vibration && (
        <>
          <Toggle
            on={theme.cells}
            title="Щелчки по клеткам"
            toggle={(cells) => {
              const next = { ...theme, cells };
              change(next);
              pulse(next, "cell", 3);
            }}
          />
          {signals.map(([event, title]) =>
            event === "cell" && !theme.cells ? null : (
              <Slider
                key={event}
                title={title}
                value={theme[event]}
                commit={(v) => {
                  const next = { ...theme, [event]: v };
                  change(next);
                  pulse(next, event);
                }}
              />
            ),
          )}
          <Text style={s.help}>
            Отпусти ползунок, чтобы проверить отклик. При 0% сигнал отключён.
          </Text>
        </>
      )}
    </View>
  );
}
export function DailyOptions({
  theme,
  change,
  blocked,
}: Props & { blocked: boolean }) {
  const [denied, setDenied] = useState(false);
  const toggle = async (on: boolean) => {
    if (on) {
      try {
        if (!(await permission())) {
          setDenied(true);
          return;
        }
      } catch {
        setDenied(true);
        return;
      }
    }
    setDenied(false);
    change({ ...theme, remind: on });
  };
  return (
    <View style={s.card}>
      <Toggle
        title="Напоминать каждый день"
        on={theme.remind}
        toggle={toggle}
      />
      <Pressable
        style={[s.row, s.chip]}
        accessibilityRole="button"
        onPress={async () => {
          const minute = await pickTime(theme.minute);
          if (minute != null) change({ ...theme, minute });
        }}
      >
        <Text style={s.label}>Время на устройстве</Text>
        <Text style={s.value}>{clock(theme.minute)}</Text>
      </Pressable>
      <Text style={s.help}>
        Если ты уже закончил хотя бы один вариант, сегодня уведомления не будет.
        В режиме энергосбережения оно может прийти позже.
      </Text>
      {(blocked || denied) && (
        <Pressable onPress={() => Linking.openSettings()}>
          <Text style={s.action}>
            Проверить разрешение на уведомления в настройках Android →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: "#1c2221", borderRadius: 16, padding: 15, gap: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  chip: {
    backgroundColor: "#303a36",
    paddingHorizontal: 11,
    paddingVertical: 11,
    borderRadius: 12,
  },
  action: { color: green, fontWeight: "600", fontSize: 14 },
  title: { fontSize: 17, fontWeight: "700", color: "#f5f7ef" },
  value: {
    color: green,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  label: { color: "#f5f7ef", fontSize: 15, flexShrink: 1 },
  help: { color: muted, fontSize: 13, lineHeight: 19 },
  track: { height: 38, paddingHorizontal: 10, justifyContent: "center" },
  rail: { backgroundColor: "#45514d", height: 5, borderRadius: 5 },
  fill: { backgroundColor: green, height: 5, borderRadius: 5 },
  thumb: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    marginLeft: -10,
    top: -7.5,
    backgroundColor: green,
  },
});
