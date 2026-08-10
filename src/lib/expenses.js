import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { addMonths } from "./dateUtils";

function expensesCollection(uid) {
  return collection(db, "users", uid, "expenses");
}

function fromDoc(docSnap) {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    date: data.date.toDate(),
  };
}

// Live-updating list of every expense entry (manual, split, and
// recurring-generated all live in the same collection so totals/filtering
// treat them the same way). Sorted newest first.
export function subscribeToExpenses(uid, callback) {
  const q = query(expensesCollection(uid), orderBy("date", "desc"));
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(fromDoc));
  });
}

export async function addManualExpense(
  uid,
  { amount, categoryId, subcategoryId, note, date, placeId, person }
) {
  await addDoc(expensesCollection(uid), {
    amount,
    categoryId,
    subcategoryId: subcategoryId || null,
    note: note || "",
    placeId: placeId || null,
    person: person || "",
    date: Timestamp.fromDate(date),
    source: "manual",
    groupId: null,
    groupIndex: null,
    groupTotal: null,
  });
}

// Splits a fixed total across `months` consecutive monthly entries, e.g. a
// 9000 gym membership over 3 months becomes three 3000 entries dated one
// month apart. All entries are created immediately since the total number
// of months is known upfront - unlike recurring expenses, nothing needs to
// wait for future months to arrive.
export async function addSplitExpense(
  uid,
  { amount, categoryId, subcategoryId, note, startDate, months, placeId, person }
) {
  const groupId = doc(expensesCollection(uid)).id;
  const base = Math.floor((amount / months) * 100) / 100;
  const batch = writeBatch(db);

  let runningTotal = 0;
  for (let i = 0; i < months; i++) {
    const isLast = i === months - 1;
    // The last installment absorbs any rounding remainder so the sum of all
    // installments always exactly equals the original total.
    const installmentAmount = isLast
      ? Math.round((amount - runningTotal) * 100) / 100
      : base;
    runningTotal += installmentAmount;

    const entryDate = addMonths(startDate, i);
    const ref = doc(expensesCollection(uid));
    batch.set(ref, {
      amount: installmentAmount,
      categoryId,
      subcategoryId: subcategoryId || null,
      note: note || "",
      placeId: placeId || null,
      person: person || "",
      date: Timestamp.fromDate(entryDate),
      source: "split",
      groupId,
      groupIndex: i + 1,
      groupTotal: months,
    });
  }

  await batch.commit();
}

export async function updateExpense(
  uid,
  id,
  { amount, categoryId, subcategoryId, note, date, placeId, person }
) {
  await updateDoc(doc(expensesCollection(uid), id), {
    amount,
    categoryId,
    subcategoryId: subcategoryId || null,
    note: note || "",
    placeId: placeId || null,
    person: person || "",
    date: Timestamp.fromDate(date),
  });
}

export async function deleteExpense(uid, id) {
  await deleteDoc(doc(expensesCollection(uid), id));
}
