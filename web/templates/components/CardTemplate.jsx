import * as React from 'react';
import { cn } from '../lib/utils';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

/**
 * CardTemplate — the standard white content block on the #F5F7FA background.
 *
 * UI only. Props:
 *  - title / description  → card header text
 *  - badge                → optional { label, variant } chip beside the title
 *  - action               → node rendered top-right (e.g. a Button)
 *  - footer               → node pinned to the card footer
 *  - children             → card body
 */
export function CardTemplate({ title, description, badge, action, footer, className, children }) {
  return (
    <Card className={cn('gap-4', className)}>
      {(title || action || badge) && (
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              {title && <CardTitle>{title}</CardTitle>}
              {badge && <Badge variant={badge.variant || 'secondary'}>{badge.label}</Badge>}
            </div>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {action}
        </CardHeader>
      )}
      <CardContent className={cn(!title && !action && !badge && 'pt-5')}>{children}</CardContent>
      {footer && <CardFooter>{footer}</CardFooter>}
    </Card>
  );
}

/**
 * StatCardTemplate — a KPI tile: label, big number, optional trend line and
 * an optional accent dot using the #7ED957 indicator color.
 */
export function StatCardTemplate({ label, value, delta, deltaTone = 'up', icon, className }) {
  const toneClass =
    deltaTone === 'up' ? 'text-emerald-600' : deltaTone === 'down' ? 'text-red-500' : 'text-muted';
  return (
    <Card className={cn('gap-2 p-5', className)}>
      <div className="flex items-center justify-between">
        <p className="text-muted text-sm">{label}</p>
        {icon && <span className="bg-primary/10 text-primary rounded-lg p-2 [&_svg]:size-4">{icon}</span>}
      </div>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      {delta && <p className={cn('text-xs font-medium', toneClass)}>{delta}</p>}
    </Card>
  );
}
