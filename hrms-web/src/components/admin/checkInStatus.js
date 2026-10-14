// Present or late for a typed check-in time ("HH:mm") against that day's shift. Same rule as the biometric webhook:
// late only after shift start + grace, and never on an off day.
export const statusForCheckIn = (hhmm, cfg) => {
  if (!cfg || cfg.isOff) return 'present';
  const [h, m] = String(hhmm).split(':').map(Number);
  const limit = (cfg.startHour ?? 9) * 60 + (cfg.startMinute ?? 0) + (cfg.lateGraceMinutes ?? 15);
  return h * 60 + m > limit ? 'late' : 'present';
};
