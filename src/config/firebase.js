import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAUEbJ93lrWx9cgbkmeWUrY40_zGpVAa4I",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "montemor-planejados.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "montemor-planejados",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "montemor-planejados.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "288786358631",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:288786358631:web:b44b52b16db73ef6ab0fc2",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
