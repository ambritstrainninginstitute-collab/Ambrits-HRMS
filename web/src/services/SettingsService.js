import { doc, onSnapshot } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { isDynamicHoliday, getDynamicHolidayDetails } from '../modules/hrms/services/HrmsHolidayService';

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
    this.init(); // Auto-initialize on web load
  }

  init() {
    if (this._unsubscribe) return;
    this._unsubscribe = onSnapshot(
      doc(firestore, 'config', 'officeSettings'),
      (docSnap) => {
        if (docSnap.exists()) {
          this._settings = { ...DEFAULTS, ...docSnap.data() };
        }
      },
      (err) => {
        console.warn('Could not listen to officeSettings:', err.message);
      }
    );
  }

  dispose() {
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
    this._settings = { ...DEFAULTS };
  }

  get settings() {
    return this._settings;
  }

  getSettingsForUser(userProfile, targetDate = new Date()) {
    const d = targetDate instanceof Date ? targetDate : new Date(targetDate);
    const holidayInfo = getDynamicHolidayDetails(d);
    if (holidayInfo) {
      return {
        ...this._settings,
        isOff: true,
        isHoliday: true,
        holidayName: holidayInfo.name,
      };
    }

    const ws = userProfile?.workSchedule;
    if (!ws || !ws.useCustomSchedule) {
      const isWeekend = d.getDay() === 0;
      return {
        ...this._settings,
        isOff: isWeekend,
      };
    }
    
    // Resolve active schedule based on targetDate and effectiveFrom
    let activeSchedule = ws;
    if (ws.effectiveFrom) {
      const effDate = new Date(ws.effectiveFrom);
      if (d < effDate && Array.isArray(ws.scheduleHistory) && ws.scheduleHistory.length > 0) {
        const hist = ws.scheduleHistory.find(h => {
          const from = h.effectiveFrom ? new Date(h.effectiveFrom) : new Date(0);
          const until = h.effectiveUntil ? new Date(h.effectiveUntil) : effDate;
          return d >= from && d < until;
        });
        if (hist) {
          activeSchedule = hist;
        } else {
          // Date is before any custom schedule took effect — use office defaults
          return {
            ...this._settings,
            isOff: d.getDay() === 0,
          };
        }
      }
    }

    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[d.getDay()];
    const dayConfig = activeSchedule.weeklySchedule?.[dayName];
    const coverLate = Boolean(userProfile?.coverLateTime ?? activeSchedule.coverLateTime ?? this._settings.coverLateTime ?? false);

    if (dayConfig && !dayConfig.isOff) {
      return {
        ...this._settings,
        ...activeSchedule,
        startHour: dayConfig.startHour !== undefined ? Number(dayConfig.startHour) : (activeSchedule.startHour !== undefined ? Number(activeSchedule.startHour) : this._settings.startHour),
        startMinute: dayConfig.startMinute !== undefined ? Number(dayConfig.startMinute) : (activeSchedule.startMinute !== undefined ? Number(activeSchedule.startMinute) : this._settings.startMinute),
        endHour: dayConfig.endHour !== undefined ? Number(dayConfig.endHour) : (activeSchedule.endHour !== undefined ? Number(activeSchedule.endHour) : this._settings.endHour),
        endMinute: dayConfig.endMinute !== undefined ? Number(dayConfig.endMinute) : (activeSchedule.endMinute !== undefined ? Number(activeSchedule.endMinute) : this._settings.endMinute),
        lateGraceMinutes: activeSchedule.lateGraceMinutes !== undefined ? Number(activeSchedule.lateGraceMinutes) : this._settings.lateGraceMinutes,
        coverLateTime: coverLate,
        isOff: false,
      };
    }

    if (dayConfig && dayConfig.isOff) {
      return {
        ...this._settings,
        ...activeSchedule,
        coverLateTime: coverLate,
        isOff: true,
      };
    }

    return {
      ...this._settings,
      ...activeSchedule,
      startHour: activeSchedule.startHour !== undefined ? Number(activeSchedule.startHour) : this._settings.startHour,
      startMinute: activeSchedule.startMinute !== undefined ? Number(activeSchedule.startMinute) : this._settings.startMinute,
      endHour: activeSchedule.endHour !== undefined ? Number(activeSchedule.endHour) : this._settings.endHour,
      endMinute: activeSchedule.endMinute !== undefined ? Number(activeSchedule.endMinute) : this._settings.endMinute,
      coverLateTime: coverLate,
      isOff: d.getDay() === 0,
    };
  }

  /**
   * Calculate required shift end time considering late arrival coverage if enabled.
   */
  calculateCoveredEndTime(checkInTime, userProfile, targetDate = new Date()) {
    const config = this.getSettingsForUser(userProfile, targetDate);
    const startHour = config.startHour ?? 9;
    const startMinute = config.startMinute ?? 0;
    const endHour = config.endHour ?? 18;
    const endMinute = config.endMinute ?? 0;
    const coverLate = Boolean(config.coverLateTime);

    const pad = (n) => String(n).padStart(2, '0');
    const to12h = (h, m) => {
      const p = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${pad(h12)}:${pad(m)} ${p}`;
    };

    const origEndStr = to12h(endHour, endMinute);

    if (!checkInTime) {
      return {
        requiresCoverage: false,
        lateMinutes: 0,
        originalEndFormatted: origEndStr,
        requiredEndFormatted: origEndStr,
        requiredEndHour: endHour,
        requiredEndMinute: endMinute,
      };
    }

    const inD = checkInTime?.toDate ? checkInTime.toDate() : new Date(checkInTime);
    if (isNaN(inD.getTime())) {
      return {
        requiresCoverage: false,
        lateMinutes: 0,
        originalEndFormatted: origEndStr,
        requiredEndFormatted: origEndStr,
        requiredEndHour: endHour,
        requiredEndMinute: endMinute,
      };
    }

    const checkInMins = inD.getHours() * 60 + inD.getMinutes();
    const shiftStartMins = startHour * 60 + startMinute;
    const lateMins = checkInMins - shiftStartMins;

    if (!coverLate || lateMins <= 0) {
      return {
        requiresCoverage: false,
        lateMinutes: Math.max(0, lateMins),
        originalEndFormatted: origEndStr,
        requiredEndFormatted: origEndStr,
        requiredEndHour: endHour,
        requiredEndMinute: endMinute,
      };
    }

    const baseEndMins = endHour * 60 + endMinute;
    const coveredEndMins = baseEndMins + lateMins;
    const reqEndHour = Math.floor(coveredEndMins / 60) % 24;
    const reqEndMinute = coveredEndMins % 60;

    return {
      requiresCoverage: true,
      lateMinutes: lateMins,
      originalEndFormatted: origEndStr,
      requiredEndFormatted: to12h(reqEndHour, reqEndMinute),
      requiredEndHour: reqEndHour,
      requiredEndMinute: reqEndMinute,
    };
  }

  isEmployeeWorkingOnDate(userProfile, targetDate = new Date()) {
    const d = targetDate instanceof Date ? targetDate : new Date(targetDate);
    const settings = this.getSettingsForUser(userProfile, d);
    return !settings.isOff;
  }

  isHoliday(targetDate = new Date()) {
    return isDynamicHoliday(targetDate);
  }

  getHolidayDetails(targetDate = new Date()) {
    return getDynamicHolidayDetails(targetDate);
  }
}

export default new SettingsService();
