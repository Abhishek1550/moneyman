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

function placesCollection(uid) {
  return collection(db, "users", uid, "places");
}

// Places have a stable ID (same idea as categories) so expenses reference
// it rather than copying the name/link - guarantees exact reuse across
// repeat visits (critical for filtering to group them as one place) and
// lets a rename propagate everywhere.
//
// Two ways a place gets created:
// - Resolved via Google Places search: matched/deduped by Google's own
//   placeId, which is unambiguous.
// - Just typed as free text (no search): matched/deduped by name, same as
//   categories - saved without a maps link.
export async function findOrCreatePlace(uid, { name, mapsLink, placeId }) {
  const trimmedName = name.trim();
  if (!trimmedName) return null;
  const nameLower = trimmedName.toLowerCase();

  if (placeId) {
    const byPlaceId = await getDocs(
      query(placesCollection(uid), where("placeId", "==", placeId))
    );
    if (!byPlaceId.empty) return byPlaceId.docs[0].id;
  }

  // Falls back to matching by name even when a Google placeId was given -
  // otherwise searching Maps for a place you'd already saved as plain text
  // would create a duplicate rather than upgrading the existing record.
  const byName = await getDocs(
    query(placesCollection(uid), where("nameLower", "==", nameLower))
  );
  if (!byName.empty) {
    const existingDoc = byName.docs[0];
    if (placeId && !existingDoc.data().placeId) {
      await updateDoc(existingDoc.ref, { mapsLink: mapsLink || "", placeId });
    }
    return existingDoc.id;
  }

  const ref = await addDoc(placesCollection(uid), {
    name: trimmedName,
    nameLower,
    mapsLink: mapsLink || "",
    placeId: placeId || "",
    archived: false,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function renamePlace(uid, id, newName) {
  const trimmed = newName.trim();
  if (!trimmed) return;
  await updateDoc(doc(placesCollection(uid), id), {
    name: trimmed,
    nameLower: trimmed.toLowerCase(),
  });
}

// Archiving (not deleting) hides a place from future autocomplete
// suggestions while keeping the doc so expenses that already reference its
// ID can still resolve a name/link.
export async function setPlaceArchived(uid, id, archived) {
  await updateDoc(doc(placesCollection(uid), id), { archived });
}

export function subscribeToPlaces(uid, callback) {
  return onSnapshot(placesCollection(uid), (snapshot) => {
    const list = snapshot.docs
      .map((d) => ({ id: d.id, archived: false, mapsLink: "", ...d.data() }))
      .sort((a, b) => a.name.localeCompare(b.name));
    callback(list);
  });
}
