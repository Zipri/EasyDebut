import { test } from "node:test";
import assert from "node:assert/strict";
import {
  available,
  current,
  emptyCache,
  fetchRelease,
  interval,
  isDue,
  installedCode,
  manifestUrl,
  parseRelease,
  restoreCache,
} from "../src/releases";
import { readTheme } from "../src/theme";
const release = {
  version: "0.10.0",
  versionCode: installedCode + 1,
  sha256: "a".repeat(64),
  size: 23000000,
  date: "2026-12-23",
  notes: ["Улучшения"],
};
test("use versionCode and show the dot even after hiding a particular release", () => {
  const c = { ...emptyCache, release };
  assert.equal(available(c).showBanner, true);
  assert.deepEqual(available({ ...c, dismissed: release.versionCode }), {
    release,
    showBanner: false,
  });
  assert.equal(available({ ...c, dismissed: installedCode }).showBanner, true);
  for (const versionCode of [installedCode, installedCode - 1])
    assert.equal(
      available({
        ...c,
        release: { ...release, version: current, versionCode },
      }).release,
      undefined,
    );
});
test("12h check interval survives restarts and clock changes, default on, explicit opt out", () => {
  assert.equal(readTheme().autoUpdateCheck, true);
  assert.equal(readTheme({ autoUpdateCheck: false }).autoUpdateCheck, false);
  assert.equal(isDue(0, 12), true);
  assert.equal(isDue(100, 100 + interval - 1), false);
  assert.equal(isDue(100, 100 + interval), true);
  assert.equal(isDue(100, 90), true);
});
test("reject malformed metadata and prerelease versions, ignore untrusted URLs", () => {
  assert.deepEqual(
    parseRelease({ ...release, url: "http://example.invalid" }),
    release,
  );
  for (const patch of [
    { date: "2026-02-29" },
    { version: "0.9.1-rc" },
    { version: "1/../a" },
    { versionCode: 0 },
    { versionCode: 1.2 },
    { sha256: "" },
    { size: 0 },
    { size: 134217729 },
    { notes: [false] },
  ]) {
    assert.throws(() => parseRelease({ ...release, ...patch }));
  }
});
test("cache recovers and revalidates notifications without a network", () => {
  const c = { ...emptyCache, checked: 4, attempt: 4, release };
  assert.deepEqual(restoreCache(JSON.stringify(c)), c);
  for (const raw of [
    null,
    "{",
    JSON.stringify({ ...c, release: {} }),
    JSON.stringify({ ...c, attempt: -1 }),
  ])
    assert.deepEqual(restoreCache(raw), emptyCache);
});
test("only request the public latest manifest, never trust an HTTP error page", async (t) => {
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(release)),
  );
  assert.deepEqual(await fetchRelease(), release);
  assert.equal(mock.mock.calls[0].arguments[0], manifestUrl);
  mock.mock.mockImplementation(
    async () => new Response("Unavailable", { status: 404 }),
  );
  await assert.rejects(fetchRelease());
});
