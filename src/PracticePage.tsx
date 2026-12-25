import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Icon, Tile } from "./Art";
import { Label, s, bg, lime, muted, total } from "./ui";
import { traps } from "./lesson";
import type { useItemActions } from "./ItemActions";
import type { Item } from "./collection";
import { Task, reviewBatch } from "./review";
export type PracticeKind = "review" | "trouble" | "random";
const titles = {
  review: "Повторение",
  trouble: "Трудные позиции",
  random: "Случайный дебют",
};
export function PracticePage({
  actions,
  kind,
  exit,
  tasks,
  limit,
  setLimit,
  start,
  finished,
  filters,
  configure,
}: {
  actions: ReturnType<typeof useItemActions>;
  kind: PracticeKind;
  exit: () => void;
  tasks: Task[];
  limit: number;
  setLimit: (n: number) => void;
  start: (tasks: Task[]) => void;
  finished: boolean;
  filters: string;
  configure: () => void;
}) {
  const review = kind === "review",
    random = kind === "random";
  const list = review ? reviewBatch(tasks, limit) : tasks;
  const count = list.reduce((sum, t) => sum + total(t.line, t.side), 0);
  const empty = review
    ? "На сегодня всё. Когда придёт время повторить изученный вариант, он появится здесь."
    : random
      ? "Нет подходящих вариантов. Выбери другой цвет, сложность или включи все варианты."
      : "Пока здесь пусто. Позиции, в которых ты ошибся или попросил подсказку, появятся здесь.";
  return (
    <ScrollView
      contentContainerStyle={{
        alignSelf: "center",
        width: "100%",
        maxWidth: 620,
        padding: 18,
      }}
    >
      {actions.menu}
      <View style={[s.row, { marginBottom: 20 }]}>
        <Pressable
          accessibilityLabel="К дебютам"
          accessibilityRole="button"
          style={s.icon}
          onPress={exit}
        >
          <Icon name="back" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Label bold size={21}>
            {titles[kind]}
          </Label>
        </View>
      </View>
      <View style={[s.card, { gap: 14 }]}>
        {random && (
          <>
            <Label color={lime} bold>
              {filters}
            </Label>
            <Pressable
              accessibilityRole="button"
              style={[s.row, { minHeight: 36 }]}
              onPress={configure}
            >
              <Icon name="settings" color={muted} />
              <Label>Изменить фильтры</Label>
            </Pressable>
          </>
        )}
        {!list.length ? (
          <Label color={muted}>{empty}</Label>
        ) : (
          <>
            {review ? (
              <>
                <Label bold size={17}>
                  {finished ? "Ещё один подход" : "Короткое повторение"}
                </Label>
                {tasks.length > 1 && (
                  <View style={s.row}>
                    <View style={{ flex: 1 }}>
                      <Label color={muted} size={14}>
                        Вариантов за раз
                      </Label>
                    </View>
                    {[1, 3, 5]
                      .filter(
                        (n) => n === 1 || tasks.length > (n === 3 ? 1 : 3),
                      )
                      .map((n) => {
                        const amount = Math.min(n, tasks.length),
                          picked = amount === list.length;
                        return (
                          <Pressable
                            key={n}
                            accessibilityRole="button"
                            accessibilityLabel={"За подход · " + amount}
                            accessibilityState={{ selected: picked }}
                            onPress={() => setLimit(n)}
                            style={[
                              s.icon,
                              { backgroundColor: picked ? lime : bg },
                            ]}
                          >
                            <Label bold color={picked ? bg : muted}>
                              {amount}
                            </Label>
                          </Pressable>
                        );
                      })}
                  </View>
                )}
                <Label size={14} color={muted}>
                  Твоих ходов за подход · {count}
                </Label>
              </>
            ) : (
              <Label color={muted}>
                {random
                  ? "Попробуй вспомнить продолжение без подсказки. Точный вариант откроется в конце."
                  : "Начни с места ошибки. Чтобы убрать позицию из списка, реши её самостоятельно."}
              </Label>
            )}
            <Pressable
              style={s.primary}
              accessibilityRole="button"
              onPress={() => start(list)}
            >
              <Label center bold color={bg}>
                {random
                  ? "Сыграть случайный дебют"
                  : review
                    ? "Начать"
                    : "Решить по очереди"}
              </Label>
            </Pressable>
          </>
        )}
      </View>
      {!random &&
        list.map((t) => {
          const item: Item | undefined =
            t.opening === traps
              ? undefined
              : { kind: "Вариант", group: t.opening, line: t.line };
          return (
            <Pressable
              accessibilityRole="button"
              onLongPress={item ? () => actions.show(item, t.side) : undefined}
              onPress={() => start([t])}
              key={t.line.id + t.side + "-" + t.ply}
              style={[s.row, s.card, item && actions.frame(item)]}
            >
              <View style={{ overflow: "hidden", borderRadius: 8 }}>
                <Tile
                  side={t.side}
                  fen={
                    t.line.moves[t.ply ?? Math.min(6, t.line.moves.length - 1)]
                      .before
                  }
                  size={60}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Label bold>{t.opening.title}</Label>
                <Label size={14} color={muted}>
                  {t.line.title}
                </Label>
                <Label size={13} color={lime}>
                  {t.side === "w" ? "Белые" : "Чёрные"}
                  {t.ply === undefined
                    ? ""
                    : " · Ход " + (1 + Math.floor(t.ply / 2))}
                </Label>
              </View>
              <Icon name="next" size={16} color={muted} />
            </Pressable>
          );
        })}
    </ScrollView>
  );
}
