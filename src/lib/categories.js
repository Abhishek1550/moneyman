import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

function categoriesCollection(uid) {
  return collection(db, "users", uid, "categories");
}

// Categories have a stable ID independent of their name (unlike the old
// name-as-doc-id scheme), so renaming just updates the `name` field in
// place - every expense that references this ID, past and future, picks up
// the new name automatically with no bulk update needed.
export async function findOrCreateCategory(uid, name) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const nameLower = trimmed.toLowerCase();
  const existing = await getDocs(
    query(categoriesCollection(uid), where("nameLower", "==", nameLower))
  );
  if (!existing.empty) return existing.docs[0].id;
  const ref = await addDoc(categoriesCollection(uid), {
    name: trimmed,
    nameLower,
    archived: false,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function renameCategory(uid, categoryId, newName) {
  const trimmed = newName.trim();
  if (!trimmed) return;
  await updateDoc(doc(categoriesCollection(uid), categoryId), {
    name: trimmed,
    nameLower: trimmed.toLowerCase(),
  });
}

// Archiving (not deleting) hides a category from future autocomplete
// suggestions while keeping the doc so expenses that already reference its
// ID can still resolve a name.
export async function setCategoryArchived(uid, categoryId, archived) {
  await updateDoc(doc(categoriesCollection(uid), categoryId), { archived });
}

// Live list of every category, including archived ones - callers filter as
// needed (autocomplete hides archived, the settings screen shows both).
export function subscribeToCategories(uid, callback) {
  return onSnapshot(categoriesCollection(uid), (snapshot) => {
    const list = snapshot.docs
      .map((d) => ({ id: d.id, archived: false, ...d.data() }))
      .sort((a, b) => a.name.localeCompare(b.name));
    callback(list);
  });
}
