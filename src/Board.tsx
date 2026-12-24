import { sound } from "./services";
import { pulse } from "./tactile";
import { Appearance } from "./theme";
import { cross, Cell } from "./feedback";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Animated,
  AppState,
  StyleSheet,
  Platform,
  GestureResponderEvent,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { Chess } from "chess.js";
import { at, indexOf, Side, Pos, Lesson, classify } from "./lesson";
import { Figure, Tile } from "./Art";
type Props = {
  lesson: Lesson;
  ply: number;
  side: Side;
  size: number;
  show: number;
  explainLast: boolean;
  playback?: boolean;
  enabled: boolean;
  match: (from: Pos, to: Pos) => Lesson | undefined;
  onResult: (a: "miss" | "correct" | "reply", line?: Lesson) => void;
};
const native = Platform.OS !== "web";
export function Board({
  lesson,
  ply,
  side,
  size,
  show,
  explainLast,
  playback = false,
  enabled,
  match,
  onResult,
}: Props) {
  const step = lesson.moves[ply],
    last = lesson.moves[ply - 1];
  const board = React.useMemo(
    () => new Chess(step?.before ?? lesson.final),
    [step, lesson],
  );
  const theme = React.useContext(Appearance);
  const unit = size / 8;
  function point(pos: Pos) {
    const i = indexOf(pos, side);
    return { x: (i % 8) * unit, y: Math.floor(i / 8) * unit };
  }
  const [selected, select] = useState<Pos>(),
    [wrong, flash] = useState<Pos>();
  type Motion = {
    from: Pos;
    rook?: Pos;
    shift: Animated.ValueXY;
    rookShift?: Animated.Value;
    animation?: Animated.CompositeAnimation;
    finish?: () => void;
  };
  const [moving, move] = useState<Motion>();
  // Only the live drag is driven by JS. Every landing starts with fresh native values.
  const [finger] = useState(() => new Animated.ValueXY());
  const offset = useRef({ x: 0, y: 0 });
  const busy = useRef(false),
    active = useRef(true);
  const gesture = useRef<{
    pos: Pos;
    source?: Pos;
    x: number;
    y: number;
    drag: boolean;
    cell: Cell;
  } | null>(null);
  const result = useRef(onResult);
  result.current = onResult;
  const clear = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      clearTimeout(clear.current);
      finger.stopAnimation();
    };
  }, []);
  useEffect(() => {
    if (!moving?.animation) return;
    const animation = moving.animation;
    let live = true;
    animation.start(() => {
      // A platform interruption must not leave the board locked. Cleanup
      // below suppresses callbacks after undo, resize, or leaving a lesson.
      if (live && active.current) moving.finish?.();
    });
    return () => {
      live = false;
      animation.stop();
    };
  }, [moving]);
  function play(from: Pos, to: Pos, drag = false) {
    const branch = !playback && step.color === side ? match(from, to) : lesson;
    const verdict = classify(board, branch?.moves[ply] ?? step, from, to);
    if (!playback && step.color === side && verdict !== "illegal")
      pulse(theme, verdict);
    const a = point(from),
      b = point(to),
      right = verdict === "correct";
    const castle =
      right &&
      board.get(from)?.type === "k" &&
      Math.abs(a.x - b.x) > unit * 1.5;
    busy.current = true;
    select(undefined);
    clearTimeout(clear.current);
    const shift = new Animated.ValueXY(drag ? offset.current : { x: 0, y: 0 });
    const rookShift = castle ? new Animated.Value(0) : undefined;
    const durationMs = (n: number) => Math.round((n * 100) / theme.speed);
    flash(verdict === "miss" ? to : undefined);
    const animate = (x: number, y: number, duration: number) =>
      Animated.timing(shift, {
        toValue: { x, y },
        duration: durationMs(duration),
        useNativeDriver: native,
      });
    const anim = right
      ? animate(b.x - a.x, b.y - a.y, drag ? 85 : 235)
      : drag
        ? animate(0, 0, 180)
        : Animated.sequence([
            animate(b.x - a.x, b.y - a.y, 130),
            animate(0, 0, 175),
          ]);
    const animation = rookShift
      ? Animated.parallel([
          anim,
          Animated.timing(rookShift, {
            toValue: a.x - b.x,
            duration: durationMs(drag ? 85 : 235),
            useNativeDriver: native,
          }),
        ])
      : anim;
    move({
      from,
      shift,
      rookShift,
      animation,
      rook: castle ? (("h" + from[1]) as Pos) : undefined,
      finish: () => {
        busy.current = false;
        move(undefined);
        if (verdict !== "illegal") {
          sound(
            theme,
            right
              ? castle
                ? "castle"
                : board.get(to)
                  ? "take"
                  : "place"
              : "miss",
          );
          result.current(
            right && (playback || step.color !== side) ? "reply" : verdict,
            branch,
          );
        }
        if (!right) clear.current = setTimeout(() => flash(undefined), 260);
      },
    });
  }
  useEffect(() => {
    if (!enabled || !step) return;
    if (playback) {
      const timer = setTimeout(() => play(step.from, step.to), 400);
      return () => clearTimeout(timer);
    }
    if (step.color !== side) play(step.from, step.to);
  }, [step, enabled, playback]);
  function square(x: number, y: number) {
    return x >= 0 && y >= 0 && x < size && y < size
      ? at(Math.floor(x / unit) + Math.floor(y / unit) * 8, side)
      : undefined;
  }
  const own = (s: Pos) => board.get(s)?.color === side;
  function begin(e: GestureResponderEvent) {
    const { locationX: x, locationY: y } = e.nativeEvent,
      pos = square(x, y);
    if (
      gesture.current ||
      !pos ||
      busy.current ||
      playback ||
      !enabled ||
      step?.color !== side
    )
      return;
    gesture.current = {
      pos,
      x,
      y,
      source: own(pos) ? pos : undefined,
      drag: false,
      cell: { col: Math.floor(x / unit), row: Math.floor(y / unit) },
    };
  }
  function slide(e: GestureResponderEvent) {
    const g = gesture.current;
    if (!g?.source) return;
    const dx = e.nativeEvent.locationX - g.x,
      dy = e.nativeEvent.locationY - g.y;
    if (!g.drag && Math.hypot(dx, dy) < 6) return;
    if (!g.drag) {
      select(g.source);
      move({ from: g.source, shift: finger });
      g.drag = true;
      pulse(theme, "pick");
    }
    const { cell, steps } = cross(
      g.cell,
      e.nativeEvent.locationX / unit,
      e.nativeEvent.locationY / unit,
    );
    if (steps) {
      g.cell = cell;
      pulse(theme, "cell", steps);
    }
    offset.current = { x: dx, y: dy };
    finger.setValue(offset.current);
  }
  function end(e: GestureResponderEvent, cancel = false) {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const pos = square(e.nativeEvent.locationX, e.nativeEvent.locationY);
    if (cancel || !pos) {
      move(undefined);
      select(undefined);
      return;
    }
    if (g.drag && g.source) {
      play(g.source, pos, true);
      return;
    }
    if (own(pos)) {
      if (selected !== pos) pulse(theme, "pick");
      select(selected === pos ? undefined : pos);
      return;
    }
    if (selected && legal.some((m) => m.to === pos)) play(selected, pos);
    else select(undefined);
  }
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" && gesture.current) {
        gesture.current = null;
        finger.stopAnimation();
        select(undefined);
        move(undefined);
      }
    });
    return () => sub.remove();
  }, [finger]);
  function box(s: Pos) {
    const { x, y } = point(s);
    return {
      position: "absolute" as const,
      left: x,
      top: y,
      width: unit,
      height: unit,
    };
  }
  const tint = (s: Pos, c: string) => (
    <View style={[box(s), { backgroundColor: c }]} />
  );
  const pieces = React.useMemo(() => board.board().flat(), [board]);
  const legal = React.useMemo(
    () => (selected ? board.moves({ square: selected, verbose: true }) : []),
    [board, selected],
  );
  function arrow(move: Lesson["moves"][number]) {
    const a = point(move.from),
      b = point(move.to),
      angle = Math.atan2(b.y - a.y, b.x - a.x),
      len = Math.hypot(b.x - a.x, b.y - a.y);
    const coords = (x: number, y: number) =>
      [
        a.x + unit / 2 + x * Math.cos(angle) - y * Math.sin(angle),
        a.y + unit / 2 + x * Math.sin(angle) + y * Math.cos(angle),
      ].join(" ");
    return (
      <View style={[StyleSheet.absoluteFill, { zIndex: 5 }]}>
        <Svg width={size} height={size}>
          <Path
            d={
              "M" + coords(unit * 0.21, 0) + " L" + coords(len - unit * 0.29, 0)
            }
            stroke="#ffb332"
            strokeWidth={unit * 0.13}
            strokeLinecap="round"
          />
          <Path
            d={
              "M" +
              coords(len, 0) +
              " L" +
              coords(len - unit * 0.4, unit * 0.24) +
              " L" +
              coords(len - unit * 0.4, -unit * 0.24) +
              "Z"
            }
            fill="#ffb332"
          />
        </Svg>
      </View>
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        overflow: "hidden",
        borderRadius: 12,
      }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Tile size={size} side={side} />
        {last && tint(last.from, "#d7e65266")}
        {last && tint(last.to, "#acd747ab")}
        {show >= 1 && !explainLast && step && tint(step.from, "#ffb634b0")}
        {selected && tint(selected, "#7fe89ad9")}
        {wrong && tint(wrong, "#fa4141d9")}
        {legal.map(({ to, captured }) => (
          <View
            key={to}
            style={[
              box(to),
              { alignItems: "center", justifyContent: "center" },
            ]}
          >
            <View
              style={
                captured
                  ? {
                      width: unit,
                      height: unit,
                      borderRadius: unit,
                      borderWidth: unit * 0.09,
                      borderColor: "#192b3460",
                    }
                  : {
                      width: unit * 0.27,
                      height: unit * 0.27,
                      borderRadius: unit,
                      backgroundColor: "#192b3460",
                    }
              }
            />
          </View>
        ))}
        {pieces.map((p) => {
          if (!p) return null;
          const drag = p.square === moving?.from,
            rook = p.square === moving?.rook;
          if (!drag && !rook)
            return (
              <StaticPiece
                key={p.square}
                square={p.square}
                side={side}
                size={unit}
                color={p.color}
                type={p.type}
              />
            );
          const transform = drag
            ? moving!.shift.getTranslateTransform()
            : [{ translateX: moving!.rookShift! }];
          return (
            <Animated.View
              key={
                p.square +
                (rook ? "-rook" : moving?.animation ? "-slide" : "-drag")
              }
              style={[box(p.square), { zIndex: drag ? 3 : 2, transform }]}
            >
              <Figure {...p} size={unit} />
            </Animated.View>
          );
        })}
        {show === 2 &&
          step &&
          !moving &&
          arrow(explainLast && last ? last : step)}
      </View>
      <View
        collapsable={false}
        style={[
          StyleSheet.absoluteFill,
          Platform.OS === "web" ? ({ touchAction: "none" } as any) : null,
        ]}
        onStartShouldSetResponder={() => true}
        onResponderGrant={begin}
        onResponderMove={slide}
        onResponderRelease={(e) => end(e)}
        onResponderTerminate={(e) => end(e, true)}
        onResponderTerminationRequest={() => false}
      />
    </View>
  );
}

const StaticPiece = React.memo(function StaticPiece({
  square,
  side,
  size,
  color,
  type,
}: import("chess.js").Piece & { square: Pos; side: Side; size: number }) {
  const index = indexOf(square, side);
  return (
    <View
      style={{
        position: "absolute",
        left: (index % 8) * size,
        top: Math.floor(index / 8) * size,
        zIndex: 1,
      }}
    >
      <Figure type={type} color={color} size={size} />
    </View>
  );
});
