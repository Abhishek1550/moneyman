import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthProvider } from "./src/lib/AuthContext";
import ExpenseListScreen from "./src/screens/ExpenseListScreen";
import AddExpenseScreen from "./src/screens/AddExpenseScreen";
import EditExpenseScreen from "./src/screens/EditExpenseScreen";
import RecurringListScreen from "./src/screens/RecurringListScreen";
import AddRecurringScreen from "./src/screens/AddRecurringScreen";
import SummaryScreen from "./src/screens/SummaryScreen";
import SettingsScreen from "./src/screens/SettingsScreen";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <Stack.Navigator>
            <Stack.Screen name="Expenses" component={ExpenseListScreen} />
            <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: "Add Expense" }} />
            <Stack.Screen name="EditExpense" component={EditExpenseScreen} options={{ title: "Edit Expense" }} />
            <Stack.Screen name="Recurring" component={RecurringListScreen} options={{ title: "Recurring Expenses" }} />
            <Stack.Screen name="AddRecurring" component={AddRecurringScreen} options={{ title: "Add Recurring Expense" }} />
            <Stack.Screen name="Summary" component={SummaryScreen} options={{ title: "Summary" }} />
            <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
          </Stack.Navigator>
        </NavigationContainer>
      </AuthProvider>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
