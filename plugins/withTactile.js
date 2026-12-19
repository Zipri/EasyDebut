const { withMainApplication } = require("expo/config-plugins");
const path = require("node:path"),
  fs = require("node:fs");
module.exports = (config) =>
  withMainApplication(config, (mod) => {
    const app = mod.modResults;
    const anchor = "PackageList(this).packages.apply {";
    if (!app.contents.includes(anchor))
      throw Error("Missing React package list");
    if (!app.contents.includes("add(TactilePackage())"))
      app.contents = app.contents.replace(
        anchor,
        anchor + "\n              add(TactilePackage())",
      );
    fs.copyFileSync(
      path.join(__dirname, "Tactile.kt"),
      path.join(path.dirname(app.path), "Tactile.kt"),
    );
    return mod;
  });
