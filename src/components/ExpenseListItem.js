import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { formatDate } from "../lib/dateUtils";

export default function ExpenseListItem({ expense, onPress }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <View style={styles.left}>
        <Text style={styles.category}>
          {expense.category}
          {!!expense.subcategory && ` › ${expense.subcategory}`}
        </Text>
        {!!(expense.place || expense.person) && (
          <Text style={styles.tags}>
            {[expense.place, expense.person].filter(Boolean).join(" · ")}
          </Text>
        )}
        {!!expense.note && <Text style={styles.note}>{expense.note}</Text>}
        <Text style={styles.date}>
          {formatDate(expense.date)}
          {expense.source === "split" && `  Split ${expense.groupIndex}/${expense.groupTotal}`}
          {expense.source === "recurring" && "  Recurring"}
        </Text>
      </View>
      <Text style={styles.amount}>₹{expense.amount.toFixed(2)}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  left: { flex: 1, paddingRight: 12 },
  category: { fontSize: 16, fontWeight: "600" },
  tags: { fontSize: 13, color: "#2563eb", marginTop: 2 },
  note: { fontSize: 14, color: "#555", marginTop: 2 },
  date: { fontSize: 12, color: "#888", marginTop: 4 },
  amount: { fontSize: 16, fontWeight: "700" },
});
