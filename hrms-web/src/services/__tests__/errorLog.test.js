import { describe, it, expect, vi, beforeEach } from 'vitest';

const addDoc = vi.fn(async () => ({}));
vi.mock('firebase/firestore', () => ({ addDoc: (...a) => addDoc(...a), collection: () => 'col', serverTimestamp: () => 'TS' }));
vi.mock('../../config/firebase', () => ({ auth: { currentUser: { uid: 'u1' } }, firestore: {} }));

const load = async () => { vi.resetModules(); return import('../errorLog'); };
const sent = () => addDoc.mock.calls.map((c) => c[1]);

describe('client error log', () => {
  beforeEach(() => {
    addDoc.mockReset(); addDoc.mockResolvedValue({});
    sessionStorage.setItem('ambrits_profile_cache', JSON.stringify({ role: 'employee', baseSalary: 90000 }));
  });

  it('writes exactly the agreed fields', async () => {
    const { logClientError } = await load();
    logClientError(new Error('boom'), 'window');
    expect(Object.keys(sent()[0]).sort()).toEqual(['at', 'message', 'role', 'route', 'source', 'stack', 'uid']);
    expect(sent()[0]).toMatchObject({ message: 'boom', uid: 'u1', role: 'employee', source: 'window', at: 'TS' });
  });

  it('removes passwords, tokens, salary figures, emails and the message copy inside the stack', async () => {
    const { logClientError } = await load();
    const e = new Error('save failed password=hunter2 token: abc salary=45000 for a@b.com paid 45,000 eyJhbGciOi.eyJzdWIi.c2lnbmF0dXJl');
    logClientError(e, 'window');
    const all = JSON.stringify(sent()[0]);
    for (const secret of ['hunter2', 'abc"', '45000', '45,000', 'a@b.com', 'eyJhbGciOi', '90000']) expect(all).not.toContain(secret);
  });

  it('removes values behind joined-up field names and the form text a JSON error repeats', async () => {
    const { logClientError } = await load();
    logClientError(new Error('bad newPassword=hunter2 confirm_password: s3cret accessToken=tok1 id_token="tok2" baseSalary: 900 netPay=800'), 'window');
    logClientError(new Error(`Unexpected token 'h', "typed form value" is not valid JSON`), 'promise');
    logClientError(new Error('Expected a comma, "{"nickname":"zz9"... is not valid JSON'), 'promise');
    const all = JSON.stringify(sent());
    for (const secret of ['hunter2', 's3cret', 'tok1', 'tok2', '900', '800', 'typed form value', 'zz9']) expect(all).not.toContain(secret);
  });

  it('keeps the message useful and stays fast on a huge single word', async () => {
    const { logClientError } = await load();
    logClientError(new Error("Cannot read properties of undefined (reading 'foo')"), 'window');
    expect(sent()[0].message).toBe("Cannot read properties of undefined (reading 'foo')");
    const t = performance.now();
    logClientError(new Error(`${'a'.repeat(200000)}=x`), 'window');
    expect(performance.now() - t).toBeLessThan(1000);
  });

  it('never serializes a rejected object, which could be a form', async () => {
    const { logClientError } = await load();
    logClientError({ email: 'a@b.com', password: 'x', salary: 1 }, 'promise');
    expect(sent()[0].message).toBe('Non-error rejection');
  });

  it('caps sizes and strips the query from the route', async () => {
    window.history.pushState({}, '', '/hrms/x?token=secret#frag');
    const { logClientError } = await load();
    const e = new Error('m'.repeat(900)); e.stack = `Error: x\n${'    at f (http://h/a.js?v=1:1:2)\n'.repeat(500)}`;
    logClientError(e, 'window');
    expect(sent()[0].message.length).toBeLessThanOrEqual(500);
    expect(sent()[0].stack.length).toBeLessThanOrEqual(2000);
    expect(sent()[0].route).toBe('/hrms/x');
    expect(sent()[0].stack).not.toContain('?v=1');
  });

  it('dedupes repeats and stops at five a page', async () => {
    const { logClientError } = await load();
    for (let i = 0; i < 3; i++) logClientError(new Error('same'), 'window');
    expect(addDoc).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 20; i++) logClientError(new Error(`e${String.fromCharCode(97 + i)}`), 'window');
    expect(addDoc).toHaveBeenCalledTimes(5);
  });

  it('a failed write is swallowed and does not raise anything new', async () => {
    addDoc.mockRejectedValue(new Error('denied'));
    const { installErrorLog } = await load();
    const rejected = vi.fn();
    window.addEventListener('unhandledrejection', rejected);
    installErrorLog();
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('first') }));
    await new Promise((r) => setTimeout(r, 20));
    expect(addDoc).toHaveBeenCalledTimes(1);
    expect(rejected).not.toHaveBeenCalled();
    window.removeEventListener('unhandledrejection', rejected);
  });

  it('even a synchronous failure stays inside', async () => {
    addDoc.mockImplementation(() => { throw new Error('sync'); });
    const { logClientError } = await load();
    expect(() => logClientError(new Error('x'), 'boundary')).not.toThrow();
  });
});
