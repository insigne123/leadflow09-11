// src/lib/firebase.client.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

function readFirebaseConfig() {
  // 1) Preferimos NEXT_PUBLIC_* (dev/local)
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (apiKey) {
    return {
      apiKey,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
    };
  }

  // 2) En App Hosting, usamos FIREBASE_WEBAPP_CONFIG (JSON)
  const raw = process.env.FIREBASE_WEBAPP_CONFIG;
  if (!raw) {
    throw new Error('[firebase.client] No Firebase config found. Set NEXT_PUBLIC_* or FIREBASE_WEBAPP_CONFIG');
  }
  const parsed = JSON.parse(raw);
  return {
    apiKey: parsed.apiKey,
    authDomain: parsed.authDomain,
    projectId: parsed.projectId,
    storageBucket: parsed.storageBucket,
    messagingSenderId: parsed.messagingSenderId,
    appId: parsed.appId,
  };
}

const firebaseConfig = readFirebaseConfig();

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence);

export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);