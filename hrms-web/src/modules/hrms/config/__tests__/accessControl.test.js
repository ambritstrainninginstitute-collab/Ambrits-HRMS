import { describe, it, expect } from 'vitest';
import { accessFor, canOpen, firstOpenable, RULES_READY, MODULES, PRESETS } from '../accessControl';

describe('accessControl', () => {
  it('super admin and employees get no list (null = decided elsewhere), restricted gets a Set', () => {
    expect(accessFor({ role: 'admin' })).toBeNull();
    expect(accessFor({ role: 'employee' })).toBeNull();
    expect(accessFor(undefined)).toBeNull();
    expect(accessFor({ role: 'restricted_admin', moduleAccess: ['recruitment'] })).toEqual(new Set(['recruitment']));
  });

  it('fails closed: no list, empty list or junk means no module', () => {
    expect(accessFor({ role: 'restricted_admin' }).size).toBe(0);
    expect(accessFor({ role: 'restricted_admin', moduleAccess: 'recruitment' }).size).toBe(0);
    expect(accessFor({ role: 'restricted_admin', moduleAccess: ['nope'] }).size).toBe(0);
  });

  it('a module without rules behind it is never opened, even when ticked', () => {
    const a = accessFor({ role: 'restricted_admin', moduleAccess: ['payroll', 'recruitment', 'settings'] });
    expect([...a]).toEqual(['recruitment']);
  });

  it('canOpen / firstOpenable', () => {
    const a = accessFor({ role: 'restricted_admin', moduleAccess: ['recruitment'] });
    expect(canOpen(a, 'recruitment')).toBe(true);
    expect(canOpen(a, 'payroll')).toBe(false);
    expect(canOpen(null, 'payroll')).toBe(true);
    expect(firstOpenable(a)).toBe('recruitment');
    expect(firstOpenable(accessFor({ role: 'restricted_admin' }))).toBeNull();
    expect(firstOpenable(null)).toBe('dashboard');
  });

  it('presets and ready list only name real modules', () => {
    const keys = new Set(MODULES.map((m) => m.key));
    RULES_READY.forEach((k) => expect(keys.has(k)).toBe(true));
    Object.values(PRESETS).forEach((p) => p.modules.forEach((k) => expect(keys.has(k)).toBe(true)));
    expect(PRESETS.manager.modules).toEqual(['recruitment']);
  });
});
