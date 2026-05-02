import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef } from '@react-navigation/native';

import { useAuth } from '../context/AuthContext';
import { COLORS, ROLES } from '../utils/constants';
import LeaveService from '../services/LeaveService';
import ChatService from '../services/ChatService';
import NotificationService from '../services/NotificationService';

// Shared navigation ref — used by notifee press handlers to deep-link
// into the chat section when a notification is tapped.
export const navigationRef = createNavigationContainerRef();

/**
 * Deep-link from a tapped chat notification.
 * Sends the user to the Conversations tab (the "message section"); for the
 * broadcast channel we have enough data to push straight into the Chat screen.
 */
export function navigateToChatNotification(data) {
  if (!navigationRef.isReady() || !data) return;
  const { conversationId, isBroadcast, senderName } = data;
  const broadcast = isBroadcast === '1' || isBroadcast === true;

  // Pick the right top-level stack based on which one is currently mounted.
  const rootState = navigationRef.getRootState();
  const root = rootState?.routes?.[rootState.index ?? 0]?.name;

  if (!root || (root !== 'AdminApp' && root !== 'EmployeeApp')) return;

  const tabsScreen = root === 'AdminApp' ? 'AdminTabs' : 'EmployeeTabs';

  // Always land on the Messages tab first — guarantees the user sees their
  // inbox even if the deeper push fails for any reason.
  navigationRef.navigate(root, {
    screen: tabsScreen,
    params: { screen: 'Conversations' },
  });

  if (broadcast && conversationId === 'broadcast') {
    navigationRef.navigate(root, {
      screen: 'Chat',
      params: {
        conversationId: 'broadcast',
        otherName:      senderName || 'Announcements',
        isBroadcast:    true,
        isReadOnly:     root === 'EmployeeApp',
      },
    });
  }
}

// Auth screens
import LoginScreen from '../screens/auth/LoginScreen';

// Admin screens
import AdminDashboard from '../screens/admin/AdminDashboard';
import EmployeeManagement from '../screens/admin/EmployeeManagement';
import ReportsScreen from '../screens/admin/ReportsScreen';
import EmployeeDetailScreen from '../screens/admin/EmployeeDetailScreen';
import AdminSettingsScreen from '../screens/admin/AdminSettingsScreen';
import RequestsScreen from '../screens/admin/RequestsScreen';

// Employee screens
import EmployeeDashboard from '../screens/employee/EmployeeDashboard';
import HistoryScreen from '../screens/employee/HistoryScreen';

// Chat screens (shared by both roles)
import ConversationsScreen from '../screens/chat/ConversationsScreen';
import ChatScreen from '../screens/chat/ChatScreen';

// Profile screen (shared by both roles)
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

// ── Tab icon map ─────────────────────────────────────────────────────
const ICONS = {
  Dashboard:     { icon: '📊', label: 'Dashboard' },
  Employees:     { icon: '👥', label: 'Employees' },
  Reports:       { icon: '📅', label: 'Reports' },
  Notifications: { icon: '🔔', label: 'Notifications' },
  Conversations: { icon: '💬', label: 'Messages' },
  Settings:      { icon: '⚙️', label: 'Settings' },
  Home:          { icon: '🏠', label: 'Home' },
  History:       { icon: '📋', label: 'History' },
};

const TabIcon = ({ route, focused }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.45 }}>
    {ICONS[route.name]?.icon ?? '●'}
  </Text>
);

// ── Shared tab bar options ────────────────────────────────────────────
const tabBarOptions = (route) => ({
  headerShown: false,
  tabBarActiveTintColor: COLORS.primary,
  tabBarInactiveTintColor: COLORS.textMuted,
  tabBarStyle: {
    backgroundColor: COLORS.card,
    borderTopColor: COLORS.border,
    borderTopWidth: 1,
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
  tabBarIcon: ({ focused }) => <TabIcon route={route} focused={focused} />,
});

// ── Shared chat notification hook ────────────────────────────────────
// Fires a local system notification whenever a new message arrives while
// the user is NOT currently viewing that specific chat screen.
// activeChatRef is a shared ref set by ChatScreen when it gains/loses focus.
export const activeChatConvId = { current: null };

function useChatNotifications(userId) {
  useEffect(() => {
    if (!userId) return;

    const lastSeenTimestamp = {};
    const rtdbUnsubs = [];

    // ── Direct conversations ───────────────────────────────────────────
    const fsUnsub = ChatService.subscribeConversations(userId, convs => {
      convs.forEach(conv => {
        const convId = conv.id;
        if (lastSeenTimestamp[convId] !== undefined) return;

        // Seed with now so old messages don't trigger notifications on mount
        lastSeenTimestamp[convId] = Date.now();

        const unsub = ChatService.listenMessages(convId, msgs => {
          if (!msgs.length) return;
          const latest = msgs[msgs.length - 1];

          if (latest.senderId === userId) return;
          if ((latest.timestamp || 0) <= lastSeenTimestamp[convId]) return;

          lastSeenTimestamp[convId] = latest.timestamp || Date.now();

          // Don't notify if user is already looking at this conversation
          if (activeChatConvId.current === convId) return;

          NotificationService.notifyChatMessage(
            latest.senderName || 'New message',
            latest.text,
            convId,
          );
        });

        rtdbUnsubs.push(unsub);
      });
    });

    // ── Broadcast / Announcements channel ─────────────────────────────
    // The broadcast conversation uses participants:[] so it never appears
    // in subscribeConversations (array-contains query). Subscribe separately.
    lastSeenTimestamp['broadcast'] = Date.now(); // seed to skip old messages
    const broadcastUnsub = ChatService.listenMessages('broadcast', msgs => {
      if (!msgs.length) return;
      const latest = msgs[msgs.length - 1];

      if (latest.senderId === userId) return; // don't notify the sender
      if ((latest.timestamp || 0) <= lastSeenTimestamp['broadcast']) return;

      lastSeenTimestamp['broadcast'] = latest.timestamp || Date.now();

      if (activeChatConvId.current === 'broadcast') return;

      NotificationService.notifyChatMessage(
        latest.senderName || 'Announcement',
        latest.text,
        'broadcast',
        { isBroadcast: true },
      );
    });
    rtdbUnsubs.push(broadcastUnsub);

    return () => {
      fsUnsub();
      rtdbUnsubs.forEach(u => u && u());
    };
  }, [userId]);
}

// ── Hook: Real-time unread count ───────────────────────────────────────
const useTotalUnreadCount = (userId) => {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!userId) { setUnread(0); return; }
    const unsub = ChatService.subscribeUnreadCount(userId, setUnread);
    return () => unsub();
  }, [userId]);
  return unread;
};

