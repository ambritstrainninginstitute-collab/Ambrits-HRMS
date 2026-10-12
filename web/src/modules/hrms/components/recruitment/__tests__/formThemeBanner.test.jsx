import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import FormTheme from '../FormTheme';
import { DEFAULT_BANNERS } from '../applyChecks';

vi.mock('../../../services/HrmsDataAdapter', () => ({ db: {} }));
vi.mock('../../../../../components/Toast', () => ({ toast: { error: vi.fn() } }));

describe('FormTheme built-in banner', () => {
  const id = Object.keys(DEFAULT_BANNERS)[0];
  it('shows the built-in banner and a note when the form has none', () => {
    const { container } = render(<FormTheme theme={{}} onChange={() => {}} builtInBanner={DEFAULT_BANNERS[id]} />);
    expect(container.querySelector('img.hrms-theme-preview')?.getAttribute('src')).toBe('/form-banner-trainer.png');
    expect(screen.getByText(/Built-in banner shown/)).toBeTruthy();
  });
  it('shows the uploaded banner instead, with no note', () => {
    const { container } = render(<FormTheme theme={{ bannerUrl: 'https://x/y.png' }} onChange={() => {}} builtInBanner={DEFAULT_BANNERS[id]} />);
    expect(container.querySelector('img.hrms-theme-preview')?.getAttribute('src')).toBe('https://x/y.png');
    expect(screen.queryByText(/Built-in banner shown/)).toBeNull();
  });
  it('shows nothing for a form with no built-in banner', () => {
    const { container } = render(<FormTheme theme={{}} onChange={() => {}} builtInBanner="" />);
    expect(container.querySelector('img.hrms-theme-preview')).toBeNull();
  });
});
