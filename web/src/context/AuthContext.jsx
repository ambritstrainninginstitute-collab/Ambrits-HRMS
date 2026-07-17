import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, getDoc, onSnapshot, collection, query, where, orderBy, limit, getDocs, serverTimestamp, runTransaction } from 'firebase/firestore';
import { auth, firestore } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import NotificationService from '../services/NotificationService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const profileUnsubRef = useRef(null);
  const timeoutRef      = useRef(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (timeoutRef.current)      clearTimeout(timeoutRef.current);
      if (profileUnsubRef.current) { profileUnsubRef.current(); profileUnsubRef.current = null; }

      if (firebaseUser) {
        setUser(firebaseUser);
        let profileEverLoaded = false;

        profileUnsubRef.current = onSnapshot(
          doc(firestore, COLLECTIONS.USERS, firebaseUser.uid),
          (snap) => {
            if (snap.exists()) {
              if (timeoutRef.current) clearTimeout(timeoutRef.current);
              if (!profileEverLoaded) {
                // Init notifications only on the first load, not on every update.
                // NotificationService guards against duplicate calls internally,
                // but saving the token triggers another snapshot → infinite loop.
                NotificationService.init(firebaseUser.uid).catch(() => {});
              }
              profileEverLoaded = true;
              setProfile({ id: snap.id, ...snap.data() });
              setLoading(false);
            } else {
              if (timeoutRef.current) return;
              timeoutRef.current = setTimeout(() => {
                timeoutRef.current = null;
                setProfile(null);
                setLoading(false);
              }, 10000);
            }
          },
          () => {
            if (!profileEverLoaded) { setProfile(null); setLoading(false); }
          },
        );
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (profileUnsubRef.current) profileUnsubRef.current();
      if (timeoutRef.current)      clearTimeout(timeoutRef.current);
    };
  }, []);

  const login = (email, password) =>
    signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);

  const logout = () => signOut(auth);

  const resetPassword = (email) =>
    sendPasswordResetEmail(auth, email.trim().toLowerCase());

  const register = async ({ name, email, password, employeeId, phone, jobTitle, department, isAdmin, adminCode }) => {
    if (isAdmin) {
      const configDoc = await getDoc(doc(firestore, 'config', 'adminCode'));
      if (!configDoc.exists()) {
        throw new Error('Admin registration not configured. Contact system administrator.');
      }
      const validCode = configDoc.data().value;
      if (adminCode !== validCode) {
        throw new Error('Invalid admin registration code.');
      }
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const uid  = cred.user.uid;

    let resolvedEmployeeId = employeeId || null;
    if (!resolvedEmployeeId && !isAdmin) {
      const counterRef = doc(firestore, 'config', 'employeeCounter');
      await runTransaction(firestore, async (tx) => {
        const counterDoc = await tx.get(counterRef);
        const current = counterDoc.exists() ? (counterDoc.data().count ?? 0) : 0;
        const next = current + 1;
        tx.set(counterRef, { count: next }, { merge: true });
        resolvedEmployeeId = `AMB-${String(next).padStart(3, '0')}`;
      });
    }

    await setDoc(doc(firestore, COLLECTIONS.USERS, uid), {
      name:       name.trim(),
      email:      email.trim().toLowerCase(),
      role:       isAdmin ? 'admin' : 'employee',
      employeeId: resolvedEmployeeId || uid.slice(0, 8).toUpperCase(),
      phone:      phone?.trim() || null,
      jobTitle:   jobTitle?.trim() || null,
      department: department?.trim() || null,
      fcmToken:   null,
      createdAt:  serverTimestamp(),
    });
  };

  const adminCreateUser = async ({ name, email, password, employeeId, phone, jobTitle, department, role, workSchedule, hikvisionId }) => {
    const API_KEY = import.meta.env.VITE_FIREBASE_API_KEY;
    if (!API_KEY) {
      throw new Error('Missing VITE_FIREBASE_API_KEY environment variable.');
    }
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password, returnSecureToken: false }),
      }
    );
    const data = await response.json();
    if (!response.ok) {
      const msg = data.error?.message || 'Failed to create user account.';
      throw new Error(msg.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()));
    }
    const uid = data.localId;

    let resolvedEmployeeId = employeeId?.trim().toUpperCase() || null;
    if (!resolvedEmployeeId && role === 'employee') {
      const counterRef = doc(firestore, 'config', 'employeeCounter');
      await runTransaction(firestore, async (tx) => {
        const counterDoc = await tx.get(counterRef);
        const current = counterDoc.exists() ? (counterDoc.data().count ?? 0) : 0;
        const next = current + 1;
        tx.set(counterRef, { count: next }, { merge: true });
        resolvedEmployeeId = `AMB-${String(next).padStart(3, '0')}`;
      });
    }

    await setDoc(doc(firestore, COLLECTIONS.USERS, uid), {
      name:         name.trim(),
      email:        email.trim().toLowerCase(),
      role,
      employeeId:   resolvedEmployeeId || uid.slice(0, 8).toUpperCase(),
      phone:        phone?.trim() || null,
      jobTitle:     jobTitle?.trim() || null,
      department:   department?.trim() || null,
      fcmToken:     null,
      workSchedule: workSchedule ?? { useCustomSchedule: false },
      hikvisionId:  hikvisionId?.trim() || null,
      createdAt:    serverTimestamp(),
    });
  };

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, login, logout, resetPassword, register, adminCreateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
