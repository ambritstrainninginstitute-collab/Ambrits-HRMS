// @react-native-firebase auto-initialises from google-services.json (Android)
// and GoogleService-Info.plist (iOS) — no manual init needed.
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import messaging from '@react-native-firebase/messaging';
import database from '@react-native-firebase/database';
import functions from '@react-native-firebase/functions';
import storage from '@react-native-firebase/storage';

export { auth, firestore, messaging, database, functions, storage };
