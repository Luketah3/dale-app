// ============================================
// SW.js - Service Worker para DALE+ PWA
// Cache estático, offline y Push Notifications con Firebase
// ============================================

const CACHE_NAME = "dale-pwa-v2";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./app.js",
  "./styles.css",
  "./firebase-config.js",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png",
  "https://raw.githubusercontent.com/Simonchuelo/DALE-/main/Logo.png"
];

// URLs de comercio del repo GitHub (para cachear)
const COMERCIO_IMGS = [
  "comercio-1.jpg", "comercio-2.jpg", "comercio-3.jpg",
  "comercio-4.jpg", "comercio-5.jpg", "comercio-6.jpg"
];
COMERCIO_IMGS.forEach(img => {
  STATIC_ASSETS.push(`https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/${img}`);
});

// Instalación: cachear assets estáticos
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activación: limpiar cachés viejas
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Estrategia: Cache First para assets estáticos, Network First para APIs
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Cache first para imágenes y assets estáticos
  if (url.origin === location.origin || url.hostname === "raw.githubusercontent.com") {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((resp) => {
          const respClone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, respClone));
          return resp;
        });
      })
    );
    return;
  }

  // Para el resto, intentar red y fallback a caché
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// ============================================
// PUSH NOTIFICATIONS (Firebase Cloud Messaging)
// ============================================

// Importar SDKs de Firebase para el Service Worker
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Inicializar Firebase en el Service Worker
firebase.initializeApp({
  apiKey: "AIzaSyDNxcJzstTVF3tyCXjT526-8GDKMLTamIM",
  authDomain: "dale-pwa.firebaseapp.com",
  projectId: "dale-pwa",
  storageBucket: "dale-pwa.firebasestorage.app",
  messagingSenderId: "1071332394209",
  appId: "1:1071332394209:web:603ff0dd45b26f061fa3a0"
});

const messaging = firebase.messaging();

// Manejar mensajes recibidos en segundo plano (app cerrada o en otra pestaña)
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

// Manejar clics en notificaciones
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

// Suscripción a push (llamada desde app.js vía postMessage)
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
