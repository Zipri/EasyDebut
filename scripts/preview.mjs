import { build } from "esbuild";
import { writeFileSync } from "node:fs";
const testUpdates = process.argv.includes("--test-updates");
const dir = testUpdates ? "dist/update-test" : "dist/web";
await build({
  entryPoints: ["preview.tsx"],
  bundle: true,
  loader: { ".webp": "dataurl" },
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
writeFileSync(
  dir + "/index.html",
  '<!doctype html><html lang="ru"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>EasyDebut</title><style>body{margin:0;background:#101413}#root{height:100vh;display:flex;flex-direction:column}</style><div id="root"></div><script src="bundle.js"></script></html>',
);
