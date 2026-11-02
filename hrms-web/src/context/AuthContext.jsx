import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, getDoc, onSnapshot, collection, query, where, orderBy, limit, getDocs, serverTimestamp, runTransaction } from 'firebase/firestore';
import { auth, firestore } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import NotificationService from '../services/NotificationService';
import { clearPayDays } from '../services/payDayStore';
import { toast } from '../components/Toast';

// ── Stay signed in ──
// Firebase keeps the session on the device across reloads and app restarts. The old rule signed everyone out after
// 30 idle minutes, so a phone user who switched apps and came back was asked to log in again every time. Now we only
// sign out after a long stretch of no use at all. It is timestamp based (not a timer), so it also works when the
// phone suspends the page.
const INACTIVITY_LIMIT_MS = 30 * 24 * 60 * 60 * 1000; // 30 days without opening the app
const LAST_ACTIVE_KEY = 'ambrits_last_active';
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'scroll'];
// How long to wait for Firebase to restore a saved session before showing the login page. A slow phone network can
// take several seconds; showing login after 2s made people think they had been logged out.
const AUTH_RESTORE_WAIT_MS = 12000;

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(() => {
    try {
      const cached = sessionStorage.getItem('ambrits_profile_cache');
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  const profileUnsubRef = useRef(null);
  const timeoutRef      = useRef(null);

  useEffect(() => {
    timeoutRef.current = setTimeout(() => {
      setLoading(false);
    }, AUTH_RESTORE_WAIT_MS);

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      clearTimeout(timeoutRef.current);
      if (timeoutRef.current)      clearTimeout(timeoutRef.current);
      if (profileUnsubRef.current) { profileUnsubRef.current(); profileUnsubRef.current = null; }

      if (firebaseUser) {
        // Not opened for 30+ days: ask to sign in again (the sign-out fires this callback again with no user).
        let lastActive = 0;
        try { lastActive = Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0; } catch {}
        if (lastActive && Date.now() - lastActive > INACTIVITY_LIMIT_MS) {
          try { localStorage.removeItem(LAST_ACTIVE_KEY); } catch {}
          signOut(auth).catch(() => {});
          return;
        }
        setUser(firebaseUser);
        const emailLower = (firebaseUser.email || '').toLowerCase().trim();
        const docRef = doc(firestore, COLLECTIONS.USERS, firebaseUser.uid);

        profileUnsubRef.current = onSnapshot(
          docRef,
          async (snap) => {
            if (snap.exists()) {
              const profData = { id: snap.id, email: snap.data().email || emailLower, ...snap.data() };
              setProfile(profData);
              try { sessionStorage.setItem('ambrits_profile_cache', JSON.stringify(profData)); } catch {}
              setLoading(false);
            } else {
              try {
                // Search for existing employee record by email
                let matchedDoc = null;
                const qSnap = await getDocs(query(collection(firestore, COLLECTIONS.USERS), where('email', '==', emailLower)));
                if (!qSnap.empty) {
                  matchedDoc = qSnap.docs[0];
                } else {
                  // Fallback 1: Scan all users to match by name or legacy ID
                  const allUsersSnap = await getDocs(collection(firestore, COLLECTIONS.USERS));
                  const emailPrefix = emailLower.split('@')[0].toLowerCase();
                  allUsersSnap.forEach(d => {
                    const uData = d.data();
                    const uEmail = (uData.email || '').toLowerCase();
                    const uName = (uData.name || '').toLowerCase();
                    if (uEmail === emailLower || (emailPrefix.length > 2 && uName.includes(emailPrefix))) {
                      matchedDoc = d;
                    }
                  });
                }

                if (matchedDoc) {
                  const existingData = matchedDoc.data();
                  const profData = { id: firebaseUser.uid, ...existingData, email: emailLower, authUid: firebaseUser.uid };
                  setProfile(profData);
                  try { sessionStorage.setItem('ambrits_profile_cache', JSON.stringify(profData)); } catch {}
                  // Bind profile to firebaseUser.uid in Firestore permanently
                  await setDoc(docRef, { ...existingData, email: emailLower, authUid: firebaseUser.uid }, { merge: true });
                } else {
                  // Retry once — a transient cache/network miss looks identical to a
                  // genuinely unrecognized user on the first read. Only sign out if
                  // the doc is still missing after a short delay confirms it.
                  await new Promise((r) => setTimeout(r, 1500));
                  const retrySnap = await getDoc(docRef);
                  if (retrySnap.exists()) {
                    const profData = { id: retrySnap.id, email: retrySnap.data().email || emailLower, ...retrySnap.data() };
                    setProfile(profData);
                    try { sessionStorage.setItem('ambrits_profile_cache', JSON.stringify(profData)); } catch {}
                  } else {
                    // DO NOT CREATE A NEW PROFILE. Sign out unrecognized user to prevent duplicate ID creation.
                    console.warn('Unrecognized user login attempt:', emailLower);
                    setProfile(null);
                    auth.signOut();
                  }
                }
              } catch (err) {
                console.warn('Profile lookup error:', err);
              } finally {
                setLoading(false);
              }
            }
          },
          (err) => {
            console.error('Profile snapshot error:', err);
            if (err?.code !== 'permission-denied') { setLoading(false); return; }
            // The rules refuse your own record only when it is gone (login deleted, or a bare sign-up), and this listener is now dead.
            // Asked once more, because a token race right after sign-in reads the same.
            setTimeout(async () => {
              if (auth.currentUser?.uid !== firebaseUser.uid) return;
              try {
                const again = await getDoc(docRef);
                if (again.exists()) setProfile({ id: again.id, email: again.data().email || emailLower, ...again.data() });
              } catch (e) {
                if (e?.code === 'permission-denied') {
                  toast.error('Login not active', 'This login has no staff record any more. Please ask HR.');
                  signOut(auth).catch(() => {});
                }
              }
              setLoading(false);
            }, 1500);
          },
        );
      } else {
        setUser(null);
        setProfile(null);
        // Also when the session ended in another tab, with no logout() here: the next login in this tab must not start from this one's staff list.
        try { Object.keys(sessionStorage).filter((k) => k.startsWith('ambrits_')).forEach((k) => sessionStorage.removeItem(k)); } catch {}
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (profileUnsubRef.current) profileUnsubRef.current();
      if (timeoutRef.current)      clearTimeout(timeoutRef.current);
    };
  }, []);

  // ── Remember when the app was last used (checked at the next start, see INACTIVITY_LIMIT_MS) ──
  useEffect(() => {
    if (!user) return undefined;
    let lastWrite = 0;
    const markActive = () => {
      const now = Date.now();
      if (now - lastWrite < 60000) return; // at most once a minute
      lastWrite = now;
      try { localStorage.setItem(LAST_ACTIVE_KEY, String(now)); } catch {}
    };
    markActive();
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));
    document.addEventListener('visibilitychange', markActive);
    return () => {
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, markActive));
      document.removeEventListener('visibilitychange', markActive);
    };
  }, [user]);

  const resolveIdentifierToEmail = async (identifier) => {
    const raw = (identifier || '').trim().toLowerCase();
    if (!raw) return raw;
    if (raw.includes('@')) return raw;

    try {
      // Query users collection for matching employeeId, hikvisionId, or name
      const qEmp = query(collection(firestore, COLLECTIONS.USERS), where('employeeId', '==', raw.toUpperCase()));
      const snapEmp = await getDocs(qEmp);
      if (!snapEmp.empty && snapEmp.docs[0].data().email) {
        return snapEmp.docs[0].data().email.toLowerCase();
      }

      const qHik = query(collection(firestore, COLLECTIONS.USERS), where('hikvisionId', '==', raw));
      const snapHik = await getDocs(qHik);
      if (!snapHik.empty && snapHik.docs[0].data().email) {
        return snapHik.docs[0].data().email.toLowerCase();
      }

      // Check all users for matching name or id
      const allUsers = await getDocs(collection(firestore, COLLECTIONS.USERS));
      for (const d of allUsers.docs) {
        const u = d.data();
        const uName = (u.name || '').toLowerCase();
        const uEmail = (u.email || '').toLowerCase();
        const uEmpId = (u.employeeId || '').toLowerCase();
        const uHik = String(u.hikvisionId || '').toLowerCase();
        if (uName === raw || uName.includes(raw) || uEmpId === raw || uHik === raw) {
          if (uEmail) return uEmail;
        }
      }
    } catch (e) {
      console.warn('resolveIdentifierToEmail error:', e);
    }
    return raw;
  };

  const login = async (identifier, password) => {
    const resolvedEmail = await resolveIdentifierToEmail(identifier);
    return signInWithEmailAndPassword(auth, resolvedEmail, password);
  };

  const logout = async () => {
    try {
      setUser(null);
      setProfile(null);
      try { sessionStorage.clear(); } catch {}
      try { localStorage.removeItem('ambrits_profile_cache'); } catch {}
      try { localStorage.removeItem(LAST_ACTIVE_KEY); } catch {}
      clearPayDays();
      await signOut(auth);
    } catch (e) {
      console.warn('Logout error:', e);
    } finally {
      window.location.replace('/');
    }
  };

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

  // Creates a login WITHOUT signing the admin in as the new person (REST sign-up, returnSecureToken false). Returns { uid, employeeId }.
  const adminCreateUser = async ({ name, email, password, employeeId, phone, jobTitle, department, role, workSchedule, hikvisionId, allowWFH, minCounter, moduleAccess }) => {
    const API_KEY = import.meta.env.VITE_FIREBASE_API_KEY;
    if (!API_KEY) {
      throw new Error('Missing VITE_FIREBASE_API_KEY environment variable.');
    }
    // One login per fingerprint-machine number: scans are matched by hikvisionId, so a second login with it would split them.
    if (hikvisionId?.trim()) {
      const taken = await getDocs(query(collection(firestore, COLLECTIONS.USERS), where('hikvisionId', '==', hikvisionId.trim()), limit(1)));
      if (!taken.empty) throw new Error(`Biometric number ${hikvisionId.trim()} already belongs to ${taken.docs[0].data().name || 'another employee'}.`);
    }
    let response;
    try {
      response = await fetch(
        // in test mode this must hit the Auth emulator, never the real project
        `${import.meta.env.VITE_USE_EMULATOR === 'true' ? 'http://127.0.0.1:9099/identitytoolkit.googleapis.com' : 'https://identitytoolkit.googleapis.com'}/v1/accounts:signUp?key=${API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password, returnSecureToken: false }),
        }
      );
    } catch (err) {
      throw new Error('Network error: Failed to connect to authentication server.');
    }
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
        // minCounter = the highest AMB number already in use. The counter can be missing or behind, and would hand out an id
        // that belongs to someone else (AMB-001 again); this also pulls it forward so the next one is right too.
        const next = Math.max(current, Number(minCounter) || 0) + 1;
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
      ...(allowWFH ? { allowWFH: true } : {}),
      ...(Array.isArray(moduleAccess) ? { moduleAccess } : {}), // restricted_admin only: the modules this login may open
      createdAt:    serverTimestamp(),
    });
    return { uid, employeeId: resolvedEmployeeId || uid.slice(0, 8).toUpperCase() };
  };

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, login, logout, register, adminCreateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
