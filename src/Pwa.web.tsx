import React, { useSyncExternalStore, useState } from "react";
import { View, Pressable } from "react-native";
import { Figure, Icon } from "./Art";
import { supportsUpdates } from "./updateService";
import { repository, current } from "./releases";
import { Label, s, lime, bg, muted } from "./ui";

export const browserApp =
  !supportsUpdates && /^https?:$/.test(location.protocol);
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
const standalone = matchMedia("(display-mode: standalone)");
const ios =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () =>
  standalone.matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
let prompt: InstallEvent | undefined;
let registration: ServiceWorkerRegistration | undefined;
let upgrading = false;
let state = {
  installed: installed(),
  offline: "loading",
  update: false,
  canPrompt: false,
};
const listeners = new Set<() => void>();
function publish(patch: Partial<typeof state>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const usePwa = () => useSyncExternalStore(subscribe, () => state);
export function useWebUpdate() {
  return usePwa().update;
}
function watch(reg: ServiceWorkerRegistration) {
  registration = reg;
  function changed() {
    if (reg.waiting && navigator.serviceWorker.controller)
      publish({ update: true });
    if (reg.active?.state === "activated") publish({ offline: "ready" });
  }
  function track() {
    const worker = reg.installing;
    worker?.addEventListener("statechange", () => {
      changed();
      if (worker.state === "redundant" && !reg.active)
        publish({ offline: "failed" });
    });
  }
  reg.addEventListener("updatefound", track);
  track();
  changed();
  navigator.serviceWorker.ready.then(() => publish({ offline: "ready" }));
}
if (browserApp) {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event as InstallEvent;
    publish({ canPrompt: true });
  });
  window.addEventListener("appinstalled", () => {
    prompt = undefined;
    publish({ installed: true, canPrompt: false });
  });
  standalone.addEventListener?.("change", () =>
    publish({ installed: installed() }),
  );
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (upgrading) location.reload();
      else publish({ offline: "ready", update: false });
    });
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then(watch)
      .catch(() => publish({ offline: "failed" }));
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && navigator.onLine)
        registration?.update().catch(() => {});
    });
  } else publish({ offline: "failed" });
}
async function install() {
  const event = prompt;
  if (!event) return;
  prompt = undefined;
  publish({ canPrompt: false });
  try {
    await event.prompt();
    if ((await event.userChoice).outcome === "accepted")
      publish({ installed: true });
  } catch {
    /* The browser menu remains available. */
  }
}
function apply() {
  const worker = registration?.waiting;
  if (!worker) {
    location.reload();
    return;
  }
  upgrading = true;
  worker.postMessage("activate");
}
const key = "easydebut.install.hidden";
function dismissed() {
  try {
    return localStorage.getItem(key) === "yes";
  } catch {
    return false;
  }
}
export function InstallBanner({ open }: { open: () => void }) {
  const { update, installed } = usePwa();
  const [hidden, hide] = useState(dismissed);
  if (!browserApp || (!update && (hidden || installed))) return null;
  return (
    <View
      style={[
        s.row,
        {
          backgroundColor: "#243726",
          borderRadius: 15,
          paddingLeft: 14,
          paddingRight: 5,
          marginTop: -8,
          marginBottom: 14,
        },
      ]}
    >
      <Pressable
        onPress={update ? apply : open}
        accessibilityRole="button"
        style={[s.row, { flex: 1, paddingVertical: 13 }]}
      >
        <Icon name="update" color={lime} size={19} />
        <View style={{ flex: 1, gap: 2 }}>
          <Label bold color={lime} size={14}>
            {update ? "Обновить EasyDebut" : "Установить EasyDebut"}
          </Label>
          <Label size={12}>
            {update
              ? "Новая версия готова к запуску"
              : "Тренируйся без интернета"}
          </Label>
        </View>
        <Icon name="next" size={16} color={lime} />
      </Pressable>
      {!update && (
        <Pressable
          accessibilityLabel="Скрыть предложение установки"
          style={{ padding: 11 }}
          onPress={() => {
            hide(true);
            try {
              localStorage.setItem(key, "yes");
            } catch {}
          }}
        >
          <Label color={muted} size={20}>
            ×
          </Label>
        </Pressable>
      )}
    </View>
  );
}
export function InstallPage({ backups }: { backups: () => void }) {
  const { installed, canPrompt, offline, update } = usePwa();
  const android = /Android/.test(navigator.userAgent);
  return (
    <>
      <View style={[s.card, { marginBottom: 0 }]}>
        <View style={s.row}>
          <View style={s.logo}>
            <Figure color="b" type="n" size={33} />
          </View>
          <View style={{ flex: 1 }}>
            <Label bold size={18}>
              EasyDebut
            </Label>
            <Label color={muted} size={13}>
              Веб-версия · {current}
            </Label>
          </View>
        </View>
        <Label color={offline === "ready" ? lime : muted} size={14}>
          {offline === "ready"
            ? "Готово к работе без интернета"
            : offline === "failed"
              ? "Офлайн-режим недоступен. Проверь подключение и открой страницу снова."
              : "Сохраняем уроки для работы без сети…"}
        </Label>
        {update && (
          <Pressable onPress={apply} style={s.primary}>
            <Label bold center color={bg}>
              Обновить EasyDebut
            </Label>
          </Pressable>
        )}
      </View>
      {!installed && (
        <View style={{ gap: 10 }}>
          <Label size={18} bold>
            {ios
              ? "Установка на iPhone и iPad"
              : android
                ? "Установка на Android"
                : "На главный экран"}
          </Label>
          {ios ? (
            <Label>
              Открой эту страницу в Safari. Нажми «Поделиться» → «На экран
              „Домой“». Если появится переключатель «Открыть как
              веб-приложение», включи его. Нажми «Добавить».
            </Label>
          ) : (
            <Label>
              {android
                ? "В меню Chrome выбери «Добавить на главный экран» → «Установить»."
                : "В Chrome или Edge нажми значок установки в адресной строке. На iPhone открой сайт в Safari и выбери «Поделиться» → «На экран „Домой“»."}
            </Label>
          )}
          {canPrompt && (
            <Pressable onPress={install} style={s.primary}>
              <Label center bold color={bg}>
                Установить приложение
              </Label>
            </Pressable>
          )}
          <Label color={muted} size={14}>
            В первый раз открой приложение с иконки при включённом интернете и
            дождись готовности офлайн-режима.
          </Label>
        </View>
      )}
      <View style={{ gap: 10 }}>
        <Label bold size={18}>
          Перенос прогресса
        </Label>
        <Label>
          Занятия хранятся на устройстве. В браузере, установленной веб-версии и
          APK прогресс может отличаться. Сохрани копию в JSON и загрузи её там,
          где будешь тренироваться.
        </Label>
        <Pressable style={s.outline} onPress={backups}>
          <Label bold center color={lime}>
            Резервная копия
          </Label>
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        <Label bold size={18}>
          Приложение для Android
        </Label>
        <Label size={14} color={muted}>
          В APK также доступны ежедневные напоминания и системный виброотклик.
          Для загрузки нужен интернет.
        </Label>
        <Pressable
          accessibilityRole="link"
          style={s.outline}
          onPress={() =>
            location.assign(repository + "/latest/download/EasyDebut.apk")
          }
        >
          <Label center bold color={lime}>
            Скачать APK для Android
          </Label>
        </Pressable>
      </View>
    </>
  );
}
