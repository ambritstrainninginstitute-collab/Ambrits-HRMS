import * as React from 'react';
import { Search } from 'lucide-react';
import { cn } from '../lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';

/**
 * TableTemplate — card-wrapped data table with search bar, status badges,
 * row actions and pagination. Pure UI: pass data in, nothing is fetched.
 *
 * Props:
 *  - title / description   → header text
 *  - columns               → [{ key, header, className?, badge?: boolean, render?(row) }]
 *  - rows                  → array of plain objects
 *  - searchPlaceholder     → placeholder text for the (visual) search input
 *  - actions               → node rendered in the toolbar (e.g. "Add" button)
 *  - emptyMessage          → text when rows.length === 0
 */
export function TableTemplate({
  title,
  description,
  columns = [],
  rows = [],
  searchPlaceholder = 'Search…',
  actions,
  emptyMessage = 'No records found.',
  className,
}) {
  return (
    <Card className={cn('gap-0 overflow-hidden', className)}>
      {(title || actions || searchPlaceholder) && (
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div className="flex flex-col gap-1">
            {title && <CardTitle>{title}</CardTitle>}
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="text-muted absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
              <Input placeholder={searchPlaceholder} className="w-56 pl-8" />
            </div>
            {actions}
          </div>
        </CardHeader>
      )}
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-surface/60 hover:bg-surface/60">
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="text-muted h-28 text-center">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, i) => (
                <TableRow key={row.id ?? i}>
                  {columns.map((col) => (
                    <TableCell key={col.key} className={col.className}>
                      {col.render
                        ? col.render(row)
                        : col.badge && row[col.key]
                          ? <Badge variant={row[col.key + 'Variant'] || 'secondary'}>{row[col.key]}</Badge>
                          : row[col.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
      <div className="border-line flex items-center justify-between border-t px-4 py-3">
        <p className="text-muted text-xs">
          {rows.length > 0 ? `Showing 1–${rows.length} of ${rows.length}` : 'No results'}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled>
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}
