import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import OrgChart from '../OrgChart';

const DIRECTOR = { id: 'uid-d', employeeId: 'EMP001', name: 'RASSHAD AHMED', designation: 'Director & Founder', role: 'admin', status: 'Active' };
const person = (employeeId, name, extra = {}) => ({ id: `uid-${employeeId}`, employeeId, name, designation: 'Trainer', department: 'Academic Faculty', role: 'Trainer', status: 'Active', ...extra });

// The list item of a card holds that person's whole branch.
const branch = (name) => screen.getByTitle(name).closest('li');

describe('OrgChart', () => {
  beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });

  it('draws the stored hierarchy, not a guess from department or name', () => {
    render(<OrgChart employees={[DIRECTOR, person('A', 'Habiba'), person('B', 'Bina', { reportsTo: 'A', department: 'Campus Operations' }), person('C', 'Cara', { department: 'Student Counseling & Admissions' })]} />);
    expect(within(branch('Habiba')).getByTitle('Bina')).toBeInTheDocument();
    expect(within(branch('Habiba')).queryByTitle('Cara')).toBeNull();
    expect(screen.getByText('3 people in hierarchy')).toBeInTheDocument();
  });

  it('a saved change moves the card without a reload', () => {
    const asha = person('A', 'Asha');
    const bina = person('B', 'Bina');
    const { rerender } = render(<OrgChart employees={[DIRECTOR, asha, bina]} />);
    expect(within(branch('Bina')).queryByTitle('Asha')).toBeNull();
    rerender(<OrgChart employees={[DIRECTOR, { ...asha, reportsTo: 'B', manager: 'Bina' }, bina]} />);
    expect(within(branch('Bina')).getByTitle('Asha')).toBeInTheDocument();
  });

  it('shows no sample people when the list is empty', () => {
    render(<OrgChart employees={[]} />);
    expect(screen.getByText('0 people in hierarchy')).toBeInTheDocument();
    expect(screen.getByTitle('RASSHAD AHMED')).toBeInTheDocument();
  });

  it('still collapses a branch', () => {
    render(<OrgChart employees={[DIRECTOR, person('A', 'Asha'), person('B', 'Bina', { reportsTo: 'A' })]} />);
    fireEvent.click(screen.getByLabelText('Collapse Asha'));
    expect(screen.queryByTitle('Bina')).toBeNull();
    expect(screen.getByTitle('Asha')).toBeInTheDocument();
  });
});
