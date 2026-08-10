import { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Linking, StyleSheet, Alert } from "react-native";
import { useUid } from "../lib/AuthContext";
import { usePlaceLookup } from "../lib/placeLookup";
import { renamePlace, setPlaceArchived } from "../lib/places";
import RenameModal from "../components/RenameModal";

export default function PlacesScreen() {
  const uid = useUid();
  const { places } = usePlaceLookup(uid);
  const [renaming, setRenaming] = useState(null); // { id, name } | null

  async function handleRenameSubmit(newName) {
    try {
      await renamePlace(uid, renaming.id, newName);
      setRenaming(null);
    } catch (err) {
      Alert.alert("Couldn't rename", err.message);
    }
  }

  async function handleToggleArchived(id, archived) {
    try {
      await setPlaceArchived(uid, id, archived);
    } catch (err) {
      Alert.alert("Couldn't update", err.message);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        These power autocomplete while adding an expense. Renaming updates the name everywhere,
        including on expenses you've already logged. Archiving just hides it from future
        suggestions - it doesn't touch existing expenses.
      </Text>
      <FlatList
        data={places}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.placeName, item.archived && styles.archivedText]}>
                {item.name}
                {item.archived ? " (archived)" : ""}
              </Text>
              {!!item.mapsLink && (
                <TouchableOpacity onPress={() => Linking.openURL(item.mapsLink)}>
                  <Text style={styles.mapsLink}>Open in Maps</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => setRenaming({ id: item.id, name: item.name })}>
                <Text style={styles.actionText}>Rename</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleToggleArchived(item.id, !item.archived)}>
                <Text style={styles.actionText}>{item.archived ? "Unarchive" : "Archive"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No places yet - they'll show up here once you add your first expense.</Text>
        }
      />

      <RenameModal
        visible={!!renaming}
        title="Rename place"
        initialValue={renaming?.name}
        onCancel={() => setRenaming(null)}
        onSubmit={handleRenameSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  hint: { fontSize: 12, color: "#888", padding: 16, paddingBottom: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  placeName: { fontSize: 15, fontWeight: "600", color: "#333" },
  mapsLink: { color: "#2563eb", fontSize: 13, marginTop: 2 },
  archivedText: { color: "#999", fontStyle: "italic" },
  actions: { flexDirection: "row", gap: 16 },
  actionText: { color: "#2563eb", fontWeight: "600" },
  empty: { textAlign: "center", color: "#888", marginTop: 40 },
});
