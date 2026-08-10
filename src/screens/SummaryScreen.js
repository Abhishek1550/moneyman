import { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { useUid } from "../lib/AuthContext";
import { subscribeToExpenses } from "../lib/expenses";
import { useCategoryLookup } from "../lib/categoryLookup";
import { usePlaceLookup } from "../lib/placeLookup";
import { startOfMonth, endOfMonth, formatMonthYear } from "../lib/dateUtils";

function groupTotals(expenses, field) {
  const totals = {};
  for (const e of expenses) {
    const key = e[field];
    if (!key) continue;
    totals[key] = (totals[key] || 0) + e.amount;
  }
  return Object.entries(totals)
    .map(([label, amount]) => ({ label, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function BreakdownSection({ title, rows, total, emptyText }) {
  if (rows.length === 0) return null;
  return (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>
      {rows.map((item) => {
        const pct = total > 0 ? (item.amount / total) * 100 : 0;
        return (
          <View key={item.label} style={styles.categoryRow}>
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryName}>{item.label}</Text>
              <Text style={styles.categoryAmount}>₹{item.amount.toFixed(2)}</Text>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${pct}%` }]} />
            </View>
          </View>
        );
      })}
    </>
  );
}

export default function SummaryScreen() {
  const uid = useUid();
  const { categoryName, subcategoryName } = useCategoryLookup(uid);
  const { placeName } = usePlaceLookup(uid);
  const [expenses, setExpenses] = useState([]);

  useEffect(() => subscribeToExpenses(uid, setExpenses), [uid]);

  const monthStart = startOfMonth(new Date());
  const monthEnd = endOfMonth(new Date());
  const thisMonth = useMemo(
    () =>
      expenses
        .filter((e) => e.date >= monthStart && e.date <= monthEnd)
        .map((e) => ({
          ...e,
          category: categoryName(e.categoryId),
          subcategory: e.subcategoryId ? subcategoryName(e.subcategoryId) : "",
          place: e.placeId ? placeName(e.placeId) : "",
        })),
    [expenses, monthStart, monthEnd, categoryName, subcategoryName, placeName]
  );

  const total = thisMonth.reduce((sum, e) => sum + e.amount, 0);

  const byCategory = useMemo(() => groupTotals(thisMonth, "category"), [thisMonth]);
  const bySubcategory = useMemo(() => groupTotals(thisMonth, "subcategory"), [thisMonth]);
  const byPlace = useMemo(() => groupTotals(thisMonth, "place"), [thisMonth]);
  const byPerson = useMemo(() => groupTotals(thisMonth, "person"), [thisMonth]);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={[]}
      renderItem={null}
      ListHeaderComponent={
        <>
          <Text style={styles.monthLabel}>{formatMonthYear(new Date())}</Text>
          <Text style={styles.total}>₹{total.toFixed(2)}</Text>
          <Text style={styles.subLabel}>Total spent this month</Text>

          {thisMonth.length === 0 ? (
            <Text style={styles.empty}>No expenses this month yet.</Text>
          ) : (
            <>
              <BreakdownSection title="By category" rows={byCategory} total={total} />
              <BreakdownSection title="By subcategory" rows={bySubcategory} total={total} />
              <BreakdownSection title="By place" rows={byPlace} total={total} />
              <BreakdownSection title="By person" rows={byPerson} total={total} />
            </>
          )}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 16 },
  monthLabel: { fontSize: 14, color: "#666" },
  total: { fontSize: 36, fontWeight: "700", marginTop: 4 },
  subLabel: { fontSize: 13, color: "#888", marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12, marginTop: 8 },
  categoryRow: { marginBottom: 16 },
  categoryHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  categoryName: { fontSize: 15, fontWeight: "500" },
  categoryAmount: { fontSize: 15, fontWeight: "600" },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: "#f0f0f0", overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4, backgroundColor: "#2563eb" },
  empty: { textAlign: "center", color: "#888", marginTop: 24 },
});
