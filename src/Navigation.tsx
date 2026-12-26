import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, Figure } from "./Art";
import { s, bg, panel, lime, muted, white, Label } from "./ui";
import { SearchButton } from "./Finder";
import { current } from "./releases";
import { InstallBanner, useWebUpdate } from "./Pwa";
import { UpdateBanner, updateTab } from "./Updates";
import type { Updates } from "./useUpdates";

const destinations = [
  ["home", "Дебюты", "book"],
  ["favorites", "Избранное", "bookmark"],
  ["review", "Повторение", "reset"],
  ["trouble", "Трудные позиции", "target"],
  ["random", "Случайный дебют", "shuffle"],
  ["traps", "Дебютные ловушки", "knight"],
  ["notation", "Нотация", "notation"],
  ["stats", "Статистика", "stats"],
  ["settings", "Настройки", "settings"],
] as const;
export type Destination = (typeof destinations)[number][0] | "search";

function useSwipe(open: boolean, action: () => void) {
  const latest = useRef(action),
    edge = useRef(false);
  latest.current = action;
  return useMemo(
    () =>
      PanResponder.create({
        // PanResponder sets x0 on grant, after the finger may have left the edge.
        onStartShouldSetPanResponderCapture: (e) => {
          edge.current = e.nativeEvent.pageX <= 40;
          return false;
        },
        onMoveShouldSetPanResponderCapture: (_, g) =>
          g.numberActiveTouches === 1 &&
          Math.abs(g.dx) > 16 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.8 &&
          (g.dx < 0 || (!open && edge.current)),
        onPanResponderRelease: (_, g) => {
          if (
            Math.abs(g.dy) * 1.5 < Math.abs(g.dx) &&
            (g.dx < -52 || (!open && edge.current && g.dx > 52))
          )
            latest.current();
        },
      }),
    [open],
  ).panHandlers;
}
function Brand() {
  return (
    <View style={[s.row, { gap: 9, flexShrink: 1 }]}>
      <View style={[s.logo, { width: 34, height: 34, borderRadius: 11 }]}>
        <Figure type="n" color="b" size={27} />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.1}
        style={{
          color: white,
          fontSize: 23,
          fontWeight: "800",
          letterSpacing: -0.8,
          flexShrink: 1,
        }}
      >
        Easy<Text style={{ color: lime }}>Debut</Text>
      </Text>
    </View>
  );
}
const vertical =
  Platform.OS === "web"
    ? ({ touchAction: "pan-y" } as import("react-native").ViewStyle)
    : undefined;
