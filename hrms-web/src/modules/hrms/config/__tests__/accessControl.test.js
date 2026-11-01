import { describe, it, expect } from 'vitest';
import { accessFor, canOpen, canOpenAny, seesStaff, firstOpenable, MODULES, PRESETS } from '../accessControl';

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

  it('every sidebar section can be given; an unknown key never opens', () => {
    const a = accessFor({ role: 'restricted_admin', moduleAccess: ['payroll', 'recruitment', 'settings', 'nope'] });
    expect([...a].sort()).toEqual(['payroll', 'recruitment', 'settings']);
  });

  it('an employee given a section keeps being an employee; with none it is the normal portal', () => {
    expect([...accessFor({ role: 'employee', moduleAccess: ['recruitment'] })]).toEqual(['recruitment']);
    expect(accessFor({ role: 'employee', moduleAccess: [] })).toBeNull();
  });

  it('seesStaff and canOpenAny', () => {
    expect(seesStaff(new Set(['recruitment']))).toBe(false);
    expect(seesStaff(new Set(['recruitment', 'leave']))).toBe(true);
    expect(seesStaff(null)).toBe(true);
    expect(canOpenAny(new Set(['leave']), ['payroll', 'leave'])).toBe(true);
    expect(canOpenAny(new Set(['leave']), ['payroll'])).toBe(false);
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
    Object.values(PRESETS).forEach((p) => p.modules.forEach((k) => expect(keys.has(k)).toBe(true)));
    expect(PRESETS.manager.modules).toEqual(['recruitment']);
  });
});
