import { NativeModules, Platform, Vibration } from "react-native";
import type { Theme } from "./theme";
import { pattern, Signal } from "./feedback";
export function pulse(theme: Theme, event: Signal = "correct", steps = 1) {
  const effect = pattern(theme, event, steps);
  if (!effect) return;
  const { ms, amplitude, count, gap } = effect;
  if (Platform.OS === "web") {
    navigator.vibrate?.(
      Array.from({ length: 2 * count - 1 }, (_, i) => (i % 2 ? gap : ms)),
    );
    return;
  }
  if (Platform.OS !== "android") return;
  const motor = NativeModules.EasyDebutTactile;
  if (motor) {
    motor.pulse(ms, amplitude, count, gap);
    return;
  }
  if (count === 1) Vibration.vibrate(ms);
  else
    Vibration.vibrate(
      Array.from({ length: 2 * count }, (_, i) =>
        i === 0 ? 0 : i % 2 ? ms : gap,
      ),
    );
}
