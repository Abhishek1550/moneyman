import {
  EmailAuthProvider,
  linkWithCredential,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "./firebase";

// Upgrades the device's anonymous account to a permanent email/password
// account without changing its uid or losing any of its Firestore data -
// this is what lets you recover your data after a reinstall or phone switch.
export async function linkEmailAccount(email, password) {
  const credential = EmailAuthProvider.credential(email, password);
  const result = await linkWithCredential(auth.currentUser, credential);
  return result.user.email;
}

// Signs in as a previously-linked account, replacing whatever anonymous
// session is currently active on this device. Used to recover data on a
// fresh install/new phone.
export async function signInWithBackupAccount(email, password) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}
