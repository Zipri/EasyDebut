import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ImageSourcePropType,
} from "react-native";
import data from "./history.json";
import { groups } from "./lesson";
import { Tile, Icon } from "./Art";
const images: Record<string, ImageSourcePropType> = {
  four: require("./history/four.webp"),
  italian: require("./history/italian.webp"),
  evans: require("./history/evans.webp"),
  edin: require("./history/edin.webp"),
  london: require("./history/london.webp"),
  spanish: require("./history/spanish.webp"),
  queen: require("./history/queen.webp"),
  declined: require("./history/declined.webp"),
  caro: require("./history/caro.webp"),
  scandi: require("./history/scandi.webp"),
  paris: require("./history/paris.webp"),
  winawer: require("./history/winawer.webp"),
};
const records: Record<string, typeof data.four> = data;
const bonus: Record<string, string> = {
  italian: "italian-evans",
  french: "french-winawer",
};
export function History({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [second, switchTo] = useState(false);
  const entry = records[second ? bonus[id] : id];
  if (!entry) return null;
  const fen = entry.pic === "board" ? groups[id][0].moves[4].before : undefined;
  const picture = images[entry.pic];
  const source = typeof picture === "string" ? { uri: picture } : picture;
  const aspect: Record<string, number> = {
    four: 328 / 441,
    italian: 281 / 460,
    evans: 344 / 460,
    edin: 560 / 409,
    london: 560 / 361,
    spanish: 560 / 321,
    queen: 335 / 460,
    declined: 560 / 302,
    caro: 333 / 460,
    scandi: 332 / 460,
    paris: 346 / 460,
    winawer: 353 / 460,
  };
  const ratio = aspect[entry.pic] ?? 1;
  return (
    <View style={s.card}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="История дебюта"
        style={s.row}
      >
        <View style={s.clip}>
          {fen ? (
            <Tile size={48} side="w" fen={fen} />
          ) : (
            <Image
              source={source}
              resizeMode="cover"
              style={{ width: 48, height: 52, borderRadius: 9 }}
            />
          )}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: "#bcf184", fontSize: 12, fontWeight: "600" }}>
            История дебюта
          </Text>
          <Text style={s.title}>{entry.title}</Text>
        </View>
        <View style={{ transform: [{ rotate: open ? "-90deg" : "90deg" }] }}>
          <Icon name="next" size={18} color="#a3afaa" />
        </View>
      </Pressable>
      {open && (
        <View style={{ gap: 10, paddingHorizontal: 15, paddingBottom: 15 }}>
          {fen ? (
            <View style={[s.clip, { alignSelf: "center" }]}>
              <Tile size={180} side="w" fen={fen} />
            </View>
          ) : (
            <View
              style={[
                s.clip,
                {
                  alignSelf: "center",
                  width: "100%",
                  maxWidth: Math.round(ratio * (ratio > 1 ? 170 : 192)),
                  aspectRatio: ratio,
                },
              ]}
            >
              <Image
                source={source}
                accessibilityLabel={entry.caption}
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: 8,
                }}
                resizeMode="cover"
              />
            </View>
          )}
          <Text style={{ fontSize: 12, color: "#a3afaa", textAlign: "center" }}>
            {entry.caption}
          </Text>
          <Text style={{ fontSize: 14, color: "#ffca80", fontWeight: "600" }}>
            {entry.period}
          </Text>
          <Text style={{ fontSize: 15, color: "#f5f7ef", lineHeight: 22 }}>
            {entry.text}
          </Text>
          {bonus[id] && (
            <Pressable
              accessibilityRole="button"
              onPress={() => switchTo(!second)}
              style={{ paddingVertical: 10 }}
            >
              <Text style={{ fontSize: 14, color: "#bcf184" }}>
                {second
                  ? "← К истории дебюта"
                  : id === "italian"
                    ? "Ещё о гамбите Эванса →"
                    : "Ещё о варианте Винавера →"}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  clip: { overflow: "hidden", borderRadius: 10 },
  card: { backgroundColor: "#1c2221", borderRadius: 16, marginBottom: 15 },
  row: { padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 16, color: "#f5f7ef", fontWeight: "600" },
});
