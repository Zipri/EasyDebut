import { SearchButton } from "./Finder";
import { Positions, RememberedList } from "./RememberedList";
import React, { useState, useContext, useRef, useMemo } from "react";
import { ScrollView, View, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Appearance } from "./theme";
import { Label, s, bg, lime, muted, white } from "./ui";
import { Icon, Tile } from "./Art";
import { Progress, checks } from "./progress";
import { Lesson, Mode } from "./lesson";
import { BoardFrame } from "./BoardFrame";
import { Board } from "./Board";
import {
  Trap,
  Decision,
  roleSide,
  roleName,
  Role,
  position,
  decide,
} from "./traps";

const color = (l: Lesson) => (l.sides === "w" ? "Белые" : "Чёрные");
function Action({
  name,
  run,
  outline = false,
}: {
  name: string;
  run: () => void;
  outline?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={run}
      style={[outline ? s.outline : s.primary, { flexGrow: 1, flexBasis: 0 }]}
    >
      <Label bold center color={outline ? lime : bg} size={14}>
        {name}
      </Label>
    </Pressable>
  );
}
function Back({ exit, label }: { exit: () => void; label: string }) {
  return (
    <Pressable onPress={exit} accessibilityLabel={label} style={s.icon}>
      <Icon name="back" />
    </Pressable>
  );
}
function Badge({
  data,
  t,
  role,
  full = false,
}: {
  data: Progress;
  t: Trap;
  role: Role;
  full?: boolean;
}) {
  const line = t[role],
    n = checks(data, line.id + line.sides);
  return (
    <View style={[s.row, { gap: 4 }]}>
      <Label
        color={full ? white : n ? lime : muted}
        size={full ? 17 : 13}
        bold={full}
      >
        {roleName[role]}
        {full ? " · " + color(line) : ""}
      </Label>
      {!!n && (
        <View
          accessible
          accessibilityLabel={
            roleName[role] + (n === 2 ? " изучена и отработана" : " изучена")
          }
        >
          <Icon name={n === 2 ? "double" : "check"} size={20} color={lime} />
        </View>
      )}
    </View>
  );
}
type Start = (t: Trap, role: Role, mode: Mode) => void;
export function TrapHub({
  positions,
  search,
  list,
  selected,
  data,
  exit,
  settings,
  choose,
  challenge,
  start,
}: {
  positions: Positions;
  search: () => void;
  list: Trap[];
  selected?: Trap;
  data: Progress;
  exit: () => void;
  settings: () => void;
  choose: (t: Trap) => void;
  challenge: (t?: Trap) => void;
  start: Start;
}) {
  return (
    <RememberedList
      positions={positions}
      page={selected?.id || "traps"}
      contentContainerStyle={{
        padding: 18,
        maxWidth: 620,
        width: "100%",
        alignSelf: "center",
      }}
    >
      <View style={[s.row, { marginBottom: 20 }]}>
        <Back label={selected ? "К ловушкам" : "К дебютам"} exit={exit} />
        <View style={{ flex: 1 }}>
          <Label size={19} bold>
            {selected?.attack.title ?? "Дебютные ловушки"}
          </Label>
        </View>
        {!selected && <SearchButton compact open={search} />}
        <Pressable
          onPress={settings}
          accessibilityLabel="Настройки"
          style={s.icon}
        >
          <Icon name="settings" color={lime} />
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => challenge(selected)}
        style={[s.card, s.row, { backgroundColor: "#29352c" }]}
      >
        <Icon name={selected ? "target" : "shuffle"} color={lime} />
        <View style={{ flex: 1, gap: 4 }}>
          <Label bold color={lime} size={16}>
            {selected ? "Не попадись" : "Случайная ловушка"}
          </Label>
          <Label size={13}>
            {selected
              ? "Найди защиту без подсказок"
              : "Найди защиту, не зная названия"}
          </Label>
        </View>
        <Icon name="next" size={18} color={lime} />
      </Pressable>
      {selected ? (
        <>
          {(["attack", "defense"] as const).map((role) => (
            <View key={role} style={s.card}>
              <Badge t={selected} role={role} data={data} full />
              <Label color={muted} size={14}>
                {role === "attack"
                  ? "Как поставить ловушку и воспользоваться ошибкой"
                  : "Как вовремя заметить угрозу и уйти от неё"}
              </Label>
              <View style={s.row}>
                <Action
                  name="Изучить"
                  run={() => start(selected, role, "study")}
                />
                <Action
                  outline
                  name="Тренировать"
                  run={() => start(selected, role, "practice")}
                />
              </View>
            </View>
          ))}
        </>
      ) : (
        <>
          <View style={[s.row, { marginVertical: 12 }]}>
            <Label bold size={21}>
              Ловушки
            </Label>
            <Label color={muted}>{list.length}</Label>
          </View>
          {list.map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              onPress={() => choose(t)}
              style={[s.card, s.row]}
            >
              <View style={{ borderRadius: 7, overflow: "hidden" }}>
                <Tile
                  size={66}
                  side={roleSide(t.defense)}
                  fen={t.attack.moves[t.ply].before}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Label bold size={16}>
                  {t.attack.title}
                </Label>
                <Label color={muted} size={13}>
                  {t.teaser}
                </Label>
                <Label
                  color={t.attack.level === 1 ? lime : "#ffca80"}
                  size={12}
                >
                  {["Лёгкая", "Средняя", "Сложная"][t.attack.level - 1]} ·{" "}
                  {color(t.attack)} атакуют
                </Label>
                <View style={[s.row, { flexWrap: "wrap", rowGap: 2 }]}>
                  <Badge t={t} role="attack" data={data} />
                  <Badge t={t} role="defense" data={data} />
                </View>
              </View>
              <Icon name="next" size={16} color={muted} />
            </Pressable>
          ))}
        </>
      )}
    </RememberedList>
  );
}

