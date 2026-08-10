import { useMemo, useState } from "react";
import { View, Text, SectionList, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { useUid } from "../lib/AuthContext";
import { useCategoryLookup } from "../lib/categoryLookup";
import { renameCategory, setCategoryArchived } from "../lib/categories";
import { renameSubcategory, setSubcategoryArchived } from "../lib/subcategories";
import RenameModal from "../components/RenameModal";

export default function CategoriesScreen() {
  const uid = useUid();
  const { categories, subcategories } = useCategoryLookup(uid);
  const [renaming, setRenaming] = useState(null); // { type: "category" | "subcategory", id, name } | null

  const sections = useMemo(
    () =>
      categories.map((category) => ({
        id: category.id,
        title: category.name,
        archived: category.archived,
        data: subcategories
          .filter((s) => s.categoryId === category.id)
          .sort((a, b) => a.name.localeCompare(b.name)),
      })),
    [categories, subcategories]
  );

  async function handleRenameSubmit(newName) {
    try {
      if (renaming.type === "category") {
        await renameCategory(uid, renaming.id, newName);
      } else {
        await renameSubcategory(uid, renaming.id, newName);
      }
      setRenaming(null);
    } catch (err) {
      Alert.alert("Couldn't rename", err.message);
    }
  }

  async function handleToggleCategoryArchived(id, archived) {
    try {
      await setCategoryArchived(uid, id, archived);
    } catch (err) {
      Alert.alert("Couldn't update", err.message);
    }
  }

  async function handleToggleSubcategoryArchived(id, archived) {
    try {
      await setSubcategoryArchived(uid, id, archived);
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
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, section.archived && styles.archivedText]}>
              {section.title}
              {section.archived ? " (archived)" : ""}
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => setRenaming({ type: "category", id: section.id, name: section.title })}
              >
                <Text style={styles.actionText}>Rename</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleToggleCategoryArchived(section.id, !section.archived)}
              >
                <Text style={styles.actionText}>{section.archived ? "Unarchive" : "Archive"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={[styles.subcategoryName, item.archived && styles.archivedText]}>
              {item.name}
              {item.archived ? " (archived)" : ""}
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => setRenaming({ type: "subcategory", id: item.id, name: item.name })}
              >
                <Text style={styles.actionText}>Rename</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleToggleSubcategoryArchived(item.id, !item.archived)}
              >
                <Text style={styles.actionText}>{item.archived ? "Unarchive" : "Archive"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No categories yet - they'll show up here once you add your first expense.</Text>
        }
      />

      <RenameModal
        visible={!!renaming}
        title={renaming?.type === "category" ? "Rename category" : "Rename subcategory"}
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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#f6f6f6",
  },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    paddingLeft: 32,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  subcategoryName: { fontSize: 15, color: "#333" },
  archivedText: { color: "#999", fontStyle: "italic" },
  actions: { flexDirection: "row", gap: 16 },
  actionText: { color: "#2563eb", fontWeight: "600" },
  empty: { textAlign: "center", color: "#888", marginTop: 40 },
});
