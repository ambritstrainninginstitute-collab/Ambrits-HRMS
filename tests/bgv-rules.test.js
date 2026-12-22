// Background verification (BGV) security, against the Firestore + Storage emulators:
// 1. only recruitment HR writes BGV verdicts and offer fields; 2. other logged-in users can't read BGV records or files;
// 3. the secret link reaches only its own case, expires, and locks after submit.
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');
const { resolve } = require('path');
const { Timestamp, serverTimestamp } = require('firebase/firestore');

const FS_PORT = Number(process.env.FS_PORT || 8080);
const ST_PORT = Number(process.env.ST_PORT || 9199);
let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-hrms',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: FS_PORT },
    storage: { rules: readFileSync(resolve(__dirname, '../storage.rules'), 'utf8'), host: '127.0.0.1', port: ST_PORT },
  });
});
afterAll(() => env.cleanup());

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
const META = { contentType: 'application/pdf' };
const days = (n) => Timestamp.fromDate(new Date(Date.now() + n * 864e5));
const seed = (path, data) => env.withSecurityRulesDisabled((c) => c.firestore().doc(path).set(data));
const seedFile = (path) => env.withSecurityRulesDisabled((c) => c.storage().ref(path).put(PDF, META));
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com` });
const anon = () => env.unauthenticatedContext();
const NON_HR = ['u-onb', 'u-pay', 'u-emp']; // onboarding section, payroll section, plain employee
const openCase = (extra = {}) => ({ candidateId: 'c1', status: 'requested', isFresher: false, employers: [], files: {}, review: {}, expiresAt: days(1), ...extra });

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  await seed('users/u-rec', { role: 'restricted_admin', moduleAccess: ['recruitment'] });
  await seed('users/u-let', { role: 'restricted_admin', moduleAccess: ['letters'] });
  await seed('users/u-onb', { role: 'restricted_admin', moduleAccess: ['onboarding'] });
  await seed('users/u-pay', { role: 'restricted_admin', moduleAccess: ['payroll'] });
  await seed('users/u-emp', { role: 'employee', employeeId: 'E1' });
  await seed('hrms_bgv/tok', openCase({ status: 'submitted' }));
  await seed('hrms_bgv_index/c1', { token: 'tok' });
  await seed('hrms_candidates/c1', { name: 'A', status: 'Selected', bgvStatus: 'submitted' });
  await seedFile('bgv_uploads/tok/pan-1.pdf');
});

describe('1. only recruitment HR writes BGV status and offer fields', () => {
  it.each(NON_HR)('%s cannot set verdicts, the link index, or offer fields', async (u) => {
    const f = as(u).firestore();
    await assertFails(f.doc('hrms_bgv/tok').update({ status: 'passed' }));
    await assertFails(f.doc('hrms_bgv/tok').update({ review: { x: { status: 'verified' } } }));
    await assertFails(f.doc('hrms_bgv_index/c1').set({ token: 'other' }));
    await assertFails(f.doc('hrms_candidates/c1').update({ status: 'Offer', offeredSalary: 50000 }));
    await assertFails(f.doc('hrms_candidates/c1').update({ bgvStatus: 'passed' }));
    await assertFails(f.collection('hrms_letters').add({ templateId: 'LT-OFF', candidateId: 'c1', bgvSkipReason: 'long enough reason' }));
  });
  it('the signed-out candidate cannot set verdicts either', async () => {
    await seed('hrms_bgv/tok', openCase());
    const f = anon().firestore();
    await assertFails(f.doc('hrms_bgv/tok').update({ status: 'passed' }));
    await assertFails(f.doc('hrms_bgv/tok').update({ review: { x: { status: 'verified' } } }));
    await assertFails(f.doc('hrms_bgv/tok').update({ returnNote: 'x', expiresAt: days(30) }));
  });
  it('recruitment HR: Offer blocked until BGV passes, then allowed', async () => {
    const f = as('u-rec').firestore();
    await assertFails(f.doc('hrms_candidates/c1').update({ status: 'Offer' }));
    await assertFails(f.doc('hrms_candidates/c1').update({ status: 'Joined' }));
    await assertSucceeds(f.doc('hrms_candidates/c1').update({ rating: 4 }));
    await assertFails(f.collection('hrms_letters').add({ templateId: 'LT-OFF', candidateId: 'c1' }));
    await assertSucceeds(f.doc('hrms_bgv/tok').update({ status: 'passed' }));
    await assertSucceeds(f.doc('hrms_candidates/c1').update({ status: 'Offer' }));
    await assertSucceeds(f.collection('hrms_letters').add({ templateId: 'LT-OFF', candidateId: 'c1' }));
  });
  it('HR Letters: an offer letter without passed BGV needs a saved reason', async () => {
    const f = as('u-let').firestore();
    await assertFails(f.collection('hrms_letters').add({ templateId: 'LT-OFF', employeeId: 'e1' }));
    await assertFails(f.collection('hrms_letters').add({ templateId: 'LT-OFF', employeeId: 'e1', bgvSkipReason: 'short' }));
    await assertSucceeds(f.collection('hrms_letters').add({ templateId: 'LT-OFF', employeeId: 'e1', bgvSkipReason: 'Existing staff re-issued letter' }));
    await assertSucceeds(f.collection('hrms_letters').add({ templateId: 'LT-APT', employeeId: 'e1' }));
    const blank = await f.collection('hrms_letters').add({ templateId: 'LT-BLANK', employeeId: 'e1' });
    await assertFails(blank.update({ templateId: 'LT-OFF' })); // no turning another letter into an offer
  });
  it('recruitment HR may skip BGV with a saved reason, not with a short one or another role', async () => {
    const f = as('u-rec').firestore();
    await assertFails(f.doc('hrms_candidates/c1').update({ status: 'Offer', bgvSkipReason: 'short' }));
    await assertFails(as('u-pay').firestore().doc('hrms_candidates/c1').update({ status: 'Offer', bgvSkipReason: 'client selected directly' }));
    await assertSucceeds(f.doc('hrms_candidates/c1').update({ status: 'Offer', bgvSkipReason: 'client selected directly' }));
  });
  it('switch off: no BGV needed', async () => {
    await seed('hrms_settings/config', { lifecycleRules: { bgvRequired: false } });
    await assertSucceeds(as('u-rec').firestore().doc('hrms_candidates/c1').update({ status: 'Offer' }));
    await assertSucceeds(as('u-let').firestore().collection('hrms_letters').add({ templateId: 'LT-OFF', employeeId: 'e1' }));
  });
});

describe('walk-in / direct creation cannot skip the Offer gate', () => {
  it('a new card may not start at Offer, Offered, Joined or Hired while BGV is required', async () => {
    const f = as('u-rec').firestore();
    for (const status of ['Offer', 'Offered', 'Joined', 'Hired']) await assertFails(f.collection('hrms_candidates').add({ name: 'W', status }));
    await assertSucceeds(f.collection('hrms_candidates').add({ name: 'W', status: 'Selected' }));
    await assertSucceeds(f.collection('hrms_candidates').add({ name: 'W' })); // no status yet: nothing to gate
  });
  it('switch off: a new card may start at Offer', async () => {
    await seed('hrms_settings/config', { lifecycleRules: { bgvRequired: false } });
    await assertSucceeds(as('u-rec').firestore().collection('hrms_candidates').add({ name: 'W', status: 'Offer' }));
  });
});

describe('2. logged-in non-HR users cannot read BGV records or files', () => {
  it.each(NON_HR)('%s', async (u) => {
    const c = as(u);
    await assertFails(c.firestore().collection('hrms_bgv').get());
    await assertFails(c.firestore().doc('hrms_bgv_index/c1').get());
    await assertFails(c.storage().ref('bgv_uploads/tok/pan-1.pdf').getDownloadURL());
    await assertFails(c.storage().ref('bgv_uploads/tok').listAll());
  });
  it('recruitment HR can', async () => {
    const c = as('u-rec');
    await assertSucceeds(c.firestore().collection('hrms_bgv').get());
    await assertSucceeds(c.firestore().doc('hrms_bgv_index/c1').get());
    await assertSucceeds(c.storage().ref('bgv_uploads/tok/pan-1.pdf').getDownloadURL());
    // permanent delete of a candidate lists the case folder, then deletes each file
    await assertSucceeds(c.storage().ref('bgv_uploads/tok').listAll());
    await assertSucceeds(c.storage().ref('bgv_uploads/tok/pan-1.pdf').delete());
  });
});

describe('3. the secret link', () => {
  beforeEach(async () => {
    await seed('hrms_bgv/tok', openCase());
    await seed('hrms_bgv/other', openCase({ candidateId: 'c2' }));
    await seed('hrms_bgv/old', openCase({ expiresAt: days(-1) }));
  });
  const st = () => anon().storage();
  it('opens its own case only, never lists, never reads files', async () => {
    await assertSucceeds(anon().firestore().doc('hrms_bgv/tok').get());
    await assertFails(anon().firestore().collection('hrms_bgv').get());
    await assertFails(anon().firestore().doc('hrms_bgv_index/c1').get());
    await assertFails(st().ref('bgv_uploads/tok/pan-1.pdf').getDownloadURL());
    await assertFails(st().ref('bgv_uploads/nope/a.pdf').put(PDF, META)); // unknown token
    await assertFails(st().ref('bgv_uploads/tok/pan-1.pdf').put(PDF, META)); // no overwriting
    await assertFails(st().ref('bgv_uploads/tok/pan-1.pdf').delete());
  });
  it('the audit log is recruitment-only: not the public link, not other HR sections', async () => {
    await seed('hrms_bgv/tok/audit/e1', { action: 'requested', by: 'hr@x.com', at: days(0) });
    await assertSucceeds(as('u-rec').firestore().doc('hrms_bgv/tok/audit/e1').get());
    await assertSucceeds(as('u-rec').firestore().collection('hrms_bgv/tok/audit').add({ action: 'passed', by: 'hr@x.com', at: days(0) }));
    await assertFails(anon().firestore().doc('hrms_bgv/tok/audit/e1').get()); // the candidate's own link can't see it
    await assertFails(as('u-onb').firestore().doc('hrms_bgv/tok/audit/e1').get());
    await assertFails(as('u-let').firestore().collection('hrms_bgv/tok/audit').get());
  });
  it('needs the candidate\'s own code: the link part alone, or another candidate\'s code, opens nothing', async () => {
    const link = 'abcdefghij0123456789';
    await seed(`hrms_bgv/${link}K7M2Q9XA`, openCase());
    await seed(`hrms_bgv/${link.replace('a', 'b')}H4T8WZ3P`, openCase({ candidateId: 'c2' }));
    await assertSucceeds(anon().firestore().doc(`hrms_bgv/${link}K7M2Q9XA`).get());
    await assertFails(anon().firestore().doc(`hrms_bgv/${link}`).get()); // link only
    await assertFails(anon().firestore().doc(`hrms_bgv/${link}H4T8WZ3P`).get()); // someone else's code
    await assertFails(anon().firestore().doc(`hrms_bgv/${link}K7M2Q9XB`).get()); // wrong code
    await assertFails(st().ref(`bgv_uploads/${link}/a.pdf`).put(PDF, META)); // no upload without the full id
    await assertSucceeds(st().ref(`bgv_uploads/${link}K7M2Q9XA/a.pdf`).put(PDF, META));
  });
  it('accepts only PDF/JPG/PNG up to 10 MB', async () => {
    await assertSucceeds(st().ref('bgv_uploads/tok/a.pdf').put(PDF, META));
    await assertFails(st().ref('bgv_uploads/tok/b.exe').put(PDF, { contentType: 'application/x-msdownload' }));
    await assertFails(st().ref('bgv_uploads/tok/c.pdf').put(new Uint8Array(10 * 1024 * 1024 + 1), META));
  });
  it('expires', async () => {
    await assertFails(anon().firestore().doc('hrms_bgv/old').get());
    await assertFails(anon().firestore().doc('hrms_bgv/old').update({ consentAt: 'now' }));
    await assertFails(st().ref('bgv_uploads/old/a.pdf').put(PDF, META));
  });
  it('stops working after submit', async () => {
    const d = anon().firestore().doc('hrms_bgv/tok');
    await assertSucceeds(d.update({ files: { f1: { slot: 'pan', path: 'x' } }, consentAt: 'now' }));
    await assertFails(d.update({ status: 'submitted', submittedAt: Timestamp.fromMillis(Date.now() - 60000) })); // must be the server time
    await assertSucceeds(d.update({ status: 'submitted', submittedAt: serverTimestamp() }));
    await assertFails(d.update({ files: {} }));
    await assertFails(st().ref('bgv_uploads/tok/late.pdf').put(PDF, META));
  });
});
