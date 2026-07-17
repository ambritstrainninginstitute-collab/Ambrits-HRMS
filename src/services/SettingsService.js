/**
 * SettingsService — real-time singleton for office configuration.
 *
 * Loads /config/officeSettings from Firestore once on init() and keeps it
 * up-to-date via a real-time snapshot listener. All app logic should call
 * SettingsService.getSettings() instead of reading constants directly, so
 * that admin changes in AdminSettingsScreen take effect immediately.
 */

import { firestore } from '../config/firebase';

const DEFAULTS = {
  startHour:       9,
  startMinute:     0,
  endHour:         18,
  endMinute:       0,
  lateGraceMinutes: 15,
  minWorkHours:    8,
  maxBreakTimeMinutes: 60,
};

class SettingsService {
  constructor() {
    this._settings   = { ...DEFAULTS };
    this._unsubscribe = null;
  }

  /**
   * Start a real-time listener on /config/officeSettings.
   * Call once from App.js on startup.
   */
  init() {
    if (this._unsubscribe) return; // already listening
    this._unsubscribe = firestore()
      .collection('config')
      .doc('officeSettings')
      .onSnapshot(
        (doc) => {
          if (doc.exists) {
            this._settings = { ...DEFAULTS, ...doc.data() };
          }
        },
        (err) => {
          console.warn('[SettingsService] snapshot error:', err);
        },
      );
  }

  /** Stop the listener (e.g. on logout / app teardown) */
  dispose() {
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
    this._settings = { ...DEFAULTS };
  }

  /** Returns the current cached global settings, falling back to defaults */
  getSettings() {
    return this._settings;
  }

  /**
   * Returns the effective settings for a specific user.
   *
   * If the user's Firestore profile contains a `workSchedule` object with
   * `useCustomSchedule: true`, those values override the global settings.
   * Any field not specified in the user's schedule falls back to the global
   * setting, which in turn falls back to DEFAULTS.
   *
   * @param {object|null} userProfile  The user's Firestore profile object
   *                                   (or null to return global settings).
   */
  getSettingsForUser(userProfile) {
    const ws = userProfile?.workSchedule;
    if (ws?.useCustomSchedule) {
      return { ...this._settings, ...ws };
    }
    return this._settings;
  }
}

export default new SettingsService();
