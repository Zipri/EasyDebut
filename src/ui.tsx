import React from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Appearance, pigment, Theme } from "./theme";
import { Lesson, Side } from "./lesson";
import { Icon } from "./Art";
export const lime = "#bcf184",
  bg = "#101413",
  panel = "#1c2221",
  white = "#f5f7ef",
  muted = "#a3afaa";

export function Label({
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
export function Bar({
  options,
  value,
  choose,
}: {
  options: [string, React.ReactNode][];
  value: string;
  choose: (v: any) => void;
}) {
  const theme = React.useContext(Appearance);
  const { width, fontScale } = useWindowDimensions();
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
          ) : width / fontScale < 310 ? null : (
            <Icon
              name={id === "study" ? "book" : "target"}
              color={id === value ? lime : muted}
              size={18}
            />
          )}
          <View style={{ flexShrink: 1 }}>
            <Label center size={14} color={id === value ? white : muted} bold>
              {txt}
            </Label>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
export const total = (line: Lesson, side: Side) =>
  line.moves.filter((m) => m.color === side).length;
export type Settings = { theme: Theme; change: (v: Theme) => void };
export const s = StyleSheet.create({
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
    minHeight: 42,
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
