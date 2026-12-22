import {
  Route,
  Task,
  eligible,
  draw,
  modeFor,
  remember,
  queueRoute,
  dueTasks,
  difficultTasks,
  levels,
  colors,
} from "./src/review";
import { traps } from "./src/lesson";
import {
  migrate,
  complete,
  checks,
  ordered,
  nextLine,
  clearProgress,
  Attempt,
  sorts,
} from "./src/progress";
import { Statistics } from "./src/Statistics";
import { clock } from "./src/services";
import { BoardOptions, ResponseOptions, DailyOptions } from "./src/Controls";
import { sound, syncReminder } from "./src/services";
import { matchLine, hint } from "./src/practice";
import { useToday, Week, Celebration } from "./src/Activity";
import { History } from "./src/History";
import { localDate, activity } from "./src/days";

import license from "./src/credits.json";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  Modal,
  AppState,
  ScrollView,
  BackHandler,
  Platform,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Storage from "@react-native-async-storage/async-storage";
import {
  Appearance,
  palette,
  pigment,
  Theme,
  boards,
  pieces,
  defaults,
  readTheme,
} from "./src/theme";
import {
  catalog,
  groups,
  four,
  notes,
  Lesson,
  Side,
  Mode,
  initial,
  transition,
} from "./src/lesson";
import { Board } from "./src/Board";
import { Tile, Figure, Icon } from "./src/Art";

const lime = "#bcf184",
  bg = "#101413",
  panel = "#1c2221",
  white = "#f5f7ef",
  muted = "#a3afaa";

const key = "easydebut.v1";
function Label({
  children,
  size = 15,
  color = white,
  bold = false,
  center = false,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  center?: boolean;
}) {
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={{
        fontWeight: bold ? "700" : "400",
        fontSize: size,
        color,
        lineHeight: Math.ceil(size * 1.3),
        textAlign: center ? "center" : "left",
      }}
    >
      {children}
    </Text>
  );
}
function Bar({
  options,
  value,
  choose,
}: {
  options: [string, React.ReactNode][];
  value: string;
  choose: (v: any) => void;
}) {
  const theme = React.useContext(Appearance);
  return (
    <View
      style={[
        s.row,
        { backgroundColor: panel, borderRadius: 16, padding: 4, gap: 4 },
      ]}
    >
      {options.map(([id, txt]) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityState={{ selected: value === id }}
          style={[s.row, s.tab, value === id && { backgroundColor: "#36413b" }]}
          onPress={() => choose(id)}
        >
          {id === "w" || id === "b" ? (
            <View
              style={{
                width: 16,
                height: 16,
                borderRadius: 10,
                backgroundColor: pigment(theme, id),
                borderColor: muted,
                borderWidth: 1,
              }}
            />
          ) : (
            <Icon
              name={id === "study" ? "book" : "target"}
              color={id === value ? lime : muted}
              size={18}
            />
          )}
          <Label size={14} color={id === value ? white : muted} bold>
            {txt}
          </Label>
        </Pressable>
      ))}
    </View>
  );
}
const total = (line: Lesson, side: Side) =>
  line.moves.filter((m) => m.color === side).length;
export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={bg} />
      <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
        <Root />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
