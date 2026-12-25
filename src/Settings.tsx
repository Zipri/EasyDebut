import { browserApp, InstallPage } from "./Pwa";
import { levels, colors } from "./review";
import { sorts } from "./progress";
import { clock, sound } from "./services";
import { BoardOptions, ResponseOptions, DailyOptions } from "./Controls";

import license from "./credits.json";
import React, { useState } from "react";
import {
  View,
  Pressable,
  Modal,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { palette, pigment, Theme, boards, pieces, defaults } from "./theme";
import { four, Side } from "./lesson";
import { Tile, Figure, Icon } from "./Art";
import { lime, bg, panel, white, muted, Label, s, Settings } from "./ui";
import { Backups, BackupProps } from "./Backups";
import { UpdatePage, updateTab } from "./Updates";
import { supportsUpdates } from "./updateService";
import { current } from "./releases";
import type { Updates } from "./useUpdates";
const sections = [
  "Фигуры",
  "Цвета",
  "Доска",
  "Звуки",
  "Вибрация",
  "Напоминания",
  "Сортировка",
  "Сбросы",
  "Случайный режим",
  "Резервная копия",
  "Обновления",
  "Веб-приложение",
];
const resets = [
  [
    "Сбросить прогресс обучения",
    "Исчезнут галочки и отметки прохождения за оба цвета. Очереди повторений и трудных позиций очистятся. Серия и статистика сохранятся.",
  ],
  [
    "Сбросить серию дней",
    "Обнулятся текущая серия, рекорд и отметки недели. Учебный прогресс и календарь в статистике сохранятся.",
  ],
  [
    "Сбросить настройки",
    "Оформление, звук, вибрация и сортировка вернутся к исходным значениям. Напоминания отключатся. Прогресс и статистика сохранятся.",
  ],
];
export function SettingsScreen({
  theme,
  change,
  exit,
  side,
  blocked,
  tab,
  go,
  data,
  restore,
  updates,
  reset,
}: {
  exit: () => void;
  side: Side;
  blocked: boolean;
  tab: number;
  go: (n: number) => void;
  updates: Updates;
  reset: (kind: "learning" | "series") => void;
} & Settings &
  BackupProps) {
  const [credits, expand] = useState(false),
    [confirm, ask] = useState<number | null>(null);
  const detail = [
    pieces[theme.set],
    palette.w[theme.w][0] + " · " + palette.b[theme.b][0],
    boards[theme.board].title,
    theme.sound ? theme.volume + "%" : "Выкл.",
    theme.vibration ? "Вкл." : "Выкл.",
    theme.remind ? clock(theme.minute) : "Выкл.",
    "Дебюты и варианты",
    "Прогресс, серия и настройки",
    theme.randomAll ? "Все варианты" : "Только выученные",
    "Экспорт и импорт",
    updates.release ? "Доступна " + updates.release.version : current,
    "Установка и APK",
  ];
  const back = () => (tab < 0 ? exit() : go(-1));
  const { width, height } = useWindowDimensions();
  const size = Math.min(
    width - 50,
    Math.max(138, Math.floor(height * 0.3)),
    285,
  );
  const update = (delta: Partial<Theme>) => {
    const next = { ...theme, ...delta };
    change(next);
  };
  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        maxWidth: 550,
        alignSelf: "center",
        paddingHorizontal: 15,
        paddingVertical: 10,
        gap: 12,
      }}
    >
      <View style={s.row}>
        <Pressable accessibilityLabel="Назад" style={s.icon} onPress={back}>
          <Icon name="back" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Label bold size={21}>
            {sections[tab] ?? "Настройки"}
          </Label>
        </View>
      </View>
      <ScrollView
        key={tab}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 14, paddingBottom: 16 }}
      >
        {tab < 0 &&
          [
            [0, 1, 2],
            browserApp
              ? typeof navigator.vibrate === "function"
                ? [3, 4]
                : [3]
              : [3, 4, 5],
            [6, 8],
            supportsUpdates
              ? [9, updateTab, 7]
              : browserApp
                ? [9, 11, 7]
                : [9, 7],
          ].map((row) => (
            <View
              key={row[0]}
              style={{
                backgroundColor: panel,
                borderRadius: 17,
                paddingHorizontal: 15,
              }}
            >
              {row.map((i, j) => (
                <Pressable
                  accessibilityRole="button"
                  key={i}
                  onPress={() => go(i)}
                  style={({ pressed }) => [
                    s.row,
                    {
                      paddingVertical: 14,
                      borderTopWidth: j ? 1 : 0,
                      borderColor: "#303936",
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Icon
                    name={
                      (
                        [
                          "knight",
                          "colors",
                          "board",
                          "sound",
                          "vibrate",
                          "bell",
                          "sort",
                          "reset",
                          "shuffle",
                          "backup",
                          "update",
                          "update",
                        ] as const
                      )[i]
                    }
                    color={lime}
                    size={21}
                  />
                  <View style={{ flex: 1 }}>
                    <Label bold size={16}>
                      {sections[i]}
                    </Label>
                  </View>
                  <View style={{ maxWidth: "43%" }}>
                    <Label
                      color={i === updateTab && updates.release ? lime : muted}
                      size={13}
                    >
                      {detail[i]}
                    </Label>
                  </View>
                  <Icon name="next" size={16} color={muted} />
                </Pressable>
              ))}
            </View>
          ))}
        {tab === updateTab && supportsUpdates && (
          <UpdatePage {...{ updates, theme, change }} />
        )}
        {tab === 11 && browserApp && <InstallPage backups={() => go(9)} />}
        {tab === 9 && <Backups data={data} restore={restore} />}
        {tab === 8 && (
          <>
            <Label color={muted} size={14}>
              Общие настройки для «Случайного дебюта» и «Случайного варианта».
              Выученными считаются только варианты с двумя галочками за
              выбранный цвет.
            </Label>
            {[
              {
                title: "Выбирать из",
                opts: ["Только выученные", "Все варианты"],
                value: Number(theme.randomAll),
                set: (n: number) => update({ randomAll: !!n }),
              },
              {
                title: "Сложность варианта",
                opts: levels,
                value: theme.randomLevel,
                set: (n: number) => update({ randomLevel: n }),
              },
              {
                title: "Сторона",
                opts: colors,
                value: theme.randomSide,
                set: (n: number) => update({ randomSide: n }),
              },
            ].map((item) => (
              <View
                key={item.title}
                style={[s.card, { gap: 0, marginBottom: 0 }]}
              >
                <Label bold size={17}>
                  {item.title}
                </Label>
                {item.opts.map((name, i) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: item.value === i }}
                    onPress={() => item.set(i)}
                    key={name}
                    style={[
                      s.row,
                      { justifyContent: "space-between", paddingVertical: 12 },
                    ]}
                  >
                    <Label color={item.value === i ? lime : white}>
                      {name}
                    </Label>
                    {item.value === i && (
                      <Icon name="check" color={lime} size={18} />
                    )}
                  </Pressable>
                ))}
              </View>
            ))}
          </>
        )}
        {tab === 6 &&
          (["openingsOrder", "variantsOrder"] as const).map((field, i) => (
            <View key={field} style={[s.card, { marginBottom: 0, gap: 3 }]}>
              <Label bold size={17}>
                {i ? "Варианты" : "Дебюты"}
              </Label>
              {sorts.map((title, n) => (
                <Pressable
                  key={title}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: theme[field] === n }}
                  onPress={() => update({ [field]: n })}
                  style={[
                    s.row,
                    { paddingVertical: 12, justifyContent: "space-between" },
                  ]}
                >
                  <Label color={theme[field] === n ? lime : white}>
                    {title}
                  </Label>
                  {theme[field] === n && (
                    <Icon name="check" color={lime} size={19} />
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        {tab === 6 && (
          <Label color={muted} size={13}>
            Рекомендуемый порядок начинается с базовых линий. Кнопка «Далее»
            учитывает порядок вариантов.
          </Label>
        )}
        {tab === 7 &&
          resets.map(([title, desc], i) => (
            <View key={i} style={[s.card, { marginBottom: 0 }]}>
              <Label color={muted} size={14}>
                {desc}
              </Label>
              <Pressable
                accessibilityRole="button"
                onPress={() => ask(i)}
                style={[s.outline, { borderColor: "#9e615f" }]}
              >
                <Label bold center color="#ffaca3">
                  {title}
                </Label>
              </Pressable>
            </View>
          ))}
        {confirm !== null && (
          <Modal
            transparent
            visible
            onRequestClose={() => ask(null)}
            animationType="fade"
          >
            <View
              style={{
                backgroundColor: "#000a",
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                padding: 18,
              }}
            >
              <View
                style={[
                  s.card,
                  { width: "100%", maxWidth: 420, padding: 20, gap: 16 },
                ]}
              >
                <Label bold size={20}>
                  {resets[confirm][0]}?
                </Label>
                <Label>{resets[confirm][1]}</Label>
                <View style={s.row}>
                  <Pressable
                    style={[s.outline, { flex: 1 }]}
                    onPress={() => ask(null)}
                  >
                    <Label center bold>
                      Отмена
                    </Label>
                  </Pressable>
                  <Pressable
                    style={[s.primary, { backgroundColor: "#ffa298", flex: 1 }]}
                    onPress={() => {
                      if (confirm === 2) change(defaults);
                      else reset(confirm === 0 ? "learning" : "series");
                      ask(null);
                    }}
                  >
                    <Label bold center color={bg}>
                      Сбросить
                    </Label>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>
        )}
        {tab >= 0 && tab < 3 && (
          <View
            style={{
              alignSelf: "center",
              borderRadius: 10,
              overflow: "hidden",
            }}
          >
            <Tile side={side} size={size} fen={four[0].moves[6].before} />
          </View>
        )}
        {tab === 0 && (
          <>
            <View style={{ flexWrap: "wrap", flexDirection: "row", gap: 7 }}>
              {[
                0, 11, 14, 15, 16, 17, 10, 12, 13, 1, 2, 3, 4, 5, 6, 7, 8, 9,
              ].map((i) => (
                <Pressable
                  key={pieces[i]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: theme.set === i }}
                  onPress={() => update({ set: i })}
                  style={[
                    s.sample,
                    {
                      flexBasis: "30%",
                      flexGrow: 0,
                      width: "32%",
                      minWidth: "31.5%",
                    },
                    theme.set === i && s.picked,
                  ]}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      borderRadius: 6,
                      backgroundColor: boards[theme.board].light,
                    }}
                  >
                    <Figure styleId={i} size={34} type="n" color="b" />
                    <Figure styleId={i} size={34} type="q" color="w" />
                  </View>
                  <Label size={12} color={theme.set === i ? lime : white}>
                    {pieces[i]}
                  </Label>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => expand(!credits)}>
              <Label center size={13} color={muted}>
                Авторы и лицензии {credits ? "−" : "+"}
              </Label>
            </Pressable>
            {credits && (
              <Label color={muted} size={12}>
                «Карамель» · RhosGFX (CC0 1.0), lichess.org.{"\n"}Spatial,
                Fantasy, Celtic, Eyes, Freak, Skulls · Maurizio Monge,
                github.com/maurimo/chess-art. Контуры адаптированы для смены
                цвета.{"\n\n"}
                {license.mit}
              </Label>
            )}
          </>
        )}
        {tab === 1 &&
          (["w", "b"] as const).map((c) => (
            <View key={c} style={[s.card, { marginBottom: 0 }]}>
              <View style={s.row}>
                <Figure size={32} color={c} type="k" />
                <Label bold>{c === "w" ? "Белые" : "Чёрные"}</Label>
                <View style={{ flex: 1 }} />
                <Label color={muted} size={13}>
                  {theme[c] === 0 ? "Исходный" : palette[c][theme[c]][0]}
                </Label>
              </View>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                {palette[c].map(([name, value], i) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={name}
                    accessibilityState={{ selected: theme[c] === i }}
                    key={name}
                    style={{
                      flex: 1,
                      height: 43,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    onPress={() => update({ [c]: i })}
                  >
                    <View
                      style={{
                        width: Math.min(32, (width - 64) / 8 - 3),
                        aspectRatio: 1,
                        borderRadius: 20,
                        borderWidth: 1,
                        borderColor: "#ffffff55",
                        backgroundColor: i
                          ? value
                          : pigment({ ...theme, [c]: 0 }, c),
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {i === theme[c] && (
                        <Icon
                          name="check"
                          size={18}
                          color={c === "w" ? bg : white}
                        />
                      )}
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        {tab === 2 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {boards.map((b, i) => (
              <Pressable
                key={b.title}
                accessibilityRole="button"
                accessibilityState={{ selected: theme.board === i }}
                onPress={() => update({ board: i })}
                style={[
                  s.sample,
                  { flexBasis: "30%" },
                  theme.board === i && s.picked,
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    overflow: "hidden",
                    borderRadius: 4,
                  }}
                >
                  {[b.light, b.dark, b.light, b.dark].map((c, k) => (
                    <View
                      key={k}
                      style={{ width: 16, height: 25, backgroundColor: c }}
                    />
                  ))}
                </View>
                <Label size={13} color={theme.board === i ? lime : white}>
                  {b.title}
                </Label>
              </Pressable>
            ))}
          </View>
        )}
        {tab === 2 && <BoardOptions {...{ theme, change }} />}
        {(tab === 3 || tab === 4) && (
          <ResponseOptions {...{ theme, change }} audio={tab === 3} />
        )}
        {tab === 5 && <DailyOptions {...{ theme, change, blocked }} />}
      </ScrollView>
      {tab >= 0 && (
        <Pressable style={s.primary} onPress={back}>
          <Label bold center color={bg}>
            Готово
          </Label>
        </Pressable>
      )}
    </View>
  );
}
