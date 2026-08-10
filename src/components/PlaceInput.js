import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import TagInput from "./TagInput";
import { searchPlaces, getPlaceDetails, newSessionToken } from "../lib/placesApi";

// Place field with two ways to fill it in:
// - Autocomplete from places you've already saved (fast, no API call, and
//   guarantees you get the exact same place back for a repeat visit).
// - "Search a new place" opens a live Google Places search for places you
//   haven't saved before, and resolves an accurate maps link automatically.
export default function PlaceInput({ value, onChange, savedPlaceNames, onResolvedPlace }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const sessionTokenRef = useRef(newSessionToken());
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!searchOpen) return;
    clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const predictions = await searchPlaces(query, sessionTokenRef.current);
        setResults(predictions);
      } catch (err) {
        setError(err.message);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [query, searchOpen]);

  function openSearch() {
    setQuery("");
    setResults([]);
    setError("");
    setSearchOpen(true);
  }

  async function selectResult(prediction) {
    try {
      const details = await getPlaceDetails(prediction.placeId, sessionTokenRef.current);
      onResolvedPlace({ name: details.name, mapsLink: details.mapsLink, placeId: prediction.placeId });
      setSearchOpen(false);
      sessionTokenRef.current = newSessionToken();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <View>
      <TagInput
        value={value}
        onChange={onChange}
        suggestions={savedPlaceNames}
        placeholder="e.g. Third Wave Coffee"
      />
      <TouchableOpacity onPress={openSearch} style={styles.searchLink}>
        <Text style={styles.searchLinkText}>🔍 Search a new place on Maps</Text>
      </TouchableOpacity>

      <Modal visible={searchOpen} animationType="slide" onRequestClose={() => setSearchOpen(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setSearchOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Search a place</Text>
            <View style={{ width: 50 }} />
          </View>
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search for a place"
            autoFocus
          />
          {searching && <ActivityIndicator style={styles.spinner} />}
          {!!error && <Text style={styles.error}>{error}</Text>}
          <FlatList
            data={results}
            keyExtractor={(item) => item.placeId}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.resultRow} onPress={() => selectResult(item)}>
                <Text style={styles.resultText}>{item.description}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  searchLink: { marginTop: 8 },
  searchLinkText: { color: "#2563eb", fontWeight: "600", fontSize: 13 },
  modalContainer: { flex: 1, backgroundColor: "#fff", paddingTop: 60, paddingHorizontal: 16 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 16, fontWeight: "700" },
  cancelText: { color: "#666", fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  spinner: { marginTop: 16 },
  error: { color: "#dc2626", marginTop: 12 },
  resultRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  resultText: { fontSize: 15, color: "#333" },
});
