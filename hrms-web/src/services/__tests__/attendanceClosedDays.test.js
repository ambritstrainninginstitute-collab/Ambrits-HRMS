import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const dayReads = [];
let stamps = { live: true };
let stampsFail = false;
const docsFor = (dk) => [{ id: 'AMB-001', data: () => ({ employeeId: 'AMB-001', status: `v${dayReads.filter((d) => d === dk).length}` }) }];

vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}),
  collection: (...a) => ({ path: a.slice(1).join('/') }),
  doc: (...a) => ({ path: a.slice(1).join('/') }),
  query: (...a) => a[0],
  where: () => ({}),
  or: () => ({}),
  serverTimestamp: () => 'TS',
  getDocFromServer: async () => {
    if (stampsFail) throw new Error('offline');
    return { exists: () => Boolean(stamps), data: () => stamps };
  },
  getDocsFromServer: async (ref) => {
    const dk = ref.path.split('/')[1];
    dayReads.push(dk);
    return { docs: docsFor(dk) };
  },
}));
vi.mock('../../config/firebase', () => ({ firestore: {} }));
vi.mock('../payDayStore', () => {
  const store = new Map();
  return {
    getPayDay: async (dk) => store.get(dk) || null,
    putPayDay: async (dk, copy) => { store.set(dk, copy); },
    deletePayDay: async (dk) => { store.delete(dk); },
    __store: store,
  };
});

const TODAY = '2026-11-20';
const load = async () => (await import('../AttendanceService')).default;
const forgetMemory = (svc) => svc._freshReads.clear();

describe('closed days in the pay read', () => {
  let svc;
  let store;
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${TODAY}T12:00:00`));
    dayReads.length = 0;
    stamps = { live: true };
    stampsFail = false;
    svc = await load();
    svc._freshReads.clear();
    store = (await import('../payDayStore')).__store;
    store.clear();
  });
  afterEach(() => vi.useRealTimers());

  it('a reopened page reads a closed day once, and today and yesterday every time', async () => {
    await svc.getRecordsForPay('2026-11-10', TODAY);
    expect(dayReads.length).toBe(11);
    dayReads.length = 0;
    forgetMemory(svc);
    const map = await svc.getRecordsForPay('2026-11-10', TODAY);
    expect(dayReads.sort()).toEqual(['2026-11-19', '2026-11-20']);
    expect(map['2026-11-10'][0].status).toBe('v1'); // the first read's copy
  });

  it('a correction made on another device (the stamp moved) is read again at once', async () => {
    await svc.getRecordsForPay('2026-11-10', '2026-11-12');
    dayReads.length = 0;
    forgetMemory(svc);
    stamps = { live: true, '2026-11-11': 'event-1' };
    await svc.getRecordsForPay('2026-11-10', '2026-11-12');
    expect(dayReads).toEqual(['2026-11-11']);
  });

  it('nothing is reused until the trigger is live, or when the stamps cannot be read', async () => {
    stamps = null;
    await svc.getRecordsForPay('2026-11-10', '2026-11-11');
    forgetMemory(svc);
    await svc.getRecordsForPay('2026-11-10', '2026-11-11');
    expect(dayReads.length).toBe(4);

    stamps = { live: true };
    await svc.getRecordsForPay('2026-11-10', '2026-11-11');
    dayReads.length = 0;
    forgetMemory(svc);
    stampsFail = true;
    await svc.getRecordsForPay('2026-11-10', '2026-11-11');
    expect(dayReads.length).toBe(2);
  });

  it('a correction here drops the copy, so it shows immediately', async () => {
    await svc.getRecordsForPay('2026-11-10', '2026-11-11');
    dayReads.length = 0;
    svc.invalidateDate('2026-11-10');
    await Promise.resolve();
    await svc.getRecordsForPay('2026-11-10', '2026-11-11');
    expect(dayReads).toEqual(['2026-11-10']);
  });

  it('a copy older than a week is read again, in case a trigger was ever lost', async () => {
    await svc.getRecordsForPay('2026-11-10', '2026-11-10');
    dayReads.length = 0;
    forgetMemory(svc);
    vi.setSystemTime(new Date('2026-11-27T13:00:00'));
    await svc.getRecordsForPay('2026-11-10', '2026-11-10');
    expect(dayReads).toEqual(['2026-11-10']);
  });

  it('a stored copy and a fresh read of the same record print the same, nested timestamps included', async () => {
    const { recordPrint } = await vi.importActual('../payDayStore');
    const fsMock = await import('firebase/firestore');
    const ts = { toDate: () => new Date('2026-11-10T09:00:00Z'), seconds: 1, nanoseconds: 0 };
    const spy = vi.spyOn(fsMock, 'getDocsFromServer').mockResolvedValue({ docs: [{ id: 'A', data: () => ({ employeeId: 'A', checkOutTime: ts, sessions: [{ at: ts }], meta: { at: ts } }) }] });
    const map = await svc.getRecordsForPay('2026-11-10', '2026-11-10');
    spy.mockRestore();
    const rec = map['2026-11-10'][0];
    expect(rec.checkOutTime).toBe('2026-11-10T09:00:00.000Z');
    expect(rec.sessions[0].at).toBe('2026-11-10T09:00:00.000Z');
    expect(rec.meta.at).toBe('2026-11-10T09:00:00.000Z');
    expect(recordPrint(structuredClone(rec))).toBe(recordPrint(rec));
  });

  it('two calls at once share one read of a day', async () => {
    await Promise.all([svc.getRecordsForPay('2026-11-10', '2026-11-10'), svc.getRecordsForPay('2026-11-10', '2026-11-10')]);
    expect(dayReads).toEqual(['2026-11-10']);
  });

  it('a failed read still rejects, never an empty day', async () => {
    const fs = await import('firebase/firestore');
    expect(fs.getDocsFromServer).toBeDefined();
    stamps = null;
    const spy = vi.spyOn(svc, '_readPayDay').mockRejectedValueOnce(new Error('offline'));
    await expect(svc.getRecordsForPay('2026-11-10', '2026-11-10')).rejects.toThrow('offline');
    spy.mockRestore();
  });
});
