// ============================================
// SW.js - Service Worker para DALE+ PWA
// Cache rápido (Stale-While-Revalidate + Cache First), offline y Push FCM
// ============================================

const CACHE_NAME = "dale-pwa-v3";
const RUNTIME_CACHE = "dale-runtime-v3";

// Shell local crítico: pequeño y atómico para instalar rápido y no fallar
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./app.js",
  "./styles.css",
  "./firebase-config.js",
  "./firebase-init.js"
];

// Recursos externos versionados e imágenes (precarga best-effort sin bloquear install)
const EXTERNAL_ASSETS = [
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/Logo.png",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-1.jpg",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-2.jpg",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-3.jpg",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-4.jpg",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-5.jpg",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-6.jpg"
];

const IMMUTABLE_HOSTS = new Set([
  "unpkg.com",
  "www.gstatic.com",
  "raw.githubusercontent.com"
]);

const MAX_RUNTIME_ENTRIES = 120;

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    await Promise.all(keys.slice(0, keys.length - maxItems).map(k => cache.delete(k)));
  }
}

// Instalación: cachear shell crítico + warm-up no bloqueante de externos
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(APP_SHELL);
        // No bloquear ni hacer fallar la instalación si un recurso externo tarda o falla
        await Promise.allSettled(
          EXTERNAL_ASSETS.map((url) => cache.add(url))
        );
      })
      .then(() => self.skipWaiting())
  );
});

// Activación: limpiar cachés viejas
self.addEventListener("activate", (event) => {
  const keep = new Set([CACHE_NAME, RUNTIME_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Estrategias de caché optimizadas para velocidad
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // 1) App shell local: Stale-While-Revalidate (arranque instantáneo + actualización en segundo plano)
  if (url.origin === location.origin) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) {
              cache.put(req, resp.clone());
            }
            return resp;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || caches.match("./index.html");
      })
    );
    return;
  }

  // 2) Librerías CDN versionadas e imágenes GitHub: Cache First (0ms en visitas repetidas)
  if (IMMUTABLE_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && (resp.ok || resp.type === "opaque")) {
            const respClone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, respClone));
          }
          return resp;
        });
      })
    );
    return;
  }

  // 3) Tiles del mapa (OpenStreetMap): Cache First con límite de entradas
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((resp) => {
            if (resp && (resp.ok || resp.type === "opaque")) {
              cache.put(req, resp.clone()).then(() => trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES));
            }
            return resp;
          }).catch(() => cached);
        })
      )
    );
    return;
  }

  // 4) Resto de peticiones (APIs/Firebase): Network First con fallback a caché
  event.respondWith(
    fetch(req).catch(() => caches.match(req))
  );
});

// ============================================
// PUSH NOTIFICATIONS (Firebase Cloud Messaging)
// ============================================

importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDNxcJzstTVF3tyCXjT526-8GDKMLTamIM",
  authDomain: "dale-pwa.firebaseapp.com",
  projectId: "dale-pwa",
  storageBucket: "dale-pwa.firebasestorage.app",
  messagingSenderId: "1071332394209",
  appId: "1:1071332394209:web:603ff0dd45b26f061fa3a0"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[sw.js] Mensaje recibido en segundo plano:', payload);

  const notificationTitle = payload.notification?.title || 'DALE+';
  const notificationOptions = {
    body: payload.notification?.body || 'Tenés una nueva notificación',
    icon: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',
    badge: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',
    vibrate: [100, 50, 100],
    data: {
      url: payload.notification?.click_action || './index.html#notificaciones'
    }
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || './index.html#notificaciones';
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(url.split("?")[0]) && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SUBSCRIBE_PUSH") {
    subscribeToPush().then((subscription) => {
      event.ports[0].postMessage({ subscription });
    }).catch((err) => {
      event.ports[0].postMessage({ error: err.message });
    });
  }
});

async function subscribeToPush() {
  const registration = await self.registration;
  const vapidKey = "BGt3Zm8L8xXPmuP43QDXIw_jFc9b0gt7YM8MWp9PbxEZQ8Bva-iU_c2abELx8Gsig_4370SOCaWtrincpBZKEeI";
  return await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidKey)
  });
}

function urlBase64ToUint8Array(base64String) {
  if (!base64String) return new Uint8Array(0);
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
