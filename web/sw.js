// The build supplies a revision and a closed list of local assets.
const prefix = "easydebut:" + self.registration.scope + ":";
const name = prefix + revision;
const root = new URL("./", self.registration.scope);
const files = new Set(assets.map((path) => new URL(path, root).href));

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      // Keep the previous worker active if even one resource is unavailable.
      await cache.addAll(
        [...files].map((url) => new Request(url, { cache: "reload" })),
      );
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== root.origin) return;
  if (
    request.mode === "navigate" &&
    (url.pathname === root.pathname ||
      url.pathname === root.pathname + "index.html")
  ) {
    url.href = new URL("index.html", root).href;
  }
  if (!files.has(url.href)) return;
  event.respondWith(
    (async () => {
      const cached = await (await caches.open(name)).match(url.href);
      return cached || fetch(request);
    })(),
  );
});
