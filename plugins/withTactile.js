const {
  withMainApplication,
  withGradleProperties,
  withAndroidManifest,
  AndroidConfig,
} = require("expo/config-plugins");
const path = require("node:path"),
  fs = require("node:fs");
module.exports = (config) =>
  withMainApplication(
    withAndroidManifest(
      withGradleProperties(config, (mod) => {
        // Allow two independent snapshots, including a large imported history.
        const key = "AsyncStorage_db_size_in_MB";
        mod.modResults = mod.modResults.filter(
          (r) => r.type !== "property" || r.key !== key,
        );
        mod.modResults.push({ type: "property", key, value: "48" });
        return mod;
      }),
      (mod) => {
        const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
          mod.modResults,
        );
        const authority = mod.android.package + ".updates";
        app.provider = [
          ...(app.provider || []).filter(
            (p) => p.$["android:authorities"] !== authority,
          ),
          {
            $: {
              "android:name": ".UpdateFileProvider",
              "android:authorities": authority,
              "android:exported": "false",
              "android:grantUriPermissions": "true",
            },
            "meta-data": [
              {
                $: {
                  "android:name": "android.support.FILE_PROVIDER_PATHS",
                  "android:resource": "@xml/update_paths",
                },
              },
            ],
          },
        ];
        const name = ".DailyReminder";
        app.receiver = [
          ...(app.receiver || []).filter((r) => r.$["android:name"] !== name),
          {
            $: { "android:name": name, "android:exported": "false" },
            "intent-filter": [
              {
                action: [
                  "BOOT_COMPLETED",
                  "MY_PACKAGE_REPLACED",
                  "TIME_SET",
                  "TIMEZONE_CHANGED",
                ].map((a) => ({
                  $: { "android:name": "android.intent.action." + a },
                })),
              },
            ],
          },
        ];
        return mod;
      },
    ),
    (mod) => {
      const app = mod.modResults;
      const anchor = "PackageList(this).packages.apply {";
      if (!app.contents.includes(anchor))
        throw Error("Missing React package list");
      if (!app.contents.includes("add(TactilePackage())"))
        app.contents = app.contents.replace(
          anchor,
          anchor + "\n              add(TactilePackage())",
        );
      for (const file of [
        "Tactile.kt",
        "TrainingServices.kt",
        "Backup.kt",
        "Updates.kt",
      ])
        fs.copyFileSync(
          path.join(__dirname, file),
          path.join(path.dirname(app.path), file),
        );
      const res = path.join(
        mod.modRequest.platformProjectRoot,
        "app/src/main/res",
      );
      for (const dir of ["raw", "drawable", "xml"])
        fs.mkdirSync(path.join(res, dir), { recursive: true });
      fs.writeFileSync(
        path.join(res, "xml/update_paths.xml"),
        '<paths><cache-path name="release" path="updates/"/></paths>',
      );
      for (const file of fs
        .readdirSync(path.join(__dirname, "cues"))
        .filter((f) => f.endsWith(".ogg")))
        fs.copyFileSync(
          path.join(__dirname, "cues", file),
          path.join(res, "raw", file),
        );
      fs.writeFileSync(
        path.join(res, "drawable/ic_reminder.xml"),
        `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#ffffffff" android:pathData="M3,2h4v3h3V2h4v3h3V2h4v7l-4,3v5H7v-5L3,9zM5,19h14v3H5z"/></vector>`,
      );
      return mod;
    },
  );
