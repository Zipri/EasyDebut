import { useEffect, useState } from "react";
import Storage from "@react-native-async-storage/async-storage";
import { createStorage } from "./storage";
import { migrate, Progress } from "./progress";
import type { Theme } from "./theme";
import type { Side } from "./lesson";

export function useProfile(theme: Theme, change: (theme: Theme) => void) {
  const [db] = useState(() => createStorage(Storage));
  const [side, setSide] = useState<Side>("w"),
    [data, save] = useState(() => migrate());
  const [status, setStatus] = useState<"loading" | "ready" | "damaged">(
    "loading",
  );
  const [error, fail] = useState(false),
    [recovered, notice] = useState(false);
  const [attempt, retry] = useState(0);
  const ready = status === "ready";
  useEffect(() => {
    let live = true;
    db.load()
      .then(({ profile, recovered }) => {
        if (!live) return;
        change(profile.theme);
        setSide(profile.side);
        save(profile.data);
        notice(recovered);
        setStatus("ready");
      })
      .catch(() => {
        if (live) setStatus("damaged");
      });
    return () => {
      live = false;
    };
  }, [db, attempt]);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    db.save({ data, side, theme })
      .then(() => {
        if (live) fail(false);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [ready, data, side, theme, db]);
  async function restore(data: Progress) {
    await db.save({ data, side, theme }, true);
    save(data);
    fail(false);
    notice(false);
    setStatus("ready");
  }
  return {
    side,
    setSide,
    data,
    save,
    ready,
    error,
    recovered,
    restore,
    status,
    reload: () => {
      setStatus("loading");
      retry((x) => x + 1);
    },
    retrySave: () =>
      db
        .save({ data, side, theme })
        .then(() => fail(false))
        .catch(() => fail(true)),
  };
}
