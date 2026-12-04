import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import HrmsPortal from '../HrmsPortal';

const h = vi.hoisted(() => ({ auth: {}, emp: { employees: [], loading: false }, mounts: 0, ess: [] }));
const nothing = { default: () => null };

vi.mock('../../../context/AuthContext', () => ({ useAuth: () => h.auth }));
vi.mock('../../../services/errorLog', () => ({ logClientError: () => {} }));
vi.mock('../config/HrmsConfig', () => ({ HrmsConfigProvider: ({ children }) => children }));
vi.mock('../context/EmployeeContext', () => ({ EmployeeProvider: ({ children }) => children, useEmployees: () => h.emp }));
vi.mock('../HrmsEmployeePortal', async () => {
  const R = await import('react');
  return { default: () => R.createElement('div', { 'data-testid': 'own' }) };
});
vi.mock('../HrmsAdminPortal', async () => {
  const R = await import('react');
  return { default: function Admin({ ownPortalLink }) {
    R.useEffect(() => { h.mounts += 1; }, []);
    return R.createElement('div', { 'data-testid': 'admin', 'data-link': String(ownPortalLink) });
  } };
});
vi.mock('../components/ess/EmployeeSelfService', () => ({ default: ({ currentEmployee }) => { h.ess.push(currentEmployee); return null; } }));
vi.mock('../components/leave/EmployeeLeavePage', () => nothing);
vi.mock('../components/team/TeamManagement', () => nothing);
vi.mock('../components/expenses/ExpenseModule', () => nothing);
vi.mock('../components/performance/PerformanceModule', () => nothing);
vi.mock('../components/common/HrmsIcon', () => nothing);
vi.mock('../components/common/NotificationBell', () => nothing);
vi.mock('../hooks/useTableLabels', () => ({ default: () => {} }));
vi.mock('../components/common/PushOptIn', async () => {
  const R = await import('react');
  return { default: ({ uid }) => R.createElement('div', { 'data-testid': 'push-optin', 'data-uid': uid }) };
});
vi.mock('../services/hrmsAccountUtils', () => ({ ownIds: () => [], isInactiveEmployee: (e) => e?.status === 'Separated' }));

const login = (role, moduleAccess, email = 'me@x.com') => {
  h.auth = { user: { uid: 'u1', email }, profile: { role, moduleAccess, employeeId: 'AMB-1' }, loading: false, logout: async () => {} };
};
const portalAt = (path) => <MemoryRouter initialEntries={[path]}><HrmsPortal /></MemoryRouter>;

beforeEach(() => { h.mounts = 0; h.ess = []; h.emp = { employees: [], loading: false }; });
afterEach(cleanup);

describe('own portal for a login given sections', () => {
  // The portals are lazy, so each test awaits the first render.
  it('a team lead given hiring still reaches their own payslips and leave', async () => {
    login('lead', ['recruitment']);
    render(portalAt('/hrms/portal/ess'));
    expect(await screen.findByTestId('own')).toBeTruthy();
  });

  it('a team lead given hiring is offered the link to their own portal', async () => {
    login('manager', ['recruitment']);
    render(portalAt('/hrms/recruitment'));
    expect((await screen.findByTestId('admin')).dataset.link).toBe('true');
  });

  it('a separate login has no own portal, so that path stays the admin portal with no link', async () => {
    login('restricted_admin', ['recruitment']);
    render(portalAt('/hrms/portal/ess'));
    expect((await screen.findByTestId('admin')).dataset.link).toBe('false');
  });
});

