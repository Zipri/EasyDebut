import React from "react";
import { View, Text } from "react-native";
import { material } from "./material";
import { Figure } from "./Art";
import { Side } from "./lesson";
import { muted, lime } from "./ui";
const names = { p: "пешка", r: "ладья", b: "слон", n: "конь", q: "ферзь" };
export function Captured({
  mode,
  side,
  own,
  score,
  width,
}: {
  mode: number;
  side: Side;
  own: boolean;
  score: ReturnType<typeof material>[Side];
  width: number;
}) {
  const title = own ? "Ты взял" : "Соперник взял",
    color = side === "w" ? "b" : "w";
  const { pieces, lead } = score;
  const margin = Math.min(
    0,
    (width - 140 - 21 * pieces.length) / Math.max(1, pieces.length - 1),
  );
  const points = mode === 2 && lead ? "+" + lead : "";
  return (
    <View
      accessible
      accessibilityLabel={
        title +
        " · " +
        (pieces.map((k) => names[k]).join(", ") || "нет взятий") +
        " " +
        points
      }
      style={{
        height: 25,
        width,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
      }}
    >
      <Text maxFontSizeMultiplier={1.1} style={{ color: muted, fontSize: 12 }}>
        {title}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {pieces.length ? (
          pieces.map((kind, i) => (
            <View
              key={i}
              style={{
                marginLeft: i ? margin : 0,
                backgroundColor: color === "b" ? "#a3afaa" : "#3a4641",
                width: 21,
                height: 21,
                borderRadius: 6,
              }}
            >
              <Figure type={kind} color={color} size={21} />
            </View>
          ))
        ) : (
          <Text style={{ color: muted }}>—</Text>
        )}
      </View>
      {!!points && (
        <Text
          maxFontSizeMultiplier={1.1}
          style={{ color: lime, fontSize: 14, fontWeight: "700" }}
        >
          {points}
        </Text>
      )}
    </View>
  );
}
