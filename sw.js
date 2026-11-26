const CACHE_NAME = "agendaku-cache-v3";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

// Install: simpan aset utama ke cache agar bisa dibuka offline
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

// Activate: bersihkan cache versi lama
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// Fetch (Network-First): selalu ambil versi terbaru saat online,
// lalu gunakan cache jika sedang offline.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});

// Klik notifikasi atau tombol aksi pada notifikasi
self.addEventListener("notificationclick", (event) => {
  const notifData = event.notification.data || {};
  const taskId = notifData.taskId;
  const action = event.action;

  event.notification.close();

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        if (clients.length > 0) {
          const client = clients[0];
          if (action === "mark-done" && taskId) {
            client.postMessage({ type: "MARK_DONE", taskId });
          }
          return client.focus();
        }

        const targetUrl =
          action === "mark-done" && taskId
            ? `./index.html?markDone=${encodeURIComponent(taskId)}`
            : "./index.html";
        return self.clients.openWindow(targetUrl);
      })
  );
});