export function Challenge({
  t,
  leave,
  skip,
  again,
  start,
  next,
  seen,
}: {
  t: Trap;
  leave: () => void;
  skip: () => void;
  again: () => void;
  start: Start;
  next?: () => void;
  seen: () => void;
}) {
  const { width, height } = useWindowDimensions(),
    ins = useSafeAreaInsets(),
    theme = useContext(Appearance);
  const gutter = theme.coordinates ? 16 : 0,
    space = width - ins.left - ins.right - 24,
    available = height - ins.top - ins.bottom;
  const strips = theme.captures ? 56 : 0;
  const wide = space >= 600 && space > available;
  const size = Math.floor(
    Math.min(
      510,
      wide
        ? Math.min(space - 302, available - 30 - strips)
        : Math.min(space, Math.max(230, available - 320 - strips)),
    ) - gutter,
  );
  const side = roleSide(t.defense);
  const [second, setSecond] = useState(false),
    [neutral, setNeutral] = useState(false),
    [hidden, hide] = useState(false);
  const [answer, setAnswer] = useState<Decision>(),
    [ply, advance] = useState(0);
  const draft = useRef<Decision | undefined>(undefined);
  const initial = useMemo(() => position(t, second), [t, second]);
  const lesson = answer?.line ?? initial,
    done = !!answer && ply === lesson.moves.length;
  const success = answer?.outcome === "safe";
  function landed() {
    const decision = answer ?? draft.current;
    if (!decision) return;
    if (!answer) seen();
    if (decision.outcome === "unknown") {
      setNeutral(true);
      return;
    }
    setNeutral(false);
    if (
      decision.outcome === "continue" &&
      ply + 1 === decision.line.moves.length
    ) {
      setSecond(true);
      setAnswer(undefined);
      advance(0);
      return;
    }
    setAnswer(decision);
    advance(ply + 1);
  }
  const chess = (
    <BoardFrame
      fen={lesson.moves[ply]?.before ?? lesson.final}
      {...{ size, side, gutter }}
    >
      <Board
        key={size}
        size={size}
        lesson={lesson}
        side={side}
        ply={ply}
        enabled={!done}
        playback={!!answer}
        show={0}
        explainLast={false}
        match={(from, to) => {
          draft.current = decide(t, second, from, to);
          return draft.current?.line;
        }}
        onResult={landed}
      />
    </BoardFrame>
  );
  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        paddingVertical: 10,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: Math.min(space, wide ? size + gutter + 480 : 540),
          gap: 12,
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "center" : "stretch",
        }}
      >
        {wide && chess}
        <View style={{ gap: 12, flex: wide ? 1 : undefined }}>
          <View style={s.row}>
            <Back label="К ловушкам" exit={leave} />
            <View style={{ flex: 1 }}>
              <Label bold size={20}>
                Не попадись
              </Label>
              <Label color={muted} size={14}>
                {side === "w" ? "Ты играешь за белых" : "Ты играешь за чёрных"}
              </Label>
            </View>
          </View>
          {!wide && chess}
          {done ? (
            hidden ? (
              <Pressable style={s.outline} onPress={() => hide(false)}>
                <Label center color={lime}>
                  Показать результат
                </Label>
              </Pressable>
            ) : (
              <View style={{ gap: 10 }}>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Label bold size={18} color={success ? lime : "#ffab89"}>
                      {success ? "Ловушка обезврежена!" : "Ловушка сработала!"}
                    </Label>
                  </View>
                  <Pressable hitSlop={8} onPress={() => hide(true)}>
                    <Label color={lime} size={14}>
                      Скрыть
                    </Label>
                  </Pressable>
                </View>
                <Label bold>{t.attack.title}</Label>
                <Label size={14}>{success ? t.win : t.loss}</Label>
                <View style={s.row}>
                  <Action
                    name="Изучить атаку"
                    run={() => start(t, "attack", "study")}
                  />
                  <Action
                    name="Изучить защиту"
                    run={() => start(t, "defense", "study")}
                  />
                </View>
                <View style={s.row}>
                  <Action outline name="Ещё раз" run={again} />
                  {next && <Action outline name="Далее" run={next} />}
                  <Action outline name="Ловушки" run={leave} />
                </View>
              </View>
            )
          ) : (
            <>
              <Label center color={neutral ? "#ffca80" : white}>
                {neutral
                  ? "Этого хода нет в разборе. Попробуй другую защиту."
                  : answer
                    ? answer.outcome === "continue"
                      ? "Соперник отвечает…"
                      : "Возможное продолжение"
                    : second
                      ? "Угроза вернулась. Как защититься теперь?"
                      : "Ход за тобой. Как избежать ловушки?"}
              </Label>
              <Pressable style={s.outline} onPress={skip}>
                <Label bold center color={lime}>
                  Перейти к изучению
                </Label>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
