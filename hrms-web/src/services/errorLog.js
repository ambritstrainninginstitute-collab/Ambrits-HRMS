// Browser errors, kept in Firestore for the super admin (Settings). Rules: firestore.rules, clientErrors.
// Nothing here may ever break the app or raise a new error: every path ends inside a catch.
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, firestore } from '../config/firebase';

const MAX_PER_PAGE = 5;
const seen = new Set();

// Joined-up names count too (newPassword, id_token, baseSalary). cleanSecrets drops long runs first, which keeps \w* here short.
const SENSITIVE = /\b(\w*(?:pass(?:word|wd|code)?|pwd|otp|token|secret|api[-_]?key|authorization|salary|ctc|basic|net|gross|amount|bank|account|ifsc|pan|aadhaar|value)\w*)["']?\s*[:=]\s*("[^"]*"|'[^']*'|[^\s,;&})]+)/gi;
const cleanSecrets = (s) => s
  .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]*/g, '[removed]')
  .replace(/[A-Za-z0-9+/_-]{32,}/g, '[removed]')
  .replace(SENSITIVE, '$1=[removed]');
// Figures and addresses only in the message: a stack's line numbers are figures too, and frames hold no user data.
const cleanMessage = (s) => cleanSecrets(s)
  .replace(/"[\s\S]*"/, '"[removed]"') // double quotes hold what the code was handed: JSON.parse repeats its input, a form value included
  .replace(/\S+@\S+\.\S+/g, '[email]')
  .replace(/(₹|rs\.?\s*)?\d[\d,.]{3,}/gi, '#')
  .slice(0, 500);
// Frames only: the first lines of a stack repeat the message.
const cleanStack = (stack) => cleanSecrets(String(stack || '').split('\n')
  .filter((line) => /^\s*at\s|@.*:\d+:\d+$/.test(line))
  .map((line) => line.replace(/\?[^:)\s]*/g, ''))
  .join('\n'))
  .slice(0, 2000);

const roleNow = () => {
  try { return String(JSON.parse(sessionStorage.getItem('ambrits_profile_cache'))?.role || '').slice(0, 30); } catch { return ''; }
};

export function logClientError(error, source) {
  try {
    const user = auth.currentUser;
    if (!user || seen.size >= MAX_PER_PAGE) return;
    // A rejection can carry any object, a form included, so only real text is ever read from it.
    const raw = typeof error === 'string' ? error : typeof error?.message === 'string' ? error.message : 'Non-error rejection';
    const message = cleanMessage(raw);
    const key = `${source}|${message}`;
    if (seen.has(key)) return;
    seen.add(key);
    addDoc(collection(firestore, 'clientErrors'), {
      message,
      stack: cleanStack(error?.stack),
      route: cleanSecrets(window.location.pathname).slice(0, 200),
      source,
      uid: user.uid,
      role: roleNow(),
      at: serverTimestamp(),
    }).catch(() => {});
  } catch { /* logging must never break the app */ }
}

export function installErrorLog() {
  window.addEventListener('error', (e) => logClientError(e.error || e.message, 'window'));
  window.addEventListener('unhandledrejection', (e) => logClientError(e.reason, 'promise'));
}
