import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, firestore } from '../config/firebase';
import { COLLECTIONS, ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);       // Firebase Auth user
  const [profile, setProfile] = useState(null); // Firestore user doc
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = auth().onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        // Real-time listener on the user's Firestore profile
        const unsubscribeProfile = firestore()
          .collection(COLLECTIONS.USERS)
          .doc(firebaseUser.uid)
          .onSnapshot((doc) => {
            if (doc.exists) {
              setProfile({ id: doc.id, ...doc.data() });
            }
            setLoading(false);
          });
        return () => unsubscribeProfile();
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

  const register = async ({ name, email, password, employeeId, isAdmin, adminCode }) => {
    // Validate admin registration code
    if (isAdmin) {
      const configDoc = await firestore().collection('config').doc('adminCode').get();
      const validCode = configDoc.exists ? configDoc.data().value : 'ADMIN2024';
      if (adminCode !== validCode) {
        throw new Error('Invalid admin registration code.');
      }
    }

    const { user: newUser } = await auth().createUserWithEmailAndPassword(email, password);
    await newUser.updateProfile({ displayName: name });

    await firestore().collection(COLLECTIONS.USERS).doc(newUser.uid).set({
      name,
      email,
      role: isAdmin ? ROLES.ADMIN : ROLES.EMPLOYEE,
      employeeId: employeeId || newUser.uid.slice(0, 8).toUpperCase(),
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
