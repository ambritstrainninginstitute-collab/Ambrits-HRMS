import {
  ref as dbRef,
  push,
  onValue,
  off,
  serverTimestamp,
  update,
  get,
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
  serverTimestamp as firestoreTS,
} from 'firebase/firestore';
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import { database, firestore, storage } from '../config/firebase';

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

  // ── Direct Chats ─────────────────────────────────────────────────────
  getChatId(uid1, uid2) {
    return [uid1, uid2].sort().join('_');
  }

  async sendDirectMessage({ chatId, senderId, senderName, senderRole, type, content, mediaURL = '', recipientId, recipientName }) {
    const msgRef = push(dbRef(database, `directChats/${chatId}/messages`));
    const msgId = msgRef.key;

    const messagePayload = {
      senderId,
      senderRole,
      type,
      content,
      mediaURL,
      timestamp: serverTimestamp(),
      edited: false,
      deleted: false,
    };

    await update(dbRef(database), {
      [`directChats/${chatId}/messages/${msgId}`]: messagePayload,
    });

    const preview = type === 'text' ? content : `[${type.toUpperCase()}]`;

    // Update sender inbox
    await update(dbRef(database), {
      [`userInbox/${senderId}/directChats/${chatId}`]: {
        lastMessage: preview,
        lastTimestamp: serverTimestamp(),
        unread: 0,
        otherUserId: recipientId,
        otherUserName: recipientName,
      },
    });

    // Update recipient inbox (increment unread)
    const recipientInboxRef = dbRef(database, `userInbox/${recipientId}/directChats/${chatId}`);
    const recipientInboxSnap = await get(recipientInboxRef);
    const currentUnread = recipientInboxSnap.exists() ? (recipientInboxSnap.val().unread || 0) : 0;

    await update(dbRef(database), {
      [`userInbox/${recipientId}/directChats/${chatId}`]: {
        lastMessage: preview,
        lastTimestamp: serverTimestamp(),
        unread: currentUnread + 1,
        otherUserId: senderId,
        otherUserName: senderName,
      },
    });
  }

  subscribeToDirectMessages(chatId, callback) {
    const messagesRef = dbRef(database, `directChats/${chatId}/messages`);
    const handler = (snap) => {
      const messages = [];
      snap.forEach((child) => {
        messages.push({ id: child.key, ...child.val() });
      });
      callback(messages);
    };
    onValue(messagesRef, handler);
    return () => off(messagesRef, 'value', handler);
  }

  async markDirectAsRead(chatId, userId) {
    await update(dbRef(database), {
      [`userInbox/${userId}/directChats/${chatId}/unread`]: 0,
    });
  }

  async editDirectMessage(chatId, messageId, newText) {
    await update(dbRef(database), {
      [`directChats/${chatId}/messages/${messageId}/content`]: newText,
      [`directChats/${chatId}/messages/${messageId}/edited`]: true,
    });
  }

  async deleteDirectMessage(chatId, messageId) {
    await update(dbRef(database), {
      [`directChats/${chatId}/messages/${messageId}/content`]: '',
      [`directChats/${chatId}/messages/${messageId}/mediaURL`]: '',
      [`directChats/${chatId}/messages/${messageId}/deleted`]: true,
    });
  }

  // ── Announcement Groups (Firestore + RTDB) ──────────────────────────
  async createAnnouncementGroup(name, adminId, memberUids) {
    const groupRef = doc(collection(firestore, 'announcementGroups'));
    const groupId = groupRef.id;

    const groupPayload = {
      name,
      createdBy: adminId,
      createdAt: firestoreTS(),
      members: memberUids,
    };

    await setDoc(groupRef, groupPayload);

    // Sync is handled by Firestore trigger, but we also create initial inbox entries
    const membersMap = {};
    memberUids.forEach((uid) => {
      membersMap[uid] = true;
    });

    await update(dbRef(database), {
      [`announcementGroups/${groupId}/members`]: membersMap,
    });

    return groupId;
  }

  async updateAnnouncementGroup(groupId, name, memberUids) {
    const groupRef = doc(firestore, 'announcementGroups', groupId);
    await updateDoc(groupRef, {
      name,
      members: memberUids,
    });

    const membersMap = {};
    memberUids.forEach((uid) => {
      membersMap[uid] = true;
    });

    await update(dbRef(database), {
      [`announcementGroups/${groupId}/members`]: membersMap,
    });
  }

  async deleteAnnouncementGroup(groupId) {
    // 1. Delete Firestore doc
    const groupRef = doc(firestore, 'announcementGroups', groupId);
    const groupSnap = await getDoc(groupRef);
    const members = groupSnap.exists() ? (groupSnap.data().members || []) : [];

    await deleteDoc(groupRef);

    // 2. Delete RTDB data and clean up user inboxes
    const updates = {
      [`announcementGroups/${groupId}`]: null,
      [`announcementChats/${groupId}`]: null,
    };

    members.forEach((uid) => {
      updates[`userInbox/${uid}/groups/${groupId}`] = null;
    });

    await update(dbRef(database), updates);
  }

  async sendAnnouncement({ groupId, groupName, senderId, type, content, mediaURL = '', members }) {
    const msgRef = push(dbRef(database, `announcementChats/${groupId}/messages`));
    const msgId = msgRef.key;

    const messagePayload = {
      senderId,
      type,
      content,
      mediaURL,
      timestamp: serverTimestamp(),
      edited: false,
      deleted: false,
    };

    await update(dbRef(database), {
      [`announcementChats/${groupId}/messages/${msgId}`]: messagePayload,
    });

    const preview = type === 'text' ? content : `[${type.toUpperCase()}]`;

    // Update inboxes of all members in parallel
    const inboxUpdates = {};
    for (const uid of members) {
      const isSender = uid === senderId;
      const groupInboxRef = dbRef(database, `userInbox/${uid}/groups/${groupId}`);
      const groupInboxSnap = await get(groupInboxRef);
      const currentUnread = groupInboxSnap.exists() ? (groupInboxSnap.val().unread || 0) : 0;

      inboxUpdates[`userInbox/${uid}/groups/${groupId}`] = {
        groupName,
        lastMessage: preview,
        lastTimestamp: serverTimestamp(),
        unread: isSender ? 0 : currentUnread + 1,
      };
    }

    await update(dbRef(database), inboxUpdates);
  }

  subscribeToAnnouncementMessages(groupId, callback) {
    const messagesRef = dbRef(database, `announcementChats/${groupId}/messages`);
    const handler = (snap) => {
      const messages = [];
      snap.forEach((child) => {
        messages.push({ id: child.key, ...child.val() });
      });
      callback(messages);
    };
    onValue(messagesRef, handler);
    return () => off(messagesRef, 'value', handler);
  }

  async markGroupAsRead(groupId, userId) {
    await update(dbRef(database), {
      [`userInbox/${userId}/groups/${groupId}/unread`]: 0,
    });
  }

  async editAnnouncementMessage(groupId, messageId, newText) {
    await update(dbRef(database), {
      [`announcementChats/${groupId}/messages/${messageId}/content`]: newText,
      [`announcementChats/${groupId}/messages/${messageId}/edited`]: true,
    });
  }

  async deleteAnnouncementMessage(groupId, messageId) {
    await update(dbRef(database), {
      [`announcementChats/${groupId}/messages/${messageId}/content`]: '',
      [`announcementChats/${groupId}/messages/${messageId}/mediaURL`]: '',
      [`announcementChats/${groupId}/messages/${messageId}/deleted`]: true,
    });
  }

  // ── Inbox Subscription ────────────────────────────────────────────────
  subscribeToInbox(userId, callback) {
    const inboxRef = dbRef(database, `userInbox/${userId}`);
    const handler = (snap) => {
      if (!snap.exists()) {
        callback([]);
        return;
      }

      const val = snap.val();
      const directChats = val.directChats ? Object.entries(val.directChats).map(([id, data]) => ({
        id,
        isGroup: false,
        ...data,
      })) : [];

      const groups = val.groups ? Object.entries(val.groups).map(([id, data]) => ({
        id,
        isGroup: true,
        ...data,
      })) : [];

      const merged = [...directChats, ...groups].sort((a, b) => {
        const aT = a.lastTimestamp || 0;
        const bT = b.lastTimestamp || 0;
        return bT - aT;
      });

      callback(merged);
    };

    onValue(inboxRef, handler);
    return () => off(inboxRef, 'value', handler);
  }
}

export default new ChatService();
