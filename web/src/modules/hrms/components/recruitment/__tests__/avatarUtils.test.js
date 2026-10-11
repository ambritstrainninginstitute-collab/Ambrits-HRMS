import { describe, it, expect } from 'vitest';
import { cacheById, limiter } from '../avatarUtils';

describe('limiter', () => {
  it('never runs more than N at once and still runs every job', async () => {
    const run = limiter(3);
    let active = 0; let peak = 0;
    const job = (i) => async () => {
      active += 1; peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 2));
      active -= 1;
      return i;
    };
    const out = await Promise.all(Array.from({ length: 20 }, (_, i) => run(job(i))));
    expect(out).toEqual(Array.from({ length: 20 }, (_, i) => i));
    expect(peak).toBe(3);
  });
  it('a failing job rejects its own caller and does not block the queue', async () => {
    const run = limiter(1);
    const bad = run(() => { throw new Error('boom'); });
    const good = run(async () => 'ok');
    await expect(bad).rejects.toThrow('boom');
    await expect(good).resolves.toBe('ok');
  });
});

describe('cacheById', () => {
  it('loads once per id and hands every caller the same promise', async () => {
    let calls = 0;
    const get = cacheById(async (id) => { calls += 1; return `url-${id}`; });
    const a = get('a');
    expect(get('a')).toBe(a);
    expect(await a).toBe('url-a');
    expect(await get('b')).toBe('url-b');
    expect(calls).toBe(2);
  });
  it('does not cache a failure forever: the next call tries again', async () => {
    let calls = 0;
    const get = cacheById(async () => { calls += 1; if (calls === 1) throw new Error('offline'); return 'url'; });
    await expect(get('a')).rejects.toThrow('offline');
    expect(await get('a')).toBe('url');
    expect(await get('a')).toBe('url');
    expect(calls).toBe(2);
  });
  it('passes the extra arguments to the loader', async () => {
    const get = cacheById(async (id, c) => `${id}:${c.name}`);
    expect(await get('x', { name: 'Asha' })).toBe('x:Asha');
  });
});

