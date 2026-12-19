import { NativeModules, Platform, Vibration } from "react-native";
import type { Theme } from "./theme";
export function pulse(theme: Theme, error = false) {
  if (!theme.vibration || Platform.OS !== "android") return;
  const motor = NativeModules.EasyDebutTactile;
  if (motor) {
    motor.pulse(theme.strength, error);
    return;
  }
  const ms = [12, 24, 40][theme.strength];
  Vibration.vibrate(error ? [0, ms, 53, ms] : ms);
}
