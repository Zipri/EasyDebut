import { trapFor, roleOf } from "./traps";
import { Celebration } from "./Activity";
import React from "react";
import { View, Pressable, StyleSheet, ScrollView } from "react-native";
import { notes, Lesson, Side, Mode } from "./lesson";
import { lime, bg, panel, muted, Label, s } from "./ui";
export function Result({
  single,
  study,
  hide,
  resultTitle,
  secs,
  errors,
  hints,
  celebrate,
  count,
  clean,
  note,
  side,
  line,
  repeat,
  first,
  mode,
  next,
  endQueue,
  previous,
  showGroup,
  home,
}: {
  single: boolean;
  study: boolean;
  hide: (v: boolean) => void;
  resultTitle: string;
  secs: number;
  errors: number;
  hints: number;
  celebrate: number;
  count: number;
  clean: number;
  note: ReturnType<typeof notes>;
  side: Side;
  line: Lesson;
  repeat: (l: Lesson, m: Mode) => void;
  first: Lesson;
  mode: Mode;
  next: (l: Lesson) => void;
  endQueue: boolean;
  previous: () => void;
  showGroup: () => void;
  home: () => void;
}) {
  const trap = trapFor(line);
  const attack = trap && roleOf(trap, line) === "attack";
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: "#020705cc",
          justifyContent: "center",
          padding: 18,
        },
      ]}
    >
      <ScrollView
        style={{
          flexGrow: 0,
          width: "100%",
          maxWidth: 480,
          alignSelf: "center",
          borderRadius: 22,
          backgroundColor: panel,
        }}
        contentContainerStyle={{ padding: 20, gap: 16 }}
      >
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <View style={{ flex: 1 }}>
            <Label size={20} bold>
              {single
                ? "Ход найден!"
                : trap
                  ? study
                    ? attack
                      ? "Атака изучена!"
                      : "Защита изучена!"
                    : attack
                      ? "Ловушка сработала!"
                      : "Ловушка обезврежена!"
                  : study
                    ? "Вариант изучен!"
                    : "Дебют пройден!"}
            </Label>
          </View>
          <Pressable hitSlop={9} onPress={() => hide(true)}>
            <Label color={lime} size={14}>
              Скрыть
            </Label>
          </Pressable>
        </View>
        <Label center color={muted}>
          {resultTitle} · {secs} сек.
        </Label>
        {single && (
          <Label color={lime}>
            {errors || hints
              ? "Позиция останется для повторения. Реши её без ошибок и подсказок."
              : "Решено самостоятельно. Позиция убрана из списка."}
          </Label>
        )}
        {celebrate > 0 && <Celebration days={celebrate} />}
        <View style={[s.row, { justifyContent: "space-around" }]}>
          {[
            [
              study ? "Ходов" : "Без помощи",
              study ? count : clean + "/" + count,
            ],
            ["Ошибки", errors],
            ["Подсказки", study ? "—" : hints],
          ].map(([k, n]) => (
            <View key={k}>
              <Label center bold size={23} color={lime}>
                {n}
              </Label>
              <Label center size={12} color={muted}>
                {k}
              </Label>
            </View>
          ))}
        </View>
        {study && (
          <>
            {note?.reply && (
              <>
                <Label bold>
                  Последний ход за {side === "w" ? "чёрных" : "белых"}
                </Label>
                <Label>{note.reply}</Label>
              </>
            )}
            <Label bold>Как играть дальше?</Label>
            <Label>{line.plan[side]}</Label>
          </>
        )}
        <View style={{ gap: 10 }}>
          <View style={s.row}>
            <Pressable
              onPress={() => repeat(single ? first : line, mode)}
              style={[s.primary, { flex: 1 }]}
            >
              <Label bold center color={bg} size={14}>
                Повторить
              </Label>
            </Pressable>
            <Pressable
              onPress={() => (study ? repeat(line, "practice") : next(line))}
              style={[s.primary, { flex: 1 }]}
            >
              <Label bold center color={bg} size={14}>
                {study ? "Тренировать" : endQueue ? "Завершить" : "Далее"}
              </Label>
            </Pressable>
          </View>
          {study && (
            <Pressable onPress={previous} style={s.outline}>
              <Label bold center color={lime} size={14}>
                Вернуться к последнему ходу
              </Label>
            </Pressable>
          )}
          <View style={s.row}>
            <Pressable onPress={showGroup} style={[s.outline, { flex: 1 }]}>
              <Label center color={lime} bold size={14}>
                {trap ? "Ловушки" : "Варианты"}
              </Label>
            </Pressable>
            {!trap && (
              <Pressable onPress={home} style={[s.outline, { flex: 1 }]}>
                <Label center color={lime} bold size={14}>
                  Дебюты
                </Label>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
