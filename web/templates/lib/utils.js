import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge conditional class names, deduping conflicting Tailwind utilities. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Design-system constants — the single source of truth for the values in the
 * spec. Templates read from here instead of hard-coding magic numbers.
 */
export const DS = {
  primary: '#0A4CA3',
  primaryDark: '#083A7D',
  accent: '#7ED957',
  surface: '#F5F7FA',
  card: '#FFFFFF',
  ink: '#1F2937',
  muted: '#6B7280',
  border: '#E5E7EB',
  sidebar: { collapsed: 64, expanded: 224, transitionMs: 300 },
  headerHeight: 72,
};
