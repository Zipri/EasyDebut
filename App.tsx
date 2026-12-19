import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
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
  Theme,
  boards,
  pieces,
  defaults,
  readTheme,
} from "./src/theme";
import {
  catalog,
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
type Counts = Record<string, number>;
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
                backgroundColor: id === "w" ? white : "#0c100f",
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
function Look({
  theme,
  change,
  exit,
  side,
}: { exit: () => void; side: Side } & Settings) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(
    width - 60,
    Math.max(164, Math.floor(height * 0.31)),
    300,
  );
  return (
    <ScrollView
      contentContainerStyle={{
        width: "100%",
        maxWidth: 550,
        alignSelf: "center",
        padding: 18,
        gap: 15,
      }}
    >
      <View style={s.row}>
        <Pressable accessibilityLabel="Назад" style={s.icon} onPress={exit}>
          <Icon name="back" />
        </Pressable>
        <Label bold size={21}>
          Оформление
        </Label>
        <Pressable
          style={{ marginLeft: "auto" }}
          hitSlop={9}
          onPress={() => change(defaults)}
        >
          <Label size={14} color={lime}>
            Сбросить
          </Label>
        </Pressable>
      </View>
      <View
        style={{ borderRadius: 10, overflow: "hidden", alignSelf: "center" }}
      >
        <Tile size={size} side={side} fen={four[0].moves[6].before} />
      </View>
      <Label bold size={17}>
        Доска
      </Label>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {boards.map((b, i) => (
          <Pressable
            key={b.title}
            accessibilityRole="button"
            accessibilityState={{ selected: theme.board === i }}
            onPress={() => change({ ...theme, board: i })}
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
                borderRadius: 5,
              }}
            >
              {[b.light, b.dark, b.light, b.dark].map((c, k) => (
                <View
                  key={k}
                  style={{ width: 16, height: 20, backgroundColor: c }}
                />
              ))}
            </View>
            <Label size={12} color={theme.board === i ? lime : white}>
              {b.title}
            </Label>
          </Pressable>
        ))}
      </View>
      <Label bold size={17}>
        Фигуры
      </Label>
      <View style={[s.row, { gap: 6 }]}>
        {pieces.map((name, i) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: theme.set === i }}
            onPress={() => change({ ...theme, set: i })}
            style={[s.sample, theme.set === i && s.picked]}
          >
            <View
              style={{
                flexDirection: "row",
                backgroundColor: boards[theme.board].light,
                borderRadius: 6,
              }}
            >
              <Figure styleId={i} size={33} type="n" color="b" />
              <Figure styleId={i} size={33} type="q" color="w" />
            </View>
            <Label size={12} color={theme.set === i ? lime : white}>
              {name}
            </Label>
          </Pressable>
        ))}
      </View>
      <Pressable style={s.primary} onPress={exit}>
        <Label center bold color={bg}>
          Готово
        </Label>
      </Pressable>
    </ScrollView>
  );
}
function Home({ theme, change }: Settings) {
  const [variants, setVariants] = useState(false),
    [look, showLook] = useState(false);

  const [side, setSide] = useState<Side>("w"),
    [line, open] = useState<Lesson>(),
    [counts, setCounts] = useState<Counts>({}),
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
          setCounts(saved.counts ?? {});
          change(readTheme(saved.theme));
        }
      })
      .catch(() => fail(true))
      .finally(() => readySet(true));
  }, []);
  useEffect(() => {
    if (ready && !error)
      Storage.setItem(key, JSON.stringify({ counts, side, theme })).catch(() =>
        fail(true),
      );
  }, [ready, side, counts, error, theme]);
  useEffect(() => {
    const back = () => {
      if (look) {
        showLook(false);
        return true;
      }
      if (!line && variants) {
        setVariants(false);
        return true;
      }
      if (!line) return false;
      open(undefined);
      return true;
    };
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [line, look, variants]);
  if (!ready) return null;
  if (look)
    return <Look {...{ theme, change, side }} exit={() => showLook(false)} />;
  const list = (variants ? four : catalog).filter((l) =>
    l.sides.includes(side),
  );
  const completed = four.filter((l) => counts[l.id + side]).length;
  const progress = list.filter((l) =>
    l.id === "four" && !variants
      ? completed === four.length
      : counts[l.id + side],
  ).length;
  if (line)
    return (
      <Training
        key={session}
        {...{ line, side, mode }}
        exit={() => open(undefined)}
        home={() => {
          open(undefined);
          setVariants(false);
        }}
        reset={(m) => {
          setMode(m);
          restart((x) => x + 1);
        }}
        finish={() =>
          setCounts((c) => ({
            ...c,
            [line.id + side]: (c[line.id + side] || 0) + 1,
          }))
        }
      />
    );
  return (
    <ScrollView
      key={String(variants)}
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
              onPress={() => setVariants(false)}
              style={s.icon}
            >
              <Icon name="back" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Label bold size={19}>
                Дебют четырёх коней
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
        <Pressable
          onPress={() => showLook(true)}
          style={[s.icon, { marginLeft: "auto" }]}
          accessibilityLabel="Оформление"
        >
          <Icon name="settings" color={lime} />
        </Pressable>
      </View>
      <Bar
        value={side}
        choose={setSide}
        options={[
          ["w", "Белые"],
          ["b", "Чёрные"],
        ]}
      />
      <View
        style={[
          s.row,
          { justifyContent: "space-between", marginTop: 24, marginBottom: 14 },
        ]}
      >
        <Label bold size={22}>
          {variants ? "Варианты" : "Дебюты"}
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
      {list.map((l) => {
        const group = !variants && l.id === "four";
        const n = counts[l.id + side];
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            onPress={() => {
              if (group) {
                setVariants(true);
                return;
              }
              open(l);
              setMode(n ? "practice" : "study");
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
                fen={group ? l.moves[6].before : l.final}
              />
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <Label bold size={16}>
                {l.title}
              </Label>
              <Label size={13} color={muted}>
                {group ? "Выбери продолжение" : l.description}
              </Label>
              <View style={[s.row, { gap: 6 }]}>
                {group ? (
                  <Label size={12} color={lime}>
                    Варианты · {completed} из {four.length}
                  </Label>
                ) : (
                  <>
                    <Label size={12} color={l.level === 1 ? lime : "#ffca80"}>
                      {l.level === 1 ? "Лёгкий" : "Средний"}
                    </Label>
                    <Label color={muted} size={12}>
                      · {total(l, side)} ходов
                    </Label>
                    {!!n && (
                      <Label color={lime} size={12}>
                        ✓ {n}
                      </Label>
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
        EasyDebut · 0.2.0
      </Label>
    </ScrollView>
  );
}
function Training({
  line,
  side,
  mode,
  exit,
  reset,
  home,
  finish,
}: {
  line: Lesson;
  side: Side;
  mode: Mode;
  exit: () => void;
  reset: (m: Mode) => void;
  home: () => void;
  finish: () => void;
}) {
  const { width, height } = useWindowDimensions(),
    ins = useSafeAreaInsets();
  const [stats, dispatch] = React.useReducer(transition, initial);
  const { ply, errors, hints, clean, streak, reveal } = stats;
  const start = useRef(Date.now()),
    [secs, setSecs] = useState(0);
  const step = line.moves[ply],
    done = !step,
    mine = step?.color === side,
    study = mode === "study";
  const count = total(line, side),
    played = line.moves.slice(0, ply).filter((m) => m.color === side).length;
  const available = height - ins.top - ins.bottom;
  const size = Math.floor(
    Math.min(width - 24, 550, Math.max(260, available - 282)),
  );
  const show = mine
    ? study || reveal || streak >= 3
      ? 2
      : streak === 2
        ? 1
        : 0
    : 0;
  useEffect(() => {
    if (done) {
      finish();
      setSecs(Math.round((Date.now() - start.current) / 1000));
    }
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
  const [detail, detailSet] = useState(-1);
  const showReply = detail === ply && !!note?.reply;
  const isFour = four.includes(line);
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
              accessibilityLabel={isFour ? "К вариантам" : "К дебютам"}
              onPress={exit}
              style={s.icon}
            >
              <Icon name="back" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Label center size={16} bold>
                {line.title}
              </Label>
              <Label center size={13} color={muted}>
                {side === "w" ? "Белые" : "Чёрные"} ·{" "}
                {done
                  ? "Готово"
                  : "Ход " + Math.min(played + 1, count) + " из " + count}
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
          <View style={{ alignSelf: "center" }}>
            <Board
              key={size}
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
          <View
            style={[
              s.card,
              { minHeight: study ? 155 : 54, marginBottom: 0, gap: 7 },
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
                    Подсказка
                  </Label>
                </Pressable>
              )}
            </View>
            {note && mine && (
              <Label size={15}>{showReply ? note.reply : note.own}</Label>
            )}
          </View>
        </View>
      </ScrollView>
      {done && (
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
            <Label size={24} bold center>
              Дебют пройден!
            </Label>
            <Label center color={muted}>
              {line.title} · {secs} сек.
            </Label>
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
            <Pressable onPress={() => reset("practice")} style={s.primary}>
              <Label bold center color={bg}>
                {study ? "Попробовать без стрелок" : "Повторить"}
              </Label>
            </Pressable>
            {study && (
              <Pressable onPress={() => reset("study")}>
                <Label center color={lime}>
                  Повторить изучение
                </Label>
              </Pressable>
            )}
            {isFour && (
              <Pressable onPress={exit}>
                <Label center color={lime}>
                  Другой вариант
                </Label>
              </Pressable>
            )}
            <Pressable onPress={home}>
              <Label center>К списку дебютов</Label>
            </Pressable>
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
  primary: { padding: 15, backgroundColor: lime, borderRadius: 14 },
});
