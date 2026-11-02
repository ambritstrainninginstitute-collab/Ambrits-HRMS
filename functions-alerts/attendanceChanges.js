'use strict';
// Stamps a past day in config/attendanceChanges whenever one of its records is written, whoever wrote it. The browser keeps
// copies of closed days for payroll and re-reads a day only when its stamp moved, so this is what keeps those copies honest.
// "live" tells the browser this trigger is deployed; without it nothing is reused.
const istDateKey = (ms) => new Date(ms + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

function makeAttendanceChangeHandler({ write, now = Date.now }) {
  let markedLive = false;
  return async ({ date, eventId }) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    if (date < istDateKey(now())) {
      await write({ live: true, [date]: eventId });
      markedLive = true;
      return;
    }
    if (markedLive) return; // today's punches: a day still open is never reused, so no stamp
    await write({ live: true });
    markedLive = true;
  };
}

module.exports = { makeAttendanceChangeHandler };
