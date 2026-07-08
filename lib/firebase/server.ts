import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

export function getServerFirebaseApp() {
  if (!firebaseConfigured) {
    throw new Error("Firebase environment variables are not configured.");
  }

  const existing = getApps().find((app) => app.name === "voucher-flow-server");
  return existing ?? initializeApp(firebaseConfig, "voucher-flow-server");
}

export function getServerFirestore() {
  return getFirestore(getServerFirebaseApp());
}

export function getServerAuth() {
  return getAuth(getServerFirebaseApp());
}
