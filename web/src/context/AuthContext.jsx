import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, onSnapshot, collection, query, where, orderBy, limit, getDocs, serverTimestamp } from 'firebase/firestore';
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

  const register = async ({ name, email, password, phone, jobTitle, department, isAdmin, adminCode }) => {
    const ADMIN_CODE = 'ADMIN2024'; // Must match Android app
    if (isAdmin && adminCode !== ADMIN_CODE) {
      throw new Error('Invalid admin registration code.');
    }
    const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const uid  = cred.user.uid;
    await setDoc(doc(firestore, COLLECTIONS.USERS, uid), {
      name:       name.trim(),
      email:      email.trim().toLowerCase(),
      phone:      phone?.trim() ?? '',
      jobTitle:   jobTitle?.trim() ?? '',
      department: department?.trim() ?? '',
      role:       isAdmin ? 'admin' : 'employee',
      createdAt:  serverTimestamp(),
    });
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, resetPassword, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
