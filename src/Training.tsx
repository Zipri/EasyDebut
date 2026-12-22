import { Route } from "./review";
import { Attempt } from "./progress";
import { sound } from "./services";
import { matchLine, hint } from "./practice";
import { localDate } from "./days";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Appearance } from "./theme";
import { notes, Lesson, Side, Mode, initial, transition } from "./lesson";
import { Board } from "./Board";
import { Icon } from "./Art";
import { lime, bg, muted, Label, Bar, total, s } from "./ui";
import { Result } from "./Result";
export function Training({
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
  const space = width - ins.left - ins.right - 24;
  const landscape = space >= 540 && space > available;
  const size = landscape
    ? Math.floor(Math.min(available - 20 - gutter, space - 300 - gutter, 550))
    : Math.floor(
        Math.min(
          space - gutter,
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
  const chessBoard = (
    <View
      key="chess"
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
              allowFontScaling={false}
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
              allowFontScaling={false}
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
  );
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
        <View
          style={{
            width: Math.min(space, landscape ? size + gutter + 480 : 550),
            gap: 12,
            flexDirection: landscape ? "row" : "column",
            alignItems: landscape ? "center" : "stretch",
          }}
        >
          {landscape && chessBoard}
          <View style={{ gap: 12, flex: landscape ? 1 : undefined }}>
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
            {!landscape && chessBoard}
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
                <View
                  style={[
                    s.row,
                    { flexWrap: "wrap", justifyContent: "space-between" },
                  ]}
                >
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
        </View>
      </ScrollView>
      {done && !hidden && (
        <Result
          {...{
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
          }}
        />
      )}
    </View>
  );
}
