// Jest setup file for React Native Firebase and other Native Modules

import 'react-native';

// Set global retry limit for flaky tests (e.g., BLE/async events)
jest.retryTimes(3);

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

// Mock @notifee/react-native
jest.mock('@notifee/react-native', () => ({
  displayNotification: jest.fn(),
  createChannel: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));

// Mock @react-native-firebase/app
jest.mock('@react-native-firebase/app', () => ({
  app: jest.fn(() => ({
    options: { apiKey: 'mock-api-key' },
  })),
}));

// Mock firebase-admin
const mockAdminDbRef = {
  set: jest.fn().mockResolvedValue(),
  update: jest.fn().mockResolvedValue(),
  remove: jest.fn().mockResolvedValue(),
};
const mockAdminFirestoreDoc = {
  get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ name: 'Test Group', members: ['user1', 'user2'], role: 'employee' }) }),
  set: jest.fn().mockResolvedValue(),
  update: jest.fn().mockResolvedValue(),
  delete: jest.fn().mockResolvedValue(),
};
const mockAdminFirestoreColl = {
  doc: jest.fn().mockReturnValue(mockAdminFirestoreDoc),
  where: jest.fn().mockReturnValue({
    get: jest.fn().mockResolvedValue({ empty: false, docs: [{ id: 'user2', data: () => ({ role: 'employee' }) }] }),
  }),
  add: jest.fn().mockResolvedValue(),
};
const mockAdminInstance = {
  initializeApp: jest.fn(),
  firestore: Object.assign(jest.fn(() => ({ collection: () => mockAdminFirestoreColl })), {
    FieldPath: jest.fn((...args) => args.join('.')),
    FieldValue: { delete: jest.fn(), serverTimestamp: jest.fn() }
  }),
  database: jest.fn(() => ({ ref: () => mockAdminDbRef })),
  messaging: jest.fn(() => ({ sendEach: jest.fn().mockResolvedValue({ successCount: 1 }) })),
};
jest.mock('firebase-admin', () => mockAdminInstance);

// Mock @react-native-firebase/auth
const mockAuthInstance = {
  onAuthStateChanged: jest.fn(() => jest.fn()), // returns unsubscribe function
  signInWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: { uid: 'test-uid' } })),
  createUserWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: { uid: 'test-uid' } })),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
  signOut: jest.fn(() => Promise.resolve()),
  currentUser: { uid: 'test-uid', email: 'test@example.com' },
  app: {
    options: {
      apiKey: 'mock-api-key',
    },
  },
};
const mockAuth = jest.fn(() => mockAuthInstance);
mockAuth.FieldValue = {
  serverTimestamp: jest.fn(() => 'mock-timestamp'),
};
jest.mock('@react-native-firebase/auth', () => mockAuth);

// Mock @react-native-firebase/firestore
const docMock = {
  get: jest.fn(() => Promise.resolve({ exists: true, data: () => ({ value: 'valid-admin-code' }) })),
  set: jest.fn(() => Promise.resolve()),
  update: jest.fn(() => Promise.resolve()),
  onSnapshot: jest.fn((callback) => {
    callback({
      exists: true,
      id: 'test-uid',
      data: () => ({ name: 'Test User', role: 'employee' }),
    });
    return jest.fn(); // unsubscribe
  }),
};

const collectionMock = {
  doc: jest.fn(() => docMock),
  get: jest.fn(() => Promise.resolve({
    docs: [
      { id: '1', data: () => ({ name: 'Emp 1', role: 'employee' }) },
      { id: '2', data: () => ({ name: 'Emp 2', role: 'employee' }) }
    ]
  })),
};

const firestoreInstance = {
  collection: jest.fn(() => collectionMock),
  runTransaction: jest.fn((callback) => callback({
    get: jest.fn(() => Promise.resolve({ exists: true, data: () => ({ count: 10 }) })),
    set: jest.fn(),
  })),
};

const mockFirestore = jest.fn(() => firestoreInstance);
mockFirestore.FieldValue = {
  serverTimestamp: jest.fn(() => 'mock-timestamp'),
  increment: jest.fn(val => ({ type: 'increment', value: val })),
  delete: jest.fn(() => ({ type: 'delete' })),
};
mockFirestore.FieldPath = jest.fn((...args) => args.join('.'));
jest.mock('@react-native-firebase/firestore', () => mockFirestore);

// Mock @react-native-firebase/database
const refMock = {
  on: jest.fn((event, callback) => {
    callback({
      val: () => ({
        msg1: { senderId: 'other-uid', senderName: 'Other', text: 'Hello', timestamp: 12345678 }
      })
    });
    return jest.fn(); // unsubscribe
  }),
  off: jest.fn(),
  once: jest.fn(() => Promise.resolve({ val: () => ({}) })),
  push: jest.fn(() => ({ key: 'mock-msg-key', set: jest.fn(() => Promise.resolve()) })),
  set: jest.fn(() => Promise.resolve()),
  update: jest.fn(() => Promise.resolve()),
  remove: jest.fn(() => Promise.resolve()),
};

const databaseInstance = {
  ref: jest.fn(() => refMock),
};
const mockDatabase = jest.fn(() => databaseInstance);
mockDatabase.ServerValue = { TIMESTAMP: 'mock-timestamp' };
jest.mock('@react-native-firebase/database', () => mockDatabase);

// Mock @react-native-firebase/functions
jest.mock('@react-native-firebase/functions', () => () => ({
  httpsCallable: jest.fn(() => jest.fn(() => Promise.resolve({ data: { success: true } }))),
}));

// Mock @react-native-firebase/storage
const mockStorageInstance = {
  ref: jest.fn(() => ({
    putFile: jest.fn(() => Promise.resolve()),
    getDownloadURL: jest.fn(() => Promise.resolve('mock-download-url')),
  })),
};
const mockStorage = jest.fn(() => mockStorageInstance);
jest.mock('@react-native-firebase/storage', () => mockStorage);

// Mock @react-native-firebase/messaging
jest.mock('@react-native-firebase/messaging', () => () => ({
  getToken: jest.fn(() => Promise.resolve('mock-fcm-token')),
  requestPermission: jest.fn(() => Promise.resolve(1)),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn(() => Promise.resolve(null)),
}));

// Mock @react-navigation/native and safe-area-context
jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      setOptions: jest.fn(),
    }),
    useRoute: () => ({
      params: { conversationId: 'test-conv-id', emp: { employeeId: 'AMB-001', name: 'Test Emp' } },
    }),
    useFocusEffect: jest.fn((effect) => effect()),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }) => children,
  SafeAreaView: ({ children }) => children,
}));

// Mock react-native-permissions
jest.mock('react-native-permissions', () => ({
  check: jest.fn(() => Promise.resolve('granted')),
  request: jest.fn(() => Promise.resolve('granted')),
  PERMISSIONS: {
    ANDROID: { ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION' },
    IOS: { LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE' },
  },
  RESULTS: { GRANTED: 'granted' },
}));

// Silence React Native animated warning
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');

// Mock react-native-background-actions
jest.mock('react-native-background-actions', () => ({
  start: jest.fn(() => Promise.resolve()),
  stop: jest.fn(() => Promise.resolve()),
  isRunning: jest.fn(() => false),
}));
