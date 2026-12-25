import React, { useState } from "react";
import { ScrollView, View, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BoardFrame } from "./BoardFrame";
import { Board } from "./Board";
import { Icon } from "./Art";
import { Side } from "./lesson";
import { exercises, notation } from "./notationTasks";
import { Label, s, muted, bg, lime } from "./ui";

export function Notation({ side, exit }: { side: Side; exit: () => void }) {
  const [tasks, setTasks] = useState(() => exercises(side));
  const [i, setIndex] = useState(0),
    [correct, solve] = useState(false),
    [hint, show] = useState(false),
    [miss, fail] = useState(false);
  const [score, add] = useState(0);
  const { width, height } = useWindowDimensions(),
    ins = useSafeAreaInsets();
  const size = Math.floor(
    Math.min(
      460,
      width - ins.left - ins.right - 48,
      Math.max(220, height - ins.top - ins.bottom - 350),
    ),
  );
  const line = tasks[i],
    step = line.moves[0],
    { ru, description } = notation(step);
  const last = i === tasks.length - 1;
  function next() {
    if (last) {
      setTasks(exercises(side));
      add(0);
      setIndex(0);
    } else setIndex(i + 1);
    solve(false);
    show(false);
    fail(false);
  }
  return (
    <ScrollView
      contentContainerStyle={{
        width: "100%",
        maxWidth: 550,
        alignSelf: "center",
        padding: 15,
        gap: 12,
      }}
    >
      <View style={s.row}>
        <Pressable accessibilityLabel="К дебютам" style={s.icon} onPress={exit}>
          <Icon name="back" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Label bold size={19}>
            Нотация
          </Label>
          <Label color={muted} size={13}>
            {side === "w" ? "Белые" : "Чёрные"} · {i + 1} из {tasks.length}
          </Label>
        </View>
        <Label size={14} color={lime}>
          {score} без помощи
        </Label>
      </View>
      <View style={[s.row, { justifyContent: "center" }]}>
        <Label color={muted}>{correct ? "Верно!" : "Сыграй"}</Label>
        <Label bold color={lime} size={28}>
          {ru}
        </Label>
        {ru !== step.san && (
          <Label color={muted} size={15}>
            ({step.san})
          </Label>
        )}
      </View>
      <BoardFrame
        size={size}
        side={side}
        gutter={16}
        fen={correct ? step.after : step.before}
      >
        <Board
          key={i + "-" + size + "-" + line.id}
          lesson={line}
          side={side}
          ply={correct ? 1 : 0}
          size={size}
          show={hint ? 2 : 0}
          enabled={!correct}
          explainLast={false}
          match={() => line}
          onResult={(result) => {
            if (result === "correct") {
              if (!miss && !hint) add((v) => v + 1);
              solve(true);
            } else fail(true);
          }}
        />
      </BoardFrame>
      <View style={[s.card, { gap: 10 }]}>
        {miss && !correct && (
          <Label color="#ffac94">Другой ход. Попробуй ещё раз.</Label>
        )}
        {hint || correct ? (
          <Label bold>{description}</Label>
        ) : (
          <Label color={muted} size={14}>
            Без заглавной буквы ходит пешка. К — конь, С — слон, Л — ладья, Ф —
            ферзь, Кр — король. Знак x означает взятие, + шах, # мат. O-O —
            короткая рокировка. В скобках — английская запись.
          </Label>
        )}
        {correct ? (
          <>
            {last && (
              <Label color={lime}>
                Готово! С первого раза без подсказок · {score} из {tasks.length}
              </Label>
            )}
            <Pressable style={s.primary} onPress={next}>
              <Label center bold color={bg}>
                {last ? "Ещё пять ходов" : "Следующий ход"}
              </Label>
            </Pressable>
            {last && (
              <Pressable onPress={exit} style={s.outline}>
                <Label center>Завершить</Label>
              </Pressable>
            )}
          </>
        ) : (
          !hint && (
            <Pressable style={s.outline} onPress={() => show(true)}>
              <Label center color={lime}>
                Разобрать ход
              </Label>
            </Pressable>
          )
        )}
      </View>
    </ScrollView>
  );
}
