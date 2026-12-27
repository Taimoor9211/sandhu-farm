import { useSyncExternalStore } from "react";

/* Whether the app is locked. Kept on the phone, so closing and reopening the app keeps it locked; the PIN opens it.
   It locks itself after a few idle minutes, or when the app was in the background for a while. */

const KEY = "sandhu-farm:locked";
const MINUTES_KEY = "sandhu-farm:auto-lock";
const subs = new Set();
const emit = () => subs.forEach((s) => s());

export const isLocked = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
export function setLocked(locked) {
  try {
    localStorage.setItem(KEY, locked ? "1" : "0");
  } catch {
    /* private mode */
  }
  emit();
}
export const useLocked = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), isLocked, () => false);

/** Minutes of no use before locking: "1", "5", "15", "30" or "off". */
export const autoLockMinutes = () => {
  try {
    return localStorage.getItem(MINUTES_KEY) ?? "5";
  } catch {
    return "5";
  }
};
export function setAutoLockMinutes(v) {
  try {
    localStorage.setItem(MINUTES_KEY, v);
  } catch {
    /* private mode */
  }
  emit();
}
export const useAutoLock = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), autoLockMinutes, () => "5");