describe('a toggle takes effect without a reload', () => {
  it('reloads the screens when sections change, because they load their data once at mount', async () => {
    login('restricted_admin', ['recruitment']);
    const { rerender } = render(portalAt('/hrms/recruitment'));
    await screen.findByTestId('admin');
    expect(h.mounts).toBe(1);
    login('restricted_admin', ['recruitment', 'attendance']);
    rerender(portalAt('/hrms/recruitment'));
    expect(h.mounts).toBe(2);
  });

  it('leaves the screen alone when the same sections come back in a new profile update', async () => {
    login('restricted_admin', ['recruitment', 'attendance']);
    const { rerender } = render(portalAt('/hrms/recruitment'));
    await screen.findByTestId('admin');
    login('restricted_admin', ['attendance', 'recruitment']);
    rerender(portalAt('/hrms/recruitment'));
    expect(h.mounts).toBe(1);
  });
});

describe('employee portal', () => {
  const other = { id: 'x', employeeId: 'AMB-9', email: 'other@x.com', name: 'Other Person' };
  const mine = { id: 'u1', employeeId: 'AMB-1', email: 'me@x.com', name: 'Me', role: 'Branch Manager' };
  const realPortal = async () => (await vi.importActual('../HrmsEmployeePortal')).default;

  it("never shows another person's record to an employee whose own is not found", async () => {
    const Real = await realPortal();
    login('employee', ['employees'], 'nomatch@x.com');
    h.auth.profile.employeeId = 'AMB-1';
    h.emp = { employees: [other], loading: false };
    render(<MemoryRouter initialEntries={['/hrms/portal/ess']}><Real /></MemoryRouter>);
    expect(h.ess.length).toBeGreaterThan(0);
    expect(h.ess.at(-1)).toBeFalsy();
  });

  it('a super admin with no record of their own still gets a persona to view', async () => {
    const Real = await realPortal();
    login('admin', undefined, 'boss@x.com');
    h.emp = { employees: [other], loading: false };
    render(<MemoryRouter initialEntries={['/hrms/portal/ess']}><Real /></MemoryRouter>);
    expect(h.ess.at(-1)?.name).toBe('Other Person');
  });

  it('a job title does not open Expense Approvals, which the rules refuse; the manager role does', async () => {
    const Real = await realPortal();
    h.emp = { employees: [mine], loading: false };
    login('employee');
    render(<MemoryRouter initialEntries={['/hrms/portal/ess']}><Real /></MemoryRouter>);
    expect(screen.queryByText('Expense Approvals')).toBeNull();
    cleanup();
    login('lead');
    render(<MemoryRouter initialEntries={['/hrms/portal/ess']}><Real /></MemoryRouter>);
    expect(screen.getByText('Expense Approvals')).toBeTruthy();
  });

  it('an employee given sections can get back to them; a plain employee sees no such link', async () => {
    const Real = await realPortal();
    h.emp = { employees: [mine], loading: false };
    const tree = (
      <MemoryRouter initialEntries={['/hrms/portal/ess']}>
        <Routes>
          <Route path="/hrms/portal/*" element={<Real />} />
          <Route path="/hrms" element={<div data-testid="sections" />} />
        </Routes>
      </MemoryRouter>
    );
    login('employee');
    render(tree);
    expect(screen.queryByTestId('my-sections')).toBeNull();
    cleanup();
    login('employee', ['recruitment']);
    render(tree);
    fireEvent.click(screen.getByTestId('my-sections'));
    expect(screen.getByTestId('sections')).toBeTruthy();
  });
});

describe('phone alerts card is offered to every signed-in person', () => {
  // It used to sit only on the super-admin screen: employees and sub-admins could never turn alerts on.
  it('employee on their own portal', async () => {
    login('employee');
    render(portalAt('/hrms/portal/ess'));
    expect((await screen.findByTestId('push-optin')).dataset.uid).toBe('u1');
  });
  it('sub-admin given sections', async () => {
    login('manager', ['recruitment']);
    render(portalAt('/hrms/recruitment'));
    expect(await screen.findByTestId('push-optin')).toBeTruthy();
  });
  it('super admin', async () => {
    login('admin');
    render(portalAt('/hrms/dashboard'));
    expect(await screen.findByTestId('push-optin')).toBeTruthy();
  });
});
