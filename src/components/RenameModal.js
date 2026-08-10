import { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Modal, StyleSheet } from "react-native";

// Simple text-input modal used for renaming a category/subcategory. Not
// using Alert.prompt since that's iOS-only in React Native.
export default function RenameModal({ visible, title, initialValue, onCancel, onSubmit }) {
  const [value, setValue] = useState(initialValue || "");

  useEffect(() => {
    if (visible) setValue(initialValue || "");
  }, [visible, initialValue]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          <TextInput style={styles.input} value={value} onChangeText={setValue} autoFocus />
          <View style={styles.actions}>
            <TouchableOpacity onPress={onCancel} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => value.trim() && onSubmit(value.trim())}
              style={styles.saveButton}
            >
              <Text style={styles.saveText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    padding: 24,
  },
  sheet: { backgroundColor: "#fff", borderRadius: 12, padding: 20 },
  title: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  actions: { flexDirection: "row", justifyContent: "flex-end", marginTop: 16, gap: 16 },
  cancelButton: { paddingVertical: 8, paddingHorizontal: 4 },
  cancelText: { color: "#666", fontWeight: "600" },
  saveButton: { paddingVertical: 8, paddingHorizontal: 4 },
  saveText: { color: "#2563eb", fontWeight: "700" },
});
