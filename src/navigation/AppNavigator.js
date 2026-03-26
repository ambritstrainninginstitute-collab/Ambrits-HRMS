import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth } from '../context/AuthContext';
import { COLORS, ROLES } from '../utils/constants';

// Auth screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Admin screens
import AdminDashboard from '../screens/admin/AdminDashboard';
import EmployeeManagement from '../screens/admin/EmployeeManagement';
import ReportsScreen from '../screens/admin/ReportsScreen';

// Employee screens
import EmployeeDashboard from '../screens/employee/EmployeeDashboard';
import HistoryScreen from '../screens/employee/HistoryScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ── Tab icon component (pure text fallback, no icon library needed) ──
const TabIcon = ({ label, focused }) => (
  <View style={{ alignItems: 'center' }}>
    <View style={{
      width: 6, height: 6, borderRadius: 3,
      backgroundColor: focused ? COLORS.primary : 'transparent',
      marginBottom: 2,
    }} />
  </View>
);

// ── Admin tab navigator ──────────────────────────────────────────────
const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      tabBarStyle: {
        backgroundColor: COLORS.card,
        borderTopColor: COLORS.border,
        height: 60,
        paddingBottom: 8,
      },
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
    })}
  >
    <Tab.Screen name="Dashboard" component={AdminDashboard} options={{ tabBarLabel: 'Dashboard' }} />
    <Tab.Screen name="Employees" component={EmployeeManagement} options={{ tabBarLabel: 'Employees' }} />
    <Tab.Screen name="Reports"   component={ReportsScreen}      options={{ tabBarLabel: 'Reports' }} />
  </Tab.Navigator>
);

// ── Employee tab navigator ───────────────────────────────────────────
const EmployeeTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      tabBarStyle: {
        backgroundColor: COLORS.card,
        borderTopColor: COLORS.border,
        height: 60,
        paddingBottom: 8,
      },
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
    })}
  >
    <Tab.Screen name="Home"    component={EmployeeDashboard} options={{ tabBarLabel: 'Home' }} />
    <Tab.Screen name="History" component={HistoryScreen}     options={{ tabBarLabel: 'History' }} />
  </Tab.Navigator>
);

// ── Root navigator ───────────────────────────────────────────────────
const AppNavigator = () => {
  const { user, profile, loading } = useAuth();

  // Show spinner while Firebase auth OR profile is loading
  if (loading || (user && !profile)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        // ── Unauthenticated ──────────────────────────────────────────
        <>
          <Stack.Screen name="Login"    component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : profile?.role === ROLES.ADMIN ? (
        // ── Admin ────────────────────────────────────────────────────
        <Stack.Screen name="AdminApp" component={AdminTabs} />
      ) : (
        // ── Employee ─────────────────────────────────────────────────
        <Stack.Screen name="EmployeeApp" component={EmployeeTabs} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
