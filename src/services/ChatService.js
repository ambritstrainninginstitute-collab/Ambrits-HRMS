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

import { database, firestore, functions } from '../config/firebase';

const getMillis = (ts) => {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') {
    const ms = ts.toMillis();
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof ts.seconds === 'number') {
    return Number.isNaN(ts.seconds) ? 0 : ts.seconds * 1000;
  }
  if (ts instanceof Date) {
    const ms = ts.getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

class ChatService {
  // ── Groups and Broadcast ──────────────────────────────────────────

  async createGroup(name, allowedRoles, createdBy, allowedDepartments = null) {
    const ref = firestore().collection('conversations').doc();
    await ref.set({
      id: ref.id,
      type: 'group',
      name: name,
      allowedRoles: allowedRoles || ['employee'],
      allowedDepartments: allowedDepartments || null,
      participants: [],
      lastMessage: 'Group created',
      lastMessageTime: firestore.FieldValue.serverTimestamp(),
      lastSenderId: createdBy,
      unreadCount: {},
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    return ref.id;
  }

  async deleteGroup(groupId) {
    try {
      // 1. Delete Firestore doc
      await firestore().collection('conversations').doc(groupId).delete();
      
      // 2. Delete RTDB message history
      await database().ref(`/chats/${groupId}`).remove();
    } catch (err) {
      console.error('[ChatService] deleteGroup error:', err);
      throw err;
    }
  }

  subscribeGroups(userRole, userDepartment, callback) {
    return firestore()
      .collection('conversations')
      .where('type', 'in', ['broadcast', 'group'])
      .onSnapshot(snap => {
        const groups = snap.docs.map(doc => this.normalizeConversation({ id: doc.id, ...doc.data() }));
        const visibleGroups = groups.filter(g => {
          if (userRole === 'admin') return true;
          if (g.type === 'broadcast') return true; // all employees see broadcast
          
          const roleMatch = g.allowedRoles?.includes(userRole);
          const deptMatch = userDepartment && g.allowedDepartments?.includes(userDepartment);
          return roleMatch || deptMatch;
        });
        callback(visibleGroups);
      }, () => callback([]));
  }

  subscribeGroupsUnread(userId, userRole, userDepartment, callback) {
    return firestore()
      .collection('conversations')
      .where('type', 'in', ['broadcast', 'group'])
      .onSnapshot(snap => {
        const groups = snap.docs.map(doc => this.normalizeConversation({ id: doc.id, ...doc.data() }));
        const visibleGroups = groups.filter(g => {
          if (userRole === 'admin') return true;
          if (g.type === 'broadcast') return true;
          
          const roleMatch = g.allowedRoles?.includes(userRole);
          const deptMatch = userDepartment && g.allowedDepartments?.includes(userDepartment);
          return roleMatch || deptMatch;
        });
        const total = visibleGroups.reduce((acc, g) => acc + (g.unreadCount?.[userId] || 0), 0);
        callback(total);
      }, () => callback(0));
  }

  async sendGroupMessage(groupId, senderId, senderName, senderRole, text, targetRoles = null) {
    const trimmed = text.trim();
    if (!trimmed) return;

    // 1. Write message to Realtime Database
    const msgRef = database().ref('/chats/' + groupId + '/messages').push();
    await msgRef.set({
      text: trimmed,
      senderId,
      senderName,
      senderRole,
      timestamp: database.ServerValue.TIMESTAMP,
      readBy: { [senderId]: database.ServerValue.TIMESTAMP },
    });

    // 2. Build Firestore metadata update
    const updateData = {
      lastMessage: trimmed,
      lastMessageTime: firestore.FieldValue.serverTimestamp(),
      lastSenderId: senderId,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    };

    // 3. Fetch all users in the targetRoles to increment their unread counts
    let query = firestore().collection('users');
    if (targetRoles && targetRoles.length > 0) {
       query = query.where('role', 'in', targetRoles);
    } else {
       query = query.where('role', '!=', 'admin');
    }
    const empSnap = await query.get();

    if (!empSnap.empty) {
      empSnap.forEach(doc => {
        const uid = doc.id;
        if (uid !== senderId) {
          updateData[`unreadCount.${uid}`] = firestore.FieldValue.increment(1);
        }
      });
    }

    await firestore().collection('conversations').doc(groupId).update(updateData);
    
    try {
      functions().httpsCallable('onMessageSent')({
        conversationId: groupId,
        senderId,
        text: trimmed,
      }).catch(() => {});
    } catch (err) {}
  }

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

  /** Fetch the admin profile directly. */
  async getAdminProfile() {
    try {
      const snap = await firestore()
        .collection('users')
        .where('role', '==', 'admin')
        .limit(1)
        .get();
      if (!snap.empty) {
        return { id: snap.docs[0].id, ...snap.docs[0].data() };
      }
      return null;
    } catch (err) {
      console.warn('[ChatService] getAdminProfile error:', err);
      return null;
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
      readBy: { [senderId]: database.ServerValue.TIMESTAMP },
    });

    // 2. Update conversation metadata in Firestore
    const updateData = {
      lastMessage: trimmed,
      lastMessageTime: firestore.FieldValue.serverTimestamp(),
      lastSenderId: senderId,
      updatedAt: firestore.FieldValue.serverTimestamp(),
      type: participants.length === 0 ? 'broadcast' : 'direct',
      participants: participants || [],
    };

    try {
      const docRef = firestore().collection('conversations').doc(conversationId);
      await docRef.update(updateData);

      // Increment unread count for every participant except the sender.
      // Use FieldPath to explicitly target the nested unreadCount map so we
      // never accidentally write to a legacy flat field.
      if (participants && participants.length > 0) {
        const unreadArgs = [];
        participants.forEach(uid => {
          if (uid !== senderId) {
            unreadArgs.push(
              new firestore.FieldPath('unreadCount', uid),
              firestore.FieldValue.increment(1),
            );
          }
        });
        if (unreadArgs.length > 0) {
          await docRef.update(...unreadArgs);
        }
      }
    } catch (err) {
      console.error('[ChatService] Error updating Firestore metadata:', err);
    }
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

  /** Normalizes conversation data to handle legacy flat-field unread counts. */
  normalizeConversation(data) {
    if (!data) return data;
    const normalized = { ...data };
    if (!normalized.unreadCount) normalized.unreadCount = {};

    // Merge flat fields (e.g. "unreadCount.UID") into the nested unreadCount map.
    // These flat fields are the ones actually being incremented on new messages,
    // so they hold the true unread counts. markRead resets both flat and nested to 0.
    Object.keys(normalized).forEach(key => {
      if (key.startsWith('unreadCount.')) {
        const uid = key.slice('unreadCount.'.length);
        normalized.unreadCount[uid] = normalized[key] ?? 0;
        delete normalized[key];
      }
    });

    return normalized;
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
          const convs = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
          convs.sort((a, b) => {
            const aTime = getMillis(a.lastMessageTime);
            const bTime = getMillis(b.lastMessageTime);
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
        const aT = getMillis(a.lastMessageTime);
        const bT = getMillis(b.lastMessageTime);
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
            batchResults[idx] = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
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
        snap => callback(snap.exists ? this.normalizeConversation({ id: snap.id, ...snap.data() }) : null),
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
            const data = this.normalizeConversation(d.data());
            total += data.unreadCount?.[userId] ?? 0;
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
    if (!conversationId || !userId) return;
    console.log(`[ChatService] markRead for ${conversationId} (user: ${userId})`);

    const docRef = firestore().collection('conversations').doc(conversationId);

    // 1. Reset unread counts in Firestore (background, non-blocking)
    // We update the local nested field normally, and call the Cloud Function for the "flat" legacy fields.
    const firestorePromise = (async () => {
      try {
        await docRef.update(new firestore.FieldPath('unreadCount', userId), 0);
        
        // Call Cloud Function for legacy field cleanup
        functions()
          .httpsCallable('markChatAsRead')({ conversationId, userId })
          .then(res => console.log('[ChatService] CF cleanup success:', res?.data ?? null))
          .catch(() => {}); // CF may not be deployed — silently ignore
      } catch (e) {
        console.warn('[ChatService] Firestore markRead (non-critical):', e);
      }
    })();

    // 2. Stamp readBy in Realtime DB (crucial for "Message Info" stats)
    const rtdbPromise = (async () => {
      try {
        const dbSnap = await database()
          .ref(`/chats/${conversationId}/messages`)
          .orderByChild('timestamp')
          .limitToLast(100) // Increased to catch older unread messages
          .once('value');

        if (!dbSnap.exists()) return;

        const rtdbUpdates = {};
        dbSnap.forEach(child => {
          const val = child.val();
          if (!val.readBy?.[userId]) {
            rtdbUpdates[`/chats/${conversationId}/messages/${child.key}/readBy/${userId}`] = database.ServerValue.TIMESTAMP;
            if (!val.deliveredTo?.[userId]) {
              rtdbUpdates[`/chats/${conversationId}/messages/${child.key}/deliveredTo/${userId}`] = true;
            }
          }
        });

        if (Object.keys(rtdbUpdates).length > 0) {
          await database().ref().update(rtdbUpdates);
          console.log(`[ChatService] RTDB marked ${Object.keys(rtdbUpdates).length} messages read`);
        }
      } catch (e) {
        console.error('[ChatService] RTDB markRead failure:', e);
      }
    })();

    // Return once both are initiated (user shouldn't wait for total completion to see UI update)
    return Promise.allSettled([firestorePromise, rtdbPromise]);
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

  // ── Broadcast helpers ────────────────────────────────────────────────

  /**
   * Send a broadcast announcement and increment unread count for every employee.
   * Unlike sendMessage (which needs participants passed in), this fetches
   * all employee UIDs from Firestore so employees see the unread badge.
   */
  async sendBroadcastMessage(senderId, senderName, senderRole, text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    // 1. Write message to Realtime Database
    const msgRef = database().ref('/chats/broadcast/messages').push();
    await msgRef.set({
      text: trimmed,
      senderId,
      senderName,
      senderRole,
      timestamp: database.ServerValue.TIMESTAMP,
      readBy: { [senderId]: database.ServerValue.TIMESTAMP },
    });

    // 2. Build Firestore metadata update
    const updateData = {
      lastMessage: trimmed,
      lastMessageTime: firestore.FieldValue.serverTimestamp(),
      lastSenderId: senderId,
      updatedAt: firestore.FieldValue.serverTimestamp(),
      type: 'broadcast',
    };

    try {
      const docRef = firestore().collection('conversations').doc('broadcast');
      await docRef.update(updateData);

      // Increment unread count for every employee using FieldPath to target
      // the nested unreadCount map explicitly (avoids creating flat fields).
      const empSnap = await firestore()
        .collection('users')
        .where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer'])
        .get();
      if (!empSnap.empty) {
        const unreadArgs = [];
        empSnap.docs.forEach(doc => {
          unreadArgs.push(
            new firestore.FieldPath('unreadCount', doc.id),
            firestore.FieldValue.increment(1),
          );
        });
        await docRef.update(...unreadArgs);
      }
    } catch (err) {
      console.error('[ChatService] Error updating broadcast metadata:', err);
    }
  }

  /**
   * Subscribe to broadcast unread count for a specific user.
   * Returns an unsubscribe function.
   */
  subscribeBroadcastUnread(userId, callback) {
    return firestore()
      .collection('conversations')
      .doc('broadcast')
      .onSnapshot(
        snap => {
          const data = this.normalizeConversation(snap.data());
          callback(data?.unreadCount?.[userId] ?? 0);
        },
        () => callback(0),
      );
  }

  async deleteMessage(conversationId, messageId) {
    try {
      const ref = database().ref(`/chats/${conversationId}/messages/${messageId}`);
      await ref.update({
        text: 'This message was deleted',
        deleted: true,
        deletedAt: database.ServerValue.TIMESTAMP,
      });
    } catch (err) {
      console.error('[ChatService] deleteMessage error:', err);
      throw err;
    }
  }

  async editMessage(conversationId, messageId, newText) {
    try {
      const ref = database().ref(`/chats/${conversationId}/messages/${messageId}`);
      await ref.update({
        text: newText,
        edited: true,
        editedAt: database.ServerValue.TIMESTAMP,
      });
    } catch (err) {
      console.error('[ChatService] editMessage error:', err);
      throw err;
    }
  }
}

export default new ChatService();
