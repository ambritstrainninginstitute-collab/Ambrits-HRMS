import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import notifee from '@notifee/react-native';
import { AuthProvider } from './context/AuthContext';
import AppNavigator from './navigation/AppNavigator';
import SettingsService from './services/SettingsService';
import { onNotifeeBackgroundEvent } from './services/NotifeeBackgroundHandler';
import { COLORS } from './utils/constants';

const App = () => {
  useEffect(() => {
    SettingsService.init();

    // Foreground handler: same logic as the background handler so that
    // shift-end / deadline Firestore writes happen even when the app is open
    // (the setTimeout-based timers in EmployeeDashboard are kept as a fallback).
    const unsubNotifee = notifee.onForegroundEvent(onNotifeeBackgroundEvent);

    return () => {
      SettingsService.dispose();
      unsubNotifee();
    };
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <AuthProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
};

export default App;
