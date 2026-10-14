import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, firestore, functions } from '../config/firebase';
import { COLLECTIONS, ROLES } from '../utils/constants';
import SettingsService from '../services/SettingsService';

const AuthContext = createContext(null);
const PROFILE_CACHE_KEY = '@ambrits_user_profile';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const timeoutRef = useRef(null);
  const profileUnsubRef = useRef(null);

  // 1. Instantly hydrate cached profile from local storage (0ms startup)
  useEffect(() => {
    AsyncStorage.getItem(PROFILE_CACHE_KEY).then(cached => {
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.id) {
            setProfile(parsed);
            setLoading(false);
          }
        } catch (_) {}
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribeAuth = auth().onAuthStateChanged((firebaseUser) => {
      // Clear any pending timeout from a previous auth state
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }

      if (firebaseUser) {
        setUser(firebaseUser);
        SettingsService.init();

        let profileEverLoaded = false;

        timeoutRef.current = setTimeout(() => {
          timeoutRef.current = null;
          if (!profileEverLoaded) {
            setLoading(false);
          }
        }, 8000);

        profileUnsubRef.current = firestore()
          .collection(COLLECTIONS.USERS)
          .doc(firebaseUser.uid)
          .onSnapshot((doc) => {
            if (doc.exists) {
              if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
              }
              profileEverLoaded = true;
              const profData = { id: doc.id, ...doc.data() };
              setProfile(profData);
              setLoading(false);
              AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profData)).catch(() => {});
            }
          }, (_err) => {
            if (!profileEverLoaded) {
              if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
              }
              setLoading(false);
            }
          });
      } else {
        setUser(null);
        setProfile(null);
        SettingsService.dispose();
        setLoading(false);
        AsyncStorage.removeItem(PROFILE_CACHE_KEY).catch(() => {});
      }
    });

    return () => {
      unsubscribeAuth();
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const resolveIdentifierToEmail = async (identifier) => {
    const raw = String(identifier || '').trim();
    if (!raw) return '';
    if (raw.includes('@')) return raw.toLowerCase();

    try {
      const usersSnap = await firestore().collection(COLLECTIONS.USERS).get();
      const normInput = raw.toLowerCase().replace(/[^a-z0-9]/g, '');

      let matchedEmail = null;
      usersSnap.docs.forEach(doc => {
        if (matchedEmail) return;
        const d = doc.data() || {};
        const empId = String(d.employeeId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const hikId = String(d.hikvisionId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const name = String(d.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const email = String(d.email || '').toLowerCase();

        if (empId === normInput || hikId === normInput || name === normInput || (normInput.length >= 3 && name.includes(normInput))) {
          if (email) matchedEmail = email;
        }
      });

      if (matchedEmail) return matchedEmail;
    } catch (e) {
      console.warn('Could not resolve login identifier via Firestore query:', e);
    }

    return raw.toLowerCase();
  };

  const login = async (identifier, password) => {
    const emailToUse = await resolveIdentifierToEmail(identifier);
    await auth().signInWithEmailAndPassword(emailToUse, password);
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

  const resetPassword = async (rawInput) => {
    if (!rawInput || !rawInput.trim()) {
      throw new Error('Please enter your email address or Employee ID.');
    }
    const input = rawInput.trim();

    // Step 1: Server-side validation — rejects dummy @ambrits.local emails
    try {
      const result = await functions().httpsCallable('requestPasswordReset')({ identifier: input });
      const validatedEmail = result.data?.email;
      if (validatedEmail) {
        // Step 2: Send actual reset email via client SDK (Firebase dispatches the email)
        await auth().sendPasswordResetEmail(validatedEmail);
        return validatedEmail;
      }
    } catch (e) {
      // Surface server error message (e.g. "contact admin" for dummy emails)
      const msg = e.message || '';
      if (msg.includes('system-generated') || msg.includes('contact') || msg.includes('Admin')) {
        throw new Error(msg);
      }
      // If server call fails (network etc), fall back to client-side flow
      console.warn('[resetPassword] Server validation failed, falling back to client:', msg);
    }

    // Fallback: resolve email locally and try client-side reset
    let targetEmail = input.toLowerCase();
    if (!input.includes('@')) {
      const snap = await firestore()
        .collection(COLLECTIONS.USERS)
        .where('employeeId', '==', input)
        .limit(1)
        .get();
      if (!snap.empty && snap.docs[0].data().email) {
        targetEmail = snap.docs[0].data().email.trim().toLowerCase();
      } else {
        throw new Error(`No registered email found for Employee ID "${input}". Please enter your full email address.`);
      }
    }

    // Block dummy emails on client side too
    if (targetEmail.endsWith('@ambrits.local')) {
      throw new Error('Your account uses a system-generated email. Please contact your Admin to reset your password.');
    }

    await auth().sendPasswordResetEmail(targetEmail);
    return targetEmail;
  };

  // Creates a new user account without signing out the current admin.
  // Uses the Firebase Auth REST API so the client session is unaffected.
  // NOTE: For production, consider using Cloud Functions on backend to avoid API key exposure.
  const adminCreateUser = async ({ name, email, password, employeeId, phone, jobTitle, department, role, workSchedule, allowWFH }) => {
    // SECURITY: API key should be stored in environment variables or Cloud Function backend.
    // For development, this key is restricted to Sign Up only in Firebase console.
    const API_KEY = auth().app.options.apiKey || 
                    (Platform.OS === 'ios' 
                      ? process.env.EXPO_PUBLIC_FIREBASE_API_KEY_IOS 
                      : process.env.EXPO_PUBLIC_FIREBASE_API_KEY_ANDROID);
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
    if (!resolvedEmployeeId && role !== ROLES.ADMIN) {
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
      allowWFH: allowWFH ?? false,
      // Persist the work schedule chosen during registration.
      // For admins this is always { useCustomSchedule: false } (they don't
      // have attendance records). For employees the admin may have set a
      // custom schedule at registration time; fall back to global otherwise.
      workSchedule: workSchedule ?? { useCustomSchedule: false },
      createdAt: firestore.FieldValue.serverTimestamp(),
    });

    const WEB_API_KEY = process.env.EXPO_PUBLIC_WEB_API_KEY;
    if (!WEB_API_KEY) {
      throw new Error('Missing EXPO_PUBLIC_WEB_API_KEY environment variable.');
    }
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
