// ⚠️ PEGA AQUÍ LA CONFIGURACIÓN DE TU PROYECTO DE FIREBASE
// (Firebase → Configuración del proyecto → Tus apps → App web → firebaseConfig)
// Si lo dejas vacío, el juego funciona en "modo de prueba local" (solo en un mismo navegador).
export const firebaseConfig = {
  apiKey: "AIzaSyAsM0IkAWTQzNa5pEKbFqCAIIDJS0GOFrQ",
  authDomain: "tablero-criollo.firebaseapp.com",
  databaseURL: "https://tablero-criollo-default-rtdb.firebaseio.com",
  projectId: "tablero-criollo",
  storageBucket: "tablero-criollo.firebasestorage.app",
  messagingSenderId: "578754975618",
  appId: "1:578754975618:web:8b3feac5f038b29bc7a19b",
};

// Servidores para el chat de voz. Los STUN gratuitos funcionan en la mayoría de redes WiFi.
// Si la voz no conecta con datos móviles, agrega aquí un servidor TURN (por ejemplo de metered.ca).
export const iceServers = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
];

export const APP_NAME = "Tablero Criollo";
