// The Android build uses its native installer and notification settings.
export const useWebUpdate = () => false;
export const browserApp = false;
export function InstallBanner(_: { open: () => void }) {
  return null;
}
export function InstallPage(_: { backups: () => void }) {
  return null;
}
