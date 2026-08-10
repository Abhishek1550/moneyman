import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, ScrollView, StyleSheet, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useUid } from "../lib/AuthContext";
import { subscribeToExpenses } from "../lib/expenses";
import { useCategoryLookup } from "../lib/categoryLookup";
import { usePlaceLookup } from "../lib/placeLookup";
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  formatDate,
} from "../lib/dateUtils";
import ExpenseListItem from "../components/ExpenseListItem";

const RANGE_OPTIONS = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "all", label: "All" },
  { key: "custom", label: "Custom" },
];

export default function ExpenseListScreen({ navigation, route }) {
  const uid = useUid();
  const { categoryName, subcategoryName } = useCategoryLookup(uid);
  const { placeName, placeMapsLink } = usePlaceLookup(uid);
  const [expenses, setExpenses] = useState([]);
  const [rangeFilter, setRangeFilter] = useState("month"); // "week" | "month" | "all" | "custom"
  const [customStart, setCustomStart] = useState(null);
  const [customEnd, setCustomEnd] = useState(null);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [subcategoryFilter, setSubcategoryFilter] = useState(null);
  const [placeFilter, setPlaceFilter] = useState(null);
  const [personFilter, setPersonFilter] = useState(null);

  useEffect(() => {
    return subscribeToExpenses(uid, setExpenses);
  }, [uid]);

  // "+" lives in the header instead of a floating button so it never
  // overlaps the last row of the list.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerAddButton}
          onPress={() => navigation.navigate("AddExpense")}
        >
          <Text style={styles.headerAddButtonText}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  // The Filters screen reports its selections back via navigation params
  // (the standard React Navigation pattern for returning data to a
  // previous screen) rather than shared state, since it's a separate route.
  useEffect(() => {
    if (route.params?.filters) {
      const { category, subcategory, place, person } = route.params.filters;
      setCategoryFilter(category);
      setSubcategoryFilter(subcategory);
      setPlaceFilter(place);
      setPersonFilter(person);
      navigation.setParams({ filters: undefined });
    }
  }, [route.params?.filters]);

  // Expenses store categoryId/subcategoryId, not name strings - resolve
  // display names here once so all the filtering/grouping logic below can
  // keep working with plain category/subcategory strings unchanged.
  const resolvedExpenses = useMemo(
    () =>
      expenses.map((e) => ({
        ...e,
        category: categoryName(e.categoryId),
        subcategory: e.subcategoryId ? subcategoryName(e.subcategoryId) : "",
        place: e.placeId ? placeName(e.placeId) : "",
        mapsLink: e.placeId ? placeMapsLink(e.placeId) : "",
      })),
    [expenses, categoryName, subcategoryName, placeName, placeMapsLink]
  );

  const dateFiltered = useMemo(() => {
    if (rangeFilter === "all") return resolvedExpenses;
    if (rangeFilter === "custom") {
      if (!customStart || !customEnd) return resolvedExpenses;
      const start = startOfDay(customStart);
      const end = endOfDay(customEnd);
      return resolvedExpenses.filter((e) => e.date >= start && e.date <= end);
    }
    const now = new Date();
    const start = rangeFilter === "week" ? startOfWeek(now) : startOfMonth(now);
    const end = rangeFilter === "week" ? endOfWeek(now) : endOfMonth(now);
    return resolvedExpenses.filter((e) => e.date >= start && e.date <= end);
  }, [resolvedExpenses, rangeFilter, customStart, customEnd]);

  // Every dimension filters independently and combines with AND, e.g.
  // Category=Gym AND Place=ABS Fitness at the same time.
  const filtered = useMemo(() => {
    return dateFiltered.filter(
      (e) =>
        (!categoryFilter || e.category === categoryFilter) &&
        (!subcategoryFilter || e.subcategory === subcategoryFilter) &&
        (!placeFilter || e.place === placeFilter) &&
        (!personFilter || e.person === personFilter)
    );
  }, [dateFiltered, categoryFilter, subcategoryFilter, placeFilter, personFilter]);

  // Option lists handed to the Filters screen - drawn from expenses within
  // the selected date range so empty/irrelevant values don't show up there.
  const categoryOptions = useMemo(
    () => [...new Set(dateFiltered.map((e) => e.category).filter(Boolean))].sort(),
    [dateFiltered]
  );
  const placeOptions = useMemo(
    () => [...new Set(dateFiltered.map((e) => e.place).filter(Boolean))].sort(),
    [dateFiltered]
  );
  const personOptions = useMemo(
    () => [...new Set(dateFiltered.map((e) => e.person).filter(Boolean))].sort(),
    [dateFiltered]
  );
  const subcategoriesByCategory = useMemo(() => {
    const sets = {};
    for (const e of dateFiltered) {
      if (!e.subcategory) continue;
      if (!sets[e.category]) sets[e.category] = new Set();
      sets[e.category].add(e.subcategory);
    }
    const result = {};
    for (const [cat, set] of Object.entries(sets)) result[cat] = [...set].sort();
    return result;
  }, [dateFiltered]);

  function openFilters() {
    navigation.navigate("Filters", {
      categoryOptions,
      subcategoriesByCategory,
      placeOptions,
      personOptions,
      current: {
        category: categoryFilter,
        subcategory: subcategoryFilter,
        place: placeFilter,
        person: personFilter,
      },
    });
  }

  const activeFilterChips = [
    categoryFilter && {
      key: "category",
      value: categoryFilter,
      label: `Category: ${categoryFilter}`,
      onRemove: () => {
        setCategoryFilter(null);
        setSubcategoryFilter(null);
      },
    },
    subcategoryFilter && {
      key: "subcategory",
      value: subcategoryFilter,
      label: `Subcategory: ${subcategoryFilter}`,
      onRemove: () => setSubcategoryFilter(null),
    },
    placeFilter && {
      key: "place",
      value: placeFilter,
      label: `Place: ${placeFilter}`,
      onRemove: () => setPlaceFilter(null),
    },
    personFilter && {
      key: "person",
      value: personFilter,
      label: `Person: ${personFilter}`,
      onRemove: () => setPersonFilter(null),
    },
  ].filter(Boolean);

  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  const rangeLabel =
    rangeFilter === "week"
      ? "This week"
      : rangeFilter === "month"
      ? "This month"
      : rangeFilter === "custom"
      ? customStart && customEnd
        ? `${formatDate(customStart)} – ${formatDate(customEnd)}`
        : "Custom range"
      : "All time";
  const valueLabel =
    activeFilterChips.length > 0 ? ` · ${activeFilterChips.map((f) => f.value).join(" · ")}` : "";

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>
          {rangeLabel}
          {valueLabel}
        </Text>
        <Text style={styles.totalAmount}>₹{total.toFixed(2)}</Text>
      </View>

      <View style={styles.segmented}>
        {RANGE_OPTIONS.map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[styles.segment, rangeFilter === key && styles.segmentActive]}
            onPress={() => setRangeFilter(key)}
          >
            <Text style={[styles.segmentText, rangeFilter === key && styles.segmentTextActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {rangeFilter === "custom" && (
        <View style={styles.customDateRow}>
          <TouchableOpacity style={styles.dateField} onPress={() => setShowStartPicker(true)}>
            <Text style={styles.dateFieldLabel}>From</Text>
            <Text style={styles.dateFieldValue}>{customStart ? formatDate(customStart) : "Select"}</Text>
          </TouchableOpacity>
          <Text style={styles.dateRangeArrow}>→</Text>
          <TouchableOpacity style={styles.dateField} onPress={() => setShowEndPicker(true)}>
            <Text style={styles.dateFieldLabel}>To</Text>
            <Text style={styles.dateFieldValue}>{customEnd ? formatDate(customEnd) : "Select"}</Text>
          </TouchableOpacity>
        </View>
      )}
      {showStartPicker && (
        <DateTimePicker
          value={customStart || new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(event, selectedDate) => {
            setShowStartPicker(Platform.OS === "ios");
            if (selectedDate) {
              setCustomStart(selectedDate);
              if (customEnd && selectedDate > customEnd) setCustomEnd(selectedDate);
            }
          }}
        />
      )}
      {showEndPicker && (
        <DateTimePicker
          value={customEnd || customStart || new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(event, selectedDate) => {
            setShowEndPicker(Platform.OS === "ios");
            if (selectedDate) setCustomEnd(selectedDate);
          }}
        />
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBarRow}
        contentContainerStyle={styles.filterBarContent}
      >
        <TouchableOpacity style={styles.filterTriggerChip} onPress={openFilters}>
          <Text style={styles.filterTriggerText}>
            ⚙ Filters{activeFilterChips.length > 0 ? ` · ${activeFilterChips.length}` : ""}
          </Text>
        </TouchableOpacity>
        {activeFilterChips.map((f) => (
          <TouchableOpacity key={f.key} style={styles.appliedChip} onPress={f.onRemove}>
            <Text style={styles.appliedChipText}>{f.label} ✕</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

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
  totalBox: { paddingHorizontal: 16, paddingTop: 12 },
  totalLabel: { fontSize: 14, color: "#666" },
  totalAmount: { fontSize: 32, fontWeight: "700" },

  headerAddButton: { paddingHorizontal: 16, paddingVertical: 4 },
  headerAddButtonText: { fontSize: 26, color: "#2563eb", fontWeight: "600" },

  segmented: {
    flexDirection: "row",
    backgroundColor: "#f0f0f0",
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 14,
    padding: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  segmentActive: {
    backgroundColor: "#fff",
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  segmentText: { fontSize: 13, color: "#666", fontWeight: "500" },
  segmentTextActive: { color: "#111", fontWeight: "700" },

  customDateRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 10,
    gap: 10,
  },
  dateField: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  dateFieldLabel: { fontSize: 11, color: "#999", textTransform: "uppercase" },
  dateFieldValue: { fontSize: 14, color: "#111", fontWeight: "600", marginTop: 2 },
  dateRangeArrow: { color: "#999" },

  filterBarRow: { marginTop: 10, marginBottom: 8, flexGrow: 0 },
  filterBarContent: { paddingHorizontal: 16, gap: 8, alignItems: "center" },
  filterTriggerChip: {
    backgroundColor: "#1e3a8a",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  filterTriggerText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  appliedChip: {
    backgroundColor: "#eef2ff",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  appliedChipText: { color: "#1e3a8a", fontWeight: "600", fontSize: 13 },

  empty: { textAlign: "center", color: "#888", marginTop: 40 },
});
