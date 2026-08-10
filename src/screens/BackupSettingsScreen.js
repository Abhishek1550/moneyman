import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { useAuthEmail } from "../lib/AuthContext";
import { linkEmailAccount, signInWithBackupAccount } from "../lib/auth";
import PasswordInput from "../components/PasswordInput";

export default function BackupSettingsScreen() {
  const email = useAuthEmail();

  const [linkEmail, setLinkEmail] = useState("");
  const [linkPassword, setLinkPassword] = useState("");
  const [linkPasswordConfirm, setLinkPasswordConfirm] = useState("");
  const [linking, setLinking] = useState(false);

  const [restoreEmail, setRestoreEmail] = useState("");
  const [restorePassword, setRestorePassword] = useState("");
  const [restoring, setRestoring] = useState(false);

  async function handleSecure() {
    if (!linkEmail.trim() || linkPassword.length < 6) {
      Alert.alert("Check the fields", "Enter an email and a password of at least 6 characters.");
      return;
    }
    if (linkPassword !== linkPasswordConfirm) {
      Alert.alert("Passwords don't match", "Make sure both password fields are the same.");
      return;
    }
    setLinking(true);
    try {
      await linkEmailAccount(linkEmail.trim(), linkPassword);
      setLinkEmail("");
      setLinkPassword("");
      setLinkPasswordConfirm("");
      Alert.alert("Data secured", "Your data is now backed up to this email.");
    } catch (err) {
      Alert.alert("Couldn't secure your data", err.message);
    } finally {
      setLinking(false);
    }
  }

  function handleRestore() {
    if (!restoreEmail.trim() || !restorePassword) {
      Alert.alert("Check the fields", "Enter the email and password you backed up with.");
      return;
    }
    Alert.alert(
      "Switch to this backup?",
      email
        ? "This replaces the current account on this device."
        : "This device's data hasn't been backed up yet - if you continue, it will no longer be reachable from this app.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          style: "destructive",
          onPress: async () => {
            setRestoring(true);
            try {
              const signedInUser = await signInWithBackupAccount(restoreEmail.trim(), restorePassword);
              setRestoreEmail("");
              setRestorePassword("");
              Alert.alert("Signed in", `You're now signed in as ${signedInUser.email}. Your data has been restored.`);
            } catch (err) {
              Alert.alert("Couldn't sign in", err.message);
            } finally {
              setRestoring(false);
            }
          },
        },
      ]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Backup</Text>
      {email ? (
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>✓ Backed up as {email}</Text>
          <Text style={styles.hint}>Your data is safe even if you reinstall the app or switch phones.</Text>
        </View>
      ) : (
        <>
          <View style={styles.statusBox}>
            <Text style={styles.statusTextWarning}>Your data is only stored on this device.</Text>
            <Text style={styles.hint}>Add an email below to back it up and be able to recover it later.</Text>
          </View>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={linkEmail}
            onChangeText={setLinkEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Text style={styles.label}>Password</Text>
          <PasswordInput value={linkPassword} onChangeText={setLinkPassword} placeholder="At least 6 characters" />
          <Text style={styles.label}>Confirm password</Text>
          <PasswordInput
            value={linkPasswordConfirm}
            onChangeText={setLinkPasswordConfirm}
            placeholder="Re-enter password"
          />
          <TouchableOpacity style={styles.button} onPress={handleSecure} disabled={linking}>
            <Text style={styles.buttonText}>{linking ? "Securing..." : "Secure my data"}</Text>
          </TouchableOpacity>
        </>
      )}

      <Text style={styles.sectionTitle}>Restore a backup</Text>
      <Text style={styles.hint}>
        Reinstalled the app or switched phones? Sign in with the email you backed up with to get your data back.
      </Text>
      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={restoreEmail}
        onChangeText={setRestoreEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Text style={styles.label}>Password</Text>
      <PasswordInput value={restorePassword} onChangeText={setRestorePassword} placeholder="Your password" />
      <TouchableOpacity style={styles.buttonSecondary} onPress={handleRestore} disabled={restoring}>
        <Text style={styles.buttonSecondaryText}>{restoring ? "Signing in..." : "Sign in"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginTop: 24, marginBottom: 12 },
  statusBox: { backgroundColor: "#f6f6f6", borderRadius: 8, padding: 12, marginBottom: 8 },
  statusText: { color: "#16a34a", fontWeight: "600" },
  statusTextWarning: { color: "#b45309", fontWeight: "600" },
  hint: { fontSize: 12, color: "#888", marginTop: 4 },
  label: { fontSize: 14, color: "#555", marginBottom: 6, marginTop: 16 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: "#2563eb",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 20,
  },
  buttonSecondaryText: { color: "#2563eb", fontSize: 16, fontWeight: "600" },
});
