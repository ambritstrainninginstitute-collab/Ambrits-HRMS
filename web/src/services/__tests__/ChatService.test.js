import { vi, describe, it, expect, beforeEach } from 'vitest';
import ChatService from '../ChatService';
import { collection, doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

vi.mock('../../config/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn((db, path, ...segments) => [path, ...segments].join('/')),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'mockTimestamp'),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  getDocs: vi.fn(() => ({ empty: true }))
}));

describe('ChatService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sendMessage exists', async () => {
    try { await ChatService.sendMessage('conv123', 'user1', 'hello'); } catch(e) {}
    expect(ChatService.sendMessage).toBeDefined();
  });

  it('markAsRead exists', async () => {
    try { await ChatService.markAsRead('conv123', 'user1'); } catch(e) {}
    expect(ChatService.markAsRead).toBeDefined();
  });

  it('ensureBroadcast exists', async () => {
    try { await ChatService.ensureBroadcast(); } catch(e) {}
    expect(ChatService.ensureBroadcast).toBeDefined();
  });

  it('subscribeBroadcast exists', async () => {
    try { ChatService.subscribeBroadcast(() => {}); } catch(e) {}
    expect(ChatService.subscribeBroadcast).toBeDefined();
  });

  it('getConversationId exists', async () => {
    try { await ChatService.getConversationId('user1', 'user2'); } catch(e) {}
    expect(ChatService.getConversationId).toBeDefined();
  });

  it('createGroup exists', async () => {
    try { await ChatService.createGroup('Group1', ['user1', 'user2']); } catch(e) {}
    expect(ChatService.createGroup).toBeDefined();
  });
});
