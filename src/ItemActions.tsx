import React, { useState } from "react";
import {
  Modal,
  View,
  ScrollView,
  Pressable,
  Keyboard,
  Platform,
} from "react-native";
import {
  Item,
  entry,
  favoriteKey,
  resetItem,
  toggleFavorite,
} from "./collection";
import { Side } from "./lesson";
import { Progress } from "./progress";
import { Icon } from "./Art";
import { s, bg, panel, lime, muted, Label } from "./ui";

// On mobile web the synthetic click following a touch can hit the newly
// mounted dialog instead of the card. Only cancel the original touch end.
function consumeRelease() {
  if (Platform.OS !== "web") return;
  function clear() {
    document.removeEventListener("touchend", release, true);
    document.removeEventListener("touchstart", clear, true);
    document.removeEventListener("touchcancel", clear, true);
  }
  function release(e: TouchEvent) {
    if (e.cancelable) e.preventDefault();
    clear();
  }
  document.addEventListener("touchend", release, {
    capture: true,
    passive: false,
  });
  document.addEventListener("touchstart", clear, true);
  document.addEventListener("touchcancel", clear, true);
  return clear;
}
export function useItemActions(
  data: Progress,
  save: React.Dispatch<React.SetStateAction<Progress>>,
) {
  const [active, set] = useState<{
    item: Item;
    side: Side;
    confirm?: boolean;
  }>();
  const cleanup = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(() => () => cleanup.current?.(), []);
  const close = () => {
    cleanup.current?.();
    set(undefined);
  };
  const has = (item: Item) =>
    data.favorites?.includes(favoriteKey(item)) ?? false;
  const title = (item: Item) =>
    has(item) ? "Убрать из избранного" : "В избранное";
  function star(item: Item) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title(item) + " · " + entry(item).title}
        onPress={(e) => {
          e.stopPropagation();
          save((p) => toggleFavorite(p, item));
        }}
        style={{
          width: 36,
          minHeight: 44,
          alignItems: "center",
          justifyContent: "center",
        }}
        hitSlop={4}
      >
        <Icon
          name="star"
          filled={has(item)}
          color={has(item) ? lime : muted}
          size={20}
        />
      </Pressable>
    );
  }
  const menu = active && (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 18,
          backgroundColor: "#0009",
        }}
      >
        <Pressable
          accessibilityLabel="Закрыть меню"
          onPress={close}
          style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
        />
        <View
          style={{
            backgroundColor: panel,
            borderRadius: 22,
            width: "100%",
            maxWidth: 420,
            maxHeight: "94%",
          }}
        >
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
            <Label size={14} color={muted}>
              {active.item.kind} · {active.side === "w" ? "Белые" : "Чёрные"}
            </Label>
            <Label bold size={20}>
              {entry(active.item).title}
            </Label>
            {active.item.kind === "Вариант" && (
              <Label color={muted}>{active.item.group.title}</Label>
            )}
            {active.confirm ? (
              <Label>
                Сбросить прогресс{" "}
                {active.item.kind === "Дебют"
                  ? "всех вариантов этого дебюта"
                  : "этого варианта"}{" "}
                за {active.side === "w" ? "белых" : "чёрных"}? Галочки, повторы
                и трудные позиции исчезнут. Статистика, серия и избранное
                сохранятся.
              </Label>
            ) : (
              <Pressable
                style={s.primary}
                onPress={() => {
                  save((p) => toggleFavorite(p, active.item));
                  close();
                }}
              >
                <Label bold center color={bg}>
                  {title(active.item)}
                </Label>
              </Pressable>
            )}
            <Pressable
              style={[
                s.outline,
                {
                  borderColor: "#ee9383",
                  backgroundColor: active.confirm ? "#ffafa0" : "transparent",
                },
              ]}
              onPress={() => {
                if (!active.confirm) {
                  set({ ...active, confirm: true });
                  return;
                }
                save((p) => resetItem(p, active.item, active.side));
                close();
              }}
            >
              <Label bold center color={active.confirm ? bg : "#ffafa0"}>
                {active.confirm ? "Да, сбросить" : "Сбросить прогресс"}
              </Label>
            </Pressable>
            <Pressable style={{ padding: 8 }} onPress={close}>
              <Label center>Отмена</Label>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
  return {
    star,
    menu,
    show: (item: Item, side: Side) => {
      cleanup.current?.();
      cleanup.current = consumeRelease();
      Keyboard.dismiss();
      set({ item, side });
    },
  };
}
