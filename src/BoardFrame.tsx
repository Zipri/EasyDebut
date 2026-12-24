import React from "react";
import { Captured } from "./Captured";
import { material } from "./material";
import { Appearance } from "./theme";
import { Text, View } from "react-native";
import { Side } from "./lesson";
import { muted } from "./ui";
export function BoardFrame({
  size,
  gutter,
  side,
  fen,
  children,
}: {
  size: number;
  gutter: number;
  side: Side;
  fen: string;
  children: React.ReactNode;
}) {
  const mode = React.useContext(Appearance).captures,
    other = side === "w" ? "b" : "w";
  const taken = React.useMemo(() => (mode ? material(fen) : null), [mode, fen]);
  return (
    <View style={{ alignSelf: "center", gap: 3 }}>
      {taken && (
        <Captured
          mode={mode}
          side={other}
          own={false}
          width={size + gutter}
          score={taken[other]}
        />
      )}
      <View
        style={{
          alignSelf: "center",
          paddingLeft: gutter,
          paddingBottom: gutter,
        }}
      >
        {gutter > 0 &&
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
        {children}
      </View>
      {taken && (
        <Captured
          mode={mode}
          side={side}
          own
          width={size + gutter}
          score={taken[side]}
        />
      )}
    </View>
  );
}
