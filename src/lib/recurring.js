import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  documentId,
  getDocs,
  onSnapshot,
  query,
  where,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { addMonths, startOfDay } from "./dateUtils";

// Safety cap on how many missed months a single backfill run will generate
// for one template, in case the app hasn't been opened in a very long time.
const MAX_BACKFILL_PERIODS = 36;

function recurringCollection(uid) {
  return collection(db, "users", uid, "recurringExpenses");
}

function expensesCollection(uid) {
  return collection(db, "users", uid, "expenses");
}

function fromDoc(docSnap) {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    startDate: data.startDate.toDate(),
    endDate: data.endDate ? data.endDate.toDate() : null,
    lastGeneratedDate: data.lastGeneratedDate ? data.lastGeneratedDate.toDate() : null,
  };
}

export function subscribeToRecurring(uid, callback) {
  return onSnapshot(recurringCollection(uid), (snapshot) => {
    callback(snapshot.docs.map(fromDoc));
  });
}

// endDate: pass null for an open-ended recurring expense (e.g. a SIP) that
// continues until stopRecurring() is called. Pass a Date for a fixed run
// (e.g. rent for the next 6 months).
export async function addRecurringExpense(
  uid,
  { amount, categoryId, subcategoryId, note, startDate, endDate, placeId, person }
) {
  const ref = await addDoc(recurringCollection(uid), {
    amount,
    categoryId,
    subcategoryId: subcategoryId || null,
    note: note || "",
    placeId: placeId || null,
    person: person || "",
    startDate: Timestamp.fromDate(startDate),
    endDate: endDate ? Timestamp.fromDate(endDate) : null,
    active: true,
    lastGeneratedDate: null,
  });
  // Generate the first due occurrence(s) immediately instead of waiting for
  // the next app launch.
  await runRecurringBackfill(uid, [ref.id]);
}

export async function stopRecurring(uid, id) {
  await updateDoc(doc(recurringCollection(uid), id), { active: false });
}

export async function deleteRecurringTemplate(uid, id) {
  // Only removes the template - expense entries it already generated stay in
  // your ledger as independent, editable/deletable entries.
  await deleteDoc(doc(recurringCollection(uid), id));
}

// Checks every active recurring template and creates any expense entries
// that have come due since it was last checked (e.g. rent for months you
// didn't have the app open). Safe to call every time the app launches.
// Pass templateIds to limit the check to specific templates (used right
// after creating one), otherwise all active templates are checked.
export async function runRecurringBackfill(uid, templateIds = null) {
  const today = startOfDay(new Date());

  let templates;
  if (templateIds) {
    const snaps = await Promise.all(
      templateIds.map((id) => getDocs(query(recurringCollection(uid), where(documentId(), "==", id))))
    );
    templates = snaps.flatMap((s) => s.docs.map(fromDoc));
  } else {
    const snapshot = await getDocs(query(recurringCollection(uid), where("active", "==", true)));
    templates = snapshot.docs.map(fromDoc);
  }

  const batch = writeBatch(db);
  let hasWrites = false;

  for (const template of templates) {
    if (!template.active) continue;

    let nextDate = template.lastGeneratedDate
      ? addMonths(template.lastGeneratedDate, 1)
      : template.startDate;

    const generatedDates = [];
    let safety = 0;
    while (
      nextDate <= today &&
      (!template.endDate || nextDate <= template.endDate) &&
      safety < MAX_BACKFILL_PERIODS
    ) {
      generatedDates.push(nextDate);
      nextDate = addMonths(nextDate, 1);
      safety++;
    }

    if (generatedDates.length === 0) continue;
    hasWrites = true;

    for (const entryDate of generatedDates) {
      const ref = doc(expensesCollection(uid));
      batch.set(ref, {
        amount: template.amount,
        categoryId: template.categoryId,
        subcategoryId: template.subcategoryId || null,
        note: template.note || "",
        placeId: template.placeId || null,
        person: template.person || "",
        date: Timestamp.fromDate(entryDate),
        source: "recurring",
        groupId: template.id,
        groupIndex: null,
        groupTotal: null,
      });
    }

    const lastGenerated = generatedDates[generatedDates.length - 1];
    const templateUpdate = {
      lastGeneratedDate: Timestamp.fromDate(lastGenerated),
    };
    // Once we've generated through the end date, the template is done.
    if (template.endDate && addMonths(lastGenerated, 1) > template.endDate) {
      templateUpdate.active = false;
    }
    batch.update(doc(recurringCollection(uid), template.id), templateUpdate);
  }

  if (hasWrites) {
    await batch.commit();
  }
}
