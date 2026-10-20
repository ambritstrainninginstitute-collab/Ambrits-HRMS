import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

const sets = [];
vi.mock('../../../../../config/firebase', () => ({ firestore: {}, storage: {} }));
vi.mock('firebase/storage', () => ({ ref: vi.fn(), uploadBytes: vi.fn() }));
vi.mock('firebase/firestore', async (orig) => ({
  ...(await orig()),
  collection: (_db, name) => ({ name }),
  doc: (_a, b, c) => ({ id: (typeof c === 'string' && c) || (typeof b === 'string' && b) || 'APP1' }),
  getDoc: async () => ({ exists: () => false }),
  getDocs: async () => ({ docs: [{ id: 'FORM_DOC_ID', data: () => ({
    title: 'Trainer', slug: 'my-slug', status: 'published',
    sections: [{ id: 's1', title: 'About', questions: [{ id: 'fullName', label: 'Name', type: 'short' }] }],
  }) }] }),
  query: () => ({}), where: () => ({}), limit: () => ({}),
  serverTimestamp: () => 'ts',
  onSnapshot: () => () => {},
  writeBatch: () => ({ set: (_r, data) => sets.push(data), commit: async () => {} }),
}));

import ApplyPage from '../ApplyPage';

describe('ApplyPage opened by slug', () => {
  it('submits the form doc id as jobId, not the slug', async () => {
    render(<MemoryRouter initialEntries={['/apply/my-slug']}><Routes><Route path="/apply/:jobId" element={<ApplyPage />} /></Routes></MemoryRouter>);
    const input = await waitFor(() => {
      const el = document.querySelector('form input:not([name="hp-field"])');
      if (!el) throw new Error('form not ready');
      return el;
    });
    fireEvent.change(input, { target: { value: 'Ann' } });
    fireEvent.submit(input.closest('form'));
    await waitFor(() => expect(sets.length).toBeGreaterThan(0));
    sets.forEach((d) => expect(d.jobId).toBe('FORM_DOC_ID'));
  });
});
