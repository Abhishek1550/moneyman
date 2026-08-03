import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
  signInAnonymously,
  onAuthStateChanged,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Fill these in from your Firebase project settings:
// Firebase console -> Project settings -> General -> Your apps -> SDK setup and configuration
const firebaseConfig = {
  apiKey: "AIzaSyCezZyO9Yi0Rf6J-tDWdHsphqvxrphmBvo",
  authDomain: "moneyman-070820.firebaseapp.com",
  projectId: "moneyman-070820",
  storageBucket: "moneyman-070820.firebasestorage.app",
  messagingSenderId: "1033292712912",
  appId: "1:1033292712912:web:1d2d86a1a3f0715ccfc7d5",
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
