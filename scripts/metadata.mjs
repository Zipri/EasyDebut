import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { strict as assert } from "node:assert";
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const { version, android } = read("app.json").expo;
const versionCode = android.versionCode;
assert.match(version, /^\d{1,6}\.\d{1,6}\.\d{1,6}$/);
assert.equal(android.package, "com.zipri.easydebut");
assert(
  Number.isSafeInteger(versionCode) &&
    versionCode > 0 &&
    versionCode <= 2100000000,
);
assert.equal(version, read("package.json").version);
assert.equal(version, read("package-lock.json").version);
if (process.env.GITHUB_REF_TYPE === "tag")
  assert.equal(process.env.GITHUB_REF_NAME, "v" + version);
const notes = readFileSync("releases/" + version + ".md", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    assert(line.startsWith("- ") && line.length > 2 && line.length <= 502);
    return line.slice(2);
  });
assert(notes.length > 0 && notes.length <= 30);
if (process.argv[2] !== "--check") {
  const dir = process.argv[2] || "release";
  const path = join(dir, "EasyDebut.apk");
  const size = statSync(path).size;
  assert(size > 0 && size <= 134217728);
  const sha256 = createHash("sha256").update(readFileSync(path)).digest("hex");
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(
    join(dir, "update.json"),
    JSON.stringify(
      { version, versionCode, size, sha256, date, notes },
      null,
      2,
    ) + "\n",
  );
  writeFileSync(join(dir, "SHA256SUMS"), sha256 + "  EasyDebut.apk\n");
}
