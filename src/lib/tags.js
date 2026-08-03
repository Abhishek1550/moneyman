import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

// Generic backing store for any free-text field that should offer
// autocomplete from previously-used values - categories, places, people, etc.
// Nothing is preset; a value is remembered the first time it's typed.
// Doc id is the lowercased name so re-typing an existing value (in any
// casing) never creates a duplicate.
function tagCollection(uid, listName) {
  return collection(db, "users", uid, listName);
}

export async function addTagIfMissing(uid, listName, name) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const id = trimmed.toLowerCase();
  await setDoc(
    doc(tagCollection(uid, listName), id),
    { name: trimmed, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export function subscribeToTags(uid, listName, callback) {
  return onSnapshot(tagCollection(uid, listName), (snapshot) => {
    const names = snapshot.docs
      .map((d) => d.data().name)
      .sort((a, b) => a.localeCompare(b));
    callback(names);
  });
}
