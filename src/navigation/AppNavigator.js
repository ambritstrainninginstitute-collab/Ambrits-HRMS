import React from 'react';
import { ActivityIndicator, View, Text, TouchableOpacity } from 'react-native';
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
  const { user, profile, loading, logout } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Logged in but Firestore profile doc missing (registration write failed)
  if (user && !profile) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background, padding: 32 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 10, textAlign: 'center' }}>
          Account Setup Incomplete
        </Text>
        <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32 }}>
          Your account was not fully created. Please sign out and register again.
        </Text>
        <TouchableOpacity
          onPress={logout}
          style={{ backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32 }}
        >
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700' }}>Sign Out & Register Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Login"    component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : profile?.role === ROLES.ADMIN ? (
        <Stack.Screen name="AdminApp" component={AdminTabs} />
      ) : (
        <Stack.Screen name="EmployeeApp" component={EmployeeTabs} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
