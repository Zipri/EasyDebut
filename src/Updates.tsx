import React from "react";
import { Pressable, View, Linking, ActivityIndicator } from "react-native";
import { Icon } from "./Art";
import { Toggle } from "./Controls";
import { Label, s, bg, lime, muted, Settings } from "./ui";
import { current, repository } from "./releases";
import type { Updates } from "./useUpdates";
export const updateTab = 10;
export function UpdateBanner({
  updates,
  open,
}: {
  updates: Updates;
  open: () => void;
}) {
  if (!updates.showBanner || !updates.release) return null;
  return (
    <View
      style={[
        s.row,
        {
          borderRadius: 15,
          paddingLeft: 14,
          paddingRight: 4,
          gap: 0,
          backgroundColor: "#243726",
          marginBottom: 14,
          marginTop: -8,
          borderWidth: 1,
          borderColor: "#3c5940",
        },
      ]}
    >
      <Pressable
        onPress={open}
        accessibilityRole="button"
        style={({ pressed }) => [
          s.row,
          { flex: 1, paddingVertical: 13, opacity: pressed ? 0.65 : 1 },
        ]}
      >
        <Icon name="update" color={lime} size={19} />
        <View style={{ flex: 1 }}>
          <Label color={lime} size={14} bold>
            Доступно обновление {updates.release.version}
          </Label>
        </View>
        <Icon name="next" size={16} color={lime} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Скрыть до следующей версии"
        onPress={updates.dismiss}
        style={{
          width: 42,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="close" size={17} color={muted} />
      </Pressable>
    </View>
  );
}
const day = (iso: string) => iso.split("-").reverse().join(".");
function timestamp(ms: number) {
  const d = new Date(ms),
    part = (n: number) => String(n).padStart(2, "0");
  return (
    part(d.getDate()) +
    "." +
    part(d.getMonth() + 1) +
    "." +
    d.getFullYear() +
    " в " +
    part(d.getHours()) +
    ":" +
    part(d.getMinutes())
  );
}
export function UpdatePage({
  updates: u,
  theme,
  change,
}: Settings & { updates: Updates }) {
  const r = u.release,
    busy = u.checking || u.percent !== undefined || u.opening || !u.ready;
  const [linkFailed, error] = React.useState(false);
  return (
    <>
      <View style={[s.card, { marginBottom: 0, gap: 13, padding: 16 }]}>
        <View style={s.row}>
          <View style={[s.logo, { width: 46, height: 46 }]}>
            <Icon name="knight" size={29} color={bg} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Label size={19} bold>
              EasyDebut
            </Label>
            <Label color={muted} size={13}>
              Установлена версия {current}
            </Label>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: "#33403a" }} />
        {r ? (
          <>
            <Label bold color={lime} size={18}>
              Доступна версия {r.version}
            </Label>
            <Label color={muted} size={14}>
              {day(r.date)} · {(r.size / 1048576).toFixed(1).replace(".", ",")}{" "}
              МБ
            </Label>
            {!!r.notes.length && (
              <Label bold size={16}>
                Что нового
              </Label>
            )}
            {r.notes.map((note, i) => (
              <View
                key={i}
                style={[s.row, { alignItems: "flex-start", gap: 8 }]}
              >
                <Label color={lime}>•</Label>
                <View style={{ flex: 1 }}>
                  <Label>{note}</Label>
                </View>
              </View>
            ))}
            {u.percent !== undefined ? (
              <View
                style={{ gap: 9 }}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: u.percent }}
              >
                <Label color={lime} center>
                  {u.percent >= 99
                    ? "Проверяем APK…"
                    : "Скачано " + u.percent + "%"}
                </Label>
                <View
                  style={{
                    height: 6,
                    borderRadius: 4,
                    backgroundColor: "#35413e",
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      height: 6,
                      backgroundColor: lime,
                      width: (u.percent + "%") as `${number}%`,
                    }}
                  />
                </View>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                style={[s.primary, { opacity: busy ? 0.6 : 1 }]}
                onPress={u.download}
              >
                <Label center bold color={bg}>
                  {u.opening
                    ? "Открываем установщик…"
                    : u.prepared
                      ? "Установить обновление"
                      : "Скачать обновление"}
                </Label>
              </Pressable>
            )}
            <Label size={13} color={u.notice ? "#ffd59d" : muted}>
              {u.notice ||
                "После проверки файла Android попросит подтвердить установку."}
            </Label>
            {u.notice !== "" && (
              <Pressable
                onPress={() =>
                  Linking.openURL(repository + "/tag/v" + r.version).catch(() =>
                    error(true),
                  )
                }
              >
                <Label center color={lime}>
                  Открыть релиз в браузере
                </Label>
              </Pressable>
            )}
            {linkFailed && (
              <Label color={muted}>Не удалось открыть браузер.</Label>
            )}
          </>
        ) : (
          !u.failed &&
          !u.checking && (
            <Label color={u.checked ? lime : muted} bold>
              {u.checked
                ? "Установлена последняя версия"
                : "Проверь, вышла ли новая версия"}
            </Label>
          )
        )}
        {u.failed && (
          <Label color="#ffd59d">
            Не удалось проверить обновления. Попробуй позже. Тренировки доступны
            без интернета.
          </Label>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => u.check()}
          style={[s.outline, s.row, { opacity: busy ? 0.65 : 1 }]}
        >
          {u.checking && <ActivityIndicator color={lime} size="small" />}
          <Label bold center color={lime}>
            {u.checking ? "Проверяем…" : "Проверить обновления"}
          </Label>
        </Pressable>
        <Label center color={muted} size={12}>
          {u.checked
            ? "Последняя проверка — " + timestamp(u.checked)
            : "Успешных проверок пока нет"}
        </Label>
      </View>
      <View style={s.card}>
        <Toggle
          title="Автоматическая проверка"
          on={theme.autoUpdateCheck}
          toggle={(v) => change({ ...theme, autoUpdateCheck: v })}
        />
        <Label size={14} color={muted}>
          При открытии приложения, не чаще раза в 12 часов. Скачивание — только
          по нажатию.
        </Label>
      </View>
    </>
  );
}
