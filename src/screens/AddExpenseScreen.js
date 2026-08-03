import { useEffect, useState } from "react";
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
import { formatDate } from "../lib/dateUtils";
import TagInput from "../components/TagInput";

export default function AddExpenseScreen({ navigation }) {
  const uid = useUid();
  const [categories, setCategories] = useState([]);
  const [places, setPlaces] = useState([]);
  const [people, setPeople] = useState([]);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [place, setPlace] = useState("");
  const [mapsLink, setMapsLink] = useState("");
  const [person, setPerson] = useState("");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSplit, setIsSplit] = useState(false);
  const [months, setMonths] = useState("3");
  const [saving, setSaving] = useState(false);

  useEffect(() => subscribeToTags(uid, "categories", setCategories), [uid]);
  useEffect(() => subscribeToTags(uid, "places", setPlaces), [uid]);
  useEffect(() => subscribeToTags(uid, "people", setPeople), [uid]);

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
      await addTagIfMissing(uid, "categories", category);
      if (place.trim()) await addTagIfMissing(uid, "places", place);
      if (person.trim()) await addTagIfMissing(uid, "people", person);

      const shared = {
        category: category.trim(),
        note,
        place: place.trim(),
        mapsLink: mapsLink.trim(),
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>{isSplit ? "Total amount" : "Amount"}</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Category</Text>
      <TagInput value={category} onChange={setCategory} suggestions={categories} placeholder="Category" />

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="Note" />

      <Text style={styles.label}>Place (optional)</Text>
      <TagInput value={place} onChange={setPlace} suggestions={places} placeholder="e.g. Third Wave Coffee" />

      {!!place.trim() && (
        <>
          <Text style={styles.label}>Maps link (optional)</Text>
          <TextInput
            style={styles.input}
            value={mapsLink}
            onChangeText={setMapsLink}
            placeholder="Paste a Google Maps share link"
            autoCapitalize="none"
            keyboardType="url"
          />
        </>
      )}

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
