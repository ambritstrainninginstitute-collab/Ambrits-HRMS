/** Real browser: Left early judged against the person's own custom shift, for a past month, with a system-closed day left unknown. */
const { doc, setDoc, deleteDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const fs = await H.db();
  const uid = 'uid-early-nadia';
  await setDoc(doc(fs, 'users', uid), {
    name: 'Early Tester', employeeId: 'AMB-077', hikvisionId: '77', email: 'earlytester@ambrits.local', role: 'employee', status: 'active', branchId: 'main',
    workSchedule: { useCustomSchedule: true, startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, lateGraceMinutes: 15 },
  });
  // Weekdays of last month: a default 09:00-18:00 person would be on time at 18:00; on this 18:30 shift that is 30 minutes early.
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const month = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}`;
  const weekdays = [];
  for (let d = 1; weekdays.length < 3; d++) { const x = new Date(first.getFullYear(), first.getMonth(), d); if (x.getDay() >= 1 && x.getDay() <= 5) weekdays.push(`${month}-${String(d).padStart(2, '0')}`); }
  const put = (dk, out, extra = {}) => setDoc(doc(fs, 'attendance', dk, 'records', 'AMB-077'), {
    userId: uid, employeeId: 'AMB-077', employeeName: 'Early Tester', date: dk, status: 'present', workStatus: 'offline',
    checkInTime: new Date(`${dk}T08:30:00`).toISOString(), checkInTimeMs: new Date(`${dk}T08:30:00`).getTime(),
    checkOutTime: new Date(`${dk}T${out}:00`).toISOString(), checkOutTimeMs: new Date(`${dk}T${out}:00`).getTime(), ...extra,
  });
  await put(weekdays[0], '18:00'); // early by the custom shift
  await put(weekdays[1], '18:30'); // exactly on time
  await put(weekdays[2], '23:59', { autoCheckedOut: true, autoCloseReason: 'Forgot to check out at midnight' }); // nobody knows

  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  await H.go(page, '/hrms/shifts', 5000);
  await page.locator('input[type="month"]').first().fill(month);
  const button = page.getByRole('button', { name: /Early Tester: left early \d+ times?/ }).first();
  await button.waitFor({ timeout: 30000 });
  const label = await button.getAttribute('aria-label') || await button.innerText();
  H.check('one early day: judged on her 18:30 end, not the default 18:00', /left early 1 time/.test(label), label);
  await button.click();
  await page.waitForTimeout(800);
  const body = await page.innerText('body');
  H.check('the popup lists that day with 30 minutes', body.includes('30') && /18:00/.test(body));
  const [y, m, d] = weekdays[2].split('-');
  H.check('a system-closed day is not counted as early or as worked to 23:59', !body.includes('23:59') && !body.includes(`${d}/${m}/${y}`));
  H.check('nothing left the emulator', leaks.length === 0, leaks.slice(0, 2).join(' | '));
  await browser.close();
  await deleteDoc(doc(fs, 'users', uid));
  for (const dk of weekdays) await deleteDoc(doc(fs, 'attendance', dk, 'records', 'AMB-077'));
  process.exit(H.summary('early-left') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
