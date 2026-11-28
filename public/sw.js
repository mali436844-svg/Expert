const CACHE = "aj-saloon-shell-v7";
const CORE = ["/", "/offline.html", "/manifest.webmanifest", "/pwa-icon/192", "/pwa-icon/512"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch("/", { cache: "reload" });
      if (response.ok) {
        const html = await response.clone().text();
        await cache.put("/", response);
        const assets = [...html.matchAll(/(?:src|href)="(\/_next\/[^"]+)"/g)].map((match) => match[1]);
        await Promise.allSettled([...new Set(assets)].map(async (asset) => {
          const assetResponse = await fetch(asset);
          if (assetResponse.ok) await cache.put(asset, assetResponse);
        }));
      }
    } catch {
      // Allow install to proceed with core fallback if initial shell fetch fails
    }
    await Promise.allSettled(CORE.filter((url) => url !== "/").map(async (url) => {
      const res = await fetch(url, { cache: "reload" });
      if (res.ok) await cache.put(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("aj-saloon-shell-") && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (windows[0]) {
      await windows[0].focus();
      if ("navigate" in windows[0]) await windows[0].navigate("/");
    } else await self.clients.openWindow("/");
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && url.pathname === "/") {
          const cache = await caches.open(CACHE);
          await cache.put("/", response.clone());
        }
        if (response.status >= 500) {
          return (await caches.match("/")) || (await caches.match("/offline.html")) || response;
        }
        return response;
      } catch {
        return (await caches.match("/")) || (await caches.match("/offline.html")) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return new Response("Offline asset unavailable", { status: 503, headers: { "Content-Type": "text/plain" } });
    }
  })());
});
