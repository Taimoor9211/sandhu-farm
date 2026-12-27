/* Lets the app open without the internet: its own files are kept on the device. Requests to the server (/api) are
   never touched here; the app keeps its own copy of those answers and its own queue of changes. */

const SHELL = "sandhu-farm-shell-v5";
const FILES = "sandhu-farm-files-v5";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/", "/sandhu-farm-logo.png", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/manifest.webmanifest"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => ![SHELL, FILES].includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const put = (name, request, response) => {
  if (response?.ok) {
    const copy = response.clone();
    caches.open(name)
      .then((cache) => cache.put(request, copy))
      .catch((error) => console.warn("Unable to cache response.", error));
  }
  return response;
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api")) return;

  // opening a page: the newest one if the network answers, otherwise the one kept
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => put(SHELL, "/", res))
        .catch(() => caches.match("/").then((hit) => hit ?? Response.error())),
    );
    return;
  }

  // built files have a hash in their name, so a kept one is always right
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((res) => put(FILES, request, res))));
    return;
  }

  // pictures, fonts, icons: show the kept one at once and refresh it behind
  event.respondWith(
    caches.match(request).then((hit) => {
      const fresh = fetch(request).then((res) => put(FILES, request, res)).catch(() => hit);
      return hit ?? fresh;
    }),
  );
});
