/*
 * Does one thing: the page in OFFLINE_PAGE can be opened without a network. The rules are few on purpose, so that an old
 * version of the app can never linger:
 *  - Pages always come from the network first. Only OFFLINE_PAGE is saved, and only shown when the network is gone.
 *  - Files under /assets/ and /icons/ never change under the same name and are read from the cache first.
 *  - Everything else, and all traffic to other addresses (the database), is left alone.
 * There is no time limit: a slow network is not the same as none, and must not give an old page.
 */
const CACHE = "app-offline-v1";
const OFFLINE_PAGE = "/offline";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "reset-cache") return;
  const port = event.ports[0];
  event.waitUntil(caches.delete(CACHE).then(() => port && port.postMessage("done")));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(networkFirst(event, url));
  else if (/^\/(assets|icons)\//.test(url.pathname)) event.respondWith(cacheFirst(event));
});

async function networkFirst(event, url) {
  const isOfflinePage = url.pathname === OFFLINE_PAGE;
  try {
    const response = await fetch(event.request);
    if (isOfflinePage && response.ok) event.waitUntil(remember(OFFLINE_PAGE, response.clone()));
    return response;
  } catch (error) {
    if (!isOfflinePage) return Response.redirect(new URL(OFFLINE_PAGE, url.origin).href, 302);
    const saved = await (await caches.open(CACHE)).match(OFFLINE_PAGE, { ignoreVary: true });
    if (saved) return saved;
    throw error;
  }
}

async function cacheFirst(event) {
  const saved = await (await caches.open(CACHE)).match(event.request, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(event.request);
  // Only real files: an error or the app's fallback page (HTML) must not stay under the name of a file.
  const type = response.headers.get("content-type") || "";
  if (response.status === 200 && !type.includes("text/html"))
    event.waitUntil(remember(event.request, response.clone()));
  return response;
}

async function remember(key, response) {
  try {
    await (await caches.open(CACHE)).put(key, response);
  } catch (error) {
    // Full storage: the page works anyway, only not without a network.
  }
}
