/**
 * Emergency Web Mode, end to end. [black-box][grey-box][regression]
 * HR switches it on (power cut, biometric machine down) and employees must then be able to check in and out from the
 * browser. For months HR could flip the switch but no employee screen read it. This drives both sides at once:
 *  - an admin session turns the mode on/off from the HRMS dashboard card
 *  - a real employee session (Habiba) sees the Emergency Web Clock-In button appear LIVE on her Self-Service page, checks in
 *    and out, and the record is marked
 * Employees land on HRMS Self-Service (/hrms/portal/ess) since every login was routed into /hrms; the old standalone
 * employee dashboard (data-testid emergency-checkin-btn / checkout-btn) is no longer reachable. Emulator only.
 */
const { doc, deleteDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const today = H.todayKey();
  const fs = await H.db();
  const clearHabiba = async () => {
    for (const r of await H.readAttendance(today)) if (/habiba/i.test(`${r.employeeName || ''}${r.userName || ''}`)) await deleteDoc(doc(fs, 'attendance', today, 'records', r.id));
  };
  await clearHabiba(); // she has a seeded punch today; start from "not checked in"
  const flag = async () => { const c = await H.readDoc('hrms_settings', 'config'); return c && c.allowManualWebPunch; };

  const IN = 'button:has-text("Emergency Web Clock-In")', OUT = 'button:has-text("Emergency Web Clock-Out")';
  const emp = await H.openApp({ as: 'employee' });
  await emp.page.waitForTimeout(3000);
  const btn = emp.page.locator(IN);
  H.check('mode OFF: employee sees no emergency Check In button', (await btn.count()) === 0);
  const offBody = await emp.page.innerText('body');
  H.check('mode OFF: Self-Service is showing and there is no Emergency Web Mode banner', /Employee Self-Service/i.test(offBody) && !/Emergency Web Mode Active/i.test(offBody));

  // ── admin turns it ON from the dashboard card ──
  const adm = await H.openApp({ as: 'admin' });
  await H.go(adm.page, '/hrms/dashboard', 6000);
  await adm.page.locator('button:has-text("Enable Emergency Web Mode")').first().click();
  await adm.page.locator('button:has-text("Activate Emergency Override")').first().click();
  await adm.page.waitForTimeout(3500);
  H.check('admin switch writes allowManualWebPunch=true to settings', (await flag()) === true, `flag=${await flag()}`);
  H.check('admin card now says EMERGENCY WEB CLOCK-IN ACTIVE', /EMERGENCY WEB CLOCK-IN ACTIVE/i.test(await adm.page.innerText('body')));

  // ── the employee's already-open page shows the button live, no reload ──
  const appeared = await emp.page.waitForSelector(IN, { timeout: 15000 }).then(() => true).catch(() => false);
  H.check('mode ON: Check In button appears on the employee screen without a reload', appeared);
  const onBody = await emp.page.innerText('body');
  H.check('mode ON: hint explains the machine is down', /Emergency Web Mode Active/i.test(onBody) && /biometric device offline or LAN down/i.test(onBody));

  // ── employee checks in ──
  if (appeared) {
    await btn.click(); await emp.page.waitForTimeout(4000);
    const recs = (await H.readAttendance(today)).filter((r) => /habiba/i.test(`${r.employeeName || ''}${r.userName || ''}`));
    H.check('check-in created exactly one attendance record', recs.length === 1, `records=${recs.length}`);
    const r = recs[0] || {};
    H.check('the record is marked as an emergency web punch (HR can tell it from a machine punch)', r.emergencyWebPunch === true && r.source === 'Emergency Web Punch', `source=${r.source}`);
    H.check('the record is not flagged as work-from-home', !r.isWFH);
    H.check('status is present or late, with a check-in time', ['present', 'late'].includes(r.status) && !!r.checkInTimeMs, `status=${r.status}`);
    H.check('after check-in the emergency button is gone', (await emp.page.locator(IN).count()) === 0);

    H.check('still one record after the page settles', (await H.readAttendance(today)).filter((x) => /habiba/i.test(`${x.employeeName || ''}${x.userName || ''}`)).length === 1);

    // ── employee checks out ──
    const out = emp.page.locator(OUT);
    H.check('Check Out button is offered after check-in', (await out.count()) > 0);
    if (await out.count()) {
      await out.click(); await emp.page.waitForTimeout(4000);
      const after = (await H.readAttendance(today)).find((x) => /habiba/i.test(`${x.employeeName || ''}${x.userName || ''}`)) || {};
      H.check('check-out is saved on the same record', !!after.checkOutTimeMs && after.emergencyWebPunch === true, `out=${after.checkOutTimeMs}`);
    }
  }

  // ── admin turns it OFF; button must disappear for someone who has not checked in ──
  await clearHabiba();
  await adm.page.reload({ waitUntil: 'domcontentloaded' }); await adm.page.waitForTimeout(6000);
  await adm.page.locator('button:has-text("Switch to Hardware Attendance")').first().click();
  await adm.page.locator('button:has-text("Confirm Hardware Mode")').first().click();
  await adm.page.waitForTimeout(3500);
  H.check('admin switch writes allowManualWebPunch=false', (await flag()) === false, `flag=${await flag()}`);
  await emp.page.reload({ waitUntil: 'domcontentloaded' }); await emp.page.waitForTimeout(6000);
  H.check('mode OFF again: employee Check In button is gone', (await emp.page.locator(IN).count()) === 0);

  H.check('no browser console/network leaks to production', emp.leaks.length === 0 && adm.leaks.length === 0, [...emp.leaks, ...adm.leaks].slice(0, 2).join(' | '));

  await emp.browser.close(); await adm.browser.close();
  process.exit(H.summary('emergency-web') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
