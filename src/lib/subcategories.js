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

function subcategoriesCollection(uid) {
  return collection(db, "users", uid, "subcategories");
}

// Subcategories reference their parent category by ID (not name) and have
// their own stable ID too, so renaming either one propagates automatically
// to every expense that references it.
export async function findOrCreateSubcategory(uid, categoryId, name) {
  const trimmed = name.trim();
  if (!trimmed || !categoryId) return null;
  const nameLower = trimmed.toLowerCase();
  const existing = await getDocs(
    query(
      subcategoriesCollection(uid),
      where("categoryId", "==", categoryId),
      where("nameLower", "==", nameLower)
    )
  );
  if (!existing.empty) return existing.docs[0].id;
  const ref = await addDoc(subcategoriesCollection(uid), {
    categoryId,
    name: trimmed,
    nameLower,
    archived: false,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function renameSubcategory(uid, subcategoryId, newName) {
  const trimmed = newName.trim();
  if (!trimmed) return;
  await updateDoc(doc(subcategoriesCollection(uid), subcategoryId), {
    name: trimmed,
    nameLower: trimmed.toLowerCase(),
  });
}

// Archiving (not deleting) hides a subcategory from future autocomplete
// suggestions while keeping the doc so expenses that already reference its
// ID can still resolve a name.
export async function setSubcategoryArchived(uid, subcategoryId, archived) {
  await updateDoc(doc(subcategoriesCollection(uid), subcategoryId), { archived });
}

// Live list of every {id, categoryId, name, archived} - callers filter by
// category and archived state as needed.
export function subscribeToSubcategories(uid, callback) {
  return onSnapshot(subcategoriesCollection(uid), (snapshot) => {
    callback(snapshot.docs.map((d) => ({ id: d.id, archived: false, ...d.data() })));
  });
}
