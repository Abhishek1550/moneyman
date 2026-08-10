import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Platform,
  Alert,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useUid } from "../lib/AuthContext";
import { addManualExpense, addSplitExpense } from "../lib/expenses";
import { addTagIfMissing, subscribeToTags } from "../lib/tags";
import { findOrCreateCategory } from "../lib/categories";
import { findOrCreateSubcategory } from "../lib/subcategories";
import { findOrCreatePlace } from "../lib/places";
import { useCategoryLookup } from "../lib/categoryLookup";
import { usePlaceLookup } from "../lib/placeLookup";
import { formatDate } from "../lib/dateUtils";
import TagInput from "../components/TagInput";
import PlaceInput from "../components/PlaceInput";

export default function AddExpenseScreen({ navigation }) {
  const uid = useUid();
  const { categories, subcategories, findCategoryByName } = useCategoryLookup(uid);
  const { places } = usePlaceLookup(uid);
  const [people, setPeople] = useState([]);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [note, setNote] = useState("");
  const [place, setPlace] = useState("");
  const [pendingPlaceData, setPendingPlaceData] = useState(null); // { mapsLink, placeId } | null
  const [person, setPerson] = useState("");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSplit, setIsSplit] = useState(false);
  const [months, setMonths] = useState("3");
  const [saving, setSaving] = useState(false);

  useEffect(() => subscribeToTags(uid, "people", setPeople), [uid]);

  const activePlaceNames = useMemo(
    () => places.filter((p) => !p.archived).map((p) => p.name),
    [places]
  );

  function handlePlaceTextChange(text) {
    setPlace(text);
    setPendingPlaceData(null);
  }

  function handleResolvedPlace({ name, mapsLink, placeId }) {
    setPlace(name);
    setPendingPlaceData({ mapsLink, placeId });
  }

  const activeCategoryNames = useMemo(
    () => categories.filter((c) => !c.archived).map((c) => c.name),
    [categories]
  );

  // Only suggest subcategories previously used under whichever existing
  // category matches the currently typed text, not the full flat list.
  const subcategorySuggestions = useMemo(() => {
    const matched = findCategoryByName(category);
    if (!matched) return [];
    return [
      ...new Set(
        subcategories
          .filter((s) => s.categoryId === matched.id && !s.archived)
          .map((s) => s.name)
      ),
    ].sort();
  }, [subcategories, category, findCategoryByName]);

  const canSave =
    amount.trim().length > 0 &&
    !isNaN(Number(amount)) &&
    Number(amount) > 0 &&
    category.trim().length > 0 &&
    (!isSplit || (Number(months) > 1 && Number.isInteger(Number(months))));

  async function handleSave() {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      const categoryId = await findOrCreateCategory(uid, category);
      const subcategoryId = subcategory.trim()
        ? await findOrCreateSubcategory(uid, categoryId, subcategory)
        : null;
      const placeId = place.trim()
        ? await findOrCreatePlace(uid, {
            name: place,
            mapsLink: pendingPlaceData?.mapsLink,
            placeId: pendingPlaceData?.placeId,
          })
        : null;
      if (person.trim()) await addTagIfMissing(uid, "people", person);

      const shared = {
        categoryId,
        subcategoryId,
        note,
        placeId,
        person: person.trim(),
      };

      if (isSplit) {
        await addSplitExpense(uid, {
          ...shared,
          amount: Number(amount),
          startDate: date,
          months: Number(months),
        });
      } else {
        await addManualExpense(uid, {
          ...shared,
          amount: Number(amount),
          date,
        });
      }
      navigation.goBack();
    } catch (err) {
      Alert.alert("Couldn't save expense", err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>{isSplit ? "Total amount" : "Amount"}</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Category</Text>
      <TagInput value={category} onChange={setCategory} suggestions={activeCategoryNames} placeholder="Category" />

      <Text style={styles.label}>Subcategory (optional)</Text>
      <TagInput
        value={subcategory}
        onChange={setSubcategory}
        suggestions={subcategorySuggestions}
        placeholder="e.g. Groceries, Fuel"
      />

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="Note" />

      <Text style={styles.label}>Place (optional)</Text>
      <PlaceInput
        value={place}
        onChange={handlePlaceTextChange}
        savedPlaceNames={activePlaceNames}
        onResolvedPlace={handleResolvedPlace}
      />

      <Text style={styles.label}>Person (optional)</Text>
      <TagInput value={person} onChange={setPerson} suggestions={people} placeholder="e.g. Rohan, Mom" />

      <Text style={styles.label}>Date</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
        <Text>{formatDate(date)}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(event, selectedDate) => {
            setShowDatePicker(Platform.OS === "ios");
            if (selectedDate) setDate(selectedDate);
          }}
        />
      )}

      <View style={styles.splitRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Split across months</Text>
          <Text style={styles.hint}>
            e.g. a ₹9000 gym membership over 3 months becomes 3 entries of ₹3000
          </Text>
        </View>
        <Switch value={isSplit} onValueChange={setIsSplit} />
      </View>

      {isSplit && (
        <>
          <Text style={styles.label}>Number of months</Text>
          <TextInput
            style={styles.input}
            value={months}
            onChangeText={setMonths}
            keyboardType="number-pad"
          />
        </>
      )}

      <TouchableOpacity
        style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={!canSave || saving}
      >
        <Text style={styles.saveButtonText}>{saving ? "Saving..." : "Save"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 16 },
  label: { fontSize: 14, color: "#555", marginBottom: 6, marginTop: 16 },
  hint: { fontSize: 12, color: "#888", marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  splitRow: { flexDirection: "row", alignItems: "center", marginTop: 16 },
  saveButton: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 32,
    marginBottom: 40,
  },
  saveButtonDisabled: { backgroundColor: "#93c5fd" },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
