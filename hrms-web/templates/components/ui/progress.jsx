import * as React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { cn } from '../../lib/utils';

/** Progress — goal/KPI bars on Performance & Dashboard screens. */
function Progress({ className, value = 0, indicatorClassName, ...props }) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn('bg-surface relative h-2 w-full overflow-hidden rounded-full', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn('bg-primary h-full w-full flex-1 transition-transform duration-500', indicatorClassName)}
        style={{ transform: `translateX(-${100 - (Number(value) || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
