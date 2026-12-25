import React, { useState } from "react";
import { Modal, View, ScrollView, Pressable } from "react-native";
import { decodeBackup, encodeBackup } from "./backup";
import { Progress } from "./progress";
import { localDate } from "./days";
import { files } from "./files";
import { Label, lime, bg, muted, panel, s } from "./ui";

export type BackupProps = {
  data?: Progress;
  restore: (p: Progress) => Promise<void>;
};
export function Backups({ data, restore }: BackupProps) {
  const [busy, working] = useState(false),
    [pending, preview] = useState<Progress>();
  const [message, tell] = useState("");
  const run = async (action: () => Promise<void>, problem: string) => {
    if (busy) return;
    working(true);
    tell("");
    try {
      await action();
    } catch {
      tell(problem);
    } finally {
      working(false);
    }
  };
  const exportFile = () =>
    run(async () => {
      if (
        data &&
        (await files.save(
          "EasyDebut-" + localDate() + ".json",
          encodeBackup(data),
        ))
      )
        tell("Копия сохранена.");
    }, "Не удалось сохранить копию. Проверь свободное место и папку.");
  const importFile = () =>
    run(async () => {
      const text = await files.pick();
      if (text !== null) preview(decodeBackup(text));
    }, "Не удалось открыть копию. Выбери JSON из EasyDebut размером до 16 МБ. Данные не изменены.");
  const confirm = () =>
    run(async () => {
      if (!pending) return;
      try {
        await restore(pending);
        tell("Прогресс восстановлен.");
      } finally {
        preview(undefined);
      }
    }, "Не удалось записать копию. Проверь свободное место. Прежний прогресс сохранён.");
  return (
    <View style={{ gap: 14 }}>
      {data && (
        <>
          <Label>
            В копию войдут избранное, пройденные варианты, серия дней,
            статистика, повторения и трудные позиции. Настройки останутся на
            этом устройстве.
          </Label>
          <Pressable disabled={busy} style={s.primary} onPress={exportFile}>
            <Label center bold color={bg}>
              Сохранить в JSON
            </Label>
          </Pressable>
        </>
      )}
      <Pressable disabled={busy} style={s.outline} onPress={importFile}>
        <Label center bold color={lime}>
          Загрузить из JSON
        </Label>
      </Pressable>
      <Label color={muted}>
        Перед заменой появится подтверждение. Истории занятий не объединяются.
      </Label>
      <Label color={lime}>{busy ? "Подожди…" : message}</Label>
      <Modal
        visible={!!pending}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!busy) preview(undefined);
        }}
      >
        <View
          style={{
            flex: 1,
            padding: 20,
            justifyContent: "center",
            backgroundColor: "#030707cc",
          }}
        >
          <ScrollView
            style={{
              flexGrow: 0,
              alignSelf: "center",
              width: "100%",
              maxWidth: 460,
              borderRadius: 18,
              backgroundColor: panel,
            }}
            contentContainerStyle={{ padding: 18, gap: 16 }}
          >
            <Label bold size={20}>
              Заменить прогресс?
            </Label>
            <Label>
              Записей в журнале — {pending?.log.length}. Дней занятий —{" "}
              {pending?.history.length}. Текущие результаты будут заменены.
            </Label>
            <Pressable style={s.primary} disabled={busy} onPress={confirm}>
              <Label bold center color={bg}>
                Заменить прогресс
              </Label>
            </Pressable>
            <Pressable
              style={s.outline}
              disabled={busy}
              onPress={() => preview(undefined)}
            >
              <Label center color={lime}>
                Отмена
              </Label>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
