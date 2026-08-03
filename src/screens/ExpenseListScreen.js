import { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUid } from "../lib/AuthContext";
import { subscribeToExpenses } from "../lib/expenses";
import { startOfMonth } from "../lib/dateUtils";
import ExpenseListItem from "../components/ExpenseListItem";

// Which expense field each filter dimension reads from.
const FILTER_DIMENSIONS = [
  { key: "category", label: "Category" },
  { key: "place", label: "Place" },
  { key: "person", label: "Person" },
];

export default function ExpenseListScreen({ navigation }) {
  const uid = useUid();
  const [expenses, setExpenses] = useState([]);
  const [rangeFilter, setRangeFilter] = useState("month"); // "month" | "all"
  const [filterDimension, setFilterDimension] = useState("category");
  const [filterValue, setFilterValue] = useState(null);

  useEffect(() => {
    return subscribeToExpenses(uid, setExpenses);
  }, [uid]);

  const dateFiltered = useMemo(() => {
    if (rangeFilter !== "month") return expenses;
    const monthStart = startOfMonth(new Date());
    return expenses.filter((e) => e.date >= monthStart);
  }, [expenses, rangeFilter]);

  const filtered = useMemo(() => {
    if (!filterValue) return dateFiltered;
    return dateFiltered.filter((e) => e[filterDimension] === filterValue);
  }, [dateFiltered, filterDimension, filterValue]);

  // Values available to filter by for the current dimension, drawn from
  // expenses within the selected date range so empty/irrelevant ones don't
  // clutter the chip list.
  const filterValues = useMemo(
    () =>
      [...new Set(dateFiltered.map((e) => e[filterDimension]).filter(Boolean))].sort(),
    [dateFiltered, filterDimension]
  );

  function selectDimension(key) {
    setFilterDimension(key);
    setFilterValue(null);
  }

  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.navigate("Settings")}>
          <Text style={styles.link}>Settings</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate("Recurring")}>
          <Text style={styles.link}>Recurring</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate("Summary")}>
          <Text style={styles.link}>Summary</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>
          {rangeFilter === "month" ? "This month" : "All time"}
          {filterValue ? ` · ${filterValue}` : ""}
        </Text>
        <Text style={styles.totalAmount}>₹{total.toFixed(2)}</Text>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.chip, rangeFilter === "month" && styles.chipActive]}
          onPress={() => setRangeFilter("month")}
        >
          <Text style={rangeFilter === "month" ? styles.chipTextActive : styles.chipText}>This Month</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, rangeFilter === "all" && styles.chipActive]}
          onPress={() => setRangeFilter("all")}
        >
          <Text style={rangeFilter === "all" ? styles.chipTextActive : styles.chipText}>All Time</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {FILTER_DIMENSIONS.map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[styles.dimensionTab, filterDimension === key && styles.dimensionTabActive]}
            onPress={() => selectDimension(key)}
          >
            <Text style={filterDimension === key ? styles.chipTextActive : styles.chipText}>
              Filter by {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filterValues.length > 0 && (
        <FlatList
          horizontal
          data={["All", ...filterValues]}
          keyExtractor={(item) => item}
          style={styles.categoryFilterList}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const active = item === "All" ? !filterValue : filterValue === item;
            return (
              <TouchableOpacity
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilterValue(item === "All" ? null : item)}
              >
                <Text style={active ? styles.chipTextActive : styles.chipText}>{item}</Text>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExpenseListItem
            expense={item}
            onPress={() => navigation.navigate("EditExpense", { expense: serializeExpense(item) })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No expenses yet. Tap + to add one.</Text>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate("AddExpense")}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// Navigation params must be serializable - Date objects survive React
// Navigation's param passing fine, but pass a plain ISO string to be safe.
function serializeExpense(expense) {
  return { ...expense, date: expense.date.toISOString() };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  link: { color: "#2563eb", fontSize: 14, fontWeight: "600" },
  totalBox: { paddingHorizontal: 16, paddingVertical: 12 },
  totalLabel: { fontSize: 14, color: "#666" },
  totalAmount: { fontSize: 32, fontWeight: "700" },
  filterRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 4 },
  categoryFilterList: { paddingHorizontal: 16, marginBottom: 8, flexGrow: 0 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    marginRight: 8,
  },
  chipActive: { backgroundColor: "#2563eb" },
  dimensionTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    marginRight: 8,
  },
  dimensionTabActive: { backgroundColor: "#1e3a8a" },
  chipText: { color: "#333" },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  empty: { textAlign: "center", color: "#888", marginTop: 40 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
  },
  fabText: { color: "#fff", fontSize: 28, lineHeight: 30 },
});
