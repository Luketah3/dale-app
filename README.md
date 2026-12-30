# DALE+ PWA - Aplicación Web Progresiva

App funcional para comercios de cercanía y vecinos, con:
- ✅ Registro/login de usuarios (cliente / dueño de comercio)
- ✅ Mapa interactivo con comercios cercanos (OpenStreetMap, sin API key)
- ✅ Fotos reales de comercios desde el repositorio GitHub
- ✅ Promociones vigentes con descuentos
- ✅ Seguir/dejar de seguir comercios
- ✅ Notificaciones push reales (Push API + VAPID)
- ✅ Planes de pago mensuales (Barrio+, Local, Premium)
- ✅ Sincronización con Firebase (Auth + Firestore)
- ✅ Modo oscuro / claro
- ✅ Instalable como app nativa en Android (PWA)
- ✅ Funciona sin conexión (Service Worker)

## Estructura de archivos

```
DALE-PWA/
├── index.html          # Interfaz completa (todas las vistas)
├── app.js              # Lógica de negocio
├── styles.css          # Estilos CSS
├── manifest.json       # Configuración PWA (instalable)
├── sw.js               # Service Worker (offline + push)
├── firebase-config.js  # Configuración Firebase (opcional)
└── README.md
```

## Imágenes utilizadas

Todas las fotos de comercios y el logo se cargan directamente desde tu repositorio GitHub:
- `https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-1.jpg` ... `comercio-6.jpg`
- `https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png`
- `https://raw.githubusercontent.com/Simonchuelo/DALE-/main/Logo.png`

No necesitás descargar nada manualmente.

## Cómo probar en localhost

1. Descargá/cloná esta carpeta en tu PC.
2. Usá una extensión tipo **"Live Server"** en VS Code, o servilo con cualquier servidor local (por ejemplo `python -m http.server 8000`).
3. Abrí `http://localhost:8000/index.html` en Chrome.
4. En Android: Chrome te mostrará "Instalar DALE+" en la barra de direcciones, o podés ir al menú ⋮ → "Agregar a pantalla de inicio".

> **Importante:** Los Service Workers y las notificaciones push requieren que la página se sirva por **HTTP localhost** o **HTTPS**. No sirve abrir el archivo `.html` directamente con `file://`.

## Desplegar en producción (gratis)

### Opción A: GitHub Pages
1. Creá un repositorio en GitHub.
2. Subí los archivos de esta carpeta.
3. En Configuración → Pages, activá GitHub Pages desde la rama `main`.
4. Tu app estará en `https://tu-usuario.github.io/tu-repo/`.

### Opción B: Netlify (recomendado)
1. Entrá a https://netlify.com
2. Arrastrá la carpeta `DALE-PWA` al área de despliegue.
3. Obtendrás una URL con HTTPS automáticamente.

### Opción C: Vercel
1. Entrá a https://vercel.com
2. Conectá tu repositorio de GitHub o subí los archivos directamente.

---

## Configuración avanzada

### 1. Firebase (sincronización en la nube real)

Por defecto la app usa `localStorage` (funciona sin configurar nada). Para sincronizar usuarios y datos entre dispositivos:

1. Creá un proyecto en https://console.firebase.google.com
2. Agregá una aplicación Web y copiá la configuración (`apiKey`, `authDomain`, etc.)
3. Editá `firebase-config.js` y reemplazá los valores placeholder:

```javascript
const firebaseConfig = {
  apiKey: "TU_API_KEY_REAL",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto-id",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};
```

4. En Firebase Console → **Authentication** → habilitá "Email/Password".
5. En **Firestore Database** → creá una base de datos en modo prueba.

### 2. Notificaciones push reales (VAPID)

Para que las notificaciones lleguen incluso cuando la app está cerrada:

1. Generá claves VAPID:
   - Usá una herramienta como https://github.com/dwyl/hapi-vapid o comandos de línea.
   - O usá Firebase Cloud Messaging (más sencillo).

2. Si usás VAPID directo, reemplazá la clave pública en `sw.js` y `app.js`:
   ```javascript
   const VAPID_PUBLIC_KEY = "TU_CLAVE_PUBLICA_VAPID";
   ```

3. Necesitarás un servidor backend que reciba las suscripciones Push y envíe las notificaciones. La app ya guarda la suscripción en `localStorage` (`dale_suscripcion_push`).

### 3. Pagos reales

El flujo de pago actualmente simula una aprobación exitosa y guarda el pago en `localStorage` (y en Firestore si configurás Firebase).

Para conectar una pasarela real (Mercado Pago, Stripe, PayPal):
- Reemplazá la función `procesarPago()` en `app.js` con el SDK de la pasarela elegida.
- Guardá el `payment_id` y el estado real en Firestore.

---

## Cómo funciona cada módulo

| Módulo | Archivo | Descripción |
|--------|---------|-------------|
| Autenticación | `app.js` | Login/registro con Firebase o localStorage |
| Comercios | `app.js` | Carga desde localStorage con fotos de GitHub |
| Mapa | `app.js` + Leaflet | Mapa interactivo con marcadores de comercios |
| Seguir comercios | `app.js` | Agregar/quitar de favoritos y recibir sus notificaciones |
| Notificaciones | `sw.js` + `app.js` | Push API + notificaciones nativas del navegador |
| Planes | `app.js` | 3 planes (Barrio+, Local, Premium) con precios |
| Pagos | `app.js` | Simulación de pago mensual con guardado de comprobante |
| Sincronización | `firebase-config.js` | Firebase Auth + Firestore (opcional) |
| Offline | `sw.js` | Service Worker cachea assets y funciona sin internet |

---

## Créditos

- Fotos de comercios y logo: repositorio https://github.com/Simonchuelo/DALE-
- Mapa: OpenStreetMap (libre, sin API key)
- Estilos: CSS personalizado inspirado en la paleta DALE+
