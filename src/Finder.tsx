import { favoriteKey, Item } from "./collection";
import type { useItemActions } from "./ItemActions";
import React, { useRef } from "react";
import { Keyboard, TextInput, View, Pressable } from "react-native";
import { Label, lime, s, muted, white, panel } from "./ui";
import { Icon } from "./Art";
import { findLessons, Hit, sideFor } from "./catalogSearch";
import { Side } from "./lesson";
import { Positions, RememberedList } from "./RememberedList";

const placeholder = "Дебюты, варианты и ловушки";
export function SearchButton({
  open,
  compact = false,
}: {
  open: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      onPress={open}
      accessibilityLabel="Поиск"
      accessibilityRole="button"
      style={
        compact
          ? s.icon
          : [
              s.row,
              {
                flex: 1,
                backgroundColor: panel,
                borderRadius: 14,
                paddingHorizontal: 14,
                minHeight: 44,
              },
            ]
      }
    >
      <Icon name="search" color={compact ? white : muted} size={20} />
      {!compact && (
        <View style={{ flex: 1 }}>
          <Label color={muted} size={14}>
            {placeholder}
          </Label>
        </View>
      )}
    </Pressable>
  );
}
export function Finder({
  favorites,
  actions,
  query,
  change,
  exit,
  pick,
  side,
  positions,
}: {
  favorites?: Item[];
  actions: ReturnType<typeof useItemActions>;
  query: string;
  change: (v: string) => void;
  exit: () => void;
  pick: (h: Hit) => void;
  side: Side;
  positions: Positions;
}) {
  const ref = useRef<TextInput>(null);
  const results: Hit[] =
    favorites && !query.trim()
      ? favorites
      : findLessons(query).filter(
          (h) =>
            !favorites ||
            (h.kind !== "Ловушка" &&
              favorites.some((f) => favoriteKey(f) === favoriteKey(h))),
        );
  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        maxWidth: 620,
        alignSelf: "center",
        paddingHorizontal: 15,
        paddingTop: 14,
        gap: 12,
      }}
    >
      <View style={s.row}>
        <Pressable
          accessibilityLabel="Закрыть поиск"
          style={s.icon}
          onPress={exit}
        >
          <Icon name="back" />
        </Pressable>
        <View
          style={[
            s.row,
            {
              flex: 1,
              backgroundColor: panel,
              borderRadius: 14,
              paddingHorizontal: 12,
              minHeight: 46,
            },
          ]}
        >
          <Icon name="search" size={18} color={lime} />
          <TextInput
            ref={ref}
            autoFocus={!query && !favorites}
            value={query}
            autoCorrect={false}
            autoCapitalize="none"
            maxLength={100}
            onChangeText={change}
            returnKeyType="search"
            placeholder={favorites ? "Поиск в избранном" : "Найти в EasyDebut"}
            accessibilityLabel="Поисковый запрос"
            placeholderTextColor={muted}
            selectionColor={lime}
            style={{ flex: 1, color: white, fontSize: 16, paddingVertical: 9 }}
          />
          {!!query && (
            <Pressable
              accessibilityLabel="Очистить поиск"
              onPress={() => {
                change("");
                ref.current?.focus();
              }}
              hitSlop={9}
            >
              <Icon name="close" size={18} />
            </Pressable>
          )}
        </View>
      </View>
      {actions.menu}
      {favorites && (
        <Label bold size={21}>
          Избранное
        </Label>
      )}
      <RememberedList
        page="find"
        positions={positions}
        key={query}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 30, gap: 5 }}
      >
        {favorites && !results.length && (
          <Label color={muted}>
            {query.trim()
              ? "Ничего не найдено"
              : "Нажми на звезду у дебюта или варианта, чтобы сохранить его здесь. Избранное общее для обоих цветов."}
          </Label>
        )}
        {!favorites && (!query.trim() || !results.length) && (
          <>
            <Label bold size={18}>
              {query.trim() ? "Ничего не найдено" : placeholder}
            </Label>
            <Label color={muted} size={14}>
              Введи название или первые ходы. Поиск работает за оба цвета.
            </Label>
            <View style={[s.row, { flexWrap: "wrap", paddingTop: 10 }]}>
              {["Лондон", "Гамбит", "Детский мат", "d4 Nf6", "e4 e5"].map(
                (v) => (
                  <Pressable
                    key={v}
                    onPress={() => change(v)}
                    style={{
                      backgroundColor: panel,
                      borderRadius: 14,
                      padding: 12,
                    }}
                  >
                    <Label color={lime}>{v}</Label>
                  </Pressable>
                ),
              )}
            </View>
          </>
        )}
        {!!results.length && (
          <Label color={muted} size={14}>
            Найдено · {results.length}
          </Label>
        )}
        {results.map((hit) => {
          const item =
            hit.kind === "Ловушка"
              ? hit.trap.attack
              : hit.kind === "Дебют"
                ? hit.group
                : hit.line;
          const title = hit.kind === "Вариант" ? hit.group.title : undefined;
          const color = sideFor(item, side);
          return (
            <Pressable
              key={hit.kind + item.id}
              onLongPress={
                hit.kind === "Ловушка"
                  ? undefined
                  : () => actions.show(hit, color)
              }
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                pick(hit);
              }}
              style={[s.card, s.row, { marginBottom: 3 }]}
            >
              <Icon
                name={
                  hit.kind === "Ловушка"
                    ? "target"
                    : hit.kind === "Вариант"
                      ? "board"
                      : "book"
                }
                size={20}
                color={hit.kind === "Ловушка" ? "#ffca80" : lime}
              />
              <View style={{ flex: 1, gap: 3 }}>
                <Label size={12} color={muted}>
                  {hit.kind}
                  {hit.kind === "Ловушка"
                    ? " · Атака и защита"
                    : color === "w"
                      ? " · Белые"
                      : " · Чёрные"}
                </Label>
                <Label bold size={16}>
                  {item.title}
                </Label>
                {title && (
                  <Label color={muted} size={13}>
                    {title}
                  </Label>
                )}
              </View>
              {hit.kind === "Ловушка" ? (
                <Icon name="next" size={16} color={muted} />
              ) : (
                actions.star(hit)
              )}
            </Pressable>
          );
        })}
      </RememberedList>
    </View>
  );
}
