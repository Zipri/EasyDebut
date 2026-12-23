import { NativeModules, Platform } from "react-native";
import { Release } from "./releases";
const native = NativeModules.EasyDebutUpdates;
export const supportsUpdates = Platform.OS === "android" && !!native;
export const progress = (): Promise<number> => native.progress();
export const prepare = (r: Release): Promise<boolean> =>
  native.prepare(r.version, r.versionCode, r.size, r.sha256);
export const install = (r: Release): Promise<"permission" | "opened"> =>
  native.install(r.version, r.versionCode, r.size, r.sha256);
