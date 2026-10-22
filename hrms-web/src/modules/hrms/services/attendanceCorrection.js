// Employee-requested attendance correction: date + correct in/out (HH:MM, local) -> ISO times for the admin approve modal.
export function correctionPatch({ date, inTime, outTime }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) throw new Error('Pick the date.');
  if (!/^\d{2}:\d{2}$/.test(String(inTime || '')) || !/^\d{2}:\d{2}$/.test(String(outTime || ''))) throw new Error('Enter both in and out times.');
  if (date > new Date().toLocaleDateString('en-CA')) throw new Error('Cannot correct a future date.');
  if (outTime <= inTime) throw new Error('Out time must be after in time.');
  return {
    checkInTime: new Date(`${date}T${inTime}:00`).toISOString(),
    checkOutTime: new Date(`${date}T${outTime}:00`).toISOString(),
  };
}
