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
import { addRecurringExpense } from "../lib/recurring";
import { addTagIfMissing, subscribeToTags } from "../lib/tags";
import { addMonths, formatDate } from "../lib/dateUtils";
import TagInput from "../components/TagInput";

export default function AddRecurringScreen({ navigation }) {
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
  const [startDate, setStartDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [openEnded, setOpenEnded] = useState(true);
  const [months, setMonths] = useState("6");
  const [saving, setSaving] = useState(false);

  useEffect(() => subscribeToTags(uid, "categories", setCategories), [uid]);
  useEffect(() => subscribeToTags(uid, "places", setPlaces), [uid]);
  useEffect(() => subscribeToTags(uid, "people", setPeople), [uid]);

  const canSave =
    amount.trim().length > 0 &&
    !isNaN(Number(amount)) &&
    Number(amount) > 0 &&
    category.trim().length > 0 &&
    (openEnded || (Number(months) > 0 && Number.isInteger(Number(months))));

  async function handleSave() {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      await addTagIfMissing(uid, "categories", category);
      if (place.trim()) await addTagIfMissing(uid, "places", place);
      if (person.trim()) await addTagIfMissing(uid, "people", person);
      const endDate = openEnded ? null : addMonths(startDate, Number(months) - 1);
      await addRecurringExpense(uid, {
        amount: Number(amount),
        category: category.trim(),
        note,
        place: place.trim(),
        mapsLink: mapsLink.trim(),
        person: person.trim(),
        startDate,
        endDate,
      });
      navigation.goBack();
    } catch (err) {
      Alert.alert("Couldn't save recurring expense", err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Amount per month</Text>
      <TextInput style={styles.input} value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" />

      <Text style={styles.label}>Category</Text>
      <TagInput value={category} onChange={setCategory} suggestions={categories} placeholder="Category" />

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="e.g. Rent, SIP" />

      <Text style={styles.label}>Place (optional)</Text>
      <TagInput value={place} onChange={setPlace} suggestions={places} placeholder="e.g. Landlord's address" />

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
      <TagInput value={person} onChange={setPerson} suggestions={people} placeholder="e.g. Landlord" />

      <Text style={styles.label}>Starts on</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
        <Text>{formatDate(startDate)}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(event, selectedDate) => {
            setShowDatePicker(Platform.OS === "ios");
            if (selectedDate) setStartDate(selectedDate);
          }}
        />
      )}

      <View style={styles.splitRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Open-ended</Text>
          <Text style={styles.hint}>e.g. a SIP that continues until you stop it</Text>
        </View>
        <Switch value={openEnded} onValueChange={setOpenEnded} />
      </View>

      {!openEnded && (
        <>
          <Text style={styles.label}>Number of months</Text>
          <TextInput style={styles.input} value={months} onChangeText={setMonths} keyboardType="number-pad" />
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
