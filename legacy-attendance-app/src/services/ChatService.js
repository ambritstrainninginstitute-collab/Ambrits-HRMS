/**
 * ChatService — Handles all real-time chat operations.
 *
 * Architecture:
 *   Firebase Realtime Database  →  actual messages (fast, low-latency writes)
 *     /directChats/{chatId}/messages/{pushId}         (1-on-1 direct chats)
 *     /announcementChats/{groupId}/messages/{pushId}  (Announcement groups & Broadcast)
 *       text        : string
 *       senderId    : string
 *       senderName  : string
 *       senderRole  : 'admin' | 'employee'
 *       timestamp   : number  (ServerValue.TIMESTAMP)
 *       readBy      : { [uid]: true | timestamp }
 *       deliveredTo : { [uid]: true }
 *
 *   Firestore  →  conversation metadata (onSnapshot for conversation list)
 *     /conversations/{conversationId}
 *     /announcementGroups/{groupId}
 *       id                  : string
 *       type                : 'direct' | 'broadcast' | 'group'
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

const getRtdbTimestamp = () => {
  try {
    return database.ServerValue?.TIMESTAMP || Date.now();
  } catch (e) {
    return Date.now();
  }
};

class ChatService {
  /**
   * Helper to determine RTDB message path based on conversation ID.
   * Direct chat IDs: "uidA_uidB" (contains '_') -> /directChats/${conversationId}/messages
   * Group / Broadcast IDs: "broadcast", doc IDs without '_' -> /announcementChats/${conversationId}/messages
   */
  getRTDBMessagePath(conversationId) {
    if (!conversationId) return '/directChats/unknown/messages';
    if (conversationId === 'broadcast' || conversationId === 'broadcast_announcements' || !conversationId.includes('_')) {
      return `/announcementChats/${conversationId}/messages`;
    }
    return `/directChats/${conversationId}/messages`;
  }

  // ── Groups and Broadcast ──────────────────────────────────────────

  async createGroup(name, allowedRoles, createdBy, allowedDepartments = null, members = []) {
    try {
      const groupRef = firestore().collection('announcementGroups').doc();
      const groupId = groupRef.id;
      const now = firestore.FieldValue.serverTimestamp();

      let groupMembers = Array.isArray(members) && members.length > 0 ? [...members] : [];
      if (createdBy && !groupMembers.includes(createdBy)) {
        groupMembers.push(createdBy);
      }

      const groupData = {
        id: groupId,
        name: name,
        allowedRoles: allowedRoles || ['employee'],
        allowedDepartments: allowedDepartments || null,
        createdBy: createdBy || null,
        members: groupMembers,
        createdAt: now,
        updatedAt: now,
      };

      // 1. Write to announcementGroups collection (triggers onAnnouncementGroupCreated Cloud Function)
      await firestore().collection('announcementGroups').doc(groupId).set(groupData);

      // 2. Also write/mirror to conversations collection for UI compatibility
      await firestore().collection('conversations').doc(groupId).set({
        ...groupData,
        type: 'group',
        participants: groupMembers,
        lastMessage: 'Group created',
        lastMessageTime: now,
        lastSenderId: createdBy || null,
        unreadCount: {},
      });

      return groupId;
    } catch (err) {
      console.error('[ChatService] createGroup error:', err);
      throw err;
    }
  }

  async deleteGroup(groupId) {
    try {
      if (!groupId) return;
      // 1. Delete Firestore docs
      await Promise.allSettled([
        firestore().collection('announcementGroups').doc(groupId).delete(),
        firestore().collection('conversations').doc(groupId).delete(),
      ]);

      // 2. Delete RTDB message history and group metadata
      await Promise.allSettled([
        database().ref(`/announcementChats/${groupId}`).remove(),
        database().ref(`/announcementGroups/${groupId}`).remove(),
        database().ref(`/chats/${groupId}`).remove(),
      ]);
    } catch (err) {
      console.error('[ChatService] deleteGroup error:', err);
      throw err;
    }
  }

  subscribeGroups(userRole, userDepartment, callback, errorCallback) {
    try {
      const unsub = firestore()
        .collection('conversations')
        .where('type', 'in', ['broadcast', 'group'])
        .onSnapshot(
          snap => {
            try {
              const groups = snap.docs.map(doc => this.normalizeConversation({ id: doc.id, ...doc.data() }));
              const visibleGroups = groups.filter(g => {
                if (userRole === 'admin') return true;
                if (g.type === 'broadcast') return true;
                
                const roleMatch = g.allowedRoles?.includes(userRole);
                const deptMatch = userDepartment && g.allowedDepartments?.includes(userDepartment);
                return roleMatch || deptMatch;
              });
              callback(visibleGroups);
            } catch (err) {
              console.error('[ChatService] subscribeGroups parsing error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
            }
          },
          err => {
            console.error('[ChatService] subscribeGroups snapshot error:', err);
            if (typeof errorCallback === 'function') errorCallback(err);
            else callback([]);
          }
        );
      return typeof unsub === 'function' ? unsub : () => {};
    } catch (err) {
      console.error('[ChatService] subscribeGroups setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  subscribeGroupsUnread(userId, userRole, userDepartment, callback, errorCallback) {
    try {
      const unsub = firestore()
        .collection('conversations')
        .where('type', 'in', ['broadcast', 'group'])
        .onSnapshot(
          snap => {
            try {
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
            } catch (err) {
              console.error('[ChatService] subscribeGroupsUnread parsing error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
            }
          },
          err => {
            console.error('[ChatService] subscribeGroupsUnread snapshot error:', err);
            if (typeof errorCallback === 'function') errorCallback(err);
            else callback(0);
          }
        );
      return typeof unsub === 'function' ? unsub : () => {};
    } catch (err) {
      console.error('[ChatService] subscribeGroupsUnread setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  async sendGroupMessage(groupId, senderId, senderName, senderRole, text, targetRoles = null) {
    const trimmed = text.trim();
    if (!trimmed) return;

    try {
      // 1. Write message to Realtime Database at /announcementChats/${groupId}/messages
      const msgRef = database().ref(`/announcementChats/${groupId}/messages`).push();
      await msgRef.set({
        text: trimmed,
        senderId,
        senderName,
        senderRole,
        timestamp: getRtdbTimestamp(),
        readBy: { [senderId]: getRtdbTimestamp() },
      });

      // 2. Build Firestore metadata update
      const updateData = {
        lastMessage: trimmed,
        lastMessageTime: firestore.FieldValue.serverTimestamp(),
        lastSenderId: senderId,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      };

      // 3. Fetch all users in targetRoles to increment unread counts
      let query = firestore().collection('users');
      if (targetRoles && targetRoles.length > 0) {
        query = query.where('role', 'in', targetRoles);
      } else {
        query = query.where('role', '!=', 'admin');
      }
      const empSnap = await query.get().catch(() => ({ empty: true }));

      if (!empSnap.empty) {
        empSnap.forEach(doc => {
          const uid = doc.id;
          if (uid !== senderId) {
            updateData[`unreadCount.${uid}`] = firestore.FieldValue.increment(1);
          }
        });
      }

      await Promise.allSettled([
        firestore().collection('conversations').doc(groupId).update(updateData).catch(() => {}),
        firestore().collection('announcementGroups').doc(groupId).update({
          lastMessage: trimmed,
          lastMessageTime: firestore.FieldValue.serverTimestamp(),
          updatedAt: firestore.FieldValue.serverTimestamp(),
        }).catch(() => {}),
      ]);
      
      try {
        functions().httpsCallable('onMessageSent')({
          conversationId: groupId,
          senderId,
          text: trimmed,
        }).catch(() => {});
      } catch (err) {}
    } catch (err) {
      console.error('[ChatService] sendGroupMessage error:', err);
      throw err;
    }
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
    try {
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
    } catch (err) {
      console.error('[ChatService] ensureConversation error:', err);
      throw err;
    }
  }

  /** Ensure the broadcast conversation document exists in Firestore. */
  async ensureBroadcast() {
    try {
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
    } catch (err) {
      console.error('[ChatService] ensureBroadcast error:', err);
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

    try {
      const path = this.getRTDBMessagePath(conversationId);

      // 1. Write message to Realtime Database
      const msgRef = database().ref(path).push();
      await msgRef.set({
        text: trimmed,
        senderId,
        senderName,
        senderRole,
        timestamp: getRtdbTimestamp(),
        readBy: { [senderId]: getRtdbTimestamp() },
      });

      if (conversationId === 'broadcast' || conversationId === 'broadcast_announcements') {
        database().ref('/announcementChats/broadcast/messages').push().set({
          text: trimmed,
          senderId,
          senderName,
          senderRole,
          timestamp: getRtdbTimestamp(),
          readBy: { [senderId]: getRtdbTimestamp() },
        }).catch(() => {});
      }

      // 2. Update conversation metadata in Firestore
      const isDirect = conversationId !== 'broadcast' && conversationId.includes('_');
      const updateData = {
        lastMessage: trimmed,
        lastMessageTime: firestore.FieldValue.serverTimestamp(),
        lastSenderId: senderId,
        updatedAt: firestore.FieldValue.serverTimestamp(),
        type: isDirect ? 'direct' : (participants.length === 0 ? 'broadcast' : 'group'),
        participants: participants || [],
      };

      try {
        const docRef = firestore().collection('conversations').doc(conversationId);
        await docRef.update(updateData);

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
    } catch (err) {
      console.error('[ChatService] sendMessage error:', err);
      throw err;
    }
  }

  // ── Real-time listeners ──────────────────────────────────────────────

  /**
   * Listen to messages in a conversation via Realtime Database.
   * Uses .on('value') — fires on every change.
   * Returns an unsubscribe function.
   */
  listenMessages(conversationId, callback, errorCallback) {
    try {
      const path = this.getRTDBMessagePath(conversationId);
      const ref = database()
        .ref(path)
        .orderByChild('timestamp')
        .limitToLast(150);

      const handler = snapshot => {
        try {
          const messages = [];
          snapshot.forEach(child => {
            messages.push({ id: child.key, ...child.val() });
          });

          if (conversationId === 'broadcast' && messages.length === 0) {
            database().ref('/chats/broadcast/messages').orderByChild('timestamp').limitToLast(150).once('value', altSnap => {
              const altMsgs = [];
              altSnap.forEach(c => altMsgs.push({ id: c.key, ...c.val() }));
              if (altMsgs.length > 0) callback(altMsgs);
              else callback([]);
            });
            return;
          }

          callback(messages);
        } catch (err) {
          console.error('[ChatService] listenMessages callback error:', err);
          if (typeof errorCallback === 'function') errorCallback(err);
        }
      };

      const errHandler = err => {
        console.error('[ChatService] listenMessages RTDB read error:', err);
        if (typeof errorCallback === 'function') errorCallback(err);
      };

      ref.on('value', handler, errHandler);
      return () => {
        try {
          ref.off('value', handler);
        } catch (e) {}
      };
    } catch (err) {
      console.error('[ChatService] listenMessages setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  /** Normalizes conversation data to handle legacy flat-field unread counts. */
  normalizeConversation(data) {
    if (!data) return data;
    const normalized = { ...data };
    if (!normalized.unreadCount) normalized.unreadCount = {};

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
  subscribeConversations(userId, callback, errorCallback) {
    try {
      const unsub = firestore()
        .collection('conversations')
        .where('participants', 'array-contains', userId)
        .onSnapshot(
          snap => {
            try {
              const convs = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
              convs.sort((a, b) => {
                const aTime = getMillis(a.lastMessageTime);
                const bTime = getMillis(b.lastMessageTime);
                return bTime - aTime;
              });
              callback(convs);
            } catch (err) {
              console.error('[ChatService] subscribeConversations parsing error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
            }
          },
          err => {
            console.error('[ChatService] subscribeConversations snapshot error:', err);
            if (typeof errorCallback === 'function') errorCallback(err);
            else callback([]);
          },
        );
      return typeof unsub === 'function' ? unsub : () => {};
    } catch (err) {
      console.error('[ChatService] subscribeConversations setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  /**
   * Subscribe to specific conversation documents by their IDs.
   * Returns an unsubscribe function.
   */
  subscribeConversationsByIds(convIds, callback, errorCallback) {
    if (!Array.isArray(convIds) || convIds.length === 0) {
      callback([]);
      return () => {};
    }

    try {
      const BATCH = 30;
      const batches = [];
      for (let i = 0; i < convIds.length; i += BATCH) {
        batches.push(convIds.slice(i, i + BATCH));
      }

      const batchResults = batches.map(() => []);
      const unsubs = [];

      const emit = () => {
        try {
          const all = batchResults.flat().sort((a, b) => {
            const aT = getMillis(a.lastMessageTime);
            const bT = getMillis(b.lastMessageTime);
            return bT - aT;
          });
          callback(all);
        } catch (err) {
          console.error('[ChatService] subscribeConversationsByIds emit error:', err);
          if (typeof errorCallback === 'function') errorCallback(err);
        }
      };

      batches.forEach((batch, idx) => {
        const unsub = firestore()
          .collection('conversations')
          .where(firestore.FieldPath.documentId(), 'in', batch)
          .onSnapshot(
            snap => {
              try {
                batchResults[idx] = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
                emit();
              } catch (err) {
                console.error('[ChatService] subscribeConversationsByIds snapshot parsing error:', err);
                if (typeof errorCallback === 'function') errorCallback(err);
              }
            },
            err => {
              console.error('[ChatService] subscribeConversationsByIds snapshot error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
              else emit();
            },
          );
        unsubs.push(unsub);
      });

      return () => unsubs.forEach(u => u && typeof u === 'function' && u());
    } catch (err) {
      console.error('[ChatService] subscribeConversationsByIds setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  /**
   * Subscribe to the broadcast conversation document (Firestore onSnapshot).
   * Returns an unsubscribe function.
   */
  subscribeBroadcast(callback, errorCallback) {
    try {
      const unsub = firestore()
        .collection('conversations')
        .doc('broadcast')
        .onSnapshot(
          snap => {
            try {
              callback(snap.exists ? this.normalizeConversation({ id: snap.id, ...snap.data() }) : null);
            } catch (err) {
              console.error('[ChatService] subscribeBroadcast parsing error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
            }
          },
          err => {
            console.error('[ChatService] subscribeBroadcast snapshot error:', err);
            if (typeof errorCallback === 'function') errorCallback(err);
            else callback(null);
          },
        );
      return typeof unsub === 'function' ? unsub : () => {};
    } catch (err) {
      console.error('[ChatService] subscribeBroadcast setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  /**
   * Subscribe to total unread message count across all direct conversations
   * for a given user. Used for the tab badge.
   * Returns an unsubscribe function.
   */
  subscribeUnreadCount(userId, callback, errorCallback) {
    try {
      const unsub = firestore()
        .collection('conversations')
        .where('participants', 'array-contains', userId)
        .onSnapshot(
          snap => {
            try {
              let total = 0;
              snap.docs.forEach(d => {
                const data = this.normalizeConversation(d.data());
                total += data.unreadCount?.[userId] ?? 0;
              });
              callback(total);
            } catch (err) {
              console.error('[ChatService] subscribeUnreadCount parsing error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
            }
          },
          err => {
            console.error('[ChatService] subscribeUnreadCount snapshot error:', err);
            if (typeof errorCallback === 'function') errorCallback(err);
            else callback(0);
          },
        );
      return typeof unsub === 'function' ? unsub : () => {};
    } catch (err) {
      console.error('[ChatService] subscribeUnreadCount setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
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

    // 1. Reset unread counts in Firestore
    const firestorePromise = (async () => {
      try {
        await docRef.update(new firestore.FieldPath('unreadCount', userId), 0);
        
        functions()
          .httpsCallable('markChatAsRead')({ conversationId, userId })
          .then(res => console.log('[ChatService] CF cleanup success:', res?.data ?? null))
          .catch(() => {});
      } catch (e) {
        console.warn('[ChatService] Firestore markRead (non-critical):', e);
      }
    })();

    // 2. Stamp readBy in Realtime DB
    const rtdbPromise = (async () => {
      try {
        const basePath = this.getRTDBMessagePath(conversationId);
        const dbSnap = await database()
          .ref(basePath)
          .orderByChild('timestamp')
          .limitToLast(100)
          .once('value');

        if (!dbSnap.exists()) return;

        const rtdbUpdates = {};
        const rtdbTs = getRtdbTimestamp();
        dbSnap.forEach(child => {
          const val = child.val();
          if (!val.readBy?.[userId]) {
            rtdbUpdates[`${basePath}/${child.key}/readBy/${userId}`] = rtdbTs;
            if (!val.deliveredTo?.[userId]) {
              rtdbUpdates[`${basePath}/${child.key}/deliveredTo/${userId}`] = true;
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

    return Promise.allSettled([firestorePromise, rtdbPromise]);
  }

  /**
   * Mark all messages in a conversation as delivered for the given user.
   */
  async markDelivered(conversationId, userId) {
    try {
      const basePath = this.getRTDBMessagePath(conversationId);
      const snap = await database()
        .ref(basePath)
        .orderByChild('timestamp')
        .limitToLast(50)
        .once('value');

      const updates = {};
      snap.forEach(child => {
        const val = child.val();
        if (val.senderId !== userId && !val.deliveredTo?.[userId]) {
          updates[`${basePath}/${child.key}/deliveredTo/${userId}`] = true;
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
   */
  async sendBroadcastMessage(senderId, senderName, senderRole, text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    try {
      // 1. Write message to Realtime Database at /announcementChats/broadcast/messages
      const msgRef = database().ref('/announcementChats/broadcast/messages').push();
      await msgRef.set({
        text: trimmed,
        senderId,
        senderName,
        senderRole,
        timestamp: getRtdbTimestamp(),
        readBy: { [senderId]: getRtdbTimestamp() },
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
    } catch (err) {
      console.error('[ChatService] sendBroadcastMessage error:', err);
      throw err;
    }
  }

  /**
   * Subscribe to broadcast unread count for a specific user.
   */
  subscribeBroadcastUnread(userId, callback, errorCallback) {
    try {
      const unsub = firestore()
        .collection('conversations')
        .doc('broadcast')
        .onSnapshot(
          snap => {
            try {
              const data = this.normalizeConversation(snap.data());
              callback(data?.unreadCount?.[userId] ?? 0);
            } catch (err) {
              console.error('[ChatService] subscribeBroadcastUnread parsing error:', err);
              if (typeof errorCallback === 'function') errorCallback(err);
            }
          },
          err => {
            console.error('[ChatService] subscribeBroadcastUnread snapshot error:', err);
            if (typeof errorCallback === 'function') errorCallback(err);
            else callback(0);
          },
        );
      return typeof unsub === 'function' ? unsub : () => {};
    } catch (err) {
      console.error('[ChatService] subscribeBroadcastUnread setup error:', err);
      if (typeof errorCallback === 'function') errorCallback(err);
      return () => {};
    }
  }

  async deleteMessage(conversationId, messageId) {
    try {
      const basePath = this.getRTDBMessagePath(conversationId);
      const ref = database().ref(`${basePath}/${messageId}`);
      await ref.update({
        text: 'This message was deleted',
        deleted: true,
        deletedAt: getRtdbTimestamp(),
      });
    } catch (err) {
      console.error('[ChatService] deleteMessage error:', err);
      throw err;
    }
  }

  async editMessage(conversationId, messageId, newText) {
    try {
      const basePath = this.getRTDBMessagePath(conversationId);
      const ref = database().ref(`${basePath}/${messageId}`);
      await ref.update({
        text: newText,
        edited: true,
        editedAt: getRtdbTimestamp(),
      });
    } catch (err) {
      console.error('[ChatService] editMessage error:', err);
      throw err;
    }
  }
}

export default new ChatService();
