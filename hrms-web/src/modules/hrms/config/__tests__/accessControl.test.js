import { describe, it, expect } from 'vitest';
import { accessFor, canOpen, canOpenAny, seesStaff, firstOpenable, MODULES, PRESETS, canReadAims } from '../accessControl';
import { loadsPayroll } from '../accessControl';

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

describe('loadsPayroll (payroll rows are read on the first screen that shows them)', () => {
  const summaryOnly = new Set(['dashboard']);
  it('a summary-only login reads them on its summary screen, once', () => {
    expect(loadsPayroll(summaryOnly, 'dashboard', false)).toBe(true);
    expect(loadsPayroll(summaryOnly, 'dashboard', true)).toBe(false);
  });
  it('the Payroll screen re-reads each time it opens', () => {
    expect(loadsPayroll(new Set(['payroll']), 'payroll', true)).toBe(true);
    expect(loadsPayroll(null, 'payroll', true)).toBe(true);
  });
  it('no payroll or summary module, or a screen that shows no payroll: nothing is read', () => {
    expect(loadsPayroll(new Set(['leave']), 'dashboard', false)).toBe(false);
    expect(loadsPayroll(null, 'leave', false)).toBe(false);
  });
});


describe('canReadAims (matches functions-alerts/aims.js assertPayrollAdmin)', () => {
  it('employee -> no aimsData call', () => {
    expect(canReadAims({ role: 'employee', email: 'habiba@ambrits.test' })).toBe(false);
    expect(canReadAims(null)).toBe(false);
  });

  it('admin -> call', () => {
    expect(canReadAims({ role: 'admin', email: 'admin@ambrits.test' })).toBe(true);
    expect(canReadAims({ email: 'ambritstraininghub@gmail.com' })).toBe(true);
    expect(canReadAims({ email: 'ambritstrainninginstitute@gmail.com' })).toBe(true);
  });

  it("moduleAccess ['payroll'] -> call", () => {
    expect(canReadAims({ role: 'restricted_admin', moduleAccess: ['payroll'] })).toBe(true);
    expect(canReadAims({ role: 'restricted_admin', moduleAccess: ['dashboard'] })).toBe(true);
    expect(canReadAims({ role: 'restricted_admin', moduleAccess: ['hrdashboard'] })).toBe(true);
    expect(canReadAims({ role: 'restricted_admin', moduleAccess: ['reports'] })).toBe(true);
  });

  it("moduleAccess ['leave'] -> no call", () => {
    expect(canReadAims({ role: 'restricted_admin', moduleAccess: ['leave'] })).toBe(false);
    expect(canReadAims({ role: 'restricted_admin', moduleAccess: ['recruitment'] })).toBe(false);
    expect(canReadAims({ role: 'employee', moduleAccess: ['leave'] })).toBe(false);
  });
});
