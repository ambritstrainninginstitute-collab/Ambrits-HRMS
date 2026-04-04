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
  updateDoc,
  getDoc,
  getDocs,
} from 'firebase/firestore';
import { database, firestore } from '../config/firebase';

const CONV_COLLECTION  = 'conversations';
const MSGS_RTDB_PREFIX = 'messages';

class ChatService {
  /**
   * Get or create a direct conversation between two users.
   */
  async getOrCreateConversation(currentUserId, currentUserName, otherUserId, otherUserName) {
    // Check if conversation exists
    const q = query(
      collection(firestore, CONV_COLLECTION),
      where('participantIds', 'array-contains', currentUserId),
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const data = d.data();
      if (data.participantIds.includes(otherUserId)) {
        return { id: d.id, ...data };
      }
    }

    // Create new
    const ref = await addDoc(collection(firestore, CONV_COLLECTION), {
      participantIds:    [currentUserId, otherUserId],
      participantNames:  { [currentUserId]: currentUserName, [otherUserId]: otherUserName },
      lastMessage:       '',
      lastMessageAt:     firestoreTS(),
      unread:            { [currentUserId]: 0, [otherUserId]: 0 },
    });
    return { id: ref.id, participantIds: [currentUserId, otherUserId] };
  }

  subscribeToConversations(userId, callback) {
    const q = query(
      collection(firestore, CONV_COLLECTION),
      where('participantIds', 'array-contains', userId),
      orderBy('lastMessageAt', 'desc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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

  async sendMessage(conversationId, senderId, senderName, text) {
    // Write to Realtime DB for fast delivery
    await push(dbRef(database, `${MSGS_RTDB_PREFIX}/${conversationId}`), {
      senderId,
      senderName,
      text,
      timestamp: serverTimestamp(),
    });

    // Update conversation metadata in Firestore
    await updateDoc(doc(firestore, CONV_COLLECTION, conversationId), {
      lastMessage:   text.length > 80 ? text.slice(0, 77) + '...' : text,
      lastMessageAt: firestoreTS(),
    });
  }
}

export default new ChatService();
