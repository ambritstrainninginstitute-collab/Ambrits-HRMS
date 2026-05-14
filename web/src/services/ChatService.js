import {
  ref as dbRef,
  push,
  onValue,
  off,
  serverTimestamp,
  query as dbQuery,
  orderByChild,
  limitToLast,
  get,
  update,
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
const MSGS_RTDB_PREFIX     = 'chats';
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
    );
    return onSnapshot(q, (snap) => {
      const convs = snap.docs.map((d) => this.normalizeConversation({ id: d.id, ...d.data() }));
      convs.sort((a, b) => {
        const aT = a.lastMessageTime?.toMillis?.() || (a.lastMessageTime?.seconds ? a.lastMessageTime.seconds * 1000 : 0);
        const bT = b.lastMessageTime?.toMillis?.() || (b.lastMessageTime?.seconds ? b.lastMessageTime.seconds * 1000 : 0);
        return bT - aT;
      });
      callback(convs);
    });
  }

  subscribeToMessages(conversationId, callback) {
    const msgsRef = dbQuery(
      dbRef(database, `${MSGS_RTDB_PREFIX}/${conversationId}/messages`),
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
    await push(dbRef(database, `${MSGS_RTDB_PREFIX}/${conversationId}/messages`), {
      senderId,
      senderName,
      text,
      timestamp: serverTimestamp(),
      readBy: { [senderId]: true },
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

    if (convData?.isBroadcast) {
      // For broadcast messages, increment unread count for ALL employees
      try {
        const usersSnap = await getDocs(
          query(collection(firestore, 'users'), where('role', '==', 'employee'))
        );
        usersSnap.docs.forEach((uDoc) => {
          if (uDoc.id !== senderId) {
            updateArgs.push(new FieldPath('unreadCount', uDoc.id), increment(1));
          }
        });
      } catch (err) {
        console.error('[ChatService] Error incrementing broadcast unread counts:', err);
      }
    } else if (recipientId) {
      // Normal direct chat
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

  async markDelivered(conversationId, userId) {
    if (!conversationId || !userId) return;
    try {
      const msgsRef = dbRef(database, `chats/${conversationId}/messages`);
      const q = dbQuery(msgsRef, orderByChild('timestamp'), limitToLast(50));
      const snap = await get(q);
      if (!snap.exists()) return;

      const updates = {};
      snap.forEach((child) => {
        const val = child.val();
        if (!val.deliveredTo?.[userId] && !val.readBy?.[userId] && val.senderId !== userId) {
          updates[`chats/${conversationId}/messages/${child.key}/deliveredTo/${userId}`] = true;
        }
      });

      if (Object.keys(updates).length > 0) {
        await update(dbRef(database), updates);
      }
    } catch (e) {
      console.error('[ChatService] markDelivered failure:', e);
    }
  }

  async markAsRead(conversationId, userId) {
    if (!conversationId || !userId) return;
    console.log(`[ChatService] markAsRead for ${conversationId} (user: ${userId})`);

    const docRef = doc(firestore, CONV_COLLECTION, conversationId);

    // 1. Firestore updates (background)
    const firestorePromise = (async () => {
      try {
        // Optimistic local update: Reset the nested map field to 0.
        await updateDoc(docRef, new FieldPath('unreadCount', userId), 0);

        // Server-side cleanup: Call Cloud Function to reliably purge flat fields.
        const markChatAsReadFn = httpsCallable(functions, 'markChatAsRead');
        markChatAsReadFn({ conversationId, userId })
          .then(result => console.log('[ChatService] CF cleanup success:', result.data))
          .catch(err => console.error('[ChatService] CF cleanup failed:', err));
      } catch (e) {
        console.warn('[ChatService] Firestore markAsRead (non-critical):', e);
      }
    })();

    // 2. RTDB updates (crucial for "Message Info" stats)
    const rtdbPromise = (async () => {
      try {
        const msgsRef = dbRef(database, `chats/${conversationId}/messages`);
        const q = dbQuery(msgsRef, orderByChild('timestamp'), limitToLast(100));
        const snap = await get(q);

        if (!snap.exists()) return;

        const updates = {};
        snap.forEach((child) => {
          const val = child.val();
          if (!val.readBy?.[userId]) {
            updates[`chats/${conversationId}/messages/${child.key}/readBy/${userId}`] = true;
          }
        });

        if (Object.keys(updates).length > 0) {
          await update(dbRef(database), updates);
          console.log(`[ChatService] RTDB marked ${Object.keys(updates).length} messages read`);
        }
      } catch (e) {
        console.error('[ChatService] RTDB markAsRead failure:', e);
      }
    })();

    return Promise.allSettled([firestorePromise, rtdbPromise]);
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

  async deleteMessage(conversationId, messageId) {
    try {
      const ref = dbRef(database, `chats/${conversationId}/messages/${messageId}`);
      await update(ref, {
        text: 'This message was deleted',
        deleted: true,
        deletedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('[ChatService] deleteMessage error:', err);
      throw err;
    }
  }

  async editMessage(conversationId, messageId, newText) {
    try {
      const ref = dbRef(database, `chats/${conversationId}/messages/${messageId}`);
      await update(ref, {
        text: newText,
        edited: true,
        editedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('[ChatService] editMessage error:', err);
      throw err;
    }
  }
}

export default new ChatService();
