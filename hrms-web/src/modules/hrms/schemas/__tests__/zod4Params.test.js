import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { helpdeskTicketSchema } from '../hrmsSchemas';

const ok = { subject: 'Laptop', category: 'IT', priority: 'Low', employeeName: 'A' };

it('helpdesk priority keeps its own message under zod 4', () => {
  const r = helpdeskTicketSchema.safeParse({ ...ok, priority: 'Nope' });
  expect(r.error.issues[0].message).toBe('Invalid priority selection');
});

it('the expense form uses a param zod 4 still reads', () => {
  const src = readFileSync(resolve('src/modules/hrms/components/expenses/ExpenseModule.jsx'), 'utf8');
  expect(src).not.toMatch(/invalid_type_error|required_error|errorMap/);
});
