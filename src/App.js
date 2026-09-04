import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import notifee, { EventType } from '@notifee/react-native';
import { AuthProvider } from './context/AuthContext';
import AppNavigator, { navigationRef, navigateToChatNotification } from './navigation/AppNavigator';
import SettingsService from './services/SettingsService';
import { onNotifeeBackgroundEvent } from './services/NotifeeBackgroundHandler';
import GlobalErrorBoundary from './components/GlobalErrorBoundary';
import { COLORS } from './utils/constants';

const handleNotifeeEvent = ({ type, detail }) => {
  // Existing background/shift-end behaviour stays intact.
  onNotifeeBackgroundEvent({ type, detail });

  if (type === EventType.PRESS && detail?.notification?.data?.type === 'chat') {
    navigateToChatNotification(detail.notification.data);
  }
};

const App = () => {
  useEffect(() => {
    const unsubNotifee = notifee.onForegroundEvent(handleNotifeeEvent);

    // Cold-start: app was launched by tapping a notification while killed.
    notifee.getInitialNotification().then(initial => {
      if (initial?.notification?.data?.type === 'chat') {
        // Wait a tick for the navigation tree to mount before navigating.
        setTimeout(() => navigateToChatNotification(initial.notification.data), 600);
      }
    }).catch(() => {});

    return () => {
      unsubNotifee();
    };
  }, []);
  return (
    <GlobalErrorBoundary>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <AuthProvider>
          <NavigationContainer ref={navigationRef}>
            <AppNavigator />
          </NavigationContainer>
        </AuthProvider>
      </SafeAreaProvider>
    </GlobalErrorBoundary>
  );
};

export default App;
