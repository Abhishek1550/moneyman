import { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useUid } from "../lib/AuthContext";
import { subscribeToRecurring, stopRecurring, deleteRecurringTemplate } from "../lib/recurring";
import { useCategoryLookup } from "../lib/categoryLookup";
import { usePlaceLookup } from "../lib/placeLookup";
import { formatDate } from "../lib/dateUtils";

export default function RecurringListScreen({ navigation }) {
  const uid = useUid();
  const insets = useSafeAreaInsets();
  const { categoryName, subcategoryName } = useCategoryLookup(uid);
  const { placeName } = usePlaceLookup(uid);
  const [templates, setTemplates] = useState([]);

  useEffect(() => subscribeToRecurring(uid, setTemplates), [uid]);

  function handleStop(id) {
    Alert.alert("Stop this recurring expense?", "No further monthly entries will be created.", [
      { text: "Cancel", style: "cancel" },
      { text: "Stop", style: "destructive", onPress: () => stopRecurring(uid, id) },
    ]);
  }

  function handleDelete(id) {
    Alert.alert("Delete this recurring expense?", "Already-generated entries stay in your expense list.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteRecurringTemplate(uid, id) },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <FlatList
        data={templates.sort((a, b) => b.startDate - a.startDate)}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.category}>
                {categoryName(item.categoryId)}
                {item.subcategoryId && ` › ${subcategoryName(item.subcategoryId)}`}
              </Text>
              {!!(item.placeId || item.person) && (
                <Text style={styles.tags}>
                  {[item.placeId ? placeName(item.placeId) : null, item.person]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              )}
              {!!item.note && <Text style={styles.note}>{item.note}</Text>}
              <Text style={styles.meta}>
                ₹{item.amount.toFixed(2)} / month · from {formatDate(item.startDate)}
                {item.endDate ? ` to ${formatDate(item.endDate)}` : " · open-ended"}
              </Text>
              <Text style={item.active ? styles.statusActive : styles.statusStopped}>
                {item.active ? "Active" : "Stopped"}
              </Text>
            </View>
            <View style={styles.actions}>
              {item.active && (
                <TouchableOpacity onPress={() => handleStop(item.id)}>
                  <Text style={styles.actionText}>Stop</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.actionTextDanger}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No recurring expenses yet.</Text>
        }
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: 20 + insets.bottom }]}
        onPress={() => navigation.navigate("AddRecurring")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  category: { fontSize: 16, fontWeight: "600" },
  tags: { fontSize: 13, color: "#2563eb", marginTop: 2 },
  note: { fontSize: 14, color: "#555", marginTop: 2 },
  meta: { fontSize: 12, color: "#888", marginTop: 4 },
  statusActive: { fontSize: 12, color: "#16a34a", marginTop: 4, fontWeight: "600" },
  statusStopped: { fontSize: 12, color: "#999", marginTop: 4, fontWeight: "600" },
  actions: { justifyContent: "center", alignItems: "flex-end", gap: 8 },
  actionText: { color: "#2563eb", fontWeight: "600" },
  actionTextDanger: { color: "#dc2626", fontWeight: "600" },
  empty: { textAlign: "center", color: "#888", marginTop: 40 },
  fab: {
    position: "absolute",
    right: 20,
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
