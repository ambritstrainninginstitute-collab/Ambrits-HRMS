import React from 'react';
import { act, create } from 'react-test-renderer';
import { AuthProvider, useAuth } from '../AuthContext';
import { auth, firestore } from '../../config/firebase';

let contextValue = null;
const TestComponent = () => {
  contextValue = useAuth();
  return null;
};

describe('AuthContext', () => {
  let authListener = null;
  let snapshotListener = null;
  const mockUnsubscribeAuth = jest.fn();
  const mockUnsubscribeSnapshot = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    contextValue = null;
    authListener = null;
    snapshotListener = null;

    // Set up auth mock
    auth().onAuthStateChanged.mockImplementation((cb) => {
      authListener = cb;
      return mockUnsubscribeAuth;
    });

    // Set up firestore doc mock
    firestore().collection().doc().onSnapshot.mockImplementation((cb) => {
      snapshotListener = cb;
      return mockUnsubscribeSnapshot;
    });
  });

  test('initial state and auth initialization flow', () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    // Initial state: loading = true
    expect(contextValue.loading).toBe(true);
    expect(contextValue.user).toBeNull();
    expect(contextValue.profile).toBeNull();

    // Trigger user login
    act(() => {
      authListener({ uid: 'user123', email: 'user@example.com' });
    });

    expect(contextValue.user).toEqual({ uid: 'user123', email: 'user@example.com' });

    // Trigger firestore snapshot emit
    act(() => {
      snapshotListener({
        exists: true,
        id: 'user123',
        data: () => ({ name: 'John Doe', role: 'employee', employeeId: 'AMB-001' }),
      });
    });

    // Post-initialization state
    expect(contextValue.loading).toBe(false);
    expect(contextValue.profile).toEqual({
      id: 'user123',
      name: 'John Doe',
      role: 'employee',
      employeeId: 'AMB-001',
    });
  });

  test('unsubscribes previous profile listener on auth state changes (Regression guard)', () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    // First login
    act(() => {
      authListener({ uid: 'user1', email: 'user1@example.com' });
    });
    expect(auth().onAuthStateChanged).toHaveBeenCalled();

    // Second login / change auth state
    act(() => {
      authListener({ uid: 'user2', email: 'user2@example.com' });
    });

    // Should call mockUnsubscribeSnapshot to clean up the profile listener of user1
    expect(mockUnsubscribeSnapshot).toHaveBeenCalled();
  });

  test('login calls firebase auth signInWithEmailAndPassword (Positive)', async () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    auth().signInWithEmailAndPassword.mockResolvedValueOnce({ user: { uid: 'user123' } });

    await act(async () => {
      await contextValue.login('user@example.com', 'password123');
    });

    expect(auth().signInWithEmailAndPassword).toHaveBeenCalledWith('user@example.com', 'password123');
  });

  test('admin registration validation with correct code (Positive)', async () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    // Mock config doc get to return correct code
    firestore().collection().doc().get.mockResolvedValueOnce({
      exists: true,
      data: () => ({ value: 'correct-code' }),
    });

    auth().createUserWithEmailAndPassword.mockResolvedValueOnce({ user: { uid: 'admin123' } });

    await act(async () => {
      await contextValue.register({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123',
        isAdmin: true,
        adminCode: 'correct-code',
      });
    });

    expect(auth().createUserWithEmailAndPassword).toHaveBeenCalledWith('admin@example.com', 'password123');
    expect(firestore().collection().doc().set).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Admin User',
        role: 'admin',
      })
    );
  });

  test('admin registration validation with incorrect code fails (Negative)', async () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    // Mock config doc get to return correct code
    firestore().collection().doc().get.mockResolvedValueOnce({
      exists: true,
      data: () => ({ value: 'correct-code' }),
    });

    await expect(
      act(async () => {
        await contextValue.register({
          name: 'Admin User',
          email: 'admin@example.com',
          password: 'password123',
          isAdmin: true,
          adminCode: 'wrong-code',
        });
      })
    ).rejects.toThrow('Invalid admin registration code.');
  });

  test('admin registration validation when configuration document is missing fails (Negative)', async () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    // Mock config doc get to return non-existent
    firestore().collection().doc().get.mockResolvedValueOnce({
      exists: false,
    });

    await expect(
      act(async () => {
        await contextValue.register({
          name: 'Admin User',
          email: 'admin@example.com',
          password: 'password123',
          isAdmin: true,
          adminCode: 'any-code',
        });
      })
    ).rejects.toThrow('Admin registration not configured.');
  });

  test('employee registration generates sequential employee ID (Positive)', async () => {
    act(() => {
      create(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
    });

    auth().createUserWithEmailAndPassword.mockResolvedValueOnce({ user: { uid: 'emp123' } });

    // Mock runTransaction to call transaction functions
    firestore().runTransaction.mockImplementationOnce(async (callback) => {
      const mockTx = {
        get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ count: 14 }) }),
        set: jest.fn(),
      };
      await callback(mockTx);
      expect(mockTx.set).toHaveBeenCalledWith(
        expect.any(Object),
        { count: 15 },
        { merge: true }
      );
      return Promise.resolve();
    });

    await act(async () => {
      await contextValue.register({
        name: 'Employee User',
        email: 'emp@example.com',
        password: 'password123',
        isAdmin: false,
      });
    });

    expect(auth().createUserWithEmailAndPassword).toHaveBeenCalledWith('emp@example.com', 'password123');
    // The sequence increments count 14 -> 15. Employee ID should format as AMB-015
    expect(firestore().collection().doc().set).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Employee User',
        role: 'employee',
        employeeId: 'AMB-015',
      })
    );
  });
});
