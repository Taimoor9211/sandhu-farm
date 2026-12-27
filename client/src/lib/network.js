import { useSyncExternalStore } from "react";

/* Whether the server can be reached right now. The browser's own online flag is only half the story (a
   router can be up while the internet is not), so a failed request also counts as being offline. */

let online = typeof navigator === "undefined" ? true : navigator.onLine;
const subs = new Set();
const emit = () => subs.forEach((s) => s());

export const isOnline = () => online;
export function setOnline(next) {
  if (next === online) return;
  online = next;
  emit();
}
export const onNetworkChange = (fn) => (subs.add(fn), () => subs.delete(fn));

if (typeof window !== "undefined") {
  window.addEventListener("online", () => setOnline(true));
  window.addEventListener("offline", () => setOnline(false));
}

export const useOnline = () =>
  useSyncExternalStore(
    (f) => onNetworkChange(f),
    () => online,
    () => true,
  );
