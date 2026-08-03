import { createContext, useContext, useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { onAuthStateChanged } from "firebase/auth";
import { auth, authReady } from "./firebase";
import { runRecurringBackfill } from "./recurring";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [uid, setUid] = useState(null);
  const [email, setEmail] = useState(null);

  useEffect(() => {
    authReady.then(async (resolvedUid) => {
      await runRecurringBackfill(resolvedUid);
      setUid(resolvedUid);
      setEmail(auth.currentUser?.email || null);
    });

    // Keeps uid/email in sync afterwards - covers linking an email to this
    // device's account, and signing in as a different (previously-linked)
    // account to recover data on a new device.
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        setUid(user.uid);
        setEmail(user.email || null);
      }
    });
  }, []);

  if (!uid) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <AuthContext.Provider value={{ uid, email }}>{children}</AuthContext.Provider>;
}

export function useUid() {
  return useContext(AuthContext)?.uid;
}

export function useAuthEmail() {
  return useContext(AuthContext)?.email ?? null;
}
