import { build } from "esbuild";
import { createHash } from "node:crypto";
import { copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const testUpdates = process.argv.includes("--test-updates");
const dir = testUpdates ? "dist/update-test" : "dist/web";
rmSync(dir, { recursive: true, force: true });
await build({
  entryPoints: ["preview.tsx"],
  bundle: true,
  loader: { ".webp": "dataurl", ".wav": "dataurl" },
  alias: { "react-native": "react-native-web" },
  resolveExtensions: [
    ".web.tsx",
    ".web.ts",
    ".web.js",
    ".tsx",
    ".ts",
    ".js",
    ".json",
  ],
  define: {
    global: "globalThis",
    __DEV__: "false",
    __TEST_ANDROID_UPDATES__: String(testUpdates),
  },
  minify: true,
  outfile: dir + "/bundle.js",
});
const read = (file) => readFileSync(dir + "/" + file);
const hash = (bytes) =>
  createHash("sha256").update(bytes).digest("hex").slice(0, 20);
const bundle = "app-" + hash(read("bundle.js")) + ".js";
const html = readFileSync("web/index.html", "utf8").replace(
  "./bundle.js",
  "./" + bundle,
);
writeFileSync(dir + "/index.html", html);
copyFileSync(dir + "/bundle.js", dir + "/" + bundle);
rmSync(dir + "/bundle.js");
const files = [
  "manifest.webmanifest",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "maskable.png",
];
for (const file of files) copyFileSync("web/" + file, dir + "/" + file);
if (!testUpdates) {
  const assets = ["index.html", bundle, ...files];
  const worker = readFileSync("web/sw.js", "utf8");
  const revision = hash(
    worker + assets.map((file) => file + hash(read(file))).join("/"),
  );
  writeFileSync(
    dir + "/sw.js",
    "const revision=" +
      JSON.stringify(revision) +
      ",assets=" +
      JSON.stringify(assets) +
      ";\n" +
      worker,
  );
}
