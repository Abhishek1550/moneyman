import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
  signInAnonymously,
  onAuthStateChanged,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Values come from env vars (see .env.example) rather than being hardcoded,
// mainly so this repo can be public without GitHub's secret scanner flagging
// the apiKey-shaped string - the config itself isn't sensitive (Firebase's
// real access control is the Firestore security rules, not this object).
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);

// Resolves with the signed-in user's uid. There is no login screen: every
// install of the app is signed in anonymously so its data is private to
// that install and scoped under users/{uid}/... in Firestore.
export const authReady = new Promise((resolve) => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user) {
      unsubscribe();
      resolve(user.uid);
    } else {
      signInAnonymously(auth).catch((err) => {
        console.error("Anonymous sign-in failed", err);
      });
    }
  });
});
