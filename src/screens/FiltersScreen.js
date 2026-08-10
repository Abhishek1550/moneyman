import { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Amazon/Flipkart-style filter screen: a left column of filter types and a
// right pane of selectable values for whichever type is active. Subcategory
// isn't its own left-column entry - it's meaningless without a category, so
// it only appears inline once a category is picked.
const SECTIONS = [
  { key: "category", label: "Category" },
  { key: "place", label: "Place" },
  { key: "person", label: "Person" },
];

export default function FiltersScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { categoryOptions, subcategoriesByCategory, placeOptions, personOptions, current } = route.params;

  const [activeSection, setActiveSection] = useState("category");
  const [category, setCategory] = useState(current.category);
  const [subcategory, setSubcategory] = useState(current.subcategory);
  const [place, setPlace] = useState(current.place);
  const [person, setPerson] = useState(current.person);

  function selectCategory(value) {
    setCategory(value);
    setSubcategory(null);
  }

  function reset() {
    setCategory(null);
    setSubcategory(null);
    setPlace(null);
    setPerson(null);
  }

  function apply() {
    navigation.navigate("ExpensesList", { filters: { category, subcategory, place, person } });
  }

  const hasValue = { category: !!category, place: !!place, person: !!person };
  const activeCount = [category, place, person].filter(Boolean).length;
  const subcategoryOptions = category ? subcategoriesByCategory[category] || [] : [];

  return (
    <View style={styles.container}>
      <View style={styles.body}>
        <View style={styles.leftColumn}>
          {SECTIONS.map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[styles.leftItem, activeSection === s.key && styles.leftItemActive]}
              onPress={() => setActiveSection(s.key)}
            >
              <Text style={[styles.leftItemText, hasValue[s.key] && styles.leftItemTextHasValue]}>
                {s.label}
              </Text>
              {hasValue[s.key] && <View style={styles.dot} />}
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView style={styles.rightColumn} contentContainerStyle={styles.rightContent}>
          {activeSection === "category" && (
            <>
              <Text style={styles.rightTitle}>Category</Text>
              <OptionList options={categoryOptions} value={category} onSelect={selectCategory} />

              <Text style={[styles.rightTitle, styles.rightTitleSpaced]}>Subcategory</Text>
              {!category ? (
                <Text style={styles.hint}>Pick a category above first.</Text>
              ) : (
                <OptionList options={subcategoryOptions} value={subcategory} onSelect={setSubcategory} />
              )}
            </>
          )}
          {activeSection === "place" && (
            <>
              <Text style={styles.rightTitle}>Place</Text>
              <OptionList options={placeOptions} value={place} onSelect={setPlace} />
            </>
          )}
          {activeSection === "person" && (
            <>
              <Text style={styles.rightTitle}>Person</Text>
              <OptionList options={personOptions} value={person} onSelect={setPerson} />
            </>
          )}
        </ScrollView>
      </View>

      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        <TouchableOpacity style={styles.resetButton} onPress={reset}>
          <Text style={styles.resetButtonText}>Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyButton} onPress={apply}>
          <Text style={styles.applyButtonText}>Apply{activeCount > 0 ? ` (${activeCount})` : ""}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function OptionList({ options, value, onSelect }) {
  if (options.length === 0) {
    return <Text style={styles.hint}>Nothing to filter by yet.</Text>;
  }
  return (
    <View>
      <OptionRow label="All" selected={!value} onPress={() => onSelect(null)} />
      {options.map((opt) => (
        <OptionRow key={opt} label={opt} selected={value === opt} onPress={() => onSelect(opt)} />
      ))}
    </View>
  );
}

function OptionRow({ label, selected, onPress }) {
  return (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>{label}</Text>
      {selected && <Text style={styles.optionCheck}>✓</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  body: { flex: 1, flexDirection: "row" },

  leftColumn: { width: 130, backgroundColor: "#f7f7f7" },
  leftItem: {
    paddingVertical: 16,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
  },
  leftItemActive: { backgroundColor: "#fff", borderLeftColor: "#2563eb" },
  leftItemText: { fontSize: 14, color: "#444", fontWeight: "500" },
  leftItemTextHasValue: { color: "#111", fontWeight: "700" },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#2563eb" },

  rightColumn: { flex: 1 },
  rightContent: { padding: 16, paddingBottom: 32 },
  rightTitle: { fontSize: 13, fontWeight: "700", color: "#888", textTransform: "uppercase" },
  rightTitleSpaced: { marginTop: 24 },
  hint: { color: "#999", fontSize: 13, marginTop: 10 },

  optionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  optionLabel: { fontSize: 15, color: "#333" },
  optionLabelActive: { color: "#2563eb", fontWeight: "700" },
  optionCheck: { color: "#2563eb", fontWeight: "700", fontSize: 16 },

  footer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  resetButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ccc",
  },
  resetButtonText: { color: "#444", fontWeight: "700", fontSize: 15 },
  applyButton: {
    flex: 1,
    backgroundColor: "#2563eb",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  applyButtonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
