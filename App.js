import { StatusBar } from "expo-status-bar";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { AuthProvider } from "./src/lib/AuthContext";
import ExpenseListScreen from "./src/screens/ExpenseListScreen";
import FiltersScreen from "./src/screens/FiltersScreen";
import AddExpenseScreen from "./src/screens/AddExpenseScreen";
import EditExpenseScreen from "./src/screens/EditExpenseScreen";
import RecurringListScreen from "./src/screens/RecurringListScreen";
import AddRecurringScreen from "./src/screens/AddRecurringScreen";
import SummaryScreen from "./src/screens/SummaryScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import BackupSettingsScreen from "./src/screens/BackupSettingsScreen";
import CategoriesScreen from "./src/screens/CategoriesScreen";
import PlacesScreen from "./src/screens/PlacesScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Each tab owns its own stack so screens like Add/Edit Expense push on top
// of the Expenses tab specifically, while the tab bar itself stays put.
function ExpensesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="ExpensesList" component={ExpenseListScreen} options={{ title: "Expenses" }} />
      <Stack.Screen name="Filters" component={FiltersScreen} options={{ title: "Filters" }} />
      <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: "Add Expense" }} />
      <Stack.Screen name="EditExpense" component={EditExpenseScreen} options={{ title: "Edit Expense" }} />
    </Stack.Navigator>
  );
}

function RecurringStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="RecurringList" component={RecurringListScreen} options={{ title: "Recurring Expenses" }} />
      <Stack.Screen name="AddRecurring" component={AddRecurringScreen} options={{ title: "Add Recurring Expense" }} />
    </Stack.Navigator>
  );
}

function SummaryStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="SummaryHome" component={SummaryScreen} options={{ title: "Summary" }} />
    </Stack.Navigator>
  );
}

function SettingsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="SettingsHome" component={SettingsScreen} options={{ title: "Settings" }} />
      <Stack.Screen name="BackupSettings" component={BackupSettingsScreen} options={{ title: "Sign in & Backup" }} />
      <Stack.Screen name="Categories" component={CategoriesScreen} options={{ title: "Categories" }} />
      <Stack.Screen name="Places" component={PlacesScreen} options={{ title: "Places" }} />
    </Stack.Navigator>
  );
}

const TAB_ICONS = {
  ExpensesTab: "💰",
  RecurringTab: "🔁",
  SummaryTab: "📊",
  SettingsTab: "⚙️",
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <Tab.Navigator
            screenOptions={({ route }) => ({
              headerShown: false,
              tabBarIcon: ({ size }) => <Text style={{ fontSize: size }}>{TAB_ICONS[route.name]}</Text>,
            })}
          >
            <Tab.Screen name="ExpensesTab" component={ExpensesStack} options={{ title: "Expenses" }} />
            <Tab.Screen name="RecurringTab" component={RecurringStack} options={{ title: "Recurring" }} />
            <Tab.Screen name="SummaryTab" component={SummaryStack} options={{ title: "Summary" }} />
            <Tab.Screen name="SettingsTab" component={SettingsStack} options={{ title: "Settings" }} />
          </Tab.Navigator>
        </NavigationContainer>
      </AuthProvider>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
