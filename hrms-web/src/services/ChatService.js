import {
  ref as dbRef,
  push,
  onValue,
  off,
  serverTimestamp,
  update,
  get,
  remove,
  query as rtdbQuery,
  limitToLast,
} from 'firebase/database';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  onSnapshot,
  increment,
  documentId,
  serverTimestamp as firestoreTS,
} from 'firebase/firestore';
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import { database, firestore, storage } from '../config/firebase';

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
  async uploadMedia(file, path) {
    if (!file) throw new Error('No file provided.');
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      throw new Error('File size exceeds the 5MB limit.');
    }
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error('Invalid file type. Only JPEG, PNG, GIF, WEBP, and PDF files are allowed.');
    }
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, file);
    return getDownloadURL(fileRef);
  }

  // ── Conversation ID helpers ──────────────────────────────────────────
  getConversationId(uid1, uid2) {
    return [uid1, uid2].sort().join('_');
  }

  // ── Groups and Broadcast ──────────────────────────────────────────
  async createGroup(name, allowedRoles, createdBy, allowedDepartments = null) {
    const ref = doc(collection(firestore, 'conversations'));
    await setDoc(ref, {
      id: ref.id,
      type: 'group',
      name: name,
      allowedRoles: allowedRoles || ['employee'],
      allowedDepartments: allowedDepartments || null,
      participants: [],
      lastMessage: 'Group created',
      lastMessageTime: firestoreTS(),
      lastSenderId: createdBy,
      unreadCount: {},
      createdAt: firestoreTS(),
      updatedAt: firestoreTS(),
    });
    return ref.id;
  }

  async deleteGroup(groupId) {
    await deleteDoc(doc(firestore, 'conversations', groupId));
    await remove(dbRef(database, `/chats/${groupId}`));
  }

  subscribeGroups(userRole, userDepartment, callback) {
    return onSnapshot(
      query(collection(firestore, 'conversations'), where('type', 'in', ['broadcast', 'group'])),
      (snap) => {
        const groups = snap.docs.map(doc => this.normalizeConversation({ id: doc.id, ...doc.data() }));
        const visibleGroups = groups.filter(g => {
          if (userRole === 'admin') return true;
          if (g.type === 'broadcast') return true;
          if (g.allowedDepartments && g.allowedDepartments.length > 0) {
            return userDepartment && g.allowedDepartments.includes(userDepartment);
          }
          return g.allowedRoles?.includes(userRole);
        });
        callback(visibleGroups);
      },
      () => callback([])
    );
  }

  subscribeGroupsUnread(userId, userRole, userDepartment, callback) {
    return onSnapshot(
      query(collection(firestore, 'conversations'), where('type', 'in', ['broadcast', 'group'])),
      (snap) => {
        const groups = snap.docs.map(doc => this.normalizeConversation({ id: doc.id, ...doc.data() }));
        const visibleGroups = groups.filter(g => {
          if (userRole === 'admin') return true;
          if (g.type === 'broadcast') return true;
          if (g.allowedDepartments && g.allowedDepartments.length > 0) {
            return userDepartment && g.allowedDepartments.includes(userDepartment);
          }
          return g.allowedRoles?.includes(userRole);
        });
        const total = visibleGroups.reduce((acc, g) => acc + (g.unreadCount?.[userId] || 0), 0);
        callback(total);
      },
      () => callback(0)
    );
  }


  async sendGroupMessage(groupId, senderId, senderName, senderRole, text, targetRoles = null) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const msgRef = push(dbRef(database, `/chats/${groupId}/messages`));
    await setDoc(doc(firestore, 'dummy_db_sync_temp_rtdb_id'), {}); // Dummy trigger line if needed
    
    const updates = {};
    updates[`/chats/${groupId}/messages/${msgRef.key}`] = {
      text: trimmed,
      senderId,
      senderName,
      senderRole,
      timestamp: serverTimestamp(),
      readBy: { [senderId]: serverTimestamp() },
    };
    updates[`/announcementChats/${groupId}/messages/${msgRef.key}`] = {
      text: trimmed,
      senderId,
      senderName,
      senderRole,
      timestamp: serverTimestamp(),
      readBy: { [senderId]: serverTimestamp() },
    };
    await update(dbRef(database), updates);

    const updateData = {
      lastMessage: trimmed,
      lastMessageTime: firestoreTS(),
      lastSenderId: senderId,
      updatedAt: firestoreTS(),
    };

    let usersQuery = collection(firestore, 'users');
    let q;
    if (targetRoles && targetRoles.length > 0) {
      q = query(usersQuery, where('role', 'in', targetRoles));
    } else {
      q = query(usersQuery, where('role', '!=', 'admin'));
    }
    const empSnap = await getDocs(q);

    if (!empSnap.empty) {
      empSnap.forEach(d => {
        const uid = d.id;
        if (uid !== senderId) {
          updateData[`unreadCount.${uid}`] = increment(1);
        }
      });
    }

    await updateDoc(doc(firestore, 'conversations', groupId), updateData);
  }

  async ensureConversation(currentProfile, otherProfile) {
    const conversationId = this.getConversationId(currentProfile.id, otherProfile.id);
    const ref = doc(firestore, 'conversations', conversationId);

    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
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
          lastMessageTime: firestoreTS(),
          lastSenderId: null,
          unreadCount: {
            [currentProfile.id]: 0,
            [otherProfile.id]: 0,
          },
          createdAt: firestoreTS(),
          updatedAt: firestoreTS(),
        });
      } else {
        const data = snap.data() || {};
        if (!data.participants || data.participants.length === 0) {
          await setDoc(ref, {
            participants: [currentProfile.id, otherProfile.id],
            type: 'direct',
          }, { merge: true });
        }
      }
    } catch (err) {
      console.warn('[ChatService] ensureConversation error:', err);
      await setDoc(ref, {
        id: conversationId,
        type: 'direct',
        participants: [currentProfile.id, otherProfile.id],
      }, { merge: true }).catch(() => {});
    }

    return conversationId;
  }



  async ensureBroadcast() {
    const ref = doc(firestore, 'conversations', 'broadcast');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: 'broadcast',
        type: 'broadcast',
        participants: [],
        name: 'Announcements',
        lastMessage: '',
        lastMessageTime: firestoreTS(),
        lastSenderId: null,
        unreadCount: {},
        createdAt: firestoreTS(),
        updatedAt: firestoreTS(),
      });
    }
  }

  subscribeBroadcast(callback) {
    return onSnapshot(doc(firestore, 'conversations', 'broadcast'), (snap) => {
      if (snap.exists()) callback(snap.data());
    });
  }

  subscribeBroadcastUnread(userId, callback) {
    return onSnapshot(doc(firestore, 'conversations', 'broadcast'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        callback(data.unreadCount?.[userId] || 0);
      } else {
        callback(0);
      }
    });
  }

  getAdminProfileSync() {
    return {
      id: 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2',
      name: 'Ambrits Admin',
      role: 'admin',
      email: 'ambritstraininghub@gmail.com',
    };
  }

  async getAdminProfile() {
    try {
      const q = query(collection(firestore, 'users'), where('role', '==', 'admin'));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return { id: snap.docs[0].id, ...snap.docs[0].data() };
      }
    } catch (e) {
      console.warn('[ChatService] getAdminProfile permission fallback:', e.message);
    }
    return this.getAdminProfileSync();
  }



  async sendMessage(conversationId, senderId, senderName, senderRole, text, participants = []) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const msgRef = push(dbRef(database, `/chats/${conversationId}/messages`));
    await update(dbRef(database), {
      [`/chats/${conversationId}/messages/${msgRef.key}`]: {
        text: trimmed,
        senderId,
        senderName,
        senderRole,
        timestamp: serverTimestamp(),
        readBy: { [senderId]: serverTimestamp() },
      }
    });

    const updateData = {
      lastMessage: trimmed,
      lastMessageTime: firestoreTS(),
      lastSenderId: senderId,
      updatedAt: firestoreTS(),
      type: participants.length === 0 ? 'broadcast' : 'direct',
      participants: participants || [],
    };

    const docRef = doc(firestore, 'conversations', conversationId);
    await setDoc(docRef, updateData, { merge: true });

    if (participants && participants.length > 0) {
      const unreadUpdates = {};
      participants.forEach(uid => {
        if (uid !== senderId) {
          unreadUpdates[`unreadCount.${uid}`] = increment(1);
        }
      });
      if (Object.keys(unreadUpdates).length > 0) {
        await setDoc(docRef, unreadUpdates, { merge: true });
      }
    }
  }


  listenMessages(conversationId, callback, limitCount = 50) {
    const messagesRef = dbRef(database, `/chats/${conversationId}/messages`);
    const q = rtdbQuery(messagesRef, limitToLast(limitCount));
    const handler = (snap) => {
      const messages = [];
      snap.forEach(child => {
        messages.push({ id: child.key, ...child.val() });
      });
      callback(messages);
    };
    onValue(q, handler);
    return () => off(q, 'value', handler);
  }

  normalizeConversation(data) {
    if (!data) return data;
    const normalized = { ...data };

    const cleanUnreadMap = {};
    if (normalized.unreadCount && typeof normalized.unreadCount === 'object') {
      Object.entries(normalized.unreadCount).forEach(([uid, val]) => {
        cleanUnreadMap[uid] = typeof val === 'number' ? val : (parseInt(val, 10) || 0);
      });
    }

    Object.keys(normalized).forEach(key => {
      if (key.startsWith('unreadCount.')) {
        const uid = key.slice('unreadCount.'.length);
        if (cleanUnreadMap[uid] === undefined) {
          cleanUnreadMap[uid] = typeof normalized[key] === 'number' ? normalized[key] : (parseInt(normalized[key], 10) || 0);
        }
        delete normalized[key];
      }
    });

    normalized.unreadCount = cleanUnreadMap;
    return normalized;
  }


  subscribeConversations(userId, callback) {
    return onSnapshot(
      query(collection(firestore, 'conversations'), where('participants', 'array-contains', userId)),
      (snap) => {
        const convs = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
        convs.sort((a, b) => {
          const aTime = getMillis(a.lastMessageTime);
          const bTime = getMillis(b.lastMessageTime);
          return bTime - aTime;
        });
        callback(convs);
      },
      () => callback([])
    );
  }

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
      const unsub = onSnapshot(
        query(collection(firestore, 'conversations'), where(documentId(), 'in', batch)),
        (snap) => {
          batchResults[idx] = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
          emit();
        },
        () => {
          batchResults[idx] = [];
          emit();
        }
      );
      unsubs.push(unsub);
    });

    return () => unsubs.forEach(u => u && u());
  }

  subscribeUnreadCount(userId, callback) {
    return onSnapshot(
      query(collection(firestore, 'conversations'), where('participants', 'array-contains', userId)),
      (snap) => {
        const convs = snap.docs.map(d => this.normalizeConversation({ id: d.id, ...d.data() }));
        const total = convs.reduce((acc, c) => acc + (c.unreadCount?.[userId] || 0), 0);
        callback(total);
      },
      () => callback(0)
    );
  }

  async markAsRead(conversationId, userId) {
    if (!conversationId || !userId) return;
    const docRef = doc(firestore, 'conversations', conversationId);
    try {
      await setDoc(docRef, {
        unreadCount: {
          [userId]: 0
        }
      }, { merge: true });
    } catch (err) {
      console.error('[ChatService] markAsRead error:', err);
    }
  }


  async editMessage(conversationId, messageId, newText) {
    await update(dbRef(database), {
      [`/chats/${conversationId}/messages/${messageId}/text`]: newText,
      [`/chats/${conversationId}/messages/${messageId}/edited`]: true,
    });
  }

  async deleteMessage(conversationId, messageId) {
    await update(dbRef(database), {
      [`/chats/${conversationId}/messages/${messageId}/text`]: 'This message was deleted',
      [`/chats/${conversationId}/messages/${messageId}/deleted`]: true,
    });
  }

  // Mark a specific message as read by userId (for broadcast read receipts)
  async markMessageRead(conversationId, messageId, userId) {
    try {
      await update(dbRef(database), {
        [`/chats/${conversationId}/messages/${messageId}/readBy/${userId}`]: serverTimestamp(),
      });
    } catch (e) {
      // silent — read receipts are non-critical
    }
  }

  // Get total employee count (for read receipt denominator)
  async getEmployeeCount() {
    const { getDocs, query, collection, where } = await import('firebase/firestore');
    const snap = await getDocs(query(collection(firestore, 'users'), where('role', '!=', 'admin')));
    return snap.size;
  }
}

export default new ChatService();
