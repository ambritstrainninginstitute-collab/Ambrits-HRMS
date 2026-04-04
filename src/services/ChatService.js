/**
 * ChatService — Handles all real-time chat operations.
 *
 * Architecture:
 *   Firebase Realtime Database  →  actual messages (fast, low-latency writes)
 *     /chats/{conversationId}/messages/{pushId}
 *       text        : string
 *       senderId    : string
 *       senderName  : string
 *       senderRole  : 'admin' | 'employee'
 *       timestamp   : number  (ServerValue.TIMESTAMP)
 *       readBy      : { [uid]: true }
 *       deliveredTo : { [uid]: true }
 *
 *   Firestore  →  conversation metadata (onSnapshot for conversation list)
 *     /conversations/{conversationId}
 *       id                  : string
 *       type                : 'direct' | 'broadcast'
 *       participants        : string[]  (UIDs)
 *       participantProfiles : { [uid]: { name, role, employeeId } }
 *       lastMessage         : string
 *       lastMessageTime     : Timestamp
 *       lastSenderId        : string | null
 *       unreadCount         : { [uid]: number }
 *       createdAt           : Timestamp
 *       updatedAt           : Timestamp
 */

import { database, firestore } from '../config/firebase';

class ChatService {
  // ── Conversation ID helpers ──────────────────────────────────────────

  /** Deterministic conversation ID for two users (sorted UIDs joined by '_') */
  getConversationId(uid1, uid2) {
    return [uid1, uid2].sort().join('_');
  }

  // ── Conversation creation ────────────────────────────────────────────

