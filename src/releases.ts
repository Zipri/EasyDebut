import { expo } from "../app.json";
export const current = expo.version;
export const installedCode = expo.android.versionCode;
export const repository = "https://github.com/Zipri/EasyDebut/releases";
export const manifestUrl = repository + "/latest/download/update.json";
export type Release = {
  version: string;
  versionCode: number;
  size: number;
  sha256: string;
  date: string;
  notes: string[];
};
export type UpdateCache = {
  attempt: number;
  checked: number;
  dismissed: number;
  release?: Release;
};
export const emptyCache: UpdateCache = { attempt: 0, checked: 0, dismissed: 0 };
export const interval = 12 * 60 * 60 * 1000;
export function isDue(attempt: number, now: number) {
  return !attempt || now < attempt || now - attempt >= interval;
}
export function parseRelease(raw: unknown): Release {
  const r = raw as Release;
  if (
    !r ||
    typeof r.version !== "string" ||
    !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(r.version) ||
    !Number.isSafeInteger(r.versionCode) ||
    r.versionCode < 1 ||
    r.versionCode > 2100000000 ||
    !Number.isSafeInteger(r.size) ||
    r.size < 1 ||
    r.size > 134217728 ||
    typeof r.sha256 !== "string" ||
    !/^[a-f0-9]{64}$/.test(r.sha256) ||
    typeof r.date !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(r.date) ||
    !Number.isFinite(Date.parse(r.date)) ||
    new Date(r.date).toISOString().slice(0, 10) !== r.date ||
    !Array.isArray(r.notes) ||
    r.notes.length > 30 ||
    !r.notes.every(
      (s) => typeof s === "string" && s.length > 0 && s.length <= 500,
    )
  )
    throw Error("Invalid release");
  const { version, versionCode, size, sha256, date, notes } = r;
  return { version, versionCode, size, sha256, date, notes };
}
export function restoreCache(raw: string | null): UpdateCache {
  try {
    const c = JSON.parse(raw || "{}");
    if (
      ![c.attempt, c.checked, c.dismissed].every(
        (v) => Number.isSafeInteger(v) && v >= 0,
      )
    )
      return emptyCache;
    const release = c.release ? parseRelease(c.release) : undefined;
    return {
      attempt: c.attempt,
      checked: c.checked,
      dismissed: c.dismissed,
      release,
    };
  } catch {
    return emptyCache;
  }
}
export function available(cache: UpdateCache) {
  const release =
    cache.release && cache.release.versionCode > installedCode
      ? cache.release
      : undefined;
  return {
    release,
    showBanner: !!release && cache.dismissed !== release.versionCode,
  };
}
export async function fetchRelease(): Promise<Release> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(manifestUrl, {
      signal: controller.signal,
      headers: { "Cache-Control": "no-cache" },
    });
    if (!res.ok) throw Error("Unavailable");
    const text = await res.text();
    if (text.length > 100000) throw Error("Invalid length");
    return parseRelease(JSON.parse(text));
  } finally {
    clearTimeout(timeout);
  }
}
