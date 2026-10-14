import React from 'react';
import { Alert, TextInput, TouchableOpacity } from 'react-native';
import { act, create } from 'react-test-renderer';
import LoginScreen from '../LoginScreen';
import { useAuth } from '../../../context/AuthContext';

// Mock the Auth Context
const mockLogin = jest.fn();
const mockResetPassword = jest.fn();

jest.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    resetPassword: mockResetPassword,
  }),
}));

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('successful input and sign-in triggers login (Positive)', async () => {
    const component = create(<LoginScreen />);
    const root = component.root;

    // Find email and password inputs
    const inputs = root.findAllByType(TextInput);
    const emailInput = inputs.find(i => i.props.placeholder?.includes('you@example.com'));
    const passwordInput = inputs.find(i => i.props.placeholder === '••••••••');

    // Change text values
    act(() => {
      emailInput.props.onChangeText('test@example.com');
      passwordInput.props.onChangeText('password123');
    });

    // Find and press Sign In button
    const buttons = root.findAllByType(TouchableOpacity);
    // Submit button contains the text "Sign In"
    const signInButton = buttons.find(b => {
      const texts = b.findAllByType('Text');
      return texts.some(t => t.props.children === 'Sign In');
    });

    mockLogin.mockResolvedValueOnce();

    await act(async () => {
      signInButton.props.onPress();
    });

    expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
  });

  test('alert is shown on empty fields submission (Negative)', async () => {
    const component = create(<LoginScreen />);
    const root = component.root;

    const buttons = root.findAllByType(TouchableOpacity);
    const signInButton = buttons.find(b => {
      const texts = b.findAllByType('Text');
      return texts.some(t => t.props.children === 'Sign In');
    });

    act(() => {
      signInButton.props.onPress();
    });

    expect(Alert.alert).toHaveBeenCalledWith('Missing fields', expect.any(String));
    expect(mockLogin).not.toHaveBeenCalled();
  });

  test('alert is shown on login rejection (Negative)', async () => {
    const component = create(<LoginScreen />);
    const root = component.root;

    const inputs = root.findAllByType(TextInput);
    const emailInput = inputs.find(i => i.props.placeholder?.includes('you@example.com'));
    const passwordInput = inputs.find(i => i.props.placeholder === '••••••••');

    act(() => {
      emailInput.props.onChangeText('test@example.com');
      passwordInput.props.onChangeText('password123');
    });

    const buttons = root.findAllByType(TouchableOpacity);
    const signInButton = buttons.find(b => {
      const texts = b.findAllByType('Text');
      return texts.some(t => t.props.children === 'Sign In');
    });

    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));

    await act(async () => {
      signInButton.props.onPress();
    });

    expect(Alert.alert).toHaveBeenCalledWith('Login failed', 'Invalid credentials');
  });
});
