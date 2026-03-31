import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { onNotifeeBackgroundEvent } from './src/services/NotifeeBackgroundHandler';

// Register notifee background event handler — runs headless JS when scheduled
// notifications fire via AlarmManager, even if the app is completely killed.
// This enables auto-close and overtime Firestore writes without cloud functions.
notifee.onBackgroundEvent(onNotifeeBackgroundEvent);

AppRegistry.registerComponent(appName, () => App);
