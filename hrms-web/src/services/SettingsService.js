import { doc, onSnapshot } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { isDynamicHoliday, getDynamicHolidayDetails } from '../modules/hrms/services/HrmsHolidayService';

export const DEFAULT_STAFF_SCHEDULES = {
  // AL Hannan (Hikvision 3) - 10:00 AM – 10:00 PM (10:00 - 22:00)
  '3': {
    useCustomSchedule: true,
    startHour: 10,
    startMinute: 0,
    endHour: 22,
    endMinute: 0,
    lateGraceMinutes: 15,
    minWorkHours: 8,
    salaryDay: 19,
    shiftName: '10:00 AM – 10:00 PM',
    weeklySchedule: {
      monday:    { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, isOff: false },
      tuesday:   { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, isOff: false },
      wednesday: { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, isOff: false },
      thursday:  { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, isOff: false },
      friday:    { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, isOff: false },
      saturday:  { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, isOff: false },
      sunday:    { isOff: true },
    }
  },
  // Habiba (Hikvision 2) - 08:00 AM – 05:00 PM (Sat 10:00 AM – 06:00 PM)
  '2': {
    useCustomSchedule: true,
    startHour: 8,
    startMinute: 0,
    endHour: 17,
    endMinute: 0,
    lateGraceMinutes: 10,
    minWorkHours: 8,
    salaryDay: 10,
    shiftName: '08:00 AM – 05:00 PM (Sat 10-6)',
    weeklySchedule: {
      monday:    { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, isOff: false },
      tuesday:   { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, isOff: false },
      wednesday: { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, isOff: false },
      thursday:  { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, isOff: false },
      friday:    { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, isOff: false },
      saturday:  { startHour: 10, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      sunday:    { isOff: true },
    }
  },
  // Safa Mahveen (Hikvision 4) - 08:30 AM – 06:30 PM (Sat 10:00 AM – 04:00 PM)
  '4': {
    useCustomSchedule: true,
    startHour: 8,
    startMinute: 30,
    endHour: 18,
    endMinute: 30,
    lateGraceMinutes: 15,
    minWorkHours: 8,
    salaryDay: 10,
    shiftName: '08:30 AM – 06:30 PM (Sat 10-4)',
    weeklySchedule: {
      monday:    { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false },
      tuesday:   { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false },
      wednesday: { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false },
      thursday:  { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false },
      friday:    { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false },
      saturday:  { startHour: 10, startMinute: 0, endHour: 16, endMinute: 0, isOff: false },
      sunday:    { isOff: true },
    }
  },
  // SYID (Hikvision 5) - 07:00 AM – 05:30 PM (Sat & Sun Off)
  '5': {
    useCustomSchedule: true,
    startHour: 7,
    startMinute: 0,
    endHour: 17,
    endMinute: 30,
    lateGraceMinutes: 15,
    minWorkHours: 8,
    salaryDay: 15,
    shiftName: '07:00 AM – 05:30 PM (Sat-Sun Off)',
    weeklySchedule: {
      monday:    { startHour: 7, startMinute: 0, endHour: 17, endMinute: 30, isOff: false },
      tuesday:   { startHour: 7, startMinute: 0, endHour: 17, endMinute: 30, isOff: false },
      wednesday: { startHour: 7, startMinute: 0, endHour: 17, endMinute: 30, isOff: false },
      thursday:  { startHour: 7, startMinute: 0, endHour: 17, endMinute: 30, isOff: false },
      friday:    { startHour: 7, startMinute: 0, endHour: 17, endMinute: 30, isOff: false },
      saturday:  { isOff: true },
      sunday:    { isOff: true },
    }
  },
  // Sabita (Hikvision 6) - 11:00 AM – 06:00 PM (11:00 - 18:00)
  '6': {
    useCustomSchedule: true,
    startHour: 11,
    startMinute: 0,
    endHour: 18,
    endMinute: 0,
    lateGraceMinutes: 15,
    minWorkHours: 8,
    salaryDay: 6,
    coverLateTime: true,
    shiftName: '11:00 AM – 06:00 PM',
    weeklySchedule: {
      monday:    { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      tuesday:   { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      wednesday: { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      thursday:  { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      friday:    { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      saturday:  { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, isOff: false },
      sunday:    { isOff: true },
    }
  }
};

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

  _resolveKnownStaffSchedule(userProfile) {
    if (!userProfile) return null;
    const hik = String(userProfile.hikvisionId || '');
    const empId = String(userProfile.employeeId || userProfile.rawEmployeeId || '').toUpperCase().trim();
    const email = String(userProfile.email || userProfile.aimsEmail || '').toLowerCase().trim();
    const name = String(userProfile.name || userProfile.displayName || '').toLowerCase().trim();

    if (hik === '3' || empId === 'AMB-01' || empId === 'AMB-002' || email.includes('alhannan') || name.includes('hannan')) {
      return DEFAULT_STAFF_SCHEDULES['3'];
    }
    if (hik === '2' || empId === 'AMB-001' || email.includes('habiba') || name.includes('habiba')) {
      return DEFAULT_STAFF_SCHEDULES['2'];
    }
    if (hik === '4' || empId === 'AMB-003' || email.includes('safa') || name.includes('safa')) {
      return DEFAULT_STAFF_SCHEDULES['4'];
    }
    if (hik === '5' || empId === 'AMB-004' || email.includes('syid') || name.includes('syid') || name.includes('syed')) {
      return DEFAULT_STAFF_SCHEDULES['5'];
    }
    if (hik === '6' || empId === 'AMB-005' || email.includes('sabita') || name.includes('sabita')) {
      return DEFAULT_STAFF_SCHEDULES['6'];
    }
    return null;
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

    let ws = userProfile?.workSchedule;
    if (!ws || !ws.useCustomSchedule) {
      const known = this._resolveKnownStaffSchedule(userProfile);
      if (known) {
        ws = known;
      }
    }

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

  formatShiftDisplay(userProfile, targetDate = new Date()) {
    const d = targetDate instanceof Date ? targetDate : new Date(targetDate);
    const conf = this.getSettingsForUser(userProfile, d);
    if (conf.isOff) {
      return conf.isHoliday ? (conf.holidayName || 'Holiday') : 'Off / Weekend';
    }
    const pad = (n) => String(n).padStart(2, '0');
    const to12h = (h, m) => {
      const p = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${pad(h12)}:${pad(m)} ${p}`;
    };
    return `${to12h(conf.startHour ?? 9, conf.startMinute ?? 0)} – ${to12h(conf.endHour ?? 18, conf.endMinute ?? 0)}`;
  }

  getShiftSummary(userProfile) {
    if (!userProfile) return '09:00 AM – 06:00 PM';
    let ws = userProfile.workSchedule;
    if (!ws || !ws.useCustomSchedule) {
      const known = this._resolveKnownStaffSchedule(userProfile);
      if (known) ws = known;
    }
    if (!ws || !ws.useCustomSchedule) return '09:00 AM – 06:00 PM';
    if (ws.shiftName) return ws.shiftName;

    const pad = (n) => String(n).padStart(2, '0');
    const to12h = (h, m) => {
      const p = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${pad(h12)}:${pad(m)} ${p}`;
    };

    // If weeklySchedule is present, extract weekday and saturday timings
    const sched = ws.weeklySchedule;
    if (sched) {
      const mon = sched.monday || sched.tuesday || sched.wednesday;
      const sat = sched.saturday;
      if (mon && !mon.isOff && mon.startHour != null && mon.endHour != null) {
        const weekdayStr = `${to12h(mon.startHour, mon.startMinute ?? 0)} – ${to12h(mon.endHour, mon.endMinute ?? 0)}`;
        if (sat && !sat.isOff && sat.startHour != null && (sat.startHour !== mon.startHour || sat.endHour !== mon.endHour)) {
          return `${weekdayStr} (Sat ${to12h(sat.startHour, sat.startMinute ?? 0)} – ${to12h(sat.endHour, sat.endMinute ?? 0)})`;
        }
        return weekdayStr;
      }
    }

    const start = to12h(ws.startHour ?? 9, ws.startMinute ?? 0);
    const end = to12h(ws.endHour ?? 18, ws.endMinute ?? 0);
    return `${start} – ${end}`;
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
