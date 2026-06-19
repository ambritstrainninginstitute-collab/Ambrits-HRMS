import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { auth, firestore } from '../config/firebase';
import { COLLECTIONS, ROLES } from '../utils/constants';
import SettingsService from '../services/SettingsService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const timeoutRef = useRef(null);
  // Holds the unsubscribe fn for the active Firestore profile listener.
  // Must be cleaned up before creating a new one (prevents listener leaks on
  // token refreshes, which cause onAuthStateChanged to fire multiple times).
  const profileUnsubRef = useRef(null);

  useEffect(() => {
    const unsubscribeAuth = auth().onAuthStateChanged((firebaseUser) => {
      // Clear any pending timeout from a previous auth state
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      // Always tear down the previous profile listener before creating a new
      // one. Firebase's onAuthStateChanged ignores any return value from its
      // callback, so without this the old listener leaks and can fire later
      // with stale data or errors — the root cause of spurious auto-logouts.
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }

      if (firebaseUser) {
        setUser(firebaseUser);
        SettingsService.init();

        // Track whether we ever successfully loaded the profile in this
        // listener's lifetime. Used to decide if an error should clear state.
        let profileEverLoaded = false;

        profileUnsubRef.current = firestore()
          .collection(COLLECTIONS.USERS)
          .doc(firebaseUser.uid)
          .onSnapshot((doc) => {
            if (doc.exists) {
              // Profile found — clear timeout and finish loading
              if (timeoutRef.current) clearTimeout(timeoutRef.current);
              profileEverLoaded = true;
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
            // Firestore error (network blip, rules denial, etc.).
            // If the profile was already loaded successfully, don't wipe it —
            // a transient error should not log the user out of an active
            // session. Only clear state on the initial load failure.
            if (!profileEverLoaded) {
              setProfile(null);
              setLoading(false);
            }
          });
      } else {
        setUser(null);
        setProfile(null);
        SettingsService.dispose();
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      // Clean up the profile listener when the AuthProvider unmounts
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const login = async (email, password) => {
    await auth().signInWithEmailAndPassword(email, password);
  };

  const register = async ({ name, email, password, employeeId, phone, jobTitle, department, isAdmin, adminCode }) => {
    if (isAdmin) {
      const configDoc = await firestore().collection('config').doc('adminCode').get();
      // SECURITY: No hardcoded fallback. Admin registration MUST have config in Firestore.
      if (!configDoc.exists) {
        throw new Error('Admin registration not configured. Contact system administrator.');
      }
      const validCode = configDoc.data().value;
      if (adminCode !== validCode) {
        throw new Error('Invalid admin registration code.');
      }
    }

    const { user: newUser } = await auth().createUserWithEmailAndPassword(email, password);
    // Note: updateProfile({ displayName }) is intentionally skipped — the app reads
    // name exclusively from the Firestore users/{uid} document, never from Auth metadata.

    // Generate sequential AMB-001 / AMB-002 … employee ID for non-admin users.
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
        resolvedEmployeeId = `AMB-${String(next).padStart(3, '0')}`;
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

  const resetPassword = async (email) => {
    await auth().sendPasswordResetEmail(email.trim().toLowerCase());
  };

  // Creates a new user account without signing out the current admin.
  // Uses the Firebase Auth REST API so the client session is unaffected.
  // NOTE: For production, consider using Cloud Functions on backend to avoid API key exposure.
  const adminCreateUser = async ({ name, email, password, employeeId, phone, jobTitle, department, role, workSchedule }) => {
    // SECURITY: API key should be stored in environment variables or Cloud Function backend.
    // For development, this key is restricted to Sign Up only in Firebase console.
    const API_KEY = auth().app.options.apiKey || 
                    (Platform.OS === 'ios' 
                      ? 'AIzaSyDc7XUJu92rmpK6wr9ONoSd4ihtCJXL9E8' 
                      : 'AIzaSyBjXq4PxsaNrRskfsKHBmwlbwnnyUSqSDU');
    if (!API_KEY) {
      throw new Error('Missing Firebase API Key.');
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
    if (!resolvedEmployeeId && role === ROLES.EMPLOYEE) {
      const counterRef = firestore().collection('config').doc('employeeCounter');
      await firestore().runTransaction(async (tx) => {
        const counterDoc = await tx.get(counterRef);
        const current = counterDoc.exists ? (counterDoc.data().count ?? 0) : 0;
        const next = current + 1;
        tx.set(counterRef, { count: next }, { merge: true });
        resolvedEmployeeId = `AMB-${String(next).padStart(3, '0')}`;
      });
    }

    await firestore().collection(COLLECTIONS.USERS).doc(uid).set({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      employeeId: resolvedEmployeeId || uid.slice(0, 8).toUpperCase(),
      phone: phone?.trim() || null,
      jobTitle: jobTitle?.trim() || null,
      department: department?.trim() || null,
      fcmToken: null,
      // Persist the work schedule chosen during registration.
      // For admins this is always { useCustomSchedule: false } (they don't
      // have attendance records). For employees the admin may have set a
      // custom schedule at registration time; fall back to global otherwise.
      workSchedule: workSchedule ?? { useCustomSchedule: false },
      createdAt: firestore.FieldValue.serverTimestamp(),
    });

    // ── Synchronize with AmbritsMain (Web project) ──
    const WEB_API_KEY = 'AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8';
    const WEB_PROJECT_ID = 'ambrits-training-hub';
    
    let webUid = null;
    try {
      // 1. Create user in Web Auth
      const webSignUpRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${WEB_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password, returnSecureToken: false }),
        }
      );
      const webSignUpData = await webSignUpRes.json();
      if (webSignUpRes.ok) {
        webUid = webSignUpData.localId;
        console.log(`[Sync] Web Auth user created: ${email} -> ${webUid}`);
      } else {
        console.warn('[Sync] Web Auth signup warning:', webSignUpData.error?.message);
      }
    } catch (err) {
      console.warn('[Sync] Web Auth creation failed:', err.message);
    }

    if (webUid) {
      try {
        // 2. Sign in as the new user to get their ID token for writing to Firestore
        const webSignInRes = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${WEB_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim().toLowerCase(), password, returnSecureToken: true }),
          }
        );
        const webSignInData = await webSignInRes.json();
        if (webSignInRes.ok) {
          const webIdToken = webSignInData.idToken;
          
          // 3. Write profile to Web Firestore using Web ID token
          const webDocUrl = `https://firestore.googleapis.com/v1/projects/${WEB_PROJECT_ID}/databases/(default)/documents/users/${webUid}`;
          const writeRes = await fetch(webDocUrl, {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${webIdToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              fields: {
                name: { stringValue: name.trim() },
                email: { stringValue: email.trim().toLowerCase() },
                phone: { stringValue: phone?.trim() || "" },
                role: { stringValue: role }, // e.g. counselor, trainer, marketer, admin
                employeeId: { stringValue: resolvedEmployeeId || webUid.slice(0, 8).toUpperCase() },
                password: { stringValue: password },
                isActive: { booleanValue: true },
                createdAt: { timestampValue: new Date().toISOString() }
              }
            })
          });
          if (writeRes.ok) {
            console.log(`[Sync] Web Firestore doc created successfully for ${email}`);
          } else {
            const writeErr = await writeRes.json();
            console.warn('[Sync] Web Firestore write failed:', JSON.stringify(writeErr));
          }
        }
      } catch (err) {
        console.warn('[Sync] Web Firestore sync failed:', err.message);
      }
    }
  };

  const logout = async () => {
    await auth().signOut();
  };

  const isAdmin = profile?.role === ROLES.ADMIN;

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, login, register, resetPassword, adminCreateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
