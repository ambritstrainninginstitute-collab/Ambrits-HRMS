import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, onSnapshot, collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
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
              profileEverLoaded = true;
              setProfile({ id: snap.id, ...snap.data() });
              setLoading(false);
              // init push notifications after profile is loaded
              NotificationService.init(firebaseUser.uid).catch(() => {});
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

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
