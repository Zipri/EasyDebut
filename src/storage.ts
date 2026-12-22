import { Progress, migrate } from "./progress";
import { Side } from "./lesson";
import { Theme, readTheme } from "./theme";
import { validate } from "./backup";

export type Profile = { side: Side; theme: Theme; data: Progress };
type Pair = [string, string];
type Store = {
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
  multiSet(entries: Pair[]): Promise<void>;
  multiGet(
    keys: string[],
  ): Promise<readonly (readonly [string, string | null])[]>;
};
const oldKey = "easydebut.v1",
  prefix = "easydebut.v2.",
  page = 200;
const slotKey = (i: number) => prefix + i + ".";
type Manifest = {
  version: 2;
  revision: number;
  length: number;
  checks: number[];
};
// Detect truncated or accidentally changed records, including valid JSON.
function checksum(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++)
    h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}
function header(raw: string | null): Manifest | null {
  if (!raw) return null;
  try {
    const h = JSON.parse(raw);
    if (
      h.version === 2 &&
      Number.isSafeInteger(h.revision) &&
      h.revision > 0 &&
      Number.isSafeInteger(h.length) &&
      h.length >= 0 &&
      Array.isArray(h.checks) &&
      h.checks.length === 2 + Math.ceil(h.length / page)
    )
      return h;
  } catch {}
  return null;
}
function key(i: number) {
  return i === 0 ? "settings" : i === 1 ? "progress" : "log." + (i - 2);
}
class StorageUnavailable extends Error {}
export function createStorage(db: Store) {
  let active = -1,
    revision = 0;
  const slots = [new Map<number, string>(), new Map<number, string>()];
  let latest: Profile | undefined;
  let tail = Promise.resolve();
  let activeChecks: number[] = [];
  async function read(slot: number, h: Manifest) {
    const keys = h.checks.map((_, i) => slotKey(slot) + key(i));
    const values = await db.multiGet(keys).catch((e) => {
      throw new StorageUnavailable(String(e));
    });
    const rows = new Map(values);
    const records = keys.map((k, i) => {
      const text = rows.get(k);
      if (!text || checksum(text) !== h.checks[i])
        throw Error("Damaged record");
      return text;
    });
    const settings = JSON.parse(records[0]);
    if (!["b", "w"].includes(settings.side) || !settings.theme)
      throw Error("Invalid settings");
    const data = {
      ...JSON.parse(records[1]),
      log: records.slice(2).flatMap((s) => JSON.parse(s)),
    };
    if (data.log.length !== h.length) throw Error("Incomplete session log");
    validate(data);
    slots[slot] = new Map(records.map((s, i) => [i, s]));
    return {
      side: settings.side as Side,
      theme: readTheme(settings.theme),
      data,
    };
  }
  async function load() {
    const raw = await Promise.all(
      [0, 1].map((i) => db.getItem(slotKey(i) + "manifest")),
    );
    const heads = raw.map(header);
    const order = [0, 1].sort(
      (a, b) => (heads[b]?.revision ?? 0) - (heads[a]?.revision ?? 0),
    );
    let recovered = raw.some((r, i) => r !== null && !heads[i]);
    for (const i of order) {
      const h = heads[i];
      if (!h) continue;
      try {
        latest = await read(i, h);
      } catch (e) {
        if (e instanceof StorageUnavailable) throw e;
        recovered = true;
        continue;
      }
      active = i;
      revision = h.revision;
      activeChecks = h.checks;
      return { profile: latest, recovered };
    }
    revision = Math.max(0, ...heads.map((h) => h?.revision ?? 0));
    const v1 = await db.getItem(oldKey);
    if (!v1 && raw.some((r) => r !== null))
      throw Error("Cannot recover either copy");
    const saved = v1 !== null ? JSON.parse(v1) : {};
    if (
      !saved ||
      typeof saved !== "object" ||
      Array.isArray(saved) ||
      ["log", "days", "history"].some(
        (k) => k in saved && !Array.isArray(saved[k]),
      )
    )
      throw Error("Invalid legacy profile");
    const profile: Profile = {
      side: saved.side === "b" ? "b" : "w",
      theme: readTheme(saved.theme),
      data: migrate(saved),
    };
    validate(profile.data);
    if (v1) {
      await write(profile, true);
      await write({ ...profile, data: { ...profile.data } }, true);
      // Keep the original until the new records can be read back in full.
      await db.removeItem(oldKey).catch(() => {});
    }
    return { profile, recovered };
  }
  async function write(p: Profile, verify = false) {
    if (
      latest?.data === p.data &&
      latest.side === p.side &&
      latest.theme === p.theme
    )
      return;
    if (latest?.data === p.data) {
      // Android AsyncStorage commits one multiSet in one SQLite transaction.
      const text = JSON.stringify({ side: p.side, theme: p.theme }),
        base = slotKey(active);
      const checks = [checksum(text), ...activeChecks.slice(1)];
      const h: Manifest = {
        version: 2,
        revision: revision + 1,
        length: p.data.log.length,
        checks,
      };
      await db.multiSet([
        [base + "settings", text],
        [base + "manifest", JSON.stringify(h)],
      ]);
      latest = p;
      revision = h.revision;
      activeChecks = checks;
      slots[active].set(0, text);
      return;
    }
    const target = active === 0 ? 1 : 0,
      base = slotKey(target);
    const { log, ...progress } = p.data;
    const records = [
      JSON.stringify({ side: p.side, theme: p.theme }),
      JSON.stringify(progress),
    ];
    const prev = latest?.data.log;
    // Session arrays are immutable. Reuse complete pages on an append, and
    // re-encode all pages on a replacement (import).
    const append =
      prev &&
      log.length === prev.length + 1 &&
      prev.every((a, i) => log[i] === a);
    const same = prev === log;
    const checks: number[] = [];
    for (let n = 0; n < log.length; n += page) {
      const reuse = same || (append && n + page <= prev.length);
      records.push(
        (reuse && slots[active]?.get(records.length)) ||
          JSON.stringify(log.slice(n, n + page)),
      );
    }
    const previous = header(await db.getItem(base + "manifest"));
    if (previous && !slots[target].size && log.length) {
      const keys = previous.checks.flatMap((sum, i) =>
        i >= 2 && records[i] && sum === activeChecks[i] ? [base + key(i)] : [],
      );
      if (keys.length) {
        const rows = new Map(await db.multiGet(keys));
        for (let i = 2; i < records.length; i++) {
          if (rows.get(base + key(i)) === records[i])
            slots[target].set(i, records[i]);
        }
      }
    }
    const changes: Pair[] = [];
    for (const [i, text] of records.entries()) {
      if (slots[target].get(i) !== text) changes.push([base + key(i), text]);
      checks.push(
        text === slots[active]?.get(i) && activeChecks[i] !== undefined
          ? activeChecks[i]
          : checksum(text),
      );
    }
    const h: Manifest = {
      version: 2,
      revision: revision + 1,
      length: log.length,
      checks,
    };
    slots[target].clear();
    if (changes.length) await db.multiSet(changes);
    if (verify) await read(target, h);
    // Publish last. Until this point the active slot remains untouched.
    await db.multiSet([[base + "manifest", JSON.stringify(h)]]);
    active = target;
    revision = h.revision;
    latest = p;
    activeChecks = checks;
    slots[target] = new Map(records.map((s, i) => [i, s]));
    for (let i = records.length; i < (previous?.checks.length ?? 0); i++)
      await db.removeItem(base + key(i)).catch(() => {});
  }
  function save(profile: Profile, verify = false) {
    const result = tail.then(() => write(profile, verify));
    tail = result.catch(() => {});
    return result;
  }
  return { load, save };
}