function Root() {
  const [theme, change] = useState(defaults);
  return (
    <Appearance.Provider value={theme}>
      <Home theme={theme} change={change} />
    </Appearance.Provider>
  );
}
type Settings = { theme: Theme; change: (v: Theme) => void };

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
function Look({
  theme,
  change,
  exit,
  side,
  blocked,
  tab,
  go,
  reset,
}: {
  exit: () => void;
  side: Side;
  blocked: boolean;
  tab: number;
  go: (n: number) => void;
  reset: (kind: "learning" | "series") => void;
} & Settings) {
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
        <Label bold size={21}>
          {sections[tab] ?? "Настройки"}
        </Label>
      </View>
      <ScrollView
        key={tab}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 14, paddingBottom: 16 }}
      >
        {tab < 0 &&
          [
            [0, 1, 2],
            [3, 4, 5],
            [6, 8, 7],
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
                    <Label color={muted} size={13}>
                      {detail[i]}
                    </Label>
                  </View>
                  <Icon name="next" size={16} color={muted} />
                </Pressable>
              ))}
            </View>
          ))}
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
              {[0, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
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
function Home({ theme, change }: Settings) {
  const [tab, go] = useState(-1),
    [statsOpen, openStats] = useState(false);
  const [data, save] = useState(() => migrate());
  const { days, counts } = data;
  const [blocked, setBlocked] = useState(false);
  const [route, setRoute] = useState<Route>();
  const today = useToday();
  const [variants, setVariants] = useState<Lesson>(),
    [look, showLook] = useState(false);

  const [side, setSide] = useState<Side>("w"),
    [line, open] = useState<Lesson>(),
    [ready, readySet] = useState(false),
    [error, fail] = useState(false);
  const [mode, setMode] = useState<Mode>("study"),
    [session, restart] = useState(0);
  useEffect(() => {
    Storage.getItem(key)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw);
          setSide(saved.side === "b" ? "b" : "w");
          save(migrate(saved));
          change(readTheme(saved.theme));
        }
      })
      .catch(() => fail(true))
      .finally(() => readySet(true));
  }, []);
  useEffect(() => {
    if (ready && !error)
      Storage.setItem(key, JSON.stringify({ ...data, side, theme })).catch(() =>
        fail(true),
      );
  }, [ready, side, data, error, theme]);
  useEffect(() => {
    if (!ready || error || Platform.OS !== "android") return;
    let live = true;
    const sync = () =>
      syncReminder(
        theme.remind,
        theme.minute,
        data.history.includes(localDate()),
      )
        .then((ok) => {
          if (live) setBlocked(theme.remind && !ok);
        })
        .catch(() => {
          if (live) setBlocked(theme.remind);
        });
    sync();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [ready, error, theme.remind, theme.minute, data.history]);
  useEffect(() => {
    const back = () => {
      if (statsOpen) {
        openStats(false);
        return true;
      }
      if (look) {
        if (tab >= 0) {
          go(-1);
          return true;
        }
        showLook(false);
        return true;
      }
      if (!line && variants) {
        setVariants(undefined);
        return true;
      }
      if (!line) return false;
      open(undefined);
      return true;
    };
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [line, look, variants, tab, statsOpen]);
  if (!ready) return null;
  if (statsOpen)
    return <Statistics data={data} exit={() => openStats(false)} />;
  if (look)
    return (
      <Look
        {...{ theme, change, side, blocked, tab, go }}
        reset={(kind) => save((p) => clearProgress(p, kind))}
        exit={() => showLook(false)}
      />
    );
  const list = ordered(
    variants
      ? groups[variants.id].filter((l) => l.sides.includes(side))
      : catalog.filter((l) => l.sides.includes(side)),
    variants ? theme.variantsOrder : theme.openingsOrder,
  );
  const completed = (l: Lesson) =>
    groups[l.id].filter((x) => counts[x.id + side]).length;
  const progress = list.filter((l) =>
    variants ? counts[l.id + side] : completed(l) === groups[l.id].length,
  ).length;

  const options = eligible(data, theme, side, variants);
  const due = dueTasks(data, today),
    difficult = difficultTasks(data);
  const drill = route?.kind === "trouble";
  function launch(r: Route | undefined) {
    if (!r) return;
    setRoute(r);
    open(r.task.line);
    setMode("practice");
    restart((x) => x + 1);
  }
  function home() {
    open(undefined);
    setVariants(undefined);
    setRoute(undefined);
  }
  function goToGroup() {
    if (route) {
      setVariants(route.task.opening);
      setSide(route.task.side);
    }
    open(undefined);
    setRoute(undefined);
  }
  function shuffle(previous?: Task) {
    launch(draw(options, !variants, previous));
  }
  if (line) {
    const locked = route?.kind === "review" || drill;
    const player = route?.task.side ?? side;
    return (
      <Training
        key={session}
        line={line}
        side={player}
        mode={mode}
        route={route}
        pool={route?.pool}
        track={(l, ply, solved) =>
          save((p) => remember(p, l, player, ply, solved))
        }
        next={(played) => {
          if (route) {
            if (locked) {
              const i = route.index + 1;
              if (i >= route.queue.length) home();
              else
                launch(
                  queueRoute(route.queue, drill ? "trouble" : "review", i),
                );
            } else shuffle({ ...route.task, line: played });
            return;
          }
          const target = nextLine(list, played);
          open(target);
          setMode(modeFor(data, target, side));
          restart((x) => x + 1);
        }}
        repeat={(played, m) => {
          if (route)
            setRoute({
              ...route,
              task: { ...route.task, line: played },
              pool: [played],
            });
          open(played);
          setMode(m);
          restart((x) => x + 1);
        }}
        exit={() => open(undefined)}
        showGroup={goToGroup}
        home={home}
        reset={(m) => {
          setMode(m);
          restart((x) => x + 1);
        }}
        finish={(attempt) => {
          if (drill) return 0;
          const next = complete(data, attempt);
          save(next);
          return days.includes(attempt.day)
            ? 0
            : activity(next.days, attempt.day).current;
        }}
      />
    );
  }
  return (
    <ScrollView
      key={variants?.id ?? "home"}
      contentContainerStyle={{
        width: "100%",
        maxWidth: 620,
        alignSelf: "center",
        paddingHorizontal: 18,
        paddingTop: 21,
        paddingBottom: 24,
      }}
    >
      <View style={[s.row, { gap: 10, marginBottom: 24 }]}>
        {variants ? (
          <>
            <Pressable
              accessibilityLabel="К дебютам"
              onPress={() => setVariants(undefined)}
              style={s.icon}
            >
              <Icon name="back" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Label bold size={19}>
                {variants.title}
              </Label>
            </View>
          </>
        ) : (
          <>
            <View style={s.logo}>
              <Figure color="b" type="n" size={33} />
            </View>
            <Text
              style={{
                fontSize: 26,
                fontWeight: "800",
                letterSpacing: -1,
                color: white,
              }}
            >
              Easy<Text style={{ color: lime }}>Debut</Text>
            </Text>
          </>
        )}
        {!variants && (
          <Pressable
            accessibilityLabel="Статистика"
            onPress={() => openStats(true)}
            style={[s.icon, { marginLeft: "auto" }]}
          >
            <Icon name="stats" />
          </Pressable>
        )}
        <Pressable
          onPress={() => showLook(true)}
          style={[s.icon, variants && { marginLeft: "auto" }]}
          accessibilityLabel="Настройки"
        >
          <Icon name="settings" color={lime} />
        </Pressable>
      </View>
      {variants ? (
        <History key={variants.id} id={variants.id} />
      ) : (
        <Week days={days} />
      )}
      {!variants && (
        <>
          {due.length > 0 && (
            <Pressable
              onPress={() => launch(queueRoute(due, "review"))}
              style={[s.card, s.row, { backgroundColor: "#303f2b" }]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Label bold color={lime} size={16}>
                  Сегодня стоит повторить
                </Label>
                <Label color={white} size={13}>
                  В очереди · {due.length}
                </Label>
              </View>
              <Label color={lime} bold>
                Начать
              </Label>
              <Icon name="next" size={18} color={lime} />
            </Pressable>
          )}
          {difficult.length > 0 && (
            <Pressable
              onPress={() => launch(queueRoute(difficult, "trouble"))}
              style={[s.card, s.row]}
            >
              <Icon name="target" color="#ffca80" />
              <View style={{ flex: 1 }}>
                <Label bold>Трудные позиции · {difficult.length}</Label>
                <Label size={13} color={muted}>
                  Решить с места ошибки
                </Label>
              </View>
              <Icon name="next" size={17} />
            </Pressable>
          )}
        </>
      )}
      {!variants || variants.sides === "wb" ? (
        <Bar
          value={side}
          choose={setSide}
          options={[
            ["w", "Белые"],
            ["b", "Чёрные"],
          ]}
        />
      ) : (
        <Label color={muted}>{side === "w" ? "За белых" : "За чёрных"}</Label>
      )}
      <View
        style={[
          s.row,
          { justifyContent: "space-between", marginTop: 24, marginBottom: 14 },
        ]}
      >
        <Label bold size={22}>
          {variants === traps ? "Ловушки" : variants ? "Варианты" : "Дебюты"}
        </Label>
        <Label size={13} color={muted}>
          Пройдено {progress} из {list.length}
        </Label>
      </View>
      {error && (
        <Label color="#ffa08c">
          Не удалось сохранить прогресс на устройстве
        </Label>
      )}

      {variants !== traps && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (options.length) shuffle();
            else {
              go(8);
              showLook(true);
            }
          }}
          style={[s.card, s.row, { backgroundColor: "#29352c" }]}
        >
          <Icon name="shuffle" color={lime} size={20} />
          <View style={{ flex: 1, gap: 4 }}>
            <Label bold color={lime} size={16}>
              {variants ? "Случайный вариант" : "Случайный дебют"}
            </Label>
            <Label size={13} color={white}>
              {options.length
                ? (theme.randomAll ? "Все варианты" : "Только выученные") +
                  " · " +
                  (theme.randomSide === 0
                    ? side === "w"
                      ? "Белые"
                      : "Чёрные"
                    : colors[theme.randomSide]) +
                  (theme.randomLevel ? " · " + levels[theme.randomLevel] : "")
                : "Нет подходящих вариантов · Изменить фильтры"}
            </Label>
          </View>
          <Icon
            name={options.length ? "next" : "settings"}
            size={18}
            color={lime}
          />
        </Pressable>
      )}
      {!variants && (
        <Pressable
          accessibilityRole="button"
          style={[s.card, s.row]}
          onPress={() => setVariants(traps)}
        >
          <Icon name="target" color="#ffca80" />
          <View style={{ flex: 1, gap: 3 }}>
            <Label bold>Дебютные ловушки</Label>
            <Label color={muted} size={13}>
              Поставить ловушку или распознать её
            </Label>
          </View>
          <Icon name="next" color={muted} size={18} />
        </Pressable>
      )}
      {list.map((l) => {
        const group = !variants;
        const n = checks(data, l.id + side);
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            onPress={() => {
              if (group) {
                setVariants(l);
                return;
              }
              setRoute(undefined);
              open(l);
              setMode(modeFor(data, l, side));
            }}
            style={({ pressed }) => [
              s.row,
              s.card,
              pressed && { backgroundColor: "#303b34" },
            ]}
          >
            <View style={{ borderRadius: 7, overflow: "hidden" }}>
              <Tile
                size={72}
                side={side}
                fen={
                  group
                    ? l.moves[Math.min(6, l.moves.length - 1)].before
                    : l.final
                }
              />
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <Label bold size={16}>
                {l.title}
              </Label>
              <Label size={13} color={muted}>
                {l.description}
              </Label>
              <View style={[s.row, { gap: 6, flexWrap: "wrap" }]}>
                {group ? (
                  <Label size={12} color={lime}>
                    Варианты · {completed(l)} из {groups[l.id].length}
                  </Label>
                ) : (
                  <>
                    <Label size={12} color={l.level === 1 ? lime : "#ffca80"}>
                      {l.level === 1
                        ? "Лёгкий"
                        : l.level === 2
                          ? "Средний"
                          : "Сложный"}
                    </Label>
                    <Label color={muted} size={12}>
                      · {total(l, side)}{" "}
                      {total(l, side) === 1
                        ? "ход"
                        : total(l, side) < 5
                          ? "хода"
                          : "ходов"}
                    </Label>
                    {!!n && (
                      <View
                        accessible
                        accessibilityLabel={
                          n === 2
                            ? "Изучено и пройдена тренировка без ошибок"
                            : "Изучено"
                        }
                      >
                        <Icon
                          name={n === 2 ? "double" : "check"}
                          color={lime}
                          size={22}
                        />
                      </View>
                    )}
                  </>
                )}
              </View>
            </View>
            <Icon name="next" size={17} color={muted} />
          </Pressable>
        );
      })}
      <Label center size={12} color={muted}>
        EasyDebut · 0.7.0
      </Label>
    </ScrollView>
  );
}
function Training({
  line: first,
  route,
  track,
  showGroup,
  pool,
  next,
  repeat,
  side,
  mode,
  exit,
  reset,
  home,
  finish,
}: {
  line: Lesson;
  route?: Route;
  track: (l: Lesson, ply: number, solved: boolean) => void;
  showGroup: () => void;
  pool?: Lesson[];
  next: (l: Lesson) => void;
  repeat: (l: Lesson, m: Mode) => void;
  side: Side;
  mode: Mode;
  exit: () => void;
  reset: (m: Mode) => void;
  home: () => void;
  finish: (attempt: Attempt) => number;
}) {
  const { width, height } = useWindowDimensions(),
    ins = useSafeAreaInsets();
  const single = route?.kind === "trouble";
  const queued = single || route?.kind === "review";
  const endQueue = queued && route.index === route.queue.length - 1;
  const [line, setLine] = useState(() => {
    if (!single) return first;
    const step = first.moves[route.task.ply!];
    return { ...first, moves: [step], final: step.after };
  });
  const theme = React.useContext(Appearance);
  const [stats, setStats] = useState(initial);
  const undo = useRef<(typeof initial)[]>([]);
  const counted = useRef(false);
  const [hidden, hide] = useState(false);
  const [revision, bump] = useState(0);
  const dispatch = (
    action: Parameters<typeof transition>[1],
    branch?: Lesson,
  ) => {
    if (action === "miss" || action === "hint")
      track(single ? first : line, single ? route.task.ply! : stats.ply, false);
    if (action === "correct") {
      if (single && !stats.errors && !stats.hints)
        track(first, route.task.ply!, true);
      if (mode === "study") undo.current.push(stats);
      if (branch) setLine(branch);
    }
    setStats((prev) => transition(prev, action));
  };
  function previous() {
    const snapshot = undo.current.pop();
    if (!snapshot) return;
    detailSet(-1);
    setStats(snapshot);
    hide(false);
    setCelebrate(0);
    bump((x) => x + 1);
  }
  const { ply, errors, hints, clean, streak, level } = stats;
  const [celebrate, setCelebrate] = useState(0);
  const start = useRef(Date.now()),
    [secs, setSecs] = useState(0);
  const step = line.moves[ply],
    done = !step,
    mine = step?.color === side,
    study = mode === "study";
  const count = total(line, side),
    played = line.moves.slice(0, ply).filter((m) => m.color === side).length;
  const available = height - ins.top - ins.bottom;
  const gutter = theme.coordinates ? 16 : 0;
  const size = Math.floor(
    Math.min(
      width - 24 - gutter,
      550 - gutter,
      Math.max(230, available - (study ? 338 : 293) - gutter),
    ),
  );
  const show = mine && (study || level === 3) ? 2 : 0;
  useEffect(() => {
    if (!done) return;
    if (!counted.current) {
      counted.current = true;
      setCelebrate(
        finish({
          id: line.id,
          mode,
          side,
          day: localDate(),
          seconds: Math.max(0, Math.round((Date.now() - start.current) / 1000)),
          moves: count,
          errors,
          hints,
          clean,
        }),
      );
    }
    setSecs(Math.round((Date.now() - start.current) / 1000));
    const timer = setTimeout(() => sound(theme, "finish"), 185);
    return () => clearTimeout(timer);
  }, [done]);
  const err = mine && streak > 0;
  const headline = err
    ? "Другой ход"
    : mine
      ? "Твой ход"
      : ply
        ? "Верно!"
        : "Ход белых";
  const note = notes(mode, line, ply, side);
  const title = single
    ? "Трудная позиция"
    : route?.kind === "review"
      ? "Повторение"
      : route?.kind === "opening"
        ? "Случайный дебют"
        : "Случайный вариант";
  const resultTitle = route
    ? route.task.opening.title + " · " + line.title
    : line.title;
  const [detail, detailSet] = useState(-1);
  const showReply = detail === ply && !!note?.reply;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ScrollView
        style={{ width: "100%" }}
        contentContainerStyle={{
          alignItems: "center",
          flexGrow: 1,
          justifyContent: "center",
          paddingVertical: 8,
        }}
      >
        <View style={{ width: Math.min(width - 24, 550), gap: 12 }}>
          <View style={[s.row, { justifyContent: "space-between" }]}>
            <Pressable
              accessibilityLabel="К вариантам"
              onPress={exit}
              style={s.icon}
            >
              <Icon name="back" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Label center size={16} bold>
                {pool && !done ? title : line.title}
              </Label>
              <Label center size={13} color={muted}>
                {queued &&
                  route.index + 1 + " из " + route.queue.length + " · "}
                {side === "w" ? "Белые" : "Чёрные"} ·{" "}
                {done
                  ? "Готово"
                  : "Ход " +
                    Math.min(played + 1, count) +
                    (pool ? "" : " из " + count)}
              </Label>
            </View>
            <Pressable
              accessibilityLabel="Сначала"
              onPress={() => reset(mode)}
              style={s.icon}
            >
              <Icon name="reset" />
            </Pressable>
          </View>
          {route && !done && (queued || route.kind === "opening") && (
            <Label center size={14} color={lime}>
              {queued ? resultTitle : route.task.opening.title}
            </Label>
          )}
          {!pool && (
            <Bar
              value={mode}
              choose={(m) => {
                if (m !== mode) reset(m);
              }}
              options={[
                ["study", "Изучение"],
                ["practice", "Тренировка"],
              ]}
            />
          )}
          {!pool && (
            <View style={[s.row, { gap: 5 }]}>
              {Array.from({ length: count }, (_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 4,
                    backgroundColor: i < played ? lime : "#36423c",
                    borderRadius: 3,
                  }}
                />
              ))}
            </View>
          )}
          <View
            style={{
              alignSelf: "center",
              paddingLeft: gutter,
              paddingBottom: gutter,
            }}
          >
            {theme.coordinates &&
              Array.from({ length: 8 }, (_, i) => (
                <React.Fragment key={i}>
                  <Text
                    style={{
                      position: "absolute",
                      left: 0,
                      top: ((i + 0.5) * size) / 8 - 8,
                      fontSize: 12,
                      color: muted,
                      lineHeight: 16,
                    }}
                  >
                    {side === "w" ? 8 - i : i + 1}
                  </Text>
                  <Text
                    style={{
                      position: "absolute",
                      left: gutter + ((i + 0.5) * size) / 8 - 7,
                      width: 14,
                      textAlign: "center",
                      bottom: 0,
                      fontSize: 12,
                      color: muted,
                      lineHeight: 16,
                    }}
                  >
                    {(side === "w" ? "abcdefgh" : "hgfedcba")[i]}
                  </Text>
                </React.Fragment>
              ))}
            <Board
              key={size + "-" + revision}
              match={(from, to) =>
                pool && !single ? matchLine(pool, line, ply, from, to) : line
              }
              size={size}
              side={side}
              ply={ply}
              lesson={line}
              show={show}
              explainLast={showReply}
              enabled={!done}
              onResult={dispatch}
            />
          </View>
          {done ? (
            <Pressable
              disabled={!hidden}
              style={[s.primary, { opacity: hidden ? 1 : 0 }]}
              onPress={() => hide(false)}
            >
              <Label bold center color={bg}>
                Показать результат
              </Label>
            </Pressable>
          ) : (
            <View
              style={[
                s.card,
                { minHeight: study ? 172 : 118, marginBottom: 0, gap: 7 },
              ]}
            >
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Label bold size={16} color={err ? "#ff9387" : lime}>
                  {showReply
                    ? "За " + (side === "w" ? "чёрных" : "белых")
                    : headline}
                </Label>
                {note?.reply && mine && (
                  <Pressable
                    hitSlop={7}
                    onPress={() => detailSet(showReply ? -1 : ply)}
                  >
                    <Label size={13} color="#ffca80">
                      {showReply ? "Мой ход" : "Ход соперника"}
                    </Label>
                  </Pressable>
                )}
                {!study && mine && (
                  <Pressable
                    hitSlop={9}
                    disabled={show === 2}
                    onPress={() => dispatch("hint")}
                    style={[s.row, { gap: 4, opacity: show === 2 ? 0.5 : 1 }]}
                  >
                    <Icon name="hint" size={17} color="#ffca80" />
                    <Label size={13} color="#ffca80">
                      {level === 0
                        ? "Подсказка"
                        : level === 1
                          ? "Ещё подсказка"
                          : level === 2
                            ? "Показать ход"
                            : "Ход показан"}
                    </Label>
                  </Pressable>
                )}
              </View>
              {!study && mine && level > 0 && (
                <Label size={15}>
                  {level === 3
                    ? "Попробуй ход, отмеченный стрелкой."
                    : hint(step, level)}
                </Label>
              )}
              {note && mine && (
                <Label size={15}>{showReply ? note.reply : note.own}</Label>
              )}
              {study && (
                <Pressable
                  accessibilityRole="button"
                  onPress={previous}
                  disabled={!mine || !undo.current.length}
                  style={{
                    opacity: mine && undo.current.length ? 1 : 0.4,
                    paddingVertical: 7,
                  }}
                >
                  <Label size={14} color={lime}>
                    ← На ход назад
                  </Label>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </ScrollView>
      {done && !hidden && (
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
                  onPress={() =>
                    study ? repeat(line, "practice") : next(line)
                  }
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
                    Варианты
                  </Label>
                </Pressable>
                <Pressable onPress={home} style={[s.outline, { flex: 1 }]}>
                  <Label center color={lime} bold size={14}>
                    Дебюты
                  </Label>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  sample: {
    flexGrow: 1,
    flexBasis: 0,
    gap: 6,
    backgroundColor: panel,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: panel,
    alignItems: "center",
    paddingVertical: 10,
  },
  picked: { borderColor: lime, backgroundColor: "#303e32" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: lime,
    alignItems: "center",
    justifyContent: "center",
  },
  tab: {
    borderRadius: 12,
    flex: 1,
    height: 42,
    justifyContent: "center",
    gap: 7,
  },
  card: {
    backgroundColor: panel,
    padding: 13,
    borderRadius: 18,
    marginBottom: 11,
    gap: 12,
  },
  icon: {
    width: 40,
    height: 40,
    backgroundColor: panel,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  outline: {
    borderWidth: 1,
    borderColor: "#739961",
    paddingVertical: 13,
    paddingHorizontal: 5,
    borderRadius: 14,
    justifyContent: "center",
  },
  primary: {
    paddingVertical: 15,
    paddingHorizontal: 5,
    justifyContent: "center",
    backgroundColor: lime,
    borderRadius: 14,
  },
});
