import * as React from 'react';
import { cn } from '../../lib/utils';

/** shadcn/ui Textarea — same field styling as Input. */
function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'border-line placeholder:text-muted flex min-h-16 w-full rounded-lg border bg-card px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:border-primary focus-visible:ring-primary/30 focus-visible:ring-2',
        'aria-invalid:border-red-500 aria-invalid:ring-red-500/20',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
