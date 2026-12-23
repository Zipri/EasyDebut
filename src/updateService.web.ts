// The APK installer is unavailable in browsers. Only the local UI test build
// supplies a simulated device with controllable downloads and permissions.
import type { Release } from "./releases";
declare const __TEST_ANDROID_UPDATES__: boolean;
const device =
  typeof __TEST_ANDROID_UPDATES__ !== "undefined" && __TEST_ANDROID_UPDATES__
    ? (window as any).testAndroidUpdates
    : null;
export const supportsUpdates = !!device;
export const progress = (): Promise<number> => device.progress();
export const prepare = (r: Release): Promise<boolean> => device.prepare(r);
export const install = (r: Release): Promise<"permission" | "opened"> =>
  device.install(r);
