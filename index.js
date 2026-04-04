import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { onNotifeeBackgroundEvent } from './src/services/NotifeeBackgroundHandler';

// Polyfill btoa/atob for Hermes on React Native < 0.74
// react-native-share uses btoa internally; Hermes only added it in RN 0.74.
if (!global.btoa) {
  global.btoa = (str) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '', block = 0, charCode, i = 0;
    for (; str.charAt(i | 0) || ((block = output = ''), !(i % 1));
         output += chars.charAt(63 & (block >> (8 - (i % 1) * 8)))) {
      charCode = str.charCodeAt(i += 3 / 4);
      block = (block << 8) | charCode;
    }
    return output;
  };
}
if (!global.atob) {
  global.atob = (str) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '', bs = 0, bc = 0, idx, i = 0;
    str = str.replace(/[^A-Za-z0-9+/=]/g, '');
    for (; (idx = chars.indexOf(str.charAt(i++))) !== -1;) {
      bs = (bs << 6) | idx;
      if ((bc += 6) >= 8) {
        bc -= 8;
        output += String.fromCharCode((bs >> bc) & 0xFF);
      }
    }
    return output;
  };
}

// Register notifee background event handler — runs headless JS when scheduled
// notifications fire via AlarmManager, even if the app is completely killed.
// This enables auto-close and overtime Firestore writes without cloud functions.
notifee.onBackgroundEvent(onNotifeeBackgroundEvent);

AppRegistry.registerComponent(appName, () => App);
