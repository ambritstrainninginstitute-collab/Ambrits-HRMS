import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, TouchableOpacity, Image, StyleSheet, Dimensions } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';

import { useAuth } from '../context/AuthContext';
import { COLORS, ROLES } from '../utils/constants';
import LeaveService from '../services/LeaveService';
import ChatService from '../services/ChatService';
import NotificationService from '../services/NotificationService';
import { activeChatConvId } from '../utils/navigationState';

const { width, height } = Dimensions.get('window');

/** 
 * Global Watermark Component
 * Rendered as an overlay with pointerEvents="none" to ensure visibility 
 * across all screens regardless of individual screen backgrounds.
 */
const Watermark = () => (
  <View
    pointerEvents="none"
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: -1, // Put it BEHIND everything
    }}
  >
    <Image
      source={require('../assets/logo.png')}
      style={{
        width: width * 0.75,
        height: width * 0.75,
        resizeMode: 'contain',
        opacity: 0.08, // Subtle ghost background
      }}
    />
  </View>
);

// Shared navigation ref — used by notifee press handlers to deep-link
export const navigationRef = createNavigationContainerRef();

export function navigateToChatNotification(data) {
  if (!navigationRef.isReady() || !data) return;
  const { conversationId, isBroadcast, senderName } = data;
  if (!conversationId) return;
  const broadcast = isBroadcast === '1' || isBroadcast === true;

  const rootState = navigationRef.getRootState();
  const root = rootState?.routes?.[rootState.index ?? 0]?.name;

  if (!root || (root !== 'AdminApp' && root !== 'EmployeeApp')) return;

  const tabsScreen = root === 'AdminApp' ? 'AdminTabs' : 'EmployeeTabs';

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
import LeaveScreen from '../screens/employee/LeaveScreen';
import EmployeeNotificationsScreen from '../screens/employee/NotificationsScreen';

// Chat screens (shared by both roles)
import ConversationsScreen from '../screens/chat/ConversationsScreen';
import ChatScreen from '../screens/chat/ChatScreen';

// Profile screen (shared by both roles)
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

const ICONS = {
  Dashboard:     { icon: '', label: 'Dashboard' },
  Employees:     { icon: '', label: 'Employees' },
  Reports:       { icon: '', label: 'Reports' },
  Notifications: { icon: '', label: 'Notifications' },
  Conversations: { icon: '', label: 'Messages' },
  Settings:      { icon: '', label: 'Settings' },
  Home:          { icon: '', label: 'Home' },
  Leave:         { icon: '', label: 'Leave' },
  History:       { icon: '', label: 'History' },
};

const TAB_ICON_PATH = {
  Dashboard: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  Employees: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V21h14v-4.5C15 14.17 10.33 13 8 13Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V21h6v-4.5c0-2.33-4.67-3.5-7-3.5Z',
  Reports: 'M3 13h2v8H3v-8Zm4-6h2v14H7V7Zm4 3h2v11h-2V10Zm4-8h2v19h-2V2Zm4 12h2v7h-2v-7Z',
  Notifications: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1l-2-2Z',
  Conversations: 'M4 4h16v12H5.17L4 17.17V4Zm2 4h12v2H6V8Zm0 4h8v2H6v-2Z',
  Settings: 'M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.02 7.02 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 1h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 7.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.39.32.6.22l2.39-.96c.51.4 1.05.71 1.63.94l.36 2.54c.04.24.25.42.49.42h3.8c.24 0 .45-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z',
  Home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8h5Z',
  Leave: 'M17 12h-5v5h5v-5ZM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2Zm3 18H5V8h14v11Z',
  History: 'M13 3a9 9 0 1 0 8.95 10h-2.02A7 7 0 1 1 13 5v3l4-4-4-4v3Zm-1 5h2v6h-6v-2h4V8Z',
};

const TabIconSvg = ({ route, focused }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path
      d={TAB_ICON_PATH[route.name] ?? TAB_ICON_PATH.Home}
      fill={focused ? COLORS.primary : COLORS.textMuted}
    />
  </Svg>
);

const tabBarOptions = (route) => ({
  headerShown: false,
  lazy: true,
  unmountOnBlur: false,
  tabBarActiveTintColor: COLORS.primary,
  tabBarInactiveTintColor: COLORS.textMuted,
  tabBarStyle: {
    backgroundColor: COLORS.card,
    borderTopColor: COLORS.border,
    borderTopWidth: 1,
    height: 66,
    paddingBottom: 10,
    paddingTop: 6,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -4 },
  },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
  tabBarIcon: ({ focused }) => <TabIconSvg route={route} focused={focused} />,
});