export function CatalogShell({
  children,
  root,
  navigate,
  updates,
  settings,
  reviewDue,
}: {
  children: React.ReactNode;
  root: boolean;
  navigate: (key: Destination) => void;
  updates: Updates;
  settings: (tab: number) => void;
  reviewDue: boolean;
}) {
  const [visible, show] = useState(false);
  const webUpdate = useWebUpdate();
  const open = useSwipe(false, () => show(true));
  return (
    <View style={[{ flex: 1 }, root && vertical]} {...(root ? open : {})}>
      {root && (
        <View
          style={[
            s.row,
            {
              width: "100%",
              maxWidth: 620,
              alignSelf: "center",
              paddingHorizontal: 18,
              paddingVertical: 12,
              gap: 14,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Открыть меню"
            onPress={() => show(true)}
            style={s.icon}
          >
            <Icon name="menu" size={24} />
            {(updates.release || webUpdate) && (
              <View
                accessibilityLabel="Есть обновление"
                style={{
                  position: "absolute",
                  width: 11,
                  height: 11,
                  borderColor: bg,
                  borderWidth: 2,
                  borderRadius: 6,
                  backgroundColor: lime,
                  right: -1,
                  top: -1,
                }}
              />
            )}
          </Pressable>
          <Brand />
          <View style={{ marginLeft: "auto" }}>
            <SearchButton open={() => navigate("search")} />
          </View>
        </View>
      )}
      {children}
      {root && visible && (
        <Drawer
          close={() => show(false)}
          navigate={navigate}
          settings={settings}
          updates={updates}
          reviewDue={reviewDue}
        />
      )}
    </View>
  );
}
function Drawer({
  close,
  navigate,
  updates,
  settings,
  reviewDue,
}: {
  close: () => void;
  navigate: (key: Destination) => void;
  settings: (tab: number) => void;
  updates: Updates;
  reviewDue: boolean;
}) {
  const { width } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const size = Math.min(340, Math.round(width * 0.86));
  const progress = useRef(new Animated.Value(0)).current;
  const leaving = useRef(false);
  const animate = (toValue: number) =>
    Animated.timing(progress, {
      toValue,
      duration: toValue ? 195 : 145,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
  useEffect(() => {
    const a = animate(1);
    a.start();
    return () => a.stop();
  }, [progress]);
  function dismiss() {
    if (leaving.current) return;
    leaving.current = true;
    animate(0).start(() => close());
  }
  const swipe = useSwipe(true, dismiss);
  return (
    <Modal visible transparent onRequestClose={dismiss} animationType="none">
      <View style={[{ flex: 1 }, vertical]} {...swipe}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "#0009", opacity: progress },
          ]}
        >
          <Pressable
            accessibilityLabel="Закрыть боковое меню"
            style={{ flex: 1 }}
            onPress={dismiss}
          />
        </Animated.View>
        <Animated.View
          style={{
            width: size,
            flex: 1,
            backgroundColor: bg,
            borderRightWidth: 1,
            borderRightColor: "#323c37",
            paddingLeft: inset.left,
            paddingTop: inset.top,
            paddingBottom: inset.bottom,
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-size, 0],
                }),
              },
            ],
          }}
        >
          <View
            style={[
              s.row,
              {
                justifyContent: "space-between",
                paddingHorizontal: 18,
                paddingTop: 12,
                paddingBottom: 14,
              },
            ]}
          >
            <Brand />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Закрыть меню"
              onPress={dismiss}
              style={s.icon}
            >
              <Icon name="close" />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 14,
              paddingBottom: 18,
              flexGrow: 1,
            }}
          >
            {destinations.map(([id, label, icon]) => (
              <React.Fragment key={id}>
                {id === "review" && (
                  <Text
                    style={{
                      color: muted,
                      marginLeft: 14,
                      marginTop: 17,
                      marginBottom: 6,
                      fontSize: 12,
                      letterSpacing: 1.2,
                      fontWeight: "600",
                    }}
                  >
                    ТРЕНИРОВКИ
                  </Text>
                )}
                {id === "stats" && (
                  <View
                    style={{
                      margin: 12,
                      borderTopColor: "#303a36",
                      borderTopWidth: 1,
                    }}
                  />
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: id === "home" }}
                  onPress={() => {
                    if (id === "home") dismiss();
                    else {
                      close();
                      navigate(id);
                    }
                  }}
                  style={({ pressed }) => [
                    s.row,
                    {
                      paddingHorizontal: 14,
                      gap: 14,
                      minHeight: 47,
                      paddingVertical: 10,
                      borderRadius: 14,
                      backgroundColor:
                        id === "home"
                          ? "#263529"
                          : pressed
                            ? panel
                            : "transparent",
                    },
                  ]}
                >
                  <Icon
                    name={icon}
                    color={id === "home" ? lime : muted}
                    size={21}
                  />
                  <View style={{ flex: 1 }}>
                    <Label
                      color={id === "home" ? lime : white}
                      bold={id === "home"}
                      size={16}
                    >
                      {label}
                    </Label>
                  </View>
                  {((id === "review" && reviewDue) ||
                    (id === "settings" && updates.release)) && (
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        backgroundColor: lime,
                      }}
                    />
                  )}
                </Pressable>
              </React.Fragment>
            ))}
            <View style={{ marginTop: "auto", paddingTop: 22 }}>
              <InstallBanner
                open={() => {
                  close();
                  settings(11);
                }}
              />
              <UpdateBanner
                updates={updates}
                open={() => {
                  close();
                  settings(updateTab);
                }}
              />
              <Label color={muted} center size={12}>
                EasyDebut · {current}
              </Label>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