// ── Admin tab navigator ───────────────────────────────────────────────
const AdminTabs = () => {
  const { user, profile } = useAuth();
  const unreadCount = useTotalUnreadCount(user?.uid);

  // Save the admin's FCM token as soon as the tab navigator mounts.
  // This is the earliest reliable point where both user and profile are
  // available. Doing it here (rather than only inside AdminDashboard)
  // guarantees the token is written to Firestore even if the dashboard
  // screen hasn't rendered yet — which is why admins were missing from
  // the getTokensForRole('admin') query in the Cloud Function.
  useEffect(() => {
    if (user?.uid) NotificationService.init(user.uid);
  }, [user?.uid]);

  useChatNotifications(user.uid);

  return (
    <Tab.Navigator screenOptions={({ route }) => tabBarOptions(route)}>
      <Tab.Screen name="Dashboard"     component={AdminDashboard}      options={{ tabBarLabel: 'Dashboard' }} />
      <Tab.Screen name="Employees"     component={EmployeeManagement}  options={{ tabBarLabel: 'Employees' }} />
      <Tab.Screen name="Reports"       component={ReportsScreen}       options={{ tabBarLabel: 'Reports' }} />
      <Tab.Screen name="Conversations" component={ConversationsScreen}
        options={{
          tabBarLabel: 'Messages',
          tabBarBadge: unreadCount > 0 ? unreadCount : null,
          tabBarBadgeStyle: { backgroundColor: COLORS.primary, fontSize: 10 },
        }}
      />
      <Tab.Screen name="Settings"      component={AdminSettingsScreen} options={{ tabBarLabel: 'Settings' }} />
    </Tab.Navigator>
  );
};

// ── Admin stack (tabs + push screens) ────────────────────────────────
const AdminStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AdminTabs"      component={AdminTabs} />
    <Stack.Screen name="Notifications"  component={RequestsScreen} />
    <Stack.Screen name="EmployeeDetail" component={EmployeeDetailScreen} />
    <Stack.Screen name="Chat"           component={ChatScreen} />
    <Stack.Screen name="Profile"        component={ProfileScreen} />
  </Stack.Navigator>
);

// ── Employee tab navigator ────────────────────────────────────────────
const EmployeeTabs = () => {
  const { user } = useAuth();
  const unreadCount = useTotalUnreadCount(user?.uid);

  useEffect(() => {
    if (user?.uid) NotificationService.init(user.uid);
  }, [user?.uid]);

  useChatNotifications(user.uid);

  return (
    <Tab.Navigator screenOptions={({ route }) => tabBarOptions(route)}>
      <Tab.Screen name="Home"          component={EmployeeDashboard}   options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Conversations" component={ConversationsScreen}
        options={{
          tabBarLabel: 'Messages',
          tabBarBadge: unreadCount > 0 ? unreadCount : null,
          tabBarBadgeStyle: { backgroundColor: COLORS.primary, fontSize: 10 },
        }}
      />
      <Tab.Screen name="History"       component={HistoryScreen}       options={{ tabBarLabel: 'History' }} />
    </Tab.Navigator>
  );
};

// ── Employee stack (tabs + chat push screen) ──────────────────────────
const EmployeeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="EmployeeTabs"   component={EmployeeTabs} />
    <Stack.Screen name="EmployeeDetail" component={EmployeeDetailScreen} />
    <Stack.Screen name="Chat"           component={ChatScreen} />
    <Stack.Screen name="Profile"        component={ProfileScreen} />
  </Stack.Navigator>
);

// ── Root navigator ────────────────────────────────────────────────────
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
      <View style={{
        flex: 1, justifyContent: 'center', alignItems: 'center',
        backgroundColor: COLORS.background, padding: 32,
      }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 10, textAlign: 'center' }}>
          Account Setup Incomplete
        </Text>
        <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32 }}>
          Your account was not fully created. Please sign out and register again.
        </Text>
        <TouchableOpacity
          onPress={logout}
          style={{
            backgroundColor: COLORS.primary,
            borderRadius: 14,
            paddingVertical: 14,
            paddingHorizontal: 32,
            elevation: 3,
            shadowColor: COLORS.primary,
            shadowOpacity: 0.3,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700' }}>
            Sign Out & Register Again
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
        </>
      ) : profile?.role === ROLES.ADMIN ? (
        <Stack.Screen name="AdminApp"    component={AdminStack} />
      ) : (
        <Stack.Screen name="EmployeeApp" component={EmployeeStack} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
