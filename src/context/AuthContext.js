import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { auth, firestore } from '../config/firebase';
import { COLLECTIONS, ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const timeoutRef = useRef(null);

  useEffect(() => {
    const unsubscribeAuth = auth().onAuthStateChanged((firebaseUser) => {
      // Clear any pending timeout from a previous auth state
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      if (firebaseUser) {
        setUser(firebaseUser);

        const unsubscribeProfile = firestore()
          .collection(COLLECTIONS.USERS)
          .doc(firebaseUser.uid)
          .onSnapshot((doc) => {
            if (doc.exists) {
              // Profile found — clear timeout and finish loading
              if (timeoutRef.current) clearTimeout(timeoutRef.current);
              setProfile({ id: doc.id, ...doc.data() });
              setLoading(false);
            } else {
              // Doc not yet written (e.g. registration write in-flight).
              // Wait up to 10 seconds for it to appear before giving up.
              if (timeoutRef.current) return; // already waiting
              timeoutRef.current = setTimeout(() => {
                timeoutRef.current = null;
                setProfile(null);
                setLoading(false);
              }, 10000);
            }
          }, (_err) => {
            // Firestore error (e.g. rules denied read) — stop loading
            setProfile(null);
            setLoading(false);
          });

        return () => {
          unsubscribeProfile();
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const login = async (email, password) => {
    await auth().signInWithEmailAndPassword(email, password);
  };

  const register = async ({ name, email, password, employeeId, phone, jobTitle, department, isAdmin, adminCode }) => {
    if (isAdmin) {
      const configDoc = await firestore().collection('config').doc('adminCode').get();
      const validCode = configDoc.exists ? configDoc.data().value : 'ADMIN2024';
      if (adminCode !== validCode) {
        throw new Error('Invalid admin registration code.');
      }
    }

    const { user: newUser } = await auth().createUserWithEmailAndPassword(email, password);
    // Note: updateProfile({ displayName }) is intentionally skipped — the app reads
    // name exclusively from the Firestore users/{uid} document, never from Auth metadata.

    // Generate sequential TZ-001 / TZ-002 … employee ID for non-admin users.
    // A Firestore transaction guarantees the counter is incremented atomically
    // even if two employees register at the same time.
    let resolvedEmployeeId = employeeId || null;
    if (!resolvedEmployeeId && !isAdmin) {
      const counterRef = firestore().collection('config').doc('employeeCounter');
      await firestore().runTransaction(async (tx) => {
        const counterDoc = await tx.get(counterRef);
        const current = counterDoc.exists ? (counterDoc.data().count ?? 0) : 0;
        const next = current + 1;
        tx.set(counterRef, { count: next }, { merge: true });
        resolvedEmployeeId = `TZ-${String(next).padStart(3, '0')}`;
      });
    }

    await firestore().collection(COLLECTIONS.USERS).doc(newUser.uid).set({
      name,
      email,
      role: isAdmin ? ROLES.ADMIN : ROLES.EMPLOYEE,
      employeeId: resolvedEmployeeId || newUser.uid.slice(0, 8).toUpperCase(),
      phone: phone || null,
      jobTitle: jobTitle || null,
      department: department || null,
      fcmToken: null,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
  };

  const logout = async () => {
    await auth().signOut();
  };

  const isAdmin = profile?.role === ROLES.ADMIN;

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
