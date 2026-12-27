import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getToken, request, unreachable } from "./api";
import { isOnline, onNetworkChange } from "./network";
import { objectId } from "./objectId";

/* Changes made while there is no internet. They are kept on this phone, in order, and sent by themselves as soon as
   the connection is back. Every one carries an Idempotency-Key, so a change the server did receive (but whose answer
   was lost on the way) is never written twice. Changes the server refuses when they finally arrive (say the month
   was closed meanwhile) are kept aside under "Could not sync", never silently dropped. */

const KEY = "sandhu-farm:queue";
const FAILED_KEY = "sandhu-farm:queue-failed";
const load = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? [];
  } catch {
    return [];
  }
};
let items = load(KEY);
let failed = load(FAILED_KEY);
let syncing = false;
let state = { items, failed, syncing };
const subs = new Set();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
    localStorage.setItem(FAILED_KEY, JSON.stringify(failed));
  } catch {
    /* storage full: the change stays in memory until the app is closed */
  }
  state = { items, failed, syncing };
  subs.forEach((s) => s());
};

const uuid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Sends a change. Without internet it is kept for later and `{ queued: true, ... }` comes back so the screen can
 * carry on as if it worked. Anything the server answers, even "no", is returned or thrown as usual.
 * `meta` is what the waiting list shows: { kind: "expense" | "category" | ..., title, amount, category }.
 * A new record (POST to a list) gets its id here, so later offline changes can point at it.
 */
export async function send(method, path, body = {}, meta = {}) {
  const isCreate = method === "POST" && /^\/(expenses|categories|workers)$/.test(path);
  const payload = isCreate && !body._id ? { ...body, _id: objectId() } : body;
  const id = uuid();
  const keep = () => {
    items = [...items, { id, method, path, body: payload, meta, at: Date.now() }];
    save();
    return { queued: true, ...payload };
  };
  if (!isOnline() || !getToken()) return keep();
  try {
    return await request(method, path, { body: payload, headers: { "Idempotency-Key": id } });
  } catch (err) {
    if (!unreachable(err)) throw err;
    return keep();
  }
}

/** Sends what is waiting, oldest first. Stops at the first sign the server cannot be reached. */
export async function flush() {
  if (syncing || !items.length || !getToken()) return;
  syncing = true;
  save();
  let sent = 0;
  try {
    while (items.length) {
      const next = items[0];
      try {
        await request(next.method, next.path, { body: next.body, headers: { "Idempotency-Key": next.id } });
        sent++;
      } catch (err) {
        if (unreachable(err) || err.status === 401) break;
        // the same record already on the server: it arrived before, nothing is lost
        const duplicate = err.status === 409 && err.details?.some((d) => d.message === "duplicate");
        if (!duplicate) failed = [...failed, { ...next, error: err.message }];
      }
      items = items.slice(1);
      save();
    }
  } finally {
    syncing = false;
    save();
  }
  if (sent) {
    toast.success(`${sent} offline ${sent === 1 ? "entry" : "entries"} synced`, { description: failed.length ? `${failed.length} could not be synced: see Rozana kharcha.` : "Everything is up to date." });
    window.dispatchEvent(new Event("sandhu-farm:synced"));
  } else if (failed.length) {
    window.dispatchEvent(new Event("sandhu-farm:synced"));
  }
}

export const dropFailed = (id) => {
  failed = failed.filter((f) => f.id !== id);
  save();
};
export const discardAll = () => {
  items = [];
  failed = [];
  save();
};
export const pendingCount = () => items.length;

const subscribe = (f) => (subs.add(f), () => subs.delete(f));
/** { items, failed, syncing } */
export const useQueue = () => useSyncExternalStore(subscribe, () => state, () => state);

/** New records still waiting to be sent to `path` ("/categories", "/workers", "/expenses"), as the server would list them. */
export const pendingCreates = (list, path) => list.filter((q) => q.method === "POST" && q.path === path).map((q) => ({ ...q.body, pending: true }));

// try again when the connection returns, and now and then while anything is waiting
onNetworkChange(() => {
  if (isOnline()) setTimeout(flush, 500);
});
if (typeof window !== "undefined") {
  setInterval(() => {
    if (items.length && !syncing) flush();
  }, 20_000);
  if (items.length) setTimeout(flush, 3000);
}
