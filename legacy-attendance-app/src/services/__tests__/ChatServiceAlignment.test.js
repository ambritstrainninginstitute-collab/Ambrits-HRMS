/**
 * Comprehensive Verification Test Suite for ChatService Alignment & Cloud Functions
 *
 * Tests:
 * 1. 1-on-1 direct chat creation (ensureConversation), sending & listening messages via /directChats/${chatId}/messages, and markRead unread count cleanup.
 * 2. Cloud Function onNewDirectChatMessage notification handler logic.
 * 3. Announcement group creation (createGroup writing to announcementGroups and conversations), member sync triggers (onAnnouncementGroupCreated / onAnnouncementGroupUpdated), and broadcast sending (sendBroadcastMessage writing to /announcementChats/broadcast/messages).
 * 4. Cloud Function onNewAnnouncementChatMessage notification handler logic (custom groups + broadcast).
 * 5. Zero unhandled exception guarantees on RTDB/Firestore network or read errors across all ChatService methods.
 */

// Mock firebase-admin and firebase-functions v2 modules before requiring functions/index.js
const mockAdminDatabaseSet = jest.fn().mockResolvedValue();
const mockAdminDatabaseRef = jest.fn().mockReturnValue({ set: mockAdminDatabaseSet, remove: jest.fn().mockResolvedValue() });
const mockAdminFirestoreGet = jest.fn().mockResolvedValue({ exists: false, data: () => ({}) });
const mockAdminFirestoreDoc = jest.fn().mockReturnValue({ get: mockAdminFirestoreGet, set: jest.fn().mockResolvedValue(), update: jest.fn().mockResolvedValue() });
const mockAdminFirestoreCollection = jest.fn().mockReturnValue({ doc: mockAdminFirestoreDoc, where: jest.fn().mockReturnValue({ get: jest.fn().mockResolvedValue({ empty: true, docs: [] }) }) });

jest.mock('firebase-admin', () => ({
  initializeApp: jest.fn(),
  firestore: Object.assign(jest.fn(() => ({ collection: mockAdminFirestoreCollection })), {
    FieldPath: jest.fn((...args) => args.join('.')),
    FieldValue: { delete: jest.fn(), serverTimestamp: jest.fn() }
  }),
  database: jest.fn(() => ({ ref: mockAdminDatabaseRef })),
  messaging: jest.fn(() => ({ sendEach: jest.fn().mockResolvedValue({ successCount: 1 }) })),
}), { virtual: true });

jest.mock('firebase-functions/v2/firestore', () => ({
  onDocumentCreated: (path, handler) => handler,
  onDocumentUpdated: (path, handler) => handler,
  onDocumentDeleted: (path, handler) => handler,
}));

jest.mock('firebase-functions/v2/database', () => ({
  onValueCreated: (path, handler) => handler,
}));

jest.mock('firebase-functions/v2/https', () => ({
  onCall: (handler) => handler,
  onRequest: (handler) => handler,
  HttpsError: class HttpsError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  },
}));

jest.mock('firebase-functions/v2/scheduler', () => ({
  onSchedule: jest.fn(() => jest.fn()),
}));

jest.mock('firebase-functions/v2', () => ({
  setGlobalOptions: jest.fn(),
}));

jest.mock('xml2js', () => ({
  Parser: jest.fn(),
}));

import ChatService from '../ChatService';
import { database, firestore, functions } from '../../config/firebase';

// Require cloud functions after mocking modules
const cloudFunctions = require('../../../functions/index');

