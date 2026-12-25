import { Notation } from "./Notation";
import { useItemActions } from "./ItemActions";
import { favoritesOf, Item } from "./collection";
import { reviewBatch } from "./review";
import { Finder, SearchButton } from "./Finder";
import { Hit, sideFor } from "./catalogSearch";
import { RememberedList } from "./RememberedList";
import { InstallBanner } from "./Pwa";
import { TrapHub, Challenge } from "./TrapHub";
import {
  Trap,
  Role,
  drawTrap,
  roleOf,
  trapFor,
  roleSide,
  known,
  puzzles,
} from "./traps";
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
} from "./review";

import { complete, checks, ordered, nextLine, clearProgress } from "./progress";
import { Statistics } from "./Statistics";
import { syncReminder } from "./services";
import { useToday, Week } from "./Activity";
import { History } from "./History";
import { localDate, activity } from "./days";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  AppState,
  ScrollView,
  BackHandler,
  Platform,
} from "react-native";
import { traps, catalog, groups, Lesson, Mode } from "./lesson";
import { Tile, Figure, Icon } from "./Art";
import { lime, bg, white, muted, Label, Bar, total, s, Settings } from "./ui";
import { SettingsScreen } from "./Settings";
import { Training } from "./Training";
import { useProfile } from "./useProfile";
import { Backups } from "./Backups";
import { current } from "./releases";
import { useUpdates } from "./useUpdates";
import { UpdateBanner, updateTab } from "./Updates";
export function Home({ theme, change }: Settings) {
  const [tab, go] = useState(-1),
    [statsOpen, openStats] = useState(false);
  const {
    side: preferred,
    setSide,
    data,
    save,
    error,
    ready,
    recovered,
    status,
    restore,
    reload,
    retrySave,
  } = useProfile(theme, change);
  const { days, counts } = data;
  const [blocked, setBlocked] = useState(false);
  const [selected, setSelected] = useState<Trap>();
  const [challenge, setChallenge] = useState<{ trap: Trap; random: boolean }>();
  const [route, setRoute] = useState<Route>();
  const today = useToday();
  const [variants, setVariants] = useState<Lesson>(),
    [look, showLook] = useState(false);

  const actions = useItemActions(data, save);
  const [notation, showNotation] = useState(false);
  const [batchSize, batch] = useState(3);
  const [finished, finish] = useState("");
  const positions = React.useRef(new Map<string, number>()).current;
  const [search, find] = useState<{
    query: string;
    favorites?: boolean;
    origin?: Lesson;
    hit?: Hit;
  }>();
  const side =
    variants && variants !== traps ? sideFor(variants, preferred) : preferred;
  function showSearch() {
    if (search?.hit) {
      returnToSearch();
      return;
    }
    positions.delete("find");
    find({ query: "", origin: variants });
  }
  function returnToSearch() {
    if (!search) return;
    open(undefined);
    setRoute(undefined);
    setSelected(undefined);
    setChallenge(undefined);
    setVariants(search.origin);
    find({ ...search, hit: undefined });
  }
  function leaveLine() {
    if (search?.hit?.kind === "Вариант") returnToSearch();
    else {
      open(undefined);
      setRoute(undefined);
    }
  }
  function leaveGroup() {
    if (search?.hit) returnToSearch();
    else setVariants(undefined);
  }
  const updates = useUpdates(
    ready,
    theme.autoUpdateCheck,
    look && tab === updateTab,
  );
  const [line, open] = useState<Lesson>();
  const [mode, setMode] = useState<Mode>("study"),
    [session, restart] = useState(0);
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
  }, [ready, error, theme.remind, theme.minute, data.history, today]);
  useEffect(() => {
    const back = () => {
      if (notation) {
        showNotation(false);
        return true;
      }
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
      if (search && !search.hit) {
        find(undefined);
        return true;
      }
      if (!line && search?.hit) {
        returnToSearch();
        return true;
      }
      if (!line && challenge) {
        setChallenge(undefined);
        return true;
      }
      if (!line && selected) {
        setSelected(undefined);
        return true;
      }
      if (!line && variants) {
        setVariants(undefined);
        return true;
      }
      if (!line) return false;
      leaveLine();
      return true;
    };
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [
    line,
    look,
    variants,
    tab,
    statsOpen,
    challenge,
    selected,
    search,
    notation,
  ]);
  if (status === "damaged")
    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <Label size={22} bold>
          Не удалось открыть данные
        </Label>
        <Label>
          Автосохранение остановлено, чтобы сохранить старые записи. Попробуй
          снова или выбери резервную копию.
        </Label>
        <Pressable style={s.primary} onPress={reload}>
          <Label center color={bg}>
            Попробовать снова
          </Label>
        </Pressable>
        <Backups restore={restore} />
      </ScrollView>
    );
  if (!ready) return null;
  if (notation)
    return <Notation side={side} exit={() => showNotation(false)} />;
  if (statsOpen)
    return <Statistics data={data} exit={() => openStats(false)} />;
  if (look)
    return (
      <SettingsScreen
        {...{ theme, change, side, blocked, tab, go, data, restore, updates }}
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
  const portion = reviewBatch(due, batchSize);
  const moveCount = portion.reduce((sum, t) => sum + total(t.line, t.side), 0);
  const movesLabel =
    moveCount % 100 >= 11 && moveCount % 100 <= 14
      ? "ходов"
      : moveCount % 10 === 1
        ? "ход"
        : moveCount % 10 >= 2 && moveCount % 10 <= 4
          ? "хода"
          : "ходов";
  const drill = route?.kind === "trouble";
  function launch(r: Route | undefined) {
    if (!r) return;
    setRoute(r);
    open(r.task.line);
    setMode("practice");
    restart((x) => x + 1);
  }
  function home() {
    find(undefined);
    setSelected(undefined);
    setChallenge(undefined);
    open(undefined);
    setVariants(undefined);
    setRoute(undefined);
  }
  function goToGroup() {
    if (line && trapFor(line)) {
      setVariants(traps);
      setSelected(undefined);
      setChallenge(undefined);
    } else if (route) {
      setVariants(route.task.opening);
      setSide(route.task.side);
    }
    open(undefined);
    setRoute(undefined);
  }
  function shuffle(previous?: Task) {
    launch(draw(options, !variants, previous));
  }
  const trapList =
    variants === traps
      ? ordered(
          puzzles.map((t) => t.attack),
          theme.variantsOrder,
        ).map((l) => trapFor(l)!)
      : puzzles;
  function startTrap(t: Trap, role: Role, m: Mode) {
    setVariants(traps);
    setRoute(undefined);
    setSelected(t);
    setChallenge(undefined);
    open(t[role]);
    setMode(m);
    restart((x) => x + 1);
  }
  function beginChallenge(t?: Trap) {
    setChallenge({ trap: t ?? drawTrap(challenge?.trap), random: !t });
    restart((x) => x + 1);
  }
  if (line) {
    const locked = route?.kind === "review" || drill;
    const player = route?.task.side ?? (trapFor(line) ? roleSide(line) : side);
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
              if (i >= route.queue.length) {
                if (!drill) finish(today);
                home();
              } else
                launch(
                  queueRoute(route.queue, drill ? "trouble" : "review", i),
                );
            } else shuffle({ ...route.task, line: played });
            return;
          }
          const trap = trapFor(played);
          if (trap) {
            const role = roleOf(trap, played),
              next = trapList[(trapList.indexOf(trap) + 1) % trapList.length];
            startTrap(
              next,
              role,
              modeFor(data, next[role], roleSide(next[role])),
            );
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
        exit={leaveLine}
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
  function chooseTrap(t: Trap) {
    if (known(data, t)) setSelected(t);
    else beginChallenge(t);
  }
  if (search && !search.hit)
    return (
      <Finder
        actions={actions}
        favorites={search.favorites ? favoritesOf(data) : undefined}
        query={search.query}
        change={(query) => {
          positions.delete("find");
          find({ ...search, query });
        }}
        exit={() => find(undefined)}
        side={preferred}
        positions={positions}
        pick={(hit) => {
          find({ ...search, hit });
          setRoute(undefined);
          if (hit.kind === "Ловушка") {
            setVariants(traps);
            chooseTrap(hit.trap);
            return;
          }
          setVariants(hit.group);
          if (hit.kind === "Вариант") {
            open(hit.line);
            setMode(modeFor(data, hit.line, sideFor(hit.line, preferred)));
            restart((x) => x + 1);
          }
        }}
      />
    );
  if (variants === traps) {
    function leave() {
      if (search?.hit) {
        returnToSearch();
        return;
      }
      setChallenge(undefined);
      setSelected(undefined);
    }
    if (challenge) {
      const { trap, random } = challenge;
      const seen = () =>
        save((p) =>
          known(p, trap)
            ? p
            : { ...p, seenTraps: [...(p.seenTraps ?? []), trap.id] },
        );
      return (
        <Challenge
          key={session}
          t={trap}
          start={startTrap}
          leave={leave}
          seen={seen}
          skip={() => {
            seen();
            setSelected(trap);
            setChallenge(undefined);
          }}
          again={() => restart((x) => x + 1)}
          next={random ? () => beginChallenge() : undefined}
        />
      );
    }
    return (
      <TrapHub
        positions={positions}
        search={showSearch}
        data={data}
        selected={selected}
        list={trapList}
        start={startTrap}
        choose={chooseTrap}
        challenge={beginChallenge}
        exit={selected || search?.hit ? leave : home}
        settings={() => showLook(true)}
      />
    );
  }
  return (
    <>
      {actions.menu}
      <RememberedList
        stickyHeaderIndices={variants ? undefined : [1]}
        positions={positions}
        page={(variants?.id ?? "home") + ":" + side}
        contentContainerStyle={{
          width: "100%",
          maxWidth: 620,
          alignSelf: "center",
          paddingHorizontal: 18,
          paddingTop: 21,
          paddingBottom: 24,
        }}
      >
        <View style={[s.row, { gap: 10, marginBottom: variants ? 24 : 8 }]}>
          {variants ? (
            <>
              <Pressable
                accessibilityLabel="К дебютам"
                onPress={leaveGroup}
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
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.1}
                style={{
                  flexShrink: 1,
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
          {variants && <SearchButton compact open={showSearch} />}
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
            {updates.release && (
              <View
                accessibilityLabel="Есть обновление"
                style={{
                  position: "absolute",
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  borderColor: bg,
                  borderWidth: 2,
                  top: -2,
                  right: -2,
                  backgroundColor: lime,
                }}
              />
            )}
          </Pressable>
        </View>
        {!variants && (
          <View
            style={[s.row, { backgroundColor: bg, paddingVertical: 8, gap: 6 }]}
          >
            <SearchButton open={showSearch} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Избранное"
              onPress={() => {
                positions.delete("find");
                find({ query: "", favorites: true });
              }}
              style={[s.icon, { height: 44, width: 44 }]}
            >
              <Icon
                name="star"
                color={lime}
                filled={!!data.favorites?.length}
              />
            </Pressable>
          </View>
        )}
        {!variants && (
          <InstallBanner
            open={() => {
              go(11);
              showLook(true);
            }}
          />
        )}
        {!variants && (
          <UpdateBanner
            updates={updates}
            open={() => {
              go(updateTab);
              showLook(true);
            }}
          />
        )}
        {variants ? (
          <History key={variants.id} id={variants.id} />
        ) : (
          <Pressable
            accessibilityLabel="Статистика занятий"
            accessibilityRole="button"
            onPress={() => openStats(true)}
          >
            <Week days={days} />
          </Pressable>
        )}
        {!variants && (
          <>
            {due.length > 0 && (
              <View style={[s.card, { backgroundColor: "#29352c", gap: 10 }]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => launch(queueRoute(portion, "review"))}
                  style={s.row}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <Label bold color={lime} size={16}>
                      {finished === today
                        ? "Ещё один подход"
                        : "Короткое повторение"}
                    </Label>
                    <Label color={white} size={13}>
                      {portion.length}{" "}
                      {portion.length === 1
                        ? "вариант"
                        : portion.length < 5
                          ? "варианта"
                          : "вариантов"}{" "}
                      · {moveCount} {movesLabel}
                    </Label>
                  </View>
                  <Label color={lime} bold>
                    Начать
                  </Label>
                  <Icon name="next" size={18} color={lime} />
                </Pressable>
                {due.length > 1 && (
                  <View style={s.row}>
                    <View style={{ flex: 1 }}>
                      <Label size={13} color={muted}>
                        Вариантов за раз
                      </Label>
                    </View>
                    {[
                      ...new Set([1, 3, 5].map((n) => Math.min(n, due.length))),
                    ].map((n) => (
                      <Pressable
                        accessibilityLabel={"За подход · " + n}
                        accessibilityRole="button"
                        accessibilityState={{ selected: n === portion.length }}
                        key={n}
                        onPress={() => batch(n === 1 ? 1 : n <= 3 ? 3 : 5)}
                        style={[
                          s.icon,
                          {
                            width: 40,
                            height: 35,
                            backgroundColor: n === portion.length ? lime : bg,
                          },
                        ]}
                      >
                        <Label bold color={n === portion.length ? bg : white}>
                          {n}
                        </Label>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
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
            {
              justifyContent: "space-between",
              marginTop: 24,
              marginBottom: 14,
            },
          ]}
        >
          <Label bold size={22}>
            {variants ? "Варианты" : "Дебюты"}
          </Label>
          <Label size={13} color={muted}>
            Пройдено {progress} из {list.length}
          </Label>
        </View>
        {recovered && (
          <Label color={lime}>
            Загружена предыдущая сохранённая копия. Проверь последние
            результаты.
          </Label>
        )}
        {error && (
          <Pressable onPress={retrySave}>
            <Label color="#ffa08c">
              Не удалось сохранить прогресс на устройстве. Нажми, чтобы
              повторить.
            </Label>
          </Pressable>
        )}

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
        {!variants && (
          <View style={[s.row, { alignItems: "stretch" }]}>
            <Pressable
              accessibilityRole="button"
              style={[s.card, { flex: 1, gap: 5 }]}
              onPress={() => setVariants(traps)}
            >
              <Icon name="target" color="#ffca80" />
              <View style={{ flex: 1, gap: 3 }}>
                <Label bold>Дебютные ловушки</Label>
                <Label color={muted} size={13}>
                  Поставить ловушку или распознать её
                </Label>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={[s.card, { flex: 1, gap: 5 }]}
              onPress={() => showNotation(true)}
            >
              <Icon name="notation" color={lime} />
              <Label bold>Нотация</Label>
              <Label color={muted} size={13}>
                Прочитай и сыграй пять ходов
              </Label>
            </Pressable>
          </View>
        )}
        {list.map((l) => {
          const group = !variants;
          const item: Item = variants
            ? { kind: "Вариант", group: variants, line: l }
            : { kind: "Дебют", group: l };
          const n = checks(data, l.id + side);
          return (
            <Pressable
              key={l.id}
              onLongPress={() => actions.show(item, side)}
              accessibilityHint="Удерживай для избранного или сброса прогресса"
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
              {actions.star(item)}
            </Pressable>
          );
        })}
        <Label center size={12} color={muted}>
          EasyDebut · {current}
        </Label>
      </RememberedList>
    </>
  );
}
