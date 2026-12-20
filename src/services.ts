import { NativeModules, Platform } from "react-native";
import type { Theme } from "./theme";
const service = NativeModules.TrainingServices;
export type Cue = "place" | "take" | "castle" | "finish" | "miss";
export function sound(theme: Theme, cue: Cue) {
  if (!theme.sound || !theme.volume || (cue === "miss" && !theme.errorSound))
    return;
  service?.play(cue, theme.volume / 100);
}
export function clock(minute: number) {
  return [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export async function permission() {
  if (!service || Platform.OS !== "android") return false;
  if (Number(Platform.Version) < 33) return true;
  const { PermissionsAndroid } =
    require("react-native") as typeof import("react-native");
  const key = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  return (
    (await PermissionsAndroid.check(key)) ||
    (await PermissionsAndroid.request(key)) ===
      PermissionsAndroid.RESULTS.GRANTED
  );
}
export async function pickTime(current: number): Promise<number | null> {
  return service?.pickTime(current) ?? null;
}
export async function syncReminder(
  enabled: boolean,
  minute: number,
  done: boolean,
): Promise<boolean> {
  return service?.reminders(enabled, minute, done) ?? false;
}
