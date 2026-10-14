import * as React from 'react';
import { cn } from '../../lib/utils';

/** shadcn/ui Card — white surface on the #F5F7FA background, soft shadow. */
function Card({ className, ...props }) {
  return (
    <div
      data-slot="card"
      className={cn('bg-card text-ink flex flex-col rounded-xl border border-line shadow-sm', className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }) {
  return <div data-slot="card-header" className={cn('flex flex-col gap-1.5 p-5', className)} {...props} />;
}

function CardTitle({ className, ...props }) {
  return <h3 data-slot="card-title" className={cn('text-base font-semibold leading-none', className)} {...props} />;
}

function CardDescription({ className, ...props }) {
  return <p data-slot="card-description" className={cn('text-muted text-sm', className)} {...props} />;
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn('p-5 pt-0', className)} {...props} />;
}

function CardFooter({ className, ...props }) {
  return <div data-slot="card-footer" className={cn('flex items-center p-5 pt-0', className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
