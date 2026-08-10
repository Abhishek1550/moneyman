import { useState } from "react";
import { View, TextInput, ScrollView, TouchableOpacity, Text, StyleSheet } from "react-native";

// Free-text field with autocomplete suggestions drawn from values you've
// already used - used for category, place, and person fields alike. There
// are no preset values for any of them.
export default function TagInput({ value, onChange, suggestions, placeholder }) {
  const [focused, setFocused] = useState(false);

  const filtered = value
    ? suggestions.filter((s) => s.toLowerCase().includes(value.toLowerCase()) && s.toLowerCase() !== value.toLowerCase())
    : suggestions;

  const showSuggestions = focused && filtered.length > 0;

  return (
    <View>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
      />
      {showSuggestions && (
        <View style={styles.suggestionBox}>
          {/* A plain ScrollView, not a FlatList - nesting a virtualized list
              inside the screen's outer ScrollView made taps on suggestions
              register unreliably on Android. */}
          <ScrollView keyboardShouldPersistTaps="handled">
            {filtered.slice(0, 6).map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.suggestionItem}
                onPress={() => {
                  onChange(item);
                  setFocused(false);
                }}
              >
                <Text>{item}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  suggestionBox: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    maxHeight: 180,
    backgroundColor: "#fff",
  },
  suggestionItem: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
});