function useChatNotifications(userId) {
  useEffect(() => {
    if (!userId) return;

    const lastSeenTimestamp = {};
    const rtdbUnsubs = [];

    const fsUnsub = ChatService.subscribeConversations(userId, convs => {
      convs.forEach(conv => {
        const convId = conv.id;
        if (lastSeenTimestamp[convId] !== undefined) return;
        lastSeenTimestamp[convId] = Date.now();

        const unsub = ChatService.listenMessages(convId, msgs => {
          if (!msgs.length) return;
          const latest = msgs[msgs.length - 1];
          if (latest.senderId === userId) return;
          if ((latest.timestamp || 0) <= lastSeenTimestamp[convId]) return;
          lastSeenTimestamp[convId] = latest.timestamp || Date.now();
          // Send notification even if viewing chat actively (per user request)
          // if (activeChatConvId.current === convId) return;
          NotificationService.notifyChatMessage(latest.senderName || 'New message', latest.text, convId);
        });
        rtdbUnsubs.push(unsub);
      });
    });

    lastSeenTimestamp['broadcast'] = Date.now();
    const broadcastUnsub = ChatService.listenMessages('broadcast', msgs => {
      if (!msgs.length) return;
      const latest = msgs[msgs.length - 1];
      if (latest.senderId === userId) return;
      if ((latest.timestamp || 0) <= lastSeenTimestamp['broadcast']) return;
      lastSeenTimestamp['broadcast'] = latest.timestamp || Date.now();
      // Send notification even if viewing chat actively (per user request)
      // if (activeChatConvId.current === 'broadcast') return;
      NotificationService.notifyChatMessage(latest.senderName || 'Announcement', latest.text, 'broadcast', { isBroadcast: true });
    });
    rtdbUnsubs.push(broadcastUnsub);

    return () => {
      fsUnsub();
      rtdbUnsubs.forEach(u => u && u());
    };
  }, [userId]);
}

const useTotalUnreadCount = (userId) => {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!userId) { setUnread(0); return; }
    const unsub = ChatService.subscribeUnreadCount(userId, setUnread);
    return () => unsub();
  }, [userId]);
  return unread;
};

const AdminTabs = () => {
  const { user } = useAuth();
  const unreadCount = useTotalUnreadCount(user?.uid);

  useEffect(() => {
    if (user?.uid) NotificationService.init(user.uid);
  }, [user?.uid]);

  useChatNotifications(user.uid);

  return (
    <Tab.Navigator 
      screenOptions={({ route }) => tabBarOptions(route)}
      sceneContainerStyle={{ backgroundColor: 'transparent' }} // Make tabs transparent
    >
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

const AdminStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
    <Stack.Screen name="AdminTabs"      component={AdminTabs} />
    <Stack.Screen name="Notifications"  component={RequestsScreen} />
    <Stack.Screen name="EmployeeDetail" component={EmployeeDetailScreen} />
    <Stack.Screen name="Chat"           component={ChatScreen} />
    <Stack.Screen name="Profile"        component={ProfileScreen} />
  </Stack.Navigator>
);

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
      <Tab.Screen name="Leave"         component={LeaveScreen}         options={{ tabBarLabel: 'Leave' }} />
      <Tab.Screen name="History"       component={HistoryScreen}       options={{ tabBarLabel: 'History' }} />
    </Tab.Navigator>
  );
};

const EmployeeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
    <Stack.Screen name="EmployeeTabs"   component={EmployeeTabs} />
    <Stack.Screen name="Leave"          component={LeaveScreen} />
    <Stack.Screen name="Notifications"  component={EmployeeNotificationsScreen} />
    <Stack.Screen name="EmployeeDetail" component={EmployeeDetailScreen} />
    <Stack.Screen name="Chat"           component={ChatScreen} />
    <Stack.Screen name="Profile"        component={ProfileScreen} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const { user, profile, loading, logout } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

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
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Global Watermark (Behind) */}
      <Watermark />
      
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : profile?.role === ROLES.ADMIN ? (
          <Stack.Screen name="AdminApp"    component={AdminStack} />
        ) : (
          <Stack.Screen name="EmployeeApp" component={EmployeeStack} />
        )}
      </Stack.Navigator>
    </View>
  );
};

export default AppNavigator;
