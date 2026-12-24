import type { Theme } from "./theme";
const sources = {
  place: require("../web/cues/place.wav"),
  take: require("../web/cues/take.wav"),
  castle: require("../web/cues/castle.wav"),
  finish: require("../web/cues/finish.wav"),
  miss: require("../web/cues/miss.wav"),
} as const;
export type Cue = keyof typeof sources;
let context: AudioContext | undefined;
const buffers = new Map<Cue, Promise<AudioBuffer>>();
// Safari requires a gesture to resume audio, even when the move lands later.
function unlock() {
  try {
    context ??= new AudioContext();
    if (context.state !== "running") void context.resume().catch(() => {});
  } catch {
    /* Sound is optional. */
  }
}
for (const type of ["pointerdown", "touchend", "keydown"])
  window.addEventListener(type, unlock, { capture: true, passive: true });
export function sound(theme: Theme, cue: Cue) {
  if (!theme.sound || !theme.volume || (cue === "miss" && !theme.errorSound))
    return;
  const audio = context;
  if (!audio) return;
  if (!buffers.has(cue)) {
    const bytes = Uint8Array.from(atob(sources[cue].split(",")[1]), (s) =>
      s.charCodeAt(0),
    );
    buffers.set(cue, audio.decodeAudioData(bytes.buffer));
  }
  buffers
    .get(cue)!
    .then((buffer) => {
      if (audio.state !== "running") return;
      const source = audio.createBufferSource(),
        gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = theme.volume / 100;
      source.connect(gain);
      gain.connect(audio.destination);
      source.start();
    })
    .catch(() => buffers.delete(cue));
}
export const clock = (minute: number) =>
  [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
export async function permission() {
  return false;
}
export async function pickTime() {
  return null;
}
export async function syncReminder() {
  return false;
}
