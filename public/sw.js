/* DebtPay Service Worker
 * - Offline shell caching for fast mobile startup
 * - Web Share Target POST interception to store shared receipt files locally in IndexedDB
 *   before redirecting to /share (with server-side route fallback at /api/share-target)
 */

const SHELL_CACHE = "debtpay-shell-v1";
const SHARE_DB_NAME = "debtpay-share-target";
const SHARE_STORE_NAME = "incoming";
const SHARE_KEY = "latest";

const PRECACHE_URLS = [
  "/",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

function openShareDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SHARE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveIncomingShare(payload) {
  const db = await openShareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SHARE_STORE_NAME, "readwrite");
    const store = tx.objectStore(SHARE_STORE_NAME);
    store.put(payload, SHARE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // 1. Handle Web Share Target POST locally when SW is active
  if (
    event.request.method === "POST" &&
    url.origin === self.location.origin &&
    url.pathname === "/api/share-target"
  ) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const title = String(formData.get("title") || "").trim();
          const text = String(formData.get("text") || "").trim();
          const sharedUrl = String(formData.get("url") || "").trim();

          const files = formData
            .getAll("media")
            .filter((entry) => entry && typeof entry === "object" && "arrayBuffer" in entry);

          const file = files[0] || null;

          if (file) {
            const buffer = await file.arrayBuffer();
            await saveIncomingShare({
              kind: "file",
              name: file.name || "shared-receipt",
              type: file.type || "application/octet-stream",
              size: file.size || buffer.byteLength,
              buffer,
              title,
              text,
              url: sharedUrl,
              receivedAt: Date.now(),
            });
            return Response.redirect("/share?source=sw", 303);
          }

          // Text-only share: save for informational display only (never treated as valid proof)
          await saveIncomingShare({
            kind: "text_only",
            name: null,
            type: null,
            size: 0,
            buffer: null,
            title,
            text,
            url: sharedUrl,
            receivedAt: Date.now(),
          });
          return Response.redirect("/share?source=sw_text", 303);
        } catch (err) {
          // If client-side interception fails, fall back cleanly to the server route
          try {
            return await fetch(event.request);
          } catch {
            return Response.redirect("/share?error=share_failed", 303);
          }
        }
      })()
    );
    return;
  }

  // Only cache safe GET requests for same-origin static assets & shell
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // Never cache API responses or admin routes
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) {
    return;
  }

  // Static assets: stale-while-revalidate
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/qris-default.jpg"
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const fetched = fetch(event.request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(SHELL_CACHE).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
    return;
  }

  // HTML navigations: network first with cached homepage fallback when offline
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        return caches.match("/");
      })
    );
  }
});
