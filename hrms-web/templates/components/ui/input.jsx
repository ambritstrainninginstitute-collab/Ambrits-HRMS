import * as React from 'react';
import { cn } from '../../lib/utils';

/** shadcn/ui Input — design-system border/muted placeholder. */
function Input({ className, type = 'text', ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'border-line file:text-primary placeholder:text-muted flex h-9 w-full min-w-0 rounded-lg border bg-card px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:border-primary focus-visible:ring-primary/30 focus-visible:ring-2',
        'aria-invalid:border-red-500 aria-invalid:ring-red-500/20',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
