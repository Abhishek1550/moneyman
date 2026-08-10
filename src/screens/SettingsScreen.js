import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useUid, useAuthEmail } from "../lib/AuthContext";
import { useCategoryLookup } from "../lib/categoryLookup";
import { usePlaceLookup } from "../lib/placeLookup";

export default function SettingsScreen({ navigation }) {
  const uid = useUid();
  const email = useAuthEmail();
  const { categories } = useCategoryLookup(uid);
  const { places } = usePlaceLookup(uid);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.row} onPress={() => navigation.navigate("BackupSettings")}>
        <View>
          <Text style={styles.rowTitle}>Sign in & Backup</Text>
          <Text style={styles.rowSubtitle}>{email ? `Backed up as ${email}` : "Not backed up yet"}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row} onPress={() => navigation.navigate("Categories")}>
        <View>
          <Text style={styles.rowTitle}>Categories</Text>
          <Text style={styles.rowSubtitle}>
            {categories.length === 0 ? "None yet" : `${categories.length} categor${categories.length === 1 ? "y" : "ies"}`}
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row} onPress={() => navigation.navigate("Places")}>
        <View>
          <Text style={styles.rowTitle}>Places</Text>
          <Text style={styles.rowSubtitle}>
            {places.length === 0 ? "None yet" : `${places.length} place${places.length === 1 ? "" : "s"}`}
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  rowTitle: { fontSize: 16, fontWeight: "600" },
  rowSubtitle: { fontSize: 13, color: "#888", marginTop: 2 },
  chevron: { fontSize: 22, color: "#ccc" },
});