  /**
   * Get or create a direct conversation document in Firestore.
   * Returns the conversationId.
   */
  async ensureConversation(currentProfile, otherProfile) {
    const conversationId = this.getConversationId(currentProfile.id, otherProfile.id);
    const ref = firestore().collection('conversations').doc(conversationId);
    const snap = await ref.get();

    if (!snap.exists) {
      await ref.set({
        id: conversationId,
        type: 'direct',
        participants: [currentProfile.id, otherProfile.id],
        participantProfiles: {
          [currentProfile.id]: {
            name: currentProfile.name,
            role: currentProfile.role,
            employeeId: currentProfile.employeeId || null,
          },
          [otherProfile.id]: {
            name: otherProfile.name,
            role: otherProfile.role,
            employeeId: otherProfile.employeeId || null,
          },
        },
        lastMessage: '',
        lastMessageTime: firestore.FieldValue.serverTimestamp(),
        lastSenderId: null,
        unreadCount: {
          [currentProfile.id]: 0,
          [otherProfile.id]: 0,
        },
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } else {
      // Doc may have been created by sendMessage (race condition) without full metadata.
      // Patch participants and participantProfiles if they are missing or incomplete.
      const data = snap.data();
      const hasParticipants =
        Array.isArray(data.participants) &&
        data.participants.includes(currentProfile.id) &&
        data.participants.includes(otherProfile.id);
      if (!hasParticipants) {
        await ref.update({
          participants: [currentProfile.id, otherProfile.id],
          [`participantProfiles.${currentProfile.id}`]: {
            name: currentProfile.name,
            role: currentProfile.role,
            employeeId: currentProfile.employeeId || null,
          },
          [`participantProfiles.${otherProfile.id}`]: {
            name: otherProfile.name,
            role: otherProfile.role,
            employeeId: otherProfile.employeeId || null,
          },
        });
      }
    }

    return conversationId;
  }

  /** Ensure the broadcast conversation document exists in Firestore. */
  async ensureBroadcast() {
    const ref = firestore().collection('conversations').doc('broadcast');
    const snap = await ref.get();
    if (!snap.exists) {
      await ref.set({
        id: 'broadcast',
        type: 'broadcast',
        participants: [],
        lastMessage: '',
        lastMessageTime: firestore.FieldValue.serverTimestamp(),
        lastSenderId: null,
        unreadCount: {},
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
    }
  }

  // ── Messaging ────────────────────────────────────────────────────────

  /**
   * Send a message to a conversation.
   * Writes to Realtime Database and updates Firestore metadata in one go.
   *
   * @param {string}   conversationId
   * @param {string}   senderId
   * @param {string}   senderName
   * @param {string}   senderRole      'admin' | 'employee'
   * @param {string}   text
   * @param {string[]} participants    UIDs of all participants (for unread increment)
   */
  async sendMessage(conversationId, senderId, senderName, senderRole, text, participants = []) {
    const trimmed = text.trim();
    if (!trimmed) return;

    // 1. Write message to Realtime Database
    const msgRef = database().ref(`/chats/${conversationId}/messages`).push();
    await msgRef.set({
      text: trimmed,
      senderId,
      senderName,
      senderRole,
      timestamp: database.ServerValue.TIMESTAMP,
      readBy: { [senderId]: true },
    });

    // 2. Update conversation metadata in Firestore
    const updateData = {
      lastMessage: trimmed,
      lastMessageTime: firestore.FieldValue.serverTimestamp(),
      lastSenderId: senderId,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    };

    // Increment unread count for every participant except the sender
    participants.forEach(uid => {
      if (uid !== senderId) {
        updateData[`unreadCount.${uid}`] = firestore.FieldValue.increment(1);
      }
    });

    // Always keep the participants array in sync so the array-contains query works
    // even when sendMessage creates the doc before ensureConversation runs.
    if (participants.length > 0) {
      updateData.participants = participants;
    }

    // Use set({ merge: true }) instead of update() for resiliency.
    // This handles cases where the document might not exist yet (e.g. race condition with navigation).
    await firestore()
      .collection('conversations')
      .doc(conversationId)
      .set(updateData, { merge: true });
  }

  // ── Real-time listeners ──────────────────────────────────────────────

  /**
   * Listen to messages in a conversation via Realtime Database.
   * Uses .on('value') — fires on every change.
   * Returns an unsubscribe function.
   */
  listenMessages(conversationId, callback) {
    const ref = database()
      .ref(`/chats/${conversationId}/messages`)
      .orderByChild('timestamp')
      .limitToLast(150);

    const handler = snapshot => {
      const messages = [];
      snapshot.forEach(child => {
        messages.push({ id: child.key, ...child.val() });
      });
      callback(messages);
    };

    ref.on('value', handler);
    return () => ref.off('value', handler);
  }

  /**
   * Subscribe to direct conversations for a user (Firestore onSnapshot).
   * Sorted by lastMessageTime descending client-side.
   * Returns an unsubscribe function.
   */
  subscribeConversations(userId, callback) {
    return firestore()
      .collection('conversations')
      .where('participants', 'array-contains', userId)
      .onSnapshot(
        snap => {
          const convs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          convs.sort((a, b) => {
            const aTime = a.lastMessageTime?.toMillis?.() ?? 0;
            const bTime = b.lastMessageTime?.toMillis?.() ?? 0;
            return bTime - aTime;
          });
          callback(convs);
        },
        () => callback([]),
      );
  }

  /**
   * Subscribe to specific conversation documents by their IDs.
   * Used for the admin view so the list works even when 'participants' is not
   * yet set on older documents (bypasses the array-contains query limitation).
   * Batches into groups of 30 to respect the Firestore 'in' operator limit.
   * Returns an unsubscribe function.
   */
  subscribeConversationsByIds(convIds, callback) {
    if (convIds.length === 0) {
      callback([]);
      return () => {};
    }

    const BATCH = 30;
    const batches = [];
    for (let i = 0; i < convIds.length; i += BATCH) {
      batches.push(convIds.slice(i, i + BATCH));
    }

    // One result array per batch; merged and emitted on every update
    const batchResults = batches.map(() => []);
    const unsubs = [];

    const emit = () => {
      const all = batchResults.flat().sort((a, b) => {
        const aT = a.lastMessageTime?.toMillis?.() ?? 0;
        const bT = b.lastMessageTime?.toMillis?.() ?? 0;
        return bT - aT;
      });
      callback(all);
    };

    batches.forEach((batch, idx) => {
      const unsub = firestore()
        .collection('conversations')
        .where(firestore.FieldPath.documentId(), 'in', batch)
        .onSnapshot(
          snap => {
            batchResults[idx] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            emit();
          },
          () => emit(),
        );
      unsubs.push(unsub);
    });

    return () => unsubs.forEach(u => u && u());
  }

  /**
   * Subscribe to the broadcast conversation document (Firestore onSnapshot).
   * Returns an unsubscribe function.
   */
  subscribeBroadcast(callback) {
    return firestore()
      .collection('conversations')
      .doc('broadcast')
      .onSnapshot(
        snap => callback(snap.exists ? { id: snap.id, ...snap.data() } : null),
        () => callback(null),
      );
  }

  /**
   * Subscribe to total unread message count across all direct conversations
   * for a given user. Used for the tab badge.
   * Returns an unsubscribe function.
   */
  subscribeUnreadCount(userId, callback) {
    return firestore()
      .collection('conversations')
      .where('participants', 'array-contains', userId)
      .onSnapshot(
        snap => {
          let total = 0;
          snap.docs.forEach(d => {
            total += d.data().unreadCount?.[userId] ?? 0;
          });
          callback(total);
        },
        () => callback(0),
      );
  }

  // ── Read receipts ────────────────────────────────────────────────────

  /**
   * Mark all unread messages in a conversation as read for the given user.
   * Resets the unread counter in Firestore and stamps readBy in Realtime DB.
   */
  async markRead(conversationId, userId) {
    try {
      // Reset Firestore unread counter
      await firestore()
        .collection('conversations')
        .doc(conversationId)
        .update({ [`unreadCount.${userId}`]: 0 });

      // Stamp readBy on last 50 messages in Realtime DB
      const snap = await database()
        .ref(`/chats/${conversationId}/messages`)
        .orderByChild('timestamp')
        .limitToLast(50)
        .once('value');

      const updates = {};
      snap.forEach(child => {
        if (!child.val().readBy?.[userId]) {
          updates[`/chats/${conversationId}/messages/${child.key}/readBy/${userId}`] = true;
          // Also mark as delivered if it happened to be read but not marked delivered yet
          if (!child.val().deliveredTo?.[userId]) {
            updates[`/chats/${conversationId}/messages/${child.key}/deliveredTo/${userId}`] = true;
          }
        }
      });
      if (Object.keys(updates).length > 0) {
        await database().ref().update(updates);
      }
    } catch (e) {
      console.error('[ChatService] markRead:', e);
    }
  }

  /**
   * Mark all messages in a conversation as delivered for the given user.
   * This is called when the recipient's app receives the messages in the listener.
   */
  async markDelivered(conversationId, userId) {
    try {
      const snap = await database()
        .ref(`/chats/${conversationId}/messages`)
        .orderByChild('timestamp')
        .limitToLast(50)
        .once('value');

      const updates = {};
      snap.forEach(child => {
        const val = child.val();
        if (val.senderId !== userId && !val.deliveredTo?.[userId]) {
          updates[`/chats/${conversationId}/messages/${child.key}/deliveredTo/${userId}`] = true;
        }
      });

      if (Object.keys(updates).length > 0) {
        await database().ref().update(updates);
      }
    } catch (e) {
      console.error('[ChatService] markDelivered:', e);
    }
  }

  // ── Utilities ────────────────────────────────────────────────────────

  /** Fetch admin profile (first admin user in Firestore). */
  async getAdminProfile() {
    const snap = await firestore()
      .collection('users')
      .where('role', '==', 'admin')
      .limit(1)
      .get();
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() };
  }
}

export default new ChatService();
