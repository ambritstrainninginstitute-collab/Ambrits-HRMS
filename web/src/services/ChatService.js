import {
  ref as dbRef,
  push,
  onValue,
  off,
  serverTimestamp,
  query as dbQuery,
  orderByChild,
  limitToLast,
} from 'firebase/database';
import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  orderBy,
  serverTimestamp as firestoreTS,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  increment,
  deleteField,
  FieldPath,
} from 'firebase/firestore';
import { database, firestore, functions } from '../config/firebase';
import { httpsCallable } from 'firebase/functions';

const CONV_COLLECTION      = 'conversations';
const MSGS_RTDB_PREFIX     = 'messages';
const BROADCAST_CHANNEL_ID = 'broadcast';

class ChatService {
  /**
   * Get or create a direct conversation between two users.
   */
  async getOrCreateConversation(currentUserId, currentUserName, otherUserId, otherUserName) {
    // Check if conversation exists
    const q = query(
      collection(firestore, CONV_COLLECTION),
      where('participants', 'array-contains', currentUserId),
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const data = d.data();
      if (data.participants && data.participants.includes(otherUserId)) {
        return { id: d.id, ...data };
      }
    }

    // Create new
    const ref = await addDoc(collection(firestore, CONV_COLLECTION), {
      participants:      [currentUserId, otherUserId],
      participantNames:  { [currentUserId]: currentUserName, [otherUserId]: otherUserName },
      lastMessage:       '',
      lastMessageTime:   firestoreTS(),
      unreadCount:       { [currentUserId]: 0, [otherUserId]: 0 },
    });
    return { id: ref.id, participants: [currentUserId, otherUserId] };
  }

  subscribeToConversations(userId, callback) {
    const q = query(
      collection(firestore, CONV_COLLECTION),
      where('participants', 'array-contains', userId),
      orderBy('lastMessageTime', 'desc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => this.normalizeConversation({ id: d.id, ...d.data() })));
    });
  }

  subscribeToMessages(conversationId, callback) {
    const msgsRef = dbQuery(
      dbRef(database, `${MSGS_RTDB_PREFIX}/${conversationId}`),
      orderByChild('timestamp'),
      limitToLast(100),
    );
    const handler = (snap) => {
      const messages = [];
      snap.forEach((child) => {
        messages.push({ id: child.key, ...child.val() });
      });
      callback(messages);
    };
    onValue(msgsRef, handler);
    return () => off(msgsRef, 'value', handler);
  }

  /**
   * Get or create the broadcast channel (Announcements).
   */
  async getOrCreateBroadcastChannel(adminId, adminName) {
    const ref = doc(firestore, CONV_COLLECTION, BROADCAST_CHANNEL_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id:            BROADCAST_CHANNEL_ID,
        isBroadcast:   true,
        adminId,
        adminName,
        participants:  [adminId],
        lastMessage:    '',
        lastMessageTime: firestoreTS(),
        createdAt:      firestoreTS(),
      });
    }
    return { id: BROADCAST_CHANNEL_ID, isBroadcast: true, ...snap.data() };
  }

  getBroadcastChannelId() { return BROADCAST_CHANNEL_ID; }

  subscribeToBroadcastChannel(callback) {
    const ref = doc(firestore, CONV_COLLECTION, BROADCAST_CHANNEL_ID);
    return onSnapshot(ref, (snap) => {
      if (snap.exists()) callback({ id: snap.id, ...snap.data() });
      else callback(null);
    });
  }

  async sendMessage(conversationId, senderId, senderName, text) {
    // Write to Realtime DB for fast delivery
    await push(dbRef(database, `${MSGS_RTDB_PREFIX}/${conversationId}`), {
      senderId,
      senderName,
      text,
      timestamp: serverTimestamp(),
    });

    // Find the recipient to increment their unread count
    const convSnap = await getDoc(doc(firestore, CONV_COLLECTION, conversationId));
    const convData = convSnap.exists() ? convSnap.data() : null;
    const recipientId = (convData?.participants || convData?.participantIds)?.find((id) => id !== senderId);

    // Update conversation metadata in Firestore
    const docRef = doc(firestore, CONV_COLLECTION, conversationId);
    const updateArgs = [
      docRef,
      'lastMessage', text.length > 80 ? text.slice(0, 77) + '...' : text,
      'lastMessageTime', firestoreTS(),
    ];

    if (recipientId && !convData?.isBroadcast) {
      // Use FieldPath to ensure we're targeting the nested map, not a flat field.
      updateArgs.push(new FieldPath('unreadCount', recipientId), increment(1));
    }

    await updateDoc(...updateArgs);
  }

  /** Mark the broadcast channel as seen by this user (for unread badge + read receipts). */
  async markBroadcastSeen(userId, userName) {
    try {
      await updateDoc(doc(firestore, CONV_COLLECTION, BROADCAST_CHANNEL_ID), {
        [`lastSeenAt.${userId}`]: { name: userName, readAt: firestoreTS() },
      });
    } catch { /* non-critical */ }
  }

  /** Mark all messages in a conversation as read for the given user. */
  async markAsRead(conversationId, userId) {
    try {
      const docRef = doc(firestore, CONV_COLLECTION, conversationId);
      
      // 1. Optimistic local update: Reset the nested map field to 0.
      await updateDoc(docRef, new FieldPath('unreadCount', userId), 0);

      // 2. Server-side cleanup: Call Cloud Function to reliably purge flat fields.
      console.log('[ChatService] Calling Cloud Function markChatAsRead for full cleanup...');
      const markChatAsRead = httpsCallable(functions, 'markChatAsRead');
      markChatAsRead({ conversationId, userId })
        .then(result => console.log('[ChatService] Cloud Function cleanup success:', result.data))
        .catch(err => console.error('[ChatService] Cloud Function cleanup failed:', err));
    } catch (e) {
      console.error('[ChatService] markAsRead error:', e);
    }
  }

  /** Subscribe to the total unread message count across all conversations for a user. */
  subscribeTotalUnreadCount(userId, callback) {
    const q = query(
      collection(firestore, CONV_COLLECTION),
      where('participants', 'array-contains', userId),
    );
    return onSnapshot(q, (snap) => {
      let total = 0;
      snap.docs.forEach((d) => {
        const data = this.normalizeConversation(d.data());
        total += data.unreadCount?.[userId] || 0;
      });
      callback(total);
    });
  }

  /** Normalizes conversation data to handle legacy flat-field unread counts. */
  normalizeConversation(data) {
    if (!data) return data;
    const normalized = { ...data };
    if (!normalized.unreadCount) normalized.unreadCount = {};

    // Merge flat fields (e.g. "unreadCount.UID") into the nested unreadCount map.
    Object.keys(normalized).forEach(key => {
      if (key.startsWith('unreadCount.')) {
        const uid = key.slice('unreadCount.'.length);
        normalized.unreadCount[uid] = normalized[key] ?? 0;
        delete normalized[key];
      }
    });

    return normalized;
  }
}

export default new ChatService();
