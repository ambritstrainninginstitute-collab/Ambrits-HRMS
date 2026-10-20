import SettingsService from '../../../services/SettingsService';

import { isInactiveEmployee } from './hrmsAccountUtils';
const pad = (n) => String(n).padStart(2, '0');

/**
 * One Grace Period Policy row per person, from the SAME resolver the attendance logic uses
 * (SettingsService.getSettingsForUser), so the table can never disagree with who is marked Late.
 * Looks at `from` and, if that is a day off or holiday for them, the next working day (max 7 ahead).
 * Returns null when no working day is found.
 */
export function gracePolicyRow(emp, from = new Date()) {
  for (let i = 0; i < 7; i++) {
    const d = new Date(from);
    d.setDate(d.getDate() + i);
    const s = SettingsService.getSettingsForUser(emp, d);
    if (s && !s.isOff) {
      return {
        id: emp.employeeId || emp.id,
        name: emp.name,
        start: `${pad(Number(s.startHour))}:${pad(Number(s.startMinute || 0))}`,
        graceMinutes: Number(s.lateGraceMinutes),
      };
    }
  }
  return null;
}

export function gracePolicyRows(employees, from = new Date()) {
  return (employees || [])
    .filter((e) => e && !isInactiveEmployee(e))
    .map((e) => gracePolicyRow(e, from))
    .filter(Boolean);
}
