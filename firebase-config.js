// ============================================
// Configuración de Firebase - DALE+ PWA
// Proyecto: dale-pwa
// ============================================

const firebaseConfig = {
  apiKey: "AIzaSyDNxcJzstTVF3tyCXjT526-8GDKMLTamIM",
  authDomain: "dale-pwa.firebaseapp.com",
  projectId: "dale-pwa",
  storageBucket: "dale-pwa.firebasestorage.app",
  messagingSenderId: "1071332394209",
  appId: "1:1071332394209:web:603ff0dd45b26f061fa3a0"
};

// Clave pública VAPID para notificaciones push
// Obtenerla en: Firebase Console → Configuración del proyecto → Cloud Messaging → Credenciales de Push
const VAPID_PUBLIC_KEY = "BGt3Zm8L8xXPmuP43QDXIw_jFc9b0gt7YM8MWp9PbxEZQ8Bva-iU_c2abELx8Gsig_4370SOCaWtrincpBZKEeI";

// Modo demo: si no hay Firebase configurado, usa localStorage
const FIREBASE_ENABLED = firebaseConfig.apiKey !== "TU_API_KEY_REAL" && firebaseConfig.apiKey !== "";

export { firebaseConfig, VAPID_PUBLIC_KEY, FIREBASE_ENABLED };
