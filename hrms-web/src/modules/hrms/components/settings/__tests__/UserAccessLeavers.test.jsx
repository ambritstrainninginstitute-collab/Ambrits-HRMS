// Settings > User access: someone who has left (or was removed from Employee Management) is never offered as a sub admin.
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const users = [
  { id: 'U1', name: 'Safa', role: 'employee' },
  { id: 'U2', name: 'Left Person', role: 'employee' },
  { id: 'U3', name: 'ZZ Removed', role: 'employee' }, // removed from Employee Management: not in the staff list at all
  { id: 'U4', name: 'Old Manager', role: 'employee', moduleAccess: ['leave'] },
];
vi.mock('firebase/firestore', () => ({
  collection: () => 'users', doc: () => ({}), updateDoc: vi.fn(), deleteDoc: vi.fn(), arrayUnion: vi.fn(), arrayRemove: vi.fn(),
  getDocs: async () => ({ docs: users.map((u) => ({ id: u.id, data: () => u })) }),
}));
vi.mock('../../../../../config/firebase', () => ({ firestore: {} }));
vi.mock('../../../../../context/AuthContext', () => ({ useAuth: () => ({ adminCreateUser: vi.fn() }) }));
vi.mock('../../../../../components/Toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../../../services/atsPasswordClient', () => ({ setPayrollPassword: vi.fn() }));
vi.mock('../../../context/EmployeeContext', () => ({
  useEmployees: () => ({ employees: [
    { id: 'U1', name: 'Safa', status: 'Active' },
    { id: 'U2', name: 'Left Person', status: 'Separated', separationDate: '2026-01-01' },
    { id: 'U4', name: 'Old Manager', status: 'Relieved' },
  ] }),
}));
import UserAccess from '../UserAccess';

describe('User access lists current staff only', () => {
  it('leavers and removed people are not offered or listed', async () => {
    render(<UserAccess />);
    expect(await screen.findByRole('option', { name: 'Safa' }, { timeout: 5000 })).toBeTruthy(); // the list loads async: slow under the full suite
    expect(screen.queryByRole('option', { name: 'Left Person' })).toBeNull();
    expect(screen.queryByRole('option', { name: 'ZZ Removed' })).toBeNull();
    expect(screen.queryByText('Old Manager')).toBeNull();
  });
});
