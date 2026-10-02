import { doc, onSnapshot } from 'firebase/firestore';
import { firestore } from '../config/firebase';

// Emergency Web Mode: HR flips it on (HRMS dashboard card or Settings) when the biometric machine is down (power cut, LAN
// outage) and employees can then check in from the browser. The HR screens write it; this is what the employee screens read.
// Top-level wins; calendarPolicy is where the Settings page used to keep its own copy.
export const isWebPunchOn = (cfg) => (cfg?.allowManualWebPunch ?? cfg?.calendarPolicy?.allowManualWebPunch) === true;

// Live, so the button appears on employees' phones the moment HR enables the mode, with no reload.
// Fails closed: if the setting cannot be read, the emergency button stays hidden.
export function subscribeWebPunch(cb) {
  return onSnapshot(
    doc(firestore, 'hrms_settings', 'config'),
    (snap) => cb(isWebPunchOn(snap.data())),
    () => cb(false),
  );
}