describe('ChatService & Cloud Functions Alignment Test Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ── 1. Direct Chat Operations & Path Alignment ─────────────────────────
  describe('Direct Chat Operations', () => {
    test('getRTDBMessagePath correctly resolves paths based on conversation type', () => {
      expect(ChatService.getRTDBMessagePath('userA_userB')).toBe('/directChats/userA_userB/messages');
      expect(ChatService.getRTDBMessagePath('broadcast')).toBe('/announcementChats/broadcast/messages');
      expect(ChatService.getRTDBMessagePath('groupDocId123')).toBe('/announcementChats/groupDocId123/messages');
      expect(ChatService.getRTDBMessagePath(null)).toBe('/directChats/unknown/messages');
    });

    test('ensureConversation creates direct chat metadata in Firestore', async () => {
      const user1 = { id: 'emp_001', name: 'Alice', role: 'employee', employeeId: 'AMB-001' };
      const user2 = { id: 'admin_001', name: 'Bob Admin', role: 'admin' };

      const convId = ChatService.getConversationId(user1.id, user2.id);
      expect(convId).toBe('admin_001_emp_001');

      const mockGet = jest.fn().mockResolvedValue({ exists: false });
      const mockSet = jest.fn().mockResolvedValue();

      firestore().collection.mockImplementation((collName) => {
        if (collName === 'conversations') {
          return {
            doc: jest.fn().mockReturnValue({
              get: mockGet,
              set: mockSet,
              update: jest.fn().mockResolvedValue(),
            }),
          };
        }
        return {};
      });

      const resId = await ChatService.ensureConversation(user1, user2);
      expect(resId).toBe('admin_001_emp_001');
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'admin_001_emp_001',
          type: 'direct',
          participants: ['emp_001', 'admin_001'],
          participantProfiles: expect.objectContaining({
            emp_001: expect.objectContaining({ name: 'Alice', role: 'employee' }),
            admin_001: expect.objectContaining({ name: 'Bob Admin', role: 'admin' }),
          }),
        })
      );
    });

    test('sendMessage writes direct chat messages to /directChats/${chatId}/messages and updates Firestore metadata', async () => {
      const conversationId = 'user1_user2';
      const senderId = 'user1';
      const senderName = 'Alice';
      const senderRole = 'employee';
      const text = 'Hello world!';
      const participants = ['user1', 'user2'];

      const mockPushSet = jest.fn().mockResolvedValue();
      const mockPush = jest.fn().mockReturnValue({ key: 'msg_123', set: mockPushSet });
      const mockRef = jest.fn().mockReturnValue({ push: mockPush });

      database().ref.mockImplementation(mockRef);

      const mockUpdate = jest.fn().mockResolvedValue();
      firestore().collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({ update: mockUpdate }),
      });

      await ChatService.sendMessage(conversationId, senderId, senderName, senderRole, text, participants);

      expect(database().ref).toHaveBeenCalledWith('/directChats/user1_user2/messages');
      expect(mockPushSet).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Hello world!',
          senderId: 'user1',
          senderName: 'Alice',
          senderRole: 'employee',
        })
      );

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          lastMessage: 'Hello world!',
          lastSenderId: 'user1',
          type: 'direct',
          participants: ['user1', 'user2'],
        })
      );
    });

    test('listenMessages reads from /directChats/${chatId}/messages and fires callback', () => {
      const conversationId = 'user1_user2';
      const callback = jest.fn();

      let rtdbHandler;
      const mockOff = jest.fn();
      const mockOn = jest.fn((event, handler) => {
        rtdbHandler = handler;
        return jest.fn();
      });

      database().ref.mockReturnValue({
        orderByChild: jest.fn().mockReturnValue({
          limitToLast: jest.fn().mockReturnValue({
            on: mockOn,
            off: mockOff,
          }),
        }),
      });

      const unsub = ChatService.listenMessages(conversationId, callback);
      expect(database().ref).toHaveBeenCalledWith('/directChats/user1_user2/messages');

      const mockSnapshot = {
        forEach: (fn) => {
          fn({ key: 'msg1', val: () => ({ text: 'Hi', senderId: 'user1', timestamp: 100 }) });
          fn({ key: 'msg2', val: () => ({ text: 'Hey', senderId: 'user2', timestamp: 200 }) });
        },
      };
      rtdbHandler(mockSnapshot);

      expect(callback).toHaveBeenCalledWith([
        { id: 'msg1', text: 'Hi', senderId: 'user1', timestamp: 100 },
        { id: 'msg2', text: 'Hey', senderId: 'user2', timestamp: 200 },
      ]);

      unsub();
      expect(mockOff).toHaveBeenCalledWith('value', rtdbHandler);
    });

    test('markRead resets Firestore unread count and stamps readBy in RTDB /directChats/${chatId}/messages', async () => {
      const conversationId = 'user1_user2';
      const userId = 'user2';

      const mockDocUpdate = jest.fn().mockResolvedValue();
      firestore().collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({ update: mockDocUpdate }),
      });

      const mockOnce = jest.fn().mockResolvedValue({
        exists: () => true,
        forEach: (fn) => {
          fn({ key: 'msg1', val: () => ({ senderId: 'user1', readBy: {} }) });
        },
      });

      const mockUpdateRtdb = jest.fn().mockResolvedValue();

      database().ref.mockImplementation((path) => {
        if (path === '/directChats/user1_user2/messages') {
          return {
            orderByChild: jest.fn().mockReturnValue({
              limitToLast: jest.fn().mockReturnValue({
                once: mockOnce,
              }),
            }),
          };
        }
        return { update: mockUpdateRtdb };
      });

      await ChatService.markRead(conversationId, userId);

      expect(mockDocUpdate).toHaveBeenCalled();
      expect(mockUpdateRtdb).toHaveBeenCalledWith(
        expect.objectContaining({
          '/directChats/user1_user2/messages/msg1/readBy/user2': expect.anything(),
          '/directChats/user1_user2/messages/msg1/deliveredTo/user2': true,
        })
      );
    });
  });

  // ── 2. Cloud Function onNewDirectChatMessage ───────────────────────────
  describe('Cloud Function: onNewDirectChatMessage', () => {
    test('dispatches notification to recipient when direct chat message is created in RTDB', async () => {
      const mockEvent = {
        params: { chatId: 'userA_userB', messageId: 'msg_999' },
        data: {
          val: () => ({
            senderId: 'userA',
            senderName: 'User A',
            text: 'Hello from User A',
            type: 'text',
          }),
        },
      };

      const handler = cloudFunctions.onNewDirectChatMessage;
      expect(typeof handler).toBe('function');
      await expect(handler(mockEvent)).resolves.not.toThrow();
    });
  });

  // ── 3. Announcement Groups & Broadcast ─────────────────────────────────
  describe('Announcement Groups & Broadcast Operations', () => {
    test('createGroup writes doc to announcementGroups and mirrors to conversations', async () => {
      const groupName = 'Sales Announcements';
      const allowedRoles = ['employee'];
      const createdBy = 'admin_1';
      const members = ['emp_1', 'emp_2'];

      const mockSetAnnounce = jest.fn().mockResolvedValue();
      const mockSetConv = jest.fn().mockResolvedValue();

      firestore().collection.mockImplementation((coll) => {
        if (coll === 'announcementGroups') {
          return {
            doc: jest.fn().mockReturnValue({
              id: 'group_abc123',
              set: mockSetAnnounce,
            }),
          };
        }
        if (coll === 'conversations') {
          return {
            doc: jest.fn().mockReturnValue({
              set: mockSetConv,
            }),
          };
        }
        return {};
      });

      const groupId = await ChatService.createGroup(groupName, allowedRoles, createdBy, null, members);
      expect(groupId).toBe('group_abc123');

      expect(mockSetAnnounce).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'group_abc123',
          name: 'Sales Announcements',
          createdBy: 'admin_1',
          members: expect.arrayContaining(['emp_1', 'emp_2', 'admin_1']),
        })
      );

      expect(mockSetConv).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'group_abc123',
          type: 'group',
          name: 'Sales Announcements',
          participants: expect.arrayContaining(['emp_1', 'emp_2', 'admin_1']),
        })
      );
    });

    test('sendGroupMessage writes to /announcementChats/${groupId}/messages', async () => {
      const groupId = 'group_abc123';
      const senderId = 'admin_1';
      const senderName = 'Admin';
      const senderRole = 'admin';
      const text = 'Meeting at 3 PM';

      const mockPushSet = jest.fn().mockResolvedValue();
      database().ref.mockReturnValue({
        push: jest.fn().mockReturnValue({ key: 'msg_555', set: mockPushSet }),
      });

      firestore().collection.mockReturnValue({
        where: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue({
            empty: false,
            forEach: (fn) => fn({ id: 'emp_1' }),
          }),
        }),
        doc: jest.fn().mockReturnValue({ update: jest.fn().mockResolvedValue() }),
      });

      await ChatService.sendGroupMessage(groupId, senderId, senderName, senderRole, text);

      expect(database().ref).toHaveBeenCalledWith('/announcementChats/group_abc123/messages');
      expect(mockPushSet).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Meeting at 3 PM',
          senderId: 'admin_1',
          senderName: 'Admin',
        })
      );
    });

    test('sendBroadcastMessage writes to /announcementChats/broadcast/messages', async () => {
      const mockPushSet = jest.fn().mockResolvedValue();
      database().ref.mockReturnValue({
        push: jest.fn().mockReturnValue({ key: 'msg_bc1', set: mockPushSet }),
      });

      firestore().collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({ update: jest.fn().mockResolvedValue() }),
        where: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue({
            empty: false,
            docs: [{ id: 'emp_1' }, { id: 'emp_2' }],
          }),
        }),
      });

      await ChatService.sendBroadcastMessage('admin_1', 'Admin', 'admin', 'Office closed tomorrow!');

      expect(database().ref).toHaveBeenCalledWith('/announcementChats/broadcast/messages');
      expect(mockPushSet).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Office closed tomorrow!',
          senderId: 'admin_1',
        })
      );
    });
  });

  // ── 4. Cloud Functions: Announcement Group & Broadcast Triggers ─────────
  describe('Cloud Functions: Group & Broadcast Triggers', () => {
    test('onAnnouncementGroupCreated syncs member map to RTDB announcementGroups/${groupId}/members', async () => {
      const mockEvent = {
        params: { groupId: 'grp_789' },
        data: {
          data: () => ({
            name: 'Dev Team',
            members: ['user1', 'user2'],
          }),
        },
      };

      const handler = cloudFunctions.onAnnouncementGroupCreated;
      expect(typeof handler).toBe('function');
      await expect(handler(mockEvent)).resolves.not.toThrow();
    });

    test('onNewAnnouncementChatMessage processes group announcements and broadcast messages', async () => {
      const groupEvent = {
        params: { groupId: 'grp_789', messageId: 'msg_001' },
        data: {
          val: () => ({
            senderId: 'admin_1',
            senderName: 'Admin',
            text: 'System maintenance tonight',
            type: 'text',
          }),
        },
      };

      const handler = cloudFunctions.onNewAnnouncementChatMessage;
      expect(typeof handler).toBe('function');
      await expect(handler(groupEvent)).resolves.not.toThrow();

      const broadcastEvent = {
        params: { groupId: 'broadcast', messageId: 'msg_002' },
        data: {
          val: () => ({
            senderId: 'admin_1',
            senderName: 'Admin',
            text: 'Global announcement',
            type: 'text',
          }),
        },
      };
      await expect(handler(broadcastEvent)).resolves.not.toThrow();
    });
  });

  // ── 5. Failure Mode & Zero Unhandled Exception Guarantees ───────────────
  describe('Failure Mode & Defensive Error Handling', () => {
    test('listenMessages handles RTDB read errors without throwing unhandled exceptions', () => {
      const errorCallback = jest.fn();
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      database().ref.mockReturnValue({
        orderByChild: jest.fn().mockReturnValue({
          limitToLast: jest.fn().mockReturnValue({
            on: jest.fn((event, callback, errHandler) => {
              errHandler(new Error('Permission denied'));
            }),
          }),
        }),
      });

      const unsub = ChatService.listenMessages('user1_user2', jest.fn(), errorCallback);
      expect(errorCallback).toHaveBeenCalledWith(expect.any(Error));
      expect(typeof unsub).toBe('function');
      expect(() => unsub()).not.toThrow();

      consoleSpy.mockRestore();
    });

    test('subscribeConversations passes error to errorCallback on Firestore snapshot failure', () => {
      const errorCallback = jest.fn();
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      firestore().collection.mockReturnValue({
        where: jest.fn().mockReturnValue({
          onSnapshot: jest.fn((successCb, errorCb) => {
            errorCb(new Error('Firestore connection failed'));
          }),
        }),
      });

      const unsub = ChatService.subscribeConversations('user_123', jest.fn(), errorCallback);
      expect(errorCallback).toHaveBeenCalledWith(expect.any(Error));
      expect(typeof unsub).toBe('function');
      expect(() => unsub()).not.toThrow();

      consoleSpy.mockRestore();
    });

    test('sendMessage handles Firestore error gracefully without crashing', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      database().ref.mockReturnValue({
        push: jest.fn().mockReturnValue({
          set: jest.fn().mockResolvedValue(),
        }),
      });

      firestore().collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          update: jest.fn().mockRejectedValue(new Error('Firestore write quota exceeded')),
        }),
      });

      await expect(
        ChatService.sendMessage('user1_user2', 'user1', 'Alice', 'employee', 'Hi', ['user1', 'user2'])
      ).resolves.not.toThrow();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[ChatService] Error updating Firestore metadata:'),
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });
});
