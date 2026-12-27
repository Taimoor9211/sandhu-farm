/* A small copy of what the server last said, kept in the browser's own database, so the app can open and be used
   when the internet is down. Nothing here is the truth: the server always wins when it can be reached. */

const DB = "sandhu-farm-cache";
const STORE = "answers";

let opening;
const open = () =>
  (opening ??= new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no indexedDB"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch((err) => {
    opening = undefined;
    throw err;
  }));

const run = async (mode, fn) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(out?.result);
    tx.onerror = () => reject(tx.error);
  });
};

/** Never throws: a cache that cannot be used simply means "no copy". */
export const cacheGet = (key) => run("readonly", (s) => s.get(key)).catch(() => undefined);
export const cachePut = (key, value) => run("readwrite", (s) => s.put(value, key)).catch(() => {});
export const cacheClear = () => run("readwrite", (s) => s.clear()).catch(() => {});
