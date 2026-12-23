import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import {
  available,
  emptyCache,
  fetchRelease,
  isDue,
  Release,
  restoreCache,
  UpdateCache,
} from "./releases";
import { install, prepare, progress, supportsUpdates } from "./updateService";
const key = "easydebut.updates.v1";
export type Updates = ReturnType<typeof useUpdates>;
export function useUpdates(
  enabled: boolean,
  automatic: boolean,
  visible: boolean,
) {
  const [cache, setCache] = useState<UpdateCache>(),
    latest = useRef<UpdateCache>(emptyCache);
  const [checking, setChecking] = useState(false),
    [failed, setFailed] = useState(false);
  const [percent, setPercent] = useState<number>(),
    [prepared, setPrepared] = useState<Release>();
  const [notice, setNotice] = useState(""),
    [opening, setOpening] = useState(false);
  const busy = useRef(false),
    onPage = useRef(visible);
  onPage.current = visible;
  const ready = !!cache;
  function save(c: UpdateCache) {
    latest.current = c;
    setCache(c);
    Storage.setItem(key, JSON.stringify(c)).catch(() => {});
  }
  useEffect(() => {
    if (!supportsUpdates || !enabled) return;
    let live = true;
    Storage.getItem(key)
      .catch(() => null)
      .then((raw) => {
        if (live) {
          latest.current = restoreCache(raw);
          setCache(latest.current);
        }
      });
    return () => {
      live = false;
    };
  }, [enabled]);
  async function check(manual = true) {
    const now = Date.now();
    if (
      !ready ||
      busy.current ||
      (!manual && !isDue(latest.current.attempt, now))
    )
      return;
    busy.current = true;
    setChecking(true);
    setFailed(false);
    save({ ...latest.current, attempt: now });
    try {
      const release = await fetchRelease();
      if (release.sha256 !== latest.current.release?.sha256) {
        setPrepared(undefined);
        setNotice("");
      }
      save({ ...latest.current, release, checked: Date.now() });
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }
  useEffect(() => {
    if (!ready || !automatic || !enabled) return;
    void check(false);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void check(false);
    });
    return () => sub.remove();
  }, [ready, automatic, enabled]);
  const { release, showBanner } = available(cache ?? emptyCache);
  function dismiss() {
    if (release) save({ ...latest.current, dismissed: release.versionCode });
  }
  async function download() {
    if (!release || busy.current) return;
    busy.current = true;
    setNotice("");
    let timer: ReturnType<typeof setInterval> | undefined;
    try {
      if (!prepared) {
        setPercent(0);
        timer = setInterval(() => {
          progress()
            .then((n) => {
              if (timer) setPercent(n);
            })
            .catch(() => {});
        }, 250);
        await prepare(release);
        clearInterval(timer);
        timer = undefined;
        setPercent(undefined);
        setPrepared(release);
      }
      if (!onPage.current || AppState.currentState !== "active") return;
      setOpening(true);
      const status = await install(release);
      setNotice(
        status === "permission"
          ? "Разреши установку из EasyDebut в настройках Android. Вернись сюда и нажми «Установить обновление»."
          : "Если установка отменена, её можно запустить повторно.",
      );
    } catch (e) {
      const reason = (e as { code?: string })?.code;
      if (reason === "INVALID_APK") {
        setPrepared(undefined);
        setNotice(
          "APK не прошёл проверку. Установка отменена. Скачай файл ещё раз.",
        );
      } else if (reason === "INSTALL")
        setNotice(
          "Android не открыл установщик. Проверь разрешения или открой релиз в браузере.",
        );
      else
        setNotice(
          "Не удалось скачать обновление. Проверь интернет и свободное место, затем попробуй ещё раз.",
        );
    } finally {
      clearInterval(timer);
      timer = undefined;
      setPercent(undefined);
      setOpening(false);
      busy.current = false;
    }
  }
  return {
    ready,
    release,
    showBanner,
    checked: cache?.checked ?? 0,
    checking,
    failed,
    check,
    dismiss,
    download,
    percent,
    prepared,
    opening,
    notice,
  };
}
