import * as React from 'react';
import { cn } from '../lib/utils';
import { Badge } from './ui/badge';

/** PageHeaderTemplate — title + description + actions row, as on every real
 *  HRMS screen ("Executive Overview & Attendance Controls" etc.). */
export function PageHeaderTemplate({ title, description, badges = [], actions, className }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          {badges.map((b, i) => (
            <Badge key={i} variant={b.variant || 'secondary'}>
              {b.label}
            </Badge>
          ))}
        </div>
        {description && <p className="text-muted mt-1 text-sm">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** AvatarTemplate — initials avatar with deterministic brand-blue tone. */
export function AvatarTemplate({ name = '?', size = 'md', className }) {
  const initials = String(name)
    .split(' ')
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const sizes = { sm: 'size-7 text-[10px]', md: 'size-9 text-xs', lg: 'size-12 text-sm' };
  return (
    <span
      className={cn('ds-gradient inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white', sizes[size], className)}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
