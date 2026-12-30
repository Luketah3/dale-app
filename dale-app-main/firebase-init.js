// ============================================
// firebase-init.js - Inicialización de Firebase
// Se carga después de los SDKs de Firebase y antes de app.js
// ============================================

import { firebaseConfig } from './firebase-config.js';

// Inicializar Firebase solo si no está ya inicializado
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
  console.log('✅ Firebase inicializado correctamente');
}

// Hacer disponibles las instancias globalmente para app.js
window.firebaseAuth = firebase.auth();
window.firebaseDb = firebase.firestore();
window.firebaseMessaging = firebase.messaging();
