import React from 'react';
import { TextInput, TouchableOpacity, FlatList } from 'react-native';
import { act, create } from 'react-test-renderer';
import ChatScreen from '../ChatScreen';
import { useAuth } from '../../../context/AuthContext';
import ChatService from '../../../services/ChatService';

// Mock the Auth Context
jest.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { uid: 'user-123', email: 'test@example.com' },
    profile: { name: 'Test User', role: 'employee' },
    isAdmin: false,
  }),
}));

// Mock the Navigation AppNavigator to avoid importing actual React Navigation stacks
jest.mock('../../../navigation/AppNavigator', () => ({
  activeChatConvId: { current: null },
}));


let mockTriggerMessages = null;

jest.mock('../../../services/ChatService', () => ({
  listenMessages: jest.fn((convId, cb) => {
    mockTriggerMessages = cb;
    return jest.fn(); // unsubscribe mock
  }),
  markDelivered: jest.fn(() => Promise.resolve()),
  markRead: jest.fn(() => Promise.resolve()),
  sendMessage: jest.fn(() => Promise.resolve()),
  sendBroadcastMessage: jest.fn(() => Promise.resolve()),
  listenTypingState: jest.fn((convId, cb) => {
    cb({});
    return jest.fn(); // unsubscribe mock
  }),
  setTypingState: jest.fn(() => Promise.resolve()),
  toggleReaction: jest.fn(() => Promise.resolve()),
}));

describe('ChatScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('subscribes to messages and renders them in FlatList (Positive)', () => {
    let component;
    act(() => {
      component = create(<ChatScreen />);
    });
    
    // Check initial loading state or list subscription setup
    expect(ChatService.listenMessages).toHaveBeenCalledWith('test-conv-id', expect.any(Function));

    // Manually trigger receiving some mock messages
    const mockMessages = [
      { id: 'm1', senderId: 'user-123', senderName: 'Test User', text: 'My sent message', timestamp: 12345678 },
      { id: 'm2', senderId: 'other-456', senderName: 'Other User', text: 'Their reply message', timestamp: 12345679 }
    ];

    act(() => {
      mockTriggerMessages(mockMessages);
    });

    const flatList = component.root.findByType(FlatList);
    expect(flatList.props.data).toEqual(mockMessages.slice().reverse());

    // Verify messages list structure contains our texts
    const texts = component.root.findAllByType('Text');
    const mySentMessageRendered = texts.some(t => t.props.children === 'My sent message');
    const theirReplyRendered = texts.some(t => t.props.children === 'Their reply message');
    expect(mySentMessageRendered).toBe(true);
    expect(theirReplyRendered).toBe(true);
  });

  test('typing input text and pressing send triggers ChatService.sendMessage (Positive)', async () => {
    let component;
    act(() => {
      component = create(<ChatScreen />);
    });
    const root = component.root;

    // Send mock messages first to populate screen
    act(() => {
      mockTriggerMessages([]);
    });

    // Find message input field
    const input = root.findByType(TextInput);
    act(() => {
      input.props.onChangeText('A new test message');
    });

    // Find send button (which is TouchableOpacity and has no disabled styles/loading)
    const buttons = root.findAllByType(TouchableOpacity);
    const sendButton = buttons.find(b => {
      const texts = b.findAllByType('Text');
      return texts.some(t => t.props.children === '➤');
    });

    await act(async () => {
      await sendButton.props.onPress();
    });

    // Verify ChatService.sendMessage call
    expect(ChatService.sendMessage).toHaveBeenCalledWith(
      'test-conv-id',
      'user-123',
      'Test User',
      'employee',
      'A new test message',
      ['test-conv-id'] // participants extracted from split('test-conv-id')
    );
  });

  test('falls back gracefully to default initials when senderName is empty/missing (Regression guard)', () => {
    let component;
    act(() => {
      component = create(<ChatScreen />);
    });
    
    const mockMessages = [
      { id: 'm3', senderId: 'other-456', senderName: null, text: 'No name message', timestamp: 12345679 }
    ];

    // Ensure rendering empty name doesn't crash the initials helper
    expect(() => {
      act(() => {
        mockTriggerMessages(mockMessages);
      });
    }).not.toThrow();

    const texts = component.root.findAllByType('Text');
    // Check if initials default fallback '?' was rendered in place of missing name
    const initialsRendered = texts.some(t => t.props.children === '?');
    expect(initialsRendered).toBe(true);
  });
});
