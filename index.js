import { AppRegistry } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AndroidStyle,
} from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import App from './src/App';
const appName = 'AttendanceApp';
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

// ── FCM background handler ────────────────────────────────────────────────
// Cloud Functions deliver chat messages as DATA-ONLY payloads to mobile tokens
// (see functions/index.js → sendChatNotification). That suppresses Android's
// default "Attendance App / dot" notification UI and lets us render the same
// styled Notifee notification we use in the foreground — avatar, BIGTEXT,
// grouped, tappable.
const CHAT_CHANNEL_ID = 'chat';

async function ensureChatChannel() {
  await notifee.createChannel({
    id:         CHAT_CHANNEL_ID,
    name:       'Messages',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound:      'default',
  });
}

async function displayChatFromData(data) {
  if (!data || data.type !== 'chat') return;

  await ensureChatChannel();

  const isBroadcast = data.isBroadcast === '1' || data.isBroadcast === true;
  const rawSender   = data.senderName || data.title || 'New message';
  const cleanSender = rawSender.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\s*/u, '');
  const title       = isBroadcast ? `${cleanSender} — Announcement` : cleanSender;

  const trimmed = String(data.body || '').trim();
  const body = !trimmed
    ? 'Sent a message'
    : trimmed.length > 140 ? trimmed.slice(0, 137) + '…' : trimmed;

  await notifee.displayNotification({
    id:    `chat_${data.conversationId}`,
    title,
    body,
    data: {
      type: 'chat',
      conversationId: String(data.conversationId || ''),
      isBroadcast:    isBroadcast ? '1' : '0',
      senderName:     cleanSender,
    },
    android: {
      channelId:         CHAT_CHANNEL_ID,
      smallIcon:         'ic_launcher',
      largeIcon:         'ic_launcher',
      circularLargeIcon: true,
      color:             isBroadcast ? '#7C3AED' : '#2563EB',
      showTimestamp:     true,
      groupId:           'chat_messages',
      subText:           isBroadcast ? 'Announcement' : 'Message',
      style:             { type: AndroidStyle.BIGTEXT, text: body },
      pressAction:       { id: 'open_chat', launchActivity: 'default' },
      importance:        AndroidImportance.HIGH,
    },
  });
}

messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  try {
    await displayChatFromData(remoteMessage?.data);
  } catch (err) {
    console.warn('[FCM background] display error:', err);
  }
});

AppRegistry.registerComponent('main', () => App);
AppRegistry.registerComponent('AttendanceApp', () => App);

